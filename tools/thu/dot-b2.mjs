/**
 * B2 (23/10/2026) - CHỐNG SAO CHÉP + DEVTOOLS. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Máy dev không có Worker: giả lập
 * `GET /api/cau-hinh-bao-mat` (có `baoVe`) + `/api/tin-hieu` trong Node; logic máy chủ đã kiểm ở vitest `thuy-van.test.ts`.
 * Máy dev KHÔNG đo DevTools (người phát triển mở liên tục) - bài này bật lại bằng `?thu-devtools` (chỉ tín hiệu kích thước: Playwright
 * nối CDP làm console chậm như DevTools mở). "Mở DevTools" giả = đè `outerHeight` lớn hơn hẳn `innerHeight` (gắn dưới).
 *   gioiThieu - chuột phải / bôi đen / chép / kéo ảnh / Ctrl+S,U,P / F12 bị chặn ngoài ô nhập; tắt lớp ở cấu hình -> không chặn
 *   devtools  - mở giả -> màn đen + tín hiệu `devtools`; đóng -> gỡ; 390x844 cảm ứng + cửa sổ hẹp máy tính -> KHÔNG dương tính giả
 *   troChoi   - ô tìm địa danh gõ / chép được; canvas chặn chuột phải; màn đen dừng đồng hồ trò chơi, đóng thì chạy lại
 *   studio    - bảng lớp theo trang: đổi + Lưu -> cấu hình máy chủ đổi; studio mặc định KHÔNG chặn chuột phải (editor dùng)
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const DU = { chuotPhai: true, boiDen: true, keoTha: true, saoChep: true, phim: true, inAn: true, devtools: 'man-den' };
const mc = { cauHinh: null, tinHieu: [] };
const datMacDinh = () => { mc.cauHinh = { thuyVan: { cheDo: 'tat', kieu: 'lap', doMo: 8, goc: -30, dong1: 'BẢN THỬ KỸ THUẬT', trang: [] }, baoVe: { 'tro-choi': { ...DU }, 'gioi-thieu': { ...DU }, nhung: { ...DU }, studio: { ...DU, chuotPhai: false, boiDen: false, keoTha: false, saoChep: false, devtools: 'ghi' } } }; };
datMacDinh();
const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status < 400 ? { status: 'success', data } : { status: 'error', message: data }) });
const TUYEN = [
  [/\/api\/cau-hinh-bao-mat$/, (r) => tra(r, mc.cauHinh)],
  [/\/api\/truy-vet$/, (r) => tra(r, { ma: 'K7Q2M9XA', tuDong: false }, 201)],
  [/\/api\/tin-hieu$/, (r) => { mc.tinHieu.push(JSON.parse(r.request().postData() ?? '{}')); return tra(r, { ok: true }); }],
];
const TUYEN_STUDIO = [[/\/api\/studio\//, (r) => {
  const p = new URL(r.request().url()).pathname.slice('/api/studio/'.length); const m = r.request().method();
  if (p === 'toi') return tra(r, { email: 'chu@xa.vn', vaiTro: ['quan-tri'], chuSoHuu: true, phamVi: null });
  if (p === 'cau-hinh/bao-mat' && m === 'GET') return tra(r, mc.cauHinh);
  if (p === 'cau-hinh/bao-mat' && m === 'PUT') { mc.cauHinh = JSON.parse(r.request().postData()).giaTri; return tra(r, mc.cauHinh); }
  if (p === 'truy-vet' && m === 'POST') return tra(r, { ma: 'K7Q2M9XA', tuDong: false }, 201);
  return tra(r, 'không có', 404);
}]];

/** Gửi sự kiện tổng hợp vào phần tử `chon` -> true nếu BỊ CHẶN (defaultPrevented). */
const biChan = (p, chon, loai, them = {}) => p.evaluate(([c, l, t]) => {
  const el = document.querySelector(c);
  if (!el) return null;
  const e = l === 'keydown' ? new KeyboardEvent(l, { bubbles: true, cancelable: true, ...t })
    : l === 'copy' || l === 'cut' ? new ClipboardEvent(l, { bubbles: true, cancelable: true })
      : l === 'dragstart' ? new DragEvent(l, { bubbles: true, cancelable: true }) : new MouseEvent(l, { bubbles: true, cancelable: true });
  if (l === 'copy' && t.chon) { const r = document.createRange(); r.selectNodeContents(el); getSelection().removeAllRanges(); getSelection().addRange(r); }
  if (t.focus) el.focus();
  return !el.dispatchEvent(e);
}, [chon, loai, them]);
const choBaoVe = (p) => p.waitForFunction(() => document.documentElement.classList.contains('bv-chon') || document.documentElement.classList.contains('bv-in'), null, { timeout: 60000 }).then(() => true, () => false);
const manDen = (p) => p.evaluate(() => [...document.body.children].some((x) => x.getAttribute('role') === 'alertdialog' && /Đóng công cụ nhà phát triển/.test(x.textContent ?? '')));
const choManDen = (p, co, ms = 30000) => p.waitForFunction((c) => [...document.body.children].some((x) => x.getAttribute('role') === 'alertdialog' && /Đóng công cụ/.test(x.textContent ?? '')) === c, co, { timeout: ms }).then(() => true, () => false);
const moDevtoolsGia = (p, mo) => p.evaluate((m) => { Object.defineProperty(window, 'outerHeight', { configurable: true, get: () => innerHeight + (m ? 520 : 90) }); Object.defineProperty(window, 'outerWidth', { configurable: true, get: () => innerWidth }); }, mo);

