/**
 * CT1 (30/11/2026) - CÁP TREO trong trò chơi: mô hình thật của CT1m, nút nổi ở ga, hộp vé (giá + thời điểm giá của studio),
 * chuyến đi trong cabin (khoá điều khiển, thanh tiến độ). Cách chạy: đầu `chung.mjs` (cần dev server :3010).
 *   mo-hinh   - ba mô hình `cap-treo-*` của CT1m thay được hình khối tạm; 18 cabin chạy vòng.
 *   ga-chan   - Ga Lâm Viên: nút nổi "Đi cáp treo?" -> hộp "Đi cáp treo lên núi?" hai vé 270.000đ / 360.000đ + thời điểm giá;
 *               chọn Khứ hồi -> lên cabin, trạng thái `cap-treo` khoá điều khiển, thanh tiến độ chạy, cabin chở đi.
 *   ga-nui    - Ga Ông Bướm: hộp "Đi cáp treo xuống núi?" với vé 170.000đ.
 *   gia-studio- giá + ngày áp dụng do studio đặt (giả lập `/api/gia-dich-vu`) hiện ĐÚNG trên nút và dòng ghi chú.
 *   khong-ga  - đứng xa ga thì không có nút; đang lái xe cũng không (chỉ đi bộ mới lên cabin được).
 */
import { ANH, chay, doLai, kiem, moi } from './chung.mjs';

// Bẫy ST5g: bài thử có NHÂN VẬT ĐI BỘ phải gieo khoá `nhan-vat`, không thì modal "Nhân vật của bạn" mở lúc vào và người đứng im.
const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.tu-xoay': '0' };
const HAN = Math.max(120000, Number(process.env.HAN_CHO ?? 0));
/** Ga Lâm Viên (chân núi) và Ga Ông Bướm (trên núi) - `public/data/cap-treo.json`. */
const GA_CHAN = { x: -2388, z: -2379 };
const GA_NUI = { x: -5771, z: -3094 };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const cho = (p, dk, ms = HAN) => p.waitForFunction(dk, null, { timeout: ms, polling: 200 }).then(() => true).catch(() => false);
const so = (p) => p.evaluate(() => window.__ct1());
const tai = (q, them = '') => `/tham-quan.html?dong=0&nhieu=0&x=${q.x}&z=${q.z}${them}`;

/** Gói giá giả lập của studio (dạng phản hồi `/api/gia-dich-vu`). */
const tuyenGia = (dichVu) => [['**/api/gia-dich-vu*', (r) => r.fulfill({
  status: 200, contentType: 'application/json',
  body: JSON.stringify({ data: { ngay: '2026-11-30', dichVu, nhanSu: {} } }),
})]];

