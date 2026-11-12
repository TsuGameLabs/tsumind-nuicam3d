/**
 * AS1 (11/11/2026) - ÁNH SÁNG + BÓNG. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 *   bong   - (a) bóng tiếp xúc: có vệt tối NGAY dưới chân, nhạt dần khi nhảy / bay lên; vẫn có ở mức đồ họa THẤP
 *   den    - (b) cos / pha / passing: ảnh so sánh ban đêm; cos chúc xuống gần, pha soi xa + sáng hơn
 *   choi   - (b) (c) chói theo góc nhìn: nhìn thẳng vào đèn thì chói, ra sau xe thì không; ngôi thứ NHẤT không tự lóa
 *   gam    - (b) (c) đèn ô tô thấp sát gầm; đèn của chính xe KHÔNG chiếu vào thân xe (lớp riêng)
 */
import { chay, kiem, moi, sanSang, ANH, DA_QUA_MAN_DAU } from './chung.mjs';

const DEM = '/tham-quan.html?gio=21&x=-1812&z=-679&dong=0';
const KHO = { ...DA_QUA_MAN_DAU, 'ban-do-3d.tu-xoay': '0', 'ban-do-3d.hoat-canh-xe': '0' };
const choTg = (p, g) => p.evaluate((x) => new Promise((ok) => { const t0 = window.__tg; const f = () => (window.__tg - t0 >= x ? ok(1) : requestAnimationFrame(f)); f(); }), g);
const bong = (p) => p.evaluate(() => {
  const n = window.__canh.getObjectByName('bong-cham');
  const m = n?.children?.[0];
  return m ? { hien: m.visible, mo: m.material.opacity, co: m.scale.x, y: m.position.y } : null;
});

