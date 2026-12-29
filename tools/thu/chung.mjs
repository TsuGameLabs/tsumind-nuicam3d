/**
 * PHẦN CHUNG của các phép thử trình duyệt (`tools/thu/phase-N.mjs`, từ Phase 2 đợt 13/10/2026). Dùng `playwright-core` của CHÍNH
 * repo này (devDependency từ đợt 6) + trình duyệt Chromium có sẵn trong bộ đệm máy:
 *   npm run dev                                   # cổng 3010, ở một cửa sổ khác
 *   CHROME=~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome node tools/thu/phase-2.mjs
 * Tùy chọn: GOC=http://localhost:3010 (trang cần thử), ANH=<thư mục> (lưu ảnh chụp), tham số dòng lệnh = tên nhóm cần chạy.
 * Máy không có card đồ họa vẫn chạy được (SwiftShader, 1-3 khung/giây).
 */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const { chromium } = createRequire(resolve(process.env.PLAYWRIGHT ?? '.') + '/')('playwright-core');
export const GOC = process.env.GOC ?? 'http://localhost:3010';
export const ANH = process.env.ANH ?? '';
export const DA_QUA_MAN_DAU = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
export const duLieu = (ten) => new URL(`../../src/loi/__tests__/du-lieu/${ten}`, import.meta.url).pathname;

export const br = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'],
});
let hong = 0;
export const kiem = (dung, ten, chiTiet = '') => { if (!dung) hong += 1; console.log(`${dung ? '  ✓' : '  ❌'} ${ten}${chiTiet ? ` - ${chiTiet}` : ''}`); };
export const sanSang = (p) => p.waitForFunction(() => window.__do && window.__do.fps !== undefined, null, { timeout: Math.max(180000, Number(process.env.HAN_TAI ?? 0)) });
/**
 * Số đo của một nhịp đo MỚI (trang thay `__do` mỗi giây thời gian khung hình). Chờ theo đồng hồ là sai trên máy chậm: đánh dấu
 * bản đang có rồi chờ tới khi nó bị thay.
 */
export const doLai = async (p) => {
  await p.evaluate(() => { window.__do._cu = true; });
  await p.waitForFunction(() => window.__do && !window.__do._cu, null, { timeout: 60000 });
  return p.evaluate(() => window.__do);
};
/** Cài đặt chia thẻ từ đợt 4 (Phase A1): ô nằm trong thẻ đang ẩn thì không bấm được - mở đúng thẻ trước. */
export const moThe = (p, the) => p.click(`#cd-the-${the}`);
export const cach = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * Mở một phiên MỚI (localStorage trống + `kho`). `mayChu` = đường dẫn tệp JSON trả cho `/api/ban-do-3d/public`, hoặc `null` =
 * máy chủ địa danh không trả lời (trang lùi về tệp tạm). Lỗi JS trên trang tính là một mục hỏng.
 */
export const moi = async (duong, { kho = DA_QUA_MAN_DAU, mayChu = null, khung = { width: 1100, height: 700 }, camUng = false, choGame = true, truoc = null, tuyen = [], ua = undefined } = {}) => {
  // Đợt 4 Phase A5: chọn xe ở menu có hoạt cảnh gọi xe (vài giây). Phép thử cũ cần lên xe NGAY nên mặc định tắt; bài thử
  // hoạt cảnh tự bật bằng `'ban-do-3d.hoat-canh-xe': '1'`.
  kho = { 'ban-do-3d.hoat-canh-xe': '0', ...kho };
  // `ua` (MP1): user agent thường thay HeadlessChrome - phòng chơi chặn UA tự động (`UA_TU_DONG`) ở bắt tay WebSocket.
  const ctx = await br.newContext({ viewport: khung, hasTouch: camUng, isMobile: camUng, ...(ua ? { userAgent: ua } : {}) });
  // Chỉ gieo localStorage ở lần mở ĐẦU của phiên - các lần nạp lại phải thấy đúng thứ trang đã tự ghi.
  await ctx.addInitScript((k) => {
    if (sessionStorage.getItem('_da-gieo')) return;
    sessionStorage.setItem('_da-gieo', '1');
    for (const [a, b] of Object.entries(k)) localStorage.setItem(a, b);
  }, kho);
  // `truoc` (đợt 9 Q4): mã chạy trước mọi mã của trang (giả lập API trình duyệt - toàn màn hình, loại mạng...).
  if (truoc) await ctx.addInitScript(truoc);
  const p = await ctx.newPage();
  p.yeuCau = [];
  p.on('request', (r) => p.yeuCau.push(r.url()));
  p.on('pageerror', (e) => { hong += 1; console.log('  ❌ lỗi JS trên trang:', e.message); });
  // `mayChu: 'that'` (G1): chuyển tiếp sang Worker THẬT (`API_THAT`, mặc định production) - địa danh D1 + gói thế giới đang phục vụ.
  if (mayChu === 'that') {
    const API_THAT = process.env.API_THAT ?? 'https://nuicam3d.tsumind.com';
    await p.route(/\/api\/(ban-do-3d\/public|the-gioi)(\?|$)/, async (r) => { const u = new URL(r.request().url()); await r.fulfill({ response: await r.fetch({ url: API_THAT + u.pathname + u.search }) }); });
  } else await p.route('**/api/ban-do-3d/public*', (r) => (mayChu ? r.fulfill({ path: mayChu, contentType: 'application/json' }) : r.fulfill({ status: 502, body: '{}' })));
  // `tuyen` (B1): [mẫu, xử lý] giả lập tuyến máy chủ khác, đặt TRƯỚC khi mở trang (trang gọi ngay lúc khởi động).
  for (const [mau, xl] of tuyen) await p.route(mau, xl);
  // HAN_TAI= (ms): hạn nạp trang khi máy dùng chung quá tải (mặc định 30 giây của Playwright).
  await p.goto(GOC + duong, { timeout: Number(process.env.HAN_TAI ?? 30000) });
  // `choGame: false` cho trang không phải trò chơi (studio - đợt 4 Phase D2).
  if (choGame) await sanSang(p);
  return p;
};

/** Chạy các nhóm (lọc theo tham số dòng lệnh), đóng trình duyệt, thoát 1 nếu có mục hỏng. */
export const chay = async (nhom) => {
  const chon = process.argv.slice(2);
  for (const [ten, ham] of Object.entries(nhom)) if (!chon.length || chon.includes(ten)) await ham();
  await br.close();
  console.log(hong ? `\n❌ ${hong} mục hỏng.` : '\n✓ Mọi mục đạt.');
  process.exit(hong ? 1 : 0);
};

/**
 * Vuốt bằng NGÓN TAY qua CDP (đợt 3 ngày 14/10/2026). `Input.synthesizeScrollGesture` không cuộn gì trong bản không đầu - đo ở đối
 * chứng dương: trang trơn có hộp cuộn được vẫn đứng 0. Chuỗi touchStart / touchMove / touchEnd thì cuộn thật. Trang PHẢI có thẻ
 * meta viewport, không thì `isMobile` dựng trang 980 px và hộp nào cũng cao hơn màn hình.
 */
export const vuot = async (p, x, y, dx, dy, buoc = 12) => {
  const cdp = await p.context().newCDPSession(p);
  const g = (type, px, py) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: Math.round(px), y: Math.round(py), id: 1 }] });
  await g('touchStart', x, y);
  for (let i = 1; i <= buoc; i += 1) { await g('touchMove', x + (dx * i) / buoc, y + (dy * i) / buoc); await p.waitForTimeout(16); }
  await g('touchEnd');
  await cdp.detach();
};
