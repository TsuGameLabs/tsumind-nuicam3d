/**
 * BỘ LOGO "Núi Cấm 3D" (bộ nhận diện L1, 23/10/2026) - CHỈ HÌNH, KHÔNG CHỮ: dấu `dau-logo.mjs` (hình xã cắt theo ranh giới từ ảnh vệ tinh
 * + viền trắng + quầng sáng + bóng). Logo / favicon không mang chữ "Núi Cấm 3D", dòng phụ hay tên miền (người dùng chốt 23/10).
 *   node tools/tai-nguyen/dung-bo-logo.mjs [thư-mục-ra = docs/thuong-hieu]
 * Ra: dau-<cỡ>.png (nền trong suốt), o-tro-choi.png / o-studio.png (ô 1024 bo góc nền xanh lá / xanh dương), tong-quan.png (tờ xem nhanh
 * trên nền tối / sáng). KHÔNG vào bản build: tài liệu nhận diện. Favicon dựng riêng bằng `dung-bieu-tuong.mjs`.
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import sharp from 'sharp';
import { dauLogo } from './dau-logo.mjs';

const RA = resolve(process.argv[2] ?? 'docs/thuong-hieu');
await mkdir(RA, { recursive: true });
const nen = (png) => sharp(png).png({ compressionLevel: 9, palette: true, quality: 94 }).toBuffer();
const ghi = async (ten, buf) => {
  await writeFile(join(RA, ten), buf);
  const { width, height } = await sharp(buf).metadata();
  console.log(`${ten.padEnd(18)} ${width}x${height} ${String(buf.length).padStart(8)} B`);
};
const dau = await dauLogo(1200, { le: 60 });
for (const c of [1024, 512, 256]) await ghi(`dau-${c}.png`, await nen(await sharp(dau.buf).resize(c).png().toBuffer()));

/** Ô 1024 bo góc nền chuyển màu `a` -> `b`, dấu chiếm 84% bề ngang (không bóng - nền đã tối). */
const o = async (a, b) => {
  const c = 1024;
  const { buf, rong, cao } = await dauLogo(820, { le: 33, bong: false });
  const ve = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${c}" height="${c}"><defs><radialGradient id="g" cx="50%" cy="34%" r="78%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><rect width="${c}" height="${c}" rx="225" fill="url(#g)"/></svg>`);
  return nen(await sharp(ve).composite([{ input: buf, left: Math.round((c - rong) / 2), top: Math.round((c - cao) / 2) }]).png().toBuffer());
};
const oTroChoi = await o('#17694c', '#0b3b2c');
const oStudio = await o('#3b82f6', '#1e3a8a');
await ghi('o-tro-choi.png', oTroChoi);
await ghi('o-studio.png', oStudio);

// Tờ xem nhanh 1600 x 900: dấu trên nền tối | nền sáng, hàng dưới hai ô biểu tượng.
const nho = async (b, w) => sharp(b).resize(w).png().toBuffer();
const d640 = await nho(dau.buf, 640); const h640 = (await sharp(d640).metadata()).height;
const khung = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="800" height="900" fill="#0f172a"/><rect x="800" width="800" height="900" fill="#f8fafc"/></svg>');
await ghi('tong-quan.png', await nen(await sharp(khung).composite([
  { input: d640, left: 80, top: Math.round(260 - h640 / 2) }, { input: d640, left: 880, top: Math.round(260 - h640 / 2) },
  { input: await nho(oTroChoi, 260), left: 270, top: 580 }, { input: await nho(oStudio, 260), left: 1070, top: 580 },
]).png().toBuffer()));
