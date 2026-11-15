/**
 * SEC3 (15/11/2026) - CẢNH BÁO + CHẶN. Cách chạy: đầu `chung.mjs`; GOC = studio dev (`npx vite --config vite.studio.config.ts`).
 *   studio - thẻ An ninh với API giả: banner + toast giữ tới khi xác nhận, `(n) An ninh` ở tiêu đề + số trên thẻ, `aria-live`; ngưỡng kiểm
 *            tại chỗ (ô sai -> aria-invalid, nút Lưu khóa) + PUT đủ trường; form chặn: lỗi tại chỗ (dải riêng), nút hạn nhanh, mẫu lý
 *            do, ước tính ảnh hưởng, 428 -> hộp xác nhận lần hai -> gửi lại `xacNhan: true`; bảng chặn phân trang 25 + sắp xếp ghi URL,
 *            chọn nhiều -> Hủy chặn hàng loạt có lý do.
 */
import { kiem, chay, moi } from './chung.mjs';

const cho = async (dk, lan = 240, ms = 250) => { for (let i = 0; i < lan; i += 1) { if (await dk()) return true; await new Promise((x) => setTimeout(x, ms)); } return false; };
const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const lucD1 = (t) => new Date(t).toISOString().slice(0, 19).replace('T', ' ');

