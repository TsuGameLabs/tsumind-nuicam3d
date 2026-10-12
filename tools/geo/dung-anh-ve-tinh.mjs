/**
 * ẢNH VỆ TINH phủ lên địa hình (Giai đoạn 1): Sentinel-2 L2A màu thật (TCI, 10 m), kho mở AWS `sentinel-cogs`.
 *
 * Hai mảnh ảnh cùng MỘT lượt bay (03/02/2026, mây 2-9%) phủ kín xã; cả hai đã ở UTM 48N (EPSG:32648) - CÙNG hệ với cảnh,
 * nên không phải chiếu lại: chỉ cắt đúng khung của lưới độ cao và lấy mẫu lại về 10 m. Đọc theo khoảng byte (COG), không
 * tải cả tệp.
 *
 * Giấy phép: dữ liệu Copernicus Sentinel dùng tự do, phải ghi "Chứa dữ liệu Copernicus Sentinel đã chỉnh sửa [2026]".
 * Kết quả: public/data/ve-tinh.webp (+ ve-tinh.json: nguồn, ngày, độ phân giải).  Chạy: npm run anh
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fromUrl } from 'geotiff';
import sharp from 'sharp';

const GOC = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/48/P';
// Thứ tự = thứ tự ƯU TIÊN khi hai mảnh chồng nhau (mảnh ít mây đứng trước).
const MANH = [`${GOC}/WS/2026/2/S2C_48PWS_20260203_0_L2A/TCI.tif`, `${GOC}/VS/2026/2/S2C_48PVS_20260203_0_L2A/TCI.tif`];
const NGAY = '2026-02-03';
const PHAN_GIAI = 10; // mét / điểm ảnh

const mt = JSON.parse(await readFile(new URL('../../public/data/dia-hinh.json', import.meta.url), 'utf8'));
const rong = (mt.cot - 1) * mt.buoc, dai = (mt.hang - 1) * mt.buoc;
const W = Math.round(rong / PHAN_GIAI), H = Math.round(dai / PHAN_GIAI);
// Khung của lưới trong UTM: tây = gocE + x0, bắc = gocN - z0 (z của cảnh hướng NAM).
const tay = mt.gocUtm.e + mt.x0, bac = mt.gocUtm.n - mt.z0;
const rgb = new Uint8Array(W * H * 3);
const daCo = new Uint8Array(W * H);

for (const url of MANH) {
  const tiff = await fromUrl(url);
  const anh = await tiff.getImage();
  const [w, s, e, n] = anh.getBoundingBox();
  const px = anh.getResolution()[0];
  // Phần giao của khung lưới với mảnh này, tính theo điểm ảnh của mảnh.
  const c0 = Math.max(0, Math.floor((tay - w) / px)), c1 = Math.min(anh.getWidth(), Math.ceil((tay + rong - w) / px));
  const r0 = Math.max(0, Math.floor((n - bac) / px)), r1 = Math.min(anh.getHeight(), Math.ceil((n - (bac - dai)) / px));
  if (c1 <= c0 || r1 <= r0) { console.log(`Bỏ qua (không giao): ${url.slice(-40)}`); continue; }
  const [R, G, B] = await anh.readRasters({ window: [c0, r0, c1, r1] });
  const cw = c1 - c0;
  let lay = 0;
  for (let y = 0; y < H; y += 1) {
    const N = bac - (y + 0.5) * PHAN_GIAI;
    const ry = Math.floor((n - N) / px) - r0;
    if (ry < 0 || ry >= r1 - r0) continue;
    for (let x = 0; x < W; x += 1) {
      const i = y * W + x;
      if (daCo[i]) continue;
      const E = tay + (x + 0.5) * PHAN_GIAI;
      const rx = Math.floor((E - w) / px) - c0;
      if (rx < 0 || rx >= cw) continue;
      const k = ry * cw + rx;
      // TCI dùng 0,0,0 làm "không có dữ liệu" ở rìa dải quét.
      if (R[k] === 0 && G[k] === 0 && B[k] === 0) continue;
      rgb[i * 3] = R[k]; rgb[i * 3 + 1] = G[k]; rgb[i * 3 + 2] = B[k];
      daCo[i] = 1; lay += 1;
    }
  }
  console.log(`${url.slice(-40)}: lấy ${lay} điểm ảnh`);
}

const thieu = daCo.reduce((a, v) => a + (v ? 0 : 1), 0);
if (thieu) console.warn(`CẢNH BÁO: ${thieu} điểm ảnh (${((thieu / (W * H)) * 100).toFixed(2)}%) không có dữ liệu.`);
const ra = new URL('../../public/data/', import.meta.url);
// Ảnh L2A mùa khô hơi tối và nhạt - nâng nhẹ sáng/bão hoà cho cảnh ngoài trời, KHÔNG làm sai màu đất/lúa.
const tep = await sharp(Buffer.from(rgb.buffer), { raw: { width: W, height: H, channels: 3 } })
  .modulate({ brightness: 1.12, saturation: 1.15 })
  .webp({ quality: 82 })
  .toBuffer();
await writeFile(new URL('ve-tinh.webp', ra), tep);
await writeFile(new URL('ve-tinh.json', ra), JSON.stringify({
  rong: W, cao: H, phanGiaiMet: PHAN_GIAI, ngay: NGAY,
  nguon: 'Chứa dữ liệu Copernicus Sentinel đã chỉnh sửa (2026), ảnh Sentinel-2 L2A qua kho mở AWS sentinel-cogs (Element 84)',
}, null, 1));
console.log(`Xong: ${W} x ${H} điểm ảnh, ${(tep.length / 1024).toFixed(0)} kB.`);
