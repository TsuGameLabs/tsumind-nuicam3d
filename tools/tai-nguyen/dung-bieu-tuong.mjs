/**
 * BIỂU TƯỢNG "Núi Cấm 3D" (kế hoạch U2, 23/10/2026): ô vuông bo góc nền xanh đậm + hình xã CẮT THEO RANH GIỚI từ ảnh vệ tinh Sentinel-2
 * (`public/data/ve-tinh.webp`, phủ đúng lưới địa hình `dia-hinh.json`: điểm ảnh = (x - x0) / 10 m, (z - z0) / 10 m) + viền trắng mảnh.
 *   node tools/tai-nguyen/dung-bieu-tuong.mjs [thư-mục-ra = public]
 * Ra: favicon.svg (raster WebP nhúng, <= 6 kB), favicon.ico (16/32/48, PNG trong ICO), favicon-32.png, apple-touch-icon.png (180, nền
 * tràn - iOS tự bo), icon-192.png, icon-512.png, icon-maskable-512.png (hình trong vùng an toàn 80%). Cỡ <= 48 px: tăng tương phản +
 * viền đậm hơn để còn đọc được hình xã. XEM TẬN MẮT trước khi ghi đè `public/` (chạy với thư mục nháp trước).
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import sharp from 'sharp';

const RA = resolve(process.argv[2] ?? 'public');
const NEN = '#0b3b2c';
const dh = JSON.parse(await readFile('public/data/dia-hinh.json', 'utf8'));
const vt = JSON.parse(await readFile('public/data/ve-tinh.json', 'utf8'));
const ranh = JSON.parse(await readFile('public/data/ranh-gioi.json', 'utf8'));
const m = vt.phanGiaiMet;
const vong = ranh.vong.map((r) => r.map(([x, z]) => [(x - dh.x0) / m, (z - dh.z0) / m]));
const xs = vong.flat().map((p) => p[0]); const ys = vong.flat().map((p) => p[1]);
const hop = { x: Math.floor(Math.min(...xs)), y: Math.floor(Math.min(...ys)) };
hop.w = Math.ceil(Math.max(...xs)) - hop.x; hop.h = Math.ceil(Math.max(...ys)) - hop.y;

/** Hình xã (RGBA) cỡ `rong` px theo chiều ngang, nền trong suốt, viền trắng `vien` px. */
const hinhXa = async (rong, vien, nho) => {
  const k = rong / hop.w; const cao = Math.round(hop.h * k);
  const d = vong.map((r) => `M${r.map(([x, y]) => `${((x - hop.x) * k).toFixed(2)},${((y - hop.y) * k).toFixed(2)}`).join('L')}Z`).join('');
  let anh = sharp('public/data/ve-tinh.webp').extract({ left: hop.x, top: hop.y, width: hop.w, height: hop.h }).resize(rong, cao, { kernel: 'lanczos3' });
  // Cỡ nhỏ: ảnh vệ tinh mùa khô hơi nhạt -> tăng bão hòa / tương phản để ra mảng xanh - nâu rõ.
  anh = nho ? anh.modulate({ saturation: 1.5, brightness: 1.08 }).linear(1.25, -18) : anh.modulate({ saturation: 1.2 }).linear(1.08, -6);
  const mat = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${rong}" height="${cao}"><path d="${d}" fill="#fff"/></svg>`);
  const cat = await anh.ensureAlpha().composite([{ input: mat, blend: 'dest-in' }]).png().toBuffer();
  const net = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${rong}" height="${cao}"><path d="${d}" fill="none" stroke="#fff" stroke-width="${vien}" stroke-linejoin="round"/></svg>`);
  return { buf: await sharp(cat).composite([{ input: net }]).png().toBuffer(), cao };
};

/** Biểu tượng cỡ `c`: nền bo góc (hoặc tràn), hình xã chiếm `ti` bề ngang. */
const bieuTuong = async (c, { tran = false, ti = 0.86 } = {}) => {
  const nho = c <= 48;
  // Cỡ nhỏ: hình xã gần tràn ô (xã dẹt ~2:1 - chiếm ít điểm ảnh).
  const rong = Math.round(c * (nho && !tran ? 0.96 : ti));
  const vien = nho ? Math.max(1, c / 20) : Math.max(1.2, c / 110);
  const { buf, cao } = await hinhXa(rong, vien, nho);
  const bo = tran ? 0 : Math.round(c * 0.22);
  const nen = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${c}" height="${c}"><defs><radialGradient id="g" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#17694c"/><stop offset="1" stop-color="${NEN}"/></radialGradient></defs><rect width="${c}" height="${c}" rx="${bo}" fill="url(#g)"/></svg>`);
  return sharp(nen).composite([{ input: buf, left: Math.round((c - rong) / 2), top: Math.round((c - cao) / 2) }]).png({ compressionLevel: 9, palette: true, quality: 92, dither: 0.6 }).toBuffer();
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

await mkdir(RA, { recursive: true });
const ghi = async (ten, buf) => { await writeFile(join(RA, ten), buf); console.log(`${ten.padEnd(24)} ${String(buf.length).padStart(7)} B`); };
const nhoNhat = await Promise.all([16, 32, 48].map(async (c) => ({ c, buf: await bieuTuong(c) })));
await ghi('favicon.ico', ico(nhoNhat));
await ghi('favicon-32.png', nhoNhat[1].buf);
await ghi('apple-touch-icon.png', await bieuTuong(180, { tran: true, ti: 0.8 }));
await ghi('icon-192.png', await bieuTuong(192));
await ghi('icon-512.png', await bieuTuong(512));
await ghi('icon-maskable-512.png', await bieuTuong(512, { tran: true, ti: 0.72 }));
// SVG: nền + bo góc là vector (sắc mọi cỡ), hình xã là WebP 96 px nhúng - giữ dưới 6 kB.
for (const q of [80, 70, 60, 50, 40]) {
  const { buf, cao } = await hinhXa(96, 1.4, true);
  const webp = await sharp(buf).webp({ quality: q, alphaQuality: 80, effort: 6 }).toBuffer();
  const y = ((112 - cao) / 2).toFixed(1);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 112"><defs><radialGradient id="g" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#17694c"/><stop offset="1" stop-color="${NEN}"/></radialGradient></defs><rect width="112" height="112" rx="24" fill="url(#g)"/><image x="8" y="${y}" width="96" height="${cao}" href="data:image/webp;base64,${webp.toString('base64')}"/></svg>\n`;
  if (svg.length <= 6144 || q === 40) { await ghi('favicon.svg', Buffer.from(svg)); break; }
}
