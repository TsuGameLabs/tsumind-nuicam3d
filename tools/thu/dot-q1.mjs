/**
 * Q1 (23/10/2026) - GIÁM SÁT NGƯỜI CHƠI & THIẾT BỊ. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Máy dev không có Worker:
 * giả lập ĐÚNG hợp đồng của `workers/api/src/nguoi-choi.ts` (studio) và mã đóng 4009 `bi-da <da|khoa|xoa>` của `workers/phong`.
 * Logic máy chủ thật (ghi truy cập, lọc / phân trang SQL, xóa mềm, cron) đã kiểm ở vitest `nguoi-choi.test.ts` trên SQLite.
 *   studio  - thẻ Người chơi: 2 thiết bị đang chơi -> "Đang chơi: 2"; chi tiết + đá 1 -> "Đang chơi: 1"; chọn nhiều + khóa hàng loạt
 *             (đúng thân); chip lọc gọi máy chủ (lọc phía máy chủ); xuất CSV (BOM, cột); "Chặn IP của nó" điền ô chặn B3
 *   da      - phòng đóng 4009 `bi-da da` -> trò chơi báo "Quản trị đã đưa bạn ra..." và KHÔNG nối lại
 *   khoa    - phòng đóng 4009 `bi-da khoa` -> trang xin vé lại, nhận 403 khóa -> báo kèm hạn + lý do
 */
import { chay, kiem, moi, br, GOC, ANH, DA_QUA_MAN_DAU, sanSang } from './chung.mjs';

