/**
 * ST9 (13/11/2026) - TÀI SẢN & NHIỆM VỤ (studio). Cách chạy: đầu `chung.mjs` (cần dev server). API studio GIẢ LẬP (logic máy chủ + D1
 * đã kiểm ở vitest `st9-tai-san.test.ts` trên SQLite thật).
 *   goi       - Worker api đóng gói được (`wrangler deploy --dry-run`): lõi tài sản không kéo DOM / `import.meta.env` vào Worker
 *   vat-pham  - /tai-san: bảng vật phẩm (vị trí cố định / rơi ngẫu nhiên, lịch, trạng thái, nhiệm vụ dùng), thẻ con; "Thêm vật phẩm"
 *               sinh từ lược đồ (mặc định bán kính / số lượng, dropdown mô hình thư viện) -> POST đúng thân
 *   nhiem-vu  - /tai-san/nhiem-vu: trình soạn bước (thêm, đổi loại, lấy tọa độ từ địa danh, câu hỏi bỏ lựa chọn trống + dời đáp án,
 *               sắp xếp, xóa), danh hiệu sẵn có -> POST đúng thân
 *   xuat-ban  - /tai-san/xuat-ban: còn lỗi chặn -> nút Xuất bản khóa + liệt kê lỗi; hết lỗi -> POST {bamGoc, ghiChu}; vai Giám sát chỉ xem
 */
import { spawnSync } from 'node:child_process';
import { chay, kiem, moi } from './chung.mjs';

