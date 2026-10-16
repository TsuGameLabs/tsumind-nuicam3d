import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readFileSync, readdirSync, statSync } from 'node:fs';

// Kích thước (byte, chưa nén) của mọi tệp dữ liệu / mô hình - màn tải dùng để hiện phần trăm THẬT (`src/giao-dien/man-tai.ts`).
const kichThuoc: Record<string, number> = {};
for (const thuMuc of ['data', 'models']) {
  for (const ten of readdirSync(resolve(__dirname, 'public', thuMuc))) {
    kichThuoc[`/${thuMuc}/${ten}`] = statSync(resolve(__dirname, 'public', thuMuc, ten)).size;
  }
}

// Hai trang: trang giới thiệu TĨNH (index.html - chữ + JSON-LD cho máy tìm kiếm, mục 4.3) và trang tham quan 3D.
export default defineConfig({
  define: { __KICH_THUOC__: JSON.stringify(kichThuoc) },
  // Đợt 4 Phase G1 (vệ sinh bản build): bỏ console / debugger, bỏ chú thích giấy phép trong mã nén - ghi công đầy đủ phát hành kèm ở
  // `/LICENSES.md` (plugin bên dưới), không xoá khỏi phân phối. Không sourcemap. Kiểm bằng `tools/kiem-tra/ve-sinh.mjs`.
  esbuild: process.env.NODE_ENV === 'production' || process.argv.includes('build') ? { drop: ['console', 'debugger'], legalComments: 'none' } : {},
  plugins: [
    { name: 'giay-phep', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'LICENSES.md', source: readFileSync(resolve(__dirname, 'LICENSES.md'), 'utf8') }); } },
    // Chú thích HTML là ghi chú nội bộ của người phát triển - không gửi ra trình duyệt người chơi.
    { name: 'bo-chu-thich-html', apply: 'build', transformIndexHtml: (html: string) => html.replace(/<!--(?!\[if)[\s\S]*?-->\s*/g, '') },
  ],
  server: { port: 3008, strictPort: true },
  preview: { port: 3008 },
  build: {
    sourcemap: false,
    // Studio (đợt 4 Phase D2) KHÔNG vào bản phát hành của trò chơi: chỉ build khi STUDIO=1 (Pages project riêng sau Cloudflare Access - C3).
    // Máy dev vẫn mở được http://localhost:3008/studio.html (Vite dev phục vụ mọi trang ở gốc).
    rollupOptions: { input: { index: resolve(__dirname, 'index.html'), 'tham-quan': resolve(__dirname, 'tham-quan.html'), ...(process.env.STUDIO === '1' ? { studio: resolve(__dirname, 'studio.html') } : {}) } },
  },
});