await chay({
  async 'mo-hinh'() {
    console.log('CÁP TREO - MÔ HÌNH THẬT (CT1m)');
    const p = await moi(tai(GA_CHAN), { kho: KHO });
    await choTg(p, 1);
    const xong = await cho(p, () => window.__ct1 && window.__ct1().moHinh);
    const s = await so(p);
    kiem(xong && s.moHinh, 'ba mô hình cap-treo-* nạp xong và thay vào chỗ hình khối tạm');
    kiem(s.soCabin === 18, '18 cabin chạy vòng', String(s.soCabin));
    kiem(s.gaGan && s.gaGan.ten === 'Ga Lâm Viên' && s.gaGan.viTri === 'chan', 'đứng ở ga CHÂN NÚI', JSON.stringify(s.gaGan));
    if (ANH) await p.screenshot({ path: `${ANH}/ct1-ga-lam-vien.png` });
    await p.context().close();
  },

  async 'ga-chan'() {
    console.log('CÁP TREO - GA CHÂN NÚI: NÚT NỔI, HỘP VÉ, LÊN CABIN');
    const p = await moi(tai(GA_CHAN), { kho: KHO });
    await choTg(p, 1);
    kiem(await cho(p, () => window.__ct1 && window.__ct1().nut === 'Đi cáp treo?'), 'tới gần ga: hiện nút nổi "Đi cáp treo?"');
    await p.click('#len-cap');
    kiem(await cho(p, () => window.__ct1().hop), 'bấm nút: mở hộp thoại vé');
    const s = await so(p);
    kiem(s.chu === 'Đi cáp treo lên núi?', 'tiêu đề hộp đúng ga chân núi', s.chu);
    kiem(s.ve.length === 2 && s.ve[0] === 'Một chiều 270.000đ' && s.ve[1] === 'Khứ hồi 360.000đ', 'hai nút vé đúng giá niêm yết', JSON.stringify(s.ve));
    kiem(s.chuGia.length === 2 && s.chuGia.every((c) => c.startsWith('Giá niêm yết tham khảo')), 'mỗi vé có ghi chú thời điểm giá', JSON.stringify(s.chuGia));
    const moTa = await p.textContent('#hcp-mo-ta');
    kiem(/NGẮM CẢNH/.test(moTa) && /không tự di chuyển/.test(moTa) && /ga đích/.test(moTa), 'mô tả: chỉ ngắm cảnh, không tự di chuyển, tới ga đích mới đi tiếp', moTa);
    if (ANH) await p.screenshot({ path: `${ANH}/ct1-hop-ve.png` });

    const d0 = await p.evaluate(() => ({ ...window.__do, ...window.__ct1() }));
    await p.click('#hcp-nut button[data-ve="len-khu-hoi"]');
    kiem(await cho(p, () => Boolean(window.__ct1().diCap)), 'chọn vé Khứ hồi: lên cabin');
    // Máy không card đồ hoạ chạy < 1 khung/giây: chờ KHUNG ĐẦU sau khi lên cabin (thanh tiến độ do vòng lặp dựng).
    kiem(await cho(p, () => window.__ct1().tienDo !== null), 'khung hình đầu trong cabin: thanh tiến độ hiện ra');
    const s1 = await so(p);
    kiem(!s1.hop, 'hộp vé đóng lại sau khi chọn vé');
    kiem(s1.diCap && s1.diCap.ve === 'len-khu-hoi' && s1.diCap.tuDau === true, 'đi bằng vé khứ hồi từ ga đầu tuyến', JSON.stringify(s1.diCap));
    kiem(s1.conLuotVe === true, 'vé khứ hồi giữ lại lượt về cho ga trên núi');
    kiem(s1.nut === null, 'đang trong cabin: nút nổi ẩn đi');
    // `__do` chỉ ghi lại mỗi giây thời gian khung hình - chờ nhịp đo MỚI rồi mới đọc trạng thái điều khiển.
    const dk = await doLai(p).then((q) => q.ttDk);
    kiem(dk === 'cap-treo', 'trạng thái điều khiển `cap-treo` (khoá điều khiển)', dk);
    kiem(s1.tienDo !== null && /Đang đi cáp treo/.test(s1.tienDo.chu) && /còn \d/.test(s1.tienDo.chu), 'thanh tiến độ + thời gian còn lại', s1.tienDo && s1.tienDo.chu);

    await choTg(p, 8);
    const s2 = await so(p);
    kiem(Math.hypot(s2.cabin.x - d0.x, s2.cabin.z - d0.z) > 10, 'cabin chở người chơi đi', `${Math.round(Math.hypot(s2.cabin.x - d0.x, s2.cabin.z - d0.z))} m`);
    kiem(s2.cabin.chieu === 1 && s2.cabin.s > s1.cabin.s, 'chạy ĐÚNG CHIỀU lên núi (quãng tăng)', `${s1.cabin.s} -> ${s2.cabin.s} m`);
    kiem(s2.tienDo.phan > s1.tienDo.phan && s2.tienDo.phan < 1, 'tiến độ tăng dần, chưa tới ga đích', `${s1.tienDo.phan} -> ${s2.tienDo.phan}`);
    const dnc = await p.evaluate(() => { const q = window.__do; return { x: q.x, z: q.z }; });
    kiem(Math.hypot(dnc.x - s2.cabin.x, dnc.z - s2.cabin.z) < 3, 'người chơi đứng TRONG cabin', JSON.stringify(dnc));
    if (ANH) await p.screenshot({ path: `${ANH}/ct1-trong-cabin.png` });
    await p.context().close();
  },

  async 'ga-nui'() {
    console.log('CÁP TREO - GA TRÊN NÚI: VÉ XUỐNG NÚI');
    const p = await moi(tai(GA_NUI), { kho: KHO });
    await choTg(p, 1);
    kiem(await cho(p, () => window.__ct1 && window.__ct1().nut === 'Đi cáp treo?'), 'tới gần Ga Ông Bướm: hiện nút nổi');
    const g = (await so(p)).gaGan;
    kiem(g && g.viTri === 'nui' && g.tuDau === false, 'nhận ra ga TRÊN NÚI (cuối tuyến)', JSON.stringify(g));
    await p.click('#len-cap');
    kiem(await cho(p, () => window.__ct1().hop), 'mở hộp thoại vé');
    const s = await so(p);
    kiem(s.chu === 'Đi cáp treo xuống núi?', 'tiêu đề hộp đúng ga trên núi', s.chu);
    kiem(s.ve.length === 1 && s.ve[0] === 'Cáp treo xuống núi 170.000đ', 'một vé xuống núi đúng giá', JSON.stringify(s.ve));
    await p.click('#hcp-nut button[data-ve="xuong"]');
    kiem(await cho(p, () => Boolean(window.__ct1().diCap)), 'lên cabin xuống núi');
    kiem(await cho(p, () => window.__ct1().tienDo !== null), 'thanh tiến độ hiện ra trong cabin');
    await choTg(p, 6);
    const s2 = await so(p);
    kiem(s2.cabin.chieu === -1, 'chạy ĐÚNG CHIỀU xuống núi', String(s2.cabin.chieu));
    kiem(s2.conLuotVe === false, 'vé xuống núi không sinh lượt về');
    await p.context().close();
  },

  async 'gia-studio'() {
    console.log('CÁP TREO - GIÁ DO STUDIO ĐẶT (ST8)');
    const p = await moi(tai(GA_CHAN), {
      kho: KHO,
      tuyen: tuyenGia([
        { ma: 'cap-treo-len-mot-chieu', ten: 'Cáp treo lên núi - Một chiều', nhom: 'cap-treo', donVi: 'vé / người', moTa: null, gia: 300000, ngayApDung: '2026-11-01', ghiChu: 'Theo thông báo của khu du lịch.' },
        { ma: 'cap-treo-len-khu-hoi', ten: 'Cáp treo lên núi - Khứ hồi', nhom: 'cap-treo', donVi: 'vé / người', moTa: null, gia: 390000, ngayApDung: '2026-11-01', ghiChu: null },
      ]),
    });
    await choTg(p, 1);
    await cho(p, () => window.__ct1 && window.__ct1().nut);
    await p.click('#len-cap');
    kiem(await cho(p, () => window.__ct1().hop), 'mở hộp thoại vé');
    const s = await so(p);
    kiem(s.ve[0] === 'Một chiều 300.000đ' && s.ve[1] === 'Khứ hồi 390.000đ', 'nút vé lấy giá của studio, không phải giá tham khảo', JSON.stringify(s.ve));
    kiem(s.chuGia[0] === 'Giá niêm yết tham khảo tại ngày 01/11/2026. Theo thông báo của khu du lịch.', 'dòng thời điểm giá + ghi chú của studio', s.chuGia[0]);
    kiem((s.goi ?? []).includes('cap-treo-len-mot-chieu:300000'), 'gói giá công khai đọc đúng', JSON.stringify(s.goi));
    await p.context().close();
  },

  async 'khong-ga'() {
    console.log('CÁP TREO - NGOÀI GA / ĐANG LÁI XE: KHÔNG CÓ NÚT');
    const p = await moi(tai({ x: -1700, z: -960 }), { kho: KHO });
    await choTg(p, 1);
    const s = await so(p);
    kiem(s.nut === null && s.gaGan === null, 'đứng giữa xã: không có nút "Đi cáp treo?"');
    await p.context().close();

    const q = await moi(tai(GA_CHAN), { kho: KHO });
    await choTg(q, 1);
    kiem(await cho(q, () => window.__ct1 && window.__ct1().nut), 'ở ga, đi bộ: có nút');
    await q.evaluate(() => { window.__q3.xe('xe-may'); });
    await choTg(q, 2);
    const s2 = await q.evaluate(() => ({ nut: window.__ct1().nut, pt: window.__do.pt }));
    kiem(s2.pt === 'xe-may' && s2.nut === null, 'ngồi trên xe máy ở ga: KHÔNG hiện nút lên cabin', JSON.stringify(s2));
    await q.context().close();
  },
});
