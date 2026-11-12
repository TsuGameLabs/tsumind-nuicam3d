/**
 * U3 (11/11/2026) - ĐIỀU KHIỂN CẢM ỨNG + LỖI ĐƠ. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Tên tệp có hậu tố
 * `-dieu-khien` vì `dot-u3.mjs` đã là bài thử của phase U3 CŨ (23/10, góc nhìn giữ hướng camera) - hai phase trùng mã, giữ cả hai.
 *   do     - (a) HAI kịch bản lỗi người dùng báo, giả lập cảm ứng CDP:
 *            1. gọi "Ô tô 7 chỗ" rồi vuốt cần điều khiển TRƯỚC khi xe tới -> không được nhảy sang lái giữa hoạt cảnh, camera vẫn
 *               xoay được, hết hoạt cảnh thì đang LÁI bình thường;
 *            2. khóa chạy (vuốt cần lên quá vành) rồi gọi xe -> khóa chạy TẮT, xe KHÔNG tự tăng tốc;
 *            3. đổi kiểu lái sang "Nút mũi tên + chân ga" giữa lúc đang giữ nút -> nhả sạch, xe không tự chạy.
 *   den    - (g) L bật / tắt, K cos / pha, J nháy pha 0,4 giây (sáng cả khi đèn tắt); cụm ba nút đèn trên màn cảm ứng.
 *   nut    - (b) (c) (d) (e): chữ dưới biểu tượng cách >= 6 px, độ đậm mặc định 0,55, mũi tên quay đúng hướng, cụm lái không tràn.
 *   khoa   - (f) khóa chạy: chạm-kéo xoay camera thì nhân vật vòng theo hướng camera.
 */
import { chay, kiem, moi, sanSang, vuot, moThe, ANH, DA_QUA_MAN_DAU } from './chung.mjs';

const VAO = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const KHO = { ...DA_QUA_MAN_DAU, 'ban-do-3d.tu-xoay': '0', 'ban-do-3d.hoat-canh-xe': '1' };
const lop = (p) => p.evaluate(() => [...document.getElementById('vung').classList]);
const do3 = (p) => p.evaluate(() => ({ pt: window.__do.pt, tuChay: window.__do.tuChay, toc: window.__do.toc ?? null, xoay: window.__dk.xoay, doc: window.__dk.doc, ngang: window.__dk.ngang }));
/** Chờ theo ĐỒNG HỒ TRÒ CHƠI (máy không card đồ hoạ 1-3 khung/giây). */
const choTg = (p, giay) => p.evaluate((g) => new Promise((ok) => {
  const t0 = window.__tg;
  const xem = () => (window.__tg - t0 >= g ? ok(window.__tg) : requestAnimationFrame(xem));
  xem();
}), giay);
const hop = (p, chon) => p.evaluate((c) => { const e = document.querySelector(c); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; }, chon);

