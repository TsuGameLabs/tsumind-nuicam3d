/**
 * ST7 (13/11/2026) - TRÌNH DỰNG FORM ĐẦY ĐỦ (Lược đồ & Danh mục). Cách chạy: đầu `chung.mjs` (cần dev server). API studio GIẢ LẬP
 * (logic máy chủ + D1 đã kiểm ở vitest `st7-luoc-do.test.ts` trên SQLite thật).
 *   goi       - Worker api đóng gói được (`wrangler deploy --dry-run`): lõi lược đồ không kéo `import.meta.env` / DOM vào Worker
 *   luoc-do   - /luoc-do: nhóm + trường, xem trước form trực tiếp; KÉO THẢ trường sang nhóm khác; thêm trường qua hộp thoại -> hiện ở
 *               xem trước; "Xem trước di trú" -> mất dữ liệu phải tích đồng ý mới xuất bản; thân POST đúng; lịch sử có "Hoàn tác"
 *   danh-muc  - /luoc-do/danh-muc: thêm "Trụ sở hành chính" (mã tự sinh), mục hệ thống không có nút Xoá, kéo thả sắp xếp, lưu -> PUT đúng
 *   form      - /dia-danh: hộp "Thêm địa danh" sinh từ lược đồ - dropdown Loại theo danh mục (mục ẩn không hiện, mục mới có), trường
 *               tùy biến hiện, gửi kèm thuocTinh; bỏ trống trường bắt buộc -> form chặn gửi; Sửa giữ thuộc tính cũ
 */
import { spawnSync } from 'node:child_process';
import { chay, kiem, moi } from './chung.mjs';

const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const NHOM = [{ id: 'chung', nhan: 'Thông tin chung', soCot: 2 }, { id: 'vi-tri', nhan: 'Vị trí', soCot: 2 }, { id: 'hien-thi', nhan: 'Hiển thị', soCot: 2 }, { id: 'them', nhan: 'Thuộc tính thêm', soCot: 2 }];
const L = (khoa, nhan, kieu, nhom, rong, them = {}) => ({ id: `loi-${khoa}`, khoa, nhan, kieu, nhom, rong, loi: true, ...them });
const LD_DD = { loai: 'dia-danh', nhom: NHOM, truong: [
  L('ten', 'Tên', 'chu', 'chung', 2, { batBuoc: true, tran: 200 }),
  L('loai', 'Loại', 'chon', 'chung', 1, { batBuoc: true, danhMuc: 'loai-dia-danh', macDinh: 'tham-quan' }),
  L('moTa', 'Mô tả', 'van-ban', 'chung', 2, { tran: 2000 }),
  L('viDo', 'Vĩ độ', 'so', 'vi-tri', 1, { batBuoc: true, min: 10.2, max: 10.8 }),
  L('kinhDo', 'Kinh độ', 'so', 'vi-tri', 1, { batBuoc: true, min: 104.7, max: 105.3 }),
  L('hienThi', 'Hiện trong trò chơi', 'tich', 'hien-thi', 1, { macDinh: true }),
  { id: 'tt-gio-mo', khoa: 'gio-mo', nhan: 'Giờ mở cửa', kieu: 'chu', nhom: 'them', rong: 1, tran: 500 },
] };
const DM = [
  { ma: 'loai-dia-danh', nhan: 'Loại địa danh', heThong: true, phienBan: 3, muc: [
    { ma: 'tham-quan', nhan: 'Tham quan', heThong: true }, { ma: 'tin-nguong', nhan: 'Tín ngưỡng', heThong: true },
    { ma: 'vi-tri-camera', nhan: 'Vị trí camera', heThong: true, an: true }, { ma: 'tru-so-hanh-chinh', nhan: 'Trụ sở hành chính' }] },
  { ma: 'kieu-cong-trinh', nhan: 'Kiểu công trình', heThong: true, phienBan: 0, muc: [{ ma: 'tru-so', nhan: 'Trụ sở', heThong: true }, { ma: 'khac', nhan: 'Khác', heThong: true }] },
];
const DU = { luocDo: ['dia-danh', 'don-vi', 'npc', 'mo-hinh', 'nhiem-vu', 'vat-pham'].map((loai) => ({ loai, nhan: loai, phienBan: loai === 'dia-danh' ? 2 : 0, ld: loai === 'dia-danh' ? LD_DD : { loai, nhom: [{ id: 'them', nhan: 'Thuộc tính', soCot: 2 }], truong: [] } })), danhMuc: DM };

