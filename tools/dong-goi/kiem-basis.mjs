/**
 * NT4 (30/11/2026) - CỔNG "BẬT KTX2 TRONG VỎ ĐƯỢC CHƯA". Chạy: `node tools/dong-goi/kiem-basis.mjs [--im]`.
 *
 * Vì sao phải có cổng chứ không bật thẳng: bản web TẮT KTX2 từ 16/10/2026 vì bộ giải mã Basis của Emscripten dựng hàm từ
 * CHUỖI, mà CSP `script-src 'self' 'wasm-unsafe-eval'` chặn -> production treo màn tải 10 phút (`docs/BAY_DA_GAP.md`). Kế
 * hoạch native nói "trong vỏ thì CSP do chính ta đặt nên hết rào" - ĐÚNG MỘT NỬA: ta vẫn KHÔNG nới `unsafe-eval` trong
 * `native/tauri.conf.json` (cổng `cau-hinh-tauri.mjs` chặn, và nới ra là tự bỏ một lớp phòng thủ của cả bộ cài). Vậy điều
 * kiện bật KTX2 là: bộ giải mã ĐI KÈM trong repo không cần eval, và CSP của vỏ cho đúng những thứ nó thật sự dùng
 * (WebAssembly + worker tạo từ `blob:`). Cổng này đo đúng hai điều đó - không đoán.
 *
 * Thoát 0 = được bật (chuỗi build native sẽ đóng gói ảnh KTX2 nếu có bộ mã hóa), thoát 1 = KHÔNG được bật.
 */
import { readFileSync, existsSync } from 'node:fs';

const IM = process.argv.includes('--im');
const noi = (...a) => { if (!IM) console.log(...a); };
let hong = 0;
const kiem = (dung, ten, chiTiet = '') => {
  if (!dung) hong += 1;
  noi(`${dung ? '✓' : '✗'} ${ten}${chiTiet ? ` - ${chiTiet}` : ''}`);
};

const TEP = 'public/basis/basis_transcoder.js';
const WASM = 'public/basis/basis_transcoder.wasm';
kiem(existsSync(TEP) && existsSync(WASM), 'có bộ giải mã Basis cùng nguồn (public/basis/)', `${TEP} + ${WASM}`);
if (existsSync(TEP)) {
  const ma = readFileSync(TEP, 'utf8');
  // `eval(` / `new Function(` / `Function(` dựng mã từ chuỗi -> cần 'unsafe-eval'. `setTimeout('...')` cũng vậy.
  const MAU = [/\beval\s*\(/, /\bnew\s+Function\s*\(/, /[^.\w]Function\s*\(\s*['"`]/, /set(?:Timeout|Interval)\s*\(\s*['"`]/];
  const dinh = MAU.filter((r) => r.test(ma)).map((r) => String(r));
  kiem(dinh.length === 0, 'bộ giải mã Basis KHÔNG dựng mã từ chuỗi (không cần unsafe-eval)', dinh.join(' '));
}

const CAU_HINH = 'native/tauri.conf.json';
if (existsSync(CAU_HINH)) {
  const csp = JSON.parse(readFileSync(CAU_HINH, 'utf8'))?.app?.security?.csp ?? '';
  // KTX2Loader của three.js tạo worker từ `new Blob([...])` rồi `importScripts` bộ giải mã cùng nguồn; worker biên dịch WASM.
  kiem(/worker-src[^;]*blob:/.test(csp), 'CSP vỏ cho worker tạo từ blob: (KTX2Loader dựng worker kiểu đó)');
  kiem(/script-src[^;]*'wasm-unsafe-eval'/.test(csp), "CSP vỏ có 'wasm-unsafe-eval' (bộ giải mã là WebAssembly)");
  kiem(!/'unsafe-eval'/.test(csp), "CSP vỏ KHÔNG có 'unsafe-eval' - không nới CSP để chữa lỗi");
}

if (hong) { noi(`\n✗ ${hong} mục chưa đạt: GIỮ KTX2 TẮT.`); process.exit(1); }
noi('\n✓ Được bật KTX2 trong vỏ native (bản web vẫn tắt).');
