/**
 * CT2a (13/11/2026) - CÔNG VIÊN NƯỚC THANH LONG: bố cục mẫu ở studio. Cách chạy: đầu `chung.mjs` (cần dev server). ANH= lưu ảnh.
 *   bo-cuc - studio (API giả, vai trò Biên tập) chọn ghim "KDL Lâm Viên Núi Cấm" -> khối "Bố cục mẫu: Công viên nước" hiện -> Áp:
 *            PUT đổi tên đủ trường (giữ ảnh / nhãn / thuộc tính), bản nháp có đủ thao tác `cvn-*` (12 mặt bằng, 5 mặt nước, 4 hàng pin,
 *            5 công trình, san nền), studio dựng 12 mặt bằng; áp lại không nhân đôi; Ctrl+Z gỡ cả bộ.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const MA = 'osm-n11046777432';
const goc = { ma: MA, ten: 'KDL Lâm Viên Núi Cấm', loai: 'tham-quan', viDo: 10.507, kinhDo: 104.982, moTa: 'Khu du lịch', lienKet: null, hienThi: 1, thuTu: 10, anh: 'anh/kdl.webp', nhan: ['cap-treo'], thuocTinh: { gio: '7:00-17:00' } };

const moStudio = async (dd, put) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.studio-nhap': JSON.stringify({ v: 1, o: {} }), 'ban-do-3d.studio-an-loai': '[]', 'ban-do-3d.studio-an': '[]' }, khung: { width: 1440, height: 900 }, choGame: false });
  p.setDefaultTimeout(120000);
  await p.route('**/api/**', (r) => {
    const u = new URL(r.request().url()).pathname; const m = r.request().method();
    const ok = (data, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/api/studio/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['bien-tap'], phamVi: null });
    if (u.endsWith('/api/studio/dia-danh') && m === 'GET') return ok([dd.gt]);
    if (u.endsWith(`/api/studio/dia-danh/${MA}`) && m === 'PUT') { const b = JSON.parse(r.request().postData() ?? '{}'); put.push(b); dd.gt = { ...dd.gt, ...b, hienThi: b.hienThi ? 1 : 0 }; return ok({ ma: MA }); }
    if (/\/api\/studio\/(don-vi|gui-duyet|tai-nguyen|luoc-do-diem|hien-dien)$/.test(u)) return ok([]);
    return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  await p.reload({ timeout: 180000 });
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  await p.waitForSelector('#tab-trai');
  return p;
};
const demCvn = (p) => p.evaluate(() => { const ds = window.__studio.ds(); const c = ds.filter((t) => t.id.startsWith('cvn-')); const dem = {}; for (const t of c) dem[t.loai] = (dem[t.loai] ?? 0) + 1; return { tong: ds.length, cvn: c.length, an: ds.filter((t) => t.loai === 'an').length, dem }; });

await chay({
  async boCuc() {
    console.log('CT2a - BỐ CỤC MẪU CÔNG VIÊN NƯỚC (studio)');
    const dd = { gt: { ...goc } }; const put = [];
    const p = await moStudio(dd, put);
    await p.waitForFunction(() => window.__studio && document.querySelector('#tab-trai'), null, { timeout: 120000 });
    await p.evaluate(() => { window.confirm = () => true; });
    await p.evaluate((ma) => window.__studio.datChon({ kieu: 'dia-danh', id: ma }, true), MA);
    const khoi = await p.waitForSelector('#bo-cuc-cvn', { timeout: 60000 }).catch(() => null);
    kiem(Boolean(khoi), 'chọn ghim KDL Lâm Viên Núi Cấm -> khối "Bố cục mẫu: Công viên nước" hiện');
    await p.click('#bo-cuc-cvn button.chinh');
    await p.waitForFunction(() => window.__studio.ds().some((t) => t.id.startsWith('cvn-')), null, { timeout: 60000 }).catch(() => undefined);
    const d1 = await demCvn(p);
    kiem(put.length === 1 && put[0].ten === 'Công viên nước Thanh Long', 'đổi tên địa danh qua PUT', JSON.stringify(put[0] ?? null));
    kiem(put[0]?.anh === goc.anh && JSON.stringify(put[0]?.nhan) === JSON.stringify(goc.nhan) && put[0]?.thuocTinh?.gio === goc.thuocTinh.gio && put[0]?.moTa === goc.moTa, 'PUT đủ trường: giữ ảnh / nhãn / thuộc tính / mô tả');
    kiem(d1.dem['mat-bang'] === 12 && d1.dem.vung === 5 && d1.dem['ha-tang'] === 4 && d1.dem['cong-trinh-ts'] === 5 && d1.dem['san-nen'] === 1, 'bản nháp có đủ thao tác bố cục', JSON.stringify(d1));
    await p.waitForFunction(() => (window.__studio.st3().lop?.matBang ?? 0) >= 12, null, { timeout: 120000 }).catch(() => undefined);
    const lop = await p.evaluate(() => window.__studio.st3().lop);
    kiem((lop?.matBang ?? 0) >= 12, 'studio dựng 12 mặt bằng bằng bộ dựng chung', JSON.stringify(lop));
    if (ANH) { await p.waitForTimeout(8000); await p.screenshot({ path: `${ANH}/ct2a-bo-cuc.png` }).catch(() => undefined); }
    // Áp lại (tên đã đổi -> không PUT nữa) - không nhân đôi.
    await p.evaluate((ma) => { window.__studio.datChon(null); }, MA);
    await p.evaluate((ma) => window.__studio.datChon({ kieu: 'dia-danh', id: ma }), MA);
    await p.waitForSelector('#bo-cuc-cvn button.chinh');
    const chu = await p.textContent('#bo-cuc-cvn button.chinh');
    kiem(/Áp lại/.test(chu ?? ''), 'nút đổi thành "Áp lại bố cục mẫu"', chu);
    await p.click('#bo-cuc-cvn button.chinh');
    await p.waitForTimeout(1500);
    const d2 = await demCvn(p);
    kiem(d2.tong === d1.tong && d2.cvn === d1.cvn && put.length === 1, 'áp lại không nhân đôi, không PUT lại tên', JSON.stringify(d2));
    // Hoàn tác hai lần -> bản nháp trở về rỗng.
    await p.evaluate(() => { window.__studio.datChon(null); document.activeElement?.blur?.(); });
    await p.click('#hoan-tac'); await p.click('#hoan-tac');
    await p.waitForTimeout(800);
    const d3 = await demCvn(p);
    kiem(d3.cvn === 0, 'hoàn tác gỡ cả bộ', JSON.stringify(d3));
    await p.close();
  },
});
