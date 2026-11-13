/**
 * ST8 (13/11/2026) - GIÁ DỊCH VỤ + NHÂN SỰ DỊCH VỤ (studio). Cách chạy: đầu `chung.mjs` (cần dev server). API studio GIẢ LẬP
 * (logic máy chủ + D1 đã kiểm ở vitest `st8-gia-dich-vu.test.ts` trên SQLite thật).
 *   goi      - Worker api đóng gói được (`wrangler deploy --dry-run`): lõi giá dịch vụ không kéo DOM / `import.meta.env` vào Worker
 *   gia      - /dich-vu: bảng mục (giá đang áp dụng + ngày, "tham khảo" khi chưa đặt, lần đổi sắp tới), mục hệ thống không có nút Xóa;
 *              "Giá & lịch sử": xem trước dòng chữ trò chơi theo giá / ngày / ghi chú đang gõ, POST đúng thân, lịch sử có trạng thái,
 *              chỉ dòng sắp áp dụng có nút Hủy -> DELETE đúng đường
 *   muc      - /dich-vu: "Thêm dịch vụ" sinh từ lược đồ loại `dich-vu` (dropdown Nhóm theo danh mục, đơn vị mặc định), POST đúng
 *   nhan-su  - /dich-vu/nhan-su: bảy nghề + số hiện tại, sửa số -> PUT đủ nghề; vai Giám sát chỉ xem (ô khóa, không nút Lưu)
 */
import { spawnSync } from 'node:child_process';
import { chay, kiem, moi } from './chung.mjs';

const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const L = (khoa, nhan, kieu, nhom, rong, them = {}) => ({ id: `loi-${khoa}`, khoa, nhan, kieu, nhom, rong, loi: true, ...them });
const LD_DV = { loai: 'dich-vu', nhom: [{ id: 'chung', nhan: 'Thông tin chung', soCot: 2 }, { id: 'hien-thi', nhan: 'Hiển thị', soCot: 2 }, { id: 'them', nhan: 'Thuộc tính thêm', soCot: 2 }], truong: [
  L('ten', 'Tên dịch vụ', 'chu', 'chung', 2, { batBuoc: true, tran: 120 }),
  L('nhom', 'Nhóm', 'chon', 'chung', 1, { batBuoc: true, danhMuc: 'nhom-dich-vu', macDinh: 'khac' }),
  L('donVi', 'Đơn vị tính', 'chu', 'chung', 1, { batBuoc: true, tran: 40, macDinh: 'vé / người' }),
  L('moTa', 'Mô tả', 'van-ban', 'chung', 2, { tran: 1000 }),
  L('hienThi', 'Hiện trong trò chơi', 'tich', 'hien-thi', 1, { macDinh: true }),
  { id: 'gio', khoa: 'gio-chay', nhan: 'Giờ chạy', kieu: 'chu', nhom: 'them', rong: 1, tran: 60 },
] };
const DM = [{ ma: 'nhom-dich-vu', nhan: 'Nhóm dịch vụ', heThong: true, phienBan: 0, muc: [
  { ma: 'cap-treo', nhan: 'Cáp treo', heThong: true }, { ma: 'cong-vien-nuoc', nhan: 'Công viên nước', heThong: true }, { ma: 'khac', nhan: 'Khác', heThong: true }, { ma: 'cu', nhan: 'Nhóm cũ', an: true }] }];
const DU_LD = { luocDo: [{ loai: 'dich-vu', nhan: 'Dịch vụ (giá)', phienBan: 1, ld: LD_DV }], danhMuc: DM };
const G = (id, gia, ngayApDung, ghiChu = null) => ({ id, dichVu: 'cap-treo-len-mot-chieu', gia, ngayApDung, ghiChu, huy: 0 });
const MUC = (ma, ten, nhom, them = {}) => ({ ma, ten, nhom, donVi: 'vé / người', moTa: null, thuTu: 0, hienThi: true, thuocTinh: {}, heThong: true, giaHienHanh: null, giaSap: null, soLanDatGia: 0, giaThamKhao: null, ...them });
const DS = { homNay: '2026-11-13', dichVu: [
  MUC('cap-treo-len-mot-chieu', 'Cáp treo lên núi - Một chiều', 'cap-treo', { giaHienHanh: G(2, 280000, '2026-11-01', 'Giá ngày thường'), giaSap: G(3, 300000, '2026-12-01'), soLanDatGia: 3, giaThamKhao: 270000 }),
  MUC('cap-treo-xuong', 'Cáp treo xuống núi', 'cap-treo', { giaThamKhao: 170000 }),
  MUC('cong-vien-nuoc', 'Vé Công viên nước Thanh Long', 'cong-vien-nuoc'),
  MUC('dv-abc', 'Thuê phao', 'cong-vien-nuoc', { heThong: false, donVi: 'lượt', hienThi: false }),
] };
const LS = { homNay: '2026-11-13', gia: [
  { ...G(3, 300000, '2026-12-01'), trangThai: 'sap-ap-dung', huyDuoc: true, nguoi: 'bt@vd.vn', luc: '2026-11-13 02:00:00' },
  { ...G(2, 280000, '2026-11-01', 'Giá ngày thường'), trangThai: 'dang-ap-dung', huyDuoc: false, nguoi: 'bt@vd.vn', luc: '2026-10-30 02:00:00' },
  { ...G(1, 270000, '2026-01-01'), trangThai: 'cu', huyDuoc: false, nguoi: 'qt@vd.vn', luc: '2026-01-01 02:00:00' },
] };
const NGHE = [['tho-dien', 'Thợ điện', 'người', 2], ['tho-nuoc', 'Thợ nước', 'người', 1], ['ky-thuat', 'Kỹ thuật viên', 'người', 1], ['cong-nhan', 'Công nhân', 'người', 3], ['ky-su-dien', 'Kỹ sư điện', 'người', 1], ['csgt', 'CSGT', 'xe', 2], ['cong-an-xa', 'Công an xã', 'xe', 1]]
  .map(([ma, nhan, donVi, macDinh]) => ({ ma, nhan, donVi, macDinh, moTa: '', soLuong: macDinh }));

