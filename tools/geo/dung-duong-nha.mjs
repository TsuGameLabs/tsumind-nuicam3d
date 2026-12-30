/**
 * ĐƯỜNG và NHÀ từ OpenStreetMap (Giai đoạn 1-2, mục 8.5). Kết quả (public/data/): duong.json, nha.json - toạ độ CẢNH (mét),
 * phần nằm trong xã + dải 250 m quanh ranh giới (đường, từ đợt 4 Phase A6: người chơi được đi ra ngoài xã 100 m, cảnh ngoài
 * ranh không được trống). Hình dựng là KHỐI ĐƠN GIẢN (dải đường bám địa hình, nhà là hộp đùn từ móng) - tài nguyên thật của
 * công trình trọng điểm do đội dựng mô hình giao sau. Giấy phép: ODbL 1.0, © những người đóng góp OpenStreetMap.
 * Chạy: npm run duong
 */
import { readFile, writeFile } from 'node:fs/promises';
import { taoCanh } from './reproject.mjs';

const mt = JSON.parse(await readFile(new URL('../../public/data/dia-hinh.json', import.meta.url), 'utf8'));
const ranh = JSON.parse(await readFile(new URL('../../data/boundary/nui-cam.geojson', import.meta.url), 'utf8'));
const canh = taoCanh(mt.gocUtm.e, mt.gocUtm.n);
const vongXa = ranh.features[0].geometry.coordinates[0].map(([lon, lat]) => canh.tuLonLat(lon, lat));
const trongXa = (x, z) => {
  let t = false;
  for (let i = 0, j = vongXa.length - 1; i < vongXa.length; j = i, i += 1) {
    const [xi, zi] = vongXa[i], [xj, zj] = vongXa[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) t = !t;
  }
  return t;
};
const lon = ranh.features[0].geometry.coordinates[0].map((p) => p[0]);
const lat = ranh.features[0].geometry.coordinates[0].map((p) => p[1]);
// Hộp truy vấn nới 0,006 độ (~650 m) mỗi phía để lấy được đường ngoài ranh giới.
const NOI = 0.006;
const hop = `${Math.min(...lat) - NOI},${Math.min(...lon) - NOI},${Math.max(...lat) + NOI},${Math.max(...lon) + NOI}`;
/** Khoảng cách (m) từ (x, z) tới ranh giới; trong xã = 0. */
const kcRanh = (x, z) => {
  if (trongXa(x, z)) return 0;
  let m = Infinity;
  for (let i = 0, j = vongXa.length - 1; i < vongXa.length; j = i, i += 1) {
    const [ax, az] = vongXa[j], [bx, bz] = vongXa[i];
    const [dx, dz] = [bx - ax, bz - az];
    const l = dx * dx + dz * dz;
    const t = l > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
    m = Math.min(m, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return m;
};
const DAI_DEM = 250;
const MAY_CHU = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];

const hoi = async (truyVan) => {
  for (const may of [...MAY_CHU, ...MAY_CHU, ...MAY_CHU]) {
    try {
      const tl = await fetch(may, { method: 'POST', headers: { 'User-Agent': 'tsumind-nuicam3d/0.1 (+https://tsumind.com)' }, body: new URLSearchParams({ data: truyVan }), signal: AbortSignal.timeout(150000) });
      if (tl.ok) return (await tl.json()).elements;
      console.warn(`${may} trả ${tl.status}`);
    } catch (e) { console.warn(`${may} lỗi: ${e.message}`); }
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error('Không máy chủ Overpass nào trả lời - chạy lại sau ít phút.');
};
const tron = (n) => Math.round(n * 10) / 10;

// ---- Đường: bề rộng (mét) theo cấp.
const RONG = { trunk: 11, primary: 10, secondary: 8, tertiary: 7, unclassified: 5, residential: 5, service: 4, track: 3, path: 1.6, footway: 1.6, steps: 1.6 };
const duongTho = await hoi(`[out:json][timeout:120];way["highway"~"^(${Object.keys(RONG).join('|')})$"](${hop});out tags geom;`);
const duong = [];
for (const e of duongTho) {
  if (!e.geometry || e.geometry.length < 2) continue;
  const diem = e.geometry.map((g) => canh.tuLonLat(g.lon, g.lat));
  // Cắt theo ranh giới + dải đệm 250 m (ngân sách tam giác của lưới đường): giữ các ĐOẠN LIÊN TIẾP nằm trong vùng đó.
  // Đoạn NGOÀI xã mang cờ `ngoaiXa` (bản đồ dựng giản lược: không vỉa hè / bó vỉa / cống - chỉ là cảnh rìa); cắt tại điểm qua ranh,
  // hai đoạn kề nhau dùng chung điểm đó nên mặt đường liền mạch.
  let doan = [];
  let ngoaiDang = null;
  const day = () => {
    if (doan.length >= 2) duong.push({ cap: e.tags.highway, rong: RONG[e.tags.highway], ten: e.tags.name ?? null, ...(ngoaiDang ? { ngoaiXa: true } : {}), diem: doan.map((p) => [tron(p[0]), tron(p[1])]) });
    doan = [];
  };
  for (const p of diem) {
    if (kcRanh(p[0], p[1]) > DAI_DEM) { day(); ngoaiDang = null; continue; }
    const ngoai = !trongXa(p[0], p[1]);
    if (ngoaiDang !== null && ngoai !== ngoaiDang && doan.length) { const cuoi = doan[doan.length - 1]; day(); doan.push(cuoi); }
    ngoaiDang = ngoai;
    doan.push(p);
  }
  day();
}

// ---- Nhà: đa giác móng + chiều cao (số tầng x 3,3 m; không khai thì 4,5 m).
const nhaTho = await hoi(`[out:json][timeout:120];way["building"](${hop});out tags geom;`);
const nha = [];
for (const e of nhaTho) {
  if (!e.geometry || e.geometry.length < 4) continue;
  let v = e.geometry.map((g) => canh.tuLonLat(g.lon, g.lat));
  if (Math.hypot(v[0][0] - v[v.length - 1][0], v[0][1] - v[v.length - 1][1]) < 0.01) v = v.slice(0, -1);
  if (v.length < 3 || v.length > 60) continue;
  const tx = v.reduce((a, p) => a + p[0], 0) / v.length, tz = v.reduce((a, p) => a + p[1], 0) / v.length;
  if (!trongXa(tx, tz)) continue;
  const tang = Number(e.tags['building:levels']);
  const cao = Number(e.tags.height) || (Number.isFinite(tang) && tang > 0 ? tang * 3.3 : 4.5);
  nha.push({ cao: tron(Math.min(40, cao)), loai: e.tags.amenity === 'place_of_worship' || /temple|pagoda|shrine/.test(e.tags.building) ? 'chua' : 'nha', vong: v.map((p) => [tron(p[0]), tron(p[1])]) });
}

const NGUON = { nguon: 'OpenStreetMap (Overpass API)', giayPhep: 'ODbL 1.0 - © những người đóng góp OpenStreetMap', ngayLay: new Date().toISOString().slice(0, 10) };
const ra = new URL('../../public/data/', import.meta.url);
await writeFile(new URL('duong.json', ra), JSON.stringify({ ...NGUON, duong }));
await writeFile(new URL('nha.json', ra), JSON.stringify({ ...NGUON, nha }));
const dai = duong.reduce((a, d) => a + d.diem.slice(1).reduce((b, p, i) => b + Math.hypot(p[0] - d.diem[i][0], p[1] - d.diem[i][1]), 0), 0);
console.log(`Đường: ${duong.length} đoạn, ${(dai / 1000).toFixed(1)} km. Nhà: ${nha.length}.`);
