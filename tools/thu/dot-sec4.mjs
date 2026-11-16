/**
 * SEC4 (16/11/2026) - AN NINH HOÀN THIỆN (= AN4 + MON-02 / MON-06 / DAT-04). Cách chạy: đầu `chung.mjs`; GOC = studio dev
 * (`npx vite --config vite.studio.config.ts`).
 *   studio  - thẻ An ninh, API giả: "Chi tiết" một sự kiện (hộp chỉ đọc, JSON đầy đủ, đóng = gỡ khỏi DOM); bấm cột biểu đồ -> nhật ký
 *             lọc đúng mốc (tu / den ISO) + chip "Bỏ mốc"; Tải PNG; Tải CSV qua hộp cảnh báo dữ liệu cá nhân (ô công thức được thoát);
 *             kiểm toán: lọc ngày + tìm chữ, Xác minh toàn vẹn (nguyên vẹn / mất toàn vẹn), CSV; Sẵn sàng: bảng 3 mục tiêu + dải mẫu.
 *   sao-luu - trang Sao lưu: mã băm, nút Kiểm (POST .../kiem) hiện kết quả.
 *   bo-nho  - đo RÚT GỌN thay 2 giờ: 30 vòng lọc lại + mở / đóng chi tiết + bấm cột -> heap sau GC tăng < 4 MB, số nút DOM ổn định.
 */
import { readFileSync } from 'node:fs';
import { kiem, chay, moi } from './chung.mjs';

const cho = async (dk, lan = 240, ms = 250) => { for (let i = 0; i < lan; i += 1) { if (await dk()) return true; await new Promise((x) => setTimeout(x, ms)); } return false; };
const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const lucD1 = (t) => new Date(t).toISOString().slice(0, 19).replace('T', ' ');
const BAM = 'ab'.repeat(32);

