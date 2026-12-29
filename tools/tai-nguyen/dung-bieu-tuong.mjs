/**
 * ⚠️ Từ 12/11/2026 biểu tượng / favicon / og-image của TRÒ CHƠI theo bộ nhận diện TsuMIND (`tsumind-game-kit/tools/sinh-thuong-hieu.mjs`) -
 * công cụ này CHỈ còn dùng cho favicon STUDIO; chạy vào thư mục nháp rồi chép đúng hai tệp favicon-studio*.
 * BIỂU TƯỢNG "Núi Cấm 3D" (U2 23/10/2026, đổi theo bộ nhận diện L1 cùng ngày): dấu logo `dau-logo.mjs` (hình xã cắt theo ranh giới từ
 * ảnh vệ tinh + viền trắng + quầng sáng + bóng).
 *   node tools/tai-nguyen/dung-bieu-tuong.mjs [thư-mục-ra = public]
 * TRÒ CHƠI (cũ) - CHỈ dấu, nền TRONG SUỐT: favicon.svg (raster WebP nhúng, <= 6 kB), favicon.ico (16/32/48, PNG trong ICO),
 * favicon-32.png, icon-192.png, icon-512.png. Riêng apple-touch-icon.png (180) + icon-maskable-512.png giữ NỀN XANH ĐẬM tràn ô: iOS / Android
 * tô đen chỗ trong suốt và tự cắt khuôn, dấu nằm trong vùng an toàn.
 * STUDIO - dấu trên ô bo góc NỀN XANH DƯƠNG: favicon-studio.svg + favicon-studio-32.png (trang quan-tri / studio / ranh-gioi).
 * XEM TẬN MẮT trước khi ghi đè `public/` (chạy với thư mục nháp trước).
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import sharp from 'sharp';
import { dauLogo } from './dau-logo.mjs';

const RA = resolve(process.argv[2] ?? 'public');
const XANH_LA = ['#17694c', '#0b3b2c'];
const XANH_DUONG = ['#3b82f6', '#1e3a8a'];
const nenO = (c, [a, b], bo) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${c}" height="${c}"><defs><radialGradient id="g" cx="50%" cy="34%" r="78%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><rect width="${c}" height="${c}" rx="${bo}" fill="url(#g)"/></svg>`);

/** Biểu tượng cỡ `c`: dấu chiếm `ti` bề ngang (tính cả quầng), trên nền trong suốt hoặc ô màu `nen`. */
const bieuTuong = async (c, { nen = null, tran = false, ti = nen ? 0.86 : 1 } = {}) => {
  const nho = c <= 48;
  const tong = Math.round(c * (nho && nen && !tran ? 0.96 : ti));
  // Cỡ nhỏ: lề quầng 1 px (dấu dẹt ~2:1 - mỗi điểm ảnh đều quý), cỡ lớn ~5%.
  const le = nho ? 1 : Math.round(tong * 0.05);
  const { buf, rong, cao } = await dauLogo(tong - 2 * le, { le, nho, bong: !nen });
  const goc = nen ? sharp(nenO(c, nen, tran ? 0 : Math.round(c * 0.22))) : sharp({ create: { width: c, height: c, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });
  return goc.composite([{ input: buf, left: Math.round((c - rong) / 2), top: Math.round((c - cao) / 2) }]).png({ compressionLevel: 9, palette: true, quality: 92, dither: 0.6 }).toBuffer();
};

/** ICO chứa PNG (mọi trình duyệt hiện hành đọc được). */
const ico = (anh) => {
  const dau = Buffer.alloc(6 + anh.length * 16);
  dau.writeUInt16LE(0, 0); dau.writeUInt16LE(1, 2); dau.writeUInt16LE(anh.length, 4);
  let vt = dau.length;
  anh.forEach(({ c, buf }, i) => {
    const o = 6 + i * 16;
    dau[o] = c >= 256 ? 0 : c; dau[o + 1] = c >= 256 ? 0 : c; dau.writeUInt16LE(1, o + 4); dau.writeUInt16LE(32, o + 6);
    dau.writeUInt32LE(buf.length, o + 8); dau.writeUInt32LE(vt, o + 12); vt += buf.length;
  });
  return Buffer.concat([dau, ...anh.map((a) => a.buf)]);
};

/** SVG 112 x 112: ô nền vector (nếu có) + dấu raster WebP nhúng - hạ chất lượng tới khi <= 6 kB. */
const svg = async (nen) => {
  const tong = nen ? 100 : 112; const le = 3;
  const { buf, rong, cao } = await dauLogo(tong - 2 * le, { le, nho: true, bong: !nen });
  const o = nen ? `<defs><radialGradient id="g" cx="50%" cy="34%" r="78%"><stop offset="0" stop-color="${nen[0]}"/><stop offset="1" stop-color="${nen[1]}"/></radialGradient></defs><rect width="112" height="112" rx="24" fill="url(#g)"/>` : '';
  for (const q of [82, 74, 66, 58, 50, 42]) {
    const webp = await sharp(buf).webp({ quality: q, alphaQuality: 70, effort: 6 }).toBuffer();
    const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 112">${o}<image x="${((112 - rong) / 2).toFixed(1)}" y="${((112 - cao) / 2).toFixed(1)}" width="${rong}" height="${cao}" href="data:image/webp;base64,${webp.toString('base64')}"/></svg>\n`;
    if (s.length <= 6144 || q === 42) return Buffer.from(s);
  }
};

await mkdir(RA, { recursive: true });
const ghi = async (ten, buf) => { await writeFile(join(RA, ten), buf); console.log(`${ten.padEnd(24)} ${String(buf.length).padStart(7)} B`); };
const nhoNhat = await Promise.all([16, 32, 48].map(async (c) => ({ c, buf: await bieuTuong(c) })));
await ghi('favicon.ico', ico(nhoNhat));
await ghi('favicon-32.png', nhoNhat[1].buf);
await ghi('favicon.svg', await svg(null));
await ghi('icon-192.png', await bieuTuong(192));
await ghi('icon-512.png', await bieuTuong(512));
await ghi('apple-touch-icon.png', await bieuTuong(180, { nen: XANH_LA, tran: true, ti: 0.8 }));
await ghi('icon-maskable-512.png', await bieuTuong(512, { nen: XANH_LA, tran: true, ti: 0.72 }));
await ghi('favicon-studio.svg', await svg(XANH_DUONG));
await ghi('favicon-studio-32.png', await bieuTuong(32, { nen: XANH_DUONG }));
