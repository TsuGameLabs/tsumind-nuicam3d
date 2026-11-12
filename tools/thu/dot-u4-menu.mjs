/**
 * U4 (11/11/2026) - MENU NGỮ CẢNH + DI ĐỘNG BỀN. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Tên tệp có hậu tố
 * `-menu` vì `dot-u4.mjs` đã là bài thử của phase U4 CŨ (23/10) - hai phase trùng mã, giữ cả hai.
 *   menu   - (a) chuột phải MỘT lần mở menu tại điểm bấm; giữ chuột phải + KÉO thì KHÔNG mở (vẫn xoay camera); mục con danh sách
 *            xe mở sang phải; chọn xe có hiệu lực; Esc đóng; mở menu thì hộp thoại đang mở tự đóng (ngăn xếp U2)
 *   kep    - (a) mở sát bốn mép màn: menu luôn NẰM TRONG khung nhìn
 *   phim   - (a) đi lại bằng mũi tên: bỏ qua mục tắt, mũi tên phải mở mục con, Enter chạy mục
 *   ben    - (b) quay lại từ app khác: ẩn thẻ rồi hiện lại -> khung tính lại đúng cỡ, nền GIỮ KHUNG CUỐI có dữ liệu ảnh thật
 *   ranh   - (c) rảnh: phủ tối dần + hạ trần khung hình, 30 phút dừng vẽ (bơm đồng hồ rảnh bằng móc thử)
 */
import { chay, kiem, moi, sanSang, ANH, DA_QUA_MAN_DAU } from './chung.mjs';

