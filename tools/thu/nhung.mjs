/**
 * THỬ TRANG NHÚNG /nhung (kế hoạch M, 20/10/2026) qua trang chủ giả `tools/thu/nhung/chu.html` - KHÁC NGUỒN (chủ localhost:3010,
 * khung 127.0.0.1:3010) giống trungtamdieuhanh.xanuicam.vn nhúng 3d.xanuicam.vn. Thử: sẵn sàng + khung sạch (N1), mặc định 2D MapLibre +
 * nền OpenFreeMap (N2), 7 nhãn ấp, lệnh SDK (chọn / bay tới / tô màu chia lớp / 2D <-> 3D / chụp ảnh / lớp), rê chuột, bấm nhãn -> sự
 * kiện về trang chủ; nhóm `cap-nhat` (3D): sửa ở studio áp tại chỗ. Kế hoạch P1: lăn / Ctrl + lăn / chụm hai ngón phóng BẢN ĐỒ, trang
 * chủ không cuộn / phóng (`nhung`, `3d-cu-chi`, `cham`), 3D bấm ấp không gửi chonAp, nút Lớp viền / nền ấp (`lop`), `hop-tac=1` kiểu cũ.
 *   npm run dev   rồi   CHROME=... node tools/thu/nhung.mjs
 */
import { readFileSync } from 'node:fs';
import { br, chay, GOC, kiem, ANH } from './chung.mjs';

