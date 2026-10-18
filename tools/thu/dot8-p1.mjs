/**
 * ĐỢT 8 P1 - phép thử trình duyệt (giao diện trò chơi A). Cách chạy: đầu tệp `chung.mjs` (dev server :3010). Tham số = tên nhóm.
 *  - nhan:    nhãn "BẢN THỬ KỸ THUẬT" ở góc dưới phải, không nền; tên địa danh ở GIỮA PHÍA TRÊN, "Xem chi tiết" mở hộp + Đóng.
 *  - chao:    chọn "Đẹp quá!" -> bong bóng của mình hiện NGAY (khung kế tiếp), trên đầu, giữa màn hình theo chiều ngang.
 *  - nhanVat: thẻ "Câu chào" có xem trước + 5 kiểu + 7 màu, chọn màu thì lưu; trên điện thoại mọi thẻ đều trong khung (không bị che).
 *  - caiDat:  điện thoại nằm ngang: thẻ Cài đặt hiện đủ chữ (không chỉ biểu tượng).
 */
import { chay, kiem, moi, ANH, duLieu } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}', 'ban-do-3d.hoat-canh-xe': '0' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const hop = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { x: r.x, y: r.y, w: r.width, h: r.height, nen: cs.backgroundColor, vien: cs.borderTopWidth, an: e.hidden || cs.display === 'none' }; }, sel);
const diToi = async (p, ten) => {
  await p.click('#mo-dich-chuyen');
  await p.fill('#tim-dia-danh', ten);
  await p.waitForTimeout(200);
  return p.evaluate(() => { const b = document.querySelector('#dich-chuyen-ds li button'); b?.click(); return b?.textContent ?? null; });
};