const moQt = async (duong, vaiTro = ['quan-tri']) => {
  const gui = [];
  const p = await moi(duong, {
    choGame: false, khung: { width: 1360, height: 900 }, kho: {},
    tuyen: [[/\/api\/studio\//, (r) => {
      const u = new URL(r.request().url());
      const pp = decodeURIComponent(u.pathname.slice('/api/studio/'.length));
      const m = r.request().method();
      if (m !== 'GET') gui.push({ pp, m, than: JSON.parse(r.request().postData() || '{}') });
      if (pp === 'toi') return tra(r, { email: 'qt@vd.vn', vaiTro, chuSoHuu: vaiTro.includes('quan-tri'), phamVi: null, csrf: 'MA-1' });
      if (pp === 'luoc-do') return tra(r, DU_LD);
      if (pp === 'dich-vu' && m === 'GET') return tra(r, DS);
      if (pp === 'dich-vu/cap-treo-len-mot-chieu/gia' && m === 'GET') return tra(r, LS);
      if (pp === 'nhan-su-dich-vu' && m === 'GET') return tra(r, { toiDa: 10, nghe: NGHE });
      if (m === 'POST' && pp.endsWith('/gia')) return tra(r, { apDungNgay: false }, 201);
      if (m !== 'GET') return tra(r, { ma: 'x' }, m === 'POST' ? 201 : 200);
      return tra(r, { status: 'error', message: 'không có' }, 404);
    }]],
  });
  return { p, gui };
};

