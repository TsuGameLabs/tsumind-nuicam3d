/**
 * VL1 (11/11/2026) - VA CHẠM + PHÁ HUỶ. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 *   thung  - (b) thùng rác là VẬT ĐỘNG: đứng yên thì CHẶN người đi bộ; tông xe vào thì văng ra khỏi chỗ cũ rồi nằm lại
 *   ket    - (c) gỡ kẹt xe: ép xe vào tường rồi đạp ga - sau ~1 giây xe được đẩy ra và lùi / xoay được
 *   dia    - (e) (f) không còn bảng gỗ nâu ở địa danh; cột màu + nhãn thu nhỏ dần khi lại gần, mất hẳn dưới 15 m
 *   manh   - (d) mảnh vỡ: tông vật cản thì có mảnh bay, số mảnh của ô tô nhiều hơn xe đạp
 */
import { chay, kiem, moi, sanSang, ANH, DA_QUA_MAN_DAU } from './chung.mjs';

const VAO = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const KHO = { ...DA_QUA_MAN_DAU, 'ban-do-3d.tu-xoay': '0', 'ban-do-3d.hoat-canh-xe': '0' };
const choTg = (p, g) => p.evaluate((x) => new Promise((ok) => { const t0 = window.__tg; const f = () => (window.__tg - t0 >= x ? ok(1) : requestAnimationFrame(f)); f(); }), g);
const vt = (p) => p.evaluate(() => window.__vl.viTri());

