import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { cpSync, renameSync, rmSync } from 'node:fs';
import goc, { DAU_RA_SACH } from './vite.config';

/**
 * BẢN BUILD CHO APP ANDROID (31/12/2026) -> `app/goi-web/web/`, gói vào APK và chạy trong WebView gốc của `app/`.
 * Chỉ có trang trò chơi: không trang giới thiệu, không bản đồ nhúng, không service worker, không tệp cấu hình Cloudflare Pages.
 * Mọi khác biệt lúc chạy đi theo hằng `LA_APP` (`src/nen-tang/index.ts`).
 *   npm run build:app
 */
const ra = resolve(__dirname, 'app/goi-web/web');
const g = goc as Record<string, any>;
/** Tệp trong `public/` chỉ có nghĩa với trang web. `basis`: bộ giải mã KTX2 đang tắt. */
const BO = ['_headers', '_redirects', '_routes.json', 'sw.js', 'robots.txt', 'manifest.webmanifest', 'og-image.png', 'anh-pwa', 'basis', '.well-known',
  'favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-96x96.png', 'favicon-studio.svg', 'favicon-studio-32.png', 'apple-touch-icon.png',
  'android-chrome-192x192.png', 'android-chrome-512x512.png', 'android-chrome-maskable-192x192.png', 'android-chrome-maskable-512x512.png'];

export default defineConfig({
  define: { ...g.define, __NEN_TANG__: JSON.stringify('android') },
  worker: g.worker,
  plugins: [
    ...(g.plugins as Array<{ name: string }>).filter((p) => p.name !== 'danh-muc-offline'),
    { name: 'app-bo-the-web', apply: 'build', transformIndexHtml: (html: string) => html
      .replace(/\s*<link rel="(?:icon|apple-touch-icon|manifest|canonical)"[^>]*>/g, '')
      .replace(/\s*<meta (?:property="og:|name="twitter:)[^>]*>/g, '') },
    { name: 'app-hoan-tat', apply: 'build', closeBundle() {
      for (const t of BO) rmSync(resolve(ra, t), { recursive: true, force: true });
      renameSync(resolve(ra, 'tham-quan.html'), resolve(ra, 'index.html'));
      // Thế giới đã xuất bản từ Studio, chụp bằng tools/dong-goi/chup-du-lieu-app.mjs.
      cpSync(resolve(__dirname, 'app/du-lieu'), ra, { recursive: true });
    } },
  ],
  build: {
    target: g.build.target,
    outDir: ra,
    emptyOutDir: true,
    sourcemap: false,
    rolldownOptions: { input: { 'tham-quan': resolve(__dirname, 'tham-quan.html') }, output: { ...DAU_RA_SACH, manualChunks: g.build.rolldownOptions.output.manualChunks } },
  },
});
