/**
 * LỚP DỮ LIỆU TỪ OPENSTREETMAP (Giai đoạn 1): mặt nước (hồ, ao lớn) và điểm tham quan SƠ BỘ.
 *
 * ⚠️ Danh sách điểm tham quan ở đây là TẠM, lấy máy móc từ OSM để hệ thống chạy đầu-cuối. Danh sách chính thức + nội dung
 * giới thiệu do người quản lý dự án duyệt và sẽ đến từ module quantri./cms/map-3d (mục 9 của kế hoạch).
 *
 * Kết quả (public/data/): nuoc.json, poi.json - toạ độ CẢNH (mét). Giấy phép: ODbL 1.0, © những người đóng góp OpenStreetMap.
 * Chạy: npm run osm
 */
import { readFile, writeFile } from 'node:fs/promises';
import { taoCanh } from './reproject.mjs';

const mt = JSON.parse(await readFile(new URL('../../public/data/dia-hinh.json', import.meta.url), 'utf8'));
const ranh = JSON.parse(await readFile(new URL('../../data/boundary/nui-cam.geojson', import.meta.url), 'utf8'));
const bin = await readFile(new URL('../../public/data/dia-hinh.bin', import.meta.url));
const cao = new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2);
const canh = taoCanh(mt.gocUtm.e, mt.gocUtm.n);

const caoTai = (x, z) => {
  const c = Math.min(mt.cot - 1, Math.max(0, Math.round((x - mt.x0) / mt.buoc)));
  const r = Math.min(mt.hang - 1, Math.max(0, Math.round((z - mt.z0) / mt.buoc)));
  return cao[r * mt.cot + c] / 10;
};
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
const hop = `${Math.min(...lat)},${Math.min(...lon)},${Math.max(...lat)},${Math.max(...lon)}`;
const truyVan = `[out:json][timeout:90];(
  way["natural"="water"](${hop});
  node["tourism"~"^(attraction|viewpoint|museum|artwork)$"](${hop});
  way["tourism"~"^(attraction|viewpoint|museum)$"](${hop});
  node["amenity"="place_of_worship"]["name"](${hop});
  way["amenity"="place_of_worship"]["name"](${hop});
  node["natural"="peak"]["name"](${hop});
  node["historic"]["name"](${hop});
);out tags geom;`;
// Máy chủ Overpass công cộng hay quá tải (504/429) - thử lần lượt các máy chủ, mỗi máy hai lượt.
const MAY_CHU = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
let tl = null;
for (const may of [...MAY_CHU, ...MAY_CHU]) {
  try {
    const thu = await fetch(may, { method: 'POST', headers: { 'User-Agent': 'tsumind-nuicam3d/0.1 (+https://tsumind.com)' }, body: new URLSearchParams({ data: truyVan }), signal: AbortSignal.timeout(120000) });
    if (thu.ok) { tl = thu; break; }
    console.warn(`${may} trả ${thu.status}, thử máy chủ kế...`);
  } catch (e) { console.warn(`${may} lỗi: ${e.message}`); }
  await new Promise((r) => setTimeout(r, 4000));
}
if (!tl) throw new Error('Không máy chủ Overpass nào trả lời - chạy lại sau ít phút.');
const pt = (await tl.json()).elements;