export const nhom = {
  async studio() {
    console.log('STUDIO - cảnh báo + chặn (API giả)');
    const bay = Date.now();
    const NG = { 'thong-tin': 0, nghi: 30, 'khach-la': 20, chan: 50, cuaSo: 60, lamMoi: 15, tang: 50, telegram: true };
    let canhBao = [{ id: 1, loai: 'nguong', muc: 'chan', so: 60, nguong: 50, cuaSo: 60, chiTiet: null, telegram: 'da-gui', luc: lucD1(bay - 60_000), xacNhanBoi: null, xacNhanLuc: null }];
    const ghi = []; let lanChan = 0;
    const dongChan = Array.from({ length: 30 }, (_, i) => ({
      ma: 100 - i, cidr: `198.51.100.${i}`, quocGia: null, hetHan: lucD1(bay + 3_600_000), lyDo: 'dò quét', mau: 'tan-cong', boi: 'qt@vd.vn', taoLuc: lucD1(bay - i * 60_000),
      soTuChoi: i * 3, tuChoiCuoi: null, huyBoi: null, huyLyDo: null, huyLuc: null,
    }));
    const p = await moi('/an-ninh', {
      choGame: false, khung: { width: 1280, height: 900 },
      tuyen: [[/\/api\/studio\//, (r) => {
        const u = new URL(r.request().url());
        const pp = decodeURIComponent(u.pathname.slice('/api/studio/'.length));
        const m = r.request().method();
        if (m !== 'GET') ghi.push({ pp, m, than: JSON.parse(r.request().postData() || '{}') });
        if (pp === 'toi') return tra(r, { email: 'qt@vd.vn', vaiTro: ['quan-tri'], chuSoHuu: true, phamVi: null, csrf: 'MA-1' });
        if (pp === 'an-ninh/thong-ke') return tra(r, { cot: [], dem60: {}, nguong: NG, canhBao: [] });
        if (pp === 'an-ninh/canh-bao') return tra(r, { chua: canhBao.filter((c) => !c.xacNhanLuc).reverse(), gan: canhBao, soChua: canhBao.filter((c) => !c.xacNhanLuc).length });
        if (pp === 'an-ninh/canh-bao/xac-nhan') { const ids = ghi.at(-1).than.id; canhBao = canhBao.map((c) => (ids === 'het' || ids.includes(c.id) ? { ...c, xacNhanLuc: lucD1(Date.now()) } : c)); return tra(r, { so: 1 }); }
        if (pp === 'an-ninh/ket-noi') return tra(r, { telegram: { cauHinh: true, bat: true }, waf: { cauHinh: false, trangThai: null } });
        if (pp === 'an-ninh/cho-phep') return tra(r, { ds: ['203.0.113.10'], ipCuaBan: '203.0.113.50' });
        if (pp === 'an-ninh/nguong') return tra(r, ghi.at(-1)?.than ?? NG);
        if (pp === 'an-ninh/tong-hop') return tra(r, { loc: { khung: '24h', tu: bay - 86_400_000, den: bay, nguon: ['may-chu', 'may-khach'], muc: [], loai: null, quocGia: null, ip: null }, cot: { buoc: '5p', moc: [], so: { 'thong-tin': [], nghi: [], 'khach-la': [], chan: [] } }, kpi: { dem60: { chan: 0, 'khach-la': 0, nghi: 0, 'thong-tin': 0 }, nguong: NG, ipDangChan: 30, maDangChan: 0, chan24h: 0 } });
        if (pp === 'an-ninh/chan-tb') return tra(r, { cot: { buoc: '5p', moc: [], so: { 1: [], 2: [], 3: [], 4: [] } }, top: [] });
        if (pp === 'an-ninh/ve-truc-tiep') return tra(r, { status: 'error', message: 'tắt' }, 503);
        if (pp === 'an-ninh/dong') return tra(r, { ds: [], tiep: null });
        if (pp === 'chan-ip' && m === 'GET') {
          const trang = Number(u.searchParams.get('trang') ?? 1);
          return tra(r, { ds: dongChan.slice((trang - 1) * 25, trang * 25), tong: dongChan.length, soTrang: 2, loc: {} });
        }
        if (pp === 'chan-ip/xem') return tra(r, { muc: u.searchParams.get('muc'), loai: 'quoc-gia', tbTrucTuyen: 4, tb24h: 17, soPhien: 30, soThietBi: 21 });
        if (pp === 'chan-ip' && m === 'POST') {
          lanChan += 1;
          if (!ghi.at(-1).than.xacNhan) return tra(r, { status: 'error', code: 'can-xac-nhan', message: 'Cần xác nhận lần hai: Chặn cả quốc gia CN.' }, 428);
          return tra(r, { ma: 131, cidr: null, quocGia: 'CN', gio: 24 }, 201);
        }
        if (pp === 'chan-ip/huy') return tra(r, { ma: ghi.at(-1).than.ma });
        if (pp === 'kiem-toan') return tra(r, { ds: [], tiep: null });
        if (pp === 'chan-thiet-bi' || pp === 'lien-ket' || pp === 'bao-cao-csp') return tra(r, []);
        if (pp === 'chan-thiet-bi/cau-hinh') return tra(r, { bat: true, apiPhut: 300, trangPhut: 30, heSoIp: 10, phut: [15, 60, 10080, 43200], lanBac3: 4, nguongRuiRo: 60, kyBatBuoc: true, kySaiPhut: 20 });
        return tra(r, { status: 'error', message: 'không có' }, 404);
      }]],
    });
    // Cảnh báo: banner + tiêu đề + số trên thẻ.
    kiem(await cho(async () => (await p.locator('.canh-bao.do:visible').first().innerText().catch(() => '')).includes('1 cảnh báo'), 120), 'banner đỏ: 1 cảnh báo chưa xác nhận');
    kiem(/^\(1\) An ninh - (?!\()/.test(await p.title()), 'tiêu đề (1) An ninh (một tiền tố)', await p.title());
    kiem(await p.locator('a[data-ma="an-ninh"] .so').innerText() === '1', 'số 1 trên thẻ An ninh');
    // Cảnh báo MỚI (lần hỏi kế tiếp - ép bằng sự kiện hiện thẻ) -> toast giữ + aria-live.
    canhBao.push({ id: 2, loai: 'dang-nhap-la', muc: 'nghi', so: 0, nguong: 0, cuaSo: 0, chiTiet: JSON.stringify({ email: 'a@vd.vn', quocGia: 'SG' }), telegram: 'da-gui', luc: lucD1(Date.now()), xacNhanBoi: null, xacNhanLuc: null });
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    kiem(await cho(async () => (await p.locator('.toast.giu').count()) === 1, 60), 'cảnh báo mới -> toast giữ');
    kiem((await p.locator('[aria-live="assertive"]').first().innerText()).includes('quốc gia mới (SG)'), 'aria-live đọc cảnh báo mới');
    await p.locator('.toast.giu button:has-text("Xác nhận")').click();
    kiem(await cho(async () => (await p.locator('.toast.giu').count()) === 0, 40), 'Xác nhận -> toast tắt', JSON.stringify(ghi.at(-1)));
    await p.locator('.canh-bao.do button:has-text("Xác nhận tất cả")').click();
    kiem(await cho(async () => (await p.locator('.canh-bao.do:visible').count()) === 0 || !(await p.locator('.canh-bao.do').first().isVisible()), 40), 'Xác nhận tất cả -> banner ẩn');
    kiem(await cho(async () => !(await p.title()).startsWith('('), 20), 'tiêu đề bỏ (n)', await p.title());
    // Ngưỡng: kiểm tại chỗ.
    const oCuaSo = p.locator('#an-ninh-nguong label:has-text("Cửa sổ") input');
    await oCuaSo.fill('3');
    const nutLuu = p.locator('#an-ninh-nguong button:has-text("Lưu ngưỡng")');
    kiem(await oCuaSo.getAttribute('aria-invalid') === 'true' && await nutLuu.isDisabled(), 'cửa sổ 3 phút -> ô đỏ + Lưu khóa');
    await oCuaSo.fill('30');
    kiem(!(await nutLuu.isDisabled()), 'sửa đúng -> Lưu mở');
    await nutLuu.click();
    kiem(await cho(() => ghi.some((g) => g.pp === 'an-ninh/nguong' && g.than.cuaSo === 30 && g.than.telegram === true && 'thong-tin' in g.than), 20), 'PUT ngưỡng đủ trường (4 mức + cửa sổ + chờ + tăng + telegram)');
    // Form chặn: lỗi tại chỗ + xác nhận lần hai.
    const oMuc = p.locator('#an-ninh-chan-ip input[aria-label="IP, mạng hoặc quốc gia cần chặn"]');
    const nutChan = p.locator('#an-ninh-chan-ip .o button:has-text("Chặn")');
    await oMuc.fill('192.168.1.5');
    kiem((await p.locator('#loi-muc-chan').innerText()).includes('Dải mạng riêng') && await nutChan.isDisabled(), 'dải riêng -> lỗi tại chỗ, nút khóa');
    await oMuc.fill('203.0.113.50');
    kiem((await p.locator('#loi-muc-chan').innerText()).includes('chính bạn'), 'IP của chính quản trị -> lỗi tại chỗ');
    await oMuc.fill('CN');
    kiem((await p.locator('#loi-muc-chan').innerText()).includes('xác nhận lần hai'), 'quốc gia -> báo cần xác nhận lần hai');
    kiem(await cho(async () => (await p.locator('#an-ninh-chan-ip p:has-text("Ước tính ảnh hưởng")').count()) > 0, 20), 'ước tính ảnh hưởng hiện');
    kiem(await nutChan.isDisabled(), 'chưa chọn mẫu lý do -> nút khóa');
    await p.locator('#an-ninh-chan-ip button.chip:has-text("7 ngày")').click();
    await p.locator('#an-ninh-chan-ip select[aria-label="Mẫu lý do chặn"]').selectOption('spam');
    await nutChan.click();
    kiem(await cho(async () => (await p.locator('#hop[open]').count()) > 0, 20), '428 -> hộp xác nhận lần hai');
    await p.locator('#hop input[name="hieu"]').check();
    await p.locator('#hop-luu').click();
    kiem(await cho(() => ghi.some((g) => g.pp === 'chan-ip' && g.than.xacNhan === true && g.than.gio === 168 && g.than.mau === 'spam'), 20), 'gửi lại xacNhan: true, hạn 7 ngày, mẫu spam', `lượt ${lanChan}`);
    // Bảng: 25 dòng, trang 2 + sắp xếp vào URL.
    kiem(await p.locator('#an-ninh-chan-ip tbody tr').count() === 25, 'bảng 25 dòng / trang');
    await p.locator('#an-ninh-chan-ip button:has-text("Sau")').click();
    kiem(await cho(async () => new URL(p.url()).searchParams.get('trang') === '2', 20) && await p.locator('#an-ninh-chan-ip tbody tr').count() === 5, 'Sau -> trang 2 (5 dòng), URL ?trang=2', p.url());
    await p.locator('#an-ninh-chan-ip button.sap:has-text("Lượt bị từ chối")').click();
    kiem(await cho(async () => new URL(p.url()).searchParams.get('sap') === 'tu-choi', 20), 'sắp theo lượt bị từ chối -> URL ?sap=tu-choi');
    // Chọn nhiều -> hủy hàng loạt.
    const hop = p.locator('#an-ninh-chan-ip tbody input[type="checkbox"]');
    await hop.nth(0).check(); await hop.nth(1).check();
    kiem(await p.locator('#an-ninh-chan-ip .hang-loat:visible').innerText().then((t) => t.includes('Đã chọn 2')), 'thanh hàng loạt: Đã chọn 2');
    await p.locator('#an-ninh-chan-ip button:has-text("Hủy chặn đã chọn")').click();
    await p.locator('#hop input[name="lyDo"]').fill('nhầm nhà mạng');
    await p.locator('#hop-luu').click();
    kiem(await cho(() => ghi.some((g) => g.pp === 'chan-ip/huy' && g.than.ma.length === 2 && g.than.lyDo === 'nhầm nhà mạng'), 20), 'POST chan-ip/huy: 2 mã + lý do');
    kiem(await p.locator('#an-ninh-nguong:has-text("Telegram: ")').count() > 0, 'trạng thái kênh Telegram hiện');
    await p.context().close();
  },
};

await chay(nhom);