/** Mở trang quản trị với API giả; `gui` ghi lại mọi yêu cầu GHI (đường + thân). */
const moQt = async (duong, xuLy = () => null) => {
  const gui = [];
  const p = await moi(duong, {
    choGame: false, khung: { width: 1360, height: 900 }, kho: {},
    tuyen: [[/\/api\/studio\//, (r) => {
      const u = new URL(r.request().url());
      const pp = decodeURIComponent(u.pathname.slice('/api/studio/'.length));
      const m = r.request().method();
      if (m !== 'GET') gui.push({ pp, m, than: JSON.parse(r.request().postData() || '{}') });
      const rieng = xuLy(pp, m, r);
      if (rieng) return rieng;
      if (pp === 'toi') return tra(r, { email: 'qt@vd.vn', vaiTro: ['quan-tri'], chuSoHuu: true, phamVi: null, csrf: 'MA-1' });
      if (pp === 'luoc-do') return tra(r, DU);
      if (pp === 'luoc-do/dia-danh/lich-su') return tra(r, [{ phienBan: 2, ghiChu: 'Thêm giờ mở cửa', tuBan: null, nguoi: 'qt@vd.vn', luc: '2026-11-13 08:00:00' }, { phienBan: 1, ghiChu: null, tuBan: null, nguoi: 'qt@vd.vn', luc: '2026-11-12 08:00:00' }]);
      if (pp === 'luoc-do/dia-danh/1') return tra(r, { ...LD_DD, truong: LD_DD.truong.filter((t) => t.id !== 'tt-gio-mo') });
      if (pp === 'danh-muc/loai-dia-danh/lich-su') return tra(r, [{ phienBan: 3, nhan: 'Loại địa danh', muc: DM[0].muc, daXoa: 0, ghiChu: null, nguoi: 'qt@vd.vn', luc: '2026-11-13 08:00:00' }]);
      if (pp === 'dia-danh' && m === 'GET') return tra(r, [{ ma: 'st-1', ten: 'Chùa Vạn Linh', loai: 'tru-so-hanh-chinh', viDo: 10.5, kinhDo: 105, moTa: null, lienKet: null, hienThi: 1, thuTu: 10, thuocTinh: { 'gio-mo': '7h' } }]);
      if (m !== 'GET') return tra(r, { ma: 'x', phienBan: 3, banGhiDoi: 0 }, m === 'POST' ? 201 : 200);
      return tra(r, { status: 'error', message: 'không có' }, 404);
    }]],
  });
  return { p, gui };
};

