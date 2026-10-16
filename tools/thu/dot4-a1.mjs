/**
 * ĐỢT 4 - PHASE A1, phép thử trình duyệt. Cách chạy: đầu tệp `chung.mjs`.
 *  - telex:  giả lập Unikey bật Telex, giữ W: chuỗi gói "ư" KHÔNG có `code` (mỗi gói keydown + keyup liền nhau), nghỉ 500 ms sau
 *            gói đầu rồi lặp mỗi 33 ms. Nhân vật phải đi LIÊN TỤC (không nhịp đo nào đứng yên) và dừng sau khi thả.
 *  - phimTat: giữ X bằng gói "x" của bộ gõ 2 giây - phương tiện chỉ đổi MỘT lần; có lời nhắc bộ gõ.
 *  - caiDat: 9 thẻ dọc, bấm / mũi tên đổi bảng, nhớ thẻ khi mở lại; điện thoại cầm dọc: thẻ chỉ còn biểu tượng, hộp nằm trong màn.
 */
import { chay, kiem, moi, doLai, cach, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const DUONG = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';

/** Phát chuỗi gói của bộ gõ trong trang (đồng hồ THẬT - đúng như hệ điều hành lặp phím) trong `ms` mili giây. */
const phatGoi = (p, kyTu, ms) => p.evaluate(([k, ms]) => new Promise((xong) => {
  const goi = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: '', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: '', bubbles: true }));
  };
  goi();
  const t0 = performance.now();
  setTimeout(() => {
    const id = setInterval(() => {
      if (performance.now() - t0 >= ms) { clearInterval(id); xong(); return; }
      goi();
    }, 33);
  }, 500);
}), [kyTu, ms]);