const VAO = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const tra = (r, data, status = 200, h = {}) => r.fulfill({ status, contentType: 'application/json', headers: h, body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const MA = { a: 'aaaaaaaaaaaaaaaaaaaaaa', b: 'bbbbbbbbbbbbbbbbbbbbbb', c: 'cccccccccccccccccccccc' };

const phongGia = async (lyDo, veLan2) => {
  const ctx = await br.newContext({ viewport: { width: 1100, height: 700 } });
  await ctx.addInitScript((k) => { for (const [a, b] of Object.entries(k)) localStorage.setItem(a, b); }, { ...DA_QUA_MAN_DAU, 'ban-do-3d.hoat-canh-xe': '0' });
  const dem = { noi: 0, ve: 0 };
  await ctx.routeWebSocket(/ban-do-3d-phong/, (ws) => { dem.noi += 1; ws.onMessage(() => {}); setTimeout(() => ws.close({ code: 4009, reason: `bi-da ${lyDo}` }), 300); });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('  ❌ lỗi JS trên trang:', e.message));
  await p.route('**/api/ban-do-3d/public*', (r) => r.fulfill({ status: 502, body: '{}' }));
  await p.route(/\/api\/ve-phong$/, (r) => { dem.ve += 1; return dem.ve === 1 ? tra(r, { ve: 've-thu' }) : veLan2(r); });
  await p.goto(`${GOC}${VAO}&nhieu=1`);
  await sanSang(p);
  return { ctx, p, dem };
};
const choBao = (p, chu) => p.waitForFunction((c) => (document.getElementById('thong-bao')?.textContent ?? '').includes(c), chu, { timeout: 120000 });

export const nhom = {
  async studio() {
    console.log('STUDIO - THẺ NGƯỜI CHƠI');
    const dong = (ma, ten, o = {}) => ({
      ma, ten, taoLuc: '2026-10-23 01:00:00', lanCuoi: '2026-10-23 07:00:00', ipCuoi: ma === MA.c ? '203.0.113.50' : '198.51.100.10', quocGia: 'VN', heDieuHanh: 'Android', trinhDuyet: 'Chrome 141',
      phienBan: '0.21.0', xoaLuc: null, khoaDen: null, lyDoKhoa: null, taiKhoan: null, tenTaiKhoan: null, nhaCungCap: null, soToCao: 0, soCungIp: 0, soNghi: 0, online: null, ...o,
    });
    let online = new Set([MA.a, MA.b]);
    const goiDs = []; const hangLoat = []; let daDa = null;
    const TUYEN = [[/\/api\/studio\//, (r) => {
      const u = new URL(r.request().url()); const p = u.pathname.slice('/api/studio/'.length); const m = r.request().method();
      if (p === 'toi') return tra(r, { email: 'chu@xa.vn', vaiTro: ['quan-tri'], chuSoHuu: true, phamVi: null });
      if (p === 'cau-hinh/bao-mat') return tra(r, {});
      if (p === 'chan-ip' && m === 'GET') return tra(r, []);
      if (p === 'nguoi-choi' && m === 'GET') {
        goiDs.push(u.search);
        const tat = [dong(MA.a, 'Máy A', { soToCao: 2 }), dong(MA.b, 'Máy B'), dong(MA.c, 'Điện thoại C', { soCungIp: 1 })]
          .map((d) => ({ ...d, online: online.has(d.ma) ? { phong: 'o-3_-1', ten: d.ten, vao: Date.now() - 600_000, soKetNoi: 1 } : null }));
        const loc = (u.searchParams.get('loc') ?? '').split(',');
        const ds = loc.includes('online') ? tat.filter((d) => d.online) : tat;
        if (u.searchParams.get('xuat') === '1') return tra(r, { tong: ds.length, ds });
        return tra(r, { tong: ds.length, trang: 1, co: 50, ds, chon: [{ k: 'hdh', v: 'Android', n: 3 }, { k: 'pb', v: '0.21.0', n: 3 }], trucTuyen: { coPhong: true, soThietBi: online.size, khach: 0 } });
      }
      if (p === `nguoi-choi/${MA.a}` && m === 'GET') {
        return tra(r, { ...dong(MA.a, 'Máy A'), online: online.has(MA.a) ? { phong: 'o-3_-1', ten: 'Máy A', vao: Date.now() - 600_000, soKetNoi: 1 } : null, coPhong: true, ua: 'Mozilla/5.0', tkTaoLuc: null,
          truyCap: [{ ngay: '2026-10-23', ip: '198.51.100.10', ipBam: 'abcd', quocGia: 'VN', asn: 'AS45899 VNPT', heDieuHanh: 'Android', trinhDuyet: 'Chrome 141', phienBan: '0.21.0', soLan: 4, dauLuc: '2026-10-23 01:00:00', luc: '2026-10-23 07:00:00' }],
          cungIp: [], toCao: [], khangNghi: [], tinHieu: [], truyVet: [], suKien: [], nhatKy: [] });
      }
      if (p === `nguoi-choi/${MA.a}/da` && m === 'POST') { daDa = MA.a; online.delete(MA.a); return tra(r, { ma: MA.a, daDong: 1 }); }
      if (p === 'nguoi-choi/hang-loat' && m === 'POST') { const b = JSON.parse(r.request().postData()); hangLoat.push(b); return tra(r, { viec: b.viec, so: b.ma.length, daDong: 0 }); }
      return tra(r, { status: 'error', message: 'không có' }, 404);
    }]];
    const p = await moi('/quan-tri.html#nguoi-choi', { choGame: false, khung: { width: 1280, height: 900 }, tuyen: TUYEN });
    await p.waitForSelector('text=Người chơi & thiết bị', { timeout: 120000 });
    await p.waitForSelector('text=Đang chơi: 2 thiết bị', { timeout: 30000 });
    kiem(true, '2 thiết bị đang chơi -> "Đang chơi: 2 thiết bị"');
    kiem(await p.locator('.ds-nc tbody tr').count() === 3, 'bảng 3 thiết bị', String(await p.locator('.ds-nc tbody tr').count()));
    kiem(await p.locator('tr:has-text("Máy A") .nhan.xanh').count() === 1 && await p.locator('tr:has-text("Điện thoại C") .nhan.xanh').count() === 0, 'nhãn đang chơi đúng dòng');
    kiem(await p.locator('tr:has-text("Máy A") td:has-text("2 tố cáo")').count() === 1 && await p.locator('tr:has-text("Điện thoại C") td:has-text("1 cùng IP")').count() === 1, 'cột cờ: tố cáo / cùng IP');
    kiem(await p.locator('select[aria-label="Hệ điều hành"] option:has-text("Android (3)")').count() === 1, 'hộp chọn HĐH lấy giá trị thật từ máy chủ');

    // Chi tiết + đá khỏi phòng.
    await p.locator('tr:has-text("Máy A") button:has-text("Chi tiết")').click();
    await p.waitForSelector('text=Thiết bị: Máy A', { timeout: 30000 });
    kiem(await p.locator('td:has-text("AS45899 VNPT")').count() === 1, 'chi tiết: lịch sử truy cập có IP / nhà mạng');
    await p.click('.chi-tiet-nc button:has-text("Đá khỏi phòng")');
    await p.click('#hop-luu');
    await p.waitForSelector('text=Đang chơi: 1 thiết bị', { timeout: 30000 });
    kiem(daDa === MA.a, 'đá 1 -> gọi đúng thiết bị, "Đang chơi: 1 thiết bị"');
    kiem(await p.locator('.chi-tiet-nc button:has-text("Đá khỏi phòng")').count() === 0, 'chi tiết vẽ lại: hết nút đá (không còn trong phòng)');
    await p.click('.chi-tiet-nc button:has-text("Chặn IP của nó")');
    kiem(await p.inputValue('input[aria-label="IP, mạng hoặc quốc gia cần chặn"]') === '198.51.100.10', '"Chặn IP của nó" điền ô chặn IP (B3)');

    // Chọn nhiều + khóa hàng loạt.
    await p.locator('input[aria-label="Chọn Máy B"]').check();
    await p.locator('input[aria-label="Chọn Điện thoại C"]').check();
    await p.waitForSelector('.hang-loat:has-text("Đã chọn 2")', { timeout: 10000 });
    await p.click('.hang-loat button:has-text("Khóa...")');
    await p.fill('#hop input[name="gio"]', '6');
    await p.fill('#hop input[name="lyDo"]', 'Quấy rối');
    await p.click('#hop-luu');
    await p.waitForSelector('text=Đã khóa 2 thiết bị', { timeout: 30000 });
    const b = hangLoat[0];
    kiem(b?.viec === 'khoa' && b.gio === 6 && b.lyDo === 'Quấy rối' && b.ma.length === 2 && b.ma.includes(MA.b) && b.ma.includes(MA.c), 'khóa hàng loạt gửi đúng thân', JSON.stringify(b));
    kiem(await p.locator('.hang-loat').isHidden(), 'xong thì bỏ chọn, ẩn thanh hàng loạt');

    // Chip lọc -> gọi máy chủ.
    const truoc = goiDs.length;
    await p.locator('label.chip:has-text("Đang chơi") input').check();
    await p.waitForFunction(() => document.querySelectorAll('.ds-nc tbody tr').length === 1, null, { timeout: 30000 });
    kiem(goiDs.slice(truoc).some((s) => s.includes('loc=online')), 'lọc "Đang chơi" chạy PHÍA MÁY CHỦ (?loc=online)', goiDs.slice(truoc).join(' | '));
    if (ANH) await p.screenshot({ path: `${ANH}/dot-q1-studio.png`, fullPage: true }).catch(() => null);

    // CSV.
    await p.locator('label.chip:has-text("Đang chơi") input').uncheck();
    await p.waitForFunction(() => document.querySelectorAll('.ds-nc tbody tr').length === 3, null, { timeout: 30000 });
    await p.click('button:has-text("Xuất CSV")');
    const [tai] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click('#hop-luu')]);
    const duong = await tai.path();
    const { readFileSync } = await import('node:fs');
    const csv = readFileSync(duong, 'utf8');
    kiem(csv.startsWith('﻿Mã thiết bị,Tên thiết bị,Trạng thái') && csv.split('\r\n').length === 5 && csv.includes('Điện thoại C') && csv.includes('203.0.113.50'), 'CSV: BOM, tiêu đề, 3 dòng', csv.slice(0, 80).replace(/\r\n/g, ' | '));
    kiem(goiDs.at(-1)?.includes('xuat=1'), 'CSV gọi ?xuat=1 (máy chủ ghi nhật ký)');
    await p.context().close();
  },

  async da() {
    console.log('TRÒ CHƠI - BỊ ĐÁ KHỎI PHÒNG (4009)');
    const { ctx, p, dem } = await phongGia('da', (r) => tra(r, { ve: 've-thu-2' }));
    await choBao(p, 'Quản trị đã đưa bạn ra khỏi phòng chơi nhiều người');
    kiem(true, 'báo "Quản trị đã đưa bạn ra khỏi phòng chơi nhiều người"');
    await p.waitForTimeout(8000);
    kiem(dem.noi === 1, 'không nối lại phòng sau khi bị đá', `${dem.noi} lần nối`);
    kiem(await p.evaluate(() => !document.getElementById('ket-noi-bi-chan')), 'không phải màn "Kết nối bị chặn" (vẫn chơi một mình)');
    await ctx.close();
  },

  async khoa() {
    console.log('TRÒ CHƠI - BỊ KHÓA (4009 khoa -> xin vé lại -> lý do)');
    const { ctx, p, dem } = await phongGia('khoa', (r) => tra(r, { message: 'Thiết bị đang bị tạm khóa phòng chơi nhiều người.', khoa: { den: '2026-10-24 08:00:00', lyDo: 'Quấy rối người khác' } }, 403));
    await choBao(p, 'Quấy rối người khác');
    const chu = await p.evaluate(() => document.getElementById('thong-bao').textContent);
    kiem(chu.includes('tạm khóa') && chu.includes('2026-10-24 08:00:00'), 'báo khóa kèm hạn + lý do', chu);
    kiem(dem.ve === 2 && dem.noi === 1, 'xin vé lại đúng một lần, không nối lại', `ve ${dem.ve}, noi ${dem.noi}`);
    await ctx.close();
  },
};

await chay(nhom);
