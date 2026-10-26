/**
 * H3 (26/10/2026) - BẤM / CHẠM ĐỂ ĐI. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Chờ theo đồng hồ trò chơi.
 *   diBo  - góc thứ nhất: đích sau một căn nhà -> tìm đường vòng (>= 2 điểm), tới nơi; ghim / vòng đích hiện rồi tắt; phím W huỷ;
 *           góc thứ ba không nhận; dò lười (ít ô hơn cả lưới)
 *   bam   - bấm chuột THẬT lên mặt đất phía trước -> bắt đầu đi; kéo chuột (xoay) -> không đi
 *   bay   - góc thứ nhất đang bay: bay thẳng tới trên điểm bấm, giữ độ cao, rồi lơ lửng
 * ANH=<thư mục> lưu ảnh.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const choTg = async (p, giay) => { const t0 = await p.evaluate(() => window.__tg); await p.waitForFunction((t) => window.__tg > t, t0 + giay, { timeout: 600000 }); };
const chup = async (p, ten) => { if (ANH) await p.screenshot({ path: `${ANH}/h3-${ten}.png`, timeout: 300000 }).catch(() => null); };
const chonMenu = async (p, nut, ma) => {
  await p.click(nut);
  const id = await p.getAttribute(nut, 'aria-controls');
  await p.click(`${id ? `#${id} ` : ''}[role="menuitemradio"][data-ma="${ma}"]:visible`);
};
const moTrang = async (khung = { width: 1280, height: 720 }) => {
  const p = await moi('/tham-quan.html?gio=10&dong=0', { khung });
  await p.waitForFunction(() => window.__lap !== undefined && window.__bamDiToi, null, { timeout: 120000 });
  await choTg(p, 1);
  return p;
};
/** Chờ bấm-để-đi kết thúc (tới / huỷ) theo đồng hồ trò chơi, tối đa `giay` giây trò chơi. Trả mẫu trạng thái đã thấy. */
const choXong = async (p, giay) => {
  const t0 = await p.evaluate(() => window.__tg);
  const mau = [];
  for (;;) {
    const s = await p.evaluate(() => ({ b: window.__bamDi(), tg: window.__tg }));
    if (s.b) mau.push(s.b);
    if (!s.b || s.tg - t0 > giay) return mau;
    await choTg(p, 0.5);
  }
};

