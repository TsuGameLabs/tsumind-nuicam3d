/**
 * ĐỢT 4 - PHASE D2: studio thế giới (chỉ dev server). Đặt mô hình bằng cú bấm thật trên khung nhìn, hoàn tác / làm lại, ẩn nhà sinh,
 * nháp còn sau khi tải lại, "Chơi thử" mở trò chơi với bản nháp.
 */
import { chay, kiem, moi, sanSang, doLai, ANH } from './chung.mjs';

await chay({
  async studio() {
    console.log('STUDIO THẾ GIỚI');
    const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 760 }, choGame: false });
    await p.waitForFunction(() => window.__studio, null, { timeout: 120000 });
    await p.waitForTimeout(1500);
    const so = await p.$$eval('#thu-vien button', (b) => b.length);
    kiem(so >= 10, 'thư viện có mô hình từ manifest (không có nhân vật / xe)', String(so));
    await p.click('#thu-vien button[data-mo="xoai"]');
    const kh = await p.$eval('#khung canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await p.mouse.click(kh.x, kh.y);
    await p.waitForTimeout(800);
    let ds = await p.evaluate(() => window.__studio.ds());
    kiem(ds.length === 1 && ds[0].loai === 'them' && ds[0].mo === 'xoai', 'bấm lên mặt đất: đặt một cây xoài', JSON.stringify(ds[0]));
    await p.mouse.click(kh.x + 120, kh.y + 40);
    await p.waitForTimeout(800);
    ds = await p.evaluate(() => window.__studio.ds());
    kiem(ds.length === 2, 'đặt thêm cây thứ hai', String(ds.length));
    await p.keyboard.press('Control+z');
    kiem((await p.evaluate(() => window.__studio.ds())).length === 1, 'Ctrl+Z hoàn tác');
    await p.click('#lam-lai');
    kiem((await p.evaluate(() => window.__studio.ds())).length === 2, 'Làm lại');
    // Ẩn một nhà sinh: đưa camera tới nhà đầu tiên, bấm vào giữa.
    await p.keyboard.press('Escape');
    const tam = await p.evaluate(async () => {
      const nha = (await (await fetch('/data/nha.json')).json()).nha[0];
      const x = nha.vong.reduce((t, v) => t + v[0], 0) / nha.vong.length; const z = nha.vong.reduce((t, v) => t + v[1], 0) / nha.vong.length;
      const s = window.__studio; s.quyDao.target.set(x, 20, z); s.may.position.set(x, 300, z + 1); s.quyDao.update();
      return { x, z };
    });
    await p.waitForTimeout(800);
    await p.mouse.click(kh.x, kh.y);
    await p.waitForTimeout(300);
    const chon = await p.evaluate(() => window.__studio.chon());
    kiem(typeof chon === 'string' && chon.startsWith('nha:'), 'bấm vào nhà: chọn nhà sinh', String(chon));
    await p.keyboard.press('Delete');
    ds = await p.evaluate(() => window.__studio.ds());
    kiem(ds.some((t) => t.loai === 'an' && t.id === chon), 'Delete: nhà sinh bị ẩn (thao tác "an")', JSON.stringify(tam));
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-d2-studio.png` });
    await p.reload();
    await p.waitForFunction(() => window.__studio, null, { timeout: 120000 });
    kiem((await p.evaluate(() => window.__studio.ds())).length === 3, 'tải lại trang: bản nháp còn nguyên');
    // Chơi thử.
    const [g] = await Promise.all([p.context().waitForEvent('page'), p.click('#choi-thu')]);
    await sanSang(g);
    await doLai(g);
    const tg = await g.evaluate(() => window.__theGioi());
    kiem(tg.coGoi && tg.them === 2 && tg.nha === 13, 'Chơi thử: trò chơi áp bản nháp (2 cây, 13 nhà)', JSON.stringify(tg));
    await p.context().close();
  },
});