await chay({
  async gioiThieu() {
    console.log('TRANG GIỚI THIỆU - CÁC LỚP CHỐNG SAO CHÉP');
    datMacDinh();
    const p = await moi('/', { choGame: false, tuyen: TUYEN });
    kiem(await choBaoVe(p), 'module bảo vệ đã gắn (lớp CSS trên <html>)');
    kiem(await biChan(p, 'h1', 'contextmenu') === true, 'chuột phải trên chữ bị chặn');
    kiem(await biChan(p, 'h1', 'selectstart') === true, 'bôi đen chữ bị chặn');
    kiem(await p.evaluate(() => getComputedStyle(document.body).userSelect) === 'none', 'body user-select: none');
    kiem(await biChan(p, 'h1', 'copy', { chon: true }) === true, 'chép chữ trang bị chặn');
    const anh = await p.evaluate(() => !!document.querySelector('img'));
    if (anh) kiem(await biChan(p, 'img', 'dragstart') === true, 'kéo ảnh bị chặn');
    for (const [k, m, n] of [['s', { ctrlKey: true }, 'Ctrl+S'], ['u', { ctrlKey: true }, 'Ctrl+U'], ['p', { ctrlKey: true }, 'Ctrl+P'], ['I', { ctrlKey: true, shiftKey: true, code: 'KeyI' }, 'Ctrl+Shift+I'], ['F12', {}, 'F12']]) {
      kiem(await biChan(p, 'body', 'keydown', { key: k, ...m }) === true, `${n} bị chặn`);
    }
    kiem(await biChan(p, 'body', 'keydown', { key: 'c', ctrlKey: true }) === false, 'Ctrl+C KHÔNG bị chặn ở phím (editor dùng; chặn ở sự kiện copy)');
    // Ô nhập chèn thử (trang giới thiệu tĩnh chưa có ô nhập - G2 thêm biểu mẫu).
    await p.evaluate(() => { const i = document.createElement('input'); i.id = 'o-thu'; i.value = 'chép được'; document.body.prepend(i); });
    kiem(await biChan(p, '#o-thu', 'contextmenu') === false && await biChan(p, '#o-thu', 'selectstart') === false, 'ô nhập: chuột phải / bôi đen được');
    kiem(await biChan(p, '#o-thu', 'copy', { focus: true }) === false, 'ô nhập: chép được');
    await p.fill('#o-thu', 'gõ được');
    kiem(await p.inputValue('#o-thu') === 'gõ được', 'ô nhập: gõ được');
    kiem(await p.evaluate(() => getComputedStyle(document.querySelector('#o-thu')).userSelect) !== 'none', 'ô nhập: user-select khác none');
    await p.emulateMedia({ media: 'print' });
    kiem(await p.evaluate(() => getComputedStyle(document.body).display) === 'none', 'bản in: trang trắng');
    await p.emulateMedia({ media: 'screen' });
    await p.context().close();
    // Tắt lớp ở cấu hình -> không chặn.
    mc.cauHinh.baoVe['gioi-thieu'] = { ...DU, chuotPhai: false, boiDen: false, phim: false, inAn: false, keoTha: false, saoChep: false };
    const q = await moi('/', { choGame: false, tuyen: TUYEN });
    await q.waitForTimeout(6000);
    kiem(await biChan(q, 'h1', 'contextmenu') === false && await biChan(q, 'body', 'keydown', { key: 's', ctrlKey: true }) === false, 'tắt lớp ở studio -> chuột phải / Ctrl+S không bị chặn');
    await q.context().close();
  },

  async devtools() {
    console.log('PHÁT HIỆN DEVTOOLS (giả lập) - MÀN ĐEN + TÍN HIỆU + DƯƠNG TÍNH GIẢ');
    datMacDinh(); mc.tinHieu = [];
    const p = await moi('/?thu-devtools', { choGame: false, tuyen: TUYEN, khung: { width: 1280, height: 800 } });
    kiem(await choBaoVe(p), 'module bảo vệ đã gắn');
    await p.waitForTimeout(5000);
    kiem(!(await manDen(p)), 'cửa sổ bình thường: không màn đen');
    await moDevtoolsGia(p, true);
    kiem(await choManDen(p, true), 'DevTools gắn dưới (giả) -> màn đen');
    kiem(mc.tinHieu.some((t) => t.loai === 'devtools' && /gioi-thieu duoi:/.test(t.chiTiet)), 'gửi tín hiệu devtools (trang + lý do)', JSON.stringify(mc.tinHieu));
    if (ANH) await p.screenshot({ path: `${ANH}/dot-b2-man-den.png` }).catch(() => null);
    await moDevtoolsGia(p, false);
    kiem(await choManDen(p, false), 'đóng DevTools -> gỡ màn đen');
    kiem(mc.tinHieu.length === 1, 'tín hiệu chỉ gửi một lần mỗi phiên', String(mc.tinHieu.length));
    await p.context().close();
    // Chế độ "Chỉ ghi": không màn đen nhưng vẫn gửi tín hiệu.
    mc.cauHinh.baoVe['gioi-thieu'].devtools = 'ghi'; mc.tinHieu = [];
    const g = await moi('/?thu-devtools', { choGame: false, tuyen: TUYEN, khung: { width: 1280, height: 800 } });
    await choBaoVe(g); await moDevtoolsGia(g, true); await g.waitForTimeout(8000);
    kiem(!(await manDen(g)) && mc.tinHieu.length === 1, 'chế độ "Chỉ ghi tín hiệu": không màn đen, có tín hiệu');
    await g.context().close();
    // Dương tính giả: điện thoại 390x844 (cảm ứng) có thanh địa chỉ co giãn; cửa sổ máy tính hẹp.
    mc.cauHinh.baoVe['gioi-thieu'].devtools = 'man-den'; mc.tinHieu = [];
    const d = await moi('/?thu-devtools', { choGame: false, tuyen: TUYEN, khung: { width: 390, height: 844 }, camUng: true });
    await choBaoVe(d); await moDevtoolsGia(d, true); await d.waitForTimeout(8000);
    kiem(!(await manDen(d)) && mc.tinHieu.length === 0, '390x844 cảm ứng: bỏ tín hiệu kích thước -> không màn đen dù kích thước lệch');
    await d.context().close();
    // Lỗ người dùng gặp 23/10: DevTools chế độ GIẢ LẬP điện thoại (cảm ứng + UA Android) -> trước đây bỏ đo hẳn. Đo console thật:
    // CDP của Playwright làm console.table chậm như DevTools mở.
    const e = await moi('/?thu-devtools=console', { choGame: false, tuyen: TUYEN, khung: { width: 412, height: 915 }, camUng: true });
    kiem(await choBaoVe(e) && await choManDen(e, true), 'giả lập Pixel (cảm ứng) + console bị theo dõi -> màn đen');
    for (let i = 0; i < 20 && !mc.tinHieu.length; i++) await e.waitForTimeout(500);
    kiem(mc.tinHieu.some((t) => /console:/.test(t.chiTiet)), 'tín hiệu ghi lý do console', JSON.stringify(mc.tinHieu));
    await e.context().close();
    mc.tinHieu = [];
    const h = await moi('/?thu-devtools', { choGame: false, tuyen: TUYEN, khung: { width: 420, height: 760 } });
    await choBaoVe(h); await h.waitForTimeout(8000);
    kiem(!(await manDen(h)) && mc.tinHieu.length === 0, 'cửa sổ máy tính hẹp 420x760: không dương tính giả');
    await h.context().close();
  },

  async troChoi() {
    console.log('TRÒ CHƠI - Ô NHẬP + MÀN ĐEN DỪNG VÒNG LẶP');
    datMacDinh(); mc.tinHieu = [];
    const p = await moi('/tham-quan.html?dong=0&thu-devtools', { tuyen: TUYEN });
    kiem(await choBaoVe(p), 'module bảo vệ đã gắn trong trò chơi');
    kiem(await biChan(p, '#vung canvas', 'contextmenu') === true, 'canvas: chuột phải bị chặn');
    await p.evaluate(() => document.querySelector('#dich-chuyen').showModal());
    await p.fill('#tim-dia-danh', 'chua').catch(() => null);
    kiem(await p.inputValue('#tim-dia-danh').catch(() => '') === 'chua', 'ô tìm địa danh gõ được');
    kiem(await biChan(p, '#tim-dia-danh', 'copy', { focus: true }) === false, 'ô tìm địa danh chép được');
    await p.evaluate(() => { document.activeElement?.blur(); document.querySelector('#dich-chuyen').close(); });
    await moDevtoolsGia(p, true);
    kiem(await choManDen(p, true, 120000), 'mở DevTools (giả) -> màn đen trong trò chơi');
    const t0 = await p.evaluate(() => window.__tg);
    await p.waitForTimeout(6000);
    const t1 = await p.evaluate(() => window.__tg);
    kiem(t1 === t0, 'màn đen: đồng hồ trò chơi đứng (dừng vẽ / mô phỏng)', `${t0} -> ${t1}`);
    await moDevtoolsGia(p, false);
    kiem(await choManDen(p, false, 120000), 'đóng -> gỡ màn đen');
    const t2 = await p.evaluate(() => window.__tg);
    await p.waitForFunction((t) => window.__tg > t, t2, { timeout: 120000 }).catch(() => null);
    kiem(await p.evaluate((t) => window.__tg > t, t2), 'trò chơi chạy lại');
    await p.context().close();
  },

  async studio() {
    console.log('STUDIO - BẢNG LỚP THEO TRANG');
    datMacDinh();
    const p = await moi('/quan-tri.html#bao-mat', { choGame: false, khung: { width: 1280, height: 900 }, tuyen: TUYEN_STUDIO });
    await p.waitForSelector('input[aria-label="Chuột phải - Trò chơi"]', { timeout: 120000 });
    kiem(await choBaoVe(p), 'studio gắn bảo vệ (mặc định: phím + in)');
    kiem(await biChan(p, 'h2', 'contextmenu') === false, 'studio mặc định KHÔNG chặn chuột phải');
    kiem(await biChan(p, 'body', 'keydown', { key: 'u', ctrlKey: true }) === true, 'studio chặn Ctrl+U');
    await p.uncheck('input[aria-label="Chuột phải - Trò chơi"]');
    await p.selectOption('select[aria-label="Công cụ nhà phát triển - Bản đồ nhúng"]', 'ghi');
    await p.locator('button:has-text("Lưu cấu hình")').last().click();
    await p.waitForSelector('text=Đã lưu', { timeout: 30000 });
    const bv = mc.cauHinh.baoVe;
    kiem(bv['tro-choi'].chuotPhai === false && bv.nhung.devtools === 'ghi' && bv['gioi-thieu'].chuotPhai === true && mc.cauHinh.thuyVan, 'Lưu -> baoVe đổi đúng, giữ thủy vân', JSON.stringify(bv['tro-choi']));
    if (ANH) await p.screenshot({ path: `${ANH}/dot-b2-studio.png`, fullPage: true }).catch(() => null);
    await p.context().close();
  },
});