export const nhom = {
  async do() {
    console.log('(a) HAI LỖI ĐƠ / TỰ TĂNG TỐC - GIẢ LẬP CẢM ỨNG');
    const p = await moi(VAO, { khung: { width: 820, height: 400 }, camUng: true, kho: KHO });
    await sanSang(p);
    const can = await hop(p, '[data-can]');
    kiem(Boolean(can), 'có cần điều khiển trên màn cảm ứng', JSON.stringify(can));
    const tam = can ? { x: can.x + can.w / 2, y: can.y + can.h / 2 } : { x: 60, y: 300 };

    // --- Kịch bản 1: gọi ô tô rồi vuốt cần TRƯỚC khi xe tới.
    await p.evaluate(() => window.__chonXe?.('o-to') ?? document.getElementById('doi-xe').click());
    await choTg(p, 0.3);
    let d = await do3(p);
    kiem((await lop(p)).includes('cho-xe'), 'gọi xe: vùng chơi vào trạng thái `cho-xe`', (await lop(p)).join(' '));
    kiem(d.pt === 'di-bo', 'đang chờ xe: VẪN đi bộ (không nhảy sang lái)', String(d.pt));
    const xoay0 = d.xoay;
    await vuot(p, tam.x, tam.y, 30, -10, 6);
    await choTg(p, 0.4);
    d = await do3(p);
    kiem(d.pt === 'di-bo', 'vuốt cần giữa hoạt cảnh: KHÔNG nhảy sang lái (lỗi đơ cũ)', String(d.pt));
    kiem(d.doc === 0 && d.ngang === 0, 'đầu vào bị CHẶN trong lúc chờ xe', `doc ${d.doc}, ngang ${d.ngang}`);
    // Camera vẫn xoay được: kéo trên cảnh.
    await vuot(p, 500, 200, 120, 0, 8);
    await choTg(p, 0.3);
    const d2 = await do3(p);
    kiem(Math.abs(d2.xoay - xoay0) > 0.05, 'camera VẪN xoay được trong hoạt cảnh (không đơ)', `${xoay0.toFixed(2)} -> ${d2.xoay.toFixed(2)}`);
    // Hết hoạt cảnh: đang lái bình thường.
    await choTg(p, 9);
    const d3 = await do3(p);
    kiem(d3.pt === 'o-to', 'xong hoạt cảnh: đang LÁI ô tô', String(d3.pt));
    kiem((await lop(p)).includes('dang-lai'), 'vùng chơi có lớp `dang-lai`');
    if (ANH) await p.screenshot({ path: `${ANH}/u3-goi-xe.png` });
    await p.context().close();

    // --- Kịch bản 2: KHOÁ CHẠY rồi gọi xe -> xe không tự tăng tốc.
    const q = await moi(VAO, { khung: { width: 820, height: 400 }, camUng: true, kho: KHO });
    await sanSang(q);
    const can2 = await hop(q, '[data-can]');
    const tam2 = { x: can2.x + can2.w / 2, y: can2.y + can2.h / 2 };
    // Vuốt THẲNG lên quá vành cần (ngưỡng 2,3 bán kính) rồi nhả -> khóa chạy.
    await vuot(q, tam2.x, tam2.y, 0, -can2.h * 1.5, 10);
    await choTg(q, 0.3);
    kiem((await do3(q)).tuChay === true, 'vuốt cần lên quá vành: BẬT khóa chạy tự động', String((await do3(q)).tuChay));
    await q.evaluate(() => window.__chonXe?.('o-to') ?? document.getElementById('doi-xe').click());
    await choTg(q, 0.5);
    kiem((await do3(q)).tuChay === false, 'gọi xe: khóa chạy TỰ TẮT (gốc lỗi xe tự tăng tốc)', String((await do3(q)).tuChay));
    await choTg(q, 9.5);
    const e3 = await do3(q);
    kiem(e3.pt === 'o-to', 'đã lên xe', String(e3.pt));
    kiem(e3.tuChay === false, 'đang lái: khóa chạy vẫn TẮT', String(e3.tuChay));
    await choTg(q, 3);
    const toc = await q.evaluate(() => Math.abs(window.__do.toc ?? 0));
    kiem(toc < 1.2, 'không chạm ga: xe ĐỨNG YÊN (không tự tăng tốc)', `${toc.toFixed(2)} m/s`);
    if (ANH) await q.screenshot({ path: `${ANH}/u3-khoa-chay.png` });

    // --- Kịch bản 3: đổi kiểu lái giữa lúc đang giữ nút ga.
    await q.evaluate(() => { document.getElementById('mo-cai-dat').click(); });
    await moThe(q, 'dieu-khien');
    await q.selectOption('#kieu-lai', 'nut');
    await q.evaluate(() => document.getElementById('dong-cai-dat').click());
    await choTg(q, 0.6);
    const ga = await hop(q, '.chan-ga');
    kiem(Boolean(ga), 'kiểu nút: có chân ga', JSON.stringify(ga));
    if (ga) {
      // Giữ ga rồi đổi phương tiện ngay -> `nhaHet` phải xóa tập nút đang giữ.
      const cdp = await q.context().newCDPSession(q);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: Math.round(ga.x + ga.w / 2), y: Math.round(ga.y + ga.h / 2), id: 1 }] });
      await choTg(q, 0.5);
      kiem((await do3(q)).doc > 0.5, 'giữ chân ga: có đầu vào tiến', String((await do3(q)).doc));
      await q.evaluate(() => document.getElementById('xuong-xe').click());
      await choTg(q, 0.6);
      const f = await do3(q);
      kiem(f.pt === 'di-bo', 'xuống xe được', String(f.pt));
      kiem(f.doc === 0 && f.ngang === 0, 'đổi trạng thái giữa lúc GIỮ nút: nhả sạch đầu vào', `doc ${f.doc}, ngang ${f.ngang}`);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    }
    await q.context().close();
  },

  async den() {
    console.log('(g) ĐÈN: L BẬT/TẮT, K COS/PHA, J PASSING');
    const p = await moi(VAO, { khung: { width: 900, height: 500 }, kho: { ...KHO, 'ban-do-3d.hoat-canh-xe': '0' } });
    await sanSang(p);
    await p.evaluate(() => window.__chonXe?.('o-to'));
    await choTg(p, 0.6);
    const den = () => p.evaluate(() => ({ che: window.__do.denCheDo ?? null, bat: window.__do.denBat ?? null, pha: window.__do.denPha ?? null, dem: window.__do.passingDem ?? 0 }));
    kiem((await den()).che === 'tat', 'mới lên xe: đèn TẮT', JSON.stringify(await den()));
    await p.keyboard.press('KeyL');
    await choTg(p, 0.3);
    kiem((await den()).che === 'cos', 'L: bật đèn về COS (như xe thật)', JSON.stringify(await den()));
    await p.keyboard.press('KeyK');
    await choTg(p, 0.3);
    kiem((await den()).che === 'pha', 'K: đổi sang PHA', JSON.stringify(await den()));
    await p.keyboard.press('KeyK');
    await choTg(p, 0.3);
    kiem((await den()).che === 'cos', 'K lần nữa: về COS', JSON.stringify(await den()));
    await p.keyboard.press('KeyL');
    await choTg(p, 0.3);
    kiem((await den()).che === 'tat', 'L: TẮT đèn ngay (không phải xoay vòng qua pha)', JSON.stringify(await den()));
    await p.keyboard.press('KeyK');
    await choTg(p, 0.3);
    kiem((await den()).che === 'tat', 'đèn tắt: K không đổi gì (nhắc bật trước)', JSON.stringify(await den()));
    // Passing: sáng pha ngay cả khi đèn tắt, hết 0,4 giây thì thôi. Máy 1-3 khung/giây không kịp BẮT một khung nháy, nên đo bằng
    // bộ đếm số khung ĐÃ vẽ nháy (`passingDem`) - đó mới là bằng chứng "người chơi thấy đèn nháy".
    // `window.__do` chỉ làm mới MỖI GIÂY (cùng khối với HUD) nên phải chờ qua một nhịp mới đọc được bộ đếm.
    const truoc = (await den()).dem;
    await p.keyboard.press('KeyJ');
    await choTg(p, 1.6);
    const sau = await den();
    kiem(sau.dem > truoc, 'J: ĐÃ vẽ nháy pha kể cả khi đèn đang tắt', `${truoc} -> ${sau.dem} khung`);
    kiem(sau.pha === false && sau.che === 'tat', 'hết 0,4 giây: thôi nháy, chế độ đèn KHÔNG đổi', JSON.stringify(sau));
    await choTg(p, 1.6);
    kiem((await den()).dem === sau.dem, 'không bấm gì nữa: không nháy thêm', `${sau.dem} khung`);
    await p.context().close();
    // Cụm ba nút đèn trên màn cảm ứng khi lái.
    const r = await moi(VAO, { khung: { width: 820, height: 400 }, camUng: true, kho: { ...KHO, 'ban-do-3d.hoat-canh-xe': '0' } });
    await sanSang(r);
    kiem(!(await r.isVisible('#den-xe-nut')), 'đi bộ: ẩn cụm nút đèn');
    await r.evaluate(() => window.__chonXe?.('o-to'));
    await choTg(r, 0.6);
    kiem(await r.isVisible('#den-xe-nut'), 'đang lái: HIỆN cụm ba nút đèn');
    const o = await hop(r, '#den-xe-nut');
    kiem(o && o.r <= 820 + 1 && o.b <= 400 + 1 && o.y >= -1, 'cụm nút đèn không tràn khỏi màn', JSON.stringify(o));
    await r.evaluate(() => document.querySelector('[data-den-nut="bat"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await choTg(r, 0.4);
    kiem((await r.evaluate(() => window.__do.denCheDo)) === 'cos', 'bấm nút Đèn: bật cos', String(await r.evaluate(() => window.__do.denCheDo)));
    await r.evaluate(() => document.querySelector('[data-den-nut="cos-pha"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await choTg(r, 0.4);
    kiem((await r.evaluate(() => window.__do.denCheDo)) === 'pha', 'bấm nút Cos/Pha: sang pha', String(await r.evaluate(() => window.__do.denCheDo)));
    kiem((await r.evaluate(() => document.querySelector('[data-den-nut="cos-pha"] .nhan-nut').textContent)) === 'Pha', 'nhãn nút đổi thành "Pha"');
    if (ANH) await r.screenshot({ path: `${ANH}/u3-den.png` });
    await r.context().close();
  },

  async nut() {
    console.log('(b) (c) (d) (e) NÚT CẢM ỨNG');
    const p = await moi(VAO, { khung: { width: 820, height: 400 }, camUng: true, kho: { ...KHO, 'ban-do-3d.hoat-canh-xe': '0' } });
    await sanSang(p);
    const kc = await p.evaluate(() => {
      const n = document.querySelector('[data-nut="chay"]');
      const bt = n?.querySelector('.bt-nut');
      const nh = n?.querySelector('.nhan-nut');
      if (!bt || !nh) return null;
      const [a, b] = [bt.getBoundingClientRect(), nh.getBoundingClientRect()];
      return { cach: b.top - a.bottom, co: Number.parseFloat(getComputedStyle(nh).fontSize) };
    });
    kiem(kc && kc.cach >= 6, '(b) chữ dưới biểu tượng cách >= 6 px', kc ? `${kc.cach.toFixed(1)} px, cỡ chữ ${kc.co.toFixed(1)} px` : 'thiếu');
    const mo = await p.evaluate(() => getComputedStyle(document.querySelector('[data-nut="chay"]')).opacity);
    kiem(Math.abs(Number(mo) - 0.55) < 0.01, '(c) độ đậm mặc định 0,55', mo);
    // (e) Kiểu lái nút: bốn mũi tên quay đúng hướng, cụm lái trong màn.
    await p.evaluate(() => window.__chonXe?.('o-to'));
    await choTg(p, 0.4);
    await p.evaluate(() => { document.getElementById('mo-cai-dat').click(); });
    await moThe(p, 'dieu-khien');
    await p.selectOption('#kieu-lai', 'nut');
    await p.evaluate(() => document.getElementById('dong-cai-dat').click());
    await choTg(p, 0.6);
    const quay = await p.evaluate(() => ['tien', 'trai', 'phai', 'lui'].map((t) => {
      const e = document.querySelector(`[data-lai="${t}"] .bt-mui`);
      return e ? getComputedStyle(e).transform : null;
    }));
    kiem(quay.every((x) => x && x !== 'none'), '(e) bốn mũi tên đều có phép quay', JSON.stringify(quay.map((x) => (x ?? '').slice(0, 24))));
    kiem(new Set(quay).size === 4, '(e) bốn hướng quay KHÁC nhau', String(new Set(quay).size));
    for (const sel of ['.ban-lai-trai', '.ban-lai-phai', '[data-nut="coi"]', '#den-xe-nut']) {
      const o = await hop(p, sel);
      kiem(o && o.x >= -1 && o.y >= -1 && o.r <= 821 && o.b <= 401, `cụm ${sel} không tràn khỏi màn`, JSON.stringify(o));
    }
    if (ANH) await p.screenshot({ path: `${ANH}/u3-nut-lai.png` });
    await p.context().close();
  },

  async khoa() {
    console.log('(f) KHOÁ CHẠY BÁM HƯỚNG CAMERA');
    const p = await moi(VAO, { khung: { width: 820, height: 400 }, camUng: true, kho: { ...KHO, 'ban-do-3d.hoat-canh-xe': '0' } });
    await sanSang(p);
    const can = await hop(p, '[data-can]');
    const tam = { x: can.x + can.w / 2, y: can.y + can.h / 2 };
    await vuot(p, tam.x, tam.y, 0, -can.h * 1.5, 10);
    await choTg(p, 0.4);
    kiem((await do3(p)).tuChay === true, 'bật khóa chạy', String((await do3(p)).tuChay));
    const t0 = await p.evaluate(() => { const q = window.__nv?.() ?? null; return { ...(q ?? {}), xoay: window.__dk.xoay }; });
    // Kéo xoay camera 90 độ rồi chạy tiếp: hướng ĐI phải bám camera (so hướng dịch chuyển thật).
    const a0 = await p.evaluate(() => ({ x: window.__vl.viTri().x, z: window.__vl.viTri().z, xoay: window.__dk.xoay }));
    await choTg(p, 1.2);
    const a1 = await p.evaluate(() => ({ x: window.__vl.viTri().x, z: window.__vl.viTri().z }));
    const gocDi = Math.atan2(-(a1.x - a0.x), -(a1.z - a0.z));
    const lech = Math.abs(Math.atan2(Math.sin(gocDi - a0.xoay), Math.cos(gocDi - a0.xoay)));
    kiem(Math.hypot(a1.x - a0.x, a1.z - a0.z) > 1, 'khóa chạy: nhân vật đang chạy', `${Math.hypot(a1.x - a0.x, a1.z - a0.z).toFixed(1)} m`);
    kiem(lech < 0.35, 'hướng đi bám hướng camera', `lệch ${(lech * 57.3).toFixed(1)} độ`);
    await vuot(p, 500, 120, 180, 0, 10);
    const b0 = await p.evaluate(() => ({ x: window.__vl.viTri().x, z: window.__vl.viTri().z, xoay: window.__dk.xoay }));
    kiem(Math.abs(Math.atan2(Math.sin(b0.xoay - a0.xoay), Math.cos(b0.xoay - a0.xoay))) > 0.4, 'đã kéo xoay camera', `${((b0.xoay - a0.xoay) * 57.3).toFixed(0)} độ`);
    await choTg(p, 1.4);
    const b1 = await p.evaluate(() => ({ x: window.__vl.viTri().x, z: window.__vl.viTri().z }));
    const gocDi2 = Math.atan2(-(b1.x - b0.x), -(b1.z - b0.z));
    const lech2 = Math.abs(Math.atan2(Math.sin(gocDi2 - b0.xoay), Math.cos(gocDi2 - b0.xoay)));
    kiem(Math.hypot(b1.x - b0.x, b1.z - b0.z) > 1, 'vẫn chạy sau khi xoay camera', `${Math.hypot(b1.x - b0.x, b1.z - b0.z).toFixed(1)} m`);
    kiem(lech2 < 0.4, 'hướng đi VÒNG THEO hướng camera mới', `lệch ${(lech2 * 57.3).toFixed(1)} độ`);
    kiem(Boolean(t0), 'đọc được trạng thái nhân vật');
    await p.context().close();
  },
};

await chay(nhom);
