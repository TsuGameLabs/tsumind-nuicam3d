import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Hai trang: trang giới thiệu TĨNH (index.html - chữ + JSON-LD cho máy tìm kiếm, mục 4.3) và trang tham quan 3D.
export default defineConfig({
  server: { port: 3008, strictPort: true },
  preview: { port: 3008 },
  build: {
    sourcemap: false,
    rollupOptions: { input: { index: resolve(__dirname, 'index.html'), 'tham-quan': resolve(__dirname, 'tham-quan.html') } },
  },
});
