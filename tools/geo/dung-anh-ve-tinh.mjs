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
import { fromUrl } from 'geotiff';
import sharp from 'sharp';

const GOC = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/48/P';
/**
 * ẢNH GHÉP KHÔNG MÂY (13/10/2026): thay vì MỘT lượt bay (còn vài cụm mây trên núi), lấy mọi lượt bay ít mây (< 12%) của mùa khô
 * 11/2025 - 04/2026 trên hai mảnh 48PWS / 48PVS và với MỖI điểm ảnh chọn mẫu có ĐỘ SÁNG TRUNG VỊ: mây (rất sáng) và bóng mây
 * (rất tối) nằm ở hai đầu nên bị loại. Chọn nguyên một mẫu (không trung bình từng kênh) để màu vẫn là màu thật của một ngày.
 * NHƯNG chỉ thay ở chỗ CÓ MÂY / BÓNG MÂY: ghép trung vị cả ảnh làm đồng lúa loang lổ (mỗi thửa một mùa vụ). Nền vẫn là lượt bay
 * 03/02/2026 (`NEN`); điểm ảnh của nền bị coi là mây khi trắng-sáng hơn hẳn trung vị, là bóng khi tối hơn hẳn; mặt nạ nới 4 điểm.
 * Danh sách ghi CỨNG để chạy lại ra đúng ảnh cũ; tra lượt bay mới ở https://earth-search.aws.element84.com/v1 (sentinel-2-l2a).
 */
const LUOT = [
  'WS/2025/11/S2B_48PWS_20251130_0_L2A', 'VS/2025/11/S2B_48PVS_20251130_0_L2A', 'VS/2025/12/S2A_48PVS_20251207_0_L2A',
  'VS/2026/1/S2B_48PVS_20260109_0_L2A', 'VS/2026/1/S2C_48PVS_20260124_0_L2A', 'WS/2026/2/S2C_48PWS_20260203_0_L2A',
  'VS/2026/2/S2C_48PVS_20260203_0_L2A', 'WS/2026/3/S2C_48PWS_20260325_0_L2A', 'VS/2026/4/S2C_48PVS_20260414_0_L2A',
];
const MANH = LUOT.map((l) => `${GOC}/${l}/TCI.tif`);
const NGAY = '2026-02-03';
const NEN = '20260203';
const PHAN_GIAI = 10; // mét / điểm ảnh

const mt = JSON.parse(await readFile(new URL('../../public/data/dia-hinh.json', import.meta.url), 'utf8'));
const rong = (mt.cot - 1) * mt.buoc, dai = (mt.hang - 1) * mt.buoc;
const W = Math.round(rong / PHAN_GIAI), H = Math.round(dai / PHAN_GIAI);
// Khung của lưới trong UTM: tây = gocE + x0, bắc = gocN - z0 (z của cảnh hướng NAM).
const tay = mt.gocUtm.e + mt.x0, bac = mt.gocUtm.n - mt.z0;
const rgb = new Uint8Array(W * H * 3);
const daCo = new Uint8Array(W * H);
/** Mọi mẫu của từng điểm ảnh: tối đa `MANH.length` bộ ba RGB. */
const mau = new Uint8Array(W * H * 3 * MANH.length);
const nen = new Uint8Array(W * H * 3);
const coNen = new Uint8Array(W * H);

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
      const E = tay + (x + 0.5) * PHAN_GIAI;
      const rx = Math.floor((E - w) / px) - c0;
      if (rx < 0 || rx >= cw) continue;
      const k = ry * cw + rx;
      // TCI dùng 0,0,0 làm "không có dữ liệu" ở rìa dải quét.
      if (R[k] === 0 && G[k] === 0 && B[k] === 0) continue;
      const o = (i * MANH.length + daCo[i]) * 3;
      mau[o] = R[k]; mau[o + 1] = G[k]; mau[o + 2] = B[k];
      daCo[i] += 1; lay += 1;
      if (url.includes(NEN) && !coNen[i]) { nen[i * 3] = R[k]; nen[i * 3 + 1] = G[k]; nen[i * 3 + 2] = B[k]; coNen[i] = 1; }
    }
  }
  console.log(`${url.slice(-40)}: lấy ${lay} điểm ảnh`);
}

