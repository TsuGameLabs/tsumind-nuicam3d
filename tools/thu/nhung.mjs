/**
 * THỬ TRANG NHÚNG /nhung (kế hoạch M, 20/10/2026) qua trang chủ giả `tools/thu/nhung/chu.html` - KHÁC NGUỒN (chủ localhost:3010,
 * khung 127.0.0.1:3010) giống trungtamdieuhanh.xanuicam.vn nhúng 3d.xanuicam.vn. Thử: sẵn sàng + khung sạch (N1), mặc định 2D MapLibre +
 * nền OpenFreeMap (N2), 7 nhãn ấp, lệnh SDK (chọn / bay tới / tô màu chia lớp / 2D <-> 3D / chụp ảnh / lớp), rê chuột, bấm nhãn -> sự
 * kiện về trang chủ; nhóm `cap-nhat` (3D): sửa ở studio áp tại chỗ. Kế hoạch P1: lăn / Ctrl + lăn / chụm hai ngón phóng BẢN ĐỒ, trang
 * chủ không cuộn / phóng (`nhung`, `3d-cu-chi`, `cham`), 3D bấm ấp không gửi chonAp, nút Lớp viền / nền ấp (`lop`), `hop-tac=1` kiểu cũ.
 * Kế hoạch R1: `gioi-han` (3D không thu / kéo ra khỏi vùng địa hình), `cham` (hai ngón khóa ý định), `la-ban` (kéo / bấm / nút xoay).
 *   npm run dev   rồi   CHROME=... node tools/thu/nhung.mjs
 */
import { readFileSync } from 'node:fs';
import { br, chay, GOC, kiem, ANH } from './chung.mjs';

// Ghim điểm mặt đất dưới điểm (x, y) của khung rồi đọc lại vị trí màn hình của nó - đo "bản đồ đi đúng theo tay".
const ghimTai = (f, cd, x, y) => (cd === '2d'
  ? f.evaluate(([a, b]) => { window.__g = window.__bd2.unproject([a, b]); }, [x, y])
  : f.evaluate(([a, b]) => { const q = window.__chiDat3(a, b); window.__g = window.__kn3.dk.target.clone().set(q.x, q.y, q.z); }, [x, y]));
const viTriGhim = (f, cd) => (cd === '2d'
  ? f.evaluate(() => { const q = window.__bd2.project(window.__g); return [q.x, q.y]; })
  : f.evaluate(() => { const c = window.__kn3.ve.domElement; const v = window.__g.clone().project(window.__kn3.may); return [((v.x + 1) / 2) * c.clientWidth, ((1 - v.y) / 2) * c.clientHeight]; }));
/** Mức phóng (2D: zoom; 3D: -log2 khoảng cách - cùng chiều), hướng (độ) và độ nghiêng (độ, chỉ 3D). */
const tamNhin = (f, cd) => (cd === '2d'
  ? f.evaluate(() => ({ z: window.__bd2.getZoom(), huong: window.__bd2.getBearing(), nghieng: 0 }))
  // 3D tính thẳng từ vị trí camera / tâm (không đợi khung vẽ cập nhật số của MapControls - máy không card 1-3 khung/giây).
  : f.evaluate(() => { const k = window.__kn3; const o = k.may.position.clone().sub(k.dk.target); const r = o.length(); return { z: -Math.log2(r), huong: (Math.atan2(o.x, o.z) * 180) / Math.PI, nghieng: (Math.acos(Math.min(1, o.y / r)) * 180) / Math.PI }; }));
