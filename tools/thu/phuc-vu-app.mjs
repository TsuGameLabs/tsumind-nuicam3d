// PHỤC VỤ BẢN WEB ĐÓNG TRONG APP như WebView làm (CSP không có mạng ngoài, thiếu tệp là 404) + mở Chromium không card đồ họa.
// Dùng cho `app-ben.mjs` và `app-do.mjs`. `GOI=<thư mục>` để thử một bản dựng khác (so sánh trước / sau).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';

const GOC = process.env.GOI ?? 'app/goi-web/web';
const KIEU = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' };
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob: data:; worker-src 'self' blob:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'";

export const phucVu = async () => {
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
  const tb = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  return { goc: `http://127.0.0.1:${sv.address().port}`, tb, thieu, dong: async () => { await tb.close(); sv.close(); } };
};

// Chờ hết màn tải và vòng lặp đã chạy được ít nhất một nhịp.
export const vaoCanh = async (tr) => {
  await tr.waitForFunction(() => window.__khoiDong?.().giaiDoan === 'chay' && window.__tg > 0.2, null, { timeout: 240_000, polling: 500 });
};
