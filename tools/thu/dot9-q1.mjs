/**
 * ĐỢT 9 Q1 - phép thử trình duyệt (giao diện trò chơi C). Cách chạy: đầu tệp `chung.mjs`. Kiểm: màn tải có ảnh nền + ánh sáng quét,
 * HUD hai ô, Thoát trong Cài đặt, tên địa danh mở từ tâm + nút Xem chi tiết có nền, không viền trái, nhãn bản thử giữa dưới, chế
 * độ gom nút (≡ loại trừ, bản đồ sát góc, Dừng tham quan luôn hiện), biểu tượng nút cảm ứng + hoạt ảnh, chỉnh dấu khoá chạy, thời
 * gian câu chào, công tắc tên trên không.
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const chup = (p, ten) => (ANH ? p.screenshot({ path: `${ANH}/dot9-q1-${ten}.png`, timeout: 180000 }).catch(() => null) : null);
const hop = (p, chon) => p.evaluate((c) => { const e = document.querySelector(c); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, hien: Boolean(e.offsetParent) || getComputedStyle(e).position === 'fixed' }; }, chon);

await chay({
  async manTai() {
    console.log('MÀN TẢI + HUD + CÀI ĐẶT');
    const p = await moi('/tham-quan.html?x=-6455&z=-3256&dong=0', { kho: KHO, choGame: false });
    const t = await p.evaluate(() => ({
      nen: document.querySelectorAll('#tai .tai-nen').length,
      quet: getComputedStyle(document.querySelector('#tai-ruot'), '::after').animationName,
    }));
    kiem(t.nen === 2, 'màn tải có hai lớp ảnh nền', JSON.stringify(t));
    kiem(t.quet === 'quet-sang', 'thanh tiến độ có ánh sáng quét');
    await p.waitForFunction(() => document.querySelector('#tai .tai-nen.hien'), null, { timeout: 60000 }).then(() => kiem(true, 'ảnh nền đã hiện (tải xong)')).catch(() => kiem(false, 'ảnh nền đã hiện (tải xong)'));
    await chup(p, 'man-tai');
    await p.waitForFunction(() => window.__do && window.__do.fps !== undefined, null, { timeout: 180000 });
    await choTg(p, 2);
    const h = await p.evaluate(() => ({ fps: document.querySelector('#hud .hud-fps .hud-so').textContent, cao: document.querySelector('#hud .hud-cao .hud-so').textContent, muc: document.querySelector('#hud .hud-fps').dataset.muc, chu: document.querySelector('#hud').textContent }));
    kiem(/^\d+$/.test(h.fps) && /^-?\d+$/.test(h.cao) && !h.chu.includes('tam giác'), 'HUD: ô FPS + ô độ cao, không còn "tam giác"', JSON.stringify(h));
    // Tên địa danh (đứng cạnh Chùa Vạn Linh): hiện, lớp mở-từ-tâm được gỡ sau 0,9 giây, nút Xem chi tiết có nền.
    await p.waitForFunction(() => !document.querySelector('#dia-danh').hidden, null, { timeout: 60000 }).catch(() => null);
    const dd = await p.evaluate(() => ({ ten: document.querySelector('#dia-danh-ten').textContent, nen: getComputedStyle(document.querySelector('#dd-xem')).backgroundImage }));
    kiem(dd.ten.length > 2, 'tên địa danh hiện', dd.ten);
    kiem(dd.nen.includes('gradient'), 'nút "Xem chi tiết" có nền như hộp khác', dd.nen.slice(0, 60));
    await p.waitForFunction(() => !document.querySelector('#dia-danh').classList.contains('mo-ten'), null, { timeout: 10000 }).then(() => kiem(true, 'hiệu ứng mở tên tự gỡ (không kẹt)')).catch(() => kiem(false, 'hiệu ứng mở tên tự gỡ (không kẹt)'));
    await chup(p, 'ten-dia-danh');
    const vt = await p.evaluate(() => ['#hoi-thoai', '#hoi-dap-npc'].map((c) => { const e = document.querySelector(c); const s = getComputedStyle(e); return `${s.borderLeftWidth}|${getComputedStyle(e, '::before').content}`; }));
    kiem(vt.every((v) => v === '1px|none'), 'hội thoại CSKV / NPC không còn viền trái', vt.join(' '));
    // Nhãn bản thử giữa dưới.
    const nt = await hop(p, '#nhan-thu');
    kiem(Math.abs(nt.x + nt.w / 2 - 550) < 3 && nt.y > 670, 'BẢN THỬ KỸ THUẬT ở giữa dưới', JSON.stringify(nt));
    // Thoát nằm trong Cài đặt, cùng hàng Đóng, căn phải.
    kiem(!(await p.$('#thanh-tren #ve')), 'thanh nút không còn nút Thoát');
    await p.click('#mo-cai-dat');
    const [dong, thoat, cd] = [await hop(p, '#dong-cai-dat'), await hop(p, '#ve'), await hop(p, '#cai-dat')];
    kiem(Math.abs(dong.y - thoat.y) < 4 && thoat.x > dong.x && cd.x + cd.w - (thoat.x + thoat.w) < 40, 'Thoát trò chơi cùng hàng Đóng, căn phải', JSON.stringify({ dong, thoat }));
    await chup(p, 'cai-dat');
    // Công tắc tên trên không (thẻ Giao diện).
    await p.click('#cd-the-giao-dien');
    await p.click('#ten-tren-khong');
    kiem(await p.evaluate(() => localStorage.getItem('ban-do-3d.ten-tren-khong') === '0'), 'tắt tên địa danh trên không -> nhớ');
    await p.click('#dong-cai-dat');
    await p.context().close();
  },
  async lamGon() {
    console.log('CHẾ ĐỘ GOM NÚT ≡ + THAM QUAN');
    const p = await moi('/tham-quan.html?dong=0', { kho: { ...KHO, 'ban-do-3d.lam-gon': '1' } });
    const [bd, gp] = [await hop(p, '#ban-do'), await hop(p, '#gon-phai')];
    kiem(bd.y < 20 && 1100 - (bd.x + bd.w) < 20, 'bản đồ nhỏ sát góc trên phải', JSON.stringify(bd));
    kiem(gp.x + gp.w <= bd.x + 1 && Math.abs(gp.y - bd.y) < 20, '≡ phải nằm bên trái bản đồ nhỏ', JSON.stringify(gp));
    await p.click('#gon-trai');
    await p.click('#gon-phai');
    const mo = await p.evaluate(() => [document.querySelector('#vung').classList.contains('mo-trai'), document.querySelector('#vung').classList.contains('mo-phai')]);
    kiem(!mo[0] && mo[1], 'mở ≡ phải thì ≡ trái tự thu', JSON.stringify(mo));
    await chup(p, 'lam-gon');
    await p.click('#gon-trai');
    await p.click('#tour');
    await p.mouse.click(550, 450);
    await choTg(p, 0.3);
    const t = await p.evaluate(() => ({ mo: document.querySelector('#vung').classList.contains('mo-trai'), tour: Boolean(document.querySelector('#tour').offsetParent), chu: document.querySelector('#tour').textContent }));
    kiem(!t.mo && t.tour && t.chu.includes('Dừng'), 'đang tham quan: nút Dừng tham quan vẫn hiện khi ≡ đã thu', JSON.stringify(t));
    await chup(p, 'dung-tham-quan');
    await p.click('#tour');
    await p.context().close();
  },
  async camUng() {
    console.log('NÚT CẢM ỨNG: biểu tượng, hoạt ảnh, dấu khoá chạy, câu chào');
    const p = await moi('/tham-quan.html?dong=0', { kho: KHO, camUng: true, khung: { width: 900, height: 420 } });
    const bt = await p.evaluate(() => ['[data-nut="nhay"]', '[data-nut="chay"]', '[data-nut="coi"]', '[data-lai="ga"]', '[data-lai="phanh"]', '[data-can-khoa]'].map((c) => Boolean(document.querySelector(`${c} svg.bt-nut`))));
    kiem(bt.every(Boolean), 'mọi nút cảm ứng có biểu tượng SVG', JSON.stringify(bt));
    const nhay = await hop(p, '[data-nut="nhay"]');
    await p.mouse.move(nhay.x + nhay.w / 2, nhay.y + nhay.h / 2);
    await p.mouse.down();
    const an = await p.evaluate(() => ({ an: document.querySelector('[data-nut="nhay"]').classList.contains('an'), hoat: getComputedStyle(document.querySelector('[data-nut="nhay"] .nguoi')).animationName }));
    await p.mouse.up();
    kiem(an.an && an.hoat === 'bt-bat', 'chạm nút Nhảy: nút sáng + người bật lên', JSON.stringify(an));
    kiem(await p.evaluate(() => !document.querySelector('[data-nut="nhay"]').classList.contains('an')), 'nhả tay: hết hoạt ảnh');
    // Chỉnh dấu khoá chạy.
    await p.evaluate(() => { document.querySelector('#mo-chinh-nut').click(); });
    await p.waitForSelector('#chinh-nut-bang');
    const k0 = await hop(p, '[data-can-khoa]');
    await p.evaluate(() => { const o = document.querySelector('.cn-khoa-kc'); o.value = '3.2'; o.dispatchEvent(new Event('input')); const c = document.querySelector('.cn-khoa-co'); c.value = '1.4'; c.dispatchEvent(new Event('input')); });
    const k1 = await hop(p, '[data-can-khoa]');
    kiem(k1.y < k0.y - 20 && k1.w > k0.w * 1.2, 'kéo thanh: dấu khoá xa hơn + to hơn', JSON.stringify({ k0, k1 }));
    await chup(p, 'chinh-khoa');
    await p.click('.cn-luu');
    const luu = await p.evaluate(() => ({ kho: localStorage.getItem('ban-do-3d.khoa-chay'), kc: document.querySelector('[data-can]').dataset.khoaKc }));
    kiem(luu.kho?.includes('3.2') && luu.kc === '3.20', 'Lưu: nhớ khoảng cách / cỡ dấu khoá, cần đọc ngưỡng mới', JSON.stringify(luu));
    await p.keyboard.press('Escape');
    // Câu chào: thanh kéo thời gian.
    await p.evaluate(() => { const o = document.querySelector('#nv-bong-giay'); o.value = '9'; o.dispatchEvent(new Event('input')); });
    const cc = await p.evaluate(() => ({ kho: localStorage.getItem('ban-do-3d.bong-giay'), nhan: document.querySelector('#nv-bong-giay-nhan').textContent }));
    kiem(cc.kho === '9' && cc.nhan.includes('9'), 'thanh kéo thời gian câu chào (9 giây) nhớ', JSON.stringify(cc));
    await p.context().close();
  },
});
