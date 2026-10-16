/** ĐỢT 4 - PHASE F1: chế độ chụp ảnh. Cách chạy: đầu tệp `chung.mjs`. */
import { chay, kiem, moi, doLai, ANH } from './chung.mjs';

await chay({
  async 'che-do-anh'() {
    console.log('CHẾ ĐỘ CHỤP ẢNH');
    const p = await moi('/tham-quan.html?gio=10&x=-1812&z=-679&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' }, khung: { width: 1200, height: 700 } });
    await doLai(p);
    const camTruoc = await p.evaluate(() => window.__ve ? null : null);
    void camTruoc;
    await p.click('#che-do-anh');
    await p.waitForSelector('#bang-anh');
    const tg0 = await p.evaluate(() => window.__tg);
    await p.waitForTimeout(2500);
    const tg1 = await p.evaluate(() => window.__tg);
    kiem(tg1 === tg0, 'thế giới đóng băng (đồng hồ trò chơi đứng yên)', `${tg0} -> ${tg1}`);
    kiem(await p.evaluate(() => document.querySelector('#vung').classList.contains('an-gd') && !document.querySelector('#bang-anh').hidden), 'ẩn giao diện trò chơi, bảng chế độ ảnh hiện');
    await p.$eval('#bang-anh input[type="range"]', (r) => { r.value = '85'; r.dispatchEvent(new Event('input', { bubbles: true })); });
    const sel = await p.$$('#bang-anh select');
    await sel[1].selectOption('trangDen'); // bộ lọc
    await sel[2].selectOption('1:1'); // tỉ lệ
    await sel[3].selectOption('2'); // gấp 2
    await p.click('#bang-anh .hang-nut button:nth-child(2)'); // chụp vào Album
    await p.waitForFunction(() => !document.querySelector('#bang-anh .hang-nut').dataset.dang, null, { timeout: 120000 });
    await p.waitForTimeout(800);
    const anh = await p.evaluate(async () => {
      const db = await new Promise((ok) => { const r = indexedDB.open('ban-do-3d-album'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
      if (!db) return null;
      const ten = [...db.objectStoreNames][0];
      const ds = await new Promise((ok) => { const r = db.transaction(ten).objectStore(ten).getAll(); r.onsuccess = () => ok(r.result); });
      const b = ds.at(-1)?.anh ?? ds.at(-1)?.blob ?? ds.at(-1);
      const blob = b instanceof Blob ? b : Object.values(ds.at(-1) ?? {}).find((v) => v instanceof Blob);
      if (!blob) return { so: ds.length };
      const bm = await createImageBitmap(blob);
      return { so: ds.length, w: bm.width, h: bm.height, cw: document.querySelector('#canh').width, ch: document.querySelector('#canh').height };
    });
    kiem(anh && anh.w === anh.h && anh.w === Math.min(anh.cw, anh.ch) * 2, 'ảnh 1:1 gấp 2 (dựng lại theo ô), vào Album', JSON.stringify(anh));
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-f1.png` });
    await p.click('#bang-anh .hang-nut button:nth-child(3)'); // thoát
    await p.waitForTimeout(500);
    const sau = await p.evaluate(() => ({ bang: Boolean(document.querySelector('#bang-anh')), an: document.querySelector('#vung').classList.contains('an-gd'), loc: document.querySelector('#canh').style.filter }));
    kiem(!sau.bang && !sau.an && !sau.loc, 'thoát: gỡ bảng, hiện lại giao diện, bỏ bộ lọc', JSON.stringify(sau));
    const tg2 = await p.evaluate(() => window.__tg); await p.waitForTimeout(2000);
    kiem((await p.evaluate(() => window.__tg)) > tg2, 'thoát: thế giới chạy lại');
    await p.context().close();
  },
});
