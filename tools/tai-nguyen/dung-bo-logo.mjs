/**
 * BỘ LOGO "Núi Cấm 3D" (bộ nhận diện L1, 23/10/2026) - dấu `dau-logo.mjs` + chữ "Núi Cấm" phông Be Vietnam Pro Black + khối "3D" chuyển
 * màu xanh lá - vàng (cùng kiểu ảnh xem trước og) + dòng phụ. Dựng HTML -> chụp nền trong suốt bằng Chromium của `playwright-core`.
 *   CHROME=<chromium> node tools/tai-nguyen/dung-bo-logo.mjs [thư-mục-ra = docs/thuong-hieu]
 * Ra (PNG x2 - ngang ~2340 px, doc ~1420 px; nền trong suốt trừ ô biểu tượng): dau-<cỡ>.png (chỉ dấu), ngang-nen-toi / ngang-nen-sang (dấu trái + chữ, chữ trắng / xanh đậm),
 * doc-nen-toi / doc-nen-sang (dấu trên, chữ dưới), o-tro-choi / o-studio (ô bo góc nền xanh lá / xanh dương), tong-quan.png (tờ xem nhanh).
 * KHÔNG vào bản build: tài liệu nhận diện cho văn bản, mạng xã hội, biển bảng. Favicon dựng riêng bằng `dung-bieu-tuong.mjs`.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import sharp from 'sharp';
import { dauLogo } from './dau-logo.mjs';

const RA = resolve(process.argv[2] ?? 'docs/thuong-hieu');
await mkdir(RA, { recursive: true });
const b64 = (b) => b.toString('base64');
const phong = async (t) => b64(await readFile(new URL(`nguon/phong/${t}`, import.meta.url)));
const dau = await dauLogo(1200, { le: 60 });
const DAU = `data:image/png;base64,${b64(dau.buf)}`;

const CSS = `@font-face { font-family: BVP; font-weight: 900; src: url(data:font/ttf;base64,${await phong('BeVietnamPro-Black.ttf')}); }
@font-face { font-family: BVP; font-weight: 600; src: url(data:font/ttf;base64,${await phong('BeVietnamPro-SemiBold.ttf')}); }
html, body { margin: 0; background: transparent; }
.k { display: inline-flex; align-items: center; font-family: BVP, sans-serif; padding: 24px; }
.k.doc { flex-direction: column; text-align: center; }
.ten { display: flex; align-items: center; gap: 0.2em; margin: 0; font-weight: 900; line-height: 1; letter-spacing: -0.01em; white-space: nowrap; }
.ba-d { display: inline-block; padding: 0.07em 0.2em 0.12em; border-radius: 0.2em; font-size: 0.82em; color: #052e16; background: linear-gradient(135deg, #4ade80, #a3e635 55%, #facc15); box-shadow: 0 0.07em 0.27em rgb(250 204 21 / 0.35), inset 0 -0.035em 0 rgb(0 0 0 / 0.12); }
.phu { margin: 0.45em 0 0; font-weight: 600; font-size: 0.34em; white-space: nowrap; }
.toi { color: #fff; } .toi .ten { text-shadow: 0 0.035em 0.2em rgb(0 0 0 / 0.55); } .toi .phu { text-shadow: 0 0.02em 0.1em rgb(0 0 0 / 0.6); }
.sang { color: #0b3b2c; } .sang .phu { color: #166534; }`;
const chu = `<div><p class="ten">Núi Cấm <span class="ba-d">3D</span></p><p class="phu">Tham quan xã Núi Cấm, An Giang</p></div>`;
const MAU = {
  ngang: (nen) => `<div class="k ${nen}" style="font-size:112px;gap:40px"><img src="${DAU}" style="width:420px">${chu}</div>`,
  doc: (nen) => `<div class="k doc ${nen}" style="font-size:112px;gap:20px"><img src="${DAU}" style="width:640px">${chu}</div>`,
  o: (a, b) => `<div style="width:512px;height:512px;border-radius:113px;display:flex;align-items:center;justify-content:center;background:radial-gradient(78% 78% at 50% 34%, ${a}, ${b})"><img src="${DAU}" style="width:430px"></div>`,
};

const { chromium } = createRequire(resolve('.') + '/')('playwright-core');
const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
const p = await br.newPage({ viewport: { width: 2400, height: 1400 }, deviceScaleFactor: 2 });
const chup = async (ten, body) => {
  await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`);
  await p.evaluate(() => document.fonts.ready);
  const png = await p.locator('body > *').first().screenshot({ omitBackground: true });
  const buf = await sharp(png).png({ compressionLevel: 9, palette: true, quality: 94 }).toBuffer();
  await writeFile(join(RA, `${ten}.png`), buf);
  const { width, height } = await sharp(buf).metadata();
  console.log(`${`${ten}.png`.padEnd(22)} ${width}x${height} ${String(buf.length).padStart(8)} B`);
  return buf;
};
for (const c of [1024, 512, 256]) {
  const buf = await sharp(dau.buf).resize(c).png({ compressionLevel: 9, palette: true, quality: 94 }).toBuffer();
  await writeFile(join(RA, `dau-${c}.png`), buf);
  console.log(`dau-${c}.png`.padEnd(22), buf.length, 'B');
}
const ra = {};
for (const k of ['ngang', 'doc']) for (const nen of ['toi', 'sang']) ra[`${k}-${nen}`] = await chup(`${k}-nen-${nen}`, MAU[k](nen));
ra.oTroChoi = await chup('o-tro-choi', MAU.o('#17694c', '#0b3b2c'));
ra.oStudio = await chup('o-studio', MAU.o('#3b82f6', '#1e3a8a'));

// Tờ xem nhanh: mỗi bản trên nền đúng của nó (tối / sáng) + hai ô biểu tượng.
const anh = (b, w) => `<img src="data:image/png;base64,${b64(b)}" style="width:${w}px;display:block">`;
await p.setViewportSize({ width: 1600, height: 900 });
// Tờ xem nhanh thu về 1600 px (đủ xem, nhẹ).
await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;display:grid;grid-template-columns:1fr 1fr;width:1600px}
.o{display:flex;align-items:center;justify-content:center;padding:36px}.t{background:#0f172a}.s{background:#f8fafc}</style></head><body>
<div class="o t">${anh(ra['ngang-toi'], 720)}</div><div class="o s">${anh(ra['ngang-sang'], 720)}</div>
<div class="o t">${anh(ra['doc-toi'], 520)}</div><div class="o s">${anh(ra['doc-sang'], 520)}</div>
<div class="o s" style="gap:48px">${anh(ra.oTroChoi, 220)}${anh(ra.oStudio, 220)}</div><div class="o t">${anh(dau.buf, 560)}</div></body></html>`);
await writeFile(join(RA, 'tong-quan.png'), await sharp(await p.screenshot({ fullPage: true })).resize(1600).png({ compressionLevel: 9, palette: true }).toBuffer());
console.log('tong-quan.png');
await br.close();
