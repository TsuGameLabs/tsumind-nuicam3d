/**
 * ẢNH NỀN MÀN TẢI (đợt 9 Q1, Z32): chụp vài cảnh đẹp TỪ CHÍNH TRÒ CHƠI (ẩn mọi giao diện) rồi mã hoá WebP ~60 kB NGAY TRONG trình
 * duyệt (canvas.toDataURL('image/webp')) - không cần cwebp. Ghi `src/anh/nen-tai/<ten>.webp` (Vite băm tên khi dựng).
 * Cách chạy: như `chung.mjs` (cần `npm run dev`); tham số = tên cảnh cần chụp lại. XEM TỪNG ẢNH trước khi commit.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { chay, moi } from './chung.mjs';

// `RA=<thư mục>/`: ghi ra ngoài `src/` (ghi vào src/ giữa lượt chụp = Vite nạp lại trang đang chụp), xem xong mới chép vào.
const RA = process.env.RA ?? new URL('../../src/anh/nen-tai/', import.meta.url).pathname;
mkdirSync(RA, { recursive: true });
const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const KHUNG = { width: 1280, height: 720 };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 2400000 }));
const MUC_TIEU = 62 * 1024;

/**
 * Cảnh: chỗ đứng (x, z cảnh), giờ, hướng camera (xoay, ngang90 = cúi / ngửa), khoảng cách camera. G1 (22/10/2026): dữ liệu D1 THẬT
 * (`mayChu: 'that'` - tên địa danh mới nhất + gói thế giới), nhân vật + cảnh chính ở 2/3 TRÊN khung (dải tải kính mờ nằm ở đáy).
 * Toạ độ theo `public/data/poi.json` đã đồng bộ D1 (`dong-bo-poi.mjs`) và `cap-treo.json`.
 */
const CANH = {
  'tru-so': { duong: '/tham-quan.html?x=-1715&z=-1000&gio=8.5&dong=0', xoay: 1.57, ngang90: 0.12, kc: 16 },
  'ho-thuy-liem': { duong: '/tham-quan.html?x=-6135&z=-3170&gio=17.2&dong=0', xoay: 0, ngang90: 0.15, kc: 14 },
  'cap-treo': { duong: '/tham-quan.html?x=-2300&z=-2370&gio=9.5&dong=0', xoay: 1.45, ngang90: 0.1, kc: 14 },
  // Chợ An Hảo: camera va mái chợ (ảnh hỏng) - thay bằng phum sóc trước Chùa Svai Ta Som.
  'phum-soc': { duong: '/tham-quan.html?x=-1406&z=-1110&gio=16.5&dong=0', xoay: 0, ngang90: 0.15, kc: 16 },
  'dem': { duong: '/tham-quan.html?x=-2339&z=-2340&gio=21&dong=0', xoay: 4.2, ngang90: -0.15, kc: 18 },
};

const chup = async (ten, c) => {
  console.log('Chụp', ten);
  const p = await moi(c.duong, { kho: KHO, khung: KHUNG, mayChu: 'that' });
  await p.addStyleTag({ content: '#vung > :not(#canh) { visibility: hidden !important; } #vung #canh { visibility: visible !important; }' });
  await p.evaluate((o) => { window.__dk.xoay = o.xoay; window.__dk.ngang90 = o.ngang90; window.__dk.khoangCach = o.kc; }, c);
  // Vòm trời nạp trễ (1,5 giây) + mô hình gần nạp xong.
  await p.waitForFunction(() => !window.__troi || window.__troi().vom, null, { timeout: 300000 }).catch(() => null);
  await choTg(p, Number(process.env.CHO_TG ?? 3));
  const jpg = await p.screenshot({ type: 'jpeg', quality: 95, timeout: 300000 });
  const webp = await p.evaluate(async ([b64, muc]) => {
    const anh = new Image();
    anh.src = `data:image/jpeg;base64,${b64}`;
    await anh.decode();
    const cv = document.createElement('canvas');
    cv.width = anh.width; cv.height = anh.height;
    cv.getContext('2d').drawImage(anh, 0, 0);
    let ra = '';
    for (let q = 0.82; q >= 0.3; q -= 0.06) { ra = cv.toDataURL('image/webp', q); if (ra.length * 0.75 <= muc) break; }
    return ra.split(',')[1];
  }, [jpg.toString('base64'), MUC_TIEU]);
  const b = Buffer.from(webp, 'base64');
  writeFileSync(`${RA}${ten}.webp`, b);
  console.log(`  ✓ ${ten}.webp ${(b.length / 1024).toFixed(0)} kB`);
  await p.context().close();
};

await chay(Object.fromEntries(Object.entries(CANH).map(([ten, c]) => [ten, () => chup(ten, c)])));
