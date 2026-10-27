/**
 * X2 (27/10/2026) - TRANG QUẢN TRỊ STUDIO: history routing + bố cục mới. Cách chạy: đầu `chung.mjs` (cần dev server :3010). ANH= lưu ảnh.
 *   duong   - mọi đường dẫn thẻ mở đúng thẻ + tiêu đề; `/#the-gioi` cũ -> `/the-gioi`; bấm thanh bên = pushState (không nạp lại);
 *             Back / Forward; thẻ con /an-ninh/chan-ip; đường lạ -> báo 404; ô tìm (không dấu) + phím "/".
 *   bang    - bảng chuẩn: 30 địa danh -> 2 trang, sắp xếp theo cột (aria-sort), lọc không dấu; toast sau khi lưu.
 *   bo-cuc  - 3 mốc 1440 / 1024 / 390: thanh bên hiện / hẹp / ngăn kéo; nút >= 44 px ở điện thoại; thu gọn nhớ qua tải lại.
 * API studio giả lập (quyền Quản trị). Đường lạ trên Pages là 404 THẬT (404.html) - đo ở bản xem trước, không ở đây.
 */
import { ANH, chay, GOC, kiem, moi } from './chung.mjs';

const DIA_DANH = Array.from({ length: 30 }, (_, i) => ({ ma: `dd-${i}`, ten: i === 7 ? 'Chùa Bà Đội' : `Địa danh ${String(i + 1).padStart(2, '0')}`, loai: 'tham-quan', viDo: 10.5 + i / 1000, kinhDo: 105 + i / 1000, hienThi: i % 3 ? 1 : 0 }));
const DU_LIEU = {
  toi: { email: 'chu@xa.vn', vaiTro: ['quan-tri'], chuSoHuu: true },
  'dia-danh': DIA_DANH,
  'don-vi': [],
  'an-ninh/thong-ke': { cot: [], dem60: { chan: 2 }, nguong: { chan: 10, 'khach-la': 10, nghi: 10 }, canhBao: [] },
  'chan-ip': [],
  'an-ninh/dong': { ds: [], tiep: null },
  'nguoi-dung': { chuSoHuu: ['chu@xa.vn'], nguoiDung: [] },
};
const moQt = async (duong, khung = { width: 1440, height: 900 }) => {
  const p = await moi(duong, {
    choGame: false, khung, kho: {},
    tuyen: [['**/api/studio/**', (r) => {
      const u = new URL(r.request().url());
      const k = u.pathname.replace('/api/studio/', '');
      if (r.request().method() !== 'GET') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 'success', data: {} }) });
      const d = DU_LIEU[k];
      return r.fulfill({ status: d ? 200 : 404, contentType: 'application/json', body: JSON.stringify(d ? { status: 'success', data: d } : { status: 'error', message: 'giả lập' }) });
    }]],
  });
  await p.waitForSelector('#the a[data-ma]', { state: 'attached' });
  await p.waitForFunction(() => document.querySelector('#noi-dung')?.childElementCount > 0);
  return p;
};
const dangMo = (p) => p.evaluate(() => ({ duong: location.pathname, ma: document.querySelector('#the a[aria-current="page"]')?.dataset.ma ?? '', tieuDe: document.title }));

