/**
 * PHÉP THỬ TRÌNH DUYỆT - ĐỢT 2 ngày 13/10/2026, Phase 1: gõ dấu cách THẬT trong ô tìm địa danh, lăn chuột THẬT trên bảng thông tin
 * và trong hộp thoại, màn tải có phần trăm, giờ theo thiết bị, thu gọn bảng, nhãn mới. Cách chạy: đầu `chung.mjs`.
 */
import { ANH, GOC, br, chay, doLai, duLieu, kiem, moi, moThe } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const MAY_CHU = duLieu('ban-do-3d-public-phase-2.json');

await chay({
  async tim() {
    console.log('Ô TÌM ĐỊA DANH: dấu cách, không dấu');
    const p = await moi('/tham-quan.html', { kho: KHO, mayChu: MAY_CHU });
    await p.click('#mo-dich-chuyen');
    const tatCa = await p.locator('#dich-chuyen-ds li').count();
    const truoc = await doLai(p);
    await p.click('#tim-dia-danh');
    await p.keyboard.type('ubnd xa', { delay: 30 });
    const o = await p.inputValue('#tim-dia-danh');
    kiem(o === 'ubnd xa', 'gõ "ubnd xa" bằng bàn phím: ô nhận ĐỦ dấu cách', JSON.stringify(o));
    const ten = await p.locator('#dich-chuyen-ds li button:not(.sao)').allTextContents();
    kiem(ten.length > 0 && ten.length < tatCa && ten.every((x) => /ubnd/i.test(x.normalize('NFD').replace(/[̀-ͯ]/g, '')) || /UBND|Uỷ ban|Ủy ban/i.test(x)), 'kết quả lọc theo cả hai từ, không dấu', `${ten.length}/${tatCa}: ${ten.slice(0, 3).join(' | ')}`);
    await p.fill('#tim-dia-danh', '');
    await p.keyboard.type('xa ubnd', { delay: 30 });
    kiem((await p.locator('#dich-chuyen-ds li').count()) === ten.length, 'đảo thứ tự từ vẫn ra cùng kết quả');
    const sau = await doLai(p);
    kiem(Math.hypot(sau.x - truoc.x, sau.z - truoc.z) < 0.5 && Math.abs(sau.cao - truoc.cao) < 0.5, 'gõ chữ (có w a s d, dấu cách) không làm nhân vật đi / nhảy');
    if (ANH) await p.screenshot({ path: `${ANH}/dot2-p1-tim.png` });
    await p.context().close();
  },
  async cuon() {
    console.log('LĂN CHUỘT: bảng thông tin và hộp thoại cuộn được; trên cảnh vẫn thu phóng');
    const p = await moi('/tham-quan.html', { kho: KHO, mayChu: MAY_CHU, khung: { width: 1100, height: 520 } });
    // Hộp Cài đặt cao hơn khung nhìn 520 px -> có thanh cuộn.
    await p.click('#mo-cai-dat');
    const hop = await p.evaluate(() => { const h = document.querySelector('#cai-dat'); return { cuon: h.scrollHeight > h.clientHeight + 4, rong: h.getBoundingClientRect().width }; });
    kiem(hop.rong > 500, 'hộp Cài đặt rộng hơn (trước: 24rem = 336 px)', `${Math.round(hop.rong)} px`);
    if (hop.cuon) {
      const o = await p.locator('#cai-dat').boundingBox();
      await p.mouse.move(o.x + o.width / 2, o.y + o.height / 2);
      await p.mouse.wheel(0, 300);
      // Cuộn chạy ở khung hình kế tiếp - máy không card đồ hoạ chỉ 1-3 khung/giây nên CHỜ theo kết quả, không theo đồng hồ.
      const ok = await p.waitForFunction(() => document.querySelector('#cai-dat').scrollTop > 0, null, { timeout: 8000 }).then(() => true, () => false);
      kiem(ok, 'lăn chuột trong hộp Cài đặt: hộp cuộn');
    } else kiem(true, 'hộp Cài đặt vừa khung nhìn (không cần cuộn)');
    if (ANH) await p.screenshot({ path: `${ANH}/dot2-p1-cai-dat.png` });
    await p.click('#dong-cai-dat');
    // Bảng địa danh: ép nội dung dài để chắc chắn có thanh cuộn rồi lăn chuột thật.
    await p.evaluate(() => {
      const b = document.querySelector('#dia-danh'); b.hidden = false; b.classList.remove('gon');
      const m = document.querySelector('#dia-danh-mo-ta'); m.hidden = false; m.textContent = Array.from({ length: 60 }, (_, i) => `Dòng giới thiệu ${i + 1}`).join('\n');
    });
    const m = await p.locator('#dia-danh-mo-ta').boundingBox();
    await p.mouse.move(m.x + m.width / 2, m.y + m.height / 2);
    const kcTruoc = await p.evaluate(() => window.__do.may);
    await p.mouse.wheel(0, 240);
    const ok2 = await p.waitForFunction(() => document.querySelector('#dia-danh-mo-ta').scrollTop > 0, null, { timeout: 8000 }).then(() => true, () => false);
    kiem(ok2, 'lăn chuột trên đoạn giới thiệu: thanh cuộn chạy theo');
    // Trên cảnh: lăn chuột vẫn thu phóng camera.
    await p.evaluate(() => { document.querySelector('#dia-danh').hidden = true; });
    await p.mouse.move(550, 200);
    for (let i = 0; i < 6; i += 1) await p.mouse.wheel(0, 200);
    const d1 = await doLai(p);
    kiem(JSON.stringify(d1.may) !== JSON.stringify(kcTruoc), 'lăn chuột trên cảnh vẫn thu phóng camera', `${kcTruoc} -> ${d1.may}`);
    await p.context().close();
  },
  async bang() {
    console.log('BẢNG THÔNG TIN: thu gọn / mở lại, nhớ qua lần nạp lại');
    const p = await moi('/tham-quan.html', { kho: KHO, mayChu: MAY_CHU });
    await p.waitForFunction(() => !document.querySelector('#dia-danh').hidden, null, { timeout: 60000 });
    const cao0 = (await p.locator('#dia-danh').boundingBox()).height;
    await p.click('#dd-thu-gon');
    const gon = await p.evaluate(() => ({ lop: document.querySelector('#dia-danh').classList.contains('gon'), mo: document.querySelector('#dd-thu-gon').getAttribute('aria-expanded'), than: getComputedStyle(document.querySelector('#dia-danh-than')).display, ten: document.querySelector('#dia-danh-ten').textContent }));
    const cao1 = (await p.locator('#dia-danh').boundingBox()).height;
    kiem(gon.lop && gon.mo === 'false' && gon.than === 'none' && gon.ten.length > 0 && cao1 < cao0 * 0.6, 'bấm thu gọn: chỉ còn dòng tên', `${Math.round(cao0)} -> ${Math.round(cao1)} px, "${gon.ten}"`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot2-p1-bang-gon.png` });
    await p.reload();
    await p.waitForFunction(() => window.__do && !document.querySelector('#dia-danh').hidden, null, { timeout: 180000 });
    kiem(await p.evaluate(() => document.querySelector('#dia-danh').classList.contains('gon')), 'nạp lại trang: bảng vẫn thu gọn');
    await p.click('#dd-thu-gon');
    kiem(await p.evaluate(() => !document.querySelector('#dia-danh').classList.contains('gon') && document.querySelector('#dd-thu-gon').getAttribute('aria-expanded') === 'true'), 'bấm lại: bảng mở');
    await p.context().close();
  },
  async gio() {
    console.log('GIỜ TRONG NGÀY: theo thiết bị, kéo tay, tự trôi');
    const p = await moi('/tham-quan.html', { kho: KHO, mayChu: MAY_CHU });
    const d0 = await doLai(p);
    const may = await p.evaluate(() => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; });
    kiem(d0.cheDoGio === 'thiet-bi' && Math.abs(d0.gio - may) < 0.1, 'mặc định: giờ trong trò chơi = giờ của thiết bị', `trò chơi ${d0.gio.toFixed(2)}, máy ${may.toFixed(2)}`);
    await p.click('#mo-cai-dat');
    kiem(await p.isChecked('#gio-thiet-bi') && !(await p.isChecked('#gio-tu-chay')), 'ô "Theo giờ của thiết bị" đang tích, "tự trôi" không');
    await p.evaluate(() => { const g = document.querySelector('#gio'); g.value = '19'; g.dispatchEvent(new Event('input')); });
    const d1 = await doLai(p);
    const d2 = await doLai(p);
    kiem(d1.cheDoGio === 'co-dinh' && d1.gio === 19 && d2.gio === 19 && !(await p.isChecked('#gio-thiet-bi')), 'kéo thanh tới 19:00: giờ ĐỨNG ở 19:00, hai ô tích tắt');
    await moThe(p, 'the-gioi');
    await p.check('#gio-tu-chay');
    const d3 = await doLai(p);
    const d4 = await doLai(p);
    kiem(d3.cheDoGio === 'tu-troi' && d4.gio > d3.gio, 'tích "Thời gian tự trôi": giờ chạy tiếp từ chỗ đang đứng', `${d3.gio.toFixed(3)} -> ${d4.gio.toFixed(3)}`);
    await p.check('#gio-thiet-bi');
    const d5 = await doLai(p);
    kiem(d5.cheDoGio === 'thiet-bi' && Math.abs(d5.gio - may) < 0.2 && !(await p.isChecked('#gio-tu-chay')), 'tích lại "Theo giờ của thiết bị": về giờ thật, ô tự trôi tắt');
    await p.context().close();
    const q = await moi('/tham-quan.html?gio=6.5', { kho: KHO, mayChu: MAY_CHU });
    const e = await doLai(q);
    kiem(e.gio === 6.5 && e.cheDoGio === 'co-dinh', '?gio=6.5 ép giờ (cho phép thử và ảnh tài liệu)');
    await q.context().close();
  },
  async tai() {
    console.log('MÀN TẢI: chữ luân phiên, phần trăm tăng dần tới 100, nhãn mới');
    const ctx = await br.newContext({ viewport: { width: 1100, height: 700 } });
    await ctx.addInitScript((k) => { for (const [a, b] of Object.entries(k)) localStorage.setItem(a, b); }, KHO);
    const p = await ctx.newPage();
    await p.route('**/api/ban-do-3d/public*', (r) => r.fulfill({ path: MAY_CHU, contentType: 'application/json' }));
    // Ghi lại mọi giá trị của chữ + phần trăm trong lúc tải.
    await p.addInitScript(() => {
      window.__tai = { chu: new Set(), pt: [] };
      const xem = () => {
        const c = document.querySelector('#tai-chu'); const s = document.querySelector('#tai-pt');
        if (c?.getAttribute('aria-label')) window.__tai.chu.add(c.getAttribute('aria-label'));
        if (s) { const n = Number.parseInt(s.textContent, 10); if (window.__tai.pt.at(-1) !== n) window.__tai.pt.push(n); }
        if (!document.querySelector('#tai')?.hidden) requestAnimationFrame(xem);
      };
      document.addEventListener('DOMContentLoaded', xem);
    });
    await p.goto(`${GOC}/tham-quan.html`);
    await p.waitForFunction(() => document.querySelector('#tai').hidden, null, { timeout: 180000 });
    const t = await p.evaluate(() => ({ chu: [...window.__tai.chu], pt: window.__tai.pt, song: document.querySelectorAll('#tai-chu span').length, nhan: document.querySelector('#nhan-thu').textContent }));
    kiem(t.chu.includes('Đang tải tài nguyên...') && t.chu.includes('Đang khởi động...'), 'chữ màn tải: có "Đang tải tài nguyên..." và "Đang khởi động..."', t.chu.join(' | '));
    kiem(!t.chu.some((c) => /vật lý/.test(c)), 'không còn "Đang khởi động vật lý..."');
    const tang = t.pt.every((v, i) => i === 0 || v >= t.pt[i - 1]);
    kiem(tang && t.pt.at(-1) === 100 && t.pt.some((v) => v > 0 && v < 100), 'phần trăm chỉ tăng, có giá trị giữa chừng, kết thúc ở 100', t.pt.join(' '));
    kiem(t.song > 5, 'chữ tách từng chữ cái để gợn sóng', `${t.song} chữ`);
    kiem(t.nhan === 'BẢN THỬ KỸ THUẬT (đang phát triển)', 'nhãn bản thử mới', t.nhan);
    await p.click('#doi-xe');
    kiem((await p.locator('.menu:not([hidden]) .menu-td').textContent()) === 'Chọn phương tiện', 'menu phương tiện có tiêu đề "Chọn phương tiện"');
    if (ANH) await p.screenshot({ path: `${ANH}/dot2-p1-menu-xe.png` });
    await ctx.close();
    // Ảnh màn tải: chặn một tệp mô hình để màn tải đứng lại.
    if (ANH) {
      const c2 = await br.newContext({ viewport: { width: 1100, height: 700 } });
      const q = await c2.newPage();
      await q.route('**/models/tru-so.glb', () => { /* treo */ });
      await q.goto(`${GOC}/tham-quan.html`).catch(() => {});
      await q.waitForTimeout(6000);
      await q.screenshot({ path: `${ANH}/dot2-p1-man-tai.png` });
      await c2.close();
    }
  },
});
