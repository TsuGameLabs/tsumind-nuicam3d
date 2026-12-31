/**
 * THỬ BẢN WEB ĐÓNG GÓI TRONG APP ANDROID (31/12/2026): phục vụ `app/goi-web/web` đúng như WebView làm (CSP không có mạng ngoài, thiếu tệp
 * là 404) rồi kiểm: vào được trò chơi, không gọi mạng ngoài, không tệp nào thiếu ngoài `/api/*`, nút cần máy chủ đã ẩn, cầu nối chạy.
 *   npm run build:app && CHROME=<chrome> node tools/thu/app-web.mjs [ảnh.png]
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';

const GOC = 'app/goi-web/web';
const KIEU = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' };
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob: data:; worker-src 'self' blob:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'";
const thieu = [];
const sv = createServer(async (q, r) => {
  const d = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const t = normalize(join(GOC, d === '/' ? 'index.html' : d));
  try {
    const b = await readFile(t);
    r.writeHead(200, { 'content-type': KIEU[extname(t)] ?? 'application/octet-stream', 'content-length': b.length, 'content-security-policy': CSP }).end(b);
  } catch { thieu.push(d); r.writeHead(404).end(); }
});
await new Promise((ok) => sv.listen(0, '127.0.0.1', ok));
const goc = `http://127.0.0.1:${sv.address().port}`;
const tb = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let hong = 0;
const kiem = (dung, ten, chi = '') => { if (!dung) hong += 1; console.log(`${dung ? 'ĐẠT ' : 'HỎNG'} ${ten}${chi ? ` - ${chi}` : ''}`); };
try {
  const tr = await tb.newPage({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true });
  const ngoai = [], loi = [];
  tr.on('request', (q) => { if (!/^(blob|data):/.test(q.url()) && !q.url().startsWith(goc)) ngoai.push(q.url()); });
  tr.on('pageerror', (e) => loi.push(String(e)));
  tr.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) loi.push(m.text()); });
  await tr.addInitScript(() => { window.__vo = []; window.TsuApp = { thoat: () => window.__vo.push('thoat'), luuTep: (t, m, d) => window.__vo.push(`luu ${t} ${m} ${d.length}`) }; });
  await tr.goto(goc);
  await tr.waitForFunction(() => window.__khoiDong && document.querySelector('#tai')?.hidden !== false && document.querySelector('dialog[open], #nv-bang:not([hidden])'), null, { timeout: 240_000, polling: 1000 });
  await tr.waitForTimeout(8000);
  if (process.argv[2]) await tr.screenshot({ path: process.argv[2], timeout: 120_000 });
  const an = await tr.evaluate(() => ['#cd-the-tai-khoan', '#cau-mau', '#chep-vi-tri', '#du-lieu-offline', '#rieng-tu-ip', '#mo-nguoi-dang-choi'].filter((s) => { const e = document.querySelector(s); return e && getComputedStyle(e).display !== 'none'; }));
  kiem(an.length === 0, 'nút cần máy chủ đã ẩn', an.join(', '));
  const lui = () => tr.evaluate(() => window.__tsuQuayLai());
  const mo = () => tr.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id).join());
  const dau = await mo();
  for (let i = 0; i < 4 && (await mo()) && (await mo()) !== 'cai-dat'; i += 1) { await lui(); await tr.waitForTimeout(3000); }
  if (!(await mo())) { await lui(); await tr.waitForTimeout(3000); }
  kiem((await mo()) === 'cai-dat', 'phím Quay lại đóng hộp rồi mở Cài đặt', `${dau} -> ${await mo()}`);
  if (process.argv[2]) await tr.screenshot({ path: process.argv[2].replace('.png', '-2.png'), timeout: 120_000 });
  await tr.evaluate(() => { document.querySelector('#ve').click(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['abc'], { type: 'image/png' })); a.download = 'x.png'; a.click(); });
  await tr.waitForTimeout(1500);
  const vo = await tr.evaluate(() => window.__vo);
  kiem(vo.includes('thoat') && vo.includes('luu x.png image/png 4'), 'cầu nối: thoát + lưu tệp', JSON.stringify(vo));
  await tr.waitForTimeout(15_000);
  kiem(ngoai.length === 0, 'không gọi mạng ngoài', ngoai.join(', '));
  const t = [...new Set(thieu)];
  kiem(t.every((x) => x.startsWith('/api/') || x === '/favicon.ico'), 'chỉ /api/* trả 404', t.join(', '));
  kiem(loi.length === 0, 'không lỗi JS', loi.slice(0, 5).join(' | '));
  console.log('khởi động:', JSON.stringify(await tr.evaluate(() => window.__khoiDong())));
} finally { await tb.close(); sv.close(); }
process.exit(hong ? 1 : 0);
