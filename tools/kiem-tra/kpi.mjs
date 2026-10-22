/**
 * BYTE BẢN BUILD (kế hoạch O, phase O1 ngày 22/10/2026). Chạy SAU `vite build` (và `npm run build:studio` nếu muốn có studio):
 *   node tools/kiem-tra/kpi.mjs [--json <tệp>]
 * KHÔNG phải cổng (không thoát 1) - in bảng để so trước / sau các phase O. Mỗi tệp: thô, gzip -9, Brotli q11 (cận dưới nếu tự nén sẵn) và
 * "CF" = byte QUA DÂY như Cloudflare Pages phục vụ thật (`nen-cloudflare.mjs`: .bin / .glb KHÔNG được nén). Byte tải THẬT theo chỗ đứng (dữ liệu / mô hình nạp lúc chạy) đo ở
 * `tools/thu/do-hieu-nang.mjs` - tệp này chỉ thấy phần TĨNH: HTML + JS / CSS nạp tĩnh từ trang (đệ quy import tĩnh, bỏ `import()`).
 */
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import { join, relative } from 'node:path';
import { byteCloudflare } from './nen-cloudflare.mjs';

const duyet = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? duyet(join(d, f)) : [join(d, f)]));
const DA_NEN = /\.(webp|png|jpe?g|avif|ktx2|woff2?|mp3|ogg|opus|mp4|webm)$/;
const nen = (f) => {
  const b = readFileSync(f);
  const cf = byteCloudflare(f, b);
  if (DA_NEN.test(f)) return { tho: b.length, gz: b.length, br: b.length, cf };
  const gz = gzipSync(b, { level: 9 }).length;
  const br = brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }).length;
  return { tho: b.length, gz: Math.min(gz, b.length), br: Math.min(br, b.length), cf };
};
const nhom = (u) => (u.endsWith('.html') ? 'html' : u.startsWith('/assets/') && u.endsWith('.js') ? 'js' : u.endsWith('.css') ? 'css' : u.endsWith('.wasm') ? 'wasm'
  : u.startsWith('/data/') ? 'du-lieu' : u.startsWith('/models/') ? 'mo-hinh' : u.startsWith('/basis/') ? 'basis' : /\.(png|webp|jpe?g|svg|ico)$/.test(u) ? 'anh' : 'khac');
const kb = (x) => (x / 1024).toFixed(0);
const mb = (x) => (x / 1048576).toFixed(2);

/** HTML + mọi tệp nạp TĨNH từ trang: <script src>, modulepreload, stylesheet, rồi đệ quy `import ... from "./x.js"` / `import "./x.js"`. */
const dongTinh = (goc, html) => {
  const s = readFileSync(join(goc, html), 'utf8');
  const da = new Set([`/${html}`]);
  const hang = [...s.matchAll(/<(?:script[^>]*\ssrc|link[^>]*rel="(?:modulepreload|stylesheet)"[^>]*\shref)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  while (hang.length) {
    const u = hang.pop();
    if (da.has(u) || !existsSync(join(goc, u))) continue;
    da.add(u);
    if (!u.endsWith('.js')) continue;
    const ma = readFileSync(join(goc, u), 'utf8');
    // Import tĩnh của Rollup nén: `import{a as b}from"./x.js"` / `import"./x.js"`; `import("./x.js")` (trễ) KHÔNG khớp vì có ngoặc.
    for (const m of ma.matchAll(/(?:from|import)\s*"\.\/([A-Za-z0-9_.-]+\.(?:js|css))"/g)) hang.push(`/assets/${m[1]}`);
  }
  return [...da];
};

const baoCao = {};
for (const [ten, goc, trang] of [['tro-choi', 'dist', ['tham-quan.html', 'nhung.html', 'index.html']], ['studio', 'dist-studio', ['studio.html', 'quan-tri.html']]]) {
  if (!existsSync(goc)) { console.log(`(bỏ qua ${goc}/ - chưa build)`); continue; }
  const tep = Object.fromEntries(duyet(goc).map((f) => ['/' + relative(goc, f).replace(/\\/g, '/'), nen(f)]));
  const theoNhom = {};
  for (const [u, c] of Object.entries(tep)) {
    const g = (theoNhom[nhom(u)] ??= { so: 0, tho: 0, gz: 0, br: 0, cf: 0 });
    g.so += 1; g.tho += c.tho; g.gz += c.gz; g.br += c.br; g.cf += c.cf;
  }
  const tong = Object.values(theoNhom).reduce((a, g) => ({ tho: a.tho + g.tho, br: a.br + g.br, cf: a.cf + g.cf }), { tho: 0, br: 0, cf: 0 });
  console.log(`\n## ${goc}/ - ${Object.keys(tep).length} tệp, thô ${mb(tong.tho)} MB, Brotli q11 ${mb(tong.br)} MB, qua dây (CF) ${mb(tong.cf)} MB\n`);
  console.log('| Nhóm | Số tệp | Thô (kB) | gzip (kB) | Brotli q11 (kB) | CF (kB) |\n|---|---|---|---|---|---|');
  for (const [n, g] of Object.entries(theoNhom).sort((a, b) => b[1].cf - a[1].cf)) console.log(`| ${n} | ${g.so} | ${kb(g.tho)} | ${kb(g.gz)} | ${kb(g.br)} | ${kb(g.cf)} |`);
  const vao = {};
  console.log('\n| Trang (nạp tĩnh) | Số tệp | Thô (kB) | Brotli q11 (kB) | CF (kB) |\n|---|---|---|---|---|');
  for (const h of trang) {
    if (!existsSync(join(goc, h))) continue;
    const ds = dongTinh(goc, h);
    const c = ds.reduce((a, u) => ({ tho: a.tho + (tep[u]?.tho ?? 0), br: a.br + (tep[u]?.br ?? 0), cf: a.cf + (tep[u]?.cf ?? 0) }), { tho: 0, br: 0, cf: 0 });
    vao[h] = { tep: ds, ...c };
    console.log(`| ${h} | ${ds.length} | ${kb(c.tho)} | ${kb(c.br)} | ${kb(c.cf)} |`);
  }
  const lon = Object.entries(tep).sort((a, b) => b[1].cf - a[1].cf).slice(0, 15);
  console.log('\n| 15 tệp nặng nhất (qua dây) | Thô (kB) | Brotli q11 (kB) | CF (kB) |\n|---|---|---|---|');
  for (const [u, c] of lon) console.log(`| ${u.replace(/-[A-Za-z0-9_-]{8}\.js$/, '-*.js').replace(/\.[0-9a-f]{8}\.glb$/, '.*.glb')} | ${kb(c.tho)} | ${kb(c.br)} | ${kb(c.cf)} |`);
  baoCao[ten] = { tep, theoNhom, vao, tong };
}
const i = process.argv.indexOf('--json');
if (i > 0) writeFileSync(process.argv[i + 1], JSON.stringify(baoCao));
