/**
 * KHỞI ĐỘNG AN TOÀN (20/10/2026, sau lỗi production "Maximum call stack size exceeded" - dải bồn hoa 520 m của studio). Cách chạy:
 * đầu tệp `chung.mjs` (cần `npm run dev`). Các tuyến `/api/*` lấy dữ liệu THẬT từ production (`NGUON_API`, mặc định
 * https://ban-do-3d.tsudev.com) để thử đúng gói thế giới người chơi nhận. Kiểm:
 *   that       gói thế giới production -> vào được trò chơi, không lớp studio nào hỏng
 *   an-toan    lỗi tràn ngăn xếp NGOÀI các lớp cô lập (giả lập ở `taoVatLy`) -> tự nạp lại `?an-toan=1` (bỏ gói) -> vào được + thông báo
 *   hong-han   lỗi cả ở chế độ an toàn -> hộp lỗi đúng loại (không đổ cho WebGL) + nút Thử lại / Thoát chế độ an toàn, chữ không ngắt giữa từ
 */
import { br, chay, kiem, DA_QUA_MAN_DAU, GOC } from './chung.mjs';

const NGUON_API = process.env.NGUON_API ?? 'https://ban-do-3d.tsudev.com';

const mo = async (giaLap) => {
  const ctx = await br.newContext({ viewport: { width: 1100, height: 700 } });
  await ctx.addInitScript((k) => { if (sessionStorage.getItem('_da-gieo')) return; sessionStorage.setItem('_da-gieo', '1'); for (const [a, b] of Object.entries(k)) localStorage.setItem(a, b); }, DA_QUA_MAN_DAU);
  const p = await ctx.newPage();
  await p.route('**/api/**', async (r) => {
    const u = new URL(r.request().url());
    try { const res = await fetch(NGUON_API + u.pathname + u.search); await r.fulfill({ status: res.status, headers: { 'content-type': res.headers.get('content-type') ?? 'application/json' }, body: Buffer.from(await res.arrayBuffer()) }); } catch { await r.fulfill({ status: 502, body: '{}' }); }
  });
  // Giả lập lỗi ngoài các lớp cô lập: bọc `taoVatLy` (máy dev phục vụ từng module riêng).
  if (giaLap) {
    await p.route(/\/src\/loi\/vat-ly\.ts(\?.*)?$/, async (r) => {
      if (r.request().url().includes('thuc=1')) return r.continue();
      await r.fulfill({ status: 200, contentType: 'text/javascript', body: `import * as T from '/src/loi/vat-ly.ts?thuc=1';
export * from '/src/loi/vat-ly.ts?thuc=1';
export const taoVatLy = async (...a) => { if (${giaLap === 'luon' ? 'true' : "!location.search.includes('an-toan=1')"}) throw new RangeError('Maximum call stack size exceeded'); return T.taoVatLy(...a); };` });
    });
  }
  const dieuHuong = [];
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) dieuHuong.push(new URL(f.url()).search); });
  await p.goto(`${GOC}/tham-quan.html`);
  // Chờ theo trạng thái trang (máy không card đồ họa rất chậm), không theo đồng hồ.
  await p.waitForFunction(() => window.__do || document.querySelectorAll('#tai .tai-nut button').length, null, { timeout: 400000 });
  const s = await p.evaluate(() => ({ chu: document.querySelector('#tai-chu')?.textContent ?? '', nut: [...document.querySelectorAll('#tai .tai-nut button')].map((b) => b.textContent), vao: Boolean(window.__do), kd: window.__khoiDong?.() }));
  return { p, ctx, s, dieuHuong };
};

await chay({
  async that() {
    console.log('GÓI THẾ GIỚI PRODUCTION');
    const { ctx, s } = await mo(null);
    kiem(s.vao && s.kd?.giaiDoan === 'chay', 'vào được trò chơi', JSON.stringify(s.kd));
    kiem(s.kd?.coGoiTheGioi && !s.kd?.anToan, 'dùng gói thế giới (không phải chế độ an toàn)');
    kiem(s.kd?.lopHong.length === 0, 'không lớp studio nào hỏng', JSON.stringify(s.kd?.lopHong));
    await ctx.close();
  },
  async 'an-toan'() {
    console.log('LỖI NGOÀI LỚP CÔ LẬP -> CHẾ ĐỘ AN TOÀN');
    const { p, ctx, s, dieuHuong } = await mo('trang');
    kiem(dieuHuong.includes('?an-toan=1'), 'tự nạp lại ?an-toan=1', JSON.stringify(dieuHuong));
    kiem(s.vao && s.kd?.anToan && !s.kd?.coGoiTheGioi, 'vào được thế giới gốc ở chế độ an toàn', JSON.stringify(s.kd));
    await p.waitForFunction(() => document.querySelector('#thong-bao')?.textContent?.includes('Chế độ an toàn'), null, { timeout: 120000 }).catch(() => null);
    kiem(await p.evaluate(() => Boolean(document.querySelector('#thong-bao')?.textContent?.includes('Chế độ an toàn'))), 'báo người chơi đang ở chế độ an toàn');
    await ctx.close();
  },
  async 'hong-han'() {
    console.log('LỖI CẢ Ở CHẾ ĐỘ AN TOÀN -> HỘP LỖI');
    const { p, ctx, s } = await mo('luon');
    kiem(!s.vao && /Dữ liệu bản đồ có lỗi/.test(s.chu) && !/WebGL/.test(s.chu), 'hộp lỗi đúng loại, không đổ cho WebGL', s.chu);
    kiem(s.nut.includes('Thử lại') && s.nut.includes('Thoát chế độ an toàn'), 'nút Thử lại + Thoát chế độ an toàn', JSON.stringify(s.nut));
    kiem(await p.evaluate(() => document.querySelectorAll('#tai-chu span').length === 0), 'câu lỗi là chữ thường (ngắt dòng ở dấu cách)');
    await ctx.close();
  },
});
