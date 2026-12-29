/**
 * VÀNH ĐAI 5 KM + XÃ LÂN CẬN (kế hoạch R2, 21/10/2026 - người dùng chốt "vành đai 5 km quanh xã, chỉ để xem").
 *
 * Lưới vành CÙNG MẠNG LƯỚI với lõi `dia-hinh.bin` (bước 30 m, cùng gốc cảnh, dời đúng N ô): hộp bao xã + 5 km mỗi phía (lõi đã có lề
 * 600 m -> nới thêm `ceil(4400 / 30)` ô). Ô nằm trong lõi lấy NGUYÊN độ cao lõi (cùng nguồn GLO-30, khớp tuyệt đối ở mép ghép); ngoài lõi
 * đọc DEM như `dung-dia-hinh.mjs` (`dem.mjs`). Ảnh vệ tinh 20 m cùng cách ghép không mây với ảnh lõi (`anh-ghep.mjs`).
 * Ranh 7 xã giáp ranh: OpenStreetMap qua Nominatim (TẠM như ranh xã - không công bố như ranh pháp lý), cắt theo hộp vành, điểm đặt
 * nhãn = điểm XA MÉP NHẤT của phần nằm trong vành.
 *
 * Kết quả:
 *   public/data/vanh-dai.bin   Int16 decimet, hàng BẮC -> NAM, cột TÂY -> ĐÔNG (như dia-hinh.bin)
 *   public/data/vanh-dai.json  lưới + vị trí lõi trong vành + nguồn
 *   public/data/vanh-dai.webp  Sentinel-2 20 m phủ cả hộp vành
 *   public/data/lan-can.json   tên + ranh (tọa độ CẢNH, đã cắt theo vành) + điểm nhãn
 *   data/boundary/lan-can.geojson  ranh đầy đủ (kinh / vĩ độ) như tải về
 * Chạy: npm run vanh  (sau `npm run geo`; tải ~10 phút: 9 lượt bay Sentinel-2 theo khoảng byte)
 */
import { readFile, writeFile } from 'node:fs/promises';
import polygonClipping from 'polygon-clipping';
import { dungLuoi, NGUON_DEM } from './dem.mjs';
import { ghepAnh, sangWebp } from './anh-ghep.mjs';
import { taoCanh } from './reproject.mjs';

const VANH = 5000; // mét quanh hộp bao xã (người dùng chốt)
const PHAN_GIAI_ANH = 20; // mét / điểm ảnh (lõi 10 m)
/** OSM relation của 7 xã / phường chung cạnh với xã Núi Cấm (relation 14719015). */
const LAN_CAN = [14719019, 14719126, 14716842, 14716840, 13836972, 13646389, 13646387];
const NGUON_OSM = 'OpenStreetMap (qua Nominatim), ranh hành chính TẠM - không phải ranh pháp lý';
const GIAY_PHEP_OSM = 'ODbL 1.0 - (c) những người đóng góp OpenStreetMap';

const DATA = new URL('../../public/data/', import.meta.url);
const mt = JSON.parse(await readFile(new URL('dia-hinh.json', DATA), 'utf8'));
const loiBin = await readFile(new URL('dia-hinh.bin', DATA));
const loi = new Int16Array(loiBin.buffer, loiBin.byteOffset, loiBin.byteLength / 2);
const canh = taoCanh(mt.gocUtm.e, mt.gocUtm.n);

// ---- Lưới vành: dời N ô mỗi phía (lõi = hộp bao + 600 m).
const N = Math.ceil((VANH - 600) / mt.buoc);
const cot = mt.cot + 2 * N, hang = mt.hang + 2 * N;
const x0 = mt.x0 - N * mt.buoc, z0 = mt.z0 - N * mt.buoc;
console.log(`Vành ${cot} x ${hang} (${mt.buoc} m) = ${((cot - 1) * mt.buoc / 1000).toFixed(1)} x ${((hang - 1) * mt.buoc / 1000).toFixed(1)} km, lõi ở ô (${N}, ${N})`);
const { cao, thieu } = await dungLuoi(canh, { cot, hang, buoc: mt.buoc, x0, z0 });
if (thieu) console.warn(`CẢNH BÁO: ${thieu} ô không có dữ liệu độ cao (đặt 0).`);
// Kiểm (mục 4 R2): vùng chồng lõi / vành cùng nguồn -> lệch trung bình < 0,5 m. Rồi lấy NGUYÊN lõi.
let tongLech = 0;
for (let r = 0; r < mt.hang; r += 1) for (let c = 0; c < mt.cot; c += 1) {
  const i = (r + N) * cot + c + N;
  tongLech += Math.abs(cao[i] - loi[r * mt.cot + c]) / 10;
  cao[i] = loi[r * mt.cot + c];
}
const lechTb = tongLech / (mt.cot * mt.hang);
console.log(`Lệch độ cao lõi / vành ở vùng chồng: trung bình ${lechTb.toFixed(3)} m`);
if (lechTb >= 0.5) throw new Error('Lệch lõi / vành >= 0,5 m - kiểm lại mạng lưới.');
let min = Infinity, max = -Infinity;
for (let i = 0; i < cao.length; i += 1) { min = Math.min(min, cao[i] / 10); max = Math.max(max, cao[i] / 10); }

// ---- Ảnh vệ tinh 20 m phủ hộp vành.
const rong = (cot - 1) * mt.buoc, dai = (hang - 1) * mt.buoc;
const anh = await ghepAnh({ tay: mt.gocUtm.e + x0, bac: mt.gocUtm.n - z0, rong, dai, phanGiai: PHAN_GIAI_ANH });
const tyLeMay = anh.soThay / (anh.W * anh.H);
const webp = await sangWebp(anh.rgb, anh.W, anh.H, 78);