const apiGia = (bay, ghi, trangThai) => (r) => {
  const u = new URL(r.request().url());
  const pp = decodeURIComponent(u.pathname.slice('/api/studio/'.length));
  const m = r.request().method();
  ghi.push({ pp, m, q: u.search });
  const NG = { 'thong-tin': 0, nghi: 30, 'khach-la': 20, chan: 50, cuaSo: 60, lamMoi: 15, tang: 50, telegram: true };
  const buoc = 300; const dau = Math.floor((bay - 12 * buoc * 1000) / 1000 / buoc) * buoc;
  const moc = Array.from({ length: 12 }, (_, i) => dau + i * buoc);
  if (pp === 'toi') return tra(r, { email: 'qt@vd.vn', vaiTro: ['quan-tri'], chuSoHuu: true, phamVi: null, csrf: 'MA-1' });
  if (pp === 'an-ninh/thong-ke') return tra(r, { cot: [], dem60: {}, nguong: NG, canhBao: [] });
  if (pp === 'an-ninh/canh-bao') return tra(r, { chua: [], gan: [], soChua: 0 });
  if (pp === 'an-ninh/ket-noi') return tra(r, { telegram: { cauHinh: false, bat: true }, waf: { cauHinh: false, trangThai: null } });
  if (pp === 'an-ninh/cho-phep') return tra(r, { ds: [], ipCuaBan: '203.0.113.50' });
  if (pp === 'an-ninh/tong-hop') return tra(r, { loc: { khung: '1h', tu: bay - 3_600_000, den: bay, nguon: ['may-chu', 'may-khach'], muc: [], loai: null, quocGia: null, ip: null }, cot: { buoc: '5p', moc, so: { 'thong-tin': moc.map(() => 1), nghi: moc.map((_, i) => i % 3), 'khach-la': moc.map(() => 2), chan: moc.map((_, i) => (i === 6 ? 9 : 1)) } }, kpi: { dem60: { chan: 20, 'khach-la': 24, nghi: 12, 'thong-tin': 12 }, nguong: NG, ipDangChan: 1, maDangChan: 0, chan24h: 20 } });
  if (pp === 'an-ninh/chan-tb') return tra(r, { cot: { buoc: '5p', moc, so: { 1: moc.map(() => 1), 2: moc.map(() => 0), 3: moc.map(() => 0), 4: moc.map(() => 0) } }, top: [] });
  if (pp === 'an-ninh/ve-truc-tiep') return tra(r, { status: 'error', message: 'tắt' }, 503);
  if (pp === 'an-ninh/dong') {
    return tra(r, { ds: [
      { nguon: 'su-kien', id: 7, loai: 'khach-la', muc: 'khach-la', ip: '198.51.100.7', quocGia: 'VN', thietBi: 'ABCD2345', chiTiet: JSON.stringify({ diem: 80, lyDo: ['webdriver'], ua: '=HYPERLINK("http://x")' }), ai: null, luc: lucD1(bay - 120_000) },
      { nguon: 'su-kien', id: 6, loai: 'ip-bi-chan', muc: 'chan', ip: '198.51.100.8', quocGia: 'SG', thietBi: null, chiTiet: '{"quyTac":"ip-1"}', ai: null, luc: lucD1(bay - 240_000) },
    ], tiep: null });
  }
  if (pp === 'an-ninh/san-sang') {
    const mau = (muc, hong) => Array.from({ length: 96 }, (_, i) => ({ muc, tt: i < hong ? 'hong' : i === 10 ? 'cham' : 'tot', ma: i < hong ? 503 : 200, ms: i === 10 ? 4800 : 120, luc: lucD1(bay - i * 900_000) }));
    return tra(r, {
      tomTat: [
        { muc: 'trang', tyLe: { gio24: 100, ngay7: 100, ngay30: 99.9 }, thieu24: 0, msTb24: 90, cuoi: mau('trang', 0)[0] },
        { muc: 'api', tyLe: { gio24: 97.92, ngay7: 99.5, ngay30: 99.8 }, thieu24: 0, msTb24: 180, cuoi: mau('api', 2)[0] },
        { muc: 'phong', tyLe: { gio24: 100, ngay7: 100, ngay30: 100 }, thieu24: 12, msTb24: 60, cuoi: mau('phong', 0)[0] },
      ],
      gan: [{ muc: 'trang', mau: mau('trang', 0) }, { muc: 'api', mau: mau('api', 2) }, { muc: 'phong', mau: mau('phong', 0).slice(0, 84) }],
    });
  }
  if (pp === 'kiem-toan/xac-minh') {
    const hong = trangThai.hong && u.searchParams.get('r2') === '1';
    return tra(r, { nguyenVen: !hong, soNiem: 4, soDongDaNiem: 37, hetHan: 0, chuaNiem: 1, loi: hong ? [{ denId: 30, loai: 'ban-sao-lech' }] : [], dauChuoi: { denId: 37, bam: BAM, luc: lucD1(bay) }, gioiHan: false, banSao: hong ? 19 : null });
  }
  if (pp === 'kiem-toan') return tra(r, { ds: [{ id: 37, luc: lucD1(bay), email: 'qt@vd.vn', hanhDong: 'sua-nguong-an-ninh', doiTuong: 'nguong', truoc: '{"chan":40}', sau: '{"chan":50}', ip: '203.0.113.50', ua: 'Chrome' }], tiep: null });
  if (pp === 'chan-ip' && m === 'GET') return tra(r, { ds: [], tong: 0, soTrang: 1, loc: {} });
  if (pp === 'chan-thiet-bi' || pp === 'lien-ket' || pp === 'bao-cao-csp') return tra(r, []);
  if (pp === 'chan-thiet-bi/cau-hinh') return tra(r, { bat: true, apiPhut: 300, trangPhut: 30, heSoIp: 10, phut: [15, 60, 10080, 43200], lanBac3: 4, nguongRuiRo: 60, kyBatBuoc: true, kySaiPhut: 20 });
  if (pp === 'sao-luu' && m === 'GET') return tra(r, [{ khoa: 'sao-luu/2026-11-16.json', co: 40960, bam: BAM, kiemLuc: null, kiemBoi: null, kiemKetQua: null }, { khoa: 'sao-luu/2026-11-15.json', co: 40000, bam: null, kiemLuc: null, kiemBoi: null, kiemKetQua: null }]);
  if (pp === 'sao-luu/2026-11-16/kiem') return tra(r, { khoa: 'sao-luu/2026-11-16.json', co: 40960, bam: BAM, bamGhi: BAM, khop: true, dem: { diaDanh: 41, donVi: 12, vaiTro: 2 }, loi: [], theGioi: 'abcd' });
  return tra(r, { status: 'error', message: 'không có' }, 404);
};

