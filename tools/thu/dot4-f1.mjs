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
  async dof() {
    console.log('KHẨU ĐỘ (DoF)');
    const p = await moi('/tham-quan.html?gio=10&x=-1812&z=-679&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' }, khung: { width: 900, height: 600 } });
    await doLai(p);
    await p.click('#che-do-anh');
    await p.waitForSelector('#bang-anh');
    // Độ sắc nét = trung bình |chênh lệch| giữa hai điểm ảnh kề nhau ở dải trên cùng ảnh (nền xa). DoF bật thì phải thấp hơn rõ.
    const doSac = () => p.evaluate(() => {
      const c = window.__cheDoAnh().dungAnh(); const g = c.getContext('2d');
      const { data, width } = g.getImageData(0, 0, c.width, Math.floor(c.height * 0.3));
      let s = 0; let n = 0;
      for (let i = 0; i + 4 < data.length; i += 16) { if (((i / 4) % width) === width - 1) continue; s += Math.abs(data[i] - data[i + 4]) + Math.abs(data[i + 1] - data[i + 5]); n += 1; }
      return { sac: s / n, w: c.width, h: c.height };
    });
    const truoc = await doSac();
    const r = await p.$$('#bang-anh input[type="range"]');
    await r[2].evaluate((x) => { x.value = '10'; x.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.waitForFunction(() => window.__cheDoAnh()?.trangThai().hauKy, null, { timeout: 30000 });
    kiem(true, 'bật khẩu độ: bộ hậu kỳ (BokehPass) nạp trễ');
    const sau = await doSac();
    kiem(sau.w === truoc.w && sau.h === truoc.h, 'ảnh vẫn dựng đúng cỡ qua bộ hậu kỳ', JSON.stringify({ truoc, sau }));
    kiem(sau.sac < truoc.sac * 0.8, 'nền xa mờ hơn rõ khi bật khẩu độ (độ sắc nét giảm)', `${truoc.sac.toFixed(2)} -> ${sau.sac.toFixed(2)}`);
    await p.context().close();
  },
});