await chay({
  async duong() {
    console.log('X2 - ĐƯỜNG DẪN');
    const p = await moQt('/an-ninh');
    let d = await dangMo(p);
    kiem(d.ma === 'an-ninh' && d.tieuDe === 'An ninh - Studio Núi Cấm 3D', '/an-ninh mở thẻ An ninh + tiêu đề', JSON.stringify(d));
    await p.evaluate(() => { window.__khongNapLai = 1; });
    await p.click('#the a[data-ma="nguoi-dung"]');
    await p.waitForFunction(() => document.title.startsWith('Người dùng'));
    d = await dangMo(p);
    kiem(d.duong === '/nguoi-dung' && d.ma === 'nguoi-dung', 'bấm thanh bên: /nguoi-dung', JSON.stringify(d));
    kiem(await p.evaluate(() => window.__khongNapLai === 1), 'không nạp lại trang (pushState)');
    await p.goBack();
    await p.waitForFunction(() => document.title.startsWith('An ninh'));
    kiem((await dangMo(p)).duong === '/an-ninh', 'Back: về /an-ninh');
    await p.goForward();
    await p.waitForFunction(() => document.title.startsWith('Người dùng'));
    kiem((await dangMo(p)).duong === '/nguoi-dung', 'Forward: tới /nguoi-dung');
    await p.goto(`${GOC}/an-ninh/chan-ip`);
    await p.waitForFunction(() => document.title.startsWith('Chặn IP'));
    d = await dangMo(p);
    kiem(d.tieuDe === 'Chặn IP - An ninh - Studio Núi Cấm 3D' && d.ma === 'an-ninh', 'thẻ con /an-ninh/chan-ip: tiêu đề 3 bậc', d.tieuDe);
    kiem(await p.evaluate(() => document.querySelector('.the-con a[aria-current="page"]')?.getAttribute('href') === '/an-ninh/chan-ip'), 'thẻ con được đánh dấu');
    if (ANH) await p.screenshot({ path: `${ANH}/x2-an-ninh.png` });
    // Máy dev: `/` là trang giới thiệu trò chơi -> mở quan-tri.html (Pages: `/` CHÍNH là quan-tri).
    await p.goto(`${GOC}/quan-tri.html#the-gioi`);
    await p.waitForFunction(() => location.pathname === '/the-gioi' || document.title.startsWith('Thế giới'));
    kiem(await p.evaluate(() => location.pathname === '/the-gioi' && !location.hash), '/#the-gioi cũ -> /the-gioi');
    await p.goto(`${GOC}/quan-tri.html`);
    await p.evaluate(() => { history.pushState(null, '', '/khong-co-trang'); dispatchEvent(new PopStateEvent('popstate')); });
    await p.waitForFunction(() => document.title.startsWith('Không tìm thấy'));
    kiem(true, 'đường lạ trong trang: báo 404 (Pages trả 404 thật trước đó)');
    await p.goto(`${GOC}/dia-danh`);
    await p.waitForSelector('#the a[aria-current="page"]');
    await p.keyboard.press('/');
    kiem(await p.evaluate(() => document.activeElement?.id === 'tim-muc'), 'phím "/" -> ô tìm');
    await p.keyboard.type('nhat ky');
    await p.keyboard.press('Enter');
    await p.waitForFunction(() => location.pathname === '/nhat-ky');
    kiem(true, 'tìm "nhat ky" (không dấu) -> /nhat-ky');
    await p.context().close();
  },

  async bang() {
    console.log('X2 - BẢNG CHUẨN');
    const p = await moQt('/dia-danh');
    const so = () => p.$$eval('#noi-dung tbody tr', (t) => t.length);
    kiem(await so() === 25, '30 hàng -> trang 1 có 25', String(await so()));
    kiem(await p.textContent('.bang-trang .tam') === 'Trang 1 / 2', 'phân trang 2 trang');
    await p.click('.bang-trang button[aria-label="Trang sau"]');
    kiem(await so() === 5, 'trang 2 có 5 hàng');
    await p.click('th button.sap >> text=Tên');
    await p.click('th button.sap >> text=Tên');
    kiem(await p.getAttribute('th:has(button.sap:text("Tên"))', 'aria-sort') === 'descending', 'bấm 2 lần: giảm dần (aria-sort)');
    kiem((await p.textContent('#noi-dung tbody tr td')) === 'Địa danh 30', 'hàng đầu = "Địa danh 30"', await p.textContent('#noi-dung tbody tr td'));
    await p.fill('.bang-tim', 'ba doi');
    kiem(await so() === 1 && (await p.textContent('#noi-dung tbody tr td')) === 'Chùa Bà Đội', 'lọc "ba doi" (không dấu) -> 1 hàng');
    kiem((await p.textContent('.bang-dem')) === '1 / 30 hàng', 'đếm hàng khớp');
    kiem(await p.evaluate(() => document.querySelectorAll('.kpi .the-kpi').length === 3), 'hàng KPI 3 thẻ');
    await p.fill('.bang-tim', '');
    await p.click('#noi-dung tbody tr button:text("Sửa")');
    await p.click('#hop-luu');
    await p.waitForSelector('.vung-toast .toast');
    kiem((await p.textContent('.vung-toast .toast')) === 'Đã lưu.', 'lưu xong: toast "Đã lưu."');
    if (ANH) await p.screenshot({ path: `${ANH}/x2-dia-danh-sang.png` });
    await p.click('#nut-chu-de');
    if (ANH) await p.screenshot({ path: `${ANH}/x2-dia-danh-toi.png` });
    await p.context().close();
  },

  async 'bo-cuc'() {
    console.log('X2 - BỐ CỤC 3 MỐC');
    const rong = (p, s) => p.evaluate((x) => { const e = document.querySelector(x); return e && getComputedStyle(e).display !== 'none' ? e.getBoundingClientRect().width : 0; }, s);
    const a = await moQt('/dia-danh', { width: 1440, height: 900 });
    kiem(await rong(a, '#thanh-ben') >= 230, '1440: thanh bên rộng', String(await rong(a, '#thanh-ben')));
    kiem(await a.$$eval('#the .nhom summary', (s) => s.map((x) => x.textContent).join('|')) === 'Nội dung|Người chơi|An ninh|Hệ thống', '4 nhóm thẻ');
    await a.click('#nut-menu');
    kiem(await rong(a, '#thanh-ben') === 0, 'bấm nút menu: thu gọn');
    await a.reload();
    await a.waitForSelector('#the a[data-ma]', { state: 'attached' });
    kiem(await rong(a, '#thanh-ben') === 0, 'tải lại: vẫn thu gọn (nhớ trên máy)');
    await a.click('#nut-menu');
    await a.context().close();
    const b = await moQt('/dia-danh', { width: 1024, height: 768 });
    const rb = await rong(b, '#thanh-ben');
    kiem(rb > 150 && rb < 230, '1024: thanh bên hẹp', String(rb));
    kiem(await b.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '1024: không cuộn ngang');
    if (ANH) await b.screenshot({ path: `${ANH}/x2-1024.png` });
    await b.context().close();
    const c = await moQt('/dia-danh', { width: 390, height: 844 });
    kiem(await rong(c, '#thanh-ben') === 0, '390: thanh bên ẩn (ngăn kéo)');
    kiem(await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '390: không cuộn ngang');
    const nho = await c.$$eval('.dau button, .dau summary .chu-cai, #noi-dung button', (ds) => ds.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).length);
    kiem(nho === 0, '390: nút >= 44 px', String(nho));
    await c.click('#nut-menu');
    kiem(await rong(c, '#thanh-ben') > 250, 'bấm menu: ngăn kéo mở');
    if (ANH) await c.screenshot({ path: `${ANH}/x2-390-ngan-keo.png` });
    await c.click('#the a[data-ma="don-vi"]');
    await c.waitForFunction(() => location.pathname === '/don-vi');
    kiem(await rong(c, '#thanh-ben') === 0, 'chọn mục: ngăn kéo tự đóng');
    await c.context().close();
  },
});