const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const L = (khoa, nhan, kieu, nhom, rong, them = {}) => ({ id: `loi-${khoa}`, khoa, nhan, kieu, nhom, rong, loi: true, ...them });
const N = (id, nhan, soCot = 2) => ({ id, nhan, soCot });
const LD_VP = { loai: 'vat-pham', nhom: [N('chung', 'Thông tin chung'), N('vi-tri', 'Vị trí'), N('lich', 'Lịch bật / tắt'), N('hien-thi', 'Hiển thị'), N('them', 'Thuộc tính thêm')], truong: [
  L('ten', 'Tên vật phẩm', 'chu', 'chung', 2, { batBuoc: true, tran: 120 }),
  L('moTa', 'Mô tả', 'van-ban', 'chung', 2, { tran: 1000 }),
  L('moHinh', 'Mô hình 3D', 'dac-biet', 'chung', 1),
  L('viDo', 'Vĩ độ', 'so', 'vi-tri', 1, { batBuoc: true, min: 10.2, max: 10.8 }),
  L('kinhDo', 'Kinh độ', 'so', 'vi-tri', 1, { batBuoc: true, min: 104.7, max: 105.3 }),
  L('roiNgauNhien', 'Rơi ngẫu nhiên', 'tich', 'vi-tri', 2, { macDinh: false }),
  L('banKinh', 'Bán kính vùng rơi (m)', 'so', 'vi-tri', 1, { min: 5, max: 2000, nguyen: true, macDinh: 50 }),
  L('soLuong', 'Số cái rơi', 'so', 'vi-tri', 1, { min: 1, max: 50, nguyen: true, macDinh: 1 }),
  L('batTu', 'Bật từ ngày', 'ngay', 'lich', 1), L('tatSau', 'Tắt sau ngày', 'ngay', 'lich', 1),
  L('hienThi', 'Hiện trong trò chơi', 'tich', 'hien-thi', 1, { macDinh: true }),
] };
const LD_NV = { loai: 'nhiem-vu', nhom: [N('chung', 'Thông tin chung'), N('buoc', 'Các bước', 1), N('thuong', 'Phần thưởng'), N('hien-thi', 'Hiển thị'), N('them', 'Thuộc tính thêm')], truong: [
  L('ten', 'Tên nhiệm vụ', 'chu', 'chung', 2, { batBuoc: true, tran: 120 }),
  L('buoc', 'Các bước', 'dac-biet', 'buoc', 2, { batBuoc: true }),
  L('thuongDiem', 'Điểm thưởng', 'so', 'thuong', 1, { min: 0, max: 500, nguyen: true, macDinh: 50 }),
  L('thuongXp', 'XP', 'so', 'thuong', 1, { min: 0, max: 1000, nguyen: true, macDinh: 20 }),
  L('danhHieu', 'Danh hiệu (huy hiệu) nhận được', 'dac-biet', 'thuong', 2),
  L('hienThi', 'Hiện trong trò chơi', 'tich', 'hien-thi', 1, { macDinh: true }),
] };
const DU_LD = { luocDo: [{ loai: 'vat-pham', nhan: 'Vật phẩm', phienBan: 0, ld: LD_VP }, { loai: 'nhiem-vu', nhan: 'Nhiệm vụ', phienBan: 0, ld: LD_NV }, { loai: 'san-pham', nhan: 'Sản phẩm', phienBan: 0, ld: { loai: 'san-pham', nhom: [N('chung', 'Chung')], truong: [] } }], danhMuc: [] };
const VP = (ma, ten, them = {}) => ({ ma, ten, moTa: null, anh: null, moHinh: null, viDo: 10.5, kinhDo: 105, roiNgauNhien: false, banKinh: 50, soLuong: 1, batTu: null, tatSau: null, thuTu: 0, hienThi: true, thuocTinh: {}, trangThai: 'dang-bat', dungBoi: [], ...them });
const DS = {
  homNay: '2026-11-13',
  vatPham: [VP('vp-1', 'Nhang trầm', { roiNgauNhien: true, soLuong: 5, banKinh: 80, dungBoi: ['Hành hương'] }), VP('vp-2', 'Hoa sen', { batTu: '2026-12-01', trangThai: 'chua-bat' })],
  sanPham: [], nhiemVu: [{ ma: 'nv-1', ten: 'Hành hương', moTa: null, buoc: [{ loai: 'toi-diem', moTa: null, viDo: 10.5, kinhDo: 105, banKinh: 20 }, { loai: 'nhat', moTa: null, vatPham: 'vp-1' }], thuongDiem: 50, thuongXp: 20, danhHieu: 'dh-a', batTu: null, tatSau: null, thuTu: 0, hienThi: true, thuocTinh: {}, trangThai: 'dang-bat' }],
  danhHieu: [{ ma: 'dh-a', ten: 'Nhà thám hiểm Thất Sơn' }], dichVu: [], moHinh: [{ ma: 'tn-aaaaaaaaaaaa', ten: 'Bó nhang', nhom: 'Đồ vật' }],
  xuatBan: { phienBan: 3, luc: '2026-11-12T03:00:00.000Z', nguoi: 'qt@vd.vn' },
};
const DIA_DANH = [{ ma: 'chua-phat-lon', ten: 'Chùa Phật Lớn', viDo: 10.4975, kinhDo: 104.9921 }];
const so = (them, bo, doi) => ({ them, bo, doi });
const XEM = (loi) => ({ bamGoc: 'bam-cu', hienTai: { phienBan: 3, luc: '2026-11-12T03:00:00.000Z', nguoi: 'qt@vd.vn' }, phienBanMoi: 4, dem: { vatPham: 2, sanPham: 0, nhiemVu: 1 }, so: { vatPham: so(1, 0, 0), sanPham: so(0, 0, 0), nhiemVu: so(0, 0, 1) }, loi, canhBao: ['Nhiệm vụ "Hành hương": lịch của vật phẩm "Hoa sen" không phủ hết lịch nhiệm vụ.'] });

const moQt = async (duong, vaiTro = ['quan-tri'], loiXb = []) => {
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
      if (pp === 'tai-san' && m === 'GET') return tra(r, DS);
      if (pp === 'dia-danh' && m === 'GET') return tra(r, DIA_DANH);
      if (pp === 'tai-san/xuat-ban' && m === 'GET') return tra(r, XEM(loiXb));
      if (pp === 'tai-san/lich-su') return tra(r, [{ bam: 'bam-cu', luc: '2026-11-12 03:00:00', nguoi: 'qt@vd.vn', moiNhat: 1, phienBan: 3 }]);
      if (pp === 'tai-san/xuat-ban' && m === 'POST') return tra(r, { phienBan: 4 }, 201);
      if (m !== 'GET') return tra(r, { ma: 'x' }, m === 'POST' ? 201 : 200);
      return tra(r, { status: 'error', message: 'không có' }, 404);
    }]],
  });
  return { p, gui };
};

