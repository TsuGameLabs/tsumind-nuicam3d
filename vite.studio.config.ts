import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { thayChoGiu } from './src/loi/ten-mien';
import goc, { DAU_RA_SACH } from './vite.config';

/**
 * BẢN BUILD CỦA STUDIO (đợt 4, Phase C3) -> `dist-studio/`, Pages project studio (đứng sau Cloudflare Access).
 * Các trang: `ranh-gioi.html` (Ranh giới 7 ấp + chia sẻ bản đồ - kế hoạch M), `quan-tri.html` (nội dung, chuyển giao, giám sát, người dùng - phục vụ ở `/`), `studio.html` (World Editor),
 * `tham-quan.html` (trò chơi, để "Chơi thử" bản nháp cùng origin). Mã studio KHÔNG BAO GIỜ vào bản build của trò chơi (`dist/`).
 *   npm run build:studio   rồi   cd studio-pages && ./agents.sh phat-hanh studio
 */
const ra = resolve(__dirname, 'dist-studio');
const g = goc as Record<string, any>;
export default defineConfig({
  define: g.define,
  worker: g.worker,
  // Bỏ plugin danh mục offline của trò chơi (ghi vào dist/); giữ ghi công giấy phép + bỏ chú thích HTML.
  plugins: [
    ...(g.plugins as Array<{ name: string }>).filter((p) => p.name !== 'danh-muc-offline'),
    {
      name: 'studio-hoan-tat', apply: 'build', closeBundle() {
        copyFileSync(resolve(ra, 'quan-tri.html'), resolve(ra, 'index.html'));
        // Phiếu 20261112-01: tên miền trong CSP (frame-src) thay từ src/loi/ten-mien.ts.
        writeFileSync(resolve(ra, '_headers'), thayChoGiu(readFileSync(resolve(__dirname, 'studio-pages/_headers'), 'utf8')));
        // 23/10 (nonce CSP): `_routes.json` RIÊNG của studio thay bản của trò chơi chép từ public/ (Function chỉ chạy ở /api/* + trang HTML).
        copyFileSync(resolve(__dirname, 'studio-pages/_routes.json'), resolve(ra, '_routes.json'));
        // X2: có 404.html thì Pages trả 404 THẬT cho đường lạ (thay lối lùi SPA trả index.html mã 200); đường thẻ quản trị do middleware viết lại.
        copyFileSync(resolve(__dirname, 'studio-pages/404.html'), resolve(ra, '404.html'));
        // Không service worker ở studio: trang quản trị phải luôn là bản mới nhất, không đọc từ bộ đệm ngoại tuyến của trò chơi.
        rmSync(resolve(ra, 'sw.js'), { force: true });
      },
    },
  ],
  server: { port: Number(process.env.CONG_STUDIO ?? 3011), strictPort: true },
  build: {
    outDir: ra,
    emptyOutDir: true,
    sourcemap: false,
    rolldownOptions: { output: DAU_RA_SACH, input: { 'quan-tri': resolve(__dirname, 'quan-tri.html'), studio: resolve(__dirname, 'studio.html'), 'ranh-gioi': resolve(__dirname, 'ranh-gioi.html'), 'tham-quan': resolve(__dirname, 'tham-quan.html') } },
  },
});
