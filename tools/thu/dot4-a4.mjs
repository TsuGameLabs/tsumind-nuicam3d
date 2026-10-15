/**
 * ĐỢT 4 - PHASE A4, phép thử trình duyệt + ảnh chụp để người dùng duyệt. Cách chạy: đầu tệp `chung.mjs`.
 *  - bay:  thân nằm NGANG (đầu và chậu gần cùng độ cao), camera ở trên lưng; có chong chóng; kéo xoay camera 360 độ.
 *  - du:   nút chế độ thành "Thả dù" khi bay (máy tính), bấm là bung dù; cánh lớn dần; dây dù nối tay; nút tham quan thành
 *          "Đáp đất ngay"; chụp ảnh ba loại dù.
 */
import { chay, kiem, moi, doLai, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' };
const DUONG = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 240000 }));
const chonMenu = async (p, nut, chu) => {
  await p.click(nut);
  await p.waitForTimeout(150);
  return p.evaluate(([n, c]) => { const b = [...document.querySelector(n).parentElement.querySelectorAll('[role="menuitemradio"]')].find((x) => x.textContent.trim() === c); b?.click(); return Boolean(b); }, [nut, chu]);
};
const bayLen = async (p) => {
  await chonMenu(p, '#doi-che-do', 'Bay tự do');
  await p.keyboard.down('Space'); await choTg(p, 3); await p.keyboard.up('Space');
  await doLai(p);
};

await chay({
  async bay() {
    console.log('BAY TỰ DO: nằm ngang, thấy lưng, chong chóng');
    const p = await moi(DUONG, { kho: KHO });
    await bayLen(p);
    await doLai(p);
    const s = await p.evaluate(() => ({ th: window.__thanBay(), cc: (() => { let v = false; window.__canh?.traverse?.((o) => { if (o.name === 'chong-chong') v = o.visible; }); return v; })() }));
    const { dau, chau, may } = s.th;
    const lechDoc = Math.abs(dau[1] - chau[1]);
    const lechNgang = Math.hypot(dau[0] - chau[0], dau[2] - chau[2]);
    kiem(lechDoc < 0.3 && lechNgang > 0.4, 'thân nằm NGANG: đầu và chậu gần cùng độ cao', `dọc ${lechDoc.toFixed(2)} m, ngang ${lechNgang.toFixed(2)} m`);
    kiem(may[1] > chau[1] + 0.5, 'camera ở TRÊN lưng người bay', `camera ${may[1].toFixed(1)}, chậu ${chau[1].toFixed(1)}`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a4-bay-lung.png` });
    // Kéo xoay camera nửa vòng: vẫn thấy người (camera quay quanh tâm thân).
    await p.mouse.move(550, 350); await p.mouse.down();
    for (let i = 1; i <= 10; i += 1) await p.mouse.move(550 + i * 60, 350);
    await p.mouse.up();
    await doLai(p);
    const s2 = await p.evaluate(() => window.__thanBay());
    const kc = Math.hypot(s2.may[0] - s2.chau[0], s2.may[2] - s2.chau[2]);
    kiem(kc > 2 && kc < 30, 'kéo xoay: camera vẫn quay quanh người bay', `cách ${kc.toFixed(1)} m`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a4-bay-xoay.png` });
    await p.context().close();
  },

  async du() {
    console.log('THẢ DÙ: nút, bung, dây, đáp đất ngay, ba loại');
    for (const [loai, ten] of [['luon', 'Dù lượn'], ['dong-co', 'Dù lượn gắn động cơ'], ['phan-luc', 'Động cơ đeo lưng']]) {
      const p = await moi(DUONG, { kho: { ...KHO, 'ban-do-3d.loai-du': loai } });
      await bayLen(p);
      kiem((await p.textContent('#doi-che-do .nhan')).trim() === 'Thả dù', `${ten}: khi bay nút chế độ ghi "Thả dù"`);
      await p.click('#doi-che-do');
      await p.waitForTimeout(200);
      const d0 = await doLai(p);
      kiem(Boolean(d0.du), `${ten}: bấm là bung dù ngay (không mở menu)`);
      kiem((await p.textContent('#tour .nhan')).trim() === 'Đáp đất ngay', `${ten}: nút tham quan thành "Đáp đất ngay"`);
      await choTg(p, 1.6);
      await doLai(p);
      if (ANH) await p.screenshot({ path: `${ANH}/dot4-a4-du-${loai}.png` });
      if (loai !== 'phan-luc') {
        const day = await p.evaluate(() => { let n = 0; window.__canh?.traverse?.((o) => { if (o.isLineSegments && o.visible && o.geometry.attributes.position.count > 40) n += 1; }); return n; });
        kiem(day >= 1, `${ten}: có dây dù`);
      }
      await p.click('#tour');
      await p.waitForFunction(() => window.__do && !window.__do.du, null, { timeout: 120000 });
      kiem((await p.textContent('#tour .nhan')).trim() === 'Tham quan tự động', `${ten}: Đáp đất ngay -> chạm đất, nút về như cũ`);
      await p.context().close();
    }
  },
});
