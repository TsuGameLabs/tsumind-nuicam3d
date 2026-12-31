/**
 * CHỤP ẢNH APP cho trang tải game.tsumind.com/nuicam3d (31/12/2026): chạy đúng bản web nằm trong APK, khung điện thoại nằm ngang 1170 x 540,
 * ghi `<thư mục>/nuicam3d/<tên>.png` cho `tsumind-game-kit/tools/sinh-gioi-thieu.mjs --lay-anh --chi nuicam3d --nguon <thư mục>`.
 * Chỉ ẩn ô đo (khung/giây, độ trễ, độ cao, gió) và nhãn bản thử: số đo của máy chụp không phải của điện thoại; cảnh và nút giữ nguyên.
 *   npm run build:app && CHROME=<chrome> node tools/dong-goi/chup-anh-trang.mjs <thư mục> [tên ảnh ...]
 */
import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';

const GOC = 'app/goi-web/web';
const KIEU = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
const [dich, ...chon] = process.argv.slice(2);
if (!dich) { console.error('Dùng: chup-anh-trang.mjs <thư mục> [tên ảnh ...]'); process.exit(2); }
mkdirSync(join(dich, 'nuicam3d'), { recursive: true });

// Chỗ đứng, giờ và góc máy: cùng cách chọn với tools/thu/chup-nen.mjs. `xe`: ra giữa đường tỉnh 948 rồi lên loại xe đó.
const CANH = {
  '1-chua-khmer': { x: -1406, z: -1110, gio: 16.5, xoay: 0, ngang90: 0.12, kc: 9 },
  '2-ho-thuy-liem': { x: -6135, z: -3170, gio: 9, xoay: 0, ngang90: 0.12, kc: 9 },
  '3-lai-xe': { x: -1352, z: -2630, gio: 10, xoay: null, ngang90: 0.14, kc: 7, xe: 'xe-may' },
};
const sv = createServer(async (q, r) => {
  const d = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  try {
    const b = await readFile(normalize(join(GOC, d === '/' ? 'index.html' : d)));
    r.writeHead(200, { 'content-type': KIEU[extname(d)] ?? (d === '/' ? 'text/html' : d.startsWith('/api/') ? 'application/json' : 'application/octet-stream') }).end(b);
  } catch { r.writeHead(404).end(); }
});
await new Promise((ok) => sv.listen(0, '127.0.0.1', ok));
const tb = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const [ten, c] of Object.entries(CANH).filter(([t]) => !chon.length || chon.includes(t))) {
    const nc = await tb.newContext({ viewport: { width: 936, height: 432 }, deviceScaleFactor: 1.25, hasTouch: true, isMobile: true });
    const p = await nc.newPage();
    await p.addInitScript(() => {
      window.TsuApp = { thoat() {}, luuTep() {} };
      for (const [k, v] of Object.entries({ 'da-xem-huong-dan': '1', 'do-hoa': 'vua', 'nhan-vat': '{"gioiTinh":"nam"}', 'hoat-canh-xe': '0' })) localStorage.setItem(`ban-do-3d.${k}`, v);
    });
    await p.goto(`http://127.0.0.1:${sv.address().port}/?x=${c.x}&z=${c.z}&gio=${c.gio}&dong=0`);
    await p.waitForFunction(() => window.__khoiDong && document.querySelector('#tai')?.hidden !== false, null, { timeout: 400_000, polling: 1000 });
    await p.addStyleTag({ content: '#hud, #nhan-thu { visibility: hidden !important }' });
    const cho = async (giay) => { const t0 = await p.evaluate(() => window.__tg ?? 0); await p.waitForFunction(([a, g]) => (window.__tg ?? 0) - a >= g, [t0, giay], { timeout: 400_000, polling: 500 }); };
    console.log(`${ten}: đã vào trò chơi`);
    await cho(1);
    if (c.xe) {
      await p.evaluate((ma) => { window.__raDuong(); window.__chonXe(ma); }, c.xe);
      await cho(3);
    }
    await p.evaluate((o) => { if (o.xoay !== null) window.__dk.xoay = o.xoay; window.__dk.ngang90 = o.ngang90; window.__dk.khoangCach = o.kc; }, c);
    await p.waitForFunction(() => !window.__troi || window.__troi().vom, null, { timeout: 40_000, polling: 500 }).catch(() => null);
    await cho(3);
    await p.screenshot({ path: join(dich, 'nuicam3d', `${ten}.png`), timeout: 300_000 });
    console.log(ten);
    await nc.close();
  }
} finally { await tb.close(); sv.close(); }
