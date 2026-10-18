/**
 * ĐỢT 8 P2 - phép thử trình duyệt (trò chơi B). Cách chạy: đầu tệp `chung.mjs` (dev server :3010). Tham số = tên nhóm.
 *  - vien:     đứng ngoài ranh 30 / 75 / 125 / 175 m -> không viền / xanh / vàng + chữ / đỏ + chữ; viền không có đường kẻ.
 *  - tha:      dịch chuyển tới điểm ngoài xã -> đứng trong xã sát ranh; dịch chuyển vào giữa một nhà -> đứng ngoài nhà.
 *  - nhanVat:  mở "Nhân vật": camera quay vòng (nhân vật GIỮ hướng), hộp chỉ mở khi camera đã ở trước mặt.
 *  - muiTen:   phóng xa 120 m -> mũi tên định vị hiện + nảy; gần thì ẩn.
 *  - baoSai:   thẻ nhắc vi phạm -> "Báo sai" -> hộp lý do -> gửi POST /api/bao-sai đúng thân.
 *  - gioiThieu: trang giới thiệu có "Xin chào Nhà khám phá" + điều khoản, không lỗi.
 */
import { chay, kiem, moi, ANH, GOC } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}', 'ban-do-3d.hoat-canh-xe': '0' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
/** Điểm cách ranh `m` mét RA NGOÀI, đi từ tâm xã qua một đỉnh ranh giới. */
const raNgoai = (p, m) => p.evaluate((m) => {
  const v = window.__ranh.vong;
  const [cx, cz] = v.reduce((a, q) => [a[0] + q[0] / v.length, a[1] + q[1] / v.length], [0, 0]);
  for (let i = 0; i < v.length; i += Math.max(1, Math.floor(v.length / 40))) {
    const q = v[i]; const [dx, dz] = [q[0] - cx, q[1] - cz]; const l = Math.hypot(dx, dz);
    for (let k = m; k < m + 120; k += 2) {
      const x = q[0] + (dx / l) * k; const z = q[1] + (dz / l) * k;
      if (Math.abs(window.__ranh.kc(x, z) - m) < 3 && window.__ranh.vung(x, z) !== 'trong' && window.__ranh.vung(x, z) !== 'cham') return [x, z];
    }
  }
  return null;
}, m);

