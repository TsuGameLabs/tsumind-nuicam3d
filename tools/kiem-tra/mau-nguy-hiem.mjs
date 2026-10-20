/**
 * CỔNG MẪU NGUY HIỂM (sau lỗi production 20/10/2026 "Maximum call stack size exceeded" lúc khởi động): trải mảng vào đối số của
 * `push` / `unshift` / `Math.min|max|hypot` / `String.fromCharCode`, hoặc `.apply(`, đặt mỗi phần tử lên ngăn xếp - mảng sinh từ dữ
 * liệu studio vượt ~100.000 phần tử là sập (Safari iOS sớm hơn). Dùng `src/loi/mang.ts` (noiVao, nhoNhat, lonNhat, hopBao,
 * chuoiNhiPhan) hoặc viết rõ từng phần tử bộ ba. Quét `src/`, `workers/*\/src`, `functions/`; bỏ qua `__tests__` và chính `mang.ts`.
 *   node tools/kiem-tra/mau-nguy-hiem.mjs
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const goc = resolve(new URL('../..', import.meta.url).pathname);
const thuMuc = ['src', 'functions', ...readdirSync(join(goc, 'workers')).map((w) => join('workers', w, 'src'))];
const BO_QUA = new Set(['src/loi/mang.ts']);
const GOI = /(?:\.(?:push|unshift)|\bMath\.(?:min|max|hypot)|\bfromCharCode)\(/g;
/** Có `...` ở ĐÚNG tầng đối số của lời gọi bắt đầu tại `i` (bỏ qua `{ ...o }` / `[...a]` lồng bên trong - không chạm ngăn xếp). */
const traiDoiSo = (l, i) => {
  let sau = 0;
  for (let k = i; k < l.length; k += 1) {
    const c = l[k];
    if (c === '(' || c === '{' || c === '[') sau += 1;
    else if (c === ')' || c === '}' || c === ']') { sau -= 1; if (sau === 0) return false; }
    else if (sau === 1 && l.startsWith('...', k)) return true;
  }
  return false;
};
const ds = [];
const duyet = (d) => {
  let ten;
  try { ten = readdirSync(d); } catch { return; }
  for (const f of ten) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) { if (f !== '__tests__' && f !== 'node_modules') duyet(p); continue; }
    if (/\.(ts|js|mjs)$/.test(f) && !/\.test\./.test(f)) ds.push(p);
  }
};
for (const t of thuMuc) duyet(join(goc, t));

console.log('MẪU NGUY HIỂM (tràn ngăn xếp)');
let loi = 0;
for (const p of ds) {
  const r = relative(goc, p).replace(/\\/g, '/');
  if (BO_QUA.has(r)) continue;
  const dong = readFileSync(p, 'utf8').split('\n');
  dong.forEach((l, i) => {
    let ten = /\.apply\(/.test(l) ? '.apply(' : '';
    for (const m of l.matchAll(GOI)) if (traiDoiSo(l, m.index + m[0].length - 1)) ten = 'trải mảng vào đối số';
    if (ten) { loi += 1; console.log(`  ❌ ${r}:${i + 1} ${ten}: ${l.trim().slice(0, 140)}`); }
  });
}
if (loi) { console.log(`\n${loi} chỗ - dùng src/loi/mang.ts (noiVao / nhoNhat / lonNhat / hopBao / chuoiNhiPhan).`); process.exit(1); }
console.log(`  ✓ 0 chỗ trải mảng vào đối số trong ${ds.length} tệp`);
