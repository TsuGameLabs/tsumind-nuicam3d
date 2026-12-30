/**
 * VỆ SINH BẢN PHÁT HÀNH (đợt 4, Phase G1) - quét `dist/` sau `vite build`, chạy trong `npm run kiem-tra-phat-hanh`:
 * 0 `console.` / `debugger` trong JS, 0 chú thích giữ lại (`/*!`, `/**`, `//# sourceMappingURL`), 0 tệp `.map`, 0 chú thích HTML / CSS,
 * 0 đường dẫn máy dev, 0 chuỗi trông như bí mật; có `LICENSES.md` đi kèm.
 * B2: chunk làm rối đúng danh sách + không `Function(` / `eval(` (an toàn CSP).
 * NT1: 0 dấu vết vỏ native (`__TAURI__`, `tg://tn/`, `nenTangTauri`) - nhánh Tauri phải bị gập khỏi gói web.
 * 23/10: mọi `import` tương đối trỏ tới tệp CÓ trong bản build (chunk rối từng gọi `bao-ve-!~{005}~.js` -> 404). Đối số = thư mục
 * (mặc định `dist`; `build:studio` chạy `dist-studio`, có thêm chunk rối `quan-tri`).
 * Ngoại lệ: thư viện giải mã Basis (`dist/basis/`) - mã bên thứ ba nạp động, không qua esbuild, không nằm trong gói khởi động.
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';

const GOC = process.argv[2] || 'dist';
const tep = [];
const duyet = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (!p.startsWith(join(GOC, 'basis'))) duyet(p); } else tep.push(p); } };
duyet(GOC);
let hong = 0;
const kiem = (dung, ten, ct = '') => { if (!dung) hong += 1; console.log(`${dung ? '  ✓' : '  ❌'} ${ten}${ct ? ` - ${ct}` : ''}`); };
// Khóa kiểu AWS / Google chỉ tính khi đứng TRONG dấu nháy: khối WASM base64 của Rapier chứa chuỗi trông giống (dương tính giả đo 16/10).
const BI_MAT = [/["'`]AKIA[0-9A-Z]{16}["'`]/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bghp_[A-Za-z0-9]{36}\b/, /\bxox[baprs]-[A-Za-z0-9-]{10,}/, /GOOGLE_CLIENT_SECRET\s*[:=]\s*["'`][^"'`]+/, /PHIEN_KHOA\s*[:=]\s*["'`][^"'`]+/, /["'`]AIza[0-9A-Za-z_-]{35}["'`]/];
const DEV = [/\/home\/[a-z0-9_-]+\//i, /[A-Z]:\\Users\\/, /localhost:30(08|10)/];

const js = tep.filter((f) => extname(f) === '.js');
// Studio: `decoder-*.js` = mã Worker của geotiff nhúng DẠNG CHUỖI (esbuild không bỏ được console trong chuỗi) - chỉ trang quản trị dùng.
const MIEN_CONSOLE = GOC.replace(/\\/g, '/').endsWith('dist-studio') ? /\/assets\/decoder-[\w-]{8}\.js$/ : null;
const loi = (dk, f) => js.filter((x) => !(f === null && MIEN_CONSOLE?.test(x.replace(/\\/g, '/')))).filter((x) => dk.test(readFileSync(x, 'utf8'))).map((x) => x.replace(`${GOC}/`, ''));
console.log('VỆ SINH BẢN PHÁT HÀNH');
kiem(loi(/\bconsole\.(log|warn|error|info|debug|trace)\s*\(/, null).length === 0, '0 lời gọi console trong JS', loi(/\bconsole\.(log|warn|error|info|debug|trace)\s*\(/, null).join(', '));
kiem(loi(/\bdebugger\b/).length === 0, '0 debugger', loi(/\bdebugger\b/).join(', '));
kiem(loi(/\/\*[!*]/).length === 0, '0 chú thích giữ lại (/*! hoặc /**) trong JS', loi(/\/\*[!*]/).join(', '));
kiem(loi(/sourceMappingURL/).length === 0 && !tep.some((f) => f.endsWith('.map')), '0 sourcemap');
const html = tep.filter((f) => extname(f) === '.html').filter((f) => /<!--(?!\[if)/.test(readFileSync(f, 'utf8')));
kiem(html.length === 0, '0 chú thích HTML', html.join(', '));
const css = tep.filter((f) => extname(f) === '.css').filter((f) => /\/\*/.test(readFileSync(f, 'utf8')));
kiem(css.length === 0, '0 chú thích CSS', css.join(', '));
// 31/12/2026: lightningcss (Vite 8) BỎ dạng chuẩn khi nguồn viết `-webkit-` SAU nó -> Chrome / Firefox mất mờ nền. Viết `-webkit-` TRƯỚC.
const khoiMo = tep.filter((f) => extname(f) === '.css').flatMap((f) => readFileSync(f, 'utf8').match(/\{[^{}]*-webkit-backdrop-filter:[^{}]*\}/g) ?? []);
const moThieu = khoiMo.filter((k) => !/[{;]\s*backdrop-filter:/.test(k));
kiem(moThieu.length === 0, 'mọi -webkit-backdrop-filter có dạng chuẩn đi kèm', moThieu.length ? `${moThieu.length} khối thiếu` : `${khoiMo.length} khối`);
const chu = tep.filter((f) => ['.js', '.html', '.css', '.json', '.webmanifest', '.txt', '.md'].includes(extname(f)));
const dev = chu.filter((f) => DEV.some((r) => r.test(readFileSync(f, 'utf8'))));
kiem(dev.length === 0, '0 đường dẫn máy dev', dev.join(', '));
const bm = chu.filter((f) => BI_MAT.some((r) => r.test(readFileSync(f, 'utf8'))));
kiem(bm.length === 0, '0 chuỗi trông như bí mật', bm.join(', '));
// NT1 (30/11/2026): bản WEB không được chứa một byte nào của vỏ native. `src/nen-tang/index.ts` gập hằng `__NEN_TANG__` nên nhánh
// `import('./tauri')` bị bỏ lúc build - nếu lọt (define sai / ai đó nhập tĩnh) thì thấy `__TAURI__` hoặc `tg://` ở đây.
const NATIVE = [/__TAURI__/, /tg:\/\/tn\//, /nenTangTauri/];
const nt = chu.filter((f) => NATIVE.some((r) => r.test(readFileSync(f, 'utf8'))));
kiem(nt.length === 0, '0 dấu vết vỏ native trong bản web (NT1)', nt.join(', '));
// Kế hoạch B2: chunk LÀM RỐI đúng danh sách (vite config `CHUNK_LAM_ROI`) - nhận bằng hàm giải mảng chuỗi xoay vòng của
// javascript-obfuscator - và KHÔNG có `Function(` / `eval(` (CSP không `unsafe-eval`: có là trắng trang trên Pages).
const LAM_ROI = ['bao-ve', 've-thuy-van', ...(GOC.replace(/\\/g, '/').endsWith('dist-studio') ? ['quan-tri'] : [])];
const DAU_ROI = /parseInt\([a-zA-Z_$][\w$]*\(\d+\)\)/;
for (const ten of LAM_ROI) {
  const f = js.filter((x) => new RegExp(`/assets/${ten}-[\\w-]{8}\\.js$`).test(x.replace(/\\/g, '/')));
  const ma = f.map((x) => readFileSync(x, 'utf8'));
  kiem(f.length === 1 && DAU_ROI.test(ma[0]), `chunk ${ten} đã làm rối`, f.length === 1 ? '' : `${f.length} tệp`);
  kiem(ma.every((m) => !/\bFunction\(|\beval\(/.test(m)), `chunk ${ten} không Function( / eval(`);
  kiem(ma.every((m) => !/\bimport\((?!["'`])/.test(m)), `chunk ${ten} import() bằng chuỗi nguyên văn`);
}
const giuCho = js.filter((x) => readFileSync(x, 'utf8').includes('!~{')).map((x) => x.replace(`${GOC}/`, ''));
kiem(giuCho.length === 0, '0 chỗ giữ mã băm Rollup sót lại (!~{...}~)', giuCho.join(', '));
const thieu = [];
for (const f of js) {
  for (const m of readFileSync(f, 'utf8').matchAll(/(?:\bimport\(|\bfrom|\bimport)\s*["'`](\.{1,2}\/[^"'`\s]+\.(?:js|mjs|css|wasm|json))["'`]/g)) {
    if (!existsSync(join(dirname(f), m[1]))) thieu.push(`${f.replace(`${GOC}/`, '')} -> ${m[1]}`);
  }
}
kiem(thieu.length === 0, 'mọi import tương đối trỏ tới tệp có trong bản build', thieu.slice(0, 5).join(', '));
kiem(existsSync(join(GOC, 'LICENSES.md')), 'LICENSES.md phát hành kèm (ghi công thư viện)');
console.log(hong ? `\n❌ ${hong} mục hỏng.` : '\n✓ Sạch.');
process.exit(hong ? 1 : 0);
