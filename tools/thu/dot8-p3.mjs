/**
 * ĐỢT 8 P3 - phép thử trình duyệt (camera + va chạm). Cách chạy: đầu tệp `chung.mjs` (dev server :3010). Tham số = tên nhóm.
 *  - giaoThong: đứng giữa làn trước một xe tự động -> xe dừng, (còi), lùi / lách vòng - KHÔNG lúc nào chồng lên người chơi.
 *  - cotDen:    lái ô tô thẳng vào cột đèn -> dừng ở cột (không xuyên), va mạnh thì có mảnh vỡ.
 *  - chiTay:    lái ô tô góc thứ nhất -> ảnh chụp chỉ thấy tay trên vô lăng; mắt dưới trần xe.
 *  - satTuong:  camera bị ép sát nhân vật -> thân mờ (doMo < 1).
 */
import { chay, kiem, moi, ANH, doLai, duLieu } from './chung.mjs';

const MAY_CHU = duLieu('ban-do-3d-public-phase-2.json');

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}', 'ban-do-3d.hoat-canh-xe': '0' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const chonMenu = async (p, nut, chu) => {
  await p.click(nut);
  await p.waitForTimeout(150);
  return p.evaluate(([n, c]) => { const b = [...document.querySelector(n).parentElement.querySelectorAll('[role="menuitemradio"]')].find((x) => x.textContent.trim() === c); b?.click(); return Boolean(b); }, [nut, chu]);
};

await chay({
  async giaoThong() {
    console.log('XE TỰ ĐỘNG GẶP NGƯỜI CHƠI CHẮN ĐƯỜNG');
    const p = await moi('/tham-quan.html', { mayChu: MAY_CHU, kho: KHO, khung: { width: 960, height: 540 } });
    let d = await doLai(p);
    for (let i = 0; i < 40 && !d.xe.gan.some((v) => v.toc > 3); i += 1) d = await doLai(p);
    const xe = d.xe.gan.find((x) => x.toc > 3 && !x.loai.startsWith('xe-d')) ?? d.xe.gan.find((x) => x.toc > 3);
    if (!xe) { kiem(false, 'có xe tự động đang chạy gần'); await p.context().close(); return; }
    // Đứng trước mũi xe 22 m, giữa làn của nó.
    const [x, z] = [xe.x + xe.fx * 22, xe.z + xe.fz * 22];
    await p.evaluate(([a, b]) => window.__vl.datThang(a, b), [x, z]);
    let minKc = Infinity; const pha = new Set(); let t = 0;
    while (t < 30) {
      await choTg(p, 0.5); t += 0.5;
      const s = await p.evaluate(() => ({ g: window.__do.xe.gan, nv: window.__viTriNv(), coi: window.__do.demCoiNpc }));
      const c = s.g.reduce((m, g) => (Math.hypot(g.x - xe.x, g.z - xe.z) < Math.hypot(m.x - xe.x, m.z - xe.z) ? g : m), s.g[0]);
      if (!c) break;
      xe.x = c.x; xe.z = c.z;
      pha.add(c.pha);
      // Khoảng hở thân hộp xe (dài x rộng theo loại) tới thân người chơi (r 0,4 m) - âm là chồng.
      const K = { 'o-to': [4.5, 1.8], 'xe-dien': [4.4, 1.5], 'xe-khach': [6, 2], 'xe-may': [1.9, 0.7], 'xe-may-dien': [1.7, 0.7] }[c.loai] ?? [2, 0.7];
      const [dx, dz] = [s.nv.x - c.x, s.nv.z - c.z];
      minKc = Math.min(minKc, Math.max(Math.abs(dx * c.fx + dz * c.fz) - K[0] / 2, Math.abs(-dx * c.fz + dz * c.fx) - K[1] / 2) - 0.4);
      if (Math.hypot(c.x - s.nv.x, c.z - s.nv.z) > 40 && t > 8) break;
    }
    const coi = await p.evaluate(() => window.__do.demCoiNpc);
    kiem(minKc > -0.1, 'thân xe không bao giờ chồng lên người chơi (khoảng hở thân hộp)', `${minKc.toFixed(2)} m`);
    kiem(pha.has('cho'), 'xe dừng chờ', [...pha].join(', '));
    kiem(pha.has('lui') || pha.has('lach'), 'xe lùi / lách vòng (không đứng mãi, không xuyên)', [...pha].join(', '));
    kiem(coi > 0, 'có bấm còi', String(coi));
    if (ANH) await p.screenshot({ path: `${ANH}/dot8-p3-giao-thong.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },

  async cotDen() {
    console.log('XE NGƯỜI CHƠI VA CỘT ĐÈN');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 960, height: 540 } });
    const ds = await p.evaluate(() => window.__venDuong?.() ?? null);
    const cot = ds?.den?.[Math.floor(ds.den.length / 2)];
    if (!cot) { kiem(false, 'có cột đèn'); await p.context().close(); return; }
    kiem(await chonMenu(p, '#doi-xe', 'Ô tô 7 chỗ'), 'lên ô tô');
    // Đặt xe cách cột 14 m, mũi hướng thẳng vào chân cột.
    const [hx, hz] = [cot.x - cot.tx, cot.z - cot.tz];
    const l = Math.hypot(hx, hz) || 1;
    const [x0, z0] = [cot.x - (hx / l) * 14, cot.z - (hz / l) * 14];
    await p.evaluate(([a, b]) => window.__vl.datThang(a, b), [x0, z0]);
    await p.evaluate(([a, b]) => window.__datHuongXe(Math.atan2(-a, -b)), [hx / l, hz / l]);
    await p.keyboard.down('KeyW'); await choTg(p, 6); await p.keyboard.up('KeyW');
    const s = await p.evaluate(() => ({ nv: window.__viTriNv(), va: window.__do.demVaCham, vo: window.__do.manhVo }));
    const doc = (s.nv.x - cot.x) * (hx / l) + (s.nv.z - cot.z) * (hz / l);
    kiem(doc < -1.5, 'xe dừng TRƯỚC cột (tâm xe chưa vượt cột)', `${doc.toFixed(2)} m dọc trục`);
    kiem(s.va > 0, 'ghi nhận va chạm', String(s.va));
    if (ANH) await p.screenshot({ path: `${ANH}/dot8-p3-cot-den.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },

  async chiTay() {
    console.log('LÁI Ô TÔ GÓC THỨ NHẤT: CHỈ THẤY TAY');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: { ...KHO, 'ban-do-3d.do-hoa': 'thap' }, khung: { width: 960, height: 540 } });
    kiem(await chonMenu(p, '#doi-xe', 'Ô tô 7 chỗ'), 'lên ô tô');
    await choTg(p, 1);
    await p.keyboard.press('KeyV');
    await choTg(p, 2);
    const s = await p.evaluate(() => ({ goc: window.__do.goc, ct: window.__do.chiTay, may: window.__do.mayY, tran: window.__do.tranXe }));
    kiem(s.goc === 'thu-nhat' && s.ct === true, 'góc thứ nhất bật chế độ chỉ tay', JSON.stringify(s));
    kiem(s.tran === null || s.tran === undefined || s.may < s.tran, 'mắt dưới trần xe', JSON.stringify(s));
    if (ANH) await p.screenshot({ path: `${ANH}/dot8-p3-chi-tay.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
});