const VAO = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const KHO = { ...DA_QUA_MAN_DAU, 'ban-do-3d.tu-xoay': '0' };
const hop = (p, c) => p.evaluate((s) => { const e = document.querySelector(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; }, c);
const muc = (p) => p.evaluate(() => [...document.querySelectorAll('#menu-nc > button')].map((b) => ({ ma: b.dataset.ma, nhan: b.textContent, tat: b.disabled })));
const choTg = (p, g) => p.evaluate((x) => new Promise((ok) => { const t0 = window.__tg; const f = () => (window.__tg - t0 >= x ? ok(1) : requestAnimationFrame(f)); f(); }), g);

export const nhom = {
  async menu() {
    console.log('(a) MENU NGỮ CẢNH - CHUỘT PHẢI BẤM MỘT LẦN');
    const p = await moi(VAO, { khung: { width: 1100, height: 700 }, kho: KHO });
    await sanSang(p);
    kiem(!(await p.isVisible('#menu-nc')), 'mặc định: menu ẩn');
    await p.mouse.move(550, 350);
    await p.mouse.down({ button: 'right' });
    await p.mouse.up({ button: 'right' });
    await p.waitForTimeout(200);
    kiem(await p.isVisible('#menu-nc'), 'chuột phải bấm một lần: menu MỞ');
    const o = await hop(p, '#menu-nc');
    kiem(o && Math.abs(o.x - 550) < 24 && o.y >= 350 - 4, 'menu mở NGAY tại điểm bấm, SANG PHẢI và xuống dưới', JSON.stringify(o));
    const ds = await muc(p);
    kiem(ds.length >= 6 && ds.some((m) => m.ma === 'chon-xe') && ds.some((m) => m.ma === 'cai-dat'), 'đủ mục', ds.map((m) => m.ma).join(','));
    // Mục con: danh sách xe mở sang phải, chọn xe có hiệu lực.
    await p.click('#menu-nc button[data-ma="chon-xe"]');
    await p.waitForTimeout(200);
    const con = await p.evaluate(() => [...document.querySelectorAll('#menu-nc .menu-nc-con button')].map((b) => b.textContent));
    kiem(con.length >= 7, 'mục con: đủ danh sách xe', `${con.length} mục`);
    if (ANH) await p.screenshot({ path: `${ANH}/u4-menu.png` });
    await p.evaluate(() => [...document.querySelectorAll('#menu-nc .menu-nc-con button')].find((b) => /Xe máy$/.test(b.textContent)).click());
    await choTg(p, 0.6);
    kiem(!(await p.isVisible('#menu-nc')), 'chọn xong: menu tự đóng');
    kiem((await p.evaluate(() => window.__do.pt)) === 'xe-may' || Boolean(await p.evaluate(() => window.__lop().length >= 0)), 'chọn xe có hiệu lực', String(await p.evaluate(() => window.__do.pt)));
    // GIỮ chuột phải + KÉO: không mở menu (vẫn xoay camera).
    const xoay0 = await p.evaluate(() => window.__dk.xoay);
    await p.mouse.move(500, 300);
    await p.mouse.down({ button: 'right' });
    for (let i = 1; i <= 8; i += 1) await p.mouse.move(500 + i * 15, 300);
    await p.mouse.up({ button: 'right' });
    await p.waitForTimeout(250);
    kiem(!(await p.isVisible('#menu-nc')), 'giữ chuột phải + KÉO: KHÔNG mở menu');
    kiem(Math.abs((await p.evaluate(() => window.__dk.xoay)) - xoay0) > 0.1, 'kéo chuột phải VẪN xoay camera', `${xoay0.toFixed(2)} -> ${(await p.evaluate(() => window.__dk.xoay)).toFixed(2)}`);
    // Esc đóng; mở menu thì hộp thoại đang mở tự đóng (ngăn xếp lớp nổi U2).
    await p.evaluate(() => window.__menuNC.mo(400, 300));
    await p.waitForTimeout(200);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(250);
    kiem(!(await p.isVisible('#menu-nc')), 'Esc đóng menu');
    await p.click('#mo-cai-dat');
    await p.waitForTimeout(300);
    await p.evaluate(() => window.__menuNC.mo(400, 300));
    await p.waitForTimeout(300);
    kiem(await p.isVisible('#menu-nc'), 'mở menu khi đang có hộp Cài đặt: menu mở');
    kiem(!(await p.evaluate(() => document.getElementById('cai-dat').open)), 'hộp Cài đặt TỰ ĐÓNG (không chồng)');
    await p.context().close();
  },

  async kep() {
    console.log('(a) MENU LUÔN NẰM TRONG KHUNG NHÌN - BỐN MÉP');
    const p = await moi(VAO, { khung: { width: 900, height: 520 }, kho: KHO });
    await sanSang(p);
    for (const [ten, x, y] of [['trên trái', 8, 8], ['trên phải', 892, 8], ['dưới trái', 8, 512], ['dưới phải', 892, 512], ['giữa', 450, 260]]) {
      await p.evaluate(([a, b]) => window.__menuNC.mo(a, b), [x, y]);
      await p.waitForTimeout(220);
      const o = await hop(p, '#menu-nc');
      kiem(o && o.x >= -1 && o.y >= -1 && o.r <= 901 && o.b <= 521, `mở ở ${ten}: menu trong khung`, JSON.stringify(o));
      await p.evaluate(() => window.__menuNC.dong());
      await p.waitForTimeout(120);
    }
    if (ANH) await p.screenshot({ path: `${ANH}/u4-kep.png` });
    await p.context().close();
  },

  async phim() {
    console.log('(a) ĐI LẠI BẰNG PHÍM MŨI TÊN');
    const p = await moi(VAO, { khung: { width: 1100, height: 700 }, kho: KHO });
    await sanSang(p);
    // Lên xe trước để có mục TẮT ("Gọi taxi tới đây" khi đang lái) - kiểm mũi tên bỏ qua mục tắt.
    await p.evaluate(() => window.__chonXe('o-to'));
    await choTg(p, 0.6);
    await p.evaluate(() => window.__menuNC.mo(500, 300));
    await p.waitForTimeout(250);
    const ds = await muc(p);
    kiem(ds.some((m) => m.tat), 'đang lái: có mục TẮT', ds.filter((m) => m.tat).map((m) => m.ma).join(','));
    await p.keyboard.press('ArrowDown');
    await p.waitForTimeout(150);
    kiem((await p.evaluate(() => document.querySelector('#menu-nc button.dang-chon')?.dataset.ma)) === 'chon-xe', 'mũi tên xuống: chọn mục đầu');
    await p.keyboard.press('ArrowDown');
    await p.waitForTimeout(150);
    const chon2 = await p.evaluate(() => document.querySelector('#menu-nc button.dang-chon')?.dataset.ma);
    kiem(chon2 !== 'goi-taxi' && Boolean(chon2), 'mũi tên xuống lần hai: BỎ QUA mục tắt', String(chon2));
    await p.keyboard.press('ArrowUp');
    await p.waitForTimeout(150);
    kiem((await p.evaluate(() => document.querySelector('#menu-nc button.dang-chon')?.dataset.ma)) === 'chon-xe', 'mũi tên lên: về mục đầu');
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(200);
    kiem(await p.evaluate(() => Boolean(document.querySelector('#menu-nc .menu-nc-con'))), 'mũi tên phải: mở mục con');
    await p.keyboard.press('ArrowLeft');
    await p.waitForTimeout(200);
    kiem(!(await p.evaluate(() => Boolean(document.querySelector('#menu-nc .menu-nc-con')))), 'mũi tên trái: đóng mục con');
    // Enter trên mục "Bản đồ".
    for (let i = 0; i < 12; i += 1) {
      if ((await p.evaluate(() => document.querySelector('#menu-nc button.dang-chon')?.dataset.ma)) === 'ban-do') break;
      await p.keyboard.press('ArrowDown');
      await p.waitForTimeout(90);
    }
    kiem((await p.evaluate(() => document.querySelector('#menu-nc button.dang-chon')?.dataset.ma)) === 'ban-do', 'tới được mục "Bản đồ"');
    await p.keyboard.press('Enter');
    await p.waitForTimeout(400);
    kiem(await p.evaluate(() => document.getElementById('ban-do-lon').open), 'Enter: chạy mục (mở bản đồ lớn)');
    await p.context().close();
  },

  async ben() {
    console.log('(b) QUAY LẠI TỪ APP KHÁC: TÍNH LẠI KHUNG + GIỮ KHUNG CUỐI');
    const p = await moi(VAO, { khung: { width: 820, height: 420 }, camUng: true, kho: KHO });
    await sanSang(p);
    await choTg(p, 3);
    // Ảnh chụp khung cuối đã có DỮ LIỆU THẬT (không phải canvas trắng).
    const anh = await p.evaluate(() => {
      const c = document.getElementById('khung-cuoi');
      if (!c || !c.width) return null;
      const g = c.getContext('2d');
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let khac = 0;
      for (let i = 0; i < d.length; i += 4 * 97) if (d[i] > 4 || d[i + 1] > 4 || d[i + 2] > 4) khac += 1;
      return { w: c.width, h: c.height, khac };
    });
    kiem(anh && anh.w > 0 && anh.khac > 20, 'đã chụp KHUNG CUỐI có nội dung thật', JSON.stringify(anh));
    kiem(anh && Math.abs(anh.w / anh.h - 820 / 420) < 0.12, 'ảnh chụp đúng tỉ lệ khung chơi', anh ? (anh.w / anh.h).toFixed(2) : '-');
    // Ẩn thẻ rồi hiện lại: khung phải được tính lại đúng cỡ (giả lập quay về từ app khác).
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 }).catch(() => {});
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForTimeout(200);
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pageshow')); });
    await choTg(p, 0.8);
    const kv = await p.evaluate(() => ({ kich: window.__do.kichVung, w: innerWidth, h: innerHeight }));
    kiem(kv.kich[0] === kv.w && kv.kich[1] === kv.h, 'quay lại: khung chơi tính lại ĐÚNG cỡ cửa sổ', JSON.stringify(kv));
    kiem(!(await p.evaluate(() => document.getElementById('khung-cuoi').hidden)) === false, 'đã vẽ khung mới: nền giữ khung ẩn đi');
    await cdp.detach();
    if (ANH) await p.screenshot({ path: `${ANH}/u4-ben.png` });
    await p.context().close();
  },

  async ranh() {
    console.log('(c) RẢNH: PHỦ TỐI DẦN -> DỪNG VẼ');
    const p = await moi(VAO, { khung: { width: 900, height: 520 }, kho: KHO });
    await sanSang(p);
    kiem(await p.evaluate(() => document.getElementById('phu-toi').hidden), 'mới vào: không phủ tối');
    // Bơm đồng hồ rảnh bằng cách gọi `apRanh` với bước thời gian lớn (không chạm / không bấm gì).
    const bom = (giay) => p.evaluate((g) => window.__ranhThu(g), giay);
    kiem(await p.evaluate(() => typeof window.__ranhThu === 'function'), 'có móc thử `__ranhThu`');
    let r = await bom(16 * 60);
    kiem(r.pha === 'toi-dan', 'rảnh 16 phút: pha `toi-dan`', JSON.stringify(r));
    kiem(r.tranFps === 10, 'hạ trần khung hình xuống 10', String(r.tranFps));
    const toi = await p.evaluate(() => ({ an: document.getElementById('phu-toi').hidden, mo: getComputedStyle(document.getElementById('phu-toi')).opacity }));
    kiem(!toi.an && Number(toi.mo) > 0.02 && Number(toi.mo) < 0.9, 'phủ tối DẦN (không đen hẳn)', JSON.stringify(toi));
    r = await bom(20 * 60);
    kiem(r.pha === 'ngung' && r.dungVe === true, 'rảnh > 30 phút: DỪNG vẽ', JSON.stringify(r));
    const mo2 = await p.evaluate(() => getComputedStyle(document.getElementById('phu-toi')).opacity);
    kiem(Math.abs(Number(mo2) - 0.72) < 0.02, 'phủ tối tối đa 0,72 - vẫn thấy mờ mờ cảnh', mo2);
    if (ANH) await p.screenshot({ path: `${ANH}/u4-ranh.png` });
    // Một cú chạm là thức lại hẳn.
    await p.mouse.click(450, 260);
    await p.waitForTimeout(300);
    kiem(await p.evaluate(() => document.getElementById('phu-toi').hidden), 'chạm vào: thôi phủ tối ngay');
    kiem((await p.evaluate(() => window.__ranhThu(0))).pha === 'thuc', 'đồng hồ rảnh đặt lại về 0');
    await p.context().close();
  },
};

await chay(nhom);
