/**
 * THẺ CHIA SẺ + BIỂU TƯỢNG (kế hoạch U2, 23/10/2026) - quét `dist/` sau `vite build`, chạy trong `npm run kiem-tra-phat-hanh`:
 * mỗi trang công khai theo nhận diện tsudev (ECOSYSTEM_IDENTITY.md mục 2.2, từ 12/11/2026): `<title>` "{Trang} - Bản đồ 3D Núi Cấm | tsudev",
 * `og:site_name` = tsudev, canonical, đủ thẻ og / twitter (Zalo đọc HTML TĨNH), `og:image` URL TUYỆT ĐỐI trên gốc trò chơi
 * (`src/loi/ten-mien.ts`) trỏ tới `og-image.png` CÓ trong dist, PNG đúng 1200x630 và <= 300 kB; đủ bộ biểu tượng tsudev đúng cỡ.
 */
import { readFileSync, existsSync, statSync } from 'node:fs';
import sharp from 'sharp';
import { GOC_TRO_CHOI } from '../../src/loi/ten-mien.ts';

const GOC = 'dist';
const MIEN = `${GOC_TRO_CHOI}/`;
const TEN = 'Bản đồ 3D Núi Cấm';
let hong = 0;
const kiem = (dung, ten, ct = '') => { if (!dung) hong += 1; console.log(`${dung ? '  ✓' : '  ❌'} ${ten}${ct ? ` - ${ct}` : ''}`); };
const the = (html, thuocTinh, ten) => new RegExp(`<meta ${thuocTinh}="${ten}" content="([^"]*)"`).exec(html)?.[1] ?? null;
const BAT_BUOC = ['og:type', 'og:site_name', 'og:locale', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:type', 'og:image:width', 'og:image:height', 'og:image:alt'];

console.log('THẺ CHIA SẺ + BIỂU TƯỢNG');
const anhDaKiem = new Set();
for (const trang of ['index.html', 'tham-quan.html', 'nhung.html']) {
  const h = readFileSync(`${GOC}/${trang}`, 'utf8');
  const td = /<title>([^<]*)<\/title>/.exec(h)?.[1] ?? '';
  kiem(td.includes(TEN) && td.endsWith(' | tsudev'), `${trang}: tiêu đề "... ${TEN} | tsudev"`, td);
  kiem(the(h, 'property', 'og:site_name') === 'tsudev', `${trang}: og:site_name = tsudev`);
  kiem((/<link rel="canonical" href="([^"]*)"/.exec(h)?.[1] ?? '').startsWith(MIEN), `${trang}: canonical tuyệt đối trên ${MIEN}`);
  kiem(!/__[A-Z_]+__/.test(h), `${trang}: không sót chỗ giữ __TEN__`);
  const thieu = BAT_BUOC.filter((k) => !the(h, 'property', k));
  kiem(!thieu.length, `${trang}: đủ thẻ og`, thieu.join(', '));
  kiem(the(h, 'name', 'twitter:card') === 'summary_large_image' && Boolean(the(h, 'name', 'twitter:image')), `${trang}: twitter summary_large_image`);
  kiem(Boolean(the(h, 'name', 'description')), `${trang}: có description`);
  const anh = the(h, 'property', 'og:image') ?? '';
  kiem(anh.startsWith(MIEN) && anh === the(h, 'name', 'twitter:image'), `${trang}: og:image tuyệt đối https trên ${MIEN}`, anh);
  kiem((the(h, 'property', 'og:url') ?? '').startsWith(MIEN), `${trang}: og:url tuyệt đối`);
  kiem(the(h, 'property', 'og:image:width') === '1200' && the(h, 'property', 'og:image:height') === '630' && the(h, 'property', 'og:image:type') === 'image/png', `${trang}: og:image:width/height/type khớp ảnh`);
  for (const r of ['href="/favicon.ico"', 'href="/favicon-32x32.png"', 'href="/apple-touch-icon.png"']) kiem(h.includes(r), `${trang}: link biểu tượng ${r}`);
  const tep = `${GOC}/${anh.slice(MIEN.length)}`;
  if (anhDaKiem.has(tep)) continue;
  anhDaKiem.add(tep);
  const co = existsSync(tep);
  kiem(co && tep.endsWith('/og-image.png'), 'ảnh xem trước og-image.png có trong dist', tep);
  if (co) {
    const m = await sharp(tep).metadata();
    kiem(m.format === 'png' && m.width === 1200 && m.height === 630, 'ảnh xem trước PNG 1200x630', `${m.format} ${m.width}x${m.height}`);
    kiem(statSync(tep).size <= 300 * 1024, 'ảnh xem trước <= 300 kB', `${Math.round(statSync(tep).size / 1024)} kB`);
  }
}
for (const [tep, c] of [['favicon-16x16.png', 16], ['favicon-32x32.png', 32], ['favicon-96x96.png', 96], ['apple-touch-icon.png', 180], ['android-chrome-192x192.png', 192], ['android-chrome-512x512.png', 512], ['android-chrome-maskable-192x192.png', 192], ['android-chrome-maskable-512x512.png', 512]]) {
  const p = `${GOC}/${tep}`;
  const m = existsSync(p) ? await sharp(p).metadata() : null;
  kiem(m?.width === c && m?.height === c, `${tep} ${c}x${c}`);
}
const ico = existsSync(`${GOC}/favicon.ico`) ? readFileSync(`${GOC}/favicon.ico`) : null;
const coIco = ico ? Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + i * 16] || 256) : [];
kiem(ico?.readUInt16LE(2) === 1 && [16, 32, 48].every((c) => coIco.includes(c)), 'favicon.ico có 16 / 32 / 48', coIco.join(', '));
// Studio (bộ nhận diện L1): favicon riêng nền xanh dương - trang studio trỏ tới nó (studio build chung `public/`).
const svgStudio = existsSync(`${GOC}/favicon-studio.svg`) ? statSync(`${GOC}/favicon-studio.svg`).size : 0;
kiem(svgStudio > 0 && svgStudio <= 6144 && existsSync(`${GOC}/favicon-studio-32.png`), 'favicon-studio.svg <= 6 kB + favicon-studio-32.png', `${svgStudio} B`);
for (const trang of ['quan-tri.html', 'studio.html', 'ranh-gioi.html']) kiem(readFileSync(trang, 'utf8').includes('href="/favicon-studio.svg"'), `${trang}: favicon studio`);
const mf = JSON.parse(readFileSync(`${GOC}/manifest.webmanifest`, 'utf8'));
kiem(mf.name === `${TEN} | tsudev` && mf.short_name === 'Bản đồ 3D', `manifest tên "${TEN} | tsudev"`);
kiem(mf.icons.every((i) => existsSync(`${GOC}${i.src}`)), 'manifest: mọi biểu tượng có trong dist');
console.log(hong ? `❌ ${hong} mục hỏng.` : '✓ Đủ thẻ chia sẻ.');
process.exit(hong ? 1 : 0);
