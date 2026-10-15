/**
 * PHÉP THỬ TRÌNH DUYỆT - Phase 7 đợt 13/10/2026: giao diện. Menu thả xuống bằng chuột và bàn phím, đồng bộ thời tiết giữa menu
 * nhanh và Cài đặt, bố cục điện thoại. Cách chạy: đầu `chung.mjs`.
 */
import { ANH, chay, doLai, kiem, moi, moThe } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const nhan = (p, id) => p.evaluate((i) => document.querySelector(`#${i}`).textContent, id);
const menuMo = (p, id) => p.evaluate((i) => { const n = document.querySelector(`#${i}`); const m = document.getElementById(n.getAttribute('aria-controls')); return { mo: !m.hidden, expanded: n.getAttribute('aria-expanded'), muc: [...m.querySelectorAll('[role=menuitemradio]')].map((b) => [b.textContent, b.getAttribute('aria-checked')]) }; }, id);

await chay({
  async menu() {
    console.log('MENU THẢ XUỐNG: phương tiện, góc nhìn, thời tiết');
    const p = await moi('/tham-quan.html?x=-1700&z=-960', { kho: KHO });
    await p.click('#doi-xe');
    let m = await menuMo(p, 'doi-xe');
    kiem(m.mo && m.expanded === 'true' && m.muc.length === 8 && m.muc[0][1] === 'true', 'bấm nút phương tiện: mở menu 8 mục, mục đang dùng được đánh dấu', m.muc.map((x) => x[0]).join(', '));
    if (ANH) await p.screenshot({ path: `${ANH}/phase-7-menu-xe.png` });
    const truoc = await doLai(p);
    // Mũi tên xuống hai lần + Enter = "Xe đạp điện"; mũi tên KHÔNG làm nhân vật đi.
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Enter');
    m = await menuMo(p, 'doi-xe');
    kiem(!m.mo && (await nhan(p, 'doi-xe')) === 'Xe đạp điện', 'bàn phím: mũi tên + Enter chọn mục, menu đóng', await nhan(p, 'doi-xe'));
    kiem(await p.evaluate(() => document.activeElement?.id === 'doi-xe'), 'tiêu điểm trở về nút');
    const sau = await doLai(p);
    kiem(sau.phuongTien === 'xe-dap-dien' && Math.hypot(sau.x - truoc.x, sau.z - truoc.z) < 0.5, 'phương tiện đổi thật; phím mũi tên trong menu không làm nhân vật đi', `${sau.phuongTien}, dịch ${Math.hypot(sau.x - truoc.x, sau.z - truoc.z).toFixed(2)} m`);
    // Esc đóng; bấm ra ngoài đóng; phím X vẫn đổi vòng và nhãn nút theo kịp.
    await p.click('#doi-camera');
    await p.keyboard.press('Escape');
    kiem(!(await menuMo(p, 'doi-camera')).mo && await p.evaluate(() => document.activeElement?.id === 'doi-camera'), 'Esc đóng menu, tiêu điểm về nút');
    await p.click('#doi-camera');
    await p.mouse.click(600, 300);
    kiem(!(await menuMo(p, 'doi-camera')).mo, 'bấm ra ngoài thì menu đóng');
    await p.evaluate(() => document.activeElement?.blur());
    await p.keyboard.press('KeyX');
    kiem((await nhan(p, 'doi-xe')) === 'Xe máy', 'phím X vẫn đổi vòng, nhãn nút theo kịp', await nhan(p, 'doi-xe'));
    await p.keyboard.press('KeyV');
    kiem((await nhan(p, 'doi-camera')) === 'Góc nhìn thứ nhất', 'phím V vẫn đổi góc nhìn');
    // Thời tiết: menu nhanh và ô chọn trong Cài đặt là một.
    await p.click('#doi-thoi-tiet');
    await p.locator('[role=menuitemradio]', { hasText: 'Mưa' }).click();
    const d = await doLai(p);
    kiem(d.thoiTiet === 'mua' && await p.evaluate(() => document.querySelector('#thoi-tiet').value === 'mua'), 'chọn Mưa ở menu nhanh: cảnh mưa, ô chọn trong Cài đặt theo kịp', d.thoiTiet);
    await p.click('#mo-cai-dat');
    await moThe(p, 'the-gioi');
    await p.selectOption('#thoi-tiet', 'quang');
    kiem((await nhan(p, 'doi-thoi-tiet')) === 'Trời quang', 'đổi ở Cài đặt: nhãn menu nhanh theo kịp');
    kiem(await p.evaluate(() => document.querySelectorAll('#cai-dat fieldset > legend').length === 9), 'Cài đặt chia 9 thẻ');
    if (ANH) await p.screenshot({ path: `${ANH}/phase-7-cai-dat.png` });
    await p.context().close();
  },

  async 'dien-thoai'() {
    console.log('BỐ CỤC ĐIỆN THOẠI (390 x 780, cảm ứng)');
    const p = await moi('/tham-quan.html?x=-1700&z=-960', { kho: KHO, khung: { width: 390, height: 780 }, camUng: true });
    const bc = await p.evaluate(() => {
      const hop = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
      const de = (a, b) => !(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t);
      // Nút đang ẩn (vd "Đi bộ" chỉ hiện khi đang lái - đợt 3) không bấm được nên không tính.
      const nut = [...document.querySelectorAll('#thanh-tren .nut, #thanh-duoi .nut')].filter((n) => !n.closest('[hidden]') && n.checkVisibility()).map((n) => n.getBoundingClientRect());
      return {
        tran: nut.every((r) => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight),
        nho: Math.min(...nut.map((r) => Math.min(r.width, r.height))),
        deCan: de(hop('#thanh-duoi'), hop('[data-can]')), deNhay: de(hop('#thanh-duoi'), hop('[data-nut="nhay"]')), deBanDo: de(hop('#thanh-tren'), hop('#ban-do')),
        nhanAn: getComputedStyle(document.querySelector('#mo-cai-dat .nhan')).position === 'absolute',
      };
    });
    kiem(bc.tran, 'mọi nút nằm trọn trong màn hình');
    kiem(bc.nho >= 38, 'vùng bấm của nút đủ lớn cho ngón tay', `nhỏ nhất ${Math.round(bc.nho)} px`);
    kiem(!bc.deCan && !bc.deNhay && !bc.deBanDo, 'thanh dưới không đè cần điều khiển / nút Nhảy; thanh trên không đè bản đồ nhỏ');
    kiem(bc.nhanAn && await p.evaluate(() => document.querySelector('#mo-cai-dat').textContent === 'Cài đặt'), 'thanh trên chỉ còn biểu tượng nhưng nhãn vẫn có cho trình đọc màn hình');
    await p.tap('#doi-xe');
    const m = await p.evaluate(() => { const r = document.querySelector('#thanh-duoi .menu:not([hidden])').getBoundingClientRect(); return { trong: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, rong: r.width }; });
    kiem(m.trong, 'menu phương tiện mở ra nằm trọn trong màn hình');
    if (ANH) await p.screenshot({ path: `${ANH}/phase-7-dien-thoai.png` });
    await p.context().close();
  },
});