const lechGoc = (a, b) => { let d = a - b; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
/** Chờ khung nhìn đứng yên (bay / quán tính xong): ba lần đo cách 700 ms giống nhau. */
const choYen = async (p, f, cd) => {
  // P2: 3D dựng thế giới đầy đủ (nặng trên máy không card) - đợi xong mới đo / thao tác.
  if (cd === '3d') await f.waitForFunction(() => document.getElementById('khung').dataset.tinh, null, { timeout: 900000 }).catch(() => null);
  for (let i = 0, truoc = '', giong = 0; i < 60 && giong < 2; i += 1) {
    await p.waitForTimeout(700);
    // Máy không card + thế giới đầy đủ: một khung có thể lâu hơn 1,4 giây - đợi chắc chắn đã qua hai khung, kẻo "đứng yên" giả.
    await f.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); }));
    const t = JSON.stringify(await tamNhin(f, cd), (k, v) => (typeof v === 'number' ? Math.round(v * 100) : v));
    giong = t === truoc ? giong + 1 : 0; truoc = t;
  }
};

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
    kiem(await f.getAttribute('#khung', 'data-che-do') === '3d' && (await f.locator('#nut-che-do').count()) === 0, 'datCheDo("3d") -> 3D nạp trễ (kế hoạch U: không nút 2D/3D trong khung)');
    kiem(await f.isVisible('#lop-3d canvas.ve') && !(await f.isVisible('#lop-2d')), '3D hiện, 2D ẩn');
    kiem((await f.locator('#lop-3d .nhan-ap').count()) === 7 && (await f.textContent('#lop-3d .nhan-ap[data-ma="an-hoa"]')).includes('120'), '3D nhận đủ trạng thái (nhãn + số liệu đã gửi khi còn 2D)');
    const anh = await p.evaluate(() => window.__chu.bd.chupAnh());
    kiem(anh.startsWith('data:image/png;base64,') && anh.length > 5000, '3D: chupAnh trả PNG', `${anh.length} ký tự`);
    await p.evaluate(() => window.__chu.bd.datCheDo('2d'));
    await f.waitForFunction(() => document.getElementById('khung').dataset.cheDo === '2d', null, { timeout: 60000 }).catch(() => null);
    kiem(await f.isVisible('#lop-2d') && !(await f.isVisible('#lop-3d')), 'datCheDo("2d") về lại 2D (giữ bản đã nạp)');
    kiem(await p.evaluate(() => window.__chu.su.filter((x) => x.su === 'cheDo').length) === 0, 'lệnh datCheDo không phát sự kiện cheDo');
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
    // Kế hoạch U: bấm VÙNG ấp ở 2D (không phải nhãn) -> tô viền + mặt nạ ngoài ấp, KHÔNG gửi chonAp (chỉ nhãn mở hồ sơ ấp).
    await p.evaluate(() => window.__chu.bd.xemToanXa());
    await f.waitForTimeout(1500);
    const truocBam = await p.evaluate(() => window.__chu.su.filter((x) => x.su === 'chonAp').length);
    const nh2 = await f.evaluate(() => { const q = document.querySelector('#lop-2d .nhan-ap[data-ma="an-thanh"]').getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
    for (const [dx, dy] of [[0, 40], [0, -40], [40, 0], [-40, 0]]) {
      await f.evaluate(() => { delete document.getElementById('khung').dataset.chon2d; });
      await p.mouse.click(hop.x + nh2.x + dx, hop.y + nh2.y + dy);
      if (await f.waitForFunction(() => document.getElementById('khung').dataset.chon2d, null, { timeout: 8000 }).then(() => true, () => false)) break;
    }
    kiem(!!(await f.getAttribute('#khung', 'data-chon2d')), '2D: bấm vùng ấp -> tô viền ấp đó (chọn cục bộ)', await f.getAttribute('#khung', 'data-chon2d'));
    kiem(await f.getAttribute('#khung', 'data-mat-na') === '1' && await f.evaluate(() => !!window.__bd2.getLayer('mat-na')), '2D: vùng ngoài ấp đang chọn mờ đi (mặt nạ)');
    await p.waitForTimeout(1500);
    kiem(await p.evaluate((n) => window.__chu.su.filter((x) => x.su === 'chonAp').length === n, truocBam), '2D: bấm vùng ấp KHÔNG gửi chonAp (không mở hồ sơ ấp)');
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
    await choYen(p, f, '3d');
    await p.mouse.move(hop.x + hop.width / 2, hop.y + hop.height / 2, { steps: 3 });
    const y0 = await p.evaluate(() => scrollY);
    const k0 = await kc();
    await p.mouse.wheel(0, -300);
    await f.waitForFunction((k) => window.__kn3.may.position.distanceTo(window.__kn3.dk.target) < k * 0.8, k0, { timeout: 60000 }).catch(() => null);
    const k1 = await kc();
    kiem(k1 < k0 * 0.8, '3D: lăn KHÔNG Ctrl phóng bản đồ (khoảng cách giảm)', `${Math.round(k0)} -> ${Math.round(k1)} m`);
    kiem(await p.evaluate(() => scrollY) === y0, '3D: trang chủ KHÔNG cuộn');
    await choYen(p, f, '3d');
    const k1b = await kc();
    await p.keyboard.down('Control');
    await p.mouse.wheel(0, 200);
    await p.keyboard.up('Control');
    await f.waitForFunction((k) => window.__kn3.may.position.distanceTo(window.__kn3.dk.target) > k * 1.1, k1b, { timeout: 60000 }).catch(() => null);
    kiem(await kc() > k1b * 1.1, '3D: Ctrl + lăn thu bản đồ', `${Math.round(k1b)} -> ${Math.round(await kc())} m`);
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
      // 3D toàn xã đã chạm giới hạn khung nhìn (R1) - phóng gần trước để kéo / nghiêng không bị cản.
      const gan = () => (cd === '3d' ? f.evaluate(() => { const k = window.__kn3; k.bayToi(k.dk.target.x, k.dk.target.z, 2500); }).then(() => choYen(p, f, cd)) : null);
      const keo = async (ten, nhich, chum) => {
        await p.evaluate(() => window.__chu.bd.xemToanXa()); await choYen(p, f, cd); await gan();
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
        // R1: 3D khóa theo ý định - đã chụm thì kéo tiếp KHÔNG dời (nhấc tay rồi kéo lại). 2D (MapLibre) giữ dời + phóng cùng lúc.
        if (cd === '3d' && chum) kiem(Math.hypot(b[0] - a[0], b[1] - a[1]) <= 6, `3d: ${ten} -> đã khóa PHÓNG, kéo tiếp không dời`, `dời ${Math.round(b[0] - a[0])}, ${Math.round(b[1] - a[1])} px`);
        else kiem(lech <= 6, `${cd}: ${ten} -> bản đồ dời theo ngón (kéo ${dx}, ${dy} px)`, `dời ${Math.round(b[0] - a[0])}, ${Math.round(b[1] - a[1])} - lệch ${lech.toFixed(1)} px`);
        await p.waitForTimeout(500);
      };
      await keo('chụm rồi kéo hai ngón không nhấc tay', 0, true);
      await keo('hai ngón chạm lệch nhịp, ngón đầu nhích 20 px rồi kéo', 20, false);
      kiem(await p.evaluate(() => scrollY) === 0 && await p.evaluate(() => visualViewport.scale) === 1, `${cd}: kéo hai ngón không cuộn / phóng trang chủ`);
      // Vặn hai ngón 45 độ (như xoay trên máy tính bằng chuột phải): bản đồ xoay theo, điểm dưới ngón đầu đi theo ngón đầu.
      await p.evaluate(() => window.__chu.bd.xemToanXa()); await p.waitForTimeout(2500);
      const fx = hop.width / 2; const fy = hop.height / 2;
      const R = 70;
      const haiNgonGoc = (g) => cham2([[cx - R * Math.cos(g), cy - R * Math.sin(g)], [cx + R * Math.cos(g), cy + R * Math.sin(g)]]);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: haiNgonGoc(0) });
      await p.waitForTimeout(300);
      await ghimTai(f, cd, fx - R, fy);
      const h0 = (await tamNhin(f, cd)).huong;
      const G = Math.PI / 4;
      for (let i = 1; i <= 12; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: haiNgonGoc((G * i) / 12) }); await p.waitForTimeout(60); }
      await p.waitForTimeout(1500);
      const [vx, vy] = await viTriGhim(f, cd);
      const tn1 = await tamNhin(f, cd); const h1 = tn1.huong;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      const lv = Math.hypot(vx - (fx - R * Math.cos(G)), vy - (fy - R * Math.sin(G)));
      kiem(Math.abs(Math.abs(lechGoc(h1, h0)) - 45) < 6, `${cd}: vặn hai ngón 45 độ -> bản đồ xoay ~45 độ`, `${lechGoc(h1, h0).toFixed(1)} độ`);
      // 3D nhìn xiên: xoay MẶT ĐẤT quanh trục đứng thì điểm cách tâm 70 px co theo phối cảnh (~10 px) - đúng hình học, nới ngưỡng.
      kiem(lv <= (cd === '2d' ? 4 : 16), `${cd}: vặn hai ngón - điểm dưới ngón đi theo ngón`, `lệch ${lv.toFixed(1)} px`);
      if (cd === '3d') {
        // R1: vặn = CHỈ xoay - tầm nhìn (khoảng cách) và tâm không đổi.
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: haiNgonGoc(0) });
        const truocV = await f.evaluate(() => ({ kc: window.__kn3.may.position.distanceTo(window.__kn3.dk.target), tg: window.__kn3.dk.target.toArray() }));
        // Vặn kèm chụm nhẹ 6% + trôi 5 px (tay người không bao giờ vặn "sạch").
        const vanBan = (g, k, tr) => cham2([[cx + tr - R * k * Math.cos(g), cy - R * k * Math.sin(g)], [cx + tr + R * k * Math.cos(g), cy + R * k * Math.sin(g)]]);
        for (let i = 1; i <= 10; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: vanBan((0.6 * i) / 10, 1 + (0.06 * i) / 10, (5 * i) / 10) }); await p.waitForTimeout(60); }
        await p.waitForTimeout(1000);
        const sauV = await f.evaluate(() => ({ kc: window.__kn3.may.position.distanceTo(window.__kn3.dk.target), tg: window.__kn3.dk.target.toArray(), yd: document.getElementById('lop-3d').dataset.yDinh }));
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        const dTam = Math.hypot(sauV.tg[0] - truocV.tg[0], sauV.tg[2] - truocV.tg[2]);
        kiem(sauV.yd === 'xoay' && Math.abs(sauV.kc / truocV.kc - 1) < 0.01 && dTam < truocV.kc * 0.01, '3d: vặn (kèm chụm 6% + trôi 5 px) = CHỈ xoay: tầm nhìn + tâm giữ nguyên', `ý định ${sauV.yd}, kc x${(sauV.kc / truocV.kc).toFixed(3)}, tâm dời ${dTam.toFixed(1)} m`);
        // Chụm = CHỈ phóng: hướng không đổi dù hai ngón hơi vặn (4 độ).
        await p.waitForTimeout(1500);
        const truocC = await tamNhin(f, cd);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: vanBan(0, 1, 0) });
        for (let i = 1; i <= 10; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: vanBan((0.07 * i) / 10, 1 + (0.8 * i) / 10, 0) }); await p.waitForTimeout(60); }
        await p.waitForTimeout(1000);
        const sauC = await tamNhin(f, cd);
        const ydC = await f.getAttribute('#lop-3d', 'data-y-dinh');
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        kiem(ydC === 'phong' && sauC.z > truocC.z + 0.3 && Math.abs(lechGoc(sauC.huong, truocC.huong)) < 0.5, '3d: chụm (kèm vặn 4 độ) = CHỈ phóng: hướng giữ nguyên', `ý định ${ydC}, z ${truocC.z.toFixed(2)} -> ${sauC.z.toFixed(2)}, hướng lệch ${lechGoc(sauC.huong, truocC.huong).toFixed(2)} độ`);
        // Hai ngón kéo dọc song song lên = nghiêng thêm.
        await p.evaluate(() => window.__chu.bd.xemToanXa()); await p.waitForTimeout(2500); await gan();
        const truocN = await tamNhin(f, cd);
        const haiDoc = (dy) => cham2([[cx - 50, cy + dy], [cx + 50, cy + dy]]);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: haiDoc(0) });
        for (let i = 1; i <= 8; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: haiDoc((-80 * i) / 8) }); await p.waitForTimeout(60); }
        await p.waitForTimeout(800);
        const ydN = await f.getAttribute('#lop-3d', 'data-y-dinh');
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await p.waitForTimeout(800);
        const sauN = await tamNhin(f, cd);
        kiem(ydN === 'nghieng' && sauN.nghieng > truocN.nghieng + 5, '3d: hai ngón kéo dọc lên = nghiêng thêm', `ý định ${ydN}, ${truocN.nghieng.toFixed(1)} -> ${sauN.nghieng.toFixed(1)} độ`);
        await p.evaluate(() => window.__chu.bd.xemToanXa()); await p.waitForTimeout(2500); await gan();
        // Ba ngón vuốt lên = nghiêng thêm (thay cho chuột phải kéo dọc).
        await p.waitForTimeout(800);
        const n0 = (await tamNhin(f, cd)).nghieng;
        const baNgon = (dy) => cham2([[cx - 60, cy + dy], [cx, cy + dy], [cx + 60, cy + dy]]);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: baNgon(0) });
        for (let i = 1; i <= 8; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: baNgon((-100 * i) / 8) }); await p.waitForTimeout(60); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await p.waitForTimeout(1000);
        const n1 = (await tamNhin(f, cd)).nghieng;
        kiem(n1 > n0 + 10, '3d: ba ngón vuốt lên -> nghiêng thêm', `${n0.toFixed(1)} -> ${n1.toFixed(1)} độ`);
      }
    }
    kiem(loiJs === 0, 'không lỗi JS');
    await ctx.close();
  },
  // R1: 3D không thu nhỏ tới mất bản đồ, không kéo / vuốt / quán tính ra khỏi vùng địa hình; datTamNhin / bay tới ngoài vùng -> kẹp.
  'gioi-han': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    await p.goto(`${GOC}/tools/thu/nhung/chu.html?che-do=3d`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    const hop = await p.locator('#bd').boundingBox();
    const cx = hop.x + hop.width / 2; const cy = hop.y + hop.height / 2;
    // R3: vành đai nạp trễ -> giới hạn mở theo hộp vành (lõi 17,7 x 9,7 km + 4,41 km mỗi phía).
    await f.waitForFunction(() => document.getElementById('khung').dataset.vanh, null, { timeout: 300000 });
    await p.evaluate(() => window.__chu.bd.xemToanXa());
    await choYen(p, f, '3d');
    // Phần khung "không trống": lưới 24 x 16 điểm; điểm đạt khi tia chạm địa hình TRONG hộp hoặc đi lên trời (T1: bỏ sương - đất ngoài
    // vành không còn được tính là "đã khuất trong sương").
    const phu = () => f.evaluate(() => {
      const k = window.__kn3; const c = k.ve.domElement; const r = c.getBoundingClientRect();
      const V = k.dk.target.constructor; const may = k.may; may.updateMatrixWorld();
      const kc = may.position.distanceTo(k.dk.target); const toi = new V(); may.getWorldDirection(toi);
      let co = 0; let tong = 0;
      for (let i = 0; i < 24; i += 1) for (let j = 0; j < 16; j += 1) {
        const u = (i + 0.5) / 24; const w = (j + 0.5) / 16;
        const q = window.__chiDat3(r.left + u * r.width, r.top + w * r.height);
        tong += 1;
        if (q && q.x > -13245 && q.x < 13245 && q.z > -9270 && q.z < 9270) { co += 1; continue; }
        const h = new V(u * 2 - 1, -(w * 2 - 1), 0.5).unproject(may).sub(may.position).normalize();
        if (h.y >= 0) { co += 1; continue; }
        const t = (k.dk.target.y - may.position.y) / h.y;
        void t; void toi; void kc;
      }
      return co / tong;
    });
    const trongVung = () => f.evaluate(() => { const t = window.__kn3.dk.target; return t.x > -13245 && t.x < 13245 && t.z > -9270 && t.z < 9270; });
    kiem(await phu() >= 0.9, '3D xem toàn xã: địa hình phủ >= 90% khung', `${Math.round((await phu()) * 100)}%`);
    await p.mouse.move(cx, cy);
    for (let i = 0; i < 50; i += 1) await p.mouse.wheel(0, 300);
    await choYen(p, f, '3d');
    const kcXa = await f.evaluate(() => window.__kn3.may.position.distanceTo(window.__kn3.dk.target));
    kiem(await phu() >= 0.9, 'lăn thu 50 lần: địa hình vẫn phủ >= 90% khung', `${Math.round((await phu()) * 100)}%, khoảng cách ${Math.round(kcXa)} m`);
    kiem(kcXa < 16000, 'lăn thu 50 lần: dừng ở xa nhất (vành 26,5 x 18,5 km)', `${Math.round(kcXa)} m`);
    // Kéo chuột trái thật xa về một phía (nhiều lần) -> buông -> tâm về trong vùng, địa hình phủ khung.
    await p.mouse.move(cx, cy);
    for (let i = 0; i < 3; i += 1) for (let i = 0; i < 6; i += 1) { await p.mouse.move(cx - 300, cy - 200); await p.mouse.down(); await p.mouse.move(cx + 350, cy + 250, { steps: 6 }); await p.mouse.up(); }
    await choYen(p, f, '3d');
    kiem(await trongVung() && await phu() >= 0.9, 'kéo chuột ra xa 18 lần: buông tay -> bản đồ về lại khung', `phủ ${Math.round((await phu()) * 100)}%`);
    // Phóng gần rồi lướt (quán tính) mạnh ra ngoài.
    await p.evaluate(() => window.__chu.bd.bayToiAp('an-loi')); await choYen(p, f, '3d');
    for (let i = 0; i < 8; i += 1) { await p.mouse.move(cx - 300, cy); await p.mouse.down(); await p.mouse.move(cx + 300, cy, { steps: 2 }); await p.mouse.up(); }
    await choYen(p, f, '3d');
    kiem(await trongVung() && await phu() >= 0.9, 'lướt + quán tính ra xa: dừng / kéo về trong vùng', `phủ ${Math.round((await phu()) * 100)}%`);
    // Vuốt bàn di chuột (wheel có deltaX) ra xa.
    for (let i = 0; i < 80; i += 1) await p.mouse.wheel(-40, 6);
    await choYen(p, f, '3d');
    kiem(await trongVung() && await phu() >= 0.9, 'vuốt bàn di chuột ra xa: về trong vùng', `phủ ${Math.round((await phu()) * 100)}%`);
    // datTamNhin (đổi 2D -> 3D / lệnh bên nhúng) tới chỗ ngoài vùng địa hình, thu nhỏ hết cỡ -> bị kẹp.
    await p.evaluate(() => window.__chu.bd.datCheDo('2d')); await p.waitForTimeout(3000);
    await f.evaluate(() => window.__bd2.jumpTo({ center: [104.6, 10.2], zoom: 3 }));
    await p.evaluate(() => window.__chu.bd.datCheDo('3d'));
    await choYen(p, f, '3d');
    kiem(await trongVung() && await phu() >= 0.9, '2D ở nơi khác + thu nhỏ -> đổi 3D: kẹp về vùng địa hình', `phủ ${Math.round((await phu()) * 100)}%`);
    kiem(loiJs === 0, 'không lỗi JS');
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-gioi-han.png` });
    await ctx.close();
  },
  // R3: vành đai + tên / ranh 7 xã giáp ranh (2D + 3D), công tắc "Xã lân cận", lệnh datLop { lanCan }.
  'lan-can': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    await p.goto(`${GOC}/tools/thu/nhung/chu.html?che-do=3d`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    const ss = await p.evaluate(() => window.__chu.su.find((x) => x.su === 'sanSang'));
    kiem(ss.lop?.lanCan === true, 'sanSang.lop.lanCan = true (mặc định bật)');
    await f.waitForFunction(() => document.getElementById('khung').dataset.vanh, null, { timeout: 300000 });
    kiem(await f.evaluate(() => !!window.__kn3 && document.getElementById('khung').dataset.vanh === '7'), '3D: vành đai nạp trễ + 7 xã lân cận');
    // Xem TOÀN VÙNG: thu nhỏ hết cỡ (giới hạn R1 dừng ở cả hộp vành).
    const hopBd = await p.locator('#bd').boundingBox();
    await p.mouse.move(hopBd.x + hopBd.width / 2, hopBd.y + hopBd.height / 2);
    for (let i = 0; i < 30; i += 1) await p.mouse.wheel(0, 300);
    await choYen(p, f, '3d');
    await f.waitForTimeout(1500);
    // Kế hoạch U: KHÔNG còn tên xã lân cận tự thêm (nền đã có tên); công tắc vẫn ẩn / hiện ranh + vành.
    kiem((await f.locator('.nhan-lan-can').count()) === 0, '3D: không nhãn tên xã lân cận');
    const ranh3 = () => f.evaluate(() => { let n = 0; window.__canh3.traverse((o) => { if (o.isLineSegments && o.visible && o.name === 'ranh-lan-can') n += 1; }); return n; });
    // Ảnh vệ tinh vành: có địa hình (không đồng bằng xa) ngay ngoài hộp lõi.
    kiem(await f.evaluate(() => { const q = window.__chiDat3; const c = window.__kn3.ve.domElement.getBoundingClientRect(); for (let i = 0; i < 40; i += 1) { const r = q(c.left + (i / 40) * c.width, c.top + c.height * 0.3); if (r && (r.x < -8835 || r.x > 8835 || r.z < -4860)) return true; } return false; }), '3D: chạm được địa hình vành ngoài hộp lõi');
    const r0 = await ranh3();
    kiem(r0 === 1, '3D: ranh xã lân cận hiện', String(r0));
    // Tắt bằng nút Lớp -> ẩn ranh; sự kiện lop có lanCan.
    await f.click('#nut-lop'); await f.click('label:has(#lop-lan-can)');
    await f.waitForTimeout(800);
    kiem(await ranh3() === 0, 'nút Lớp "Xã lân cận" tắt -> ẩn ranh + vành');
    kiem(await p.evaluate(() => window.__chu.su.some((x) => x.su === 'lop' && x.lanCan === false)), 'sự kiện lop { lanCan: false } lên trang chủ');
    await p.evaluate(() => window.__chu.bd.datLop({ 'lan-can': true }));
    await f.waitForTimeout(800);
    kiem(await ranh3() === 1 && await f.isChecked('#lop-lan-can'), 'lệnh datLop lan-can=true bật lại (công tắc theo)');
    // 2D: cùng dữ liệu (chỉ lớp ranh), lệnh tắt.
    await p.evaluate(() => window.__chu.bd.datCheDo('2d'));
    await f.waitForFunction(() => document.getElementById('khung').dataset.lanCan2d === '7', null, { timeout: 120000 }).catch(() => null);
    kiem((await f.locator('#lop-2d .nhan-lan-can').count()) === 0 && await f.evaluate(() => !!window.__bd2.getLayer('lan-can-vien')), '2D: lớp ranh xã lân cận, không nhãn tên tự thêm');
    await p.evaluate(() => window.__chu.bd.datLop({ 'lan-can': false })); await p.waitForTimeout(800);
    kiem(await f.evaluate(() => window.__bd2.getLayoutProperty('lan-can-vien', 'visibility') === 'none'), '2D: datLop lan-can=false ẩn ranh');
    await p.evaluate(() => window.__chu.bd.datLop({ 'lan-can': true }));
    kiem(loiJs === 0, 'không lỗi JS');
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-lan-can.png` });
    await ctx.close();
  },
  // P3: nhãn + cột sáng địa danh (2D + 3D), bấm nhãn -> thẻ thông tin + sự kiện chonDiaDanh, ô tìm kiếm (tên không dấu, tọa độ), lệnh timKiem.
  'p3': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    // Gói nội dung giả: một NPC hỏi đáp đứng gần trụ sở.
    await ctx.route('**/api/noi-dung', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { v: 1, npc: [{ id: 'n1', ten: 'Cán bộ CSKV', vai: 'cskv', x: -1900, z: -1500, thoai: [], luatIds: [] }] } }) }));
    for (const cd of ['2d', '3d']) {
      await p.goto(`${GOC}/tools/thu/nhung/chu.html${cd === '3d' ? '?che-do=3d' : ''}`);
      await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
      const f = p.frames().find((x) => x.url().includes('/nhung.html'));
      await f.waitForFunction(() => document.getElementById('khung').dataset.diaDanh, null, { timeout: 120000 });
      kiem(await f.getAttribute('#khung', 'data-npc') === '1', `${cd}: nạp NPC từ gói nội dung`);
      if (cd === '3d') {
        await f.waitForFunction(() => window.__kn3 && document.querySelector('#lop-3d .nhan-npc'), null, { timeout: 60000 }).catch(() => null);
        kiem((await f.locator('#lop-3d .nhan-npc').count()) === 1, '3d: NPC có dấu "?" trên bản đồ');
      } else kiem((await f.locator('#lop-2d .nhan-npc').count()) === 0, '2d: không dấu NPC (chỉ 3D)');
      await choYen(p, f, cd);
      const lop = cd === '2d' ? '#lop-2d' : '#lop-3d';
      // Kế hoạch U: không nhãn / cột sáng địa danh, trụ sở (chỉ NPC "?" ở 3D); thẻ địa danh mở từ kết quả tìm.
      kiem((await f.locator(`${lop} .nhan-dd:not(.nhan-npc)`).count()) === 0, `${cd}: không nhãn tên địa danh / trụ sở`);
      // Ô tìm thu vào kính lúp: bấm mới mở.
      kiem(await f.evaluate(() => document.getElementById('tim').classList.contains('thu-gon')) && await f.getAttribute('#nut-tim', 'aria-expanded') === 'false', `${cd}: ô tìm thu gọn thành kính lúp`);
      await f.click('#nut-tim');
      await f.waitForFunction(() => !document.getElementById('tim').classList.contains('thu-gon') && document.activeElement?.id === 'o-tim', null, { timeout: 30000 }).catch(() => null);
      kiem(await f.getAttribute('#nut-tim', 'aria-expanded') === 'true' && await f.evaluate(() => document.activeElement?.id === 'o-tim'), `${cd}: bấm kính lúp -> ô mở + con trỏ vào ô`);
      // Ô tìm: gõ không dấu.
      await f.fill('#o-tim', 'chua van linh');
      await f.waitForFunction(() => document.querySelectorAll('#kq-tim li[role=option]').length > 0, null, { timeout: 60000 }).catch(() => null);
      const kq = await f.locator('#kq-tim li[role=option]').allTextContents();
      kiem(kq[0]?.startsWith('Chùa Vạn Linh'), `${cd}: tìm "chua van linh" (không dấu) -> Chùa Vạn Linh đầu tiên`, kq.slice(0, 3).join(' | '));
      await f.press('#o-tim', 'Enter');
      await f.waitForTimeout(1200);
      kiem(await f.isVisible('#the-dd') && (await f.textContent('#the-dd-ten')) === 'Chùa Vạn Linh', `${cd}: Enter -> bay tới + mở thẻ`);
      kiem(await p.evaluate(() => window.__chu.su.some((x) => x.su === 'chonDiaDanh' && x.ten === 'Chùa Vạn Linh')), `${cd}: sự kiện chonDiaDanh lên trang chủ`);
      await f.click('#dong-the-dd');
      await f.fill('#o-tim', ''); await f.press('#o-tim', 'Escape');
      await f.waitForTimeout(600);
      kiem(await f.evaluate(() => document.getElementById('tim').classList.contains('thu-gon')), `${cd}: Esc -> thu lại kính lúp`);
      // Tọa độ + tên ấp qua lệnh SDK timKiem.
      const td = await p.evaluate(() => window.__chu.bd.timKiem('10.4700, 105.0300'));
      kiem(td[0]?.loai === 'toa-do', `${cd}: lệnh timKiem tọa độ -> kết quả "Tọa độ"`, JSON.stringify(td[0]));
      const ap = await p.evaluate(() => window.__chu.bd.timKiem('tan dinh'));
      kiem(ap.some((x) => x.loai === 'ap' && x.ten === 'Ấp Tân Định'), `${cd}: timKiem "tan dinh" -> Ấp Tân Định`, ap.map((x) => x.ten).join(', '));
      const duong = await p.evaluate(() => window.__chu.bd.timKiem('duong tinh 941'));
      kiem(duong.some((x) => x.loai === 'duong'), `${cd}: timKiem tên đường OSM ("duong tinh 941")`, duong.map((x) => x.ten).join(', '));
    }
    kiem(loiJs === 0, 'không lỗi JS');
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-p3.png` });
    await ctx.close();
  },
  // P5: TỪNG LOẠI đối tượng studio (công trình tham số, rải cây, vùng vườn cây, hạ tầng tuyến, mô hình đặt thêm, đường có tên) có mặt ở
  // CẢ bản đồ nhúng 3D lẫn chế độ chơi trong khung (cùng mô-đun dựng thế giới - P2).
  'studio': async () => {
    const goi = { v: 1, o: { '0_0': [
      { loai: 'cong-trinh-ts', id: 'ctts-1', x: 60, z: 60, huong: 0, ten: 'Nhà văn hóa thử', ts: { tang: [{ cao: 3.4 }, { cao: 3.4 }], vien: [[-3, -8], [3, -8], [3, 8], [-3, 8]], day: 0.2, mai: { kieu: 'doc-2', cao: 2 } } },
      { loai: 'rai', id: 'rai-1', mau: ['xoai', 'dua'], vong: [[20, 20], [120, 20], [120, 120], [20, 120]], matDo: 200, hat: 3, coMin: 0.8, coMax: 1.2, docToiDa: 40, cachToiThieu: 3, tranhDuong: true, tranhNha: true },
      { loai: 'vung', id: 'vung-1', kieu: 'vuon-cay', vong: [[-160, -60], [-120, -60], [-120, -20], [-160, -20]] },
      { loai: 'ha-tang', id: 'ht-1', kieu: 'cau-be-tong', diem: [[10, 10], [40, 10]], ten: 'Cầu thử' },
      { loai: 'ha-tang', id: 'ht-2', kieu: 'day-dien', diem: [[10, 60], [150, 60]] },
      { loai: 'them', id: 'm-1', mo: 'tru-so', x: -60, z: 80, xoay: 0, co: 1 },
    ] } };
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    await ctx.addInitScript((k) => { for (const [a, b] of Object.entries(k)) localStorage.setItem(a, b); }, { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' });
    await ctx.route('**/api/the-gioi', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: { bam: 'thu-p5', patch: goi } }) }));
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    await p.goto(`${GOC}/tools/thu/nhung/chu.html?che-do=3d`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    await f.waitForFunction(() => /rai=[1-9]/.test(document.getElementById('khung').dataset.tinh ?? ''), null, { timeout: 900000 }).catch(() => null);
    const tinh = await f.getAttribute('#khung', 'data-tinh');
    const ten = await f.evaluate(() => { const n = new Set(); window.__tinh3()?.nhom.traverse((o) => { if (o.name) n.add(o.name.split(':')[0]); }); return [...n]; });
    kiem(/cong-trinh-ts=1/.test(tinh) && /rai=[1-9]/.test(tinh) && /vung=[1-9]/.test(tinh) && /mo-hinh=1/.test(tinh), 'nhúng 3D: công trình tham số + rải + vùng + mô hình đặt thêm', tinh);
    kiem(ten.includes('ha-tang') || ten.some((x) => /ha-tang/.test(x)), 'nhúng 3D: hạ tầng tuyến (cầu, dây điện)', ten.filter((x) => /ha|cau|day/.test(x)).join(', '));
    const tim = await p.evaluate(() => window.__chu.bd.timKiem('nha van hoa thu'));
    kiem(tim[0]?.loai === 'cong-trinh', 'tìm được công trình có tên của studio', JSON.stringify(tim[0]));
    // Chế độ chơi: cùng gói.
    await f.click('#nut-tha');
    const hop = await p.locator('#bd').boundingBox();
    await p.mouse.click(hop.x + hop.width / 2, hop.y + hop.height / 2);
    let con = null;
    for (let i = 0; i < 120 && !con; i += 1) { con = f.childFrames().find((x) => x.url().includes('/nhung-choi')) ?? null; if (!con) await p.waitForTimeout(500); }
    await con.waitForFunction(() => window.__daVao && window.__rai?.() > 0, null, { timeout: 900000 }).catch(() => null);
    const choi = await con.evaluate(() => ({ ctts: window.__congTrinhTs().so, ht: window.__haTang().tuyen, rai: window.__rai(), vung: window.__vung().nhom, them: window.__theGioi().them }));
    kiem(choi.ctts === 1 && choi.ht === 2 && choi.rai > 0 && choi.vung > 0 && choi.them === 1, 'chế độ chơi: đủ cùng các loại đối tượng studio', JSON.stringify(choi));
    kiem(loiJs === 0, 'không lỗi JS');
    await ctx.close();
  },
  // P4: nút "Thả nhân vật" -> chọn điểm (2D + 3D) -> trò chơi trong khung con (CÙNG NGUỒN) vào đúng chỗ an toàn gần nhất, bản đồ dừng vẽ;
  // "Về bản đồ" -> gỡ khung con, khung nhìn bản đồ giữ nguyên; sự kiện choi; lệnh thaNhanVat; ?choi=0 ẩn nút.
  'choi': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    await ctx.addInitScript((k) => { for (const [a, b] of Object.entries(k)) localStorage.setItem(a, b); }, { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    for (const cd of ['2d', '3d']) {
      await p.goto(`${GOC}/tools/thu/nhung/chu.html${cd === '3d' ? '?che-do=3d' : ''}`);
      await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
      const f = p.frames().find((x) => x.url().includes('/nhung.html'));
      await choYen(p, f, cd);
      kiem(await f.isVisible('#nut-tha'), `${cd}: có nút "Thả nhân vật"`);
      const truoc = await tamNhin(f, cd);
      await f.click('#nut-tha');
      kiem(await f.getAttribute('#nut-tha', 'aria-pressed') === 'true' && (await f.locator('iframe.khung-choi').count()) === 1, `${cd}: bấm nút -> chế độ chọn điểm + khung chơi khởi động sẵn (ẩn)`);
      const hop = await p.locator('#bd').boundingBox();
      await p.mouse.click(hop.x + hop.width * 0.45, hop.y + hop.height * 0.5);
      await f.waitForFunction(() => document.getElementById('khung').dataset.choi === '1', null, { timeout: 30000 }).catch(() => null);
      kiem(await f.getAttribute('#khung', 'data-choi') === '1' && await f.isVisible('iframe.khung-choi'), `${cd}: chạm một điểm -> khung chơi phủ bản đồ`);
      kiem(await p.evaluate(() => window.__chu.su.some((x) => x.su === 'choi' && x.dang === true)), `${cd}: sự kiện choi { dang: true } lên trang chủ`);
      let con = null;
      for (let i = 0; i < 120 && !con; i += 1) { con = f.childFrames().find((x) => x.url().includes('/nhung-choi')) ?? null; if (!con) await p.waitForTimeout(500); }
      await con.waitForFunction(() => window.__daVao, null, { timeout: 600000 }).catch(() => null);
      const vao = await con.evaluate(() => window.__daVao ?? null);
      kiem(!!vao && Math.hypot(vao.x - vao.yeuCau[0], vao.z - vao.yeuCau[1]) < 400, `${cd}: nhân vật vào gần đúng điểm đã chọn (an toàn gần nhất)`, JSON.stringify(vao));
      await con.waitForFunction(() => window.__vienApNhung?.() > 0, null, { timeout: 120000 }).catch(() => null);
      kiem(await con.evaluate(() => window.__vienApNhung?.() ?? 0) > 100, `${cd}: trò chơi nhúng vẽ viền ranh ấp (cờ "Viền ranh ấp" bật)`, String(await con.evaluate(() => window.__vienApNhung?.() ?? 0)));
      kiem(await con.evaluate(() => document.documentElement.dataset.cheDo === 'nhung-choi' && !!document.getElementById('ve-ban-do') && getComputedStyle(document.getElementById('mo-album')).display === 'none'), `${cd}: trong khung là CHÍNH trò chơi, menu rút gọn, có "Về bản đồ"`);
      await con.click('#ve-ban-do');
      await f.waitForFunction(() => !document.querySelector('iframe.khung-choi'), null, { timeout: 30000 }).catch(() => null);
      await choYen(p, f, cd);
      const sau = await tamNhin(f, cd);
      kiem((await f.locator('iframe.khung-choi').count()) === 0 && Math.abs(sau.z - truoc.z) < 0.05 && Math.abs(lechGoc(sau.huong, truoc.huong)) < 1, `${cd}: "Về bản đồ" -> gỡ khung chơi, bản đồ giữ nguyên khung nhìn`);
      kiem(await p.evaluate(() => window.__chu.su.some((x) => x.su === 'choi' && x.dang === false)), `${cd}: sự kiện choi { dang: false }`);
    }
    await p.goto(`${GOC}/tools/thu/nhung/chu.html`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    // Lệnh thaNhanVat từ trang chủ (kinh / vĩ độ gần trụ sở).
    await p.evaluate(() => document.querySelector('#bd').contentWindow.postMessage({ kenh: 'ban-do-xa', v: 1, lenh: 'thaNhanVat', kinhDo: 105.0235, viDo: 10.4872 }, '*'));
    await f.waitForFunction(() => document.getElementById('khung').dataset.choi === '1', null, { timeout: 30000 }).catch(() => null);
    kiem(await f.getAttribute('#khung', 'data-choi') === '1', 'lệnh thaNhanVat từ trang chủ -> vào chế độ chơi');
    await p.evaluate(() => document.querySelector('#bd').contentWindow.postMessage({ kenh: 'ban-do-xa', v: 1, lenh: 'veBanDo' }, '*'));
    await f.waitForFunction(() => !document.querySelector('iframe.khung-choi'), null, { timeout: 30000 }).catch(() => null);
    kiem((await f.locator('iframe.khung-choi').count()) === 0, 'lệnh veBanDo -> về bản đồ');
    // Màn cảm ứng: trong khung chơi có đủ nút cảm ứng như tham-quan (cần điều khiển + các nút), trừ các nút đã rút gọn.
    {
      const { moi } = await import('./chung.mjs');
      const dem = async (duong) => {
        const q = await moi(duong, { khung: { width: 844, height: 390 }, camUng: true });
        await q.waitForFunction(() => window.__do && window.__do.fps !== undefined, null, { timeout: 400000 });
        const r = await q.evaluate(() => ({ can: !!document.querySelector('[data-can]') && getComputedStyle(document.querySelector('[data-can]')).display !== 'none', nut: [...document.querySelectorAll('#lop-giao-dien button')].filter((b) => b.offsetParent).map((b) => b.id).filter(Boolean) }));
        await q.context().close();
        return r;
      };
      const a = await dem('/tham-quan.html?dong=0');
      const b = await dem('/nhung-choi');
      const RUT = ['mo-album', 'checkin', 'chup-anh', 'che-do-anh', 'tour', 'cau-mau', 'doi-thoi-tiet', 'xin-di'];
      const thieu = a.nut.filter((x) => !b.nut.includes(x) && !RUT.includes(x));
      kiem(b.can && thieu.length === 0, 'cảm ứng: khung chơi có cần điều khiển + đủ nút như tham-quan (trừ nút rút gọn)', `thiếu: ${thieu.join(', ') || 'không'}; có ${b.nut.length} nút`);
    }
    // ?choi=0 (trang chủ không muốn chơi).
    await p.goto(`${GOC}/nhung.html?choi=0`);
    await p.waitForFunction(() => document.getElementById('khung')?.dataset.sanSang === '1', null, { timeout: 300000 });
    kiem(await p.isHidden('#nut-tha'), '?choi=0 ẩn nút "Thả nhân vật"');
    kiem(loiJs === 0, 'không lỗi JS');
    await ctx.close();
  },
  // Kế hoạch U: 3d=0 (trang tích hợp chỉ 2D), bộ nút gọn, nhãn ấp viết hoa + mờ theo mức phóng.
  'gon': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    await p.goto(`${GOC}/tools/thu/nhung/chu.html?3d=0`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    kiem(new URL(f.url()).searchParams.get('3d') === '0', 'SDK urlNhung({ ba: false }) -> 3d=0');
    const nut = await f.evaluate(() => [...document.querySelectorAll('#nut button, .la-ban-nhom button')].filter((b) => b.offsetParent).map((b) => b.id));
    kiem(nut.join(',') === 'nut-lop,la-ban', '3d=0: chỉ nút Lớp + la bàn (không 2D/3D, +/-, toàn xã, toàn màn hình, xoay, thả nhân vật)', nut.join(','));
    const r = await p.evaluate(() => window.__chu.bd.datCheDo('3d').then(() => 'ok', (e) => `loi: ${e?.message ?? e}`));
    await p.waitForTimeout(1500);
    kiem(r !== 'ok' && await f.getAttribute('#khung', 'data-che-do') === '2d', '3d=0: lệnh datCheDo("3d") bị từ chối, giữ 2D', r);
    kiem(await f.evaluate(() => !performance.getEntriesByType('resource').some((e) => /ban-do-3d\.ts|\/deps\/three|\.bin(\?|$)/.test(e.name))), '3d=0: không tải mã / dữ liệu 3D');
    kiem((await f.textContent('#lop-2d .nhan-ap[data-ma="an-hoa"]')).startsWith('AN HÒA'), 'tên ấp viết hoa, bỏ chữ "Ấp" ("AN HÒA")', await f.textContent('#lop-2d .nhan-ap[data-ma="an-hoa"]'));
    // Nhãn ấp mờ dần khi thu nhỏ, rõ khi phóng.
    await f.evaluate(() => window.__bd2.jumpTo({ zoom: 9.6 })); await f.waitForTimeout(800);
    const mo = await f.evaluate(() => Number(getComputedStyle(document.querySelector('#lop-2d .nhan-ap')).opacity));
    await f.evaluate(() => window.__bd2.jumpTo({ zoom: 13 })); await f.waitForTimeout(800);
    const ro = await f.evaluate(() => Number(getComputedStyle(document.querySelector('#lop-2d .nhan-ap')).opacity));
    kiem(mo < 0.2 && ro > 0.95, '2D: nhãn ấp mờ khi thu nhỏ, rõ khi phóng', `zoom 9,6: ${mo.toFixed(2)} | zoom 13: ${ro.toFixed(2)}`);
    kiem(loiJs === 0, 'không lỗi JS');
    await ctx.close();
    // Trang /ban-do (mặc định): đúng bộ nút đã chốt.
    const c2 = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p2 = await c2.newPage();
    await p2.goto(`${GOC}/tools/thu/nhung/chu.html?che-do=3d`);
    await p2.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f2 = p2.frames().find((x) => x.url().includes('/nhung.html'));
    const nut2 = await f2.evaluate(() => [...document.querySelectorAll('#nut button, .la-ban-nhom button, #nut-tim')].filter((b) => b.offsetParent).map((b) => b.id).sort());
    kiem(nut2.join(',') === 'la-ban,nut-lop,nut-tha,nut-tim', '/ban-do 3D: chỉ Thả nhân vật, Tìm (kính lúp), Lớp, La bàn', nut2.join(','));
    await c2.close();
  },
  // Kế hoạch U: sương ngoài xã dày dần theo khoảng cách tới ranh (đọc pixel ảnh chụp: điểm xa ngoài xã gần màu sương hơn điểm trong xã).
  'suong': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    await p.goto(`${GOC}/tools/thu/nhung/chu.html?che-do=3d`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    await f.waitForFunction(() => document.getElementById('khung').dataset.vanh, null, { timeout: 300000 });
    // Toàn vùng (thu hết cỡ, giới hạn R1 dừng ở hộp vành), dò lưới điểm màn hình -> điểm mặt đất -> khoảng cách tới ranh xã; so màu ảnh chụp
    // nhóm TRONG xã với nhóm NGOÀI xã cách ranh >= 3 km.
    const hopBd = await p.locator('#bd').boundingBox();
    await p.mouse.move(hopBd.x + hopBd.width / 2, hopBd.y + hopBd.height / 2);
    for (let i = 0; i < 30; i += 1) await p.mouse.wheel(0, 300);
    await choYen(p, f, '3d');
    const diem = await f.evaluate(() => {
      const v = window.__ranhXaCanh(); const c = window.__kn3.ve.domElement; const r = c.getBoundingClientRect();
      const trong = (x, z) => { let t = false; for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) { const [xi, zi] = v[i]; const [xj, zj] = v[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) t = !t; } return t; };
      const kc = (x, z) => { let m = Infinity; for (let i = 0; i < v.length; i += 1) { const p = v[i]; const q = v[(i + 1) % v.length]; const dx = q[0] - p[0]; const dz = q[1] - p[1]; const l = dx * dx + dz * dz; const k = l ? Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / l)) : 0; m = Math.min(m, Math.hypot(x - p[0] - k * dx, z - p[1] - k * dz)); } return m; };
      const ra = { trong: [], xa: [] };
      for (let i = 1; i < 24; i += 1) for (let j = 1; j < 16; j += 1) {
        const sx = r.left + (i / 24) * r.width; const sy = r.top + (j / 16) * r.height;
        const q = window.__chiDat3(sx, sy); if (!q) continue;
        const u = [(sx - r.left) / r.width, (sy - r.top) / r.height];
        if (trong(q.x, q.z)) { if (kc(q.x, q.z) > 300) ra.trong.push(u); } else if (kc(q.x, q.z) >= 3000) ra.xa.push(u);
      }
      return ra;
    });
    const anh = await p.evaluate(() => window.__chu.bd.chupAnh());
    const tb = await f.evaluate(async ([src, d]) => {
      const im = new Image(); im.src = src; await im.decode();
      const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
      const tb = (ds) => { const t = [0, 0, 0]; for (const [u, w] of ds) { const px = g.getImageData(Math.round(u * im.width), Math.round(w * im.height), 1, 1).data; t[0] += px[0]; t[1] += px[1]; t[2] += px[2]; } return t.map((x) => x / Math.max(1, ds.length)); };
      return { trong: tb(d.trong), xa: tb(d.xa) };
    }, [anh, diem]);
    const SUONG = [0xc9, 0xdb, 0xe8];
    const cach = (m) => Math.hypot(m[0] - SUONG[0], m[1] - SUONG[1], m[2] - SUONG[2]);
    kiem(diem.trong.length >= 10 && diem.xa.length >= 10 && cach(tb.xa) < 45 && cach(tb.trong) > cach(tb.xa) + 40, '3D: ngoài xã cách ranh >= 3 km gần màu sương, trong xã nét', `${diem.trong.length} / ${diem.xa.length} điểm; cách màu sương: trong ${cach(tb.trong).toFixed(0)}, xa ${cach(tb.xa).toFixed(0)}`);
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-suong.png` });
    await ctx.close();
  },
  // T1: phím mũi tên giữ = trôi mượt; lăn một nấc = x1,2 đi qua nhiều khung.
  'muot': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    await p.goto(`${GOC}/tools/thu/nhung/chu.html?che-do=3d`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    await choYen(p, f, '3d');
    await f.evaluate(() => { const k = window.__kn3; k.bayToi(k.dk.target.x, k.dk.target.z, 2500); }); await choYen(p, f, '3d');
    // Ghi tâm nhìn MỖI KHUNG trong lúc giữ phím 1,5 giây.
    await f.evaluate(() => { window.__vet = []; const ghi = () => { const t = window.__kn3.dk.target; window.__vet.push([t.x, t.z, window.__kn3.may.position.distanceTo(t)]); if (window.__vet.length < 4000) requestAnimationFrame(ghi); }; requestAnimationFrame(ghi); });
    await f.focus('#khung');
    await p.keyboard.down('ArrowRight'); await f.waitForTimeout(5000); await p.keyboard.up('ArrowRight');
    await f.waitForTimeout(1500);
    const vet = await f.evaluate(() => { const v = window.__vet; window.__vet = []; return v; });
    const rong = 2 * 2500 * Math.tan((25 * Math.PI) / 180) * (1068 / 520);
    let lonNhat = 0; let tong = 0;
    for (let i = 1; i < vet.length; i += 1) { const d = Math.hypot(vet[i][0] - vet[i - 1][0], vet[i][1] - vet[i - 1][1]); lonNhat = Math.max(lonNhat, d); tong += d; }
    const soBuoc = vet.slice(1).filter((x, i) => Math.hypot(x[0] - vet[i][0], x[1] - vet[i][1]) > 0.5).length;
    kiem(tong > rong * 0.05 && soBuoc >= 2, '3D: giữ mũi tên phải -> bản đồ trôi liên tục qua nhiều khung', `${Math.round(tong)} m qua ${soBuoc} khung`);
    // Mỗi khung bị chặn bởi VẬN TỐC (45% bề ngang / giây x khung dài nhất 0,1 giây) - không còn bước nhảy 12% tức thì.
    // Trần mỗi khung: vận tốc giữ phím x khung dài nhất (0,1 s) + phần bước chạm (12% x khoảng cách) tiêu trong một khung 0,1 s (63%).
    const tran = rong * 0.45 * 0.1 * 1.1 + 2500 * 0.12 * 0.65;
    kiem(lonNhat <= tran, '3D: không bước nhảy (mỗi khung <= vận tốc x thời gian khung)', `bước lớn nhất ${Math.round(lonNhat)} m, trần ${Math.round(tran)} m`);
    // Một nấc lăn: tầm nhìn x ~1,2 và đổi dần qua >= 3 khung.
    const kc0 = await f.evaluate(() => window.__kn3.may.position.distanceTo(window.__kn3.dk.target));
    const hop = await p.locator('#bd').boundingBox();
    await p.mouse.move(hop.x + hop.width / 2, hop.y + hop.height / 2);
    await p.mouse.wheel(0, 100);
    await f.waitForTimeout(3000); await choYen(p, f, '3d');
    const vet2 = await f.evaluate(() => window.__vet);
    const kc1 = await f.evaluate(() => window.__kn3.may.position.distanceTo(window.__kn3.dk.target));
    const doiKc = new Set(vet2.map((x) => Math.round(x[2]))).size;
    kiem(Math.abs(kc1 / kc0 - 1.2) < 0.06, '3D: một nấc con lăn = x1,2 tầm nhìn (trước x1,41)', `x${(kc1 / kc0).toFixed(3)}`);
    kiem(doiKc >= 3, '3D: một nấc lăn đổi tầm nhìn dần qua nhiều khung (không nhảy)', `${doiKc} giá trị khác nhau`);
    kiem(loiJs === 0, 'không lỗi JS');
    await ctx.close();
  },
  // R1: la bàn (2D + 3D) - kim theo hướng nhìn, kéo ngang = xoay cùng chiều camera trò chơi, kéo dọc = nghiêng (3D), bấm = về Bắc.
  'la-ban': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    for (const cd of ['2d', '3d']) {
      await p.goto(`${GOC}/tools/thu/nhung/chu.html${cd === '3d' ? '?che-do=3d' : ''}`);
      await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
      const f = p.frames().find((x) => x.url().includes('/nhung.html'));
      await choYen(p, f, cd);
      kiem((await f.locator('[data-lenh="bac"]').count()) === 0 && await f.isVisible('#la-ban') && (await f.locator('#kim text').count()) === 0, `${cd}: la bàn thay nút "B", không còn chữ trong la bàn (T1)`);
      const lb = await f.locator('#la-ban').boundingBox();
      const lx = lb.x + lb.width / 2; const ly = lb.y + lb.height / 2;
      // Kéo la bàn sang phải 60 px: như kéo cảnh sang phải trong trò chơi (tt.xoay -= dx * 0.005) -> phương vị camera GIẢM ~17 độ
      // (bearing tăng ~17 độ).
      const h0 = await tamNhin(f, cd);
      await p.mouse.move(lx, ly); await p.mouse.down(); await p.mouse.move(lx + 60, ly, { steps: 6 }); await p.mouse.up();
      await p.waitForTimeout(1200);
      const h1 = await tamNhin(f, cd);
      const doi = lechGoc(h1.huong, h0.huong);
      // tamNhin 2D: huong = bearing; 3D: huong = phương vị camera (= -bearing).
      const theoGame = cd === '2d' ? doi : -doi;
      kiem(Math.abs(theoGame - 17.2) < 3, `${cd}: kéo la bàn sang phải 60 px -> xoay cùng chiều camera trò chơi (~17 độ)`, `${doi.toFixed(1)} độ`);
      const kimXoay = await f.evaluate(() => getComputedStyle(document.getElementById('kim')).transform);
      kiem(kimXoay !== 'none', `${cd}: kim la bàn quay theo hướng nhìn`, kimXoay);
      if (cd === '3d') {
        // Toàn xã đã ở nghiêng tối đa của khoảng cách đó (R1 "xa thì bớt nghiêng") - phóng gần trước.
        await f.evaluate(() => { const k = window.__kn3; k.bayToi(k.dk.target.x, k.dk.target.z, 2500); }); await choYen(p, f, cd);
        const n0 = (await tamNhin(f, cd)).nghieng;
        await p.mouse.move(lx, ly); await p.mouse.down(); await p.mouse.move(lx, ly - 60, { steps: 6 }); await p.mouse.up();
        await p.waitForTimeout(1200);
        const n1 = (await tamNhin(f, cd)).nghieng;
        kiem(n1 > n0 + 5, '3d: kéo la bàn lên = nghiêng thêm (như kéo dọc camera trò chơi)', `${n0.toFixed(1)} -> ${n1.toFixed(1)} độ`);
      }
      kiem((await f.locator('.nut-xoay').count()) === 0, `${cd}: không còn hai nút xoay (kế hoạch U - kéo la bàn / phím Shift + mũi tên)`);
      // Bấm la bàn = về Bắc (+ bỏ nghiêng ở 3D).
      await f.click('#la-ban');
      await choYen(p, f, cd);
      const v = await tamNhin(f, cd);
      kiem(Math.abs(lechGoc(v.huong, 0)) < 1 && (cd === '2d' || v.nghieng < 3), `${cd}: bấm la bàn -> về Bắc${cd === '3d' ? ' + bỏ nghiêng' : ''}`, `hướng ${v.huong.toFixed(1)}, nghiêng ${v.nghieng.toFixed(1)}`);
    }
    kiem(loiJs === 0, 'không lỗi JS');
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-la-ban.png` });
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
    kiem(await f.evaluate(() => { const o = JSON.parse(localStorage.getItem('nhung-lop-ap')); return o.vienAp === true && o.nenAp === false; }), 'lựa chọn nhớ trên máy (localStorage)');
    await p.evaluate(() => window.__chu.bd.datRanhAp({ vienAp: false }));
    kiem(await vis('ap-vien') === 'none' && !(await f.isChecked('#lop-vien-ap')) && await vis('xa-vien') === 'visible', 'lệnh datLop { vienAp: false } -> ẩn viền ấp, công tắc theo, ranh xã vẫn hiện');
    await p.evaluate(() => window.__chu.bd.datLop({ 'ranh-ap': true }));
    kiem(await vis('ap-to') === 'visible' && await vis('ap-vien') === 'visible' && await f.isVisible('#chu-giai'), 'lệnh v1 datLop { ranh-ap: true } = bật cả hai, chú giải hiện lại');
    await p.evaluate(() => window.__chu.bd.datRanhAp({ vienAp: false, nenAp: true }));
    // 3D nhận cùng trạng thái (viền trắng ẩn).
    await p.evaluate(() => window.__chu.bd.datCheDo('3d'));
    const vien3 = () => f.evaluate(() => window.__lopAp3().nhom.children.filter((c) => c.isLineSegments && c.visible && c.material.isLineDashedMaterial && c.material.color.getHex() === 0xdc2626 /* T1: viền ấp đỏ mờ đứt */).length);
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
  // Bổ sung 21/10/2026 - thao tác THỐNG NHẤT trên máy tính: vuốt hai ngón trên bàn di chuột = DỜI bản đồ (như hai ngón trên điện thoại),
  // con lăn chuột vẫn phóng, kéo chuột trái nắm đúng điểm, Alt + vuốt / Shift + mũi tên / cử chỉ Safari = xoay / nghiêng / phóng.
  'ban-di': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    for (const cd of ['2d', '3d']) {
      await p.goto(`${GOC}/tools/thu/nhung/chu.html${cd === '3d' ? '?che-do=3d' : ''}`);
      await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
      const f = p.frames().find((x) => x.url().includes('/nhung.html'));
      const hop = await p.locator('#bd').boundingBox();
      const fx = hop.width / 2; const fy = hop.height / 2;
      await choYen(p, f, cd);
      // 3D toàn xã đã chạm giới hạn khung nhìn (R1) - phóng gần trước để vuốt không bị cản.
      if (cd === '3d') { await f.evaluate(() => { const k = window.__kn3; k.bayToi(k.dk.target.x, k.dk.target.z, 2500); }); await choYen(p, f, cd); }
      // 1. Vuốt hai ngón trên bàn di chuột (dòng sự kiện lăn nhỏ, có deltaX) -> dời theo ngón, KHÔNG phóng.
      await p.mouse.move(hop.x + fx, hop.y + fy);
      await ghimTai(f, cd, fx, fy);
      const t0 = await tamNhin(f, cd);
      const cao0 = cd === '3d' ? await f.evaluate(() => window.__kn3.may.position.y) : 0;
      // Bàn di chuột thật gửi ~60 sự kiện / giây; máy thử không card đồ họa làm Playwright giãn mỗi sự kiện vài giây (thành nhiều chuỗi
      // rời) -> phát dòng 12 sự kiện liền nhau ngay trong khung (cùng một chuỗi vuốt, cùng một khung hình).
      await f.evaluate(([id, x, y]) => {
        const el = id === 'lop-3d' ? document.querySelector('#lop-3d canvas') : document.querySelector('#lop-2d canvas');
        for (let i = 0; i < 12; i += 1) el.dispatchEvent(new WheelEvent('wheel', { deltaX: 5, deltaY: 8, deltaMode: 0, clientX: x, clientY: y, bubbles: true, cancelable: true }));
      }, [cd === '2d' ? 'lop-2d' : 'lop-3d', fx, fy]);
      await p.waitForTimeout(1500);
      const [gx, gy] = await viTriGhim(f, cd);
      const t1 = await tamNhin(f, cd);
      const lech = Math.hypot(gx - (fx - 60), gy - (fy - 96));
      kiem(lech <= 6, `${cd}: vuốt hai ngón trên bàn di chuột -> bản đồ dời theo ngón (60, 96 px)`, `dời ${Math.round(gx - fx)}, ${Math.round(gy - fy)} - lệch ${lech.toFixed(1)} px`);
      // 3D: độ cao camera (khoảng cách tới tâm xoay đổi khi tâm trượt dọc tia nhìn theo địa hình - hình không đổi).
      const cao1 = cd === '3d' ? await f.evaluate(() => window.__kn3.may.position.y) : 0;
      kiem(cd === '2d' ? Math.abs(t1.z - t0.z) < 0.03 : Math.abs(cao1 / cao0 - 1) < 0.01, `${cd}: vuốt bàn di chuột KHÔNG phóng`, cd === '2d' ? `${t0.z.toFixed(3)} -> ${t1.z.toFixed(3)}` : `cao camera ${Math.round(cao0)} -> ${Math.round(cao1)} m`);
      kiem(await p.evaluate(() => scrollY) === 0, `${cd}: trang chủ không cuộn khi vuốt trên bản đồ`);
      // 2. Con lăn chuột (nấc lớn, sau khoảng lặng) vẫn phóng.
      await p.waitForTimeout(400);
      await p.mouse.wheel(0, -300);
      await p.waitForTimeout(1500);
      const t2 = await tamNhin(f, cd);
      kiem(t2.z > t1.z + 0.3, `${cd}: con lăn chuột vẫn phóng`, `${t1.z.toFixed(2)} -> ${t2.z.toFixed(2)}`);
      await choYen(p, f, cd);
      // 3. Kéo chuột trái: điểm dưới con trỏ đi đúng theo con trỏ (3D trước đây hụt ~25% ở góc nghiêng).
      await ghimTai(f, cd, fx, fy);
      await p.mouse.move(hop.x + fx, hop.y + fy);
      await p.mouse.down();
      await p.mouse.move(hop.x + fx + 120, hop.y + fy + 70, { steps: 8 });
      await p.waitForTimeout(1200);
      const [kx, ky] = await viTriGhim(f, cd);
      await p.mouse.up();
      const lk = Math.hypot(kx - fx - 120, ky - fy - 70);
      kiem(lk <= 4, `${cd}: kéo chuột trái nắm đúng điểm (120, 70 px)`, `dời ${Math.round(kx - fx)}, ${Math.round(ky - fy)} - lệch ${lk.toFixed(1)} px`);
      await choYen(p, f, cd);
      // 4. Alt + vuốt ngang trên bàn di chuột = xoay.
      const h0 = (await tamNhin(f, cd)).huong;
      await p.keyboard.down('Alt');
      for (let i = 0; i < 8; i += 1) { await p.mouse.wheel(10, 0); await p.waitForTimeout(16); }
      await p.keyboard.up('Alt');
      await p.waitForTimeout(1000);
      const h1 = (await tamNhin(f, cd)).huong;
      kiem(Math.abs(lechGoc(h1, h0)) > 5, `${cd}: Alt + vuốt bàn di chuột xoay bản đồ`, `${h0.toFixed(1)} -> ${h1.toFixed(1)} độ`);
      // 5. Shift + mũi tên: xoay (trái / phải), nghiêng (lên / xuống, 3D).
      await f.focus('#khung');
      await p.keyboard.press('Shift+ArrowRight');
      await p.waitForTimeout(1200);
      const t5 = await tamNhin(f, cd);
      kiem(Math.abs(lechGoc(t5.huong, h1)) > 5, `${cd}: Shift + mũi tên phải xoay`, `${h1.toFixed(1)} -> ${t5.huong.toFixed(1)} độ`);
      if (cd === '3d') {
        await p.keyboard.press('Shift+ArrowDown');
        await p.waitForTimeout(800);
        const t6 = await tamNhin(f, cd);
        kiem(Math.abs(t6.nghieng - t5.nghieng) > 2, '3d: Shift + mũi tên xuống đổi độ nghiêng', `${t5.nghieng.toFixed(1)} -> ${t6.nghieng.toFixed(1)} độ`);
      }
      // 6. Safari macOS: chụm / vặn trên bàn di chuột là gesturestart / gesturechange (giả lập sự kiện) -> phóng x2 + xoay 20 độ.
      await choYen(p, f, cd);
      const t7 = await tamNhin(f, cd);
      await f.evaluate(([id, x, y]) => {
        const el = document.getElementById(id);
        const phat = (loai, scale, rotation) => { const e = new Event(loai, { cancelable: true, bubbles: true }); Object.assign(e, { scale, rotation, clientX: x, clientY: y }); el.dispatchEvent(e); };
        phat('gesturestart', 1, 0); phat('gesturechange', 1.5, 10); phat('gesturechange', 2, 20); phat('gestureend', 2, 20);
      }, [cd === '2d' ? 'lop-2d' : 'lop-3d', fx, fy]);
      await p.waitForTimeout(1200);
      const t8 = await tamNhin(f, cd);
      kiem(Math.abs(t8.z - t7.z - 1) < 0.1, `${cd}: cử chỉ Safari chụm x2 -> phóng đúng một mức`, `${t7.z.toFixed(2)} -> ${t8.z.toFixed(2)}`);
      kiem(Math.abs(Math.abs(lechGoc(t8.huong, t7.huong)) - 20) < 2, `${cd}: cử chỉ Safari vặn 20 độ -> xoay 20 độ`, `${lechGoc(t8.huong, t7.huong).toFixed(1)} độ`);
    }
    kiem(loiJs === 0, 'không lỗi JS');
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
