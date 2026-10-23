/**
 * ẢNH XEM TRƯỚC KHI CHIA SẺ LINK (og:image, kế hoạch U2, 23/10/2026): 1200x630 JPEG <= 300 kB.
 *   CHROME=<chromium> node tools/tai-nguyen/dung-anh-xem-truoc.mjs [thư-mục-ra = public]
 * Nền = ảnh vệ tinh Sentinel-2 quanh xã (`public/data/ve-tinh.webp`), ngoài ranh giới tối đi, ranh giới viền sáng; chữ "Núi Cấm" phông
 * Be Vietnam Pro Black (OFL - `nguon/phong/`, CHỈ dùng lúc dựng ảnh, không nạp vào trang) trắng có bóng + "3D" trong khối chuyển màu xanh
 * lá - vàng; dòng phụ "Tham quan xã Núi Cấm, An Giang" + `3d.xanuicam.vn`. Dựng HTML -> chụp bằng Chromium của `playwright-core`.
 * Tên tệp có mã băm nội dung (Zalo / Facebook lưu đệm ảnh xem trước rất lâu): `og-nui-cam-3d.<băm8>.jpg`; in ra tên để sửa thẻ og.
 */
import { readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import sharp from 'sharp';

const RA = resolve(process.argv[2] ?? 'public');
const W = 1200; const H = 630;
const dh = JSON.parse(await readFile('public/data/dia-hinh.json', 'utf8'));
const vt = JSON.parse(await readFile('public/data/ve-tinh.json', 'utf8'));
const ranh = JSON.parse(await readFile('public/data/ranh-gioi.json', 'utf8'));
const m = vt.phanGiaiMet;
const vong = ranh.vong.map((r) => r.map(([x, z]) => [(x - dh.x0) / m, (z - dh.z0) / m]));
const xs = vong.flat().map((p) => p[0]); const ys = vong.flat().map((p) => p[1]);
// Khung cắt: bao ranh giới + lề 6%, nới theo tỉ lệ 1200:630, kẹp trong ảnh.
const cx = (Math.min(...xs) + Math.max(...xs)) / 2; const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
let kw = (Math.max(...xs) - Math.min(...xs)) * 1.12; let kh = (Math.max(...ys) - Math.min(...ys)) * 1.12;
if (kw / kh > W / H) kh = kw * H / W; else kw = kh * W / H;
kw = Math.min(kw, vt.rong); kh = Math.min(kh, vt.cao);
const k0 = { left: Math.max(0, Math.round(cx - kw / 2)), top: Math.max(0, Math.round(cy - kh / 2)) };
k0.width = Math.min(vt.rong - k0.left, Math.round(kw)); k0.height = Math.min(vt.cao - k0.top, Math.round(kh));
const s = W / k0.width;
const d = vong.map((r) => `M${r.map(([x, y]) => `${((x - k0.left) * s).toFixed(1)},${((y - k0.top) * (H / k0.height)).toFixed(1)}`).join('L')}Z`).join('');
const nen = await sharp('public/data/ve-tinh.webp').extract(k0).resize(W, H, { fit: 'fill', kernel: 'lanczos3' }).modulate({ saturation: 1.25 }).png().toBuffer();
const b64 = (b) => b.toString('base64');
const phong = async (t) => b64(await readFile(new URL(`nguon/phong/${t}`, import.meta.url)));

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: BVP; font-weight: 900; src: url(data:font/ttf;base64,${await phong('BeVietnamPro-Black.ttf')}); }
@font-face { font-family: BVP; font-weight: 600; src: url(data:font/ttf;base64,${await phong('BeVietnamPro-SemiBold.ttf')}); }
html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #06140f; }
.nen { position: absolute; inset: 0; background: url(data:image/png;base64,${b64(nen)}) 0 0 / ${W}px ${H}px; }
svg { position: absolute; inset: 0; }
.chu { position: absolute; left: 64px; bottom: 58px; font-family: BVP, sans-serif; color: #fff; }
.ten { display: flex; align-items: center; gap: 22px; margin: 0; font-size: 112px; font-weight: 900; line-height: 1; letter-spacing: -0.01em; text-shadow: 0 4px 24px rgb(0 0 0 / 0.6), 0 2px 4px rgb(0 0 0 / 0.5); }
.ba-d { display: inline-block; padding: 8px 22px 14px; border-radius: 22px; font-size: 92px; color: #052e16; text-shadow: none; background: linear-gradient(135deg, #4ade80, #a3e635 55%, #facc15); box-shadow: 0 8px 30px rgb(250 204 21 / 0.35), inset 0 -4px 0 rgb(0 0 0 / 0.12); }
.phu { margin: 20px 0 0; font-size: 38px; font-weight: 600; text-shadow: 0 2px 12px rgb(0 0 0 / 0.7); }
.web { position: absolute; right: 52px; top: 40px; padding: 10px 20px; border-radius: 999px; font: 600 28px BVP, sans-serif; color: #fff; background: rgb(2 6 23 / 0.55); box-shadow: inset 0 0 0 2px rgb(255 255 255 / 0.25); }
</style></head><body><div class="nen"></div>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
<mask id="ngoai"><rect width="${W}" height="${H}" fill="#fff"/><path d="${d}" fill="#000"/></mask>
<linearGradient id="toi" x1="0" y1="0" x2="0" y2="1"><stop offset="0.35" stop-color="#020617" stop-opacity="0"/><stop offset="1" stop-color="#020617" stop-opacity="0.78"/></linearGradient>
<filter id="sang" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6"/></filter></defs>
<rect width="${W}" height="${H}" fill="#020617" fill-opacity="0.62" mask="url(#ngoai)"/>
<path d="${d}" fill="none" stroke="#fef9c3" stroke-width="10" stroke-opacity="0.55" filter="url(#sang)"/>
<path d="${d}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/>
<rect width="${W}" height="${H}" fill="url(#toi)"/></svg>
<div class="web">3d.xanuicam.vn</div>
<div class="chu"><p class="ten">Núi Cấm <span class="ba-d">3D</span></p><p class="phu">Tham quan xã Núi Cấm, An Giang</p></div>
</body></html>`;

const { chromium } = createRequire(resolve('.') + '/')('playwright-core');
const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
const p = await br.newPage({ viewport: { width: W, height: H } });
await p.setContent(html);
await p.evaluate(() => document.fonts.ready);
const png = await p.screenshot({ type: 'png' });
await br.close();
let jpg = null;
for (const q of [86, 82, 78, 74, 70]) { jpg = await sharp(png).jpeg({ quality: q, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer(); if (jpg.length <= 300 * 1024) break; }
const bam = createHash('sha256').update(jpg).digest('hex').slice(0, 8);
for (const f of await readdir(RA)) if (/^og-nui-cam-3d\.[0-9a-f]{8}\.jpg$/.test(f)) await rm(join(RA, f));
const ten = `og-nui-cam-3d.${bam}.jpg`;
await writeFile(join(RA, ten), jpg);
console.log(`${ten} ${jpg.length} B`);