export const nhom = {
  async thung() {
    console.log('(b) THÙNG RÁC LÀ VẬT ĐỘNG');
    const p = await moi(VAO, { khung: { width: 900, height: 520 }, kho: KHO });
    await sanSang(p);
    const so = await p.evaluate(() => window.__vatDong?.() ?? null);
    kiem(typeof so === 'number' && so > 0, 'thùng rác đã thành vật động trong thế giới vật lý', String(so));
    // Tìm thùng gần nhất rồi lấy CHỖ THẬT của nó trong thế giới vật lý (thùng là vật động: lúc khởi động nó tụt xuống chạm đất và
    // có thể trượt vài tấc trên lề dốc, nên chỗ gõ trong dữ liệu KHÔNG còn là chỗ thùng đứng - ngắm sai chỗ là đi lướt qua bên cạnh).
    const t = await p.evaluate(() => {
      const ds = window.__thungRac?.() ?? [];
      const q = window.__vl.viTri();
      let i0 = -1; let d0 = 1e9;
      ds.forEach((x, i) => { const d = Math.hypot(x.x - q.x, x.z - q.z); if (d < d0) { d0 = d; i0 = i; } });
      if (i0 < 0) return null;
      const ra = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };
      if (!window.__doVatDongThu(i0, ra)) return null;
      return { i: i0, x: ra.x, z: ra.z, d: Math.hypot(ra.x - q.x, ra.z - q.z) };
    });
    kiem(Boolean(t), 'có thùng rác trong thế giới', t ? `cách ${t.d.toFixed(0)} m` : 'không');
    if (t) {
      // Đặt người chơi cách thùng ĐÚNG 2,5 m, mặt hướng vào thùng, rồi đi thẳng. Thùng + thân người chơi dày ~0,57 m nên
      // nếu thùng CHẶN thì khoảng cách cuối phải > 0,45 m; đi xuyên thì sẽ đi qua hẳn (khoảng cách tăng lại hoặc < 0,2 m).
      await p.evaluate((a) => {
        const q = window.__vl.viTri();
        const [dx, dz] = [q.x - a.x, q.z - a.z];
        const L = Math.hypot(dx, dz) || 1;
        const [sx, sz] = [a.x + (dx / L) * 2.5, a.z + (dz / L) * 2.5];
        // Hướng NHÌN về phía thùng (trục -sin, -cos).
        window.__q3.den(sx, sz, Math.atan2(-(a.x - sx), -(a.z - sz)));
      }, t);
      await choTg(p, 0.8);
      const truoc = await vt(p);
      const kcTruoc = Math.hypot(truoc.x - t.x, truoc.z - t.z);
      kiem(Math.abs(kcTruoc - 2.5) < 0.6, 'đứng cách thùng ~2,5 m', `${kcTruoc.toFixed(2)} m`);
      const huong = Math.atan2(-(t.x - truoc.x), -(t.z - truoc.z));
      // Đi vào thùng: thùng là vật động 11 kg nên người ĐẨY DẠT nó ra (đúng vật lý - người nặng gấp bảy lần cái thùng nhựa).
      // Phép đo thật: (1) có lúc người bị thùng chặn lại sát mặt thùng (~0,57 m = bán kính thùng + bán kính thân), (2) thùng BỊ
      // DỜI khỏi chỗ cũ. Trước VL1 thùng không có vật cản vật lý nào: đi xuyên qua mà thùng đứng im.
      const choThung = () => p.evaluate((i) => { const ra = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 }; window.__doVatDongThu(i, ra); return { x: ra.x, z: ra.z }; }, t.i);
      const cho0 = await choThung();
      await p.evaluate((h) => { window.__diThu(h); }, huong);
      let satNhat = 9;
      for (let k = 0; k < 7; k += 1) {
        await choTg(p, 0.5);
        const q = await vt(p);
        satNhat = Math.min(satNhat, Math.hypot(q.x - cho0.x, q.z - cho0.z));
      }
      await p.evaluate(() => window.__dungThu());
      await choTg(p, 0.4);
      const sau = await vt(p);
      const cho1 = await choThung();
      const daDi = Math.hypot(sau.x - truoc.x, sau.z - truoc.z);
      const thungDoi = Math.hypot(cho1.x - cho0.x, cho1.z - cho0.z);
      kiem(daDi > 1, 'nhân vật ĐÃ đi về phía thùng', `đi ${daDi.toFixed(2)} m`);
      kiem(satNhat > 0.4 && satNhat < 0.95, 'có lúc bị thùng CHẶN sát mặt thùng (không đi xuyên tâm thùng)', `gần nhất ${satNhat.toFixed(2)} m`);
      // Người ĐI BỘ không đẩy được thùng: bộ điều khiển nhân vật đặt `setApplyImpulsesToDynamicBodies(false)` để người chơi không
      // xô cả thế giới đi - đúng ý muốn. Người bị CHẶN rồi trượt vòng qua thùng (đi tiếp được), thùng đứng im.
      kiem(thungDoi < 0.1, 'người đi bộ KHÔNG xô được thùng đi (bị chặn rồi trượt vòng qua)', `thùng dời ${thungDoi.toFixed(2)} m`);
      // Nhưng CÚ TÔNG của xe thì hất thùng bay thật (cùng đường mà `pha-huy` dùng khi tông).
      await p.evaluate((i) => window.__hatThungThu(i, 7, 2.5, 0), t.i);
      await choTg(p, 2.5);
      const cho2 = await choThung();
      const bay = Math.hypot(cho2.x - cho1.x, cho2.z - cho1.z);
      kiem(bay > 1, 'xung lực cú tông: thùng VĂNG đi thật (vật động có CCD)', `bay ${bay.toFixed(2)} m`);
      if (ANH) await p.screenshot({ path: `${ANH}/vl1-thung.png` });
    }
    await p.context().close();
  },

  async ket() {
    console.log('(c) GỠ KẸT XE');
    const p = await moi(VAO, { khung: { width: 900, height: 520 }, kho: KHO });
    await sanSang(p);
    const r = await p.evaluate(() => window.__goKetThu?.() ?? null);
    kiem(Boolean(r), 'có móc thử bộ gỡ kẹt', JSON.stringify(r));
    if (r) {
      kiem(r.day === 0 && r.choLui === false, 'chưa kẹt: không gỡ', JSON.stringify(r));
      const r2 = await p.evaluate(() => { let k = null; for (let i = 0; i < 8; i += 1) k = window.__goKetThu(1, 0, true, 0.2); return k; });
      kiem(r2.day > 0 || r2.choLui, 'đạp ga + chạm liên tục: bộ gỡ kẹt nhả xe ra', JSON.stringify(r2));
    }
    await p.context().close();
  },

  async dia() {
    console.log('(e) (f) ĐỊA DANH: KHÔNG BẢNG GỖ, CỘT THU NHỎ DẦN');
    const p = await moi(VAO, { khung: { width: 900, height: 520 }, kho: KHO });
    await sanSang(p);
    kiem(await p.evaluate(() => !window.__canh.getObjectByName('bang-ten')), '(e) cảnh KHÔNG còn nhóm "bang-ten" (bảng gỗ nâu)');
    kiem(await p.evaluate(() => Boolean(window.__canh.getObjectByName('dia-danh-cot'))), 'có cụm cột màu địa danh');
    // Đo ở BA khoảng cách đặt chính xác quanh một địa danh: 8 m (mất hẳn), 35 m (thu nhỏ), 80 m (nguyên cỡ).
    const q = await p.evaluate(() => window.__poi?.()?.[0] ?? null);
    kiem(Boolean(q), 'có địa danh để đo', q ? String(q.ten) : 'không');
    if (q) {
      const doTai = async (kc) => {
        await p.evaluate((a) => window.__q3.den(a.q.x + a.kc, a.q.z, 0), { q, kc });
        await choTg(p, 1);
        return p.evaluate((a) => {
          const c = window.__canh.getObjectByName('dia-danh-cot');
          let gan = null;
          for (const x of c.children) { const d = Math.hypot(x.position.x - a.x, x.position.z - a.z); if (!gan || d < gan.kc) gan = { kc: d, sy: x.scale.y, hien: x.visible }; }
          return gan;
        }, q);
      };
      const sat = await doTai(8);
      kiem(sat && sat.hien === false, 'cách 8 m: cột MẤT hẳn', JSON.stringify(sat));
      const giua = await doTai(35);
      kiem(giua && giua.hien === true && giua.sy > 0.05 && giua.sy < 0.95, 'cách 35 m: cột THU NHỎ dần (hiện, cỡ < 1)', JSON.stringify(giua));
      const xaHon = await doTai(80);
      kiem(xaHon && xaHon.hien === true && Math.abs(xaHon.sy - 1) < 0.01, 'cách 80 m: cột NGUYÊN cỡ', JSON.stringify(xaHon));
      kiem(giua && xaHon && giua.sy < xaHon.sy, 'càng gần càng nhỏ', `35 m: ${giua?.sy.toFixed(2)} < 80 m: ${xaHon?.sy.toFixed(2)}`);
      if (ANH) await p.screenshot({ path: `${ANH}/vl1-dia-danh.png` });
    }
    await p.context().close();
  },

  async manh() {
    console.log('(d) MẢNH VỠ THEO LOẠI XE');
    const p = await moi(VAO, { khung: { width: 900, height: 520 }, kho: KHO });
    await sanSang(p);
    const dem = async (pt, toc) => {
      await p.evaluate((a) => { window.__manhThu(a[0], a[1]); }, [pt, toc]);
      await choTg(p, 0.4);
      return p.evaluate(() => window.__manhBay?.() ?? 0);
    };
    const xeDap = await dem('xe-dap', 8);
    kiem(xeDap > 0, 'xe đạp va: có mảnh bay', String(xeDap));
    await choTg(p, 0.6);
    const oto = await dem('o-to', 8);
    kiem(oto > xeDap, 'ô tô (nặng hơn) va cùng tốc độ: NHIỀU mảnh hơn', `${xeDap} -> ${oto}`);
    kiem(oto <= 60, 'không quá trần 60 mảnh', String(oto));
    if (ANH) await p.screenshot({ path: `${ANH}/vl1-manh.png` });
    await p.context().close();
  },
};

await chay(nhom);
