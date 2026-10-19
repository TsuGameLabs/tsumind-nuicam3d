/**
 * ĐỢT 3 ngày 14/10/2026 - PHASE 2, phép thử trình duyệt. Cách chạy: đầu tệp `chung.mjs`.
 *  - bay:     nút chế độ riêng; bay lên cao; góc nhìn thứ ba / thứ nhất dùng được khi bay; thôi bay = thả dù (nút Bay khóa), đáp
 *             ĐÚNG chỗ đang bay.
 *  - lui:     bay lùi ở góc thứ nhất: camera tự lùi ra sau (thấy toàn thân), thôi lùi thì về lại.
 *  - tuong:   đứng sát một căn nhà, xoay camera một vòng: có hướng camera bị vật cản kéo lại gần, và camera không bao giờ vào trong nhà.
 *  - lai:     máy tính: gợi ý phím mép trái + nút "Đi bộ", phím E xuống xe; Q bóp còi. Cảm ứng: nút Còi thay Nhảy, "Chạy nhanh";
 *             kiểu lái nút mũi tên + chân ga chạy được xe.
 *  - den:     20 giờ: đèn xe bật; 10 giờ: tắt.
 *  - truon:   giữ C + W: nằm trườn, đi chậm.
 */
import { chay, kiem, moi, doLai, cach, ANH } from './chung.mjs';

// Đợt 4 Phase A5: chọn xe ở menu có hoạt cảnh gọi xe - các phép thử cũ cần lên xe NGAY nên tắt hoạt cảnh.
const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}', 'ban-do-3d.hoat-canh-xe': '0' };
// Giữa Đường tỉnh 948 (chỗ trống, xem dot2-phase-2.mjs).
const DUONG = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const chonMenu = async (p, nut, chu) => {
  await p.click(nut);
  await p.waitForTimeout(150);
  const ok = await p.evaluate(([n, c]) => {
    const b = [...document.querySelector(n).parentElement.querySelectorAll('[role="menuitemradio"]')].find((x) => x.textContent.trim() === c);
    if (!b) return false;
    b.click();
    return true;
  }, [nut, chu]);
  await p.waitForTimeout(150);
  return ok;
};
/** Giữ phím cho tới khi trò chơi đã chạy `giay` giây (đồng hồ TRÒ CHƠI - máy chậm vẫn đúng). */
const giu = async (p, phim, giay) => {
  for (const k of phim) await p.keyboard.down(k);
  const t0 = await p.evaluate(() => window.__tg);
  await p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 240000 });
  for (const k of phim) await p.keyboard.up(k);
};
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 240000 }));

