/**
 * THỬ G3 (kế hoạch nâng cấp toàn diện, 26/10/2026) - viền hộp + thanh cuộn. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 *   vienHop  - mở TỪNG hộp (danh sách tự sinh `dialog, [role=dialog], .menu` + `#nv-bang`) ở 390x844, 844x390, 1920x1080: dải viền
 *              trong suốt đủ dày (hộp có góc trang trí >= 15,5px, menu >= 4px), hộp có cắt nội dung (overflow khác visible) hoặc mọi
 *              phần tử con nằm trong vùng cuộn, không còn bóng `inset` (vẽ ở mép vùng cuộn - chữ đè lên), cuộn tới cuối vẫn đúng. ANH=<thư
 *              mục> lưu ảnh từng hộp để xem tay.
 *   studio   - quản trị / World Editor / Ranh giới dùng thanh cuộn của trò chơi (màu vàng `rgb(242 184 75 / 0.6)`).
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const KHUNG = [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1920, height: 1080 }];
const BO_QUA = new Set(['tao-nhan-vat']); // hộp phủ màn hình trong suốt - phần có viền là `#nv-bang` bên trong

// Đo một hộp đang hiện: dải viền (= vùng cuộn lùi vào so với mép ngoài), cắt nội dung, phần tử con lọt vào dải khi không cắt.
// Hiệu ứng mở hộp (scale 0,97) làm lệch getBoundingClientRect: kết thúc mọi hiệu ứng trước khi đo; dải viền đo bằng client* / offset*
// (không phụ thuộc transform).
const doHop = (sel) => {
  const h = document.querySelector(sel);
  for (const a of h.getAnimations({ subtree: true })) { try { a.finish(); } catch { a.cancel(); } }
  const cs = getComputedStyle(h);
  const r = h.getBoundingClientRect();
  const cuon = { l: r.left + h.clientLeft, t: r.top + h.clientTop, r: r.left + h.clientLeft + h.clientWidth, b: r.top + h.clientTop + h.clientHeight };
  const dai = Math.min(h.clientLeft, h.clientTop, h.offsetHeight - h.clientTop - h.clientHeight);
  const cat = cs.overflowY !== 'visible' || cs.overflowX !== 'visible';
  const ketQua = (cuoi) => {
    const lot = [];
    if (!cat) {
      for (const e of h.querySelectorAll('*')) {
        const q = e.getBoundingClientRect();
        if (!q.width || !q.height || getComputedStyle(e).position === 'fixed') continue;
        if (q.left < cuon.l - 0.5 || q.top < cuon.t - 0.5 || q.right > cuon.r + 0.5 || q.bottom > cuon.b + 0.5) lot.push(e.id || e.className || e.tagName);
      }
    }
    return { cuoi, lot: lot.slice(0, 4) };
  };
  const dau = ketQua(false);
  h.scrollTop = h.scrollHeight;
  const sau = ketQua(true);
  return { dai, cat, coInset: /inset/.test(cs.boxShadow), cuonDuoc: h.scrollHeight > h.clientHeight + 1, gutter: cs.scrollbarGutter, lot: [...dau.lot, ...sau.lot], rong: r.width, cao: r.height };
};

await chay({
  vienHop: async () => {
    console.log('VIỀN HỘP - DẢI VIỀN KHÔNG BỊ CHỮ CUỘN ĐÈ');
    for (const khung of KHUNG) {
      const p = await moi('/tham-quan.html?dong=0', { khung, choGame: false });
      await p.waitForFunction(() => window.__tg > 0, null, { timeout: 600000 });
      const ten = `${khung.width}x${khung.height}`;
      const ds = await p.evaluate(() => [...document.querySelectorAll('dialog, [role=dialog]')].map((d) => d.id).filter(Boolean));
      for (const id of ds) {
        if (BO_QUA.has(id)) continue;
        const mo = await p.evaluate((i) => { const d = document.getElementById(i); if (!(d instanceof HTMLDialogElement)) return false; d.showModal(); return true; }, id);
        if (!mo) continue;
        const m = await p.evaluate(doHop, `#${id}`);
        kiem(m.dai >= 15.5, `${ten} #${id}: dải viền ${m.dai.toFixed(1)}px chứa góc trang trí`);
        kiem(m.cat || m.lot.length === 0, `${ten} #${id}: nội dung không lọt vào dải viền`, m.lot.join(', '));
        kiem(!m.coInset, `${ten} #${id}: không còn bóng inset ở mép vùng cuộn`);
        kiem(m.gutter.startsWith('stable'), `${ten} #${id}: scrollbar-gutter stable`, m.cuonDuoc ? 'có cuộn' : '');
        if (ANH) await p.screenshot({ path: `${ANH}/g3-${ten}-${id}.png` });
        await p.evaluate((i) => document.getElementById(i).close(), id);
      }
      // Bảng nhân vật (bên trong hộp phủ màn hình).
      await p.evaluate(() => document.getElementById('tao-nhan-vat').showModal());
      const nv = await p.evaluate(doHop, '#nv-bang');
      kiem(nv.dai >= 15.5 && (nv.cat || nv.lot.length === 0) && !nv.coInset, `${ten} #nv-bang: dải viền ${nv.dai.toFixed(1)}px, không lọt`, [nv.coInset ? 'inset' : '', ...nv.lot].join(' '));
      if (ANH) await p.screenshot({ path: `${ANH}/g3-${ten}-nv-bang.png` });
      await p.evaluate(() => document.getElementById('tao-nhan-vat').close());
      // Menu nút (tạo bởi `menu.ts`): bấm nút mở đầu tiên đang hiện.
      const coMenu = await p.evaluate(() => {
        const b = [...document.querySelectorAll('[aria-haspopup=menu]')].find((x) => x.getBoundingClientRect().width > 0);
        if (!b) return false;
        b.click();
        return !!document.querySelector('.menu:not([hidden])');
      });
      if (coMenu) {
        const mn = await p.evaluate(doHop, '.menu:not([hidden])');
        kiem(mn.dai >= 4 && (mn.cat || mn.lot.length === 0) && !mn.coInset, `${ten} .menu: dải viền ${mn.dai.toFixed(1)}px, không lọt`, [mn.coInset ? 'inset' : '', ...mn.lot].join(' '));
        if (ANH) await p.screenshot({ path: `${ANH}/g3-${ten}-menu.png` });
      } else kiem(false, `${ten}: không mở được menu nào`);
      await p.context().close();
    }
  },
  studio: async () => {
    console.log('STUDIO - THANH CUỘN KIỂU TRÒ CHƠI');
    for (const trang of ['/quan-tri.html', '/studio.html', '/ranh-gioi.html']) {
      const p = await moi(trang, { choGame: false });
      await p.waitForLoadState('load');
      const mau = await p.evaluate(() => [getComputedStyle(document.documentElement).scrollbarColor, getComputedStyle(document.body.lastElementChild ?? document.body).scrollbarColor]);
      kiem(mau.every((m) => m.startsWith('rgba(242, 184, 75, 0.6)')), `${trang}: thanh cuộn vàng (html + phần tử con)`, mau.join(' | '));
      await p.context().close();
    }
  },
});
