/**
 * THỬ TRANG NHÚNG /nhung (kế hoạch M, 20/10/2026) qua trang chủ giả `tools/thu/nhung/chu.html` - KHÁC NGUỒN (chủ localhost:3010,
 * khung 127.0.0.1:3010) giống trungtamdieuhanh.xanuicam.vn nhúng 3d.xanuicam.vn. Thử: sẵn sàng + khung sạch (N1), 7 nhãn ấp, lệnh SDK
 * (chọn / bay tới / tô màu / 2D / chụp ảnh / lớp), bấm nhãn -> sự kiện về trang chủ, con lăn không Ctrl cuộn TRANG CHỦ (cử chỉ hợp tác).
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
    kiem((await f.locator('.nhan-ap').count()) === 7, '7 nhãn tên ấp');

    await p.evaluate(() => window.__chu.bd.chonAp('Ấp An Lợi'));
    kiem(await f.getAttribute('#khung', 'data-chon') === 'an-loi', 'lệnh chonAp("Ấp An Lợi") -> chọn an-loi');
    await p.evaluate(() => window.__chu.bd.bayToiAp('vo dau'));
    await p.evaluate(() => window.__chu.bd.toMau({ 'Ấp An Hòa': 120, 'An Thạnh': 80, 'AN LỢI': 30, 'Toàn xã': 999 }, { tieuDe: 'Đã làm sạch', donVi: 'thửa' }));
    kiem(await f.isVisible('#chu-giai'), 'tô màu: hiện chú giải');
    kiem((await f.textContent('#chu-giai')).includes('120 thửa'), 'chú giải bỏ dòng "Toàn xã" (giá trị lớn nhất 120)', await f.textContent('#chu-giai'));
    kiem((await f.textContent('.nhan-ap[data-ma="an-hoa"]')).includes('120'), 'nhãn ấp kèm số liệu');
    await p.evaluate(() => window.__chu.bd.datCheDo('2d'));
    kiem((await f.textContent('#nut-che-do')) === '3D', 'datCheDo("2d") -> nút đổi thành 3D');
    const anh = await p.evaluate(() => window.__chu.bd.chupAnh());
    kiem(anh.startsWith('data:image/png;base64,') && anh.length > 5000, 'chupAnh trả PNG', `${anh.length} ký tự`);
    await p.evaluate(() => window.__chu.bd.datLop({ 'nhan-ap': false }));
    kiem(!(await f.isVisible('.nhan-ap[data-ma="an-hoa"]')), 'datLop nhan-ap=false ẩn nhãn');
    await p.evaluate(() => window.__chu.bd.datLop({ 'nhan-ap': true }));
    await p.evaluate(() => window.__chu.bd.xemToanXa());
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-chu.png` });

    // Bấm nhãn trong khung -> sự kiện chonAp về trang chủ.
    // Nhãn đi theo camera: chờ hoạt ảnh "xem toàn xã" dừng (vị trí nhãn đứng yên qua hai lần đo) rồi mới bấm.
    for (let i = 0, truoc = ''; i < 60; i += 1) {
      await p.waitForTimeout(600);
      const r = await f.evaluate(() => { const q = document.querySelector('.nhan-ap[data-ma="tan-dinh"]').getBoundingClientRect(); return `${Math.round(q.x)},${Math.round(q.y)}`; });
      if (r === truoc) break;
      truoc = r;
    }
    await f.click('.nhan-ap[data-ma="tan-dinh"]', { force: true });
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
    let goi = { bam: 'g1', patch: { v: 1, o: { '0_0': [{ loai: 'them-duong', id: 'duong-moi', cap: 'residential', rong: 6, ten: 'Hẻm mới', diem: [[-1900, -1600], [-1700, -1600]] }] } } };
    let ranh = null;
    await ctx.route('**/api/the-gioi', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: goi }) }));
    await ctx.route('**/api/ban-do/v1/ap/canh', (r) => (ranh ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: ranh }) }) : r.fulfill({ status: 404, body: '{}' })));
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    await p.goto(`${GOC}/tools/thu/nhung/chu.html`);
    await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 });
    const f = p.frames().find((x) => x.url().includes('/nhung.html'));
    kiem(await f.getAttribute('#khung', 'data-the-gioi') === 'g1', 'nạp gói thế giới đã xuất bản (g1) lúc khởi động');
    await p.evaluate(() => window.__chu.bd.toMau({ 'An Hòa': 5, 'An Lợi': 9 }, { tieuDe: 'Giữ màu' }));
    // Studio xuất bản gói mới (nâng địa hình) + duyệt ranh ấp -> bản đồ tự hỏi lại (nhịp 3 phút; ở đây kích bằng visibilitychange).
    goi = { bam: 'g2', patch: { v: 1, o: { '0_0': [{ loai: 'do-cao', id: 'c1', x: -1900, z: -1580, banKinh: 300, doi: 40 }] } } };
    const banGoc = JSON.parse(readFileSync(new URL('../../public/data/ranh-ap.json', import.meta.url), 'utf8'));
    ranh = { bam: 'r-duyet', ban: { ...banGoc, trangThai: 'DA_DUYET', ghiChu: 'Đã duyệt. Căn cứ: QĐ thử' } };
    await f.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await f.waitForFunction(() => document.getElementById('khung').dataset.theGioi === 'g2', null, { timeout: 120000 }).catch(() => null);
    kiem(await f.getAttribute('#khung', 'data-the-gioi') === 'g2', 'gói mới (g2, sửa địa hình) áp tại chỗ, không tải lại trang');
    kiem(await p.evaluate(() => window.__chu.su.some((x) => x.su === 'sanSang' && x.trangThaiRanh === 'DA_DUYET')), 'bên nhúng nhận sanSang mới (DA_DUYET)');
    kiem(await f.isVisible('#chu-giai') && (await f.textContent('#chu-giai')).includes('Giữ màu'), 'màu số liệu bên nhúng đã gửi vẫn giữ');
    kiem(loiJs === 0, 'không lỗi JS');
    if (ANH) await p.screenshot({ path: `${ANH}/nhung-cap-nhat.png` });
    await ctx.close();
  },
});