await chay({
  async bay() {
    console.log('CHẾ ĐỘ: bay tự do, góc nhìn cho cả hai chế độ, thả dù');
    const p = await moi(DUONG, { kho: KHO });
    kiem(await p.evaluate(() => document.querySelector('#doi-che-do .nhan').textContent === 'Đi bộ'), 'nút chế độ ghi "Đi bộ" lúc đầu');
    kiem(await p.evaluate(() => document.querySelector('#doi-xe .nhan').textContent === 'Chọn phương tiện'), 'nút phương tiện khi đi bộ ghi "Chọn phương tiện" (không trùng chữ "Đi bộ")');
    kiem(await p.evaluate(() => [...document.querySelectorAll('#doi-camera + .menu [role="menuitemradio"]')].map((b) => b.textContent).join('|')) === 'Góc nhìn thứ ba|Góc nhìn thứ nhất', 'menu góc nhìn còn hai mục: thứ ba, thứ nhất');
    const d0 = await doLai(p);
    kiem(await chonMenu(p, '#doi-che-do', 'Bay tự do'), 'chọn "Bay tự do"');
    await giu(p, ['Space'], 2.5);
    const d1 = await doLai(p);
    kiem(d1.camera === 'bay' && d1.goc === 'thu-ba' && d1.mayY > d0.mayY + 40, 'đang bay ở góc nhìn THỨ BA, đã bay lên cao', `máy ảnh ${Math.round(d0.mayY)} -> ${Math.round(d1.mayY)} m`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p2-bay-thu-ba.png` });
    await chonMenu(p, '#doi-camera', 'Góc nhìn thứ nhất');
    const d2 = await doLai(p);
    kiem(d2.camera === 'bay' && d2.goc === 'thu-nhat', 'đổi sang góc nhìn THỨ NHẤT mà vẫn đang bay');
    await giu(p, ['KeyW'], 1.5);
    const truocDu = await p.evaluate(() => ({ x: window.__do.may[0], z: window.__do.may[2] }));
    await chonMenu(p, '#doi-che-do', 'Đi bộ');
    const d3 = await doLai(p);
    kiem(d3.cheDoDC === 'di-bo' && d3.du && d3.du.y > 20, 'thôi bay ở trên cao: BUNG DÙ', JSON.stringify(d3.du));
    await p.click('#doi-che-do');
    kiem(await p.evaluate(() => [...document.querySelectorAll('#doi-che-do + .menu [role="menuitemradio"]')].find((b) => b.textContent === 'Bay tự do').getAttribute('aria-disabled') === 'true'), 'đang thả dù: mục "Bay tự do" bị khóa');
    await p.keyboard.press('Escape');
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p2-tha-du.png` });
    const vet = [];
    for (let k = 0; k < 600; k += 1) { const v = await p.evaluate(() => window.__do && window.__do.du); if (!v) break; vet.push(v); await p.waitForTimeout(500); }
    await p.waitForFunction(() => window.__do && window.__do.du === null, null, { timeout: 300000 });
    const d4 = await doLai(p);
    console.log('  vết dù:', JSON.stringify([vet[0], vet[vet.length - 1]]), 'trước dù', JSON.stringify(truocDu), 'sau', JSON.stringify(d4.may));
    kiem(cach(d4, truocDu) < 8, 'đáp xuống ĐÚNG chỗ đang bay (không về chỗ cũ)', `${cach(d4, truocDu).toFixed(1)} m; chỗ cũ cách ${cach(d4, d0).toFixed(0)} m`);
    kiem(cach(d4, d0) > 20, 'vị trí mới khác hẳn chỗ cất cánh');
    await p.context().close();
  },
  async lui() {
    console.log('BAY LÙI ở góc nhìn thứ nhất: camera tự lùi ra sau');
    const p = await moi(DUONG, { kho: KHO });
    await chonMenu(p, '#doi-camera', 'Góc nhìn thứ nhất');
    await chonMenu(p, '#doi-che-do', 'Bay tự do');
    await giu(p, ['Space'], 1);
    const a = await doLai(p);
    await p.keyboard.down('KeyS');
    await choTg(p, 1.5);
    const b = await doLai(p);
    await p.keyboard.up('KeyS');
    await choTg(p, 2);
    const c = await doLai(p);
    kiem(a.kcCam < 0.5 && b.kcCam > 3 && c.kcCam < 1, 'thứ nhất: camera ở đầu; bay lùi thì lùi ra sau > 3 m; thôi lùi thì về lại', `${a.kcCam} -> ${b.kcCam} -> ${c.kcCam}`);
    await p.context().close();
  },
  async tuong() {
    console.log('CAMERA KHÔNG NHÌN XUYÊN TƯỜNG');
    const p = await moi(DUONG, { kho: KHO });
    const nha = await p.evaluate(() => window.__nhaGan(-1812, -679));
    kiem(Boolean(nha), 'có nhà mẫu gần', JSON.stringify(nha && { x: Math.round(nha.x), z: Math.round(nha.z), rong: nha.rong, sau: nha.sau }));
    // Đứng ngay ngoài mặt trước căn nhà, 1,2 m cách tường.
    const [fx, fz] = [-Math.sin(nha.huong), -Math.cos(nha.huong)];
    const dung = { x: nha.x + fx * (nha.sau / 2 + 1.2), z: nha.z + fz * (nha.sau / 2 + 1.2) };
    await p.evaluate(([x, z]) => window.__den(x, z), [dung.x, dung.z]);
    await p.evaluate(() => { window.__dk.khoangCach = 9; window.__dk.ngang90 = 0.15; });
    let nhoNhat = 99;
    let trongNha = 0;
    const trong = (q, g) => {
      // Điểm trong đa giác bốn góc (xét chéo).
      let c = false;
      for (let i = 0, j = g.length - 1; i < g.length; j = i, i += 1) if ((g[i][1] > q.z) !== (g[j][1] > q.z) && q.x < ((g[j][0] - g[i][0]) * (q.z - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) c = !c;
      return c;
    };
    for (let i = 0; i < 12; i += 1) {
      await p.evaluate((g) => { window.__dk.xoay = g; window.__dk.lucKeo = performance.now(); }, (i / 12) * Math.PI * 2);
      const d = await doLai(p);
      nhoNhat = Math.min(nhoNhat, d.kcCam);
      if (trong({ x: d.may[0], z: d.may[2] }, nha.goc) && d.may[1] < 4) trongNha += 1;
    }
    kiem(nhoNhat < 6, 'có hướng camera bị tường kéo lại gần', `ngắn nhất ${nhoNhat} m (đặt 9 m)`);
    kiem(trongNha === 0, 'camera KHÔNG lần nào nằm trong nhà', `${trongNha}/12`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p2-tuong.png` });
    await p.context().close();
  },
  async lai() {
    console.log('GIAO DIỆN LÁI XE');
    const p = await moi(DUONG, { kho: KHO, khung: { width: 1280, height: 720 } });
    await chonMenu(p, '#doi-xe', 'Xe máy');
    await doLai(p);
    const gd = await p.evaluate(() => ({ lai: document.querySelector('#vung').classList.contains('dang-lai'), goiY: getComputedStyle(document.querySelector('#goi-y-phim')).display, diBo: !document.querySelector('#xuong-xe').hidden, r: innerWidth - document.querySelector('#goi-y-phim').getBoundingClientRect().right }));
    kiem(gd.lai && gd.goiY === 'flex' && gd.r < 20 && gd.diBo, 'máy tính đang lái: gợi ý phím hiện sát mép PHẢI (đợt 4: chuyển khỏi cột nút bên trái), có nút "Đi bộ"', JSON.stringify(gd));
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p2-lai-may-tinh.png` });
    await p.keyboard.down('KeyQ');
    const c = await doLai(p);
    await p.keyboard.up('KeyQ');
    kiem(c.coi === 'xe-may', 'giữ Q: còi xe máy kêu', String(c.coi));
    await p.keyboard.press('KeyE');
    const e = await doLai(p);
    kiem(e.phuongTien === 'di-bo' && !e.laiGd && await p.evaluate(() => document.querySelector('#xuong-xe').hidden), 'phím E: xuống xe, đi bộ; nút "Đi bộ" ẩn');
    await p.context().close();

    const m = await moi(DUONG, { kho: KHO, khung: { width: 844, height: 390 }, camUng: true });
    await chonMenu(m, '#doi-xe', 'Ô tô 7 chỗ');
    await doLai(m);
    const cu = await m.evaluate(() => ({ coi: getComputedStyle(document.querySelector('[data-nut="coi"]')).display, nhay: getComputedStyle(document.querySelector('[data-nut="nhay"]')).display, chay: document.querySelector('[data-nut="chay"]').textContent }));
    kiem(cu.coi === 'block' && cu.nhay === 'none' && /^Đèn/.test(cu.chay), 'cảm ứng đang lái: nút Còi thay Nhảy, "Chạy" thành nút Đèn (đợt 4 Phase A5)', JSON.stringify(cu));
    await m.evaluate(() => { const s = document.querySelector('#kieu-lai'); s.value = 'nut'; s.dispatchEvent(new Event('change')); });
    const nut = await m.evaluate(() => ({ ban: getComputedStyle(document.querySelector('#ban-lai')).display, can: getComputedStyle(document.querySelector('[data-can]')).display }));
    kiem(nut.ban === 'block' && nut.can === 'none', 'kiểu lái NÚT: cụm mũi tên + chân ga / phanh thay cần điều khiển', JSON.stringify(nut));
    const ga = await m.evaluate(() => { const r = document.querySelector('[data-lai="ga"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const cdp = await m.context().newCDPSession(m);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: Math.round(ga.x), y: Math.round(ga.y), id: 1 }] });
    await choTg(m, 2.5);
    const g = await doLai(m);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    kiem(g.lai && g.lai.toc > 2, 'giữ chân ga: xe chạy', JSON.stringify(g.lai));
    if (ANH) await m.screenshot({ path: `${ANH}/dot3-p2-lai-nut.png` });
    await m.context().close();
  },
  async den() {
    console.log('ĐÈN XE 18:00 - 06:00');
    for (const [gio, mong] of [[20, true], [5.8, true], [10, false], [18.1, true]]) {
      const p = await moi(DUONG.replace('gio=10', `gio=${gio}`), { kho: KHO });
      const d = await doLai(p);
      const sang = await p.evaluate(() => window.__xeCoDen?.() ?? null);
      kiem(d.denXe === mong, `${gio} giờ: đèn xe ${mong ? 'BẬT' : 'tắt'}`, String(sang));
      await p.context().close();
    }
  },
  async truon() {
    console.log('NẰM TRƯỜN (phím C)');
    const p = await moi(DUONG, { kho: KHO });
    const a = await doLai(p);
    await p.keyboard.down('KeyC');
    await giu(p, ['KeyW'], 3);
    const b = await doLai(p);
    await p.keyboard.up('KeyC');
    const v = cach(a, b) / 3;
    kiem(b.truon && v > 0.4 && v < 2.2, 'giữ C + W: đang trườn, đi chậm', `${v.toFixed(2)} m/giây`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p2-truon.png` });
    await p.context().close();
  },
});