await chay({
  async vien() {
    console.log('VIỀN RANH GIỚI 4 MỨC');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 1280, height: 720 } });
    for (const [m, muc, chu] of [[30, '0', false], [75, '1', false], [125, '2', true], [175, '3', true]]) {
      const q = await raNgoai(p, m);
      if (!q) { kiem(false, `tìm được điểm cách ranh ${m} m`); continue; }
      await p.evaluate(([x, z]) => window.__vl.datThang(x, z), q);
      await choTg(p, 0.5);
      const s = await p.evaluate(() => { const v = document.querySelector('#vien-do'); const c = document.querySelector('#canh-bao'); return { an: v.hidden, muc: v.dataset.muc ?? '0', bong: getComputedStyle(v).boxShadow, chu: !c.hidden && c.classList.contains('ngoai'), anim: getComputedStyle(c).animationName }; });
      kiem((muc === '0' ? s.an : !s.an && s.muc === muc), `${m} m ngoài ranh: mức ${muc}`, `ẩn=${s.an} muc=${s.muc}`);
      kiem(s.chu === chu, `${m} m: ${chu ? 'có' : 'không'} chữ cảnh báo${chu ? ' nhấp nháy' : ''}`, s.anim);
      if (muc !== '0') kiem(!/0px 0px 0px \d+px/.test(s.bong), `${m} m: không có đường kẻ viền`, s.bong.slice(0, 60));
      if (ANH && muc !== '0') await p.screenshot({ path: `${ANH}/dot8-p2-vien-${muc}.png` });
    }
    await p.context().close();
  },

  async tha() {
    console.log('CHỖ THẢ: kẹp về ranh + không vào trong nhà');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 1280, height: 720 } });
    const q = await raNgoai(p, 400);
    await p.evaluate(([x, z]) => window.__den(x, z), q);
    await choTg(p, 0.3);
    const pos = await p.evaluate(() => window.__viTriNv());
    kiem(['trong', 'cham'].includes(await p.evaluate(([x, z]) => window.__ranh.vung(x, z), [pos.x, pos.z])), 'điểm 400 m ngoài xã -> đứng trong xã', JSON.stringify(pos));
    kiem(await p.evaluate(([x, z]) => window.__ranh.kc(x, z), [pos.x, pos.z]) < 30, 'đứng sát ranh giới gần nhất (< 30 m)');
    const nha = await p.evaluate(([x, z]) => window.__nhaGan(x, z), [pos.x, pos.z]);
    if (nha) {
      await p.evaluate(([x, z]) => window.__den(x, z), nha.goc[0]);
      await choTg(p, 0.3);
      const pn = await p.evaluate(() => window.__viTriNv());
      // Toạ độ trong hệ nhà (gocNha: thế giới = tâm + (x c + z s, -x s + z c)), cộng bán kính thân 0,3 m.
      const trong = await p.evaluate(([x, z, n]) => { const c = Math.cos(n.huong); const s = Math.sin(n.huong); const dx = x - n.goc[0][0]; const dz = z - n.goc[0][1]; const lx = dx * c - dz * s; const lz = dx * s + dz * c; return Math.abs(lx) < n.rong / 2 + 0.3 && Math.abs(lz) < n.sau / 2 + 0.3; }, [pn.x, pn.z, nha]);
      kiem(!trong, 'dịch chuyển vào giữa nhà -> đứng NGOÀI nhà', `${Math.hypot(pn.x - nha.goc[0][0], pn.z - nha.goc[0][1]).toFixed(1)} m từ tâm nhà ${nha.rong.toFixed(1)} x ${nha.sau.toFixed(1)}`);
      kiem(pn.chan - pn.dat < 1.4, 'chân sát đất (không đứng trên mái)', `${(pn.chan - pn.dat).toFixed(2)} m`);
    } else kiem(false, 'có nhà mẫu để thử');
    await p.context().close();
  },

  async nhanVat() {
    console.log('MỞ NHÂN VẬT: camera quay vòng, nhân vật giữ hướng');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 1280, height: 720 } });
    const h0 = await p.evaluate(() => window.__viTriNv().huong);
    const x0 = await p.evaluate(() => window.__dk.xoay);
    await p.click('#mo-nhan-vat');
    let mau = 0; let nvQuay = 0; let moSom = false;
    for (let i = 0; i < 40; i += 1) {
      const s = await p.evaluate(() => ({ c: window.__chuyen(), h: window.__viTriNv().huong, x: window.__dk.xoay }));
      nvQuay = Math.max(nvQuay, Math.abs(Math.atan2(Math.sin(s.h - h0), Math.cos(s.h - h0))));
      if (s.c.mo && s.c.dang) moSom = true;
      if (s.c.mo) break;
      mau += 1;
      await p.waitForTimeout(150);
    }
    kiem(mau >= 2, 'camera có thời gian quay (không nhảy tức thì)', `${mau} mẫu`);
    kiem(nvQuay < 0.05, 'nhân vật KHÔNG tự quay', nvQuay.toFixed(3));
    kiem(!moSom, 'hộp chỉ mở khi camera quay xong');
    await p.waitForFunction(() => document.querySelector('#tao-nhan-vat').open, null, { timeout: 120000 });
    const s = await p.evaluate(() => ({ x: window.__dk.xoay, h: window.__viTriNv().huong }));
    const lech = Math.abs(Math.atan2(Math.sin(s.x - s.h - Math.PI), Math.cos(s.x - s.h - Math.PI)));
    kiem(lech < 0.1, 'camera ở TRƯỚC MẶT nhân vật', `lệch ${lech.toFixed(3)} rad (xoay ${x0.toFixed(2)} -> ${s.x.toFixed(2)})`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot8-p2-nhan-vat.png` });
    await p.context().close();
  },

  async muiTen() {
    console.log('MŨI TÊN ĐỊNH VỊ KHI PHÓNG XA');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 1280, height: 720 } });
    const gan = await p.evaluate(() => window.__canh.getObjectByName('mui-ten-dinh-vi').visible);
    kiem(!gan, 'gần: không có mũi tên');
    await p.evaluate(() => { window.__dk.khoangCach = 150; window.__dk.ngang90 = 0.7; });
    await choTg(p, 1.5);
    const y = [];
    for (let i = 0; i < 6; i += 1) { y.push(await p.evaluate(() => { const m = window.__canh.getObjectByName('mui-ten-dinh-vi'); return m.visible ? m.position.y : null; })); await choTg(p, 0.15); }
    kiem(y.every((v) => v !== null), 'phóng xa: mũi tên hiện', y.map((v) => v?.toFixed(2)).join(' '));
    kiem(Math.max(...y) - Math.min(...y) > 0.3, 'mũi tên nảy lên / xuống');
    if (ANH) await p.screenshot({ path: `${ANH}/dot8-p2-mui-ten.png` });
    await p.context().close();
  },

  async baoSai() {
    console.log('BÁO SAI: thẻ nhắc -> hộp lý do -> POST');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 1280, height: 720 } });
    let than = null;
    await p.route('**/api/bao-sai', (r) => { than = JSON.parse(r.request().postData() ?? '{}'); r.fulfill({ status: 201, contentType: 'application/json', body: '{"status":"success","data":{"id":1}}' }); });
    await p.waitForFunction(() => window.__viPham.sanSang(), null, { timeout: 120000 });
    await p.evaluate(() => window.__viPham.hien({ loai: 'qua-toc-do', t: 0, ten: 'Đường thử', tocDoKmh: 55, gioiHan: 40 }));
    await p.click('#nhac-vp-sai');
    kiem(await p.evaluate(() => document.querySelector('#hop-bao-sai').open), 'mở hộp nhập lý do');
    await p.click('#bs-goi-y button:nth-child(4)');
    await p.click('#bs-gui');
    await p.waitForFunction(() => !document.querySelector('#hop-bao-sai').open, null, { timeout: 30000 });
    kiem(than && than.loai === 'qua-toc-do' && than.lyDo.length >= 5 && than.tocDo === 55 && than.gioiHan === 40 && Number.isFinite(than.x), 'gửi đúng thân', JSON.stringify(than));
    await p.context().close();
  },

  async gioiThieu() {
    console.log('TRANG GIỚI THIỆU');
    const p = await moi('/', { kho: {}, khung: { width: 390, height: 844 }, choGame: false });
    const s = await p.evaluate(() => ({ h1: document.querySelector('h1').textContent, dk: Boolean(document.querySelector('#ban-quyen')), rong: document.documentElement.scrollWidth }));
    kiem(s.h1.includes('Xin chào Nhà khám phá'), 'tiêu đề chào', s.h1);
    kiem(s.dk, 'có điều khoản tài nguyên');
    kiem(s.rong <= 390, 'điện thoại: không cuộn ngang', String(s.rong));
    if (ANH) await p.screenshot({ path: `${ANH}/dot8-p2-gioi-thieu.png`, fullPage: true });
    void GOC;
    await p.context().close();
  },
});