await chay({
  async goi() {
    console.log('WORKER ĐÓNG GÓI (wrangler deploy --dry-run)');
    const r = spawnSync('npx', ['wrangler', 'deploy', '--dry-run', '--outdir', '/tmp/st9-dry'], { cwd: 'workers/api', encoding: 'utf8', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
    kiem(r.status === 0, 'Worker api đóng gói được', r.status === 0 ? '' : (r.stderr || r.stdout).slice(-600));
  },

  async 'vat-pham'() {
    console.log('VẬT PHẨM - /tai-san');
    const { p, gui } = await moQt('/tai-san');
    await p.waitForSelector('td:has-text("Hoa sen")', { timeout: 120000 }).catch(() => null);
    const dong = (t) => p.locator(`tr:has-text("${t}")`);
    kiem((await dong('Nhang trầm').textContent()).includes('Rơi 5 cái trong 80 m') && (await dong('Nhang trầm').textContent()).includes('Hành hương'), 'vị trí rơi ngẫu nhiên + nhiệm vụ dùng');
    kiem((await dong('Hoa sen').textContent()).includes('01/12/2026 - ...') && (await dong('Hoa sen').textContent()).includes('Chờ lịch'), 'lịch DD/MM/YYYY + trạng thái "Chờ lịch"');
    kiem(await p.locator('a[href="/tai-san/nhiem-vu"]').count() === 1 && await p.locator('a[href="/tai-san/xuat-ban"]').count() === 1, 'thẻ con Nhiệm vụ / Xuất bản');
    kiem((await p.textContent('body')).includes('phiên bản 3'), 'nhắc phiên bản gói đang phục vụ');
    await p.click('button:has-text("Thêm vật phẩm")');
    const hop = p.locator('#hop');
    kiem(await hop.locator('#qt-vat-pham-loi-banKinh-o').inputValue() === '50' && await hop.locator('#qt-vat-pham-loi-soLuong-o').inputValue() === '1', 'mặc định bán kính 50 m, 1 cái');
    await hop.locator('#qt-vat-pham-loi-ten-o').fill('Bó nhang');
    await hop.locator('#qt-vat-pham-loi-viDo-o').fill('10.51');
    await hop.locator('#qt-vat-pham-loi-kinhDo-o').fill('105.02');
    await hop.locator('#qt-vat-pham-loi-moHinh select').selectOption('tn-aaaaaaaaaaaa');
    await p.click('#hop-luu');
    await p.waitForTimeout(500);
    const post = gui.find((g) => g.pp === 'tai-san/vat-pham' && g.m === 'POST');
    kiem(post && post.than.ten === 'Bó nhang' && post.than.moHinh === 'tn-aaaaaaaaaaaa' && post.than.banKinh === 50 && post.than.hienThi === true, 'POST vật phẩm mới', JSON.stringify(post?.than ?? {}).slice(0, 240));
    await p.context().close();
  },

  async 'nhiem-vu'() {
    console.log('NHIỆM VỤ - trình soạn bước');
    const { p, gui } = await moQt('/tai-san/nhiem-vu');
    await p.waitForSelector('td:has-text("Hành hương")', { timeout: 120000 }).catch(() => null);
    kiem((await p.locator('tr:has-text("Hành hương")').textContent()).includes('2: Tới điểm > Nhặt vật phẩm') && (await p.locator('tr:has-text("Hành hương")').textContent()).includes('Nhà thám hiểm Thất Sơn'), 'bảng: chuỗi bước + danh hiệu');
    await p.click('button:has-text("Thêm nhiệm vụ")');
    const hop = p.locator('#hop');
    await hop.locator('#qt-nhiem-vu-loi-ten-o').fill('Lễ Vía Bà');
    await hop.locator('button:has-text("Thêm bước")').click();
    await hop.locator('#ts-buoc-1-dia-danh').selectOption('chua-phat-lon');
    kiem(await hop.locator('#ts-buoc-1-vi-do').inputValue() === '10.4975' && (await hop.locator('#ts-buoc-1-mo-ta').inputValue()).includes('Chùa Phật Lớn'), 'lấy tọa độ + lời dẫn từ địa danh');
    await hop.locator('button:has-text("Thêm bước")').click();
    await hop.locator('#ts-buoc-2-loai').selectOption('tra-loi');
    await hop.locator('#ts-buoc-2-cau-hoi').fill('Núi Cấm còn gọi là gì?');
    await hop.locator('#ts-buoc-2-lc-0').fill('Thiên Cấm Sơn');
    await hop.locator('#ts-buoc-2-lc-1').fill('Núi Sam');
    await hop.locator('#ts-buoc-2-lc-3').fill('Núi Dài');
    await hop.locator('#ts-buoc-2-dap-an').selectOption('3');
    await hop.locator('button:has-text("Thêm bước")').click();
    await hop.locator('#ts-buoc-3-loai').selectOption('nhat');
    await hop.locator('#ts-buoc-3-vat-pham').selectOption('vp-1');
    await hop.locator('#ts-buoc-3 button:has-text("Lên")').click();
    kiem(await hop.locator('#ts-buoc-2-loai').inputValue() === 'nhat', 'sắp xếp bước (Lên)');
    await hop.locator('#qt-nhiem-vu-loi-danhHieu select').selectOption('dh-a');
    await p.click('#hop-luu');
    await p.waitForTimeout(500);
    const post = gui.find((g) => g.pp === 'tai-san/nhiem-vu' && g.m === 'POST');
    const b = post?.than.buoc ?? [];
    kiem(post && post.than.ten === 'Lễ Vía Bà' && post.than.danhHieu === 'dh-a' && post.than.thuongDiem === 50 && b.length === 3, 'POST nhiệm vụ: tên, danh hiệu, thưởng mặc định, 3 bước', JSON.stringify(post?.than ?? {}).slice(0, 300));
    kiem(b[0]?.loai === 'toi-diem' && b[0]?.viDo === '10.4975' && b[1]?.loai === 'nhat' && b[1]?.vatPham === 'vp-1', 'bước tới điểm + nhặt đúng thứ tự');
    kiem(b[2]?.loai === 'tra-loi' && JSON.stringify(b[2]?.luaChon) === JSON.stringify(['Thiên Cấm Sơn', 'Núi Sam', 'Núi Dài']) && b[2]?.dapAn === 2, 'câu hỏi: bỏ lựa chọn trống, đáp án dời theo', JSON.stringify(b[2] ?? {}));
    await p.context().close();
  },

  async 'xuat-ban'() {
    console.log('XUẤT BẢN - /tai-san/xuat-ban');
    const a = await moQt('/tai-san/xuat-ban', ['quan-tri'], ['Nhiệm vụ "Hành hương": vật phẩm cần nhặt "Nhang trầm" không có, đang ẩn hoặc đã hết lịch.']);
    await a.p.waitForSelector('#ts-xuat-ban', { timeout: 120000 }).catch(() => null);
    kiem(await a.p.locator('#ts-xuat-ban').isDisabled() && (await a.p.textContent('#ts-loi')).includes('Nhang trầm'), 'còn lỗi chặn: nút khóa + liệt kê lỗi');
    await a.p.context().close();
    const { p, gui } = await moQt('/tai-san/xuat-ban');
    await p.waitForSelector('#ts-xuat-ban', { timeout: 120000 }).catch(() => null);
    kiem((await p.textContent('#ts-xuat-ban')).includes('phiên bản 4') && (await p.textContent('#ts-canh-bao')).includes('Hoa sen'), 'nút ghi phiên bản mới + cảnh báo');
    kiem((await p.locator('tr:has-text("Vật phẩm")').first().textContent()).includes('1'), 'bảng thêm / bỏ / đổi');
    await p.fill('#ts-ghi-chu', 'Mùa lễ hội');
    await p.click('#ts-xuat-ban');
    await p.waitForTimeout(500);
    const post = gui.find((g) => g.pp === 'tai-san/xuat-ban' && g.m === 'POST');
    kiem(post && post.than.bamGoc === 'bam-cu' && post.than.ghiChu === 'Mùa lễ hội', 'POST xuất bản {bamGoc, ghiChu}', JSON.stringify(post?.than ?? {}));
    await p.context().close();
    const gs = await moQt('/tai-san/xuat-ban', ['giam-sat']);
    await gs.p.waitForSelector('h2:has-text("Xuất bản vào gói nội dung")', { timeout: 120000 }).catch(() => null);
    kiem(await gs.p.locator('#ts-xuat-ban').count() === 0, 'Giám sát: chỉ xem (không nút Xuất bản)');
    await gs.p.context().close();
  },
});
