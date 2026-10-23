/**
 * U5 (23/10/2026) - HOẠT CẢNH LẮP CHONG CHÓNG. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Chờ theo đồng hồ trò chơi.
 *   hoatCanh - bấm Bay tự do: hoạt cảnh chạy (camera bay vòng, mảnh trong tay -> gắn đầu), chụp 6 khung, kết thúc ĐÚNG hướng camera
 *              lúc bấm, rồi mới bay
 *   boQua    - bấm Bay rồi bấm W giữa chừng: lắp xong ngay và bay; Esc cũng bỏ qua
 *   thuNhat  - đang góc thứ nhất: hoạt cảnh tạm chuyển thứ ba, xong trở về thứ nhất
 *   huy      - đang lắp mà chọn xe: hủy sạch, không bay
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const quy = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const choTg = async (p, giay) => { const t0 = await p.evaluate(() => window.__tg); await p.waitForFunction((t) => window.__tg > t, t0 + giay, { timeout: 600000 }); };
const chonMenu = async (p, nut, ma) => {
  await p.click(nut);
  const id = await p.getAttribute(nut, 'aria-controls');
  await p.click(`${id ? `#${id} ` : ''}[role="menuitemradio"][data-ma="${ma}"]:visible`);
};
const mo = async () => {
  const p = await moi('/tham-quan.html?gio=10&dong=0', { khung: { width: 1100, height: 700 } });
  // Chong chóng nạp trễ: chờ có rồi mới bấm (chưa nạp thì trò chơi bay ngay, không hoạt cảnh).
  await p.waitForFunction(() => window.__lap !== undefined, null, { timeout: 120000 });
  await choTg(p, 1);
  return p;
};

await chay({
  async hoatCanh() {
    console.log('HOẠT CẢNH ĐẦY ĐỦ');
    const p = await mo();
    const c0 = await p.evaluate(() => window.__camera());
    await chonMenu(p, '#doi-che-do', 'bay');
    const l0 = await p.evaluate(() => window.__lap());
    kiem(l0 !== null && (await p.evaluate(() => window.__camera().cheDo)) === 'di-bo', 'bấm Bay: vào hoạt cảnh lắp, CHƯA bay');
    const khung = [];
    for (const moc of [0.5, 1.1, 1.9, 2.5, 3.1, 3.9]) {
      await p.waitForFunction((m) => { const l = window.__lap(); return !l || l.tl >= m; }, moc, { timeout: 600000 });
      const l = await p.evaluate(() => window.__lap());
      if (!l) break;
      khung.push(l);
      if (ANH) await p.screenshot({ path: `${ANH}/dot-u5-khung-${moc}.png` }).catch(() => null);
    }
    kiem(khung.length === 6, 'chụp đủ 6 khung hoạt cảnh', String(khung.length));
    kiem(khung.some((k) => !k.canhLap) && khung.some((k) => k.canhLap) && khung.at(-1)?.muGan, 'đủ pha: cánh rời -> lắp -> gắn lên đầu');
    kiem(khung.every((k, i) => i === 0 || k.camLech >= khung[i - 1].camLech) && khung.at(-1).camLech > 4, 'camera bay vòng (góc lệch tăng dần)', khung.map((k) => k.camLech.toFixed(2)).join(' '));
    await p.waitForFunction(() => window.__lap() === null, null, { timeout: 600000 });
    await choTg(p, 0.3);
    const c1 = await p.evaluate(() => window.__camera());
    kiem(c1.cheDo === 'bay', 'hết hoạt cảnh -> đang bay');
    kiem(Math.abs(quy(c1.xoay - c0.xoay)) < 0.05, 'kết thúc ĐÚNG hướng camera lúc bấm', `${c0.xoay.toFixed(2)} -> ${c1.xoay.toFixed(2)}`);
    await p.context().close();
  },
  async boQua() {
    console.log('BỎ QUA GIỮA CHỪNG');
    const p = await mo();
    await chonMenu(p, '#doi-che-do', 'bay');
    await p.waitForFunction(() => (window.__lap()?.tl ?? 0) > 1, null, { timeout: 600000 });
    await p.keyboard.down('KeyW'); await choTg(p, 0.2); await p.keyboard.up('KeyW');
    const c = await p.evaluate(() => ({ cam: window.__camera(), lap: window.__lap() }));
    kiem(c.lap === null && c.cam.cheDo === 'bay', 'phím W giữa chừng: lắp xong ngay và bay', c.cam.cheDo);
    await p.keyboard.press('KeyB'); await choTg(p, 1);
    await chonMenu(p, '#doi-che-do', 'bay');
    await p.waitForFunction(() => (window.__lap()?.tl ?? 0) > 0.5, null, { timeout: 600000 });
    await p.keyboard.press('Escape'); await choTg(p, 0.2);
    const e = await p.evaluate(() => ({ cam: window.__camera(), lap: window.__lap() }));
    kiem(e.lap === null && e.cam.cheDo === 'bay', 'Esc giữa chừng: lắp xong ngay và bay');
    await p.context().close();
  },
  async thuNhat() {
    console.log('ĐANG GÓC THỨ NHẤT');
    const p = await mo();
    await chonMenu(p, '#doi-camera', 'thu-nhat');
    await choTg(p, 1);
    await chonMenu(p, '#doi-che-do', 'bay');
    await p.waitForFunction(() => (window.__lap()?.tl ?? 0) > 0.8, null, { timeout: 600000 });
    kiem((await p.evaluate(() => window.__lap().goc)) === 'thu-ba', 'trong hoạt cảnh: tạm góc thứ ba');
    if (ANH) await p.screenshot({ path: `${ANH}/dot-u5-thu-nhat-tam-thu-ba.png` }).catch(() => null);
    await p.waitForFunction(() => window.__lap() === null, null, { timeout: 600000 });
    const c = await p.evaluate(() => window.__camera());
    kiem(c.goc === 'thu-nhat' && c.cheDo === 'bay', 'xong: trở về góc thứ nhất, đang bay', `${c.goc} ${c.cheDo}`);
    await p.context().close();
  },
  async huy() {
    console.log('ĐANG LẮP MÀ LÊN XE');
    const p = await mo();
    await chonMenu(p, '#doi-che-do', 'bay');
    await p.waitForFunction(() => (window.__lap()?.tl ?? 0) > 0.5, null, { timeout: 600000 });
    await chonMenu(p, '#doi-xe', 'xe-may');
    await choTg(p, 0.3);
    const c = await p.evaluate(() => ({ cam: window.__camera(), lap: window.__lap() }));
    kiem(c.lap === null && c.cam.cheDo === 'di-bo' && c.cam.pt === 'xe-may', 'chọn xe giữa chừng: hủy sạch, không bay, lên xe', `${c.cam.cheDo} ${c.cam.pt}`);
    await p.context().close();
  },
});
