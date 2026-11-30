/**
 * ẢNH THƯ VIỆN TRANG GIỚI THIỆU (phase G4, 21/11/2026): chụp vài cảnh TỪ CHÍNH TRÒ CHƠI (ẩn giao diện) rồi sinh hai cỡ WebP bằng
 * `sharp` - bản lớn cho hộp xem ảnh, bản nhỏ cho lưới / ảnh bìa trên điện thoại. Cùng cách làm với `chup-nen.mjs` (ảnh màn tải),
 * khác ở khổ ảnh và chỗ ghi.
 *   npm run dev                                   # cổng 3010, cửa sổ khác
 *   CHROME=~/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome RA=/tmp/anh/ node tools/thu/anh-gioi-thieu.mjs
 * `RA` mặc định ghi thẳng `src/anh/gioi-thieu/` - KHI DEV SERVER ĐANG CHẠY phải đặt `RA` ra ngoài `src/` (ghi vào `src/` giữa lượt
 * chụp = Vite nạp lại trang đang chụp = ảnh hỏng), xem ảnh xong mới chép vào. Tham số dòng lệnh = tên cảnh cần chụp lại.
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chay, moi } from './chung.mjs';

const sharp = createRequire(resolve('.') + '/')('sharp');
const RA = process.env.RA ?? new URL('../../src/anh/gioi-thieu/', import.meta.url).pathname;
mkdirSync(RA, { recursive: true });
const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'cao', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 2400000 }));

/**
 * Cảnh: chỗ đứng (x, z), giờ trong ngày, hướng camera (xoay, ngang90 = cúi / ngửa), khoảng cách camera, khổ chụp và cỡ bản nhỏ.
 * Toạ độ theo `public/data/poi.json` (đã đồng bộ D1) - dùng dữ liệu D1 THẬT (`mayChu: 'that'`) cho đúng tên địa danh mới nhất.
 */
const CANH = {
  // `ngang90` ÂM = camera ngửa lên: đường chân trời tụt xuống, bớt mảng đất trống chiếm đáy khung (bẫy của lượt chụp đầu).
  bia: { duong: '/tham-quan.html?x=-2300&z=-2370&gio=16.5&dong=0', xoay: 2.2, ngang90: -0.08, kc: 22, rong: 1366, cao: 768, nho: 800 },
  'tru-so': { duong: '/tham-quan.html?x=-1715&z=-1000&gio=8.5&dong=0', xoay: 1.57, ngang90: 0.08, kc: 16 },
  'ho-thuy-liem': { duong: '/tham-quan.html?x=-6135&z=-3170&gio=17.2&dong=0', xoay: 0, ngang90: -0.04, kc: 18 },
  'cap-treo': { duong: '/tham-quan.html?x=-2300&z=-2370&gio=9.5&dong=0', xoay: 2.9, ngang90: -0.02, kc: 16 },
  'phum-soc': { duong: '/tham-quan.html?x=-1406&z=-1110&gio=16.5&dong=0', xoay: 0, ngang90: 0.02, kc: 16 },
  dem: { duong: '/tham-quan.html?x=-2339&z=-2340&gio=21&dong=0', xoay: 4.2, ngang90: -0.12, kc: 18 },
};

/**
 * Tắt thủy vân (B1 / B2) cho lượt chụp: lớp thủy vân tự dựng lại khi bị ẩn bằng CSS, nên phải tắt từ CẤU HÌNH.
 * Thân phải BỌC trong `data` - `docJson` của `src/giao-dien/thuy-van.ts` chỉ lấy `json.data` (quên bọc = ảnh vẫn đầy thủy vân).
 */
const TAT_THUY_VAN = [[/\/api\/cau-hinh-bao-mat/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { thuyVan: { cheDo: 'tat' }, baoVe: {} } }) })]];

const ghi = async (anh, ten, rong, cao, chatLuong) => {
  const b = await sharp(anh).resize(rong, cao, { fit: 'cover' }).webp({ quality: chatLuong, effort: 6 }).toBuffer();
  writeFileSync(`${RA}${ten}.webp`, b);
  console.log(`  ✓ ${ten}.webp ${rong}x${cao} ${(b.length / 1024).toFixed(0)} kB`);
};

const chup = async (ten, c) => {
  console.log('Chụp', ten);
  const rong = c.rong ?? 1280;
  const cao = c.cao ?? 720;
  const p = await moi(c.duong, { kho: KHO, khung: { width: rong, height: cao }, mayChu: 'that', tuyen: TAT_THUY_VAN });
  await p.addStyleTag({ content: '#vung > :not(#canh) { visibility: hidden !important; } #vung #canh { visibility: visible !important; }' });
  await p.evaluate((o) => { window.__dk.xoay = o.xoay; window.__dk.ngang90 = o.ngang90; window.__dk.khoangCach = o.kc; }, c);
  await p.waitForFunction(() => !window.__troi || window.__troi().vom, null, { timeout: 300000 }).catch(() => null);
  await choTg(p, Number(process.env.CHO_TG ?? 4));
  const png = await p.screenshot({ type: 'png', timeout: 300000 });
  await ghi(png, ten, rong, cao, 80);
  await ghi(png, `${ten}-${c.nho ?? 640}`, c.nho ?? 640, Math.round(((c.nho ?? 640) * cao) / rong), 78);
  await p.context().close();
};

await chay(Object.fromEntries(Object.entries(CANH).map(([ten, c]) => [ten, () => chup(ten, c)])));
