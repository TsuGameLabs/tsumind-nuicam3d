/**
 * ĐỢT 4 - PHASE E1: tài khoản khách = thiết bị. CHỈ chạy trên bản phát hành / xem trước (cần Worker + cookie HttpOnly):
 *   GOC=https://<id>.<du-an-game>.pages.dev node tools/thu/dot4-e1.mjs
 */
import { chay, kiem, moi, moThe, doLai } from './chung.mjs';

await chay({
  async 'thiet-bi'() {
    console.log('TÀI KHOẢN KHÁCH');
    const p = await moi('/tham-quan.html?gio=10', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' } });
    await p.waitForFunction(() => document.querySelector('#tk-ten-thiet-bi').value !== '', null, { timeout: 60000 });
    const ck = (await p.context().cookies()).find((c) => c.name === 'tb');
    kiem(ck && ck.httpOnly && ck.secure && ck.sameSite === 'Lax' && ck.path === '/api', 'lần đầu: máy chủ cấp cookie thiết bị HttpOnly / Secure / SameSite=Lax / Path=/api', JSON.stringify(ck && { httpOnly: ck.httpOnly, secure: ck.secure, sameSite: ck.sameSite, path: ck.path }));
    kiem(await p.evaluate(() => !document.cookie.includes('tb=')), 'JS của trang KHÔNG đọc được cookie phiên');
    await p.click('#mo-cai-dat');
    await moThe(p, 'tai-khoan');
    await p.fill('#tk-ten-thiet-bi', 'Máy thử nghiệm');
    await p.click('#tk-luu-thiet-bi');
    await p.waitForTimeout(800);
    await p.reload();
    await p.waitForFunction(() => document.querySelector('#tk-ten-thiet-bi').value !== '', null, { timeout: 60000 });
    kiem((await p.inputValue('#tk-ten-thiet-bi')) === 'Máy thử nghiệm', 'đổi tên thiết bị -> tải lại vẫn đúng (lưu ở máy chủ theo cookie)');
    const gg = await p.evaluate(() => ({ tat: document.querySelector('#tk-google').disabled, tt: document.querySelector('#tk-trang-thai').textContent }));
    kiem(gg.tat && /khách/.test(gg.tt), 'Google chưa cấu hình: nút đăng nhập bị tắt, trạng thái khách', JSON.stringify(gg));
    const toi = await p.evaluate(() => fetch('/api/toi').then((r) => r.json()));
    kiem(toi.data.thietBi?.ten === 'Máy thử nghiệm', '/api/toi nhận ra thiết bị', JSON.stringify(toi.data));
    await p.context().close();
  },
});
