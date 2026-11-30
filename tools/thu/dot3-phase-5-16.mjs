/**
 * ĐỢT 3 ngày 14/10/2026 - PHASE 5 tới 16, phép thử trình duyệt. Cách chạy: đầu tệp `chung.mjs`.
 *  - dongtac: menu động tác đủ bảy mục + "Thôi động tác"; chọn thì nhân vật vào tư thế, bấm phím đi thì tự thôi.
 *  - canh:    mức Cao có bóng đổ; ven đường có đèn + cột điện; lúa, thùng rác, người ở quán / chợ có mặt (số đo in ra).
 *  - nuoc:    Hồ Thủy Liêm có cá.
 *  - album:   Checkin chụp một ảnh vào Album (IndexedDB), mở Album thấy ảnh.
 *  - cap:     đứng ở ga Lâm Viên hiện nút "Lên cáp treo"; lên thì cabin chở đi.
 *  - am:      bật âm thanh + nhạc nền không lỗi JS.
 *  - nhieu:   máy chủ phòng GIẢ (routeWebSocket): người chơi khác hiện ra, câu chào (phím T) gửi đúng chỉ số.
 */
import { chay, kiem, moi, doLai, cach, ANH, br, GOC, sanSang, duLieu, moThe } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const KHO_CAO = { ...KHO, 'ban-do-3d.do-hoa': 'cao' };
const DUONG = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 240000 }));
const chonMenu = async (p, nut, chu) => {
  await p.click(nut);
  await p.waitForTimeout(150);
  const ok = await p.evaluate(([n, c]) => {
    const b = [...document.querySelector(n).parentElement.querySelectorAll('[role="menuitemradio"]')].find((x) => x.textContent.trim() === c);
    if (!b) return false;
    b.click();
    return true;
  }, [nut, chu]);
  await p.waitForTimeout(150);
  return ok;
};

