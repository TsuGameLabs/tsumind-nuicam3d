/**
 * ĐỢT 8 P4 - phép thử trình duyệt (xe + động tác + dù). Cách chạy: đầu tệp `chung.mjs` (dev server :3010). Tham số = tên nhóm.
 *  - tangToc: điện thoại lái xe -> nút dưới là "Tăng tốc"; bàn lái nút có nút Tăng tốc.
 *  - bo:      phím Z -> bò (tư thế thấp, đi chậm hơn đi bộ); ảnh chụp.
 *  - du:      modal Nhân vật, chạm "Loại dù" -> nhân vật lơ lửng ~1 m; ảnh chụp.
 *  - dapDat:  bay tự do lên cao -> vòng điểm đáp hiện; quay camera nhìn trời -> mũi tên rìa màn hình hiện.
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}', 'ban-do-3d.hoat-canh-xe': '0' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const chup = (p, ten) => (ANH ? p.screenshot({ path: `${ANH}/dot8-p4-${ten}.png`, timeout: 180000 }).catch(() => null) : null);
const chonMenu = async (p, nut, chu) => {
  await p.click(nut);
  await p.waitForTimeout(150);
  return p.evaluate(([n, c]) => { const b = [...document.querySelector(n).parentElement.querySelectorAll('[role="menuitemradio"]')].find((x) => x.textContent.trim() === c); b?.click(); return Boolean(b); }, [nut, chu]);
};

await chay({
  async tangToc() {
    console.log('NÚT TĂNG TỐC KHI LÁI (CẢM ỨNG)');
    const p = await moi('/tham-quan.html?gio=10&dong=0&xoay=0', { kho: KHO, khung: { width: 780, height: 360 }, camUng: true });
    kiem(await chonMenu(p, '#doi-xe', 'Xe máy'), 'lên xe máy');
    await choTg(p, 1);
    const n = await p.evaluate(() => { const b = document.querySelector('[data-nut="nhay"]'); return { an: b.hidden, chu: b.textContent, viec: b.dataset.viec }; });
    kiem(!n.an && n.viec === 'tang-toc' && n.chu === 'Tăng tốc', 'nút dưới là "Tăng tốc"', JSON.stringify(n));
    kiem(await p.evaluate(() => Boolean(document.querySelector('[data-lai="tang-toc"]'))), 'bàn lái nút có nút Tăng tốc');
    await chup(p, 'tang-toc');
    await p.context().close();
  },

  async bo() {
    console.log('BÒ (PHÍM Z)');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 960, height: 540 } });
    await p.keyboard.press('KeyZ');
    await choTg(p, 1);
    const a = await p.evaluate(() => window.__viTriNv());
    await p.keyboard.down('KeyW'); await choTg(p, 3); await p.keyboard.up('KeyW');
    const b = await p.evaluate(() => window.__viTriNv());
    const d = await p.evaluate(() => window.__do.dongTac);
    const di = Math.hypot(b.x - a.x, b.z - a.z);
    kiem(d === 'bo', 'đang bò', String(d));
    kiem(di > 0.6 && di < 3 * 4.2 * 0.5, 'bò đi được nhưng chậm hơn đi bộ', `${di.toFixed(2)} m / 3 giây`);
    await chup(p, 'bo');
    await p.context().close();
  },

  async du() {
    console.log('MODAL NHÂN VẬT: XEM TRƯỚC DÙ');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 1280, height: 720 } });
    await p.click('#mo-nhan-vat');
    await p.waitForFunction(() => document.querySelector('#tao-nhan-vat').open, null, { timeout: 120000 });
    const theDu = await p.evaluate(() => { const o = document.querySelector('#nv-du'); const sec = o.closest('.nv-o-the'); return sec?.dataset.the ?? null; });
    if (theDu) await p.click(`#nv-the button[data-the="${theDu}"]`).catch(() => null);
    await p.focus('#nv-du');
    await choTg(p, 1.5);
    const s = await p.evaluate(() => ({ nv: window.__canh.getObjectByName('nhan-vat-that')?.position.y ?? null, dat: window.__viTriNv().dat, du: window.__canh.getObjectByName('du')?.visible ?? null }));
    kiem(s.nv !== null && Math.abs(s.nv - s.dat - 1) < 0.35, 'nhân vật lơ lửng ~1 m', JSON.stringify(s));
    await chup(p, 'du');
    await p.context().close();
  },

  async dapDat() {
    console.log('BAY TỰ DO: VÒNG ĐIỂM ĐÁP + MŨI TÊN RÌA');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 960, height: 540 } });
    kiem(await chonMenu(p, '#doi-che-do', 'Bay tự do'), 'bật bay tự do');
    await p.keyboard.down('Space'); await choTg(p, 3); await p.keyboard.up('Space');
    const v = await p.evaluate(() => window.__canh.getObjectByName('vong-dap').visible);
    kiem(v, 'vòng điểm đáp hiện dưới chân');
    await chup(p, 'vong-dap');
    await p.evaluate(() => { window.__dk.ngang90 = -1.2; });
    await choTg(p, 1);
    const m = await p.evaluate(() => { const e = document.querySelector('#mui-ten-dap'); const r = e.getBoundingClientRect(); return { an: e.hidden, x: r.x, y: r.y }; });
    kiem(!m.an, 'nhìn lên trời: mũi tên rìa màn hình chỉ điểm đáp', JSON.stringify(m));
    await chup(p, 'mui-ten-ria');
    await p.context().close();
  },
});