const dienTich = (v) => Math.abs(v.reduce((a, p, i) => { const q = v[(i + 1) % v.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const tron = (n) => Math.round(n * 10) / 10;

// ---- Mặt nước: hồ/ao từ 2.000 m2 trở lên, nằm trong xã, KHÔNG phải sông/kênh/mương.
//
// MỰC NƯỚC = trung vị độ cao DEM của các điểm lấy mẫu BÊN TRONG đa giác: DEM Copernicus là mô hình bề mặt nên trên mặt hồ
// nó ghi chính mực nước. (Bản đầu lấy điểm thấp nhất dọc bờ - sai với đa giác nằm trên nền dốc: mặt nước chìm dưới đất.)
// Đa giác mà bên trong KHÔNG phẳng (chênh p90-p10 quá 3 m) không phải mặt hồ thật ở độ phân giải 30 m -> bỏ.
// `tam` = điểm bên trong XA BỜ NHẤT (tâm hình học của đa giác lõm có thể rơi ra ngoài) - dùng để đặt nhãn, thử bơi.
const trongVong = (v, x, z) => {
  let t = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [xi, zi] = v[i], [xj, zj] = v[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) t = !t;
  }
  return t;
};
const cachBo = (v, x, z) => {
  let min = Infinity;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [ax, az] = v[j], [bx, bz] = v[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    min = Math.min(min, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return min;
};
const nuoc = [];
let boKhongPhang = 0;
for (const e of pt) {
  if (e.type !== 'way' || e.tags?.natural !== 'water' || !e.geometry || e.geometry.length < 4) continue;
  if (/^(river|canal|stream|ditch|drain)$/.test(e.tags.water ?? '') || e.tags.waterway) continue;
  const v = e.geometry.map((g) => canh.tuLonLat(g.lon, g.lat));
  const dt = dienTich(v);
  if (dt < 2000) continue;
  const xs = v.map((p) => p[0]), zs = v.map((p) => p[1]);
  const buocMau = Math.max(5, Math.sqrt(dt) / 24);
  const mau = [];
  let tam = null, xaNhat = -1;
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += buocMau) {
    for (let z = Math.min(...zs); z <= Math.max(...zs); z += buocMau) {
      if (!trongVong(v, x, z)) continue;
      mau.push(caoTai(x, z));
      const k = cachBo(v, x, z);
      if (k > xaNhat) { xaNhat = k; tam = [x, z]; }
    }
  }
  if (!tam || mau.length < 4 || !trongXa(tam[0], tam[1])) continue;
  mau.sort((a, b) => a - b);
  const pv = (q) => mau[Math.min(mau.length - 1, Math.floor(q * mau.length))];
  if (pv(0.9) - pv(0.1) > 3) { boKhongPhang += 1; continue; }
  nuoc.push({
    osm: e.id, ten: e.tags.name ?? null, dienTich: Math.round(dt), muc: tron(pv(0.5)), tam: [tron(tam[0]), tron(tam[1])],
    vong: v.map((p) => [tron(p[0]), tron(p[1])]),
  });
}
console.log(`Bỏ ${boKhongPhang} đa giác nước không phẳng (không phải mặt hồ ở độ phân giải 30 m).`);
nuoc.sort((a, b) => b.dienTich - a.dienTich);

// ---- Điểm tham quan sơ bộ: có TÊN, nằm trong xã; bỏ trùng tên trong bán kính 150 m.
const LOAI = (t) => (t.natural === 'peak' ? 'dinh-nui' : t.amenity === 'place_of_worship' ? 'tin-nguong' : t.tourism === 'viewpoint' ? 'diem-ngam' : t.historic ? 'di-tich' : 'tham-quan');
const poi = [];
for (const e of pt) {
  const t = e.tags ?? {};
  if (!t.name || t.natural === 'water') continue;
  const g = e.type === 'node' ? { lon: e.lon, lat: e.lat } : e.geometry?.length ? {
    lon: e.geometry.reduce((a, p) => a + p.lon, 0) / e.geometry.length, lat: e.geometry.reduce((a, p) => a + p.lat, 0) / e.geometry.length,
  } : null;
  if (!g) continue;
  const [x, z] = canh.tuLonLat(g.lon, g.lat);
  if (!trongXa(x, z)) continue;
  if (poi.some((p) => p.ten === t.name && Math.hypot(p.x - x, p.z - z) < 150)) continue;
  poi.push({ ma: `osm-${e.type[0]}${e.id}`, ten: t.name, loai: LOAI(t), x: tron(x), z: tron(z), cao: tron(caoTai(x, z)), doCao: t.ele ? Number(t.ele) : null });
}
poi.sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));

const ra = new URL('../../public/data/', import.meta.url);
const NGUON = { nguon: 'OpenStreetMap (Overpass API)', giayPhep: 'ODbL 1.0 - © những người đóng góp OpenStreetMap', ngayLay: new Date().toISOString().slice(0, 10) };
await writeFile(new URL('nuoc.json', ra), JSON.stringify({ ...NGUON, ho: nuoc }));
await writeFile(new URL('poi.json', ra), JSON.stringify({ ...NGUON, trangThai: 'TAM - danh sách máy móc từ OSM, chưa được người quản lý dự án duyệt', diem: poi }));
console.log(`Mặt nước: ${nuoc.length}. Điểm tham quan: ${poi.length}.`);
for (const h of nuoc) console.log(`  hồ ${String(h.dienTich).padStart(7)} m2 · mực ${h.muc} m · ${h.ten ?? '(không tên)'}`);
