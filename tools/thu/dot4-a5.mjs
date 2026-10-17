/**
 * ĐỢT 4 - PHASE A5, phép thử trình duyệt + ảnh. Cách chạy: đầu tệp `chung.mjs`.
 *  - goiXe:   chọn Ô tô ở menu khi đi bộ: xe chạy tới từ phía sau, người đi tới cửa rồi lên; X bỏ qua hoạt cảnh.
 *  - den:     20 giờ, lái ô tô: L đổi tự động -> cos -> pha (tầm chiếu tăng), đèn chiếu có bóng ở mức Vừa; đồng hồ tốc độ hiện.
 *  - chan:    xe máy đứng yên: chân trái chạm đất; chạy: chân lên.
 *  - thuNhat: ảnh góc nhìn thứ nhất ô tô / xe máy (người dùng duyệt).
 */
import { chay, kiem, moi, doLai, cach, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' };
const DUONG = (gio = 10) => `/tham-quan.html?gio=${gio}&x=-1812&z=-679&dong=0`;
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 240000 }));
const chonMenu = async (p, nut, chu) => {
  await p.click(nut);
  await p.waitForTimeout(150);
  return p.evaluate(([n, c]) => { const b = [...document.querySelector(n).parentElement.querySelectorAll('[role="menuitemradio"]')].find((x) => x.textContent.trim() === c); b?.click(); return Boolean(b); }, [nut, chu]);
};
const giu = async (p, phim, giay) => { for (const k of phim) await p.keyboard.down(k); await choTg(p, giay); for (const k of phim) await p.keyboard.up(k); };

await chay({
  async goiXe() {
    console.log('GỌI XE: xe chạy tới, người đi lại lên xe');
    const p = await moi(DUONG(), { kho: { ...KHO, 'ban-do-3d.hoat-canh-xe': '1' } });
    const d0 = await doLai(p);
    kiem(await chonMenu(p, '#doi-xe', 'Ô tô 7 chỗ') || await chonMenu(p, '#doi-xe', 'Ô tô'), 'chọn ô tô ở menu');
    await p.waitForTimeout(100);
    const g0 = await p.evaluate(() => window.__denXe().goi);
    const d1 = await doLai(p);
    kiem(g0?.loai === 'o-to' && d1.phuongTien === 'di-bo', 'chưa lên xe ngay: xe đang được gọi tới', JSON.stringify(g0));
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a5-goi-xe-dang-toi.png` });
    await p.waitForFunction(() => window.__do?.phuongTien === 'o-to', null, { timeout: 240000 });
    const d2 = await doLai(p);
    kiem(d2.phuongTien === 'o-to' && !(await p.evaluate(() => window.__denXe().goi)), 'xe tới, người đi tới cửa và lên xe');
    kiem(cach(d2, d0) < 4, 'lên xe ngay cạnh chỗ đứng (xe đỗ bên phải)', `cách ${cach(d2, d0).toFixed(1)} m`);
    await p.keyboard.press('KeyE');
    await chonMenu(p, '#doi-xe', 'Xe máy');
    await p.keyboard.press('KeyX');
    await p.waitForTimeout(100);
    kiem((await doLai(p)).phuongTien === 'xe-may', 'đang gọi xe, bấm X: lên luôn (bỏ qua hoạt cảnh)');
    await p.context().close();
  },

  async den() {
    console.log('ĐÈN COS / PHA, ĐỒNG HỒ TỐC ĐỘ');
    const p = await moi(DUONG(20), { kho: { ...KHO, 'ban-do-3d.hoat-canh-xe': '0' } });
    await chonMenu(p, '#doi-xe', 'Ô tô 7 chỗ') || await chonMenu(p, '#doi-xe', 'Ô tô');
    await doLai(p);
    // Đợt 5 P3: không còn "tự động" - mặc định TẮT, L lần một = cos (có bóng ở mức Vừa), lần hai = pha.
    const a0 = await p.evaluate(() => window.__denXe());
    kiem(a0.che === 'tat', 'mặc định tắt đèn', JSON.stringify(a0));
    await p.keyboard.press('KeyL'); await doLai(p);
    const a = await p.evaluate(() => window.__denXe());
    kiem(a.che === 'cos' && a.cuongDo > 0 && a.bong, 'L: đèn cos bật, có đổ bóng (mức Vừa)', JSON.stringify(a));
    await p.keyboard.press('KeyL'); await doLai(p);
    const b = await p.evaluate(() => window.__denXe());
    kiem(b.che === 'pha' && b.tam > a.tam * 2, 'L hai lần: đèn PHA, chiếu xa hơn', `${a.tam} -> ${b.tam} m`);
    kiem(await p.evaluate(() => !document.querySelector('#dong-ho-toc').hidden && document.querySelector('#dong-ho-toc .dht-den').textContent === 'PHA'), 'đồng hồ tốc độ hiện, đèn báo PHA');
    await giu(p, ['KeyW'], 2.5);
    const kmh = Number(await p.textContent('#dong-ho-toc .dht-so'));
    kiem(kmh > 5, 'chạy: đồng hồ báo km/h', `${kmh} km/h`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a5-den-pha.png` });
    await p.context().close();
  },

  async chan() {
    console.log('CHÂN CHỐNG XE MÁY');
    const p = await moi(DUONG(), { kho: { ...KHO, 'ban-do-3d.hoat-canh-xe': '0' } });
    await chonMenu(p, '#doi-xe', 'Xe máy');
    await doLai(p); await doLai(p);
    const s = await p.evaluate(() => window.__thanBay());
    const dat = await p.evaluate(() => window.__do);
    kiem(s.chanT && s.chanP && s.chanT[1] < s.chanP[1] - 0.12, 'đứng yên: chân TRÁI hạ thấp hơn chân phải (chống đất)', `trái ${s.chanT?.[1].toFixed(2)}, phải ${s.chanP?.[1].toFixed(2)}`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a5-chan-chong.png` });
    await p.keyboard.down('KeyW'); await choTg(p, 2);
    const s2 = await p.evaluate(() => window.__thanBay());
    await p.keyboard.up('KeyW');
    kiem(Math.abs(s2.chanT[1] - s2.chanP[1]) < 0.12, 'đang chạy: hai chân gác (ngang nhau)', `${s2.chanT[1].toFixed(2)} / ${s2.chanP[1].toFixed(2)}`);
    void dat;
    await p.context().close();
  },

  async thuNhat() {
    console.log('GÓC NHÌN THỨ NHẤT khi lái (ảnh)');
    for (const xe of ['Ô tô 7 chỗ', 'Xe máy']) {
      const p = await moi(DUONG(), { kho: { ...KHO, 'ban-do-3d.hoat-canh-xe': '0' } });
      await chonMenu(p, '#doi-xe', xe);
      await chonMenu(p, '#doi-camera', 'Góc nhìn thứ nhất');
      await doLai(p); await doLai(p);
      if (ANH) await p.screenshot({ path: `${ANH}/dot4-a5-thu-nhat-${xe === 'Xe máy' ? 'xe-may' : 'o-to'}.png` });
      kiem(true, `${xe}: đã chụp`);
      await p.context().close();
    }
  },
});