await chay({
  async goi() {
    console.log('WORKER ĐÓNG GÓI (wrangler deploy --dry-run)');
    const r = spawnSync('npx', ['wrangler', 'deploy', '--dry-run', '--outdir', '/tmp/st8-dry'], { cwd: 'workers/api', encoding: 'utf8', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
    kiem(r.status === 0, 'Worker api đóng gói được', r.status === 0 ? '' : (r.stderr || r.stdout).slice(-600));
  },

  async gia() {
    console.log('GIÁ DỊCH VỤ - /dich-vu');
    const { p, gui } = await moQt('/dich-vu');
    await p.waitForSelector('td:has-text("Thuê phao")', { timeout: 120000 }).catch(() => null);
    const dong = (t) => p.locator(`tr:has-text("${t}")`);
    kiem((await dong('Một chiều').textContent()).includes('280.000đ') && (await dong('Một chiều').textContent()).includes('từ 01/11/2026'), 'giá đang áp dụng + ngày (DD/MM/YYYY)');
    kiem((await dong('Một chiều').textContent()).includes('300.000đ từ 01/12/2026'), 'cột "Sắp áp dụng"');
    kiem((await dong('Cáp treo xuống núi').textContent()).includes('170.000đ') && (await dong('Cáp treo xuống núi').textContent()).includes('tham khảo'), 'chưa đặt giá -> giá tham khảo có nhãn');
    kiem((await dong('Công viên nước Thanh Long').textContent()).includes('Chưa niêm yết'), 'không có giá -> "Chưa niêm yết"');
    kiem(await dong('Cáp treo xuống núi').locator('button:has-text("Xóa")').count() === 0 && await dong('Thuê phao').locator('button:has-text("Xóa")').count() === 1, 'mục hệ thống không có nút Xóa, mục riêng có');
    kiem(await p.locator('a[href="/dich-vu/nhan-su"]').count() === 1, 'thẻ con "Nhân sự dịch vụ"');
    await dong('Một chiều').locator('button:has-text("Giá & lịch sử")').click();
    await p.waitForSelector('#dv-gia', { timeout: 30000 }).catch(() => null);
    kiem(await p.inputValue('#dv-gia') === '280000' && await p.inputValue('#dv-ngay') === '2026-11-13', 'ô giá điền giá hiện hành, ngày = hôm nay');
    await p.fill('#dv-gia', '290.000');
    await p.fill('#dv-ngay', '2026-12-15');
    await p.fill('#dv-ghi-chu', 'Giá mùa lễ hội');
    const xem = await p.textContent('#dv-xem-truoc');
    kiem(xem.includes('290.000đ') && xem.includes('Giá niêm yết tham khảo tại ngày 15/12/2026. Giá mùa lễ hội'), 'xem trước dòng chữ trò chơi', xem);
    const ls = p.locator('#hop tbody tr');
    kiem(await ls.count() === 3 && (await ls.nth(0).textContent()).includes('Sắp áp dụng') && (await ls.nth(1).textContent()).includes('Đang áp dụng'), 'lịch sử 3 dòng + trạng thái');
    kiem(await ls.nth(0).locator('button:has-text("Hủy")').count() === 1 && await ls.nth(1).locator('button:has-text("Hủy")').count() === 0, 'chỉ dòng sắp áp dụng có nút Hủy');
    await p.click('#hop-luu');
    await p.waitForTimeout(500);
    const post = gui.find((g) => g.pp === 'dich-vu/cap-treo-len-mot-chieu/gia' && g.m === 'POST');
    kiem(post && post.than.gia === '290.000' && post.than.ngayApDung === '2026-12-15' && post.than.ghiChu === 'Giá mùa lễ hội', 'POST đặt giá đúng thân', JSON.stringify(post?.than ?? {}));
    // Hủy dòng sắp áp dụng.
    await dong('Một chiều').locator('button:has-text("Giá & lịch sử")').click();
    await p.waitForSelector('#hop tbody tr', { timeout: 30000 }).catch(() => null);
    await p.locator('#hop tbody tr').nth(0).locator('button:has-text("Hủy")').click();
    await p.waitForSelector('#hop-luu:has-text("Hủy giá")', { timeout: 10000 }).catch(() => null);
    await p.click('#hop-luu');
    await p.waitForTimeout(500);
    kiem(gui.some((g) => g.pp === 'dich-vu/cap-treo-len-mot-chieu/gia/3' && g.m === 'DELETE'), 'DELETE hủy giá đúng đường');
    await p.context().close();
  },

  async muc() {
    console.log('MỤC DỊCH VỤ - form theo lược đồ');
    const { p, gui } = await moQt('/dich-vu');
    await p.waitForSelector('button:has-text("Thêm dịch vụ")', { timeout: 120000 }).catch(() => null);
    await p.click('button:has-text("Thêm dịch vụ")');
    const hop = p.locator('#hop');
    kiem(await hop.locator('select option:has-text("Công viên nước")').count() === 1 && await hop.locator('select option:has-text("Nhóm cũ")').count() === 0, 'dropdown Nhóm theo danh mục (mục ẩn không hiện)');
    kiem(await hop.locator('#qt-dich-vu-loi-donVi-o').inputValue() === 'vé / người', 'đơn vị mặc định theo lược đồ');
    kiem(await hop.locator('#qt-dich-vu-gio-o').count() === 1, 'trường tùy biến "Giờ chạy" hiện');
    await hop.locator('#qt-dich-vu-loi-ten-o').fill('Thuê áo phao');
    await hop.locator('#qt-dich-vu-loi-nhom-o').selectOption('cong-vien-nuoc');
    await hop.locator('#qt-dich-vu-gio-o').fill('8h - 17h');
    await p.click('#hop-luu');
    await p.waitForTimeout(500);
    const post = gui.find((g) => g.pp === 'dich-vu' && g.m === 'POST');
    kiem(post && post.than.ten === 'Thuê áo phao' && post.than.nhom === 'cong-vien-nuoc' && post.than.hienThi === true && post.than.thuocTinh?.['gio-chay'] === '8h - 17h', 'POST mục mới', JSON.stringify(post?.than ?? {}).slice(0, 200));
    await p.context().close();
  },

  async 'nhan-su'() {
    console.log('NHÂN SỰ DỊCH VỤ - /dich-vu/nhan-su');
    const { p, gui } = await moQt('/dich-vu/nhan-su');
    await p.waitForSelector('#ns-csgt', { timeout: 120000 }).catch(() => null);
    kiem(await p.locator('input[id^="ns-"]').count() === 7 && await p.inputValue('#ns-cong-nhan') === '3', 'bảy nghề + số hiện tại');
    await p.fill('#ns-csgt', '4');
    await p.click('#ns-luu');
    await p.waitForTimeout(500);
    const put = gui.find((g) => g.pp === 'nhan-su-dich-vu' && g.m === 'PUT');
    kiem(put && put.than.soLuong.csgt === '4' && Object.keys(put.than.soLuong).length === 7, 'PUT đủ bảy nghề', JSON.stringify(put?.than ?? {}));
    await p.context().close();
    const gs = await moQt('/dich-vu/nhan-su', ['giam-sat']);
    await gs.p.waitForSelector('#ns-csgt', { timeout: 120000 }).catch(() => null);
    kiem(await gs.p.locator('#ns-csgt').isDisabled() && await gs.p.locator('#ns-luu').count() === 0, 'Giám sát: chỉ xem');
    await gs.p.context().close();
  },
});
