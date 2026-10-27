/**
 * X1 (27/10/2026) - HỆ THIẾT KẾ + BỘ CON TRỎ. Cách chạy: đầu `chung.mjs` (cần dev server :3010). ANH= lưu ảnh.
 *   studio  - World Editor: lần đầu theo hệ điều hành (sáng / tối), nút #nut-chu-de đổi + nhớ qua tải lại; token đổi thật (nền trang);
 *             con trỏ: nút = chỉ, công cụ vẽ = chữ thập, Địa hình = cọ; ảnh sáng / tối.
 *   quan-tri - trang quản trị: sáng mặc định, nút đổi tối; ảnh.
 *   game    - trò chơi: chủ đề tối cố định; cảnh = tay nắm, góc nhìn thứ nhất = mũi tên + vòng (đi tới), kéo = nắm chặt trên #vung, thả = bỏ.
 *   gioi-thieu - trang giới thiệu: tối cố định, nút = chỉ.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const conTro = (p, sel) => p.evaluate((s) => getComputedStyle(document.querySelector(s)).cursor, sel);
const nen = (p) => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
const moStudio = async (trang, { toi = false } = {}) => {
  const p = await moi(trang, { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1440, height: 900 }, choGame: false });
  if (toi) await p.emulateMedia({ colorScheme: 'dark' });
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload();
  await p.waitForSelector('#nut-chu-de');
  return p;
};
const chonMenu = async (p, nut, ma) => {
  await p.click(nut);
  const id = await p.getAttribute(nut, 'aria-controls');
  await p.click(`${id ? `#${id} ` : ''}[role="menuitemradio"][data-ma="${ma}"]:visible`);
};

await chay({
  async studio() {
    console.log('X1 - STUDIO: CHỦ ĐỀ SÁNG / TỐI + CON TRỎ');
    const p = await moStudio('/studio.html');
    await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
    const sang = await nen(p);
    kiem(sang === 'rgb(244, 247, 248)', 'lần đầu (hệ điều hành sáng): nền sáng', sang);
    kiem((await p.textContent('#nut-chu-de')) === 'Tối', 'nút ghi "Tối"');
    if (ANH) await p.screenshot({ path: `${ANH}/x1-studio-sang.png` });
    await p.click('#nut-chu-de');
    const toi = await nen(p);
    kiem(toi === 'rgb(15, 23, 42)', 'bấm nút: nền tối', toi);
    kiem(await p.evaluate(() => localStorage.getItem('nc3d-chu-de')) === 'toi', 'nhớ trên máy (localStorage)');
    await p.reload();
    await p.waitForSelector('#nut-chu-de');
    kiem(await nen(p) === 'rgb(15, 23, 42)' && (await p.textContent('#nut-chu-de')) === 'Sáng', 'tải lại: giữ tối, nút ghi "Sáng"');
    await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
    if (ANH) await p.screenshot({ path: `${ANH}/x1-studio-toi.png` });
    const ctNut = await conTro(p, '#nut-xuat-ban');
    kiem(/con-tro\/chi[.-]/.test(ctNut) && /pointer$/.test(ctNut), 'nút: con trỏ chỉ (ảnh + dự phòng pointer)', ctNut);
    await p.evaluate(() => window.__studio.datCongCu('duong'));
    const ctVe = await conTro(p, '#khung canvas.ve');
    kiem(/con-tro\/ve[.-]/.test(ctVe), 'công cụ Đường: chữ thập', ctVe);
    await p.evaluate(() => window.__studio.datCongCu('dia-hinh'));
    const ctCo = await conTro(p, '#khung canvas.ve');
    kiem(/con-tro\/co[.-]/.test(ctCo), 'công cụ Địa hình: cọ', ctCo);
    await p.evaluate(() => window.__studio.datCongCu('chon'));
    const ctChon = await conTro(p, '#khung canvas.ve');
    kiem(/con-tro\/mac-dinh[.-]/.test(ctChon), 'công cụ Chọn: mũi tên mặc định', ctChon);
    await p.context().close();

    const q = await moStudio('/studio.html', { toi: true });
    kiem(await nen(q) === 'rgb(15, 23, 42)' && (await q.textContent('#nut-chu-de')) === 'Sáng', 'lần đầu (hệ điều hành TỐI): nền tối, nút "Sáng"');
    await q.click('#nut-chu-de');
    kiem(await nen(q) === 'rgb(244, 247, 248)', 'hệ điều hành tối, người dùng chọn Sáng: nền sáng');
    await q.context().close();
  },

  async 'quan-tri'() {
    console.log('X1 - TRANG QUẢN TRỊ');
    const p = await moStudio('/quan-tri.html');
    kiem(await nen(p) === 'rgb(244, 247, 248)', 'nền sáng mặc định');
    if (ANH) await p.screenshot({ path: `${ANH}/x1-quan-tri-sang.png` });
    await p.click('#nut-chu-de');
    kiem(await nen(p) === 'rgb(15, 23, 42)', 'bấm nút: tối');
    if (ANH) await p.screenshot({ path: `${ANH}/x1-quan-tri-toi.png` });
    const ct = await conTro(p, 'nav.hang a.nut');
    kiem(/con-tro\/chi[.-]/.test(ct), 'liên kết: con trỏ chỉ', ct);
    await p.context().close();
  },

  async game() {
    console.log('X1 - TRÒ CHƠI: CON TRỎ CẢNH');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { khung: { width: 1280, height: 720 } });
    kiem(await p.evaluate(() => document.documentElement.dataset.chuDe) === 'toi', 'chủ đề tối cố định');
    const ct0 = await conTro(p, '#canh');
    kiem(/con-tro\/nam[.-]/.test(ct0) && !/nam-chat/.test(ct0), 'ngôi thứ ba: cảnh = tay nắm (kéo xoay được)', ct0);
    await chonMenu(p, '#doi-camera', 'thu-nhat');
    const hop = await p.evaluate(() => { const r = document.querySelector('#canh').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.75 }; });
    await p.mouse.move(hop.x, hop.y);
    await p.mouse.move(hop.x + 2, hop.y + 1);
    const ct1 = await conTro(p, '#canh');
    kiem(/con-tro\/di-toi[.-]/.test(ct1), 'ngôi thứ nhất, rê trên cảnh: mũi tên + vòng (bấm để đi)', ct1);
    await p.mouse.down();
    await p.mouse.move(hop.x + 60, hop.y + 5, { steps: 4 });
    const keo = await p.evaluate(() => ({ vung: document.querySelector('#vung').classList.contains('ct-nam-chat'), cur: getComputedStyle(document.querySelector('#vung')).cursor }));
    kiem(keo.vung && /nam-chat/.test(keo.cur), 'đang kéo: nắm chặt trên #vung (pointer capture)', keo.cur);
    await p.mouse.up();
    const sau = await p.evaluate(() => document.querySelector('#vung').classList.contains('ct-nam-chat'));
    kiem(!sau, 'thả chuột: bỏ nắm chặt khỏi #vung');
    const ctNut = await conTro(p, '#doi-camera');
    kiem(/con-tro\/chi[.-]/.test(ctNut), 'nút HUD: con trỏ chỉ', ctNut);
    if (ANH) await p.screenshot({ path: `${ANH}/x1-game.png` });
    await p.context().close();
  },

  async 'gioi-thieu'() {
    console.log('X1 - TRANG GIỚI THIỆU');
    const p = await moi('/', { choGame: false });
    kiem(await p.evaluate(() => document.documentElement.dataset.chuDe) === 'toi', 'tối cố định');
    const ct = await conTro(p, 'a.nut');
    kiem(/con-tro\/chi[.-]/.test(ct), 'nút: con trỏ chỉ', ct);
    if (ANH) await p.screenshot({ path: `${ANH}/x1-gioi-thieu.png` });
    await p.context().close();
  },
});