export const nhom = {
  async bong() {
    console.log('(a) BÓNG TIẾP XÚC DƯỚI CHÂN');
    const p = await moi('/tham-quan.html?gio=12&x=-1812&z=-679&dong=0', { khung: { width: 900, height: 520 }, kho: KHO });
    await sanSang(p);
    await choTg(p, 1.5);
    const dat = await bong(p);
    kiem(dat && dat.hien && dat.mo > 0.2, 'đứng trên đất: có vệt bóng ĐẬM dưới chân', JSON.stringify(dat));
    const chan = await p.evaluate(() => window.__vl.chan());
    const mat = await p.evaluate(() => { const q = window.__vl.viTri(); return window.__caoMat(q.x, q.z); });
    kiem(dat && Math.abs(dat.y - (mat + 0.02)) < 0.05, 'vệt bóng nằm ngay TRÊN mặt đất (nhích 2 cm)', `${dat?.y.toFixed(2)} / ${(mat + 0.02).toFixed(2)}`);
    kiem(Math.abs(chan - mat) < 0.4, 'nhân vật đang đứng trên mặt đất', `chân ${chan.toFixed(2)} / đất ${mat.toFixed(2)}`);
    if (ANH) await p.screenshot({ path: `${ANH}/as1-bong-dat.png` });
    // Bay lên: vệt loe ra và nhạt dần rồi tắt.
    await p.evaluate(() => { window.__chonXe('di-bo'); document.getElementById('doi-che-do').click(); });
    await choTg(p, 1);
    await p.evaluate(() => { window.__dk.nhay = true; });
    await choTg(p, 2.5);
    const cao = await bong(p);
    await p.evaluate(() => { window.__dk.nhay = false; });
    kiem(cao && (!cao.hien || cao.mo < (dat?.mo ?? 1)), 'bay lên: vệt bóng NHẠT đi hoặc tắt', JSON.stringify(cao));
    if (cao && cao.hien) kiem(cao.co > (dat?.co ?? 0), 'bay lên: vệt bóng LOE rộng ra', `${dat?.co.toFixed(2)} -> ${cao.co.toFixed(2)}`);
    else kiem(true, 'đã lên quá cao: vệt bóng tắt hẳn');
    await p.context().close();
    // Mức đồ họa THẤP (bản đồ bóng tắt): vẫn phải có vệt bóng.
    const q = await moi('/tham-quan.html?gio=12&x=-1812&z=-679&dong=0', { khung: { width: 900, height: 520 }, kho: { ...KHO, 'ban-do-3d.do-hoa': 'thap' } });
    await sanSang(q);
    await q.evaluate(() => { document.getElementById('mo-cai-dat').click(); });
    await q.selectOption('#chon-muc', 'thap');
    await q.evaluate(() => document.getElementById('dong-cai-dat').click());
    await choTg(q, 2);
    const thap = await bong(q);
    kiem((await q.evaluate(() => window.__do.muc)) === 'thap', 'đã về mức đồ họa Thấp', String(await q.evaluate(() => window.__do.muc)));
    kiem(thap && thap.hien && thap.mo > 0.2, 'mức THẤP: vẫn có vệt bóng dưới chân', JSON.stringify(thap));
    kiem(!(await q.evaluate(() => window.__ve.shadowMap.enabled)), 'mức THẤP: bản đồ bóng TẮT (nên mới cần vệt bóng)');
    if (ANH) await q.screenshot({ path: `${ANH}/as1-bong-thap.png` });
    await q.context().close();
  },

  async den() {
    console.log('(b) COS / PHA / PASSING BAN ĐÊM');
    const p = await moi(DEM, { khung: { width: 1000, height: 560 }, kho: KHO });
    await sanSang(p);
    // Đèn chiếu CHỈ bật từ mức đồ họa Vừa trở lên (`coDenChieu` trong vòng lặp) - máy thử mặc định chạy mức Thấp.
    await p.evaluate(() => document.getElementById('mo-cai-dat').click());
    await p.selectOption('#chon-muc', 'vua');
    await p.evaluate(() => document.getElementById('dong-cai-dat').click());
    await choTg(p, 1.5);
    kiem((await p.evaluate(() => window.__do.muc)) === 'vua', 'đặt mức đồ họa Vừa (đèn chiếu chỉ bật từ Vừa)', String(await p.evaluate(() => window.__do.muc)));
    await p.evaluate(() => window.__chonXe('o-to'));
    await choTg(p, 1.2);
    // Cảnh có NHIỀU đèn SpotLight (mỗi đèn đường một cái) nên phải đọc đúng đèn chiếu của xe người chơi qua móc thử.
    const doDen = () => p.evaluate(() => window.__denMinh()?.chieu ?? null);
    if (ANH) await p.screenshot({ path: `${ANH}/as1-den-tat.png` });
    await p.keyboard.press('KeyL');
    await choTg(p, 1);
    const cos = await doDen();
    kiem(cos && cos.cd > 0, 'bật cos: đèn chiếu sáng lên', JSON.stringify(cos));
    if (ANH) await p.screenshot({ path: `${ANH}/as1-den-cos.png` });
    await p.keyboard.press('KeyK');
    await choTg(p, 1);
    const pha = await doDen();
    kiem(pha && cos && pha.cd > cos.cd, 'pha SÁNG hơn cos', `${cos?.cd} -> ${pha?.cd}`);
    kiem(pha && cos && pha.tam > cos.tam, 'pha soi XA hơn cos', `${cos?.tam} -> ${pha?.tam}`);
    kiem(pha && cos && pha.goc > cos.goc, 'pha chùm RỘNG hơn cos', `${cos?.goc.toFixed(2)} -> ${pha?.goc.toFixed(2)}`);
    // Cos chúc xuống NHIỀU hơn pha: so độ cao đích so với đèn.
    const chucCos = cos ? cos.vtY - cos.dichY : 0;
    const chucPha = pha ? pha.vtY - pha.dichY : 0;
    kiem(chucCos > chucPha, 'cos CHÚC XUỐNG mặt đường nhiều hơn pha', `${chucCos.toFixed(2)} / ${chucPha.toFixed(2)} m`);
    if (ANH) await p.screenshot({ path: `${ANH}/as1-den-pha.png` });
    await p.keyboard.press('KeyK');
    await choTg(p, 0.6);
    await p.keyboard.press('KeyJ');
    await choTg(p, 0.15);
    if (ANH) await p.screenshot({ path: `${ANH}/as1-den-passing.png` });
    kiem(true, 'đã chụp ảnh so sánh tắt / cos / pha / passing');
    await p.context().close();
  },

  async choi() {
    console.log('(b) (c) CHÓI THEO GÓC NHÌN');
    const p = await moi(DEM, { khung: { width: 900, height: 520 }, kho: KHO });
    await sanSang(p);
    await p.evaluate(() => window.__chonXe('o-to'));
    await choTg(p, 1);
    await p.keyboard.press('KeyL');
    await p.keyboard.press('KeyK'); // sang PHA cho quầng chói rõ
    await choTg(p, 0.8);
    // Cảnh có nhiều nhóm `den-xe` (mỗi loại xe người chơi + xe NPC) - phải đọc đúng xe mình đang đi qua móc thử.
    const doQuang = () => p.evaluate(() => window.__denMinh()?.quang ?? []);
    // Camera đứng SAU xe (mặc định) -> nhìn vào đuôi, không chói đèn pha.
    const sau = await doQuang();
    kiem(Array.isArray(sau) && sau.length > 0, 'đọc được các sprite chói của đèn xe', JSON.stringify(sau?.slice(0, 2)));
    // Đưa camera ra TRƯỚC mũi xe (nhìn thẳng vào đèn pha). Camera đứng ở `người + (sin xoay, cos xoay) * kc`, mũi xe hướng
    // `(-sin h, -cos h)` nên muốn camera ở phía trước thì `xoay = h + PI`.
    await p.evaluate(() => { window.__dk.xoay = window.__denMinh().huongXe + Math.PI; window.__dk.ngang90 = 0.05; });
    await choTg(p, 1);
    const truoc = await doQuang();
    const muc = (ds) => Math.max(0, ...(ds ?? []).map((x) => (x.hien ? x.mo : 0)));
    const maxSau = muc(sau);
    const maxTruoc = muc(truoc);
    kiem(maxSau < 0.01, 'đứng SAU xe: đèn pha KHÔNG chói vào camera', `${maxSau.toFixed(2)}`);
    kiem(maxTruoc > maxSau, 'nhìn thẳng vào mũi xe: CHÓI hẳn lên', `${maxSau.toFixed(2)} -> ${maxTruoc.toFixed(2)}`);
    if (ANH) await p.screenshot({ path: `${ANH}/as1-choi-truoc.png` });
    // Ngôi thứ NHẤT: không tự lóa.
    await p.keyboard.press('KeyV');
    await choTg(p, 1.2);
    const fpv = await doQuang();
    kiem((await p.evaluate(() => window.__do.goc)) === 'thu-nhat', 'đã sang ngôi thứ nhất');
    kiem((fpv ?? []).every((x) => !x.hien || x.mo <= 0.26), 'ngôi thứ NHẤT: đèn của chính xe KHÔNG lóa vào mắt', JSON.stringify(fpv?.slice(0, 2)));
    if (ANH) await p.screenshot({ path: `${ANH}/as1-fpv.png` });
    await p.context().close();
  },

  async gam() {
    console.log('(b) (c) ĐÈN Ô TÔ SÁT GẦM + KHÔNG SOI THÂN XE');
    const p = await moi(DEM, { khung: { width: 900, height: 520 }, kho: KHO });
    await sanSang(p);
    await p.evaluate(() => window.__chonXe('o-to'));
    await choTg(p, 1.2);
    const v = await p.evaluate(() => window.__denMinh());
    kiem(Boolean(v), 'đọc được đèn của xe người chơi', JSON.stringify(v?.lop));
    const yDen = await p.evaluate(() => {
      const nhom = window.__canh.getObjectByName('den-xe');
      return nhom ? Math.min(...nhom.children.filter((o) => o.isMesh).map((o) => o.position.y)) : null;
    });
    kiem(typeof yDen === 'number', 'có đèn trên xe', String(yDen));
    if (v) {
      kiem((v.lop.than & v.lop.den) === 0, 'đèn chiếu của xe KHÔNG soi thân xe (lớp rời nhau)', `than ${v.lop.than} & den ${v.lop.den}`);
      const troi = await p.evaluate(() => window.__canh.children.filter((o) => o.isDirectionalLight)[0]?.layers.mask ?? 0);
      kiem((v.lop.than & troi) !== 0, 'nhưng MẶT TRỜI vẫn soi thân xe', `than ${v.lop.than} & troi ${troi}`);
    }
    await p.context().close();
  },
};

await chay(nhom);
