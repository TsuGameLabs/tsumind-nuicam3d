/**
 * NGÂN SÁCH PHÁT HÀNH (đợt 4, Phase R5; tài liệu tài nguyên v2 mục 10, 14). Chạy SAU `vite build` (trong `npm run kiem-tra-phat-hanh`).
 * GitHub Actions không chạy được (billing) - đây là cổng ở máy, thoát 1 nếu vượt ngân sách. In bảng số đo để so lần sau.
 */
import { NGUON_NHUNG_NGOAI } from '../../src/loi/ten-mien.ts';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const NGAN_SACH = {
  glbToiDa: 5 * 1024 * 1024, // một tệp .glb
  anhToiDa: 2048, // cạnh ảnh (px) - đọc từ glTF images không có kích thước; kiểm ảnh rời trong public/
  jsKhoiDongGzip: 300 * 1024, // gói tham-quan (gzip)
  tongModelsGzip: 2.5 * 1024 * 1024,
};
let hong = 0;
const kiem = (dung, ten, chi = '') => { if (!dung) hong += 1; console.log(`${dung ? '  ✓' : '  ❌'} ${ten}${chi ? ` - ${chi}` : ''}`); };
const duyet = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? duyet(join(d, f)) : [join(d, f)]));

if (!existsSync('dist')) { console.error('Chưa có dist/ - chạy vite build trước.'); process.exit(1); }
const tep = duyet('dist');
// 1. Mô hình: có manifest, mọi tệp có hash, không tệp nào vượt trần.
const mf = JSON.parse(readFileSync('dist/models/manifest.json', 'utf8'));
const glb = tep.filter((f) => f.endsWith('.glb'));
kiem(glb.every((f) => /\.[0-9a-f]{8}\.glb$/.test(f)), 'mọi .glb phát hành có HASH trong tên', `${glb.length} tệp`);
kiem(Object.values(mf.tep).every((v) => existsSync(join('dist', v.duong))), 'manifest trỏ đúng tệp có trong dist');
const lonNhat = glb.map((f) => [f, statSync(f).size]).sort((a, b) => b[1] - a[1])[0];
kiem(lonNhat[1] <= NGAN_SACH.glbToiDa, `.glb lớn nhất <= ${NGAN_SACH.glbToiDa / 1048576} MB`, `${lonNhat[0]} ${(lonNhat[1] / 1048576).toFixed(2)} MB`);
const gzModels = glb.reduce((a, f) => a + gzipSync(readFileSync(f), { level: 9 }).length, 0);
kiem(gzModels <= NGAN_SACH.tongModelsGzip, `tổng mô hình (gzip) <= ${NGAN_SACH.tongModelsGzip / 1048576} MB`, `${(gzModels / 1048576).toFixed(2)} MB`);
// 2. Gói JS khởi động: nhỏ, không chứa dữ liệu đồ họa nhúng.
const jsChinh = tep.filter((f) => /assets\/tham-quan-[A-Za-z0-9_-]+\.js$/.test(f));
// 21/10/2026 (N3): cộng cả các chunk dùng chung mà tệp vào import TĨNH (Rollup tách mã dùng chung với trang nhúng ra chunk riêng -
// đo riêng tệp vào thì tụt 38 kB ảo dù trình duyệt vẫn tải lúc khởi động). Trừ chunk chứa lõi three.js (xưa nay không tính).
const tinhCua = (f) => [...readFileSync(f, 'utf8').slice(0, 4000).matchAll(/from"\.\/([^"]+\.js)"/g)].map((m) => join('dist/assets', m[1]));
for (const f of jsChinh) {
  const s = readFileSync(f, 'utf8');
  const kem = tinhCua(f).filter((c) => !readFileSync(c, 'utf8').includes('WebGLRenderer'));
  const gz = gzipSync(Buffer.from(s), { level: 9 }).length + kem.reduce((a, c) => a + gzipSync(readFileSync(c), { level: 9 }).length, 0);
  kiem(gz <= NGAN_SACH.jsKhoiDongGzip, `gói khởi động (gzip) <= ${NGAN_SACH.jsKhoiDongGzip / 1024} kB`, `${(gz / 1024).toFixed(0)} kB`);
  kiem(!/data:(image|model)\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/]{2000,}/.test(s), 'gói khởi động không nhúng ảnh / mô hình Base64');
}
// 3. Không lộ sourcemap.
kiem(!tep.some((f) => f.endsWith('.map')), 'không có tệp .map trong bản phát hành');
// Kế hoạch P2: mọi chunk một trang nạp được (tĩnh + `import()`, đệ quy) KHÔNG được chứa chunk ĐIỂM VÀO của trang KHÁC - nạp nó = chạy
// cả trang kia (vd main.ts của trò chơi trong /nhung: 22/10/2026 mô hình công trình / nhà mẫu không hiện trên bản xem trước).
{
  const ten = (f) => f.split('/').pop();
  // Điểm vào của một trang = chunk mà CHÍNH tệp HTML của trang đó nạp. Trước 01/12/2026 chỗ này đoán theo TÊN TỆP
  // (`assets/(tham-quan|nhung|index)-*.js`) - sai ngay khi có module nào tên `index.ts` trong `src/` (vd `src/nen-tang/web/index.ts`
  // của NT1): Rollup đặt tên chunk theo tên tệp nên sinh ra chunk `index-*.js` thứ hai, bảng bị ghi đè và cổng báo đỏ oan.
  const vao = {};
  for (const h of ['tham-quan.html', 'nhung.html', 'index.html']) {
    if (!existsSync(join('dist', h))) continue;
    const m = /<script[^>]*\ssrc="\/assets\/([A-Za-z0-9_.-]+\.js)"/.exec(readFileSync(join('dist', h), 'utf8'));
    if (m) vao[h.replace(/\.html$/, '')] = m[1];
  }
  const con = (t) => { try { return [...readFileSync(join('dist/assets', t), 'utf8').matchAll(/["'`(]\.\/([A-Za-z0-9_.-]+\.js)["'`)]/g)].map((m) => m[1]); } catch { return []; } };
  const sai = []; const soChunk = {};
  for (const [trang, goc] of Object.entries(vao)) {
    const da = new Set([goc]); const hang = [goc];
    while (hang.length) for (const c of con(hang.pop())) if (!da.has(c)) { da.add(c); hang.push(c); }
    soChunk[trang] = da.size;
    for (const [khac, t] of Object.entries(vao)) if (khac !== trang && da.has(t)) sai.push(`${trang} -> ${khac}`);
  }
  kiem(sai.length === 0, 'không trang nào nạp chunk điểm vào của trang khác', sai.join(', '));
  // 31/12/2026: Rolldown in `import()` bằng dấu huyền; mẫu dò cũ chỉ nhận nháy nên duyệt 12 thay vì 56 chunk mà vẫn báo đạt.
  kiem((soChunk['tham-quan'] ?? 0) >= 30, 'phép duyệt chunk không mù (trang trò chơi >= 30 chunk)', String(soChunk['tham-quan'] ?? 0));
}
// Kế hoạch R2: vành đai 5 km (tải TRỄ, chỉ khi xem bản đồ 3D) - trần cả ba tệp đã nén.
{
  const ds = ['vanh-dai.bin', 'vanh-dai.json', 'vanh-dai.webp', 'lan-can.json'].map((t) => join('dist/data', t));
  const co = ds.every((f) => existsSync(f));
  const gz = co ? ds.reduce((a, f) => a + (f.endsWith('.webp') ? statSync(f).size : gzipSync(readFileSync(f), { level: 9 }).length), 0) : 0;
  kiem(co && gz <= 1.5 * 1048576, 'vành đai + xã lân cận (nén) <= 1,5 MB', `${(gz / 1048576).toFixed(2)} MB`);
}
// 4. CSP không có unsafe-eval (bài học KTX2 16/10/2026).
const csp = readFileSync('dist/_headers', 'utf8').split('\n').find((d) => d.trim().startsWith('Content-Security-Policy:')) ?? '';
kiem(csp.includes("'wasm-unsafe-eval'") && !csp.includes("'unsafe-eval'"), "CSP: có 'wasm-unsafe-eval', KHÔNG có 'unsafe-eval'");
// 4b. Kế hoạch M: trang nhúng /nhung - gói nhỏ (không Rapier / nhân vật), CHỈ nó được nhúng và chỉ từ nguồn đã liệt kê.
const hd = readFileSync('dist/_headers', 'utf8');
const khoiNhung = hd.split(/\n(?=\/)/).find((k) => k.startsWith('/nhung\n')) ?? '';
const cspNhung = khoiNhung.split('\n').find((d) => d.trim().startsWith('Content-Security-Policy:')) ?? '';
kiem(/! Content-Security-Policy/.test(khoiNhung) && /! X-Frame-Options/.test(khoiNhung), '/nhung tháo CSP + X-Frame-Options của /* trước khi đặt lại');
kiem(NGUON_NHUNG_NGOAI.every((n) => cspNhung.includes(n)) && cspNhung.includes('frame-ancestors ') && !/__[A-Z_]+__/.test(hd) && !cspNhung.includes("frame-ancestors 'none'") && !cspNhung.includes('*') && !cspNhung.includes("'unsafe-eval'"), '/nhung: frame-ancestors đúng danh sách, không *, không unsafe-eval');
kiem(csp.includes("frame-ancestors 'none'"), "mọi trang khác: frame-ancestors 'none'");
// Phase T2 (OWASP A04 của R1): bản phát hành KHÔNG cho localhost nhúng (máy dev tự nhận qua import.meta.env.DEV ở src/loi/nhung.ts).
kiem(!hd.includes('localhost'), 'dist/_headers: không nguồn localhost trong frame-ancestors (A04)');
// Kế hoạch P4: /nhung-choi (trò chơi trong khung con của /nhung) - tháo CSP / X-Frame-Options của /* rồi đặt lại; frame-ancestors xét MỌI
// tổ tiên: 'self' (/nhung) + đúng nguồn của /nhung; không wss; Pages viết lại (200) sang /tham-quan.html.
{
  const khoi = hd.split(/\n(?=\/)/).find((k) => k.startsWith('/nhung-choi\n')) ?? '';
  const c = khoi.split('\n').find((d) => d.trim().startsWith('Content-Security-Policy:')) ?? '';
  const fa = (x) => (x.match(/frame-ancestors ([^;]+)/)?.[1] ?? '').trim();
  kiem(/! Content-Security-Policy/.test(khoi) && /! X-Frame-Options/.test(khoi), '/nhung-choi tháo CSP + X-Frame-Options của /* trước khi đặt lại');
  kiem(fa(c) === `'self' ${fa(cspNhung)}` && !c.includes('wss:') && !c.includes("'unsafe-eval'") && c.includes("'wasm-unsafe-eval'"), "/nhung-choi: frame-ancestors = 'self' + nguồn của /nhung, không wss, có wasm", fa(c));
  const rd = existsSync('dist/_redirects') ? readFileSync('dist/_redirects', 'utf8') : '';
  kiem(/^\/nhung-choi \/tham-quan 200$/m.test(rd), '_redirects: /nhung-choi -> /tham-quan (200 - viết lại, KHÔNG .html: Pages chuẩn hóa .html thành 308 chuyển hướng)');
}
for (const f of tep.filter((x) => /assets\/nhung-[A-Za-z0-9_-]+\.js$/.test(x))) {
  const gz = gzipSync(readFileSync(f), { level: 9 }).length;
  kiem(gz <= 250 * 1024, 'gói trang nhúng (gzip) <= 250 kB', `${(gz / 1024).toFixed(0)} kB`);
}
// 4c. Kế hoạch N2: bản đồ 2D (MapLibre) là chunk NẠP TRỄ của trang nhúng + worker riêng - ngân sách riêng, không tính vào gói khởi động.
const chunk2d = tep.filter((x) => /assets\/ban-do-2d-[A-Za-z0-9_-]+\.js$/.test(x));
kiem(chunk2d.length === 1, 'có đúng một chunk nạp trễ bản đồ 2D (ban-do-2d-*.js)', chunk2d.join(', '));
for (const f of chunk2d) {
  const gz = gzipSync(readFileSync(f), { level: 9 }).length;
  kiem(gz <= 300 * 1024, 'chunk bản đồ 2D MapLibre (gzip) <= 300 kB', `${(gz / 1024).toFixed(0)} kB`);
}
for (const f of tep.filter((x) => /assets\/maplibre-gl-worker-[A-Za-z0-9_-]+\.js$/.test(x))) {
  const gz = gzipSync(readFileSync(f), { level: 9 }).length;
  kiem(gz <= 200 * 1024, 'worker MapLibre (gzip) <= 200 kB', `${(gz / 1024).toFixed(0)} kB`);
}
const khoiWorker = hd.split(/\n(?=\/)/).find((k) => k.startsWith('/assets/maplibre-gl-worker-*\n')) ?? '';
kiem(/! Content-Security-Policy/.test(khoiWorker) && /connect-src [^;]*https:\/\/tiles\.openfreemap\.org/.test(khoiWorker) && !khoiWorker.includes("'unsafe-eval'"), 'worker MapLibre có CSP riêng cho phép ô OpenFreeMap (worker dùng CSP của tệp worker, không của /nhung)');
kiem(/connect-src [^;]*https:\/\/tiles\.openfreemap\.org/.test(cspNhung) && !/connect-src [^;]*https:\/\/tiles\.openfreemap\.org/.test(csp), '/nhung: connect-src có OpenFreeMap (chỉ trang nhúng)');
// 5. Không ảnh rời quá 2048 px (WebP / PNG trong dist): đọc kích thước từ đầu tệp.
const canhAnh = (f) => { const b = readFileSync(f); if (b.slice(0, 4).toString() === 'RIFF' && b.slice(12, 16).toString() === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)]; return null; };
const anhTo = tep.filter((f) => /\.(webp|png)$/.test(f)).map((f) => [f, canhAnh(f)]).filter(([, k]) => k && Math.max(...k) > NGAN_SACH.anhToiDa && !f.includes('ve-tinh'));
kiem(anhTo.length === 0, `ảnh rời <= ${NGAN_SACH.anhToiDa} px (trừ ảnh vệ tinh nền)`, anhTo.map(([f, k]) => `${f} ${k.join('x')}`).join(', '));
console.log(hong ? `\n❌ ${hong} mục vượt ngân sách.` : '\n✓ Trong ngân sách.');
process.exit(hong ? 1 : 0);
