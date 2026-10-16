/**
 * ĐỢT 4 - PHASE B4: mũ ôm đầu + ép tóc, tóc theo giới, modal "Nhân vật của bạn" v2. Cách chạy: đầu tệp `chung.mjs`.
 * Nhóm: `mu` (mũ co theo đầu, ép tóc bật khi đội), `modal` (thẻ, camera theo thẻ, thanh trượt mặt, hoàn tác, ngẫu nhiên, ô lưu, mã
 * chia sẻ), `dien-thoai` (bố cục dọc), `toc` (ảnh kiểu tóc mới).
 */
import { chay, kiem, moi, doLai, ANH } from './chung.mjs';

const URL_ = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const kho = (hs) => ({ 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'cao', 'ban-do-3d.nhan-vat': JSON.stringify(hs) });
const vuaMu = (p) => p.evaluate(() => { let r = null; window.__canh.traverse((o) => { if (o.userData.vuaMu) r = o.userData.vuaMu; }); return r; });
const hoSo = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ban-do-3d.nhan-vat') ?? 'null'));

await chay({
  async mu() {
    console.log('MŨ ÔM ĐẦU + ÉP TÓC');
    for (const [g, toc, mu] of [['nam', 'ngan', 'luoi-trai'], ['nu', 'bob-dai', 'non-coi'], ['nu', 'tet', 'bao-hiem']]) {
      const p = await moi(URL_, { kho: kho({ gioiTinh: g, toc, mu }) });
      await doLai(p);
      const v = await vuaMu(p);
      kiem(v && v.sx < 0.97 && v.sz < 0.97 && v.sx > 0.6, `${g} ${toc} + ${mu}: mũ co theo đầu`, JSON.stringify(v && { sx: +v.sx.toFixed(2), sz: +v.sz.toFixed(2), dy: +v.dy.toFixed(3) }));
      const ep = await p.evaluate(() => { let n = 0; let bat = 0; window.__canh.traverse((o) => { if (o.isMesh && o.visible && o.name.startsWith('toc-') && o.material.customProgramCacheKey?.().startsWith('ep-toc')) n += 1; }); return n; });
      kiem(ep > 0, `${g} ${toc}: lưới tóc có shader ép tóc`, String(ep));
      await p.evaluate(() => window.__nhinMat(1.1)); await doLai(p);
      const c = await p.evaluate(() => window.__chieuDau());
      if (ANH && c) await p.screenshot({ path: `${ANH}/dot4-b4-mu-${g}-${toc}-${mu}.png`, clip: { x: Math.max(0, c.x - 130), y: Math.max(0, c.y - 150), width: 260, height: 260 } });
      await p.context().close();
    }
  },
  async modal() {
    console.log('MODAL NHÂN VẬT v2');
    const p = await moi(URL_, { kho: kho({ gioiTinh: 'nu', toc: 'dai' }) });
    await doLai(p);
    await p.click('#mo-nhan-vat');
    await p.waitForSelector('#tao-nhan-vat[open]');
    const the = await p.$$eval('#nv-the [role="tab"]', (b) => b.map((x) => x.textContent));
    kiem(the.length === 6, 'đủ 6 thẻ', the.join(' / '));
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-b4-modal-co-ban.png` });
    await p.click('#nv-the-mat');
    await doLai(p);
    const kc = await p.evaluate(() => window.__dk.khoangCach);
    kiem(kc < 1, 'thẻ Mặt: camera lia cận mặt', String(kc));
    kiem(await p.isVisible('#nv-mat-matTo') && !(await p.isVisible('#nv-gioi-tinh + .o-chon')), 'thẻ Mặt hiện thanh trượt, ẩn ô của thẻ khác');
    await p.$eval('#nv-mat-matTo', (r) => { r.value = '0.8'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); });
    await doLai(p);
    const ts = await p.evaluate(() => { let w = 0; window.__canh.traverse((o) => { if (o.isMesh && o.visible && o.morphTargetDictionary?.['mat-matTo+'] !== undefined) w = Math.max(w, o.morphTargetInfluences[o.morphTargetDictionary['mat-matTo+']]); }); return w; });
    kiem(ts > 0.5, 'thanh trượt Cỡ mắt đổi khoá hình ngay', String(ts));
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-b4-modal-mat.png` });
    await p.click('#nv-hoan-tac');
    const sauHt = await p.$eval('#nv-mat-matTo', (r) => r.value);
    kiem(Number(sauHt) === 0, 'hoàn tác trả thanh trượt về 0', sauHt);
    await p.click('#nv-lam-lai');
    kiem(Number(await p.$eval('#nv-mat-matTo', (r) => r.value)) === 0.8, 'làm lại', '');
    await p.click('#nv-the-bieu-cam');
    await p.click('#nv-bieu-cam [data-bc="vui-ve"]');
    kiem(await p.$eval('#nv-bieu-cam [data-bc="vui-ve"]', (b) => b.getAttribute('aria-checked')) === 'true', 'chọn biểu cảm Vui vẻ');
    await p.click('#nv-the-toc');
    const tocNu = await p.$$eval('#nv-toc option', (o) => o.map((x) => x.value));
    kiem(tocNu.length >= 6 && tocNu.length <= 8 && !tocNu.includes('troc'), 'thẻ Tóc: danh sách theo giới nữ', tocNu.join(','));
    await p.check('#nv-hien-het');
    kiem((await p.$$eval('#nv-toc option', (o) => o.length)) === 10, 'Hiện cả kiểu của giới kia: đủ 10 kiểu');
    // Ngẫu nhiên có khoá vùng Tóc.
    await p.click('#nv-khoa summary');
    await p.check('#nv-khoa-ds input[data-vung="toc"]');
    const truoc = await p.evaluate(() => window.__nvHoSo());
    for (let i = 0; i < 4; i += 1) await p.click('#nv-ngau-nhien');
    const sau = await p.evaluate(() => window.__nvHoSo());
    kiem(sau.toc === truoc.toc && JSON.stringify(sau) !== JSON.stringify(truoc), 'ngẫu nhiên đổi nhân vật nhưng GIỮ tóc đã khoá', `${truoc.toc} -> ${sau.toc}`);
    // Trang phục: bộ toàn thân khoá ô áo.
    await p.click('#nv-the-trang-phuc');
    await p.selectOption('#nv-trang-phuc', 'ao-dai');
    kiem(await p.$eval('#nv-ao', (s) => s.disabled) && await p.$eval('#nv-ao + .o-chon', (b) => b.disabled), 'áo dài: ô Áo bị khoá (cả nút tự vẽ)');
    await p.selectOption('#nv-trang-phuc', 'du-khach');
    await p.selectOption('#nv-ao', 'polo');
    kiem((await p.evaluate(() => window.__nvHoSo())).ao === 'polo', 'chọn áo polo');
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-b4-modal-trang-phuc.png` });
    // Lưu: ô 1 + mã chia sẻ.
    await p.click('#nv-the-luu');
    await p.click('#nv-o-luu button[data-o="0"]:has-text("Lưu vào ô")');
    const o = await p.evaluate(() => JSON.parse(localStorage.getItem('ban-do-3d.nhan-vat-o'))[0]);
    kiem(o?.hoSo?.ao === 'polo', 'lưu vào ô 1', o?.hoSo?.ao);
    const ma = await p.$eval('#nv-ma', (i) => i.value);
    kiem(/^NC2\./.test(ma), 'thẻ Lưu hiện sẵn mã chia sẻ', ma.slice(0, 16));
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-b4-modal-luu.png` });
    await p.click('#nv-the-trang-phuc');
    await p.selectOption('#nv-ao', 'khoac');
    await p.click('#nv-the-luu');
    await p.fill('#nv-ma', ma);
    await p.click('#nv-ap-ma');
    kiem((await p.evaluate(() => window.__nvHoSo())).ao === 'polo', 'áp dụng mã chia sẻ khôi phục nhân vật', await p.textContent('#nv-bao'));
    await p.fill('#nv-ma', 'NC2.hong.abcd');
    await p.click('#nv-ap-ma');
    kiem((await p.textContent('#nv-bao')).includes('không hợp lệ'), 'mã hỏng bị từ chối');
    await p.click('#xong-nhan-vat');
    kiem((await hoSo(p))?.ao === 'polo', 'đóng modal: hồ sơ được lưu');
    await p.context().close();
  },
  async 'dien-thoai'() {
    console.log('ĐIỆN THOẠI DỌC');
    const p = await moi(URL_, { kho: kho({ gioiTinh: 'nam', toc: 'ngan' }), khung: { width: 390, height: 780 }, camUng: true });
    await doLai(p);
    await p.click('#mo-nhan-vat');
    await p.waitForSelector('#tao-nhan-vat[open]');
    const [xem, bang] = await p.evaluate(() => ['#nv-xem', '#nv-bang'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { top: r.top, bottom: r.bottom, w: r.width }; }));
    kiem(xem.bottom <= bang.top + 2 && xem.w > 300, 'khung xem 3D ở TRÊN, bảng ở dưới', JSON.stringify({ xem, bang }));
    const tran = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    kiem(!tran, 'không cuộn ngang');
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-b4-dien-thoai.png` });
    await p.context().close();
  },
  async toc() {
    console.log('KIỂU TÓC MỚI');
    for (const [g, toc] of [['nam', 'ngan-2'], ['nam', 'xoan'], ['nam', 'troc'], ['nu', 'xoan'], ['nu', 'ngan-2']]) {
      const p = await moi(URL_, { kho: kho({ gioiTinh: g, toc }) });
      await doLai(p);
      const hien = await p.evaluate(() => { const r = []; window.__canh.traverse((o) => { if (o.isMesh && o.name.startsWith('toc-')) { let v = true; for (let x = o; x; x = x.parent) if (!x.visible) v = false; if (v) r.push(o.name); } }); return r; });
      kiem(toc === 'troc' ? hien.length === 0 : hien.some((x) => x.startsWith(`toc-${toc}`)), `${g} ${toc}: đúng lưới tóc`, hien.join(','));
      await p.evaluate(() => window.__nhinMat(1.1)); await doLai(p);
      const c = await p.evaluate(() => window.__chieuDau());
      if (ANH && c) await p.screenshot({ path: `${ANH}/dot4-b4-toc-${g}-${toc}.png`, clip: { x: Math.max(0, c.x - 130), y: Math.max(0, c.y - 150), width: 260, height: 260 } });
      await p.context().close();
    }
  },
});
