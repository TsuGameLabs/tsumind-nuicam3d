/**
 * CAM1 (11/11/2026) - GÓC NHÌN. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 *   bam    - (a) bấm để đi: ở góc thứ BA thì đi được + con trỏ "đi tới"; đổi sang thứ nhất là KHÔNG đi và con trỏ về tay nắm
 *   vai    - (b) góc thứ ba: camera lệch sang VAI PHẢI; FOV 60 ở thứ ba, 75 ở thứ nhất; tâm ngắm hiện khi giữ chuột phải
 *   bom    - (c) đứng sát tường rồi xoay camera: khoảng cách camera KHÔNG dao động (không "bơm")
 *   tour   - (d) tham quan tự động: camera bay CAO trên công trình, đi vòng quanh địa danh
 */
import { chay, kiem, moi, sanSang, ANH, DA_QUA_MAN_DAU } from './chung.mjs';

const VAO = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const KHO = { ...DA_QUA_MAN_DAU, 'ban-do-3d.tu-xoay': '0', 'ban-do-3d.hoat-canh-xe': '0' };
const choTg = (p, g) => p.evaluate((x) => new Promise((ok) => { const t0 = window.__tg; const f = () => (window.__tg - t0 >= x ? ok(1) : requestAnimationFrame(f)); f(); }), g);
const cam = (p) => p.evaluate(() => ({ ...window.__camera(), fov: window.__may?.().fov ?? null, kc: window.__do.kcCam }));