// Chọn mẫu có độ sáng trung vị cho từng điểm ảnh.
const thuTu = [];
for (let i = 0; i < W * H; i += 1) {
  const n = daCo[i];
  if (!n) continue;
  thuTu.length = 0;
  for (let k = 0; k < n; k += 1) {
    const o = (i * MANH.length + k) * 3;
    thuTu.push([mau[o] * 0.299 + mau[o + 1] * 0.587 + mau[o + 2] * 0.114, o]);
  }
  thuTu.sort((a, b) => a[0] - b[0]);
  // Số mẫu chẵn thì lấy mẫu TỐI hơn trong hai mẫu giữa: lệch về phía không mây.
  const o = thuTu[(n - 1) >> 1][1];
  rgb[i * 3] = mau[o]; rgb[i * 3 + 1] = mau[o + 1]; rgb[i * 3 + 2] = mau[o + 2];
}
// Mặt nạ mây / bóng mây của ảnh nền, so với ảnh trung vị vừa dựng; nới rộng 4 điểm ảnh để nuốt cả viền mờ của mây.
const sang = (a, i) => a[i * 3] * 0.299 + a[i * 3 + 1] * 0.587 + a[i * 3 + 2] * 0.114;
const xau = new Uint8Array(W * H);
for (let i = 0; i < W * H; i += 1) {
  if (!coNen[i]) { xau[i] = 1; continue; }
  const sn = sang(nen, i);
  const st = sang(rgb, i);
  const nhat = Math.min(nen[i * 3], nen[i * 3 + 1], nen[i * 3 + 2]);
  if (sn - st > 45 && nhat > 120) xau[i] = 1; // mây
  else if (st - sn > 22 && sn < 42) xau[i] = 2; // CÓ THỂ là bóng mây - chỉ nhận khi gần một đám mây (dưới)
}
// Ruộng lúa xanh tối của tháng 2 cũng "tối hơn trung vị" y như bóng mây (đo: không lọc thì 54% ảnh bị thay, đồng loang lổ).
// Bóng thật luôn nằm cạnh mây: chia khối 16 điểm ảnh, bóng chỉ được nhận khi trong vòng 2 khối có một ĐÁM mây (>= 64 điểm).
const KHOI = 16;
const KW = Math.ceil(W / KHOI), KH = Math.ceil(H / KHOI);
const dem = new Uint16Array(KW * KH);
const khoiCua = (i) => Math.floor(Math.floor(i / W) / KHOI) * KW + Math.floor((i % W) / KHOI);
for (let i = 0; i < W * H; i += 1) if (xau[i] === 1) dem[khoiCua(i)] += 1;
/** Có khối nào trong vòng `bk` khối quanh điểm ảnh `i` chứa ít nhất `nguong` điểm mây không. */
const ganMay = (i, bk, nguong) => {
  const ky = Math.floor(Math.floor(i / W) / KHOI), kx = Math.floor((i % W) / KHOI);
  for (let dy = -bk; dy <= bk; dy += 1) for (let dx = -bk; dx <= bk; dx += 1) {
    const yy = ky + dy, xx = kx + dx;
    if (yy >= 0 && yy < KH && xx >= 0 && xx < KW && dem[yy * KW + xx] >= nguong) return true;
  }
  return false;
};
for (let i = 0; i < W * H; i += 1) {
  // Điểm "mây" lẻ loi (mái tôn, đất trắng mới cày) không phải mây: mây thật luôn thành ĐÁM.
  if (xau[i] === 1) xau[i] = ganMay(i, 1, 24) ? 1 : 0;
  else if (xau[i] === 2) xau[i] = ganMay(i, 2, 64) ? 1 : 0;
}
const NOI = 4;
const mo = new Uint8Array(W * H);
let soThay = 0;
for (let y = 0; y < H; y += 1) {
  for (let x = 0; x < W; x += 1) {
    let co = 0;
    for (let dy = -NOI; dy <= NOI && !co; dy += 1) {
      for (let dx = -NOI; dx <= NOI && !co; dx += 1) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && xx < W && yy >= 0 && yy < H && xau[yy * W + xx]) co = 1;
      }
    }
    mo[y * W + x] = co;
  }
}
for (let i = 0; i < W * H; i += 1) {
  if (mo[i]) { soThay += 1; continue; }
  rgb[i * 3] = nen[i * 3]; rgb[i * 3 + 1] = nen[i * 3 + 1]; rgb[i * 3 + 2] = nen[i * 3 + 2];
}
console.log(`Thay ${((soThay / (W * H)) * 100).toFixed(1)}% điểm ảnh của nền (mây / bóng mây) bằng mẫu trung vị.`);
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
  nguon: 'Chứa dữ liệu Copernicus Sentinel đã chỉnh sửa (2025-2026), ảnh Sentinel-2 L2A ngày 03/02/2026, chỗ có mây vá bằng 8 lượt bay khác cùng mùa khô, qua kho mở AWS sentinel-cogs (Element 84)',
  soLuot: MANH.length,
}, null, 1));
console.log(`Xong: ${W} x ${H} điểm ảnh, ${(tep.length / 1024).toFixed(0)} kB.`);
