/**
 * CHỤP DỮ LIỆU CÔNG KHAI CHO APP ANDROID (31/12/2026). App không có máy chủ, nên thế giới đã xuất bản từ Studio (gói sửa, địa danh, giá
 * dịch vụ, ảnh logo) phải nằm sẵn trong APK. Công cụ mở trang trò chơi đang phục vụ như một người chơi và lưu đúng các câu trả lời
 * công khai đó vào `app/du-lieu/api/...`, giữ nguyên đường dẫn; `vite.app.config.ts` chép sang gói web của app.
 * Chạy lại trước mỗi bản phát hành app nếu Studio vừa xuất bản:
 *   CHROME=<chrome> node tools/dong-goi/chup-du-lieu-app.mjs [gốc trang]
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { GOC_TRO_CHOI } from '../../src/loi/ten-mien.ts';

const DICH = resolve('app/du-lieu');
/** Chỉ các tuyến này: không bao giờ lưu tuyến theo thiết bị (`/api/toi`, `/api/ky`, `/api/ve-phong`...). */
const LAY = [/^\/api\/the-gioi$/, /^\/api\/ban-do-3d\/public$/, /^\/api\/tai-nguyen$/, /^\/api\/gia-dich-vu$/, /^\/api\/noi-dung$/, /^\/api\/tep\/[\w./-]+$/];
const CAN = ['/api/the-gioi', '/api/ban-do-3d/public', '/api/gia-dich-vu'];

const tb = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const co = new Map();
try {
  const tr = await tb.newPage();
  tr.on('response', async (r) => {
    const d = new URL(r.url()).pathname;
    if (!r.ok() || r.request().method() !== 'GET' || !LAY.some((x) => x.test(d))) return;
    const b = await r.body().catch(() => null);
    if (b?.length) co.set(d, b);
  });
  await tr.goto(`${process.argv[2] ?? GOC_TRO_CHOI}/tham-quan`);
  await tr.waitForTimeout(150_000);
} finally { await tb.close(); }

const thieu = CAN.filter((x) => !co.has(x));
if (thieu.length) { console.error(`Thiếu ${thieu.join(', ')} - giữ nguyên dữ liệu cũ.`); process.exit(1); }
rmSync(DICH, { recursive: true, force: true });
for (const [d, b] of [...co].sort()) {
  if (d.includes('..')) continue;
  const t = resolve(DICH, `.${d}`);
  mkdirSync(dirname(t), { recursive: true });
  writeFileSync(t, b);
  console.log(d, b.length);
}