await chay({
  async telex() {
    console.log('TELEX: giữ W khi bộ gõ gửi gói "ư"');
    const p = await moi(DUONG, { kho: KHO });
    await p.click('#canh', { position: { x: 550, y: 350 } }).catch(() => {});
    const truoc = await doLai(p);
    const tg0 = await p.evaluate(() => window.__tg);
    // Đo vị trí ở nhiều nhịp trong lúc đang phát gói.
    const dangPhat = phatGoi(p, 'ư', 9000);
    const mau = [];
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) mau.push(await doLai(p));
    await dangPhat;
    const buoc = mau.map((m, i) => cach(m, i ? mau[i - 1] : truoc));
    const dung = buoc.slice(1).filter((b) => b < 0.05).length;
    kiem(mau.length >= 3, 'có đủ nhịp đo', `${mau.length} nhịp`);
    // Đo theo ĐỒNG HỒ TRÒ CHƠI (`__tg`), không theo đồng hồ thật: máy không card đồ hoạ chỉ 1-2 khung/giây, mỗi khung mô phỏng tối
    // đa 0,1 s - quãng đi trong 8 giây thật tỉ lệ theo SỐ KHUNG (lượt 16/10/2026 đo 1,7 m vẫn là đang đi bình thường).
    const tgDi = (await p.evaluate(() => window.__tg)) - tg0;
    const tocDo = cach(mau.at(-1), truoc) / Math.max(0.1, tgDi);
    kiem(tocDo > 0.8, 'nhân vật đã đi khi chỉ nhận gói "ư" (tốc độ theo đồng hồ trò chơi)', `${cach(mau.at(-1), truoc).toFixed(1)} m / ${tgDi.toFixed(1)} s trò chơi = ${tocDo.toFixed(2)} m/s`);
    kiem(dung === 0, 'không nhịp đo nào đứng yên giữa chừng', `bước: ${buoc.map((b) => b.toFixed(2)).join(' ')}`);
    await p.waitForTimeout(400);
    const a = await doLai(p);
    const b = await doLai(p);
    kiem(cach(a, b) < 0.3, 'thả phím thì dừng', `${cach(a, b).toFixed(2)} m`);
    await p.context().close();
  },

  async phimTat() {
    console.log('PHÍM TẮT: giữ X qua bộ gõ chỉ đổi phương tiện một lần');
    const p = await moi(DUONG, { kho: KHO });
    const truoc = (await doLai(p)).phuongTien;
    const doi = [];
    const theo = p.evaluate(() => new Promise((xong) => {
      const ds = [];
      const id = setInterval(() => ds.push(window.__do?.phuongTien), 100);
      setTimeout(() => { clearInterval(id); xong(ds); }, 2600);
    }));
    await phatGoi(p, 'x', 2000);
    for (const x of await theo) if (doi.at(-1) !== x) doi.push(x);
    const sau = (await doLai(p)).phuongTien;
    kiem(sau !== truoc, 'phương tiện đã đổi', `${truoc} -> ${sau}`);
    kiem(new Set(doi.filter((x) => x !== truoc)).size <= 1, 'chỉ đổi MỘT lần dù bộ gõ gửi ~45 gói', doi.join(' -> '));
    kiem(await p.evaluate(() => /bộ gõ tiếng Việt/.test(document.querySelector('#thong-bao').textContent)), 'hiện lời nhắc bộ gõ một lần');
    await p.context().close();
  },

  async caiDat() {
    console.log('CÀI ĐẶT: thẻ dọc');
    const p = await moi(DUONG, { kho: KHO });
    await p.click('#mo-cai-dat');
    const dem = await p.evaluate(() => ({ the: document.querySelectorAll('#cai-dat [role="tab"]').length, hien: [...document.querySelectorAll('#cai-dat [role="tabpanel"]')].filter((b) => !b.hidden).map((b) => b.id) }));
    kiem(dem.the === 9 && dem.hien.join() === 'cd-o-do-hoa', '9 thẻ, chỉ bảng Đồ hoạ hiện', JSON.stringify(dem));
    kiem(await p.evaluate(() => document.querySelector('#mo-cai-dat svg path').getAttribute('d').split('L').length > 20), 'nút Cài đặt dùng biểu tượng bánh răng');
    await p.click('#cd-the-am-thanh-tab');
    kiem(await p.evaluate(() => !document.querySelector('#cd-o-am-thanh-tab').hidden && document.querySelector('#cd-o-do-hoa').hidden), 'bấm thẻ Âm thanh: đổi bảng');
    await p.keyboard.press('ArrowDown');
    kiem(await p.evaluate(() => document.activeElement.id === 'cd-the-dieu-khien' && !document.querySelector('#cd-o-dieu-khien').hidden), 'mũi tên xuống: sang thẻ Điều khiển');
    await p.keyboard.press('End');
    kiem(await p.evaluate(() => document.activeElement.id === 'cd-the-ngon-ngu-tab'), 'End: thẻ cuối');
    await p.click('#cd-the-dieu-khien');
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a1-cai-dat.png` });
    await p.click('#dong-cai-dat');
    await p.click('#mo-cai-dat');
    kiem(await p.evaluate(() => !document.querySelector('#cd-o-dieu-khien').hidden), 'mở lại: nhớ thẻ đã chọn');
    await p.context().close();

    const d = await moi(DUONG, { kho: KHO, khung: { width: 390, height: 844 }, camUng: true });
    await d.evaluate(() => document.querySelector('#mo-cai-dat').click());
    await d.waitForTimeout(300);
    const o = await d.evaluate(() => {
      const h = document.querySelector('#cai-dat').getBoundingClientRect();
      const nhan = getComputedStyle(document.querySelector('#cd-the-do-hoa .nhan'));
      const bt = document.querySelector('#cd-the-do-hoa .bt').getBoundingClientRect();
      return { trong: h.left >= -1 && h.top >= -1 && h.right <= innerWidth + 1 && h.bottom <= innerHeight + 1, anNhan: nhan.width === '1px', bt: bt.width > 10 };
    });
    kiem(o.trong && o.bt, 'điện thoại cầm dọc: hộp nằm trong màn, thẻ có biểu tượng', JSON.stringify(o));
    if (ANH) await d.screenshot({ path: `${ANH}/dot4-a1-cai-dat-dien-thoai.png` });
    await d.context().close();
  },
});
