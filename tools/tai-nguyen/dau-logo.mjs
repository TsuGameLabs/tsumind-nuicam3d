/**
 * DẤU LOGO "Núi Cấm 3D" (bộ nhận diện L1, 23/10/2026) - dùng chung cho `dung-bieu-tuong.mjs` (favicon / biểu tượng) và
 * `dung-bo-logo.mjs` (bộ logo đầy đủ). Hình xã CẮT THEO RANH GIỚI từ ảnh vệ tinh Sentinel-2 (`public/data/ve-tinh.webp`, phủ đúng lưới
 * `dia-hinh.json`: điểm ảnh = (x - x0) / 10 m, (z - z0) / 10 m) + viền trắng + quầng sáng vàng nhạt quanh ranh giới (cùng kiểu ảnh xem
 * trước og) + bóng tối mềm bên dưới (để hình còn đọc được trên nền sáng - thanh thẻ trình duyệt chế độ sáng). Nền TRONG SUỐT.
 */
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const dh = JSON.parse(await readFile('public/data/dia-hinh.json', 'utf8'));
const vt = JSON.parse(await readFile('public/data/ve-tinh.json', 'utf8'));
const ranh = JSON.parse(await readFile('public/data/ranh-gioi.json', 'utf8'));
const m = vt.phanGiaiMet;
const vong = ranh.vong.map((r) => r.map(([x, z]) => [(x - dh.x0) / m, (z - dh.z0) / m]));
const xs = vong.flat().map((p) => p[0]); const ys = vong.flat().map((p) => p[1]);
const hop = { x: Math.floor(Math.min(...xs)), y: Math.floor(Math.min(...ys)) };
hop.w = Math.ceil(Math.max(...xs)) - hop.x; hop.h = Math.ceil(Math.max(...ys)) - hop.y;
/** Tỉ lệ cao / rộng của hình xã (~0.52). */
export const TI_LE = hop.h / hop.w;

/**
 * Dấu logo rộng `rong` px (phần hình xã), thêm lề `le` px mỗi phía cho quầng sáng / bóng. PNG RGBA.
 * `nho` (<= 48 px): tăng bão hòa / tương phản (ảnh mùa khô hơi nhạt), viền đậm hơn, quầng / bóng gọn lại.
 */
export const dauLogo = async (rong, { le = Math.round(rong * 0.06), nho = rong <= 48, sang = true, bong = true } = {}) => {
  const k = rong / hop.w; const cao = Math.round(hop.h * k);
  const W = rong + 2 * le; const H = cao + 2 * le;
  const d = vong.map((r) => `M${r.map(([x, y]) => `${((x - hop.x) * k + le).toFixed(2)},${((y - hop.y) * k + le).toFixed(2)}`).join('L')}Z`).join('');
  const vien = nho ? Math.max(1, rong / 20) : Math.max(1.2, rong / 160);
  const mo = nho ? 0.5 : Math.max(0.8, rong / 110);
  let anh = sharp('public/data/ve-tinh.webp').extract({ left: hop.x, top: hop.y, width: hop.w, height: hop.h }).resize(rong, cao, { kernel: 'lanczos3' });
  anh = nho ? anh.modulate({ saturation: 1.5, brightness: 1.08 }).linear(1.25, -18) : anh.modulate({ saturation: 1.25 }).linear(1.08, -6);
  const ruot = await anh.extend({ top: le, bottom: le, left: le, right: le, background: { r: 0, g: 0, b: 0, alpha: 0 } }).ensureAlpha()
    .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path d="${d}" fill="#fff"/></svg>`), blend: 'dest-in' }]).png().toBuffer();
  const lop = [];
  if (bong) lop.push(`<path d="${d}" transform="translate(0 ${(mo * 0.9).toFixed(2)})" fill="#020617" fill-opacity="0.55" stroke="#020617" stroke-opacity="0.55" stroke-width="${(vien * 2).toFixed(2)}" filter="url(#mo)"/>`);
  if (sang) lop.push(`<path d="${d}" fill="none" stroke="#fffbeb" stroke-opacity="${nho ? 0.6 : 0.8}" stroke-width="${(vien * (nho ? 1.8 : 3.2)).toFixed(2)}" stroke-linejoin="round" filter="url(#mo)"/>`);
  const nen = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><filter id="mo" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${mo.toFixed(2)}"/></filter></defs>${lop.join('')}</svg>`);
  const net = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path d="${d}" fill="none" stroke="#fff" stroke-width="${vien.toFixed(2)}" stroke-linejoin="round"/></svg>`);
  const buf = await sharp(nen).composite([{ input: ruot }, { input: net }]).png().toBuffer();
  return { buf, rong: W, cao: H };
};