await chay({
  async diBo() {
    console.log('ĐI BỘ VÒNG NHÀ - GÓC THỨ NHẤT');
    const p = await moTrang();
    // Căn nhà gần chỗ xuất phát: đứng cách mặt trước 4 m, đích cách mặt sau 4 m (thẳng hàng qua tâm nhà).
    const bo = await p.evaluate(() => {
      const q = window.__viTriNv();
      const n = window.__nhaGan(q.x, q.z);
      // Trục qua tâm nhà theo hướng người -> nhà; đứng ngoài nửa đường chéo + 3 m nên đúng với mọi hướng xoay của nhà.
      const d = Math.hypot(n.x - q.x, n.z - q.z) || 1;
      const ux = (n.x - q.x) / d;
      const uz = (n.z - q.z) / d;
      const kc = Math.hypot(n.rong, n.sau) / 2 + 3;
      return { n, a: { x: n.x - ux * kc, z: n.z - uz * kc }, b: { x: n.x + ux * kc, z: n.z + uz * kc } };
    });
    await p.evaluate(({ x, z }) => window.__den(x, z), bo.a);
    await choTg(p, 1.5);
    const q0 = await p.evaluate(() => window.__viTriNv());
    const camTam = await p.evaluate(({ x, z }) => window.__vl.camTai(x, z), bo.n);
    kiem(camTam, 'tâm nhà là ô cấm (dò vật lý)', `${bo.n.rong.toFixed(1)} x ${bo.n.sau.toFixed(1)} m`);
    kiem(!(await p.evaluate(() => window.__bamDiToi(window.__viTriNv().x + 5, window.__viTriNv().z))), 'góc thứ ba: bấm không đi');
    await chonMenu(p, '#doi-camera', 'thu-nhat');
    await choTg(p, 0.5);
    const da = await p.evaluate(({ x, z }) => window.__bamDiToi(x, z), bo.b);
    kiem(da, 'góc thứ nhất: nhận bấm');
    await choTg(p, 0.3);
    await chup(p, 'di-bo-bat-dau');
    const mau = await choXong(p, 90);
    const q1 = await p.evaluate(() => window.__viTriNv());
    const coDuong = mau.find((m) => m.pha === 'di');
    kiem(coDuong && coDuong.so >= 2, 'đường vòng qua nhà (>= 2 điểm sau làm mượt)', coDuong ? `${coDuong.so} điểm, dò ${coDuong.do} ô, mở ${coDuong.mo}` : '-');
    kiem(coDuong && coDuong.do < 160 * 160 / 2, 'dò lười: ít hơn nửa lưới', coDuong ? `${coDuong.do}` : '-');
    const lech = Math.hypot(q1.x - bo.b.x, q1.z - bo.b.z);
    kiem(lech < 1.5, 'tới đích sau nhà', `còn ${lech.toFixed(2)} m (đi ${Math.hypot(q1.x - q0.x, q1.z - q0.z).toFixed(1)} m)`);
    await choTg(p, 1);
    const ghim = await p.evaluate(() => window.__canh.getObjectByName('dich-den').children[0].visible);
    kiem(!ghim, 'tới nơi: ghim điểm đến tắt');
    // Huỷ: bắt đầu đi rồi bấm W.
    await p.evaluate(({ x, z }) => window.__bamDiToi(x, z), bo.a);
    await choTg(p, 1);
    const dangDi = await p.evaluate(() => window.__bamDi());
    kiem(dangDi !== null, 'đang đi lại về chỗ cũ', dangDi?.pha ?? '-');
    await p.keyboard.down('KeyW'); await choTg(p, 0.3); await p.keyboard.up('KeyW');
    kiem((await p.evaluate(() => window.__bamDi())) === null, 'phím W: huỷ ngay');
    await p.context().close();
  },
  async bam() {
    console.log('BẤM CHUỘT THẬT vs KÉO');
    const p = await moTrang();
    await chonMenu(p, '#doi-camera', 'thu-nhat');
    await choTg(p, 0.5);
    // Nhìn hơi xuống để giữa-dưới màn hình là mặt đất.
    await p.evaluate(() => { window.__dk.ngang90 = 0.5; window.__dk.lucKeo = 0; });
    await choTg(p, 0.5);
    const k = await p.evaluate(() => { const r = document.getElementById('canh').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.75 }; });
    await p.mouse.move(k.x, k.y);
    await p.mouse.down(); await p.mouse.move(k.x + 60, k.y, { steps: 4 }); await p.mouse.up();
    await choTg(p, 0.3);
    kiem((await p.evaluate(() => window.__bamDi())) === null, 'kéo xoay (60 px): KHÔNG đi');
    await p.mouse.click(k.x, k.y);
    await choTg(p, 0.3);
    const b = await p.evaluate(() => ({ b: window.__bamDi(), q: window.__viTriNv() }));
    kiem(b.b !== null, 'bấm lên mặt đất: bắt đầu đi', b.b ? `${b.b.pha}, cách ${Math.hypot(b.b.x - b.q.x, b.b.z - b.q.z).toFixed(1)} m` : '-');
    await chup(p, 'bam-that');
    await choXong(p, 40);
    const q1 = await p.evaluate(() => window.__viTriNv());
    kiem(b.b && Math.hypot(q1.x - b.b.x, q1.z - b.b.z) < 2, 'tới chỗ đã bấm', b.b ? `${Math.hypot(q1.x - b.b.x, q1.z - b.b.z).toFixed(2)} m` : '-');
    await p.context().close();
  },
  async bay() {
    console.log('BAY THẲNG TỚI - GÓC THỨ NHẤT');
    const p = await moTrang();
    await chonMenu(p, '#doi-camera', 'thu-nhat');
    await chonMenu(p, '#doi-che-do', 'bay');
    await p.keyboard.press('KeyB');
    await p.waitForFunction(() => window.__camera().cheDo === 'bay', null, { timeout: 600000 });
    await p.keyboard.down('Space'); await choTg(p, 2); await p.keyboard.up('Space');
    await choTg(p, 1);
    const t0 = await p.evaluate(() => window.__thanBay().goc);
    const dich = { x: t0[0] + 40, z: t0[2] - 25 };
    kiem(await p.evaluate(({ x, z }) => window.__bamDiToi(x, z), dich), 'đang bay: nhận bấm');
    await choTg(p, 0.5);
    await chup(p, 'bay-toi');
    const mau = await choXong(p, 30);
    kiem(mau.every((m) => m.pha === 'bay'), 'pha bay (không tìm đường)');
    const t1 = await p.evaluate(() => ({ g: window.__thanBay().goc, cam: window.__camera() }));
    kiem(Math.hypot(t1.g[0] - dich.x, t1.g[2] - dich.z) < 1, 'tới trên điểm bấm', `${Math.hypot(t1.g[0] - dich.x, t1.g[2] - dich.z).toFixed(2)} m`);
    kiem(t1.cam.cheDo === 'bay', 'tới nơi vẫn lơ lửng (không đáp)', t1.cam.cheDo);
    await p.context().close();
  },
});
