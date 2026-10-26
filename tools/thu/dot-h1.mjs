/**
 * H1 (26/10/2026) - SỬA NHANH GIAO DIỆN TRÒ CHƠI. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Chờ theo đồng hồ trò chơi.
 *   manTai - 1920x1080: đáy khối màn tải cách đáy 10vh, hộp thông tin máy chữ >= 14px, nền đặc, không chồng khối; 390x844 giữ tâm 42%
 *   hud    - #nhan-thu lùi 10vw từ mép phải, hai dòng căn giữa; chip gợi ý đi bộ (bàn phím); thanh câu chào 10-30 giây
 *   bay    - đang bay mở "Nhân vật": vẫn bay, giữ độ cao, camera ra TRƯỚC MẶT; đóng hộp -> bay tiếp ở đúng độ cao; chip đổi sang bay,
 *            nút "?" tắt gợi ý (nhớ theo máy)
 * ANH=<thư mục> lưu ảnh 1920x1080 + 390x844.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const quy = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const choTg = async (p, giay) => { const t0 = await p.evaluate(() => window.__tg); await p.waitForFunction((t) => window.__tg > t, t0 + giay, { timeout: 600000 }); };
const chup = async (p, ten) => { if (ANH) await p.screenshot({ path: `${ANH}/h1-${ten}.png`, timeout: 300000 }).catch(() => null); };
const chonMenu = async (p, nut, ma) => {
  await p.click(nut);
  const id = await p.getAttribute(nut, 'aria-controls');
  await p.click(`${id ? `#${id} ` : ''}[role="menuitemradio"][data-ma="${ma}"]:visible`);
};
// Khối thông tin máy của thủy vân màn tải: div con trực tiếp của #tai, chữ bắt đầu "BẢN THỬ KỸ THUẬT".
const doManTai = () => {
  const khoi = document.querySelector('#tai .tai-khoi').getBoundingClientRect();
  const tt = [...document.querySelectorAll('#tai > div')].find((e) => e.textContent.startsWith('BẢN THỬ KỸ THUẬT'));
  const r = tt.getBoundingClientRect();
  const cs = getComputedStyle(tt);
  const chong = !(r.right <= khoi.left || r.left >= khoi.right || r.bottom <= khoi.top || r.top >= khoi.bottom);
  return { khoi: { top: khoi.top, bottom: khoi.bottom, cy: (khoi.top + khoi.bottom) / 2 }, co: parseFloat(cs.fontSize), nen: cs.backgroundColor, bong: cs.textShadow, rong: r.width, chong, h: innerHeight };
};

await chay({
  async manTai() {
    console.log('MÀN TẢI');
    for (const khung of [{ width: 1920, height: 1080 }, { width: 390, height: 844 }]) {
      const p = await moi('/tham-quan.html?dong=0', { khung, choGame: false });
      await p.waitForFunction(() => [...document.querySelectorAll('#tai > div')].some((e) => e.textContent.startsWith('BẢN THỬ KỸ THUẬT')), null, { timeout: 120000 });
      const m = await p.evaluate(doManTai);
      const ten = `${khung.width}x${khung.height}`;
      if (khung.width >= 900) kiem(Math.abs(m.h - m.khoi.bottom - m.h * 0.1) < 2, `${ten}: đáy khối cách đáy màn 10%`, `${(m.h - m.khoi.bottom).toFixed(1)}px`);
      else kiem(Math.abs(m.khoi.cy - m.h * 0.42) < 2, `${ten}: khổ hẹp giữ tâm 42%`, `${m.khoi.cy.toFixed(1)}px`);
      kiem(m.co >= 14, `${ten}: chữ hộp thông tin máy >= 14px`, `${m.co}px`);
      kiem(/0\.8\)$/.test(m.nen) && m.bong === 'none', `${ten}: nền đặc 0,8, không bóng chữ`, `${m.nen} / ${m.bong}`);
      kiem(!m.chong, `${ten}: hộp thông tin máy không chồng khối màn tải`, `rộng ${m.rong.toFixed(0)}px`);
      await chup(p, `tai-${ten}`);
      await p.context().close();
    }
  },
  async hud() {
    console.log('HUD');
    for (const khung of [{ width: 1920, height: 1080 }, { width: 390, height: 844 }]) {
      const p = await moi('/tham-quan.html?gio=10&dong=0', { khung });
      await choTg(p, 1);
      const ten = `${khung.width}x${khung.height}`;
      const n = await p.evaluate(() => {
        const e = document.getElementById('nhan-thu'); const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
        const chip = document.getElementById('chip-goi-y'); const g = document.getElementById('goi-y-tt').getBoundingClientRect();
        const chong = !(g.right <= r.left || g.left >= r.right || g.bottom <= r.top || g.top >= r.bottom);
        return { phai: innerWidth - r.right, vw: innerWidth, ai: cs.alignItems, ta: cs.textAlign, chip: chip.hidden ? null : chip.textContent, chong };
      });
      kiem(Math.abs(n.phai - n.vw * 0.1) < 2, `${ten}: #nhan-thu cách mép phải 10vw`, `${n.phai.toFixed(1)}px`);
      kiem(n.ai === 'center' && n.ta === 'center', `${ten}: hai dòng căn giữa`);
      kiem(Boolean(n.chip?.includes('Shift: chạy')), `${ten}: chip gợi ý đi bộ (bàn phím)`, n.chip ?? 'ẩn');
      kiem(!n.chong, `${ten}: chip gợi ý không chồng #nhan-thu`);
      await chup(p, `hud-${ten}`);
      if (khung.width > 1000) {
        const s = await p.evaluate(() => { const o = document.getElementById('nv-bong-giay'); return [o.min, o.max, o.step, o.value]; });
        kiem(s.join() === '10,30,1,10', 'thanh câu chào 10-30 giây, mặc định 10', s.join());
      }
      await p.context().close();
    }
  },
  async bay() {
    console.log('BAY + MỞ NHÂN VẬT');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { khung: { width: 1920, height: 1080 } });
    await p.waitForFunction(() => window.__lap !== undefined, null, { timeout: 120000 });
    await choTg(p, 1);
    await chonMenu(p, '#doi-che-do', 'bay');
    await p.keyboard.press('KeyB'); // bỏ qua hoạt cảnh lắp
    await p.waitForFunction(() => window.__camera().cheDo === 'bay', null, { timeout: 600000 });
    await p.keyboard.down('Space'); await choTg(p, 1.5); await p.keyboard.up('Space');
    await choTg(p, 0.5);
    const chipBay = await p.evaluate(() => document.getElementById('chip-goi-y').textContent);
    kiem(chipBay.includes('Space: lên') && chipBay.includes('C: xuống'), 'chip đổi sang gợi ý bay', chipBay);
    const y0 = await p.evaluate(() => window.__thanBay().goc[1]);
    await p.click('#mo-nhan-vat');
    await p.waitForFunction(() => window.__chuyen().mo && !window.__chuyen().dang, null, { timeout: 600000 });
    await choTg(p, 0.5);
    const m = await p.evaluate(() => ({ cam: window.__camera(), than: window.__thanBay() }));
    kiem(m.cam.cheDo === 'bay', 'mở hộp Nhân vật: VẪN bay (không rơi xuống đất)', m.cam.cheDo);
    kiem(Math.abs(m.than.goc[1] - y0) < 0.4, 'giữ độ cao trong lúc hộp mở', `${y0.toFixed(2)} -> ${m.than.goc[1].toFixed(2)}`);
    kiem(m.than.hien, 'nhân vật hiện trong khung xem');
    kiem(Math.abs(quy(m.cam.xoay - (m.cam.than + Math.PI))) < 0.15, 'camera ở TRƯỚC MẶT nhân vật', `${quy(m.cam.xoay - m.cam.than).toFixed(2)} rad`);
    const kc = Math.hypot(m.than.may[0] - m.than.goc[0], m.than.may[1] - m.than.goc[1], m.than.may[2] - m.than.goc[2]);
    kiem(kc < 12, 'camera quanh thân người bay (không quanh chỗ cất cánh)', `${kc.toFixed(1)} m`);
    await chup(p, 'bay-nhan-vat-1920x1080');
    await p.click('#xong-nhan-vat');
    await p.waitForFunction(() => !window.__chuyen().mo && !window.__chuyen().dang, null, { timeout: 600000 });
    await choTg(p, 0.5);
    const s = await p.evaluate(() => ({ cam: window.__camera(), y: window.__thanBay().goc[1] }));
    kiem(s.cam.cheDo === 'bay' && Math.abs(s.y - y0) < 0.4, 'đóng hộp: bay tiếp ở đúng độ cao', `${s.cam.cheDo} y=${s.y.toFixed(2)}`);
    await p.keyboard.down('KeyC'); await choTg(p, 0.6); await p.keyboard.up('KeyC');
    const yC = await p.evaluate(() => window.__thanBay().goc[1]);
    kiem(yC < s.y - 0.5, 'phím C: hạ độ cao khi bay', `${s.y.toFixed(2)} -> ${yC.toFixed(2)}`);
    await p.click('#nut-goi-y');
    const g = await p.evaluate(() => ({ an: document.getElementById('chip-goi-y').hidden, kho: localStorage.getItem('ban-do-3d.goi-y-thao-tac') }));
    kiem(g.an && JSON.parse(g.kho).bat === false, 'nút "?" tắt gợi ý và nhớ theo máy', g.kho);
    await p.context().close();
  },
});
