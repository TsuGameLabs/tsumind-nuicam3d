import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readdirSync, statSync } from 'node:fs';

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
  server: { port: 3008, strictPort: true },
  preview: { port: 3008 },
  build: {
    sourcemap: false,
    rollupOptions: { input: { index: resolve(__dirname, 'index.html'), 'tham-quan': resolve(__dirname, 'tham-quan.html') } },
  },
});
