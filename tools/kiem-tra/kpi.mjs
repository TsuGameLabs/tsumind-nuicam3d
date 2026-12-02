/**
 * BYTE BẢN BUILD (kế hoạch O, phase O1 ngày 22/10/2026). Chạy SAU `vite build` (và `npm run build:studio` nếu muốn có studio):
 *   node tools/kiem-tra/kpi.mjs [--json <tệp>] [--moc <tệp>] [--thu <tệp đo của dot-nt4.mjs>]
 * NT4 (30/11/2026): thêm phần BẢN NATIVE (`dist-native/`, `tn.pak`, APK / AAB / MSI nếu đã dựng) và `--moc` ghi MỐC JSON đối
 * chiếu chỉ tiêu mục 6.2 ở `tools/dong-goi/chi-tieu-native.json`; `--thu` nhận số đo lúc CHẠY (thời gian khung, khởi động) do
 * `tools/thu/dot-nt4.mjs` ghi ra. Vẫn KHÔNG phải cổng (không thoát 1): cổng phát hành native là việc của NT7.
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
    const c = ds.reduce((a, u) => ({ tho: a.tho + (tep[u]?.tho ?? 0), gz: a.gz + (tep[u]?.gz ?? 0), br: a.br + (tep[u]?.br ?? 0), cf: a.cf + (tep[u]?.cf ?? 0) }), { tho: 0, gz: 0, br: 0, cf: 0 });
    vao[h] = { tep: ds, ...c };
    console.log(`| ${h} | ${ds.length} | ${kb(c.tho)} | ${kb(c.br)} | ${kb(c.cf)} |`);
  }
  const lon = Object.entries(tep).sort((a, b) => b[1].cf - a[1].cf).slice(0, 15);
  console.log('\n| 15 tệp nặng nhất (qua dây) | Thô (kB) | Brotli q11 (kB) | CF (kB) |\n|---|---|---|---|');
  for (const [u, c] of lon) console.log(`| ${u.replace(/-[A-Za-z0-9_-]{8}\.js$/, '-*.js').replace(/\.[0-9a-f]{8}\.glb$/, '.*.glb')} | ${kb(c.tho)} | ${kb(c.br)} | ${kb(c.cf)} |`);
  baoCao[ten] = { tep, theoNhom, vao, tong };
}

// ---- NT4: BẢN NATIVE. `dist-native/` là thư mục dàn của `tools/dong-goi/native.sh` (tài nguyên đã vào `tn.pak`); hiện vật
// bộ cài nằm ở `native/gen/android/...` (APK / AAB) và `native/target/release/bundle/...` (MSI / NSIS).
const CHI_TIEU = JSON.parse(readFileSync('tools/dong-goi/chi-tieu-native.json', 'utf8'));
const dau = (dat) => (dat === null ? '-' : dat ? '✓' : '✗');
const native = { co: existsSync('dist-native'), hienVat: {} };
if (native.co) {
  const tep = duyet('dist-native').map((f) => ['/' + relative('dist-native', f).replace(/\\/g, '/'), statSync(f).size]);
  const pak = tep.find(([u]) => u === '/tn.pak');
  native.soTep = tep.length;
  native.tho = tep.reduce((a, [, c]) => a + c, 0);
  native.pak = pak ? pak[1] : 0;
  // Bản rõ KHÔNG được còn trong thư mục dàn (NT3): mọi mô hình / dữ liệu phải nằm trong gói đã mã hóa.
  native.boSot = tep.filter(([u]) => /^\/(models|data)\//.test(u)).map(([u]) => u);
  console.log(`\n## dist-native/ - ${native.soTep} tệp, thô ${mb(native.tho)} MB, trong đó tn.pak ${mb(native.pak)} MB`);
  console.log(`${dau(native.boSot.length === 0)} 0 tài nguyên nằm RÕ trong thư mục dàn${native.boSot.length ? ` - ${native.boSot.slice(0, 5).join(', ')}` : ''}`);
} else console.log('\n(bỏ qua dist-native/ - chưa dựng bản native: npm run native:android)');

for (const [loai, thuMuc, mau] of [['aab', 'native/gen/android', /\.aab$/], ['apk', 'native/gen/android', /\.apk$/], ['msi', 'native/target/release/bundle', /\.msi$/]]) {
  if (!existsSync(thuMuc)) continue;
  const ds = duyet(thuMuc).filter((f) => mau.test(f)).map((f) => [f, statSync(f).size]).sort((a, b) => b[1] - a[1]);
  if (!ds.length) continue;
  const tran = CHI_TIEU.coHienVatMb[loai] ? CHI_TIEU.coHienVatMb[loai] * 1048576 : null;
  native.hienVat[loai] = ds.map(([f, c]) => ({ tep: f, co: c }));
  for (const [f, c] of ds) console.log(`${dau(tran === null ? null : c <= tran)} ${loai.toUpperCase()} ${relative(thuMuc, f)} ${mb(c)} MB${tran ? ` (trần ${CHI_TIEU.coHienVatMb[loai]} MB)` : ''}`);
}

const doiSo = (c) => { const k = process.argv.indexOf(c); return k > 0 ? process.argv[k + 1] : null; };
const tepThu = doiSo('--thu');
const thu = tepThu && existsSync(tepThu) ? JSON.parse(readFileSync(tepThu, 'utf8')) : null;
const goiWeb = baoCao['tro-choi']?.vao?.['tham-quan.html']?.gz ?? null;
const chiTieu = [
  ['gói khởi động web (gzip)', goiWeb === null ? null : goiWeb <= CHI_TIEU.goiWebKb * 1024, goiWeb === null ? 'chưa build' : `${kb(goiWeb)} / ${CHI_TIEU.goiWebKb} kB`],
  ['AAB nền', native.hienVat.aab ? native.hienVat.aab[0].co <= CHI_TIEU.coHienVatMb.aab * 1048576 : null, native.hienVat.aab ? `${mb(native.hienVat.aab[0].co)} / ${CHI_TIEU.coHienVatMb.aab} MB` : 'chưa dựng bản phát hành'],
  ['MSI', native.hienVat.msi ? native.hienVat.msi[0].co <= CHI_TIEU.coHienVatMb.msi * 1048576 : null, native.hienVat.msi ? `${mb(native.hienVat.msi[0].co)} / ${CHI_TIEU.coHienVatMb.msi} MB` : 'chưa dựng (GĐ2 - NT9)'],
  ['thời gian khung p99', thu?.khung ? thu.khung.p99 <= CHI_TIEU.khungP99Ms : null, thu?.khung ? `${thu.khung.p99.toFixed(1)} / ${CHI_TIEU.khungP99Ms} ms` : 'cần tools/thu/dot-nt4.mjs'],
  [`không khung > ${CHI_TIEU.khungToiDaMs} ms sau ${CHI_TIEU.giayBoQua} giây`, thu?.khung ? thu.khung.soVuot === 0 : null, thu?.khung ? `${thu.khung.soVuot} khung` : 'cần tools/thu/dot-nt4.mjs'],
  ['khởi động tới lúc chơi được', thu?.khoiDongMs ? thu.khoiDongMs <= CHI_TIEU.khoiDongMs['android-pho-thong'] : null, thu?.khoiDongMs ? `${(thu.khoiDongMs / 1000).toFixed(2)} s (trần Android phổ thông ${CHI_TIEU.khoiDongMs['android-pho-thong'] / 1000} s)` : 'cần tools/thu/dot-nt4.mjs'],
];
console.log('\n| Chỉ tiêu mục 6.2 | Đạt | Số đo |\n|---|---|---|');
for (const [ten, dat, so] of chiTieu) console.log(`| ${ten} | ${dau(dat)} | ${so} |`);
if (thu?.may) console.log(`\n(số đo lúc chạy đo trên: ${thu.may})`);

const i = process.argv.indexOf('--json');
if (i > 0) writeFileSync(process.argv[i + 1], JSON.stringify(baoCao));
const m = doiSo('--moc');
if (m) {
  const moc = {
    ngay: new Date().toISOString(),
    phienBan: JSON.parse(readFileSync('package.json', 'utf8')).version,
    web: { goiKhoiDongGzip: goiWeb, tongCf: baoCao['tro-choi']?.tong?.cf ?? null },
    native,
    chay: thu,
    chiTieu: Object.fromEntries(chiTieu.map(([ten, dat, so]) => [ten, { dat, so }])),
  };
  writeFileSync(m, `${JSON.stringify(moc, null, 1)}\n`);
  console.log(`\n-> mốc ghi vào ${m}`);
}
