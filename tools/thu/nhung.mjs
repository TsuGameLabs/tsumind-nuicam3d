/**
 * THỬ TRANG NHÚNG /nhung (kế hoạch M, 20/10/2026) qua trang chủ giả `tools/thu/nhung/chu.html` - KHÁC NGUỒN (chủ localhost:3010,
 * khung 127.0.0.1:3010) giống trungtamdieuhanh.xanuicam.vn nhúng 3d.xanuicam.vn. Thử: sẵn sàng + khung sạch (N1), mặc định 2D MapLibre +
 * nền OpenFreeMap (N2), 7 nhãn ấp, lệnh SDK (chọn / bay tới / tô màu chia lớp / 2D <-> 3D / chụp ảnh / lớp), rê chuột, bấm nhãn -> sự
 * kiện về trang chủ, con lăn không Ctrl cuộn TRANG CHỦ (cử chỉ hợp tác); nhóm `cap-nhat` (3D): sửa ở studio áp tại chỗ.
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

    // Cử chỉ hợp tác: con lăn không Ctrl trên bản đồ -> trang chủ cuộn, bản đồ nhắc.
    // Bấm nhãn ở trên đã KÍCH HOẠT bản đồ (con lăn phóng được tới khi chuột rời khung) -> bấm ra trang chủ rồi đưa chuột vào lại.
    const hop = await p.locator('#bd').boundingBox();
    await p.mouse.click(5, 5);
    await f.waitForFunction(() => !document.getElementById('khung').dataset.kichHoat, null, { timeout: 60000 }).catch(() => null);
    await p.mouse.move(hop.x + hop.width / 2, hop.y + hop.height / 2, { steps: 4 });
    const y0 = await p.evaluate(() => scrollY);
    // Máy không card đồ họa: khung bận vẽ 1-3 khung/giây -> chờ theo điều kiện, không theo đồng hồ.
    const nhac = f.waitForFunction(() => !document.getElementById('goi-y').hidden, null, { timeout: 60000, polling: 50 }).then(() => true, () => false);
    await p.mouse.wheel(0, 300);
    await p.waitForFunction((y) => scrollY > y, y0, { timeout: 60000 }).catch(() => null);
    const y1 = await p.evaluate(() => scrollY);
    kiem(y1 > y0, 'con lăn không Ctrl trên bản đồ cuộn TRANG CHỦ', `${y0} -> ${y1}`);
    kiem(await nhac, 'bản đồ nhắc "giữ Ctrl khi cuộn"');
    kiem(loiJs === 0, 'không lỗi JS');
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-cuon.png` });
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