await chay({
  async nhan() {
    console.log('NHÃN BẢN THỬ + TÊN ĐỊA DANH GIỮA PHÍA TRÊN');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, mayChu: duLieu('ban-do-3d-public-phase-2.json'), khung: { width: 1280, height: 720 } });
    const n = await hop(p, '#nhan-thu');
    kiem(n && !n.an && n.x + n.w > 1280 - 40 && n.y + n.h > 720 - 30, 'nhãn ở góc dưới phải', JSON.stringify(n && [Math.round(n.x), Math.round(n.y)]));
    kiem(n && n.nen === 'rgba(0, 0, 0, 0)', 'nhãn không có màu nền', n?.nen);
    kiem(await p.textContent('#nhan-thu') === 'BẢN THỬ KỸ THUẬT', 'chữ "BẢN THỬ KỸ THUẬT"');
    const den = await diToi(p, 'Đảng ủy');
    kiem(Boolean(den), 'dịch chuyển tới trụ sở', den ?? '');
    await p.waitForFunction(() => !document.querySelector('#dia-danh').hidden, null, { timeout: 120000 });
    const d = await hop(p, '#dia-danh');
    kiem(Math.abs(d.x + d.w / 2 - 640) < 60 && d.y < 200, 'tên địa danh ở giữa phía trên', `tâm x ${Math.round(d.x + d.w / 2)}, y ${Math.round(d.y)}`);
    kiem(d.nen === 'rgba(0, 0, 0, 0)' && d.vien === '0px', 'không nền, không viền', `${d.nen} / ${d.vien}`);
    await choTg(p, 2);
    if (ANH) await p.screenshot({ path: `${ANH}/dot8-p1-ten-dia-danh.png` });
    await p.click('#dd-xem');
    const ct = await p.evaluate(() => ({ mo: document.querySelector('#dd-chi-tiet').open, ten: document.querySelector('#dd-ct-ten').textContent, donVi: document.querySelectorAll('#dia-danh-don-vi li').length }));
    kiem(ct.mo && ct.ten.length > 3, '"Xem chi tiết" mở hộp nổi có tên', ct.ten);
    kiem(ct.donVi > 0, 'hộp có danh sách cơ quan, đơn vị', String(ct.donVi));
    if (ANH) await p.screenshot({ path: `${ANH}/dot8-p1-chi-tiet.png` });
    await p.click('#dong-dd-chi-tiet');
    kiem(!(await p.evaluate(() => document.querySelector('#dd-chi-tiet').open)), 'nút Đóng đóng hộp');
    await p.context().close();
  },

  async chao() {
    console.log('CÂU CHÀO: bong bóng hiện ngay trên đầu');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 1280, height: 720 } });
    await p.click('#cau-mau');
    await p.waitForTimeout(150);
    const ok = await p.evaluate(() => { const b = [...document.querySelectorAll('#cau-mau ~ * [role="menuitemradio"], .menu [role="menuitemradio"]')].find((x) => x.textContent.trim() === 'Đẹp quá!'); b?.click(); return Boolean(b); });
    kiem(ok, 'chọn được "Đẹp quá!"');
    const b0 = await p.evaluate(() => window.__bongToi());
    kiem(Boolean(b0), 'bong bóng có ngay sau cú bấm (không chờ phòng chơi)');
    // Bong bóng sống theo GIỜ THẬT (~3,5 giây) - máy thử 1-3 khung/giây: đo ở khung KẾ TIẾP, không chờ theo đồng hồ trò chơi.
    await p.evaluate(() => new Promise((r) => { const t0 = window.__tg; const f = () => (window.__tg !== t0 ? r() : requestAnimationFrame(f)); f(); }));
    await p.waitForTimeout(250);
    const b = await p.evaluate(() => window.__bongToi());
    kiem(b && b.y - b.chan > 1.6, 'bong bóng nằm trên đầu', b ? JSON.stringify(b) + ' ' + `${(b.y - b.chan).toFixed(2)} m trên chân` : '');
    kiem(b && b.mo > 0.8, 'đã hiện rõ', b ? b.mo.toFixed(2) : '');
    kiem(b && Math.abs(b.man[0] - 0.5) < 0.2 && b.man[1] > 0 && b.man[1] < 0.6, 'trong khung nhìn, phía trên giữa', b ? b.man.map((x) => x.toFixed(2)).join(', ') : '');
    if (ANH) await p.screenshot({ path: `${ANH}/dot8-p1-bong-bong.png` });
    await choTg(p, 8);
    kiem(!(await p.evaluate(() => window.__bongToi())), 'tự tắt sau vài giây');
    await p.context().close();
  },

  async nhanVat() {
    console.log('MODAL NHÂN VẬT: thẻ Câu chào + điện thoại không che thẻ');
    for (const [ten, khung, camUng] of [['máy tính', { width: 1440, height: 810 }, false], ['điện thoại ngang', { width: 780, height: 360 }, true]]) {
      const p = await moi('/tham-quan.html?gio=10&dong=0&xoay=0', { kho: KHO, khung, camUng });
      await p.click('#mo-nhan-vat');
      await p.waitForFunction(() => document.querySelector('#tao-nhan-vat').open, null, { timeout: 120000 });
      const the = await p.evaluate(() => { const b = document.querySelector('#nv-bang').getBoundingClientRect(); return [...document.querySelectorAll('#nv-the button')].map((x) => { const r = x.getBoundingClientRect(); return { t: x.textContent, trong: r.left >= b.left - 1 && r.right <= b.right + 1 && r.width > 0 }; }); });
      kiem(the.length === 7 && the.every((x) => x.trong), `${ten}: đủ 7 thẻ, thẻ nào cũng nằm trong bảng`, the.filter((x) => !x.trong).map((x) => x.t).join(', ') || 'ok');
      if (ten === 'máy tính') {
        const w = await p.evaluate(() => document.querySelector('#nv-bang').getBoundingClientRect().width);
        kiem(w >= 540, 'máy tính: bảng rộng hơn (>= 540 px)', `${Math.round(w)} px`);
        await p.click('#nv-the-cau-chao');
        const c = await p.evaluate(() => ({ xem: Boolean(document.querySelector('#nv-bong-xem canvas')), kieu: document.querySelectorAll('#nv-bong-kieu button').length, mau: document.querySelectorAll('#nv-bong-mau button').length }));
        kiem(c.xem && c.kieu === 5 && c.mau === 7, 'thẻ Câu chào: xem trước + 5 kiểu + 7 màu', JSON.stringify(c));
        await p.click('#nv-bong-kieu button:nth-child(3)');
        await p.click('#nv-bong-mau button:nth-child(2)');
        const luu = await p.evaluate(() => localStorage.getItem('ban-do-3d.bong-bong'));
        kiem(luu === '{"kieu":"trong-dong","mau":1}', 'lựa chọn được lưu', luu ?? '');
      }
      if (ANH) await p.screenshot({ path: `${ANH}/dot8-p1-nhan-vat-${camUng ? 'dt' : 'pc'}.png` });
      await p.context().close();
    }
  },

  async caiDat() {
    console.log('CÀI ĐẶT TRÊN ĐIỆN THOẠI: thẻ hiện đủ chữ');
    const p = await moi('/tham-quan.html?gio=10&dong=0&xoay=0', { kho: KHO, khung: { width: 780, height: 360 }, camUng: true });
    await p.click('#mo-cai-dat');
    const nhan = await p.evaluate(() => [...document.querySelectorAll('.cd-the [role="tab"] .nhan')].map((x) => { const r = x.getBoundingClientRect(); return { t: x.textContent, w: r.width }; }));
    kiem(nhan.length === 8 && nhan.every((x) => x.w > 20), 'cả 8 thẻ hiện chữ', nhan.filter((x) => x.w <= 20).map((x) => x.t).join(', ') || 'ok');
    if (ANH) await p.screenshot({ path: `${ANH}/dot8-p1-cai-dat-dt.png` });
    await p.context().close();
    const q = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 1280, height: 720 } });
    await q.click('#mo-cai-dat');
    const w = await q.evaluate(() => [...document.querySelectorAll('.cd-the [role="tab"] .nhan')].every((x) => x.getBoundingClientRect().width > 20));
    kiem(w, 'máy tính: thẻ vẫn hiện chữ');
    if (ANH) { await q.waitForTimeout(400); await q.screenshot({ path: `${ANH}/dot8-p1-cai-dat-pc.png` }); }
    await q.context().close();
  },
});