// ---- Xã lân cận.
const tl = await fetch(`https://nominatim.openstreetmap.org/lookup?osm_ids=${LAN_CAN.map((r) => `R${r}`).join(',')}&format=geojson&polygon_geojson=1`, {
  headers: { 'User-Agent': 'tsumind-nuicam3d/0.1 (+https://tsumind.com)' }, signal: AbortSignal.timeout(120000),
});
if (!tl.ok) throw new Error(`Nominatim trả ${tl.status}`);
const gj = await tl.json();
if (gj.features.length !== LAN_CAN.length) throw new Error(`Nominatim chỉ trả ${gj.features.length}/${LAN_CAN.length} xã.`);
const ngay = new Date().toISOString().slice(0, 10);
const hopVanh = [[[x0, z0], [x0 + rong, z0], [x0 + rong, z0 + dai], [x0, z0 + dai], [x0, z0]]];
const tron = (n) => Math.round(n);
const dienTich = (v) => Math.abs(v.reduce((a, p, i) => { const q = v[(i + 1) % v.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
/** Khoảng cách có dấu từ (x, z) tới mép đa giác (vòng ngoài + lỗ): dương = bên trong. */
const cachMep = (da, x, z) => {
  let trong = false; let m = Infinity;
  for (const v of da) for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [ax, az] = v[j], [bx, bz] = v[i];
    if ((bz > z) !== (az > z) && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) trong = !trong;
    const dx = bx - ax, dz = bz - az; const l = dx * dx + dz * dz;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
    m = Math.min(m, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return trong ? m : -m;
};
/** Điểm xa mép nhất (dò lưới rồi tinh dần quanh điểm tốt nhất) - nhãn luôn nằm sâu trong phần nhìn thấy. */
const diemNhan = (da) => {
  const xs = da[0].map((p) => p[0]); const zs = da[0].map((p) => p[1]);
  let bx = 0, bz = 0, bd = -Infinity;
  let [a0, a1, b0, b1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  for (let lan = 0; lan < 6; lan += 1) {
    for (let i = 0; i <= 24; i += 1) for (let j = 0; j <= 24; j += 1) {
      const x = a0 + ((a1 - a0) * i) / 24, z = b0 + ((b1 - b0) * j) / 24;
      const d = cachMep(da, x, z);
      if (d > bd) { bd = d; bx = x; bz = z; }
    }
    const rx = (a1 - a0) / 8, rz = (b1 - b0) / 8;
    [a0, a1, b0, b1] = [bx - rx, bx + rx, bz - rz, bz + rz];
  }
  return [tron(bx), tron(bz)];
};
const xa = gj.features.map((f) => {
  const g = f.geometry;
  const daGiac = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const canhDa = daGiac.map((da) => da.map((v) => v.map(([lon, lat]) => canh.tuLonLat(lon, lat))));
  const cat = polygonClipping.intersection(canhDa, hopVanh);
  if (!cat.length) throw new Error(`${f.properties.name}: không có phần nào trong vành.`);
  const lon = cat.slice().sort((a, b) => dienTich(b[0]) - dienTich(a[0]))[0];
  return {
    osm: f.properties.osm_id, ten: f.properties.name,
    vong: cat.map((da) => da.map((v) => v.map(([x, z]) => [tron(x), tron(z)]))),
    nhan: diemNhan(lon),
  };
});
for (const x of xa) console.log(`  ${x.ten}: ${x.vong.length} mảnh trong vành, nhãn (${x.nhan.join(', ')})`);

// ---- Ghi.
await writeFile(new URL('vanh-dai.bin', DATA), Buffer.from(cao.buffer));
await writeFile(new URL('vanh-dai.json', DATA), JSON.stringify({
  cot, hang, buoc: mt.buoc, donVi: 'decimet', x0, z0, gocUtm: mt.gocUtm,
  // Vị trí lưới lõi (dia-hinh.bin) trong vành - lớp vành KHOÉT phần này.
  loi: { c0: N, r0: N, cot: mt.cot, hang: mt.hang },
  caoMin: Math.round(min * 10) / 10, caoMax: Math.round(max * 10) / 10,
  nguon: NGUON_DEM,
  anh: { rong: anh.W, cao: anh.H, phanGiaiMet: PHAN_GIAI_ANH, tyLeVaMay: Math.round(tyLeMay * 1000) / 1000, nguon: 'Chứa dữ liệu Copernicus Sentinel đã chỉnh sửa (2025-2026), Sentinel-2 L2A, cùng cách ghép không mây với ảnh lõi, qua kho mở AWS sentinel-cogs (Element 84)' },
}, null, 1));
await writeFile(new URL('vanh-dai.webp', DATA), webp);
await writeFile(new URL('lan-can.json', DATA), JSON.stringify({ trangThai: 'TAM', nguon: NGUON_OSM, giayPhep: GIAY_PHEP_OSM, ngayLay: ngay, xa }));
await writeFile(new URL('../../data/boundary/lan-can.geojson', import.meta.url), JSON.stringify({
  type: 'FeatureCollection',
  features: gj.features.map((f) => ({ type: 'Feature', properties: { ten: f.properties.name, osm: `relation ${f.properties.osm_id}`, nguon: NGUON_OSM, giay_phep: GIAY_PHEP_OSM, ngay_lay: ngay, trang_thai: 'TAM' }, geometry: f.geometry })),
}));
console.log(`Xong: vành ${(cao.byteLength / 1024).toFixed(0)} kB thô, ảnh ${anh.W} x ${anh.H} ${(webp.length / 1024).toFixed(0)} kB (vá mây ${(tyLeMay * 100).toFixed(1)}%), độ cao ${min} .. ${max} m.`);