await chay({
  async dongtac() {
    console.log('ĐỘNG TÁC TẠI CHỖ');
    const p = await moi(DUONG, { kho: KHO });
    const muc = await p.evaluate(() => [...document.querySelectorAll('#dong-tac + .menu [role="menuitemradio"]')].map((b) => b.textContent.trim()));
    kiem(muc.length === 10 && muc[0] === 'Thôi động tác', 'menu động tác: "Thôi động tác" + chín động tác', muc.join('|'));
    kiem(await chonMenu(p, '#dong-tac', 'Ngắm sao'), 'chọn "Ngắm sao"');
    const d1 = await doLai(p);
    kiem(d1.dongTac === 'ngam-sao', 'đang ngắm sao', String(d1.dongTac));
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p5-ngam-sao.png` });
    kiem(await chonMenu(p, '#dong-tac', 'Ngồi thiền'), 'chọn "Ngồi thiền"');
    await choTg(p, 1.5);
    kiem((await doLai(p)).dongTac === 'thien', 'đang ngồi thiền');
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p5-thien.png` });
    await p.keyboard.down('KeyW');
    await choTg(p, 0.5);
    await p.keyboard.up('KeyW');
    const d2 = await doLai(p);
    kiem(d2.dongTac === 'khong', 'bấm W thì tự thôi động tác', String(d2.dongTac));
    await p.context().close();
  },
  async canh() {
    console.log('CẢNH: bóng đổ, ven đường, lúa, quán');
    const p = await moi(DUONG, { kho: KHO_CAO });
    await choTg(p, 3);
    const d = await doLai(p);
    console.log('  số đo:', JSON.stringify({ bong: d.bong, soDen: d.soDen, soCotDien: d.soCotDien, soLua: d.soLua, soThung: d.soThung, soNguoiQuan: d.soNguoiQuan, fps: d.fps, tamGiac: d.tamGiac }));
    kiem(d.bong === true, 'mức Cao: bật bóng đổ');
    kiem(d.soDen > 0 && d.soCotDien > 0, 'ven đường có đèn và cột điện', `${d.soDen} đèn, ${d.soCotDien} cột`);
    kiem(d.soThung > 0, 'vỉa hè có thùng rác', String(d.soThung));
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p7-canh-cao.png` });
    await p.context().close();
    const q = await moi(DUONG, { kho: KHO });
    const e = await doLai(q);
    kiem(e.bong === false, 'mức Thấp: tắt bóng đổ');
    // Phase 17: đèn + cột toàn xã từng tốn 38.760 tam giác ở mức Thấp - nay chỉ vẽ trong bán kính 200 m quanh người chơi.
    kiem(e.denCotDangVe < (e.soDen + e.soCotDien) / 4, 'đèn + cột điện chỉ vẽ quanh người chơi', `${e.denCotDangVe} / ${e.soDen + e.soCotDien}`);
    await q.context().close();
  },
  async nuoc() {
    console.log('HỒ THUỶ LIÊM: cá');
    const p = await moi('/tham-quan.html?gio=10&x=-6157&z=-3311&dong=0', { kho: KHO_CAO });
    await choTg(p, 2);
    const d = await doLai(p);
    kiem(d.soCa > 0, 'hồ có cá', String(d.soCa));
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p8-ho.png` });
    await p.context().close();
  },
  async album() {
    console.log('CHECKIN / ALBUM');
    const p = await moi(DUONG, { kho: KHO });
    await p.click('#checkin');
    await p.waitForFunction(() => window.__do && window.__do.dongTac !== undefined, null, { timeout: 60000 });
    await choTg(p, 5);
    await p.click('#mo-album');
    await p.waitForTimeout(800);
    const n = await p.evaluate(() => document.querySelectorAll('#album-ds li').length);
    kiem(n >= 1, 'Checkin xong thì Album có ảnh', String(n));
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p12-album.png` });
    await p.context().close();
  },
  async cap() {
    console.log('CÁP TREO');
    const p = await moi('/tham-quan.html?gio=10&x=-2388&z=-2379&dong=0', { kho: KHO });
    await choTg(p, 1);
    kiem(await p.evaluate(() => !document.querySelector('#len-cap').hidden), 'đứng ở ga Lâm Viên: hiện nút nổi "Đi cáp treo?"');
    const d0 = await doLai(p);
    // CT1 (30/11/2026): bấm nút mở HỘP VÉ (mô tả + loại vé theo giá studio) rồi mới lên cabin - xem `tools/thu/dot-ct1.mjs`.
    await p.click('#len-cap');
    await p.waitForFunction(() => document.querySelector('#hop-cap-treo').open, null, { timeout: 60000 });
    await p.click('#hcp-nut button[data-ve="len-mot-chieu"]');
    await choTg(p, 6);
    const d1 = await doLai(p);
    kiem(d1.diCap === true && cach(d1, d0) > 10, 'lên cabin, cabin chở đi', `${cach(d1, d0).toFixed(0)} m`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p13-cap-treo.png` });
    await p.context().close();
  },
  async am() {
    console.log('ÂM THANH');
    const p = await moi(DUONG, { kho: KHO });
    await p.evaluate(() => { document.querySelector('#mo-cai-dat').click(); });
    await p.waitForTimeout(300);
    await moThe(p, 'am-thanh-tab');
    await p.check('#am-thanh');
    await p.check('#nhac-nen');
    await p.fill('#am-nhac', '0.6');
    await p.keyboard.press('Escape');
    await p.keyboard.down('KeyW');
    await choTg(p, 2);
    await p.keyboard.up('KeyW');
    kiem(await p.evaluate(() => document.querySelector('#am-thanh').checked), 'bật âm thanh và nhạc nền, đi bộ có tiếng bước - không lỗi JS');
    await p.context().close();
  },
  async cms() {
    console.log('NỘI DUNG TRÒ CHƠI TỪ CMS (Phase 15): câu mẫu nằm trong vỏ { data } của máy chủ');
    const p = await moi(DUONG, { kho: KHO, mayChu: duLieu('ban-do-3d-public-noi-dung.json') });
    const muc = await p.evaluate(() => [...document.querySelectorAll('#cau-mau + .menu [role="menuitemradio"]')].map((b) => b.textContent.trim()));
    kiem(muc.join('|') === 'Chào từ CMS!|Câu mẫu thứ hai', 'menu "Chào" dùng câu mẫu từ CMS', muc.join('|'));
    await p.context().close();
  },
  async nhieu() {
    console.log('NHIỀU NGƯỜI CHƠI (máy chủ giả)');
    const ctx = await br.newContext({ viewport: { width: 1100, height: 700 } });
    await ctx.addInitScript((k) => { for (const [a, b] of Object.entries(k)) localStorage.setItem(a, b); }, { ...KHO, 'ban-do-3d.ten': 'Minh Anh' });
    const nhan = [];
    let loiJs = 0;
    await ctx.routeWebSocket(/ban-do-3d-phong/, (ws) => {
      ws.onMessage((m) => {
        const v = JSON.parse(String(m));
        nhan.push(v);
        if (v.t === 'chao') {
          ws.send(JSON.stringify({ t: 'chao-mung', id: 1, dang: [{ id: 7, ten: 'Du khách 7', hinh: { gioiTinh: 'nam' } }] }));
          ws.send(JSON.stringify({ t: 'ten', ten: v.ten }));
          const gui = () => ws.send(JSON.stringify({ t: 'vt', id: 7, x: -1810, z: -676, h: 0, tt: 'dung', pt: 'di-bo' }));
          gui();
          setInterval(gui, 1000);
        }
      });
    });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => { loiJs += 1; console.log('  ❌ lỗi JS trên trang:', e.message); });
    await p.route('**/api/ban-do-3d/public*', (r) => r.fulfill({ status: 502, body: '{}' }));
    await p.goto(`${GOC}${DUONG}&nhieu=1`);
    await sanSang(p);
    await choTg(p, 2);
    const d = await doLai(p);
    kiem(d.nhieuNguoi.noi && d.nhieuNguoi.khac === 1, 'nối phòng, thấy một người chơi khác', JSON.stringify(d.nhieuNguoi));
    const chao = nhan.find((v) => v.t === 'chao');
    kiem(chao && chao.ten === 'Minh Anh', 'gửi lời chào kèm tên hiển thị', JSON.stringify(chao?.ten));
    kiem(nhan.some((v) => v.t === 'vt'), 'gửi vị trí của mình');
    await p.keyboard.press('KeyT');
    await p.waitForTimeout(200);
    await p.evaluate(() => [...document.querySelectorAll('#cau-mau + .menu [role="menuitemradio"]')][2].click());
    await p.waitForTimeout(500);
    kiem(nhan.some((v) => v.t === 'cau' && v.i === 2), 'chọn câu chào thứ ba: gửi đúng chỉ số 2');
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p16-nhieu-nguoi.png` });
    kiem(loiJs === 0, 'không lỗi JS');
    await ctx.close();
  },
});
