/**
 * ĐỒNG BỘ TỆP DỰ PHÒNG `public/data/poi.json` THEO D1 (kế hoạch G1, 22/10/2026).
 *
 * Trò chơi đọc địa danh CHÍNH THỨC từ `/api/ban-do-3d/public` (D1 `ban-do-3d`, sửa ở studio); `poi.json` chỉ dùng khi máy chủ không
 * trả lời. Tệp cũ (OSM 12/10) còn tên lỗi thời ("Chau Buru Son", "Vồ Ông Bướm") - lọt vào ảnh nền màn tải và vào trò chơi khi mất
 * mạng. Lệnh này kéo danh sách D1 và ghi lại tên / loại / toạ độ cảnh / độ cao mặt đất (lưới `dia-hinh.bin`, như `tools/geo/dung-osm.mjs`).
 *
 *   node tools/thu/dong-bo-poi.mjs                 # kéo từ production, ghi tệp
 *   node tools/thu/dong-bo-poi.mjs --kiem          # chỉ so: lệch D1 thì mã thoát 1 (không ghi)
 *   NGUON=http://localhost:8787/api/ban-do-3d/public node tools/thu/dong-bo-poi.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import { taoCanh } from '../geo/reproject.mjs';

const NGUON = process.env.NGUON ?? 'https://3d.xanuicam.vn/api/ban-do-3d/public';
const chiKiem = process.argv.includes('--kiem');
const tep = new URL('../../public/data/poi.json', import.meta.url);
// Khớp `LoaiPoi` (src/loi/poi.ts).
const LOAI = new Set(['tham-quan', 'tin-nguong', 'dinh-nui', 'diem-ngam', 'di-tich', 'moc', 'tram-kiem-soat', 'co-quan', 'cong-an', 'y-te', 'truong-hoc', 'cho']);

const mt = JSON.parse(await readFile(new URL('../../public/data/dia-hinh.json', import.meta.url), 'utf8'));
const bin = await readFile(new URL('../../public/data/dia-hinh.bin', import.meta.url));
const cao = new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2);
const canh = taoCanh(mt.gocUtm.e, mt.gocUtm.n);
const caoTai = (x, z) => {
  const c = Math.min(mt.cot - 1, Math.max(0, Math.round((x - mt.x0) / mt.buoc)));
  const r = Math.min(mt.hang - 1, Math.max(0, Math.round((z - mt.z0) / mt.buoc)));
  return cao[r * mt.cot + c] / 10;
};
const tron = (n) => Math.round(n * 10) / 10;

const r = await fetch(NGUON, { headers: { accept: 'application/json' } });
if (!r.ok) throw new Error(`${NGUON} -> ${r.status}`);
const tho = await r.json();
const trong = Array.isArray(tho) ? tho : (tho?.data ?? tho);
const ds = Array.isArray(trong) ? trong : Array.isArray(trong?.diaDanh) ? trong.diaDanh : [];
if (ds.length < 5) throw new Error(`D1 trả ${ds.length} địa danh - quá ít, không ghi đè tệp dự phòng.`);

const cu = JSON.parse(await readFile(tep, 'utf8'));
const doCaoCu = new Map(cu.diem.map((p) => [p.ma, p.doCao]));
const diem = [];
for (const d of ds) {
  const ten = typeof d.ten === 'string' ? d.ten.trim() : '';
  if (!ten || typeof d.ma !== 'string' || !Number.isFinite(d.viDo) || !Number.isFinite(d.kinhDo)) continue;
  const [x, z] = canh.tuLonLat(d.kinhDo, d.viDo);
  diem.push({ ma: d.ma, ten, loai: LOAI.has(d.loai) ? d.loai : 'tham-quan', x: tron(x), z: tron(z), cao: tron(caoTai(x, z)), doCao: doCaoCu.get(d.ma) ?? null });
}
diem.sort((a, b) => a.ten.localeCompare(b.ten, 'vi') || a.ma.localeCompare(b.ma));

const khoa = (p) => `${p.ma}|${p.ten}|${p.loai}|${p.x}|${p.z}`;
const a = new Set(cu.diem.map(khoa));
const b = new Set(diem.map(khoa));
const them = diem.filter((p) => !a.has(khoa(p)));
const bo = cu.diem.filter((p) => !b.has(khoa(p)));
console.log(`D1: ${diem.length} địa danh. Tệp cũ: ${cu.diem.length}. Đổi / thêm: ${them.length}. Bỏ / thay: ${bo.length}.`);
for (const p of bo) console.log(`  - ${p.ten}`);
for (const p of them) console.log(`  + ${p.ten}`);
if (chiKiem) process.exit(them.length || bo.length ? 1 : 0);

await writeFile(tep, JSON.stringify({
  nguon: 'D1 ban-do-3d (studio3d.xanuicam.vn) - phần gốc OpenStreetMap',
  giayPhep: 'ODbL 1.0 - © những người đóng góp OpenStreetMap',
  ngayLay: new Date().toISOString().slice(0, 10),
  trangThai: 'DU PHONG - bản chép danh sách D1 (tools/thu/dong-bo-poi.mjs); trò chơi đọc /api/ban-do-3d/public trước',
  diem,
}));
console.log('Đã ghi public/data/poi.json');
