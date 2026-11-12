/**
 * RANH GIỚI 7 ẤP - bản TẠM (kế hoạch M, 20/10/2026). Nguồn: OpenStreetMap, relation admin_level 9 của 7 ấp (tải sẵn vào
 * `data/boundary/ap-osm.json` bằng Overpass `relation(id:...);out geom;`). Người dùng chốt 20/10: vẽ tạm theo ảnh rồi trình duyệt,
 * chỉnh cho chính xác sau ở studio trang `/ranh-gioi`.
 *
 * Các bước: ghép các way "outer" thành vòng -> đổi sang tọa độ CẢNH -> cắt theo ranh XÃ (`nui-cam.geojson`, cùng nguồn với
 * `ranh-gioi.json`) -> phần xã chưa thuộc ấp nào (khe hở giữa hai relation OSM) giao cho ấp kề có cạnh chung dài nhất -> bỏ chồng
 * lấn (ấp đứng trước trong danh mục giữ phần chồng) -> làm tròn 0,1 m.
 *
 * Kết quả: public/data/ranh-ap.json (cùng lược đồ `BanRanhAp` của `src/loi/ranh-ap.ts`). Chạy: node tools/geo/dung-ranh-ap.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import pc from 'polygon-clipping';
import { taoCanh } from './reproject.mjs';

const doc = async (p) => JSON.parse(await readFile(new URL(p, import.meta.url), 'utf8'));
const mt = await doc('../../public/data/dia-hinh.json');
const xa = await doc('../../data/boundary/nui-cam.geojson');
const osm = await doc('../../data/boundary/ap-osm.json');
const canh = taoCanh(mt.gocUtm.e, mt.gocUtm.n);

// Danh mục 7 ấp theo thứ tự hành chính công khai (thu_tu 1..7) - giữ đồng bộ với DANH_MUC_AP trong src/loi/ranh-ap.ts.
const DANH_MUC = [
  ['an-hoa', 'An Hòa'], ['an-thanh', 'An Thạnh'], ['an-loi', 'An Lợi'], ['thien-tue', 'Thiên Tuế'],
  ['vo-dau', 'Vồ Đầu'], ['tan-thanh', 'Tân Thành'], ['tan-dinh', 'Tân Định'],
];

const khoa = (p) => `${p.lat},${p.lon}`;
/** Ghép các way thành các vòng khép kín (nối theo điểm đầu / cuối, đảo chiều khi cần). */
const ghepVong = (ways) => {
  const con = ways.map((w) => w.geometry.slice());
  const vong = [];
  while (con.length) {
    let v = con.shift();
    for (let lap = 0; khoa(v[0]) !== khoa(v[v.length - 1]) && lap < 1000; lap += 1) {
      const cuoi = khoa(v[v.length - 1]);
      const i = con.findIndex((w) => khoa(w[0]) === cuoi || khoa(w[w.length - 1]) === cuoi);
      if (i < 0) throw new Error(`Vòng hở tại ${cuoi}`);
      const [w] = con.splice(i, 1);
      v = v.concat((khoa(w[0]) === cuoi ? w : w.slice().reverse()).slice(1));
    }
    vong.push(v);
  }
  return vong;
};

const sangCanh = (v) => v.map((p) => canh.tuLonLat(p.lon, p.lat));
const dt = (vong) => Math.abs(vong.reduce((a, p, i) => { const q = vong[(i + 1) % vong.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const dtMulti = (m) => m.reduce((a, poly) => a + dt(poly[0]) - poly.slice(1).reduce((b, l) => b + dt(l), 0), 0);

const vongXa = [xa.features[0].geometry.coordinates[0].map(([lon, lat]) => canh.tuLonLat(lon, lat))];
const ap = DANH_MUC.map(([ma, ten]) => {
  const r = osm.elements.find((e) => e.tags?.name === `Ấp ${ten}`);
  if (!r) throw new Error(`Thiếu relation Ấp ${ten}`);
  const vong = ghepVong(r.members.filter((m) => m.type === 'way' && m.role === 'outer'));
  return { ma, ten, osm: r.id, hinh: pc.intersection(vong.map((v) => [sangCanh(v)]), [vongXa]) };
});

// Bỏ chồng lấn: ấp sau trừ phần đã thuộc các ấp trước.
let daCo = [];
for (const a of ap) {
  const truoc = dtMulti(a.hinh);
  if (daCo.length) a.hinh = pc.difference(a.hinh, daCo);
  a.chong = truoc - dtMulti(a.hinh);
  daCo = daCo.length ? pc.union(daCo, a.hinh) : a.hinh;
}
// Khe hở: mỗi mảnh xã chưa thuộc ấp nào -> ấp có biên chung dài nhất (đo bằng số đỉnh của mảnh nằm sát biên ấp, sai số 1 m).
const ganBien = (p, m) => m.some((poly) => poly.some((v) => v.some((q, i) => { const r = v[(i + 1) % v.length]; const [dx, dz] = [r[0] - q[0], r[1] - q[1]]; const l = dx * dx + dz * dz; const t = l ? Math.max(0, Math.min(1, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dz) / l)) : 0; return Math.hypot(p[0] - q[0] - t * dx, p[1] - q[1] - t * dz) < 1; })));
const khe = pc.difference([vongXa], daCo);
let dtKhe = 0;
for (const manh of khe) {
  const s = dt(manh[0]);
  dtKhe += s;
  const diem = manh[0];
  const chon = ap.map((a) => ({ a, n: diem.filter((p) => ganBien(p, a.hinh)).length })).sort((x, y) => y.n - x.n)[0];
  if (chon.n > 0) chon.a.hinh = pc.union(chon.a.hinh, [manh]);
}

const tron = (n) => Math.round(n * 10) / 10;
const dtXa = dt(vongXa[0]);
const ra = {
  phienBan: 1,
  trangThai: 'TAM',
  ghiChu: 'Ranh giới TẠM - dựng máy móc từ OpenStreetMap, CHƯA được cơ quan có thẩm quyền duyệt; không có giá trị pháp lý.',
  nguon: `OpenStreetMap relation admin_level 9 (${ap.map((a) => a.osm).join(', ')}), cắt theo ranh xã relation 14719015`,
  giayPhep: 'ODbL 1.0 - (c) OpenStreetMap contributors',
  ngay: new Date().toISOString().slice(0, 10),
  ap: ap.map((a) => ({ ma: a.ma, ten: a.ten, hinh: a.hinh.map((poly) => poly.map((v) => { const w = v.map((p) => [tron(p[0]), tron(p[1])]); return w.slice(0, -1); })) })),
};
await writeFile(new URL('../../public/data/ranh-ap.json', import.meta.url), JSON.stringify(ra));
console.log(`Xã ${(dtXa / 1e4).toFixed(1)} ha; khe hở đã gán ${(dtKhe / 1e4).toFixed(2)} ha (${khe.length} mảnh)`);
for (const a of ap) console.log(`  ${a.ten.padEnd(10)} ${(dtMulti(a.hinh) / 1e4).toFixed(1).padStart(7)} ha, ${a.hinh.length} mảnh, chồng bỏ ${(a.chong / 1e4).toFixed(2)} ha`);