await chay({
  async goi() {
    console.log('WORKER ĐÓNG GÓI (wrangler deploy --dry-run)');
    const r = spawnSync('npx', ['wrangler', 'deploy', '--dry-run', '--outdir', '/tmp/st7-dry'], { cwd: 'workers/api', encoding: 'utf8', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
    kiem(r.status === 0, 'Worker api đóng gói được', r.status === 0 ? '' : (r.stderr || r.stdout).slice(-600));
  },

  async 'luoc-do'() {
    console.log('LƯỢC ĐỒ FORM - /luoc-do');
    const { p, gui } = await moQt('/luoc-do', (pp, m, r) => (pp === 'luoc-do/dia-danh/xem-truoc' ? tra(r, { thayDoi: ['Thêm trường "Năm xây" (nam-xay, Số).', 'Bố cục: nhóm / thứ tự trường.'], chan: [], matDuLieu: ['Xóa trường "Giờ mở cửa": mất giá trị của 1 bản ghi.'], soBanGhi: 3, soBanGhiDoi: 1, phienBanHienHanh: 2 }) : null));
    await p.waitForSelector('#ld-sua .ld-dong', { timeout: 120000 }).catch(() => null);
    kiem(await p.locator('#ld-sua .ld-nhom').count() === 4 && await p.locator('#ld-sua .ld-dong').count() === 7, 'danh sách: 4 nhóm, 7 trường');
    kiem(await p.locator('#ld-xem select option:has-text("Trụ sở hành chính")').count() === 1 && await p.locator('#ld-xem select option:has-text("Vị trí camera")').count() === 0, 'xem trước: dropdown Loại theo danh mục (mục ẩn không hiện)');
    // Kéo "Hiện trong trò chơi" lên TRƯỚC "Tên" (sang nhóm Thông tin chung).
    await p.dragAndDrop('.ld-dong[data-id="loi-hienThi"]', '.ld-dong[data-id="loi-ten"]');
    const dauNhom = await p.locator('.ld-nhom[data-nhom="chung"] .ld-dong').first().getAttribute('data-id');
    kiem(dauNhom === 'loi-hienThi', 'kéo thả: trường sang nhóm khác, đứng trước trường đích', String(dauNhom));
    kiem(await p.locator('#ld-xem fieldset').first().locator('.fd-truong').first().getAttribute('id') === 'ld-xem-loi-hienThi', 'xem trước form cập nhật theo bố cục mới');
    // Nút lên / xuống (bàn phím).
    await p.locator('.ld-dong[data-id="loi-loai"] button[title="Lên"]').click();
    kiem(await p.locator('.ld-nhom[data-nhom="chung"] .ld-dong').nth(1).getAttribute('data-id') === 'loi-loai', 'nút ↑ đổi thứ tự trong nhóm');
    // Trường lõi: khoá + kiểu bị khoá trong hộp sửa.
    await p.locator('.ld-dong[data-id="loi-ten"] button:has-text("Sửa")').click();
    kiem(await p.locator('#hop input[name="khoa"]').isDisabled() && await p.locator('#hop select[name="kieu"]').isDisabled(), 'trường lõi: khoá + kiểu không sửa được');
    await p.click('#hop-huy');
    // Thêm trường "Năm xây" kiểu Số -> hiện ở xem trước.
    await p.click('button:has-text("Thêm trường")');
    await p.fill('#hop input[name="nhan"]', 'Năm xây');
    kiem(await p.inputValue('#hop input[name="khoa"]') === 'nam-xay', 'khoá tự sinh từ nhãn (không dấu)');
    await p.selectOption('#hop select[name="kieu"]', 'so');
    await p.check('#hop input[name="nguyen"]');
    await p.click('#hop-luu');
    kiem(await p.locator('#ld-xem label:has-text("Năm xây")').count() === 1, 'trường mới hiện ở xem trước form');
    kiem((await p.textContent('#ld-trang-thai')).includes('CÓ BẢN NHÁP'), 'trạng thái: có bản nháp');
    // Xoá trường tuỳ biến "Giờ mở cửa"; trường lõi không có nút Xoá.
    kiem(await p.locator('.ld-dong[data-id="loi-ten"] button:has-text("Xóa")').count() === 0, 'trường lõi không có nút Xóa');
    await p.locator('.ld-dong[data-id="tt-gio-mo"] button:has-text("Xóa")').click();
    // Xem trước di trú -> mất dữ liệu -> phải tích đồng ý.
    await p.click('#ld-nut-xem-truoc');
    await p.waitForSelector('#ld-mat', { timeout: 30000 }).catch(() => null);
    kiem(await p.locator('#ld-mat li').count() === 1 && await p.locator('#ld-thay li').count() === 2, 'bản xem trước: mục "Sẽ MẤT dữ liệu" + "Thay đổi"');
    kiem(await p.locator('#ld-xuat-ban').isDisabled(), 'chưa đồng ý mất dữ liệu -> nút Xuất bản khoá');
    await p.check('#ld-dong-y');
    await p.fill('#ld-ghi-chu', 'Thêm năm xây');
    await p.click('#ld-xuat-ban');
    await p.waitForTimeout(500);
    const xb = gui.find((g) => g.pp === 'luoc-do/dia-danh' && g.m === 'POST');
    kiem(xb && xb.than.phienBanGoc === 2 && xb.than.dongYMatDuLieu === true && xb.than.ghiChu === 'Thêm năm xây', 'POST xuất bản: phienBanGoc, đồng ý, ghi chú', JSON.stringify(xb?.than ?? {}).slice(0, 120));
    kiem(xb && xb.than.luocDo.truong.some((t) => t.khoa === 'nam-xay' && t.kieu === 'so' && t.nguyen) && !xb.than.luocDo.truong.some((t) => t.khoa === 'gio-mo'), 'lược đồ gửi đi có "nam-xay" (Số nguyên), không còn "gio-mo"');
    // Hoàn tác: nạp v1 làm bản nháp.
    await p.waitForSelector('#ld-lich-su button:has-text("Hoàn tác về bản này")', { timeout: 30000 }).catch(() => null);
    await p.locator('#ld-lich-su button:has-text("Hoàn tác về bản này")').first().click();
    await p.waitForFunction(() => document.querySelector('#ld-trang-thai')?.textContent?.includes('6 trường'), null, { timeout: 15000 }).catch(() => null);
    kiem((await p.textContent('#ld-trang-thai')).includes('6 trường') && (await p.textContent('#ld-di-tru')).includes('hoàn tác về v1'), 'hoàn tác: v1 thành bản nháp, chờ xem trước + xuất bản');
    await p.context().close();
  },

  async 'danh-muc'() {
    console.log('DANH MỤC - /luoc-do/danh-muc');
    const { p, gui } = await moQt('/luoc-do/danh-muc');
    await p.waitForSelector('#dm-ds .ld-dong', { timeout: 120000 }).catch(() => null);
    kiem(await p.locator('#dm-ds .ld-dong').count() === 4, 'bốn mục của "Loại địa danh"');
    kiem(await p.locator('#dm-ds .ld-dong[data-ma="tham-quan"] button:has-text("Xóa")').count() === 0 && await p.locator('#dm-ds .ld-dong[data-ma="tru-so-hanh-chinh"] button:has-text("Xóa")').count() === 1, 'mục hệ thống không có nút Xóa, mục quản trị thêm thì có');
    await p.click('#dm-ds button:has-text("Thêm mục")');
    const cuoi = p.locator('#dm-ds .ld-dong').last();
    await cuoi.locator('input').nth(1).fill('Nhà văn hóa ấp');
    kiem(await cuoi.locator('input').nth(0).inputValue() === 'nha-van-hoa-ap', 'mã mục tự sinh từ nhãn');
    await p.dragAndDrop('#dm-ds .ld-dong[data-ma="tru-so-hanh-chinh"]', '#dm-ds .ld-dong[data-ma="tham-quan"]');
    kiem(await p.locator('#dm-ds .ld-dong').first().getAttribute('data-ma') === 'tru-so-hanh-chinh', 'kéo thả sắp xếp mục');
    await p.locator('#dm-ds .ld-dong[data-ma="tin-nguong"] input[type="checkbox"]').check();
    await p.click('#dm-luu');
    await p.waitForTimeout(500);
    const put = gui.find((g) => g.pp === 'danh-muc/loai-dia-danh' && g.m === 'PUT');
    const ma = put?.than.muc?.map((x) => x.ma) ?? [];
    kiem(put && put.than.phienBanGoc === 3 && ma[0] === 'tru-so-hanh-chinh' && ma.at(-1) === 'nha-van-hoa-ap' && put.than.muc.find((x) => x.ma === 'tin-nguong')?.an === true, 'PUT: thứ tự mới, mục mới, mục ẩn, phienBanGoc', JSON.stringify(ma));
    kiem(await p.locator('#dm-lich-su button:has-text("Khôi phục bản này")').count() === 0, 'lịch sử: bản hiện hành không có nút khôi phục');
    await p.context().close();
  },

  async form() {
    console.log('FORM ĐỘNG - /dia-danh');
    const { p, gui } = await moQt('/dia-danh');
    await p.waitForSelector('td:has-text("Chùa Vạn Linh")', { timeout: 120000 }).catch(() => null);
    kiem(await p.locator('td:has-text("Trụ sở hành chính")').count() === 1, 'bảng: nhãn loại lấy từ danh mục');
    await p.click('button:has-text("Thêm địa danh")');
    const hop = p.locator('#hop');
    kiem(await hop.locator('fieldset legend').count() === 4, 'hộp thoại: 4 nhóm theo lược đồ');
    kiem(await hop.locator('select option:has-text("Trụ sở hành chính")').count() === 1 && await hop.locator('select option:has-text("Vị trí camera")').count() === 0, 'dropdown Loại: mục mới có, mục ẩn không');
    kiem(await hop.locator('input[type="checkbox"]').isChecked(), 'mặc định "Hiện trong trò chơi" = có');
    await p.click('#hop-luu');
    kiem(!gui.some((g) => g.pp === 'dia-danh') && await hop.locator('#qt-dia-danh-loi-ten-o').evaluate((e) => e.matches(':invalid')), 'bỏ trống trường bắt buộc -> form chặn gửi (ô Tên :invalid)');
    await hop.locator('#qt-dia-danh-loi-ten-o').fill('Nhà văn hóa ấp Vồ Đầu');
    await hop.locator('#qt-dia-danh-loi-loai-o').selectOption('tru-so-hanh-chinh');
    await hop.locator('#qt-dia-danh-loi-viDo-o').fill('10,51');
    await hop.locator('#qt-dia-danh-loi-kinhDo-o').fill('104.99');
    await hop.locator('#qt-dia-danh-tt-gio-mo-o').fill('7h - 17h');
    await p.click('#hop-luu');
    await p.waitForTimeout(500);
    const post = gui.find((g) => g.pp === 'dia-danh' && g.m === 'POST');
    kiem(post && post.than.loai === 'tru-so-hanh-chinh' && post.than.viDo === '10.51' && post.than.hienThi === true && post.than.thuocTinh?.['gio-mo'] === '7h - 17h', 'POST: loại mới, toạ độ chuẩn hoá, thuộc tính tuỳ biến', JSON.stringify(post?.than ?? {}).slice(0, 160));
    // Sửa: giữ giá trị cũ (thuộc tính tuỳ biến) dù không chạm.
    await p.click('tr:has-text("Chùa Vạn Linh") button:has-text("Sửa")');
    await p.click('#hop-luu');
    await p.waitForTimeout(500);
    const put = gui.find((g) => g.pp === 'dia-danh/st-1' && g.m === 'PUT');
    kiem(put && put.than.thuocTinh?.['gio-mo'] === '7h' && put.than.hienThi === true && put.than.loai === 'tru-so-hanh-chinh', 'PUT sửa: giữ thuộc tính cũ, hienThi boolean', JSON.stringify(put?.than ?? {}).slice(0, 160));
    await p.context().close();
  },
});
