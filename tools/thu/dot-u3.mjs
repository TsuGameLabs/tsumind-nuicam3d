/**
 * U3 (23/10/2026) - GÓC NHÌN GIỮ HƯỚNG CAMERA + BAY KHI TRÊN XE. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 * Tình huống mẫu (kế hoạch U mục 2): nhân vật nhìn BẮC, KÉO CHUỘT TRÁI thật đưa camera ra TRƯỚC MẶT (camera nhìn NAM), bấm Thứ nhất /
 * Bay ở menu -> màn hình vẫn nhìn NAM, thân xoay MƯỢT về NAM; về thứ ba và đi tiếp 1 giây không bật lại hướng cũ.
 * Đo bằng `window.__camera()` (hướng camera THẬT từ ma trận, `dk.xoay`, hướng thân, hướng hình). Chờ theo đồng hồ trò chơi `__tg`.
 *   thuNhat - thứ ba trước mặt -> Thứ nhất -> về Thứ ba -> đi tiếp
 *   bay     - thứ ba trước mặt -> Bay tự do -> Đi bộ
 *   xe      - đang trên xe: nút menu / phím B -> thông báo + nút "Chuyển sang Đi bộ", không bay, không tự xuống xe
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const quy = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lech = (a, b) => Math.abs(quy(a - b));
const doc = (p) => p.evaluate(() => window.__camera());
const choTg = async (p, giay) => { const t0 = await p.evaluate(() => window.__tg); await p.waitForFunction((t) => window.__tg > t, t0 + giay, { timeout: 600000 }); };
const choYen = async (p) => { await p.waitForFunction(() => !window.__camera().chuyen, null, { timeout: 600000 }); await choTg(p, 0.4); };
const f = (c) => `nhìn ${c.nhin.toFixed(2)} xoay ${c.xoay.toFixed(2)} thân ${c.than.toFixed(2)} hình ${c.hinh?.toFixed(2)}`;
// Menu là `ul` riêng (id `menu-N`) nút trỏ tới bằng `aria-controls`; nhiều menu có cùng `data-ma` -> chọn đúng menu của nút.
const chonMenu = async (p, nut, ma) => {
  await p.click(nut);
  const id = await p.getAttribute(nut, 'aria-controls');
  await p.click(`${id ? `#${id} ` : ''}[role="menuitemradio"][data-ma="${ma}"]:visible`);
};

/** Đứng giữa đường tỉnh 948, quay mặt BẮC (h = 0), kéo chuột trái thật cho camera ra trước mặt. */
const datTinhHuong = async (p) => {
  const q = await p.evaluate(() => window.__raDuong());
  await p.evaluate((q) => window.__q3.den(q.x, q.z, 0), q);
  await choYen(p);
  const c0 = await doc(p);
  // `dk.xoay -= dx * 0.005` (dieu-khien.ts): pi rad = 628 px.
  await p.mouse.move(300, 420);
  await p.mouse.down();
  for (let i = 1; i <= 20; i += 1) await p.mouse.move(300 + (628 * i) / 20, 420);
  await p.mouse.up();
  await choTg(p, 0.5);
  const c = await doc(p);
  kiem(lech(c.nhin, c0.than + Math.PI) < 0.25, 'kéo chuột: camera ra trước mặt (nhìn ngược hướng thân)', f(c));
  return c;
};