const moAnNinh = async (bay, ghi, trangThai) => moi('/an-ninh', { choGame: false, khung: { width: 1280, height: 900 }, tuyen: [[/\/api\/studio\//, apiGia(bay, ghi, trangThai)]] });

export const nhom = {
  async studio() {
    console.log('STUDIO - sự kiện, biểu đồ, kiểm toán, sẵn sàng (API giả)');
    const bay = Date.now(); const ghi = []; const tt = { hong: false };
    const p = await moAnNinh(bay, ghi, tt);
    const sk = p.locator('#an-ninh-su-kien');
    kiem(await cho(async () => (await sk.locator('tbody tr').count()) === 2, 120), 'nhật ký an ninh 2 dòng');
    // Chi tiết.
    await sk.locator('button:text-is("Chi tiết")').first().click();
    const hop = p.locator('dialog.hop-sec4[open]');
    kiem(await cho(async () => (await hop.count()) === 1, 20), 'Chi tiết -> hộp chỉ đọc');
    const chu = await hop.innerText();
    kiem(chu.includes('198.51.100.7') && chu.includes('"diem": 80') && chu.includes('ABCD2345'), 'hộp có IP (Quản trị) + JSON định dạng + mã thiết bị');
    await hop.locator('button:has-text("Đóng")').click();
    kiem(await cho(async () => (await p.locator('dialog.hop-sec4').count()) === 0, 20), 'Đóng -> hộp gỡ khỏi DOM');
    // Bấm cột biểu đồ -> lọc đúng mốc.
    const over = p.locator('.an-ninh-truc .u-over').first();
    kiem(await cho(async () => (await over.count()) === 1, 120), 'biểu đồ sự kiện đã vẽ');
    const truoc = ghi.length;
    await over.scrollIntoViewIfNeeded();
    const hb = await over.boundingBox();
    await p.mouse.move(hb.x + hb.width * 0.55, hb.y + hb.height * 0.8);
    await p.mouse.click(hb.x + hb.width * 0.55, hb.y + hb.height * 0.8);
    const loc = await cho(() => ghi.slice(truoc).some((g) => g.pp === 'an-ninh/dong' && /tu=\d{4}-\d\d-\d\dT/.test(decodeURIComponent(g.q)) && /den=/.test(g.q)), 40);
    const gLoc = ghi.slice(truoc).find((g) => g.pp === 'an-ninh/dong' && /tu=/.test(g.q));
    const tuDen = gLoc ? new URLSearchParams(gLoc.q) : null;
    kiem(loc && tuDen && Date.parse(tuDen.get('den')) - Date.parse(tuDen.get('tu')) === 300_000, 'bấm cột -> nhật ký lọc đúng một mốc 5 phút', gLoc?.q ?? '');
    kiem(await sk.locator('.chip:has-text("Mốc biểu đồ")').count() === 1, 'chip "Mốc biểu đồ" hiện');
    await sk.locator('button:has-text("Bỏ mốc")').click();
    kiem(await cho(async () => (await sk.locator('.chip:has-text("Mốc biểu đồ")').count()) === 0, 20), 'Bỏ mốc -> chip ẩn');
    // Tải PNG.
    const [tai] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.locator('.an-ninh-truc button:has-text("Tải PNG")').first().click()]);
    const png = readFileSync(await tai.path());
    kiem(/^bieu-do-su-kien-\d{8}-\d{4}\.png$/.test(tai.suggestedFilename()) && png.subarray(1, 4).toString() === 'PNG' && png.length > 3000, 'Tải PNG -> ảnh PNG hợp lệ', `${tai.suggestedFilename()} ${png.length} B`);
    // CSV qua cảnh báo dữ liệu cá nhân.
    await sk.locator('button:has-text("Tải CSV")').click();
    kiem(await cho(async () => (await p.locator('dialog.hop-sec4[open]:has-text("DỮ LIỆU CÁ NHÂN")').count()) === 1, 20), 'Tải CSV -> hộp cảnh báo dữ liệu cá nhân');
    const [csvT] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.locator('dialog.hop-sec4 button:has-text("Tôi hiểu")').click()]);
    const csv = readFileSync(await csvT.path(), 'utf8');
    kiem(csv.startsWith('﻿Lúc (UTC),Nguồn') && csv.includes('198.51.100.7') && csv.split('\r\n').length >= 4, 'CSV: BOM + tiêu đề + 2 dòng', csvT.suggestedFilename());
    kiem(!/,=HYPERLINK/.test(csv) && !/,"=HYPERLINK/.test(csv), 'CSV không có ô bắt đầu bằng công thức');
    kiem(await cho(async () => (await p.locator('dialog.hop-sec4').count()) === 0, 20), 'hộp cảnh báo tự đóng sau khi tải');
    // Kiểm toán.
    const kt = p.locator('#an-ninh-kiem-toan');
    await kt.locator('input[aria-label="Kiểm toán từ ngày"]').fill('2026-11-01');
    await kt.locator('input[aria-label="Tìm trong nhật ký kiểm toán"]').fill('chan');
    const t2 = ghi.length;
    await kt.locator('button:has-text("Lọc")').click();
    kiem(await cho(() => ghi.slice(t2).some((g) => g.pp === 'kiem-toan' && g.q.includes('tu=2026-11-01') && g.q.includes('q=chan')), 20), 'kiểm toán lọc ngày + tìm chữ gửi tu / q');
    await kt.locator('button:text-is("Chi tiết")').first().click();
    kiem(await cho(async () => (await p.locator('dialog.hop-sec4[open]:has-text("\\"chan\\": 50")').count()) === 1, 20), 'chi tiết kiểm toán: giá trị sau định dạng JSON');
    await p.locator('dialog.hop-sec4 button:has-text("Đóng")').click();
    await kt.locator('button:has-text("Xác minh toàn vẹn")').click();
    kiem(await cho(async () => (await kt.locator('.canh-bao.xanh:has-text("Nguyên vẹn")').count()) === 1, 20), 'Xác minh -> Nguyên vẹn + đầu chuỗi');
    kiem(await kt.locator(`code:has-text("${BAM}")`).count() === 1, 'đầu chuỗi in mã băm đầy đủ');
    tt.hong = true;
    await kt.locator('button:has-text("đối chiếu bản sao R2")').click();
    kiem(await cho(async () => (await kt.locator('.canh-bao.do:has-text("MẤT TOÀN VẸN")').count()) === 1, 20) && (await kt.innerText()).includes('Bản sao R2 khác D1'), 'đối chiếu R2 lệch -> MẤT TOÀN VẸN + lý do');
    // Sẵn sàng.
    const ss = p.locator('#an-ninh-san-sang');
    kiem(await cho(async () => (await ss.locator('tbody tr').count()) === 3, 40), 'Sẵn sàng: 3 mục tiêu');
    kiem((await ss.innerText()).includes('97.92 %') && await ss.locator('.o-mau.hong').count() === 2 && await ss.locator('.o-mau').count() === 96 * 2 + 84, 'tỷ lệ + dải mẫu (hỏng có ký hiệu)');
    kiem(await ss.locator('.dai-mau[aria-label*="2 lần hỏng"]').count() === 1, 'dải mẫu có chữ thay thế cho trình đọc màn hình');
    await p.context().close();
  },

  async 'sao-luu'() {
    console.log('SAO LƯU - mã băm + Kiểm (diễn tập khôi phục)');
    const ghi = [];
    const p = await moi('/sao-luu', { choGame: false, khung: { width: 1280, height: 900 }, tuyen: [[/\/api\/studio\//, apiGia(Date.now(), ghi, {})]] });
    kiem(await cho(async () => (await p.locator(`code[title="${BAM}"]`).count()) === 1, 120), 'bảng sao lưu có mã băm (rút gọn + title đầy đủ)');
    kiem((await p.locator('tbody tr').nth(1).innerText()).includes('Chưa kiểm'), 'bản chưa kiểm ghi "Chưa kiểm"');
    await p.locator('tbody tr').first().locator('button:has-text("Kiểm")').click();
    kiem(await cho(async () => (await p.locator('tbody tr').first().innerText()).includes('mã băm khớp'), 20), 'Kiểm -> "Tốt, mã băm khớp" + số phần');
    kiem(ghi.some((g) => g.pp === 'sao-luu/2026-11-16/kiem' && g.m === 'POST'), 'POST sao-luu/<bản>/kiem');
    await p.context().close();
  },

  async 'bo-nho'() {
    console.log('BỘ NHỚ - đo rút gọn (thay tab mở 2 giờ)');
    const ghi = [];
    const p = await moAnNinh(Date.now(), ghi, {});
    const sk = p.locator('#an-ninh-su-kien');
    await cho(async () => (await sk.locator('tbody tr').count()) === 2, 120);
    await cho(async () => (await p.locator('.an-ninh-truc .u-over').count()) === 1, 120);
    const cdp = await p.context().newCDPSession(p);
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
    const nutDom = () => p.evaluate(() => document.getElementsByTagName('*').length);
    const vong = async () => {
      await sk.locator('button:has-text("Lọc")').first().click();
      await sk.locator('button:text-is("Chi tiết")').first().click();
      await p.locator('dialog.hop-sec4 button:has-text("Đóng")').click();
      const ov = p.locator('.an-ninh-truc .u-over').first();
      await ov.scrollIntoViewIfNeeded();
      const hb = await ov.boundingBox();
      await p.mouse.click(hb.x + hb.width * 0.3, hb.y + hb.height * 0.8);
      await p.waitForTimeout(150);
    };
    for (let i = 0; i < 5; i += 1) await vong();
    const h0 = await heap(); const d0 = await nutDom();
    for (let i = 0; i < 30; i += 1) await vong();
    const h1 = await heap(); const d1 = await nutDom();
    kiem(h1 - h0 < 4 * 1024 * 1024, 'heap sau GC tăng < 4 MB qua 30 vòng', `${Math.round(h0 / 1024)} -> ${Math.round(h1 / 1024)} kB`);
    kiem(Math.abs(d1 - d0) < 50, 'số nút DOM ổn định', `${d0} -> ${d1}`);
    kiem(await p.locator('dialog.hop-sec4').count() === 0, 'không tích hộp thoại');
    await p.context().close();
  },
};

await chay(nhom);