await chay({
  'nhung': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    await p.goto(`${GOC}/tools/thu/nhung/chu.html`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const ss = await p.evaluate(() => window.__chu.su.find((x) => x.su === 'sanSang'));
    kiem(ss.dsAp.length === 7 && ss.phienBanGiaoThuc === 1, 'sanSang: đủ 7 ấp, giao thức v1', ss.dsAp.map((a) => a.ten).join(', '));
    kiem(ss.trangThaiRanh === 'TAM', 'trạng thái ranh = TAM (chưa duyệt)');
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    kiem(!!f && new URL(f.url()).origin !== new URL(p.url()).origin, 'khung khác nguồn với trang chủ', f?.url());
    kiem((await f.locator('#dau-tam, .ghi-cong').count()) === 0, 'khung sạch: không dải ranh TẠM, không dòng ghi nguồn (N1)');
    kiem(!/Copernicus|OpenStreetMap|TẠM/.test(await f.textContent('#khung')), 'không chữ nguồn dữ liệu / TẠM trong khung');
    kiem(await f.getAttribute('#khung', 'data-che-do') === '2d' && (await f.locator('#lop-2d .maplibregl-canvas').count()) === 1, 'mặc định mở 2D (MapLibre)');
    kiem((await f.locator('#lop-2d .nhan-ap').count()) === 7, '7 nhãn tên ấp');
    kiem((await f.locator('.maplibregl-ctrl-attrib, .maplibregl-ctrl-logo').count()) === 0, '2D: không dòng ghi nguồn / logo MapLibre');
    await f.waitForFunction(() => performance.getEntriesByType('resource').some((e) => e.name.includes('tiles.openfreemap.org') && e.name.includes('.pbf')), null, { timeout: 120000 }).catch(() => null);
    kiem(await f.evaluate(() => performance.getEntriesByType('resource').some((e) => e.name.includes('tiles.openfreemap.org') && e.name.includes('.pbf'))), 'nền thế giới OpenFreeMap tải ô vector');

    await p.evaluate(() => window.__chu.bd.chonAp('Ấp An Lợi'));
    kiem(await f.getAttribute('#khung', 'data-chon') === 'an-loi', 'lệnh chonAp("Ấp An Lợi") -> chọn an-loi');
    kiem(await f.evaluate(() => document.querySelector('#lop-2d .nhan-ap[data-ma="an-loi"]').classList.contains('chon')), '2D: nhãn ấp đang chọn sáng vàng');
    await p.evaluate(() => window.__chu.bd.bayToiAp('vo dau'));
    await p.evaluate(() => window.__chu.bd.toMau({ 'Ấp An Hòa': 120, 'An Thạnh': 80, 'AN LỢI': 30, 'Toàn xã': 999 }, { tieuDe: 'Đã làm sạch', donVi: 'thửa' }));
    kiem(await f.isVisible('#chu-giai'), 'tô màu: hiện chú giải');
    kiem((await f.textContent('#chu-giai')).includes('120 thửa') && !(await f.textContent('#chu-giai')).includes('999'), 'chú giải bỏ dòng "Toàn xã" (giá trị lớn nhất 120)', await f.textContent('#chu-giai'));
    kiem((await f.locator('#chu-giai .chu-giai-lop li').count()) === 3, '3 giá trị -> 3 lớp màu');
    await p.evaluate(() => window.__chu.bd.toMau({ 1: 120, 2: 80, 3: 30, 4: 31, 5: 5, 6: 79, 7: 200 }, { tieuDe: 'Đã làm sạch', donVi: 'thửa' }));
    kiem((await f.locator('#chu-giai .chu-giai-lop li').count()) === 5, '7 giá trị -> chú giải 5 lớp (như video tham khảo)', (await f.textContent('#chu-giai')));
    await p.evaluate(() => window.__chu.bd.toMau({ 1: 120, 2: 80 }, { tieuDe: 'Liên tục', kieu: 'lien-tuc' }));
    kiem(await f.isVisible('#chu-giai .chu-giai-thanh'), 'thang.kieu = lien-tuc -> dải màu liên tục');
    await p.evaluate(() => window.__chu.bd.toMau({ 'Ấp An Hòa': 120, 'An Thạnh': 80, 'AN LỢI': 30 }, { tieuDe: 'Đã làm sạch', donVi: 'thửa' }));
    kiem((await f.textContent('#lop-2d .nhan-ap[data-ma="an-hoa"]')).includes('120'), 'nhãn ấp kèm số liệu');
    const anh2 = await p.evaluate(() => window.__chu.bd.chupAnh());
    kiem(anh2.startsWith('data:image/png;base64,') && anh2.length > 5000, '2D: chupAnh trả PNG', `${anh2.length} ký tự`);
    await p.evaluate(() => window.__chu.bd.datLop({ 'nhan-ap': false }));
    kiem(!(await f.isVisible('#lop-2d .nhan-ap[data-ma="an-hoa"]')), 'datLop nhan-ap=false ẩn nhãn');
    await p.evaluate(() => window.__chu.bd.datLop({ 'nhan-ap': true }));

    // Rê chuột trên một ấp: ô thông tin + sự kiện reChuot (dò quanh nhãn - nhãn che bản đồ ngay tại tâm).
    const hopF = await p.locator('#bd').boundingBox();
    await p.evaluate(() => window.__chu.bd.xemToanXa());
    await f.waitForTimeout(1500);
    const nh = await f.evaluate(() => { const q = document.querySelector('#lop-2d .nhan-ap[data-ma="an-thanh"]').getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
    for (const [dx, dy] of [[0, 40], [0, -40], [40, 0], [-40, 0], [0, 70]]) {
      await p.mouse.move(hopF.x + nh.x + dx, hopF.y + nh.y + dy, { steps: 3 });
      if (await f.waitForFunction(() => !document.getElementById('o-thong-tin').hidden, null, { timeout: 8000 }).then(() => true, () => false)) break;
    }
    kiem(await f.isVisible('#o-thong-tin') && (await f.textContent('#o-thong-tin')).includes('ha'), '2D: rê chuột hiện ô thông tin (tên, diện tích, số liệu)', await f.textContent('#o-thong-tin'));
    kiem(await p.evaluate(() => window.__chu.su.some((x) => x.su === 'reChuot' && x.ma)), '2D: trang chủ nhận reChuot');

    // 2D <-> 3D: nạp trễ, giữ tâm.
    await p.evaluate(() => window.__chu.bd.datCheDo('3d'));
    kiem((await f.textContent('#nut-che-do')) === '2D' && await f.getAttribute('#khung', 'data-che-do') === '3d', 'datCheDo("3d") -> 3D nạp trễ, nút đổi thành 2D');
    kiem(await f.isVisible('#lop-3d canvas.ve') && !(await f.isVisible('#lop-2d')), '3D hiện, 2D ẩn');
    kiem((await f.locator('#lop-3d .nhan-ap').count()) === 7 && (await f.textContent('#lop-3d .nhan-ap[data-ma="an-hoa"]')).includes('120'), '3D nhận đủ trạng thái (nhãn + số liệu đã gửi khi còn 2D)');
    const anh = await p.evaluate(() => window.__chu.bd.chupAnh());
    kiem(anh.startsWith('data:image/png;base64,') && anh.length > 5000, '3D: chupAnh trả PNG', `${anh.length} ký tự`);
    await f.click('#nut-che-do');
    await f.waitForFunction(() => document.getElementById('khung').dataset.cheDo === '2d', null, { timeout: 60000 }).catch(() => null);
    kiem(await f.isVisible('#lop-2d') && !(await f.isVisible('#lop-3d')), 'nút 2D/3D về lại 2D (giữ bản đã nạp)');
    kiem(await p.evaluate(() => window.__chu.su.filter((x) => x.su === 'cheDo').map((x) => x.cheDo).join(',')) === '2d', 'bấm nút -> trang chủ nhận sự kiện cheDo (lệnh datCheDo thì không)');
    await p.evaluate(() => window.__chu.bd.xemToanXa());
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-chu.png` });

    // Bấm nhãn trong khung -> sự kiện chonAp về trang chủ.
    // Nhãn đi theo camera: chờ hoạt ảnh "xem toàn xã" dừng (vị trí nhãn đứng yên qua hai lần đo) rồi mới bấm.
    for (let i = 0, truoc = ''; i < 60; i += 1) {
      await p.waitForTimeout(600);
      const r = await f.evaluate(() => { const q = document.querySelector('#lop-2d .nhan-ap[data-ma="tan-dinh"]').getBoundingClientRect(); return `${Math.round(q.x)},${Math.round(q.y)}`; });
      if (r === truoc) break;
      truoc = r;
    }
    await f.click('#lop-2d .nhan-ap[data-ma="tan-dinh"]', { force: true });
    await p.waitForFunction(() => window.__chu.su.some((x) => x.su === 'chonAp' && x.ma === 'tan-dinh'), null, { timeout: 60000 }).catch(() => null);
    kiem(await p.evaluate(() => window.__chu.su.some((x) => x.su === 'chonAp' && x.ma === 'tan-dinh')), 'bấm nhãn "Ấp Tân Định" -> trang chủ nhận chonAp');

    // P1.0: con lăn KHÔNG Ctrl trên bản đồ -> phóng bản đồ, trang chủ KHÔNG cuộn; Ctrl + lăn -> phóng bản đồ, trình duyệt không phóng.
    const hop = await p.locator('#bd').boundingBox();
    await p.mouse.click(5, 5);
    await p.mouse.move(hop.x + hop.width / 2, hop.y + hop.height / 2, { steps: 4 });
    const y0 = await p.evaluate(() => scrollY);
    const z0 = await f.evaluate(() => window.__bd2.getZoom());
    await p.mouse.wheel(0, -300);
    await f.waitForFunction((z) => window.__bd2.getZoom() > z + 0.2, z0, { timeout: 60000 }).catch(() => null);
    const z1 = await f.evaluate(() => window.__bd2.getZoom());
    kiem(z1 > z0 + 0.2, '2D: lăn chuột KHÔNG Ctrl phóng bản đồ', `${z0.toFixed(2)} -> ${z1.toFixed(2)}`);
    await p.mouse.wheel(0, 300);
    await p.waitForTimeout(800);
    kiem(await p.evaluate(() => scrollY) === y0, '2D: trang chủ KHÔNG cuộn khi con trỏ trên bản đồ', `scrollY ${y0}`);
    const z2 = await f.evaluate(() => window.__bd2.getZoom());
    await p.keyboard.down('Control');
    await p.mouse.wheel(0, -120);
    await p.keyboard.up('Control');
    await f.waitForFunction((z) => Math.abs(window.__bd2.getZoom() - z) > 0.05, z2, { timeout: 60000 }).catch(() => null);
    kiem(Math.abs(await f.evaluate(() => window.__bd2.getZoom()) - z2) > 0.05, '2D: Ctrl + lăn phóng BẢN ĐỒ');
    kiem(await p.evaluate(() => visualViewport.scale) === 1, 'Ctrl + lăn: trang chủ không phóng (visualViewport.scale = 1)');
    kiem(await f.isHidden('#goi-y') || !(await f.textContent('#goi-y')).includes('Ctrl'), 'không còn nhắc "Ctrl + cuộn"');
    // Bấm vào VÙNG ấp ở 2D (không phải nhãn) vẫn gửi chonAp (P1.1 chỉ đổi 3D).
    await p.evaluate(() => window.__chu.bd.xemToanXa());
    await f.waitForTimeout(1500);
    const truocBam = await p.evaluate(() => window.__chu.su.filter((x) => x.su === 'chonAp').length);
    const nh2 = await f.evaluate(() => { const q = document.querySelector('#lop-2d .nhan-ap[data-ma="an-thanh"]').getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
    for (const [dx, dy] of [[0, 40], [0, -40], [40, 0], [-40, 0]]) {
      await p.mouse.click(hop.x + nh2.x + dx, hop.y + nh2.y + dy);
      if (await p.waitForFunction((n) => window.__chu.su.filter((x) => x.su === 'chonAp' && x.ma).length > n, truocBam, { timeout: 8000 }).then(() => true, () => false)) break;
    }
    kiem(await p.evaluate((n) => window.__chu.su.filter((x) => x.su === 'chonAp' && x.ma).length > n, truocBam), '2D: bấm vùng ấp -> trang chủ nhận chonAp');
    kiem(loiJs === 0, 'không lỗi JS');
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-cuon.png` });
    await ctx.close();
  },
  // P1.0 + P1.1 ở 3D: lăn phóng (khoảng cách giảm), trang chủ không cuộn; bấm giữa ấp KHÔNG gửi chonAp; lệnh chonAp vẫn tô.
  '3d-cu-chi': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    await p.goto(`${GOC}/tools/thu/nhung/chu.html?che-do=3d`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    const hop = await p.locator('#bd').boundingBox();
    const kc = () => f.evaluate(() => window.__kn3.may.position.distanceTo(window.__kn3.dk.target));
    // Chờ "xem toàn xã" bay xong (khoảng cách đứng yên).
    for (let i = 0, truoc = -1; i < 60; i += 1) { await p.waitForTimeout(500); const k = Math.round(await kc()); if (k === truoc) break; truoc = k; }
    await p.mouse.move(hop.x + hop.width / 2, hop.y + hop.height / 2, { steps: 3 });
    const y0 = await p.evaluate(() => scrollY);
    const k0 = await kc();
    await p.mouse.wheel(0, -300);
    await f.waitForFunction((k) => window.__kn3.may.position.distanceTo(window.__kn3.dk.target) < k * 0.8, k0, { timeout: 60000 }).catch(() => null);
    const k1 = await kc();
    kiem(k1 < k0 * 0.8, '3D: lăn KHÔNG Ctrl phóng bản đồ (khoảng cách giảm)', `${Math.round(k0)} -> ${Math.round(k1)} m`);
    kiem(await p.evaluate(() => scrollY) === y0, '3D: trang chủ KHÔNG cuộn');
    await p.keyboard.down('Control');
    await p.mouse.wheel(0, 200);
    await p.keyboard.up('Control');
    await f.waitForFunction((k) => window.__kn3.may.position.distanceTo(window.__kn3.dk.target) > k * 1.1, k1, { timeout: 60000 }).catch(() => null);
    kiem(await kc() > k1 * 1.1, '3D: Ctrl + lăn thu bản đồ', `${Math.round(k1)} -> ${Math.round(await kc())} m`);
    kiem(await p.evaluate(() => visualViewport.scale) === 1, '3D: trình duyệt không phóng');
    // P1.1: bấm giữa khung (trên một ấp) -> KHÔNG có chonAp.
    const truoc = await p.evaluate(() => window.__chu.su.filter((x) => x.su === 'chonAp').length);
    for (const [dx, dy] of [[0, 0], [60, 40], [-80, -30]]) { await p.mouse.click(hop.x + hop.width / 2 + dx, hop.y + hop.height / 2 + dy); await p.waitForTimeout(700); }
    await p.waitForTimeout(1500);
    kiem(await p.evaluate((n) => window.__chu.su.filter((x) => x.su === 'chonAp').length === n, truoc), '3D: bấm vùng ấp KHÔNG gửi chonAp (không mở hồ sơ ấp)');
    await f.click('#lop-3d .nhan-ap[data-ma="an-loi"]', { force: true });
    await p.waitForTimeout(1500);
    kiem(await p.evaluate((n) => window.__chu.su.filter((x) => x.su === 'chonAp').length === n, truoc), '3D: bấm nhãn ấp cũng KHÔNG gửi chonAp (chỉ bay tới)');
    await p.evaluate(() => window.__chu.bd.chonAp('an-hoa'));
    kiem(await f.getAttribute('#khung', 'data-chon') === 'an-hoa', '3D: lệnh chonAp từ trang chủ vẫn chọn (v1)');
    kiem(loiJs === 0, 'không lỗi JS');
    await ctx.close();
  },
  // P1.0 cảm ứng: chụm hai ngón (CDP) phóng BẢN ĐỒ, trang chủ không phóng; chụm rồi kéo hai ngón dời bản đồ đúng theo ngón.
  'cham': async () => {
    const ctx = await br.newContext({ viewport: { width: 420, height: 820 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    const cdp = await ctx.newCDPSession(p);
    const chum = async (cx, cy, tu, den, buoc = 8) => {
      const diem = (r) => [{ x: cx - r, y: cy, id: 1 }, { x: cx + r, y: cy, id: 2 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: diem(tu) });
      for (let i = 1; i <= buoc; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: diem(tu + ((den - tu) * i) / buoc) }); await p.waitForTimeout(60); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    for (const cd of ['2d', '3d']) {
      await p.goto(`${GOC}/tools/thu/nhung/chu.html${cd === '3d' ? '?che-do=3d' : ''}`);
      await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
      const f = p.frames().find((x) => x.url().includes('/nhung.html'));
      const hop = await p.locator('#bd').boundingBox();
      const cx = hop.x + hop.width / 2; const cy = hop.y + hop.height / 2;
      const tam = cd === '2d' ? () => f.evaluate(() => window.__bd2.getZoom()) : () => f.evaluate(() => -Math.log2(window.__kn3.may.position.distanceTo(window.__kn3.dk.target)));
      await p.waitForTimeout(2500);
      const t0 = await tam();
      await chum(cx, cy, 40, 140);
      await f.waitForFunction(cd === '2d' ? (t) => window.__bd2.getZoom() > t + 0.3 : (t) => -Math.log2(window.__kn3.may.position.distanceTo(window.__kn3.dk.target)) > t + 0.3, t0, { timeout: 60000 }).catch(() => null);
      const t1 = await tam();
      kiem(t1 > t0 + 0.3, `${cd}: chụm hai ngón phóng BẢN ĐỒ ngay (không cần chạm kích hoạt)`, `${t0.toFixed(2)} -> ${t1.toFixed(2)}`);
      kiem(await p.evaluate(() => visualViewport.scale) === 1, `${cd}: trang chủ KHÔNG phóng theo (visualViewport.scale = 1)`);
      kiem(await f.evaluate(() => document.querySelector('meta[name=viewport]').content.includes('user-scalable=no')), `${cd}: khung chặn phóng tài liệu (viewport)`);
      // Bổ sung 21/10: chụm xong KÉO luôn (hai ngón chưa nhấc) -> bản đồ dời ĐÚNG theo ngón như kéo chuột trái: điểm đất dưới trung
      // điểm hai ngón đi theo trung điểm (lệch <= 6 px); cả khi hai ngón chạm lệch nhịp và ngón đầu đã nhích 20 px.
      const ghim = cd === '2d'
        ? () => f.evaluate(() => { const c = document.getElementById('lop-2d'); window.__g = window.__bd2.unproject([c.clientWidth / 2, c.clientHeight / 2]); })
        : () => f.evaluate(() => { window.__g = window.__kn3.dk.target.clone(); });
      const viTri = cd === '2d'
        ? () => f.evaluate(() => { const q = window.__bd2.project(window.__g); return [q.x, q.y]; })
        : () => f.evaluate(() => { const c = window.__kn3.ve.domElement; const v = window.__g.clone().project(window.__kn3.may); return [((v.x + 1) / 2) * c.clientWidth, ((1 - v.y) / 2) * c.clientHeight]; });
      const cham2 = (pts) => pts.map(([x, y], i) => ({ x, y, id: i + 1 }));
      const keo = async (ten, nhich, chum) => {
        await p.evaluate(() => window.__chu.bd.xemToanXa()); await p.waitForTimeout(2500);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: cham2([[cx - 40, cy]]) });
        for (let i = 1; i <= 3 && nhich; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: cham2([[cx - 40, cy + (nhich * i) / 3]]) }); await p.waitForTimeout(30); }
        await p.waitForTimeout(60);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: cham2([[cx - 40, cy + nhich], [cx + 40, cy]]) });
        let r = 40;
        for (let i = 1; i <= 5 && chum; i += 1) { r = 40 + (30 * i) / 5; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: cham2([[cx - r, cy + nhich], [cx + r, cy]]) }); await p.waitForTimeout(60); }
        await p.waitForTimeout(1200);
        await ghim();
        const a = await viTri();
        const dx = 80; const dy = 130;
        for (let i = 1; i <= 12; i += 1) { const ox = (dx * i) / 12; const oy = (dy * i) / 12; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: cham2([[cx - r + ox, cy + nhich + oy], [cx + r + ox, cy + oy]]) }); await p.waitForTimeout(60); }
        await p.waitForTimeout(1500);
        const b = await viTri();
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        const lech = Math.hypot(b[0] - a[0] - dx, b[1] - a[1] - dy);
        kiem(lech <= 6, `${cd}: ${ten} -> bản đồ dời theo ngón (kéo ${dx}, ${dy} px)`, `dời ${Math.round(b[0] - a[0])}, ${Math.round(b[1] - a[1])} - lệch ${lech.toFixed(1)} px`);
        await p.waitForTimeout(500);
      };
      await keo('chụm rồi kéo hai ngón không nhấc tay', 0, true);
      await keo('hai ngón chạm lệch nhịp, ngón đầu nhích 20 px rồi kéo', 20, false);
      kiem(await p.evaluate(() => scrollY) === 0 && await p.evaluate(() => visualViewport.scale) === 1, `${cd}: kéo hai ngón không cuộn / phóng trang chủ`);
    }
    kiem(loiJs === 0, 'không lỗi JS');
    await ctx.close();
  },
  // P1.2: nút Lớp - công tắc viền / nền ấp, 2D + 3D, sự kiện lop, lệnh datLop vienAp / nenAp, nhớ trên máy, chú giải ẩn theo nền.
  'lop': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    await p.goto(`${GOC}/tools/thu/nhung/chu.html`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    const ss = await p.evaluate(() => window.__chu.su.find((x) => x.su === 'sanSang'));
    kiem(ss.lop?.vienAp === true && ss.lop?.nenAp === true, 'sanSang báo trạng thái lớp (mặc định bật cả hai)', JSON.stringify(ss.lop));
    const vis = (id) => f.evaluate((i) => window.__bd2.getLayoutProperty(i, 'visibility') ?? 'visible', id);
    await p.evaluate(() => window.__chu.bd.toMau({ 'An Hòa': 5, 'An Lợi': 9 }, { tieuDe: 'Thử lớp' }));
    await f.click('#nut-lop');
    kiem(await f.isVisible('#bang-lop') && await f.isChecked('#lop-vien-ap') && await f.isChecked('#lop-nen-ap'), 'nút Lớp mở bảng hai công tắc (đều bật)');
    await f.click('#lop-nen-ap');
    kiem(await vis('ap-to') === 'none' && await vis('ap-vien') === 'visible' && await vis('xa-vien') === 'visible', '2D: tắt Màu nền ấp -> ẩn tô, giữ viền ấp + ranh xã');
    kiem(!(await f.isVisible('#chu-giai')), 'tắt nền -> chú giải số liệu ẩn theo');
    await p.waitForFunction(() => window.__chu.su.some((x) => x.su === 'lop' && x.vienAp && !x.nenAp), null, { timeout: 10000 }).catch(() => null);
    kiem(await p.evaluate(() => window.__chu.su.some((x) => x.su === 'lop' && x.vienAp && !x.nenAp)), 'trang chủ nhận sự kiện lop { vienAp: true, nenAp: false }');
    kiem(await f.evaluate(() => localStorage.getItem('nhung-lop-ap')) === '{"vienAp":true,"nenAp":false}', 'lựa chọn nhớ trên máy (localStorage)');
    await p.evaluate(() => window.__chu.bd.datRanhAp({ vienAp: false }));
    kiem(await vis('ap-vien') === 'none' && !(await f.isChecked('#lop-vien-ap')) && await vis('xa-vien') === 'visible', 'lệnh datLop { vienAp: false } -> ẩn viền ấp, công tắc theo, ranh xã vẫn hiện');
    await p.evaluate(() => window.__chu.bd.datLop({ 'ranh-ap': true }));
    kiem(await vis('ap-to') === 'visible' && await vis('ap-vien') === 'visible' && await f.isVisible('#chu-giai'), 'lệnh v1 datLop { ranh-ap: true } = bật cả hai, chú giải hiện lại');
    await p.evaluate(() => window.__chu.bd.datRanhAp({ vienAp: false, nenAp: true }));
    // 3D nhận cùng trạng thái (viền trắng ẩn).
    await p.evaluate(() => window.__chu.bd.datCheDo('3d'));
    const vien3 = () => f.evaluate(() => window.__lopAp3().nhom.children.filter((c) => c.isLineSegments && c.visible && c.material.color.getHex() === 0xffffff).length);
    kiem(await vien3() === 0, '3D: viền ấp ẩn theo trạng thái đã đặt ở 2D');
    if (await f.isHidden('#bang-lop')) await f.click('#nut-lop');
    await f.click('#lop-vien-ap');
    kiem(await vien3() === 1, '3D: bật Viền ranh ấp ở nút Lớp -> viền hiện');
    // Tải lại: nhớ lựa chọn của người dùng (viền bật, nền bật vì lần cuối người dùng bấm là viền khi nền đang bật).
    await f.click('#lop-nen-ap');
    await p.reload();
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f2 = p.frames().find((x) => x.url().includes('/nhung.html'));
    await f2.click('#nut-lop');
    kiem(await f2.isChecked('#lop-vien-ap') && !(await f2.isChecked('#lop-nen-ap')) && await f2.evaluate(() => window.__bd2.getLayoutProperty('ap-to', 'visibility')) === 'none', 'tải lại trang: nhớ viền bật / nền tắt');
    await f2.evaluate(() => localStorage.removeItem('nhung-lop-ap'));
    kiem(loiJs === 0, 'không lỗi JS');
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-lop.png` });
    await ctx.close();
  },
  // Tham số cũ hop-tac=1: con lăn không Ctrl cuộn TRANG CHỦ, bản đồ nhắc "Ctrl + cuộn".
  'hop-tac': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    await p.goto(`${GOC}/tools/thu/nhung/chu.html?hop-tac=1`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    const hop = await p.locator('#bd').boundingBox();
    await p.mouse.move(hop.x + hop.width / 2, hop.y + hop.height / 2, { steps: 4 });
    const y0 = await p.evaluate(() => scrollY);
    const nhac = f.waitForFunction(() => !document.getElementById('goi-y').hidden, null, { timeout: 60000, polling: 50 }).then(() => true, () => false);
    await p.mouse.wheel(0, 300);
    await p.waitForFunction((y) => scrollY > y, y0, { timeout: 60000 }).catch(() => null);
    kiem(await p.evaluate(() => scrollY) > y0, 'hop-tac=1: lăn không Ctrl cuộn TRANG CHỦ (kiểu cũ)');
    kiem(await nhac, 'hop-tac=1: bản đồ nhắc giữ Ctrl');
    await ctx.close();
  },
  // 21/10/2026: sửa ở studio -> web nhúng cập nhật TẠI CHỖ (không tải lại trang, giữ màu số liệu bên nhúng đã gửi).
  'cap-nhat': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    // N3: gói có 2 mô hình đặt thêm - trụ sở (vào 3D nhúng) + xe máy (phương tiện - KHÔNG vào) + một nhà vẽ cao 9 m.
    let goi = { bam: 'g1', patch: { v: 1, o: { '0_0': [
      { loai: 'them-duong', id: 'duong-moi', cap: 'residential', rong: 6, ten: 'Hẻm mới', diem: [[-1900, -1600], [-1700, -1600]] },
      { loai: 'them', id: 'mo-1', mo: 'tru-so', x: -1850, z: -1650, xoay: 0, co: 1 },
      { loai: 'them', id: 'mo-2', mo: 'xe-may', x: -1830, z: -1640, xoay: 0, co: 1 },
      { loai: 'them-nha', id: 'nha-ve-1', cao: 9, kieuNha: 'nha', vong: [[-1800, -1700], [-1785, -1700], [-1785, -1688], [-1800, -1688]] },
    ] } } };
    let ranh = null;
    await ctx.route('**/api/the-gioi', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: goi }) }));
    await ctx.route('**/api/ban-do/v1/ap/canh', (r) => (ranh ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: ranh }) }) : r.fulfill({ status: 404, body: '{}' })));
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    await p.goto(`${GOC}/tools/thu/nhung/chu.html?che-do=3d`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    kiem(await f.getAttribute('#khung', 'data-che-do') === '3d', '?che-do=3d mở thẳng 3D');
    kiem(await f.getAttribute('#khung', 'data-the-gioi') === 'g1', 'nạp gói thế giới đã xuất bản (g1) lúc khởi động');
    await f.waitForFunction(() => document.getElementById('khung').dataset.tinh, null, { timeout: 300000 }).catch(() => null);
    const tinh1 = Object.fromEntries((await f.getAttribute('#khung', 'data-tinh') ?? '').split(',').map((x) => x.split('=')).map(([k, v]) => [k, Number(v)]));
    kiem(tinh1['mo-hinh'] === 1, '3D: lớp thế giới tĩnh dựng mô hình đặt thêm, BỎ xe (1 trong 2)', JSON.stringify(tinh1));
    kiem(tinh1['cong-trinh'] > 0 && tinh1.nha > 0, '3D: có công trình 9 mẫu + nhà (OSM + nhà vẽ)', JSON.stringify(tinh1));
    await p.evaluate(() => window.__chu.bd.toMau({ 'An Hòa': 5, 'An Lợi': 9 }, { tieuDe: 'Giữ màu' }));
    // Studio xuất bản gói mới (nâng địa hình) + duyệt ranh ấp -> bản đồ tự hỏi lại (nhịp 3 phút; ở đây kích bằng visibilitychange).
    goi = { bam: 'g2', patch: { v: 1, o: { '0_0': [{ loai: 'do-cao', id: 'c1', x: -1900, z: -1580, banKinh: 300, doi: 40 }] } } };
    const banGoc = JSON.parse(readFileSync(new URL('../../public/data/ranh-ap.json', import.meta.url), 'utf8'));
    ranh = { bam: 'r-duyet', ban: { ...banGoc, trangThai: 'DA_DUYET', ghiChu: 'Đã duyệt. Căn cứ: QĐ thử' } };
    await f.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await f.waitForFunction(() => document.getElementById('khung').dataset.theGioi === 'g2', null, { timeout: 120000 }).catch(() => null);
    kiem(await f.getAttribute('#khung', 'data-the-gioi') === 'g2', 'gói mới (g2, sửa địa hình) áp tại chỗ, không tải lại trang');
    await f.waitForFunction(() => /mo-hinh=0/.test(document.getElementById('khung').dataset.tinh ?? ''), null, { timeout: 300000 }).catch(() => null);
    kiem(/mo-hinh=0/.test(await f.getAttribute('#khung', 'data-tinh')), 'gói mới không còn mô hình -> lớp tĩnh dựng lại theo gói', await f.getAttribute('#khung', 'data-tinh'));
    kiem(await p.evaluate(() => window.__chu.su.some((x) => x.su === 'sanSang' && x.trangThaiRanh === 'DA_DUYET')), 'bên nhúng nhận sanSang mới (DA_DUYET)');
    kiem(await f.isVisible('#chu-giai') && (await f.textContent('#chu-giai')).includes('Giữ màu'), 'màu số liệu bên nhúng đã gửi vẫn giữ');
    kiem(loiJs === 0, 'không lỗi JS');
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-cap-nhat.png` });
    await ctx.close();
  },
});