await chay({
  async thuNhat() {
    console.log('THỨ BA TRƯỚC MẶT -> THỨ NHẤT -> THỨ BA -> ĐI TIẾP');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { khung: { width: 1366, height: 768 } });
    const a = await datTinhHuong(p);
    await chonMenu(p, '#doi-camera', 'thu-nhat');
    await choYen(p);
    const b0 = await doc(p);
    kiem(lech(b0.nhin, a.nhin) < 0.2, 'Thứ nhất: màn hình GIỮ hướng camera lúc bấm', `${f(a)} -> ${f(b0)}`);
    await choTg(p, 1.2);
    const b = await doc(p);
    kiem(lech(b.nhin, a.nhin) < 0.2 && lech(b.than, a.nhin) < 0.2 && lech(b.hinh, a.nhin) < 0.2, 'Thứ nhất: thân + hình xoay về hướng camera', f(b));
    if (ANH) await p.screenshot({ path: `${ANH}/dot-u3-thu-nhat.png` }).catch(() => null);
    await chonMenu(p, '#doi-camera', 'thu-ba');
    await choYen(p);
    const c = await doc(p);
    kiem(lech(c.nhin, a.nhin) < 0.2 && lech(c.than, a.nhin) < 0.2, 'về Thứ ba: không bật lại hướng cũ', f(c));
    await p.keyboard.down('KeyW'); await choTg(p, 1); await p.keyboard.up('KeyW');
    await choTg(p, 0.3);
    const d = await doc(p);
    kiem(lech(d.nhin, a.nhin) < 0.25 && lech(d.than, a.nhin) < 0.25, 'đi tiếp 1 giây: vẫn hướng camera', f(d));
    await p.context().close();
  },

  async bay() {
    console.log('THỨ BA TRƯỚC MẶT -> BAY TỰ DO -> ĐI BỘ');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { khung: { width: 1366, height: 768 } });
    const a = await datTinhHuong(p);
    await chonMenu(p, '#doi-che-do', 'bay');
    await choYen(p);
    const b0 = await doc(p);
    kiem(b0.cheDo === 'bay' && lech(b0.nhin, a.nhin) < 0.2, 'Bay: màn hình GIỮ hướng camera lúc bấm', `${f(a)} -> ${f(b0)}`);
    await choTg(p, 1.2);
    const b = await doc(p);
    kiem(lech(b.hinh, a.nhin) < 0.25 && lech(b.than, a.nhin) < 0.25, 'Bay: thân + hình quay về hướng camera', f(b));
    await p.keyboard.press('KeyB'); // thôi bay (thả dù nếu cao - ở đây 1 m nên đặt thẳng xuống)
    await choYen(p); await choTg(p, 1);
    const c = await doc(p);
    kiem(c.cheDo === 'di-bo' && lech(c.nhin, a.nhin) < 0.3 && lech(c.than, a.nhin) < 0.3, 'thôi bay: không bật lại hướng cũ', f(c));
    await p.context().close();
  },

  async xe() {
    console.log('ĐANG TRÊN XE BẤM BAY TỰ DO');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { khung: { width: 1366, height: 768 } });
    const q = await p.evaluate(() => window.__raDuong());
    await p.evaluate((q) => { window.__q3.den(q.x, q.z, 0); window.__q3.xe('xe-may'); }, q);
    await choTg(p, 0.5);
    await chonMenu(p, '#doi-che-do', 'bay');
    await choTg(p, 0.3);
    const thong = () => p.evaluate(() => { const t = document.querySelector('#loi-bay-xe'); return t && !t.hidden ? { chu: t.textContent, nut: Boolean(t.querySelector('button')) } : null; });
    const c = await doc(p);
    const t1 = await thong();
    kiem(c.cheDo === 'di-bo' && c.pt === 'xe-may', 'menu Bay trên xe: không bay, không tự xuống xe', `${c.cheDo} ${c.pt}`);
    kiem(Boolean(t1?.chu.includes('Bạn đang đi xe')) && t1?.nut, 'thông báo "Bạn đang đi xe..." + nút', t1?.chu);
    if (ANH) await p.screenshot({ path: `${ANH}/dot-u3-xe.png` }).catch(() => null);
    await p.keyboard.press('Escape');
    await p.keyboard.press('KeyB');
    await choTg(p, 0.3);
    const c2 = await doc(p);
    kiem(c2.cheDo === 'di-bo' && c2.pt === 'xe-may' && Boolean(await thong()), 'phím B trên xe: cùng thông báo, không bay');
    await p.click('#bay-xe-di-bo');
    await choTg(p, 0.5);
    const c3 = await doc(p);
    kiem(c3.pt === 'di-bo' && c3.cheDo === 'di-bo' && !(await thong()), 'bấm "Chuyển sang Đi bộ" -> xuống xe (chưa bay)', `${c3.cheDo} ${c3.pt}`);
    await p.context().close();
  },
});
