/**
 * ĐỢT 4 - PHASE A2, phép thử trình duyệt. Cách chạy: đầu tệp `chung.mjs`.
 *  - chinhNut: điện thoại; Cài đặt > Nút cảm ứng > "Chỉnh vị trí và cỡ nút": kéo cần điều khiển (nhân vật KHÔNG đi), đổi cỡ, Lưu;
 *              nạp lại vẫn đúng chỗ + đúng cỡ; Khôi phục mặc định đưa về chỗ cũ.
 *  - lamGon:   máy tính; bật "Làm gọn giao diện": nút hai bên gập vào ≡, bấm ≡ mở, chạm cảnh gập lại.
 *  - nguCanh:  điện thoại; bay tự do: Chạy -> "Thả dù", Nhảy -> "Đáp đất ngay"; Đáp đất ngay hạ nhanh; Thả dù bung dù.
 */
import { chay, kiem, moi, doLai, moThe, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const DUONG = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const DT = { khung: { width: 390, height: 844 }, camUng: true };
const tam = (p, chon) => p.evaluate((c) => { const o = document.querySelector(c).getBoundingClientRect(); return { x: o.x + o.width / 2, y: o.y + o.height / 2, w: o.width, h: o.height }; }, chon);
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 240000 }));

await chay({
  async chinhNut() {
    console.log('CHỈNH NÚT: kéo, đổi cỡ, lưu, nạp lại, khôi phục');
    const p = await moi(DUONG, { kho: KHO, ...DT });
    const goc = await tam(p, '[data-can]');
    await p.evaluate(() => document.querySelector('#mo-cai-dat').click());
    await moThe(p, 'nut-cam-ung');
    kiem(await p.evaluate(() => document.querySelectorAll('#minh-hoa-nut circle').length >= 3), 'thẻ Nút cảm ứng có hình minh hoạ');
    await p.click('#mo-chinh-nut');
    kiem(await p.evaluate(() => !document.querySelector('#cai-dat').open && Boolean(document.querySelector('#chinh-nut-bang'))), 'vào màn chỉnh: hộp Cài đặt đóng, bảng chỉnh hiện');
    const truoc = await doLai(p);
    await p.mouse.move(goc.x, goc.y);
    await p.mouse.down();
    for (let i = 1; i <= 8; i += 1) await p.mouse.move(goc.x + i * 6, goc.y - i * 25);
    await p.mouse.up();
    const sauKeo = await tam(p, '[data-can]');
    kiem(Math.hypot(sauKeo.x - goc.x, sauKeo.y - goc.y) > 60, 'kéo cần điều khiển: nút dời theo ngón', `dời ${Math.round(Math.hypot(sauKeo.x - goc.x, sauKeo.y - goc.y))} px`);
    const sauDo = await doLai(p);
    kiem(Math.hypot(sauDo.x - truoc.x, sauDo.z - truoc.z) < 0.3, 'trong lúc chỉnh, chạm nút không làm nhân vật đi');
    await p.evaluate(() => { const o = document.querySelector('.cn-co'); o.value = '1.4'; o.dispatchEvent(new Event('input')); });
    const to = await tam(p, '[data-can]');
    kiem(to.w > sauKeo.w * 1.3, 'thanh Cỡ: nút to lên', `${Math.round(sauKeo.w)} -> ${Math.round(to.w)} px`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a2-chinh-nut.png` });
    await p.click('.cn-luu');
    kiem(await p.evaluate(() => document.querySelector('#cai-dat').open && !document.querySelector('#chinh-nut-bang')), 'Lưu: thoát màn chỉnh, mở lại Cài đặt');
    kiem(await p.evaluate(() => Boolean(JSON.parse(localStorage.getItem('ban-do-3d.bo-tri-nut')).ngang.can)), 'đã lưu vào máy (màn ngang)');
    await p.reload();
    await p.waitForFunction(() => window.__do && window.__do.fps !== undefined, null, { timeout: 180000 });
    const lai = await tam(p, '[data-can]');
    kiem(Math.hypot(lai.x - to.x, lai.y - to.y) < 4 && Math.abs(lai.w - to.w) < 3, 'nạp lại: đúng chỗ, đúng cỡ', `lệch ${Math.round(Math.hypot(lai.x - to.x, lai.y - to.y))} px`);
    await p.evaluate(() => document.querySelector('#mo-cai-dat').click());
    await moThe(p, 'nut-cam-ung');
    await p.click('#khoi-phuc-nut');
    const ve = await tam(p, '[data-can]');
    kiem(Math.hypot(ve.x - goc.x, ve.y - goc.y) < 4, 'Khôi phục mặc định: về chỗ cũ');
    await p.context().close();
  },

  async lamGon() {
    console.log('LÀM GỌN GIAO DIỆN');
    const p = await moi(DUONG, { kho: KHO });
    const hien = (c) => p.evaluate((s) => getComputedStyle(document.querySelector(s)).display !== 'none', c);
    kiem(!(await hien('#gon-phai')) && (await hien('#mo-cai-dat')), 'mặc định: không làm gọn');
    await p.click('#mo-cai-dat');
    await moThe(p, 'giao-dien');
    await p.check('#lam-gon');
    await p.click('#dong-cai-dat');
    kiem((await hien('#gon-phai')) && (await hien('#gon-trai')) && !(await hien('#mo-cai-dat')) && !(await hien('#tour')), 'bật: nút hai bên gập vào ≡');
    await p.click('#gon-phai');
    kiem((await hien('#mo-cai-dat')) && (await p.getAttribute('#gon-phai', 'aria-expanded')) === 'true', 'bấm ≡ phải: mở các nút bên phải');
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a2-lam-gon.png` });
    await p.click('#canh', { position: { x: 550, y: 400 } });
    kiem(!(await hien('#mo-cai-dat')), 'chạm vào cảnh: gập lại');
    await p.reload();
    await p.waitForFunction(() => window.__do && window.__do.fps !== undefined, null, { timeout: 180000 });
    kiem(await hien('#gon-trai'), 'nạp lại: vẫn làm gọn');
    await p.context().close();
  },

  async nguCanh() {
    console.log('NÚT THEO NGỮ CẢNH khi bay / thả dù');
    const p = await moi(DUONG, { kho: KHO, ...DT });
    const nhan = () => p.evaluate(() => ['chay', 'nhay'].map((n) => { const b = document.querySelector(`[data-nut="${n}"]`); return getComputedStyle(b).display === 'none' ? '-' : b.textContent; }).join('|'));
    kiem((await nhan()) === 'Chạy|Nhảy', 'đi bộ: Chạy | Nhảy', await nhan());
    const bay = async () => {
      await p.evaluate(() => document.querySelector('#doi-che-do').click());
      await p.evaluate(() => [...document.querySelectorAll('#doi-che-do + .menu [role="menuitemradio"], .menu [role="menuitemradio"]')].find((b) => b.textContent.trim() === 'Bay tự do')?.click());
      await p.keyboard.down('Space');
      await choTg(p, 2.5);
      await p.keyboard.up('Space');
      await doLai(p);
    };
    await bay();
    kiem((await nhan()) === 'Thả dù|Đáp đất ngay', 'bay tự do: Thả dù | Đáp đất ngay', await nhan());
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a2-bay.png` });
    await p.tap('[data-nut="nhay"]');
    const a = await doLai(p);
    const b = await doLai(p);
    kiem(a.du && (!b.du || a.du.y - b.du.y > 8 * Math.max(0.1, b.du.t - a.du.t) - 0.5), 'Đáp đất ngay: hạ nhanh', JSON.stringify([a.du, b.du]));
    await p.waitForFunction(() => window.__do && !window.__do.du, null, { timeout: 120000 });
    kiem((await nhan()) === 'Chạy|Nhảy', 'chạm đất: về Chạy | Nhảy', await nhan());
    await bay();
    await p.tap('[data-nut="chay"]');
    const c = await doLai(p);
    kiem(Boolean(c.du) && c.cheDoDC === 'di-bo', 'Thả dù: bung dù', JSON.stringify(c.du));
    kiem((await nhan()) === '-|Đáp đất ngay', 'đang treo dù: chỉ còn Đáp đất ngay', await nhan());
    await p.context().close();
  },
});
