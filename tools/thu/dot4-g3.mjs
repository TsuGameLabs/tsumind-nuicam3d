/**
 * ĐỢT 4 - PHASE G3: vé phòng + tố cáo. CHỈ chạy trên bản phát hành / xem trước (Worker API + Worker phòng thật):
 *   GOC=https://<id>.<du-an-game>.pages.dev node tools/thu/dot4-g3.mjs
 */
import { PHONG_WSS } from '../../src/loi/ten-mien.ts';
import { chay, kiem, moi, moThe, doLai } from './chung.mjs';

const VAO = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0&nhieu=1';
const KHO = (ten) => ({ 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}', 'ban-do-3d.ten': ten });

await chay({
  async 'to-cao'() {
    console.log('VÉ PHÒNG + TỐ CÁO');
    const a = await moi(VAO, { kho: KHO('Người Thử A') });
    // Kết nối thô KHÔNG vé tới phòng chơi (chạy trong trang để Origin đúng): phải bị đóng 4003.
    const thuThieuVe = await a.evaluate(() => new Promise((xong) => {
      const ws = new WebSocket(`${PHONG_WSS}/phong/o-4_-2`);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'chao', ten: 'Khong ve', hinh: {} }));
      ws.onclose = (e) => xong(e.code);
      setTimeout(() => xong('het-gio'), 15000);
    }));
    kiem(thuThieuVe === 4003, 'phòng chơi đóng kết nối không có vé (4003)', String(thuThieuVe));
    const b = await moi(VAO, { kho: KHO('Người Thử B') });
    let thay = null;
    for (let i = 0; i < 25 && !thay; i += 1) { await doLai(a); await doLai(b); thay = await a.evaluate(() => (window.__do?.nhieuNguoi?.khac ?? 0) > 0 ? true : null); }
    kiem(Boolean(thay), 'hai người chơi (có vé) thấy nhau trong phòng');
    await a.click('#mo-cai-dat');
    await moThe(a, 'tai-khoan');
    await a.waitForFunction(() => document.querySelectorAll('#tk-nguoi-choi button').length > 0, null, { timeout: 30000 }).catch(() => null);
    const nut = await a.$$('#tk-nguoi-choi button');
    kiem(nut.length >= 1 && /Người Thử B/.test(await a.textContent('#tk-nguoi-choi')), 'thẻ Tài khoản liệt kê người cùng phòng kèm nút Tố cáo', await a.textContent('#tk-nguoi-choi'));
    if (nut[0]) {
      const [tl] = await Promise.all([a.waitForResponse((r) => r.url().endsWith('/api/to-cao')), nut[0].click()]);
      kiem(tl.status() === 200, 'gửi tố cáo bằng mã do phòng cấp: máy chủ nhận', String(tl.status()));
    }
    await a.context().close(); await b.context().close();
  },
});
