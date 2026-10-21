/**
 * ẢNH VỆ TINH phủ lên địa hình (Giai đoạn 1): Sentinel-2 L2A màu thật (TCI, 10 m), kho mở AWS `sentinel-cogs`.
 *
 * Các mảnh ảnh phủ kín xã đều đã ở UTM 48N (EPSG:32648) - CÙNG hệ với cảnh,
 * nên không phải chiếu lại: chỉ cắt đúng khung của lưới độ cao và lấy mẫu lại về 10 m. Đọc theo khoảng byte (COG), không
 * tải cả tệp.
 *
 * Giấy phép: dữ liệu Copernicus Sentinel dùng tự do, phải ghi "Chứa dữ liệu Copernicus Sentinel đã chỉnh sửa [2026]".
 * Kết quả: public/data/ve-tinh.webp (+ ve-tinh.json: nguồn, ngày, độ phân giải).  Chạy: npm run anh
 */
import { readFile, writeFile } from 'node:fs/promises';
import { ghepAnh, MANH, NGAY, sangWebp } from './anh-ghep.mjs';

// Cách ghép không mây (lượt bay, ngày nền, vá mây / bóng mây): `tools/geo/anh-ghep.mjs` (dùng chung với vành đai - kế hoạch R2).
const PHAN_GIAI = 10; // mét / điểm ảnh

const mt = JSON.parse(await readFile(new URL('../../public/data/dia-hinh.json', import.meta.url), 'utf8'));
const rong = (mt.cot - 1) * mt.buoc, dai = (mt.hang - 1) * mt.buoc;
// Khung của lưới trong UTM: tây = gocE + x0, bắc = gocN - z0 (z của cảnh hướng NAM).
const tay = mt.gocUtm.e + mt.x0, bac = mt.gocUtm.n - mt.z0;
const { rgb, W, H } = await ghepAnh({ tay, bac, rong, dai, phanGiai: PHAN_GIAI });
const ra = new URL('../../public/data/', import.meta.url);
const tep = await sangWebp(rgb, W, H);
await writeFile(new URL('ve-tinh.webp', ra), tep);
await writeFile(new URL('ve-tinh.json', ra), JSON.stringify({
  rong: W, cao: H, phanGiaiMet: PHAN_GIAI, ngay: NGAY,
  nguon: 'Chứa dữ liệu Copernicus Sentinel đã chỉnh sửa (2025-2026), ảnh Sentinel-2 L2A ngày 03/02/2026, chỗ có mây vá bằng 8 lượt bay khác cùng mùa khô, qua kho mở AWS sentinel-cogs (Element 84)',
  soLuot: MANH.length,
}, null, 1));
console.log(`Xong: ${W} x ${H} điểm ảnh, ${(tep.length / 1024).toFixed(0)} kB.`);
