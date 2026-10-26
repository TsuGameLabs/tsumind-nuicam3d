/**
 * H2 (26/10/2026) - BAY TỰ DO. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Chờ theo đồng hồ trò chơi.
 *   lap   - góc thứ nhất: lắp chong chóng KHÔNG chuyển sang thứ ba, mắt cúi nhìn tay (ảnh), kết thúc trả đúng hướng nhìn
 *   doCao - giữ C: hạ tới khoảng hở ~0,05 m (không tự đáp, thả phím vẫn lơ lửng); Space: lên lại; vòng ra-đa + mũi tên bám thân bay
 *           (mũi tên LUÔN hiện ở góc thứ ba khi trên không); lượt vẽ không tăng (vòng chiếu vào bề mặt, không lưới riêng)
 *   chamBay - 390x844 cảm ứng: nút ▲ / ▼ chỉ hiện khi bay, giữ ▼ hạ độ cao
 * ANH=<thư mục> lưu ảnh ngôi 1 / 3 + vòng ra-đa.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const quy = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const choTg = async (p, giay) => { const t0 = await p.evaluate(() => window.__tg); await p.waitForFunction((t) => window.__tg > t, t0 + giay, { timeout: 600000 }); };
const chup = async (p, ten) => { if (ANH) await p.screenshot({ path: `${ANH}/h2-${ten}.png`, timeout: 300000 }).catch(() => null); };
const chonMenu = async (p, nut, ma) => {
  await p.click(nut);
  const id = await p.getAttribute(nut, 'aria-controls');
  await p.click(`${id ? `#${id} ` : ''}[role="menuitemradio"][data-ma="${ma}"]:visible`);
};
const vaoBay = async (p) => {
  await chonMenu(p, '#doi-che-do', 'bay');
  await p.keyboard.press('KeyB'); // bỏ qua hoạt cảnh lắp
  await p.waitForFunction(() => window.__camera().cheDo === 'bay', null, { timeout: 600000 });
};

await chay({
  async lap() {
    console.log('LẮP CHONG CHÓNG - GÓC THỨ NHẤT');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { khung: { width: 1920, height: 1080 } });
    await p.waitForFunction(() => window.__lap !== undefined, null, { timeout: 120000 });
    await choTg(p, 1);
    await chonMenu(p, '#doi-camera', 'thu-nhat');
    await choTg(p, 1);
    const c0 = await p.evaluate(() => window.__camera());
    await chonMenu(p, '#doi-che-do', 'bay');
    const mau = [];
    for (const moc of [0.6, 2, 3.2]) {
      await p.waitForFunction((m) => { const l = window.__lap(); return !l || l.tl >= m; }, moc, { timeout: 600000 });
      const l = await p.evaluate(() => window.__lap());
      if (!l) break;
      mau.push(l);
      await chup(p, `lap-thu-nhat-${moc}`);
    }
    kiem(mau.length === 3 && mau.every((l) => l.goc === 'thu-nhat'), 'suốt hoạt cảnh VẪN góc thứ nhất (không chuyển thứ ba)', mau.map((l) => l.goc).join(' '));
    kiem(mau[1] && mau[1].matTron > 0.9 && mau[1].matNgang > 0.4, 'giữa hoạt cảnh: mắt cúi nhìn tay lắp trước ngực', mau[1] ? `${mau[1].matNgang.toFixed(2)} rad` : '-');
    const nhin = await p.evaluate(() => window.__thanBay()?.nhin.y ?? 0);
    await p.waitForFunction(() => window.__lap() === null, null, { timeout: 600000 });
    await choTg(p, 0.3);
    const c1 = await p.evaluate(() => window.__camera());
    kiem(c1.cheDo === 'bay' && c1.goc === 'thu-nhat', 'hết hoạt cảnh: bay, vẫn góc thứ nhất', `${c1.cheDo} ${c1.goc}`);
    kiem(Math.abs(quy(c1.xoay - c0.xoay)) < 0.05, 'hướng nhìn ngang giữ đúng lúc bấm', `${c0.xoay.toFixed(2)} -> ${c1.xoay.toFixed(2)}`);
    kiem(nhin < -0.2 || mau[1]?.matNgang > 0.4, 'mắt nhìn xuống được trong lúc lắp', nhin.toFixed(2));
    await p.context().close();
  },
  async doCao() {
    console.log('HẠ SÁT ĐẤT + VÒNG RA-ĐA + MŨI TÊN');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { khung: { width: 1920, height: 1080 } });
    await p.waitForFunction(() => window.__lap !== undefined, null, { timeout: 120000 });
    await choTg(p, 1);
    const ve0 = await p.evaluate(() => window.__do.luotVe);
    await vaoBay(p);
    await choTg(p, 2);
    const r0 = await p.evaluate(() => window.__raDa);
    kiem(r0 !== null && Math.abs(r0.y - r0.yDap - 1) < 0.25, 'cất cánh: lơ lửng ~1 m, vòng ra-đa bật', r0 ? `${(r0.y - r0.yDap).toFixed(2)} m` : 'tắt');
    await p.keyboard.down('KeyC'); await choTg(p, 2.5); await p.keyboard.up('KeyC');
    await choTg(p, 1);
    const r1 = await p.evaluate(() => ({ r: window.__raDa, cam: window.__camera() }));
    kiem(r1.cam.cheDo === 'bay', 'giữ C tới sát đất: KHÔNG tự đáp', r1.cam.cheDo);
    kiem(r1.r && r1.r.y - r1.r.yDap < 0.12 && r1.r.y - r1.r.yDap > 0.02, 'khoảng hở chân -> mặt ~0,05 m', r1.r ? `${(r1.r.y - r1.r.yDap).toFixed(3)} m` : '-');
    await chup(p, 'sat-dat-thu-ba');
    await p.keyboard.down('Space'); await choTg(p, 3); await p.keyboard.up('Space');
    await choTg(p, 0.5);
    const m = await p.evaluate(() => ({ mt: window.__muiTen(), than: window.__thanBay(), r: window.__raDa, ve: window.__do.luotVe }));
    const lech = Math.hypot(m.mt.p[0] - m.than.goc[0], m.mt.p[2] - m.than.goc[2]);
    kiem(lech < 0.05 && m.mt.p[1] > m.than.goc[1], 'mũi tên vàng bám thân người bay (trên đầu)', `lệch ngang ${lech.toFixed(3)} m`);
    kiem(m.mt.hien, 'trên không: mũi tên LUÔN hiện (camera gần)');
    kiem(m.r && m.r.y - m.r.yDap > 2, 'Space: lên lại', m.r ? `${(m.r.y - m.r.yDap).toFixed(2)} m` : '-');
    kiem(m.ve <= ve0 + 6, 'lượt vẽ không tăng đáng kể khi bật vòng', `${ve0} -> ${m.ve}`);
    await chup(p, 'ra-da-thu-ba');
    await chonMenu(p, '#doi-camera', 'thu-nhat');
    await choTg(p, 1);
    await chup(p, 'bay-thu-nhat');
    await p.context().close();
  },
  async chamBay() {
    console.log('CẢM ỨNG 390x844 - NÚT ▲ / ▼');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { khung: { width: 390, height: 844 }, camUng: true });
    await p.waitForFunction(() => window.__lap !== undefined, null, { timeout: 120000 });
    await choTg(p, 1);
    const an = await p.evaluate(() => getComputedStyle(document.getElementById('bay-len-xuong')).display);
    kiem(an === 'none', 'đi bộ: không có nút ▲ / ▼', an);
    await vaoBay(p);
    await choTg(p, 2);
    const hien = await p.evaluate(() => { const r = document.querySelector('[data-bay="xuong"]').getBoundingClientRect(); return { w: r.width, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    kiem(hien.w >= 44, 'bay: nút ▼ hiện, >= 44 px', `${hien.w}px`);
    const y0 = await p.evaluate(() => window.__raDa?.y ?? 0);
    const nut = p.locator('[data-bay="xuong"]');
    await nut.dispatchEvent('pointerdown', { pointerId: 7, isPrimary: true });
    await choTg(p, 0.6);
    await nut.dispatchEvent('pointerup', { pointerId: 7, isPrimary: true });
    const y1 = await p.evaluate(() => window.__raDa?.y ?? 0);
    kiem(y1 < y0 - 0.3, 'giữ ▼: hạ độ cao', `${y0.toFixed(2)} -> ${y1.toFixed(2)}`);
    await chup(p, 'cham-390x844');
    await p.context().close();
  },
});