export const nhom = {
  async bam() {
    console.log('(a) BẤM ĐỂ ĐI CHỈ Ở GÓC THỨ BA');
    const p = await moi(VAO, { khung: { width: 1000, height: 600 }, kho: KHO });
    await sanSang(p);
    const lopCt = () => p.evaluate(() => [...document.getElementById('canh').classList].filter((c) => c.startsWith('ct-')).join(','));
    kiem((await p.evaluate(() => window.__do.goc)) === 'thu-ba', 'mặc định đang ở góc thứ BA', String(await p.evaluate(() => window.__do.goc)));
    await p.mouse.move(520, 380);
    await p.waitForTimeout(220);
    kiem((await lopCt()).includes('ct-di-toi') || (await lopCt()).includes('di-toi'), 'góc thứ BA: con trỏ là "đi tới"', await lopCt());
    const a = await p.evaluate(() => window.__vl.viTri());
    // Đo Ý ĐỊNH đi (`nc.bamDi`) chứ không đo quãng đã đi: tìm đường qua địa hình thật có thể không ra lối, nhưng cổng H3 thì
    // phải mở / đóng đúng theo góc nhìn - đó mới là việc của CAM1 (a).
    // Đọc NGAY sau cú bấm (trình nghe chạy đồng bộ): đường đi ngắn có thể xong trước cả một khung hình nên chờ rồi đọc là trượt.
    await p.mouse.click(520, 400);
    const yDinh = await p.evaluate(() => window.__bamDi());
    kiem(Boolean(yDinh), 'góc thứ BA: bấm xuống đất là NHẬN lệnh đi', JSON.stringify(yDinh));
    await choTg(p, 3);
    const diRoi = await p.evaluate(() => window.__vl.viTri());
    kiem(Math.hypot(diRoi.x - a.x, diRoi.z - a.z) > 0.4, 'góc thứ BA: nhân vật ĐI tới chỗ bấm', `${Math.hypot(diRoi.x - a.x, diRoi.z - a.z).toFixed(2)} m`);
    if (ANH) await p.screenshot({ path: `${ANH}/cam1-bam.png` });
    // Đổi sang thứ nhất bằng phím V (nút `#doi-camera` chỉ MỞ MENU chọn góc nhìn).
    await p.keyboard.press('KeyV');
    await choTg(p, 1);
    kiem((await p.evaluate(() => window.__do.goc)) === 'thu-nhat', 'đổi sang góc thứ NHẤT', String(await p.evaluate(() => window.__do.goc)));
    kiem(!(await p.evaluate(() => window.__bamDi())), 'đổi góc nhìn: lệnh đi đang chạy bị HỦY', JSON.stringify(await p.evaluate(() => window.__bamDi())));
    await p.mouse.move(500, 360);
    await p.waitForTimeout(220);
    kiem(!(await lopCt()).includes('di-toi'), 'góc thứ NHẤT: con trỏ KHÔNG còn "đi tới"', await lopCt());
    const b1 = await p.evaluate(() => window.__vl.viTri());
    await p.mouse.click(520, 400);
    kiem(!(await p.evaluate(() => window.__bamDi())), 'góc thứ NHẤT: bấm xuống đất KHÔNG nhận lệnh đi (đảo H3)', JSON.stringify(await p.evaluate(() => window.__bamDi())));
    await choTg(p, 2.5);
    const b2 = await p.evaluate(() => window.__vl.viTri());
    kiem(Math.hypot(b2.x - b1.x, b2.z - b1.z) < 0.3, 'góc thứ NHẤT: nhân vật ĐỨNG YÊN', `${Math.hypot(b2.x - b1.x, b2.z - b1.z).toFixed(2)} m`);
    await p.context().close();
  },

  async vai() {
    console.log('(b) VAI PHẢI + FOV + TÂM NGẮM');
    const p = await moi(VAO, { khung: { width: 1000, height: 600 }, kho: KHO });
    await sanSang(p);
    await choTg(p, 1.2);
    const v = await p.evaluate(() => {
      const q = window.__vl.viTri();
      const m = window.__may();
      const xoay = window.__dk.xoay;
      // Lệch VAI = thành phần vuông góc trục camera->người của (camera - người), chiếu lên vectơ "sang phải".
      const [px, pz] = [Math.cos(xoay), -Math.sin(xoay)];
      const [dx, dz] = [m.position.x - q.x, m.position.z - q.z];
      return { lech: dx * px + dz * pz, fov: m.fov };
    });
    kiem(Math.abs(v.lech - 0.6) < 0.12, 'góc thứ ba: camera lệch sang VAI PHẢI ~0,6 m', `${v.lech.toFixed(2)} m`);
    kiem(Math.abs(v.fov - 60) < 0.01, 'góc thứ ba: FOV 60', String(v.fov));
    kiem(await p.evaluate(() => document.getElementById('tam-ngam').hidden), 'chưa giữ chuột phải: ẩn tâm ngắm');
    await p.mouse.move(500, 300);
    await p.mouse.down({ button: 'right' });
    await choTg(p, 0.6);
    kiem(!(await p.evaluate(() => document.getElementById('tam-ngam').hidden)), 'GIỮ chuột phải: hiện tâm ngắm');
    if (ANH) await p.screenshot({ path: `${ANH}/cam1-tam-ngam.png` });
    await p.mouse.up({ button: 'right' });
    await choTg(p, 0.6);
    kiem(await p.evaluate(() => document.getElementById('tam-ngam').hidden), 'nhả chuột phải: ẩn tâm ngắm');
    await p.keyboard.press('KeyV');
    await choTg(p, 1.2);
    kiem((await p.evaluate(() => window.__do.goc)) === 'thu-nhat', 'đã sang góc thứ nhất', String(await p.evaluate(() => window.__do.goc)));
    kiem(Math.abs((await p.evaluate(() => window.__may().fov)) - 75) < 0.01, 'góc thứ nhất: FOV 75', String(await p.evaluate(() => window.__may().fov)));
    await p.mouse.move(520, 320);
    await p.mouse.down({ button: 'right' });
    await choTg(p, 0.5);
    kiem(await p.evaluate(() => document.getElementById('tam-ngam').hidden), 'góc thứ NHẤT: không hiện tâm ngắm');
    await p.mouse.up({ button: 'right' });
    await p.context().close();
  },

  async bom() {
    console.log('(c) CAMERA KHÔNG "BƠM" XA-GẦN');
    const p = await moi(VAO, { khung: { width: 1000, height: 600 }, kho: KHO });
    await sanSang(p);
    // Dịch vào sát một công trình (nhiều tường / mái) rồi xoay camera chậm qua lại.
    await p.evaluate(() => { window.__vaoSan(); });
    await choTg(p, 2);
    const ds = [];
    for (let i = 0; i < 26; i += 1) {
      await p.evaluate((k) => { window.__dk.xoay += k; }, (i % 2 === 0 ? 1 : -1) * 0.35);
      await choTg(p, 0.25);
      ds.push(await p.evaluate(() => window.__do.kcCam));
    }
    // "Bơm" = khoảng cách nhảy qua lại biên độ lớn giữa các lượt đo liền nhau.
    let doiMax = 0;
    for (let i = 1; i < ds.length; i += 1) doiMax = Math.max(doiMax, Math.abs(ds[i] - ds[i - 1]));
    kiem(ds.some((x) => x > 0), 'đọc được khoảng cách camera', ds.slice(0, 4).map((x) => x.toFixed(2)).join(' '));
    kiem(doiMax < 2.2, 'xoay camera cạnh công trình: khoảng cách KHÔNG nhảy cóc', `nhảy lớn nhất ${doiMax.toFixed(2)} m`);
    // Đứng yên hẳn: khoảng cách phải ỔN ĐỊNH (không dao động quanh một mức).
    const yen = [];
    for (let i = 0; i < 10; i += 1) { await choTg(p, 0.3); yen.push(await p.evaluate(() => window.__do.kcCam)); }
    const bienDo = Math.max(...yen) - Math.min(...yen);
    kiem(bienDo < 0.5, 'đứng yên: khoảng cách camera ỔN ĐỊNH (không bơm)', `biên độ ${bienDo.toFixed(2)} m`);
    if (ANH) await p.screenshot({ path: `${ANH}/cam1-bom.png` });
    await p.context().close();
  },

  async tour() {
    console.log('(d) TOUR BAY VÒNG TRÊN CÔNG TRÌNH');
    const p = await moi(VAO, { khung: { width: 1000, height: 600 }, kho: KHO });
    await sanSang(p);
    await p.evaluate(() => document.getElementById('tour').click());
    await choTg(p, 2.5);
    const t = await p.evaluate(() => window.__tourBay?.() ?? null);
    kiem(Boolean(t), 'tour đã lập vòng bay', JSON.stringify(t));
    if (t) {
      kiem(t.bk >= 30 && t.bk <= 90, 'bán kính vòng bay trong 30 - 90 m', `${t.bk.toFixed(0)} m`);
      const m = await p.evaluate(() => { const c = window.__may(); return { x: c.position.x, y: c.position.y, z: c.position.z }; });
      kiem(m.y > t.caoDinh + 20, 'camera bay CAO hơn đỉnh công trình >= 20 m', `cam ${m.y.toFixed(0)} m / đỉnh ${t.caoDinh.toFixed(0)} m`);
      const bk0 = Math.hypot(m.x - t.x, m.z - t.z);
      kiem(Math.abs(bk0 - t.bk) < 2, 'camera nằm đúng trên vòng bán kính đó', `${bk0.toFixed(1)} / ${t.bk.toFixed(1)} m`);
      // Đi vòng: sau 6 giây trò chơi camera phải dời đi một quãng đáng kể mà vẫn trên vòng.
      await choTg(p, 6);
      const m2 = await p.evaluate(() => { const c = window.__may(); return { x: c.position.x, y: c.position.y, z: c.position.z }; });
      const bk1 = Math.hypot(m2.x - t.x, m2.z - t.z);
      kiem(Math.hypot(m2.x - m.x, m2.z - m.z) > 10, 'camera ĐI VÒNG quanh địa danh', `dời ${Math.hypot(m2.x - m.x, m2.z - m.z).toFixed(0)} m`);
      kiem(Math.abs(bk1 - t.bk) < 2, 'vẫn trên vòng bán kính đó (không bị tường hút vào)', `${bk1.toFixed(1)} m`);
      if (ANH) await p.screenshot({ path: `${ANH}/cam1-tour.png` });
    }
    await p.context().close();
  },
};

await chay(nhom);
