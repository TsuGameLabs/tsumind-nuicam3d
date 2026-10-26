/**
 * Q2 (26/10/2026) - THẺ AN NINH + TÀI KHOẢN STUDIO. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Máy dev không có Worker:
 * giả lập ĐÚNG hợp đồng của `workers/api/src/an-ninh.ts` (Q2a). Câu SQL / lọc / con trỏ / ngưỡng thật đã kiểm ở vitest `an-ninh.test.ts`
 * trên SQLite đủ migration 0020.
 *   quan-tri  - banner đỏ khi vượt ngưỡng + đếm trên thẻ; biểu đồ SVG 7 vạch ngày; dòng sự kiện 100 + "Xem cũ hơn" (con trỏ ?truoc=);
 *               bấm mã thiết bị -> ?tb=; bỏ chip nguồn -> ?nguon=; lưu ngưỡng -> PUT + banner tắt; "Chặn IP này" điền ô chặn;
 *               sửa hạn chặn -> PUT chan-ip/:ma {gio}; thẻ Tài khoản: chi tiết + thu hồi vai trò -> PUT nguoi-dung/:email {vaiTro: []}
 *   giam-sat  - vai trò Giám sát: có thẻ An ninh, KHÔNG có chip "Đăng nhập studio", KHÔNG có thẻ Tài khoản, ô ngưỡng khóa
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const TB = 'tttttttttttttttttttttt';
const cho = async (dk) => { for (let i = 0; i < 120 && !dk(); i += 1) await new Promise((x) => setTimeout(x, 250)); };
const gioCot = () => {
  const gio = Math.floor(Date.now() / 3_600_000) * 3_600_000;
  return Array.from({ length: 168 }, (_, i) => ({ gio: new Date(gio - (167 - i) * 3_600_000).toISOString().slice(0, 13).replace('T', ' '), so: { 'thong-tin': 0, nghi: i % 7, 'khach-la': i % 5, chan: i === 167 ? 60 : i % 3 } }));
};
const dongSk = (i) => ({ nguon: i % 4 === 0 ? 'tin-hieu' : i % 4 === 1 ? 'dang-nhap' : 'su-kien', id: 500 - i, loai: i % 4 === 0 ? 'devtools' : i % 4 === 1 ? 'dang-nhap-studio' : 'khach-la', muc: i % 4 === 0 ? 'nghi' : i % 4 === 1 ? 'thong-tin' : 'khach-la', ip: i % 4 === 0 ? null : `203.0.113.${i}`, quocGia: 'VN', thietBi: i % 4 === 0 ? TB : null, chiTiet: i % 4 === 2 ? '{"diem":3,"lyDo":["ua-cong-cu"]}' : i % 4 === 1 ? 'Chrome thu' : null, ai: i % 4 === 1 ? 'qt@xa.vn' : null, luc: `2026-10-26 0${Math.floor(i / 20)}:00:00` });

const TUYEN = (o) => [[/\/api\/studio\//, (r) => {
  const u = new URL(r.request().url()); const p = decodeURIComponent(u.pathname.slice('/api/studio/'.length)); const m = r.request().method();
  if (p === 'toi') return tra(r, { email: 'qt@xa.vn', vaiTro: [o.vaiTro], chuSoHuu: o.vaiTro === 'quan-tri', phamVi: null });
  if (p === 'an-ninh/thong-ke') { o.goiTk += 1; return tra(r, { cot: gioCot(), dem60: { chan: 60, 'khach-la': 4, nghi: 6 }, nguong: o.nguong, canhBao: o.nguong.chan && 60 >= o.nguong.chan ? [{ muc: 'chan', so: 60, nguong: o.nguong.chan }] : [] }); }
  if (p === 'an-ninh/nguong' && m === 'PUT') { o.nguong = JSON.parse(r.request().postData()); o.gui.push(['nguong', o.nguong]); return tra(r, o.nguong); }
  if (p === 'an-ninh/dong') {
    o.dong.push(u.search);
    if (u.searchParams.get('truoc')) return tra(r, { ds: [dongSk(100), dongSk(101), dongSk(102)], tiep: null });
    if (u.searchParams.get('tb')) return tra(r, { ds: [dongSk(0)], tiep: null });
    return tra(r, { ds: Array.from({ length: 100 }, (_, i) => dongSk(i)), tiep: '2026-10-26 04:00:00|su-kien|401' });
  }
  if (p === 'chan-ip' && m === 'GET') return tra(r, [{ ma: 3, cidr: '192.0.2.0/24', quocGia: null, hetHan: '2099-01-01 00:00:00', lyDo: 'thử', boi: 'qt@xa.vn', taoLuc: '2026-10-25 08:00:00' }]);
  if (p === 'chan-ip/3' && m === 'PUT') { o.gui.push(['han', JSON.parse(r.request().postData())]); return tra(r, { ma: 3, gio: 48 }); }
  if (p === 'tai-khoan') return tra(r, [
    { email: 'qt@xa.vn', vaiTro: ['quan-tri'], chuSoHuu: true, lanDau: '2026-10-01 01:00:00', lanCuoi: '2026-10-26 05:00:00', soNgay: 9, soIp: 2, ipCuoi: '198.51.100.1', quocGiaCuoi: 'VN', uaCuoi: 'Chrome', soThaoTac: 40, thaoTacCuoi: '2026-10-26 05:00:00' },
    { email: 'gs@xa.vn', vaiTro: ['giam-sat'], chuSoHuu: false, lanDau: '2026-10-20 01:00:00', lanCuoi: '2026-10-25 05:00:00', soNgay: 3, soIp: 1, ipCuoi: '198.51.100.9', quocGiaCuoi: 'VN', uaCuoi: 'Firefox', soThaoTac: 2, thaoTacCuoi: '2026-10-25 04:00:00' },
  ]);
  if (p === 'tai-khoan/gs@xa.vn') return tra(r, { email: 'gs@xa.vn', dangNhap: [{ ip: '198.51.100.9', quocGia: 'VN', ua: 'Firefox', ngay: '2026-10-25', luc: '2026-10-25 01:00:00', lanCuoi: '2026-10-25 05:00:00', soLan: 7 }], thaoTac: [{ luc: '2026-10-25 04:00:00', hanhDong: 'khoa-thiet-bi', doiTuong: TB, chiTiet: '{"gio":6}' }] });
  if (p === 'nguoi-dung/gs@xa.vn' && m === 'PUT') { o.gui.push(['vai-tro', JSON.parse(r.request().postData())]); return tra(r, { email: 'gs@xa.vn', vaiTro: [] }); }
  if (p === 'cau-hinh/bao-mat') return tra(r, {});
  return tra(r, { status: 'error', message: 'không có' }, 404);
}]];

export const nhom = {
  async 'quan-tri'() {
    console.log('STUDIO - THẺ AN NINH + TÀI KHOẢN (Quản trị)');
    const o = { vaiTro: 'quan-tri', nguong: { nghi: 30, 'khach-la': 20, chan: 50 }, gui: [], dong: [], goiTk: 0 };
    const p = await moi('/quan-tri.html#an-ninh', { choGame: false, khung: { width: 1280, height: 900 }, tuyen: TUYEN(o) });
    await p.waitForSelector('text=Nhật ký an ninh', { timeout: 120000 });
    await p.waitForSelector('.canh-bao.do:not([hidden])', { timeout: 30000 });
    const bn = await p.textContent('.canh-bao.do');
    kiem(bn.includes('Bị chặn 60 sự kiện (ngưỡng 50)'), 'banner đỏ đầu studio khi vượt ngưỡng', bn);
    kiem(await p.textContent('#the button[data-ma="an-ninh"]') === 'An ninh (60)', 'đếm trên thẻ An ninh');
    const rect = await p.locator('svg.bieu-do rect').count();
    kiem(rect > 168 && await p.locator('svg.bieu-do line.vach').count() === 7, 'biểu đồ SVG: khối xếp chồng + 7 vạch ngày', `${rect} khối`);
    await p.waitForFunction(() => document.querySelectorAll('main tbody tr').length >= 100, null, { timeout: 30000 });
    kiem(await p.locator('td:has-text("Mở công cụ lập trình (DevTools)")').count() === 25 && await p.locator('td:has-text("UA công cụ dòng lệnh")').count() > 0, 'dòng sự kiện: nhãn tiếng Việt theo nguồn');
    await p.click('button:has-text("Xem cũ hơn")');
    await p.waitForSelector('text=Hết (giữ 90 ngày)', { timeout: 30000 });
    kiem(o.dong.at(-1).includes('truoc=2026-10-26+04%3A00%3A00%7Csu-kien%7C401'), '"Xem cũ hơn" gửi con trỏ ?truoc=', o.dong.at(-1));
    await p.locator(`button.ma-ngan:has-text("${TB.slice(0, 8)}")`).first().click();
    await p.waitForFunction(() => document.querySelectorAll('main .bang-cuon')[0]?.querySelectorAll('tbody tr').length === 1, null, { timeout: 30000 });
    kiem(o.dong.at(-1).includes(`tb=${TB}`) && await p.inputValue('input[aria-label="Lọc thiết bị"]') === TB, 'bấm mã thiết bị -> lọc ?tb= phía máy chủ');
    await p.click('button:has-text("Bỏ lọc")');
    const n0 = o.dong.length;
    await p.locator('label.chip:has-text("Đăng nhập studio") input').uncheck();
    await cho(() => o.dong.length > n0);
    kiem(o.dong.at(-1).includes('nguon=su-kien%2Ctin-hieu%2Cthao-tac'), 'bỏ chip nguồn -> ?nguon= không có dang-nhap', o.dong.at(-1));
    await p.locator('main tr:has-text("203.0.113.2 /") button:has-text("Chặn IP này")').first().click();
    kiem(await p.inputValue('input[aria-label="IP, mạng hoặc quốc gia cần chặn"]') === '203.0.113.2', '"Chặn IP này" điền ô chặn');
    if (ANH) await p.screenshot({ path: `${ANH}/dot-q2-an-ninh.png`, fullPage: true }).catch(() => null);
    // Ngưỡng: nâng chặn lên 100 -> PUT + banner tắt (thống kê gọi lại).
    await p.fill('input[aria-label="Ngưỡng Bị chặn"]', '100');
    await p.click('button:has-text("Lưu ngưỡng")');
    await p.waitForSelector('.canh-bao.do', { state: 'hidden', timeout: 30000 });
    kiem(JSON.stringify(o.gui.find((g) => g[0] === 'nguong')?.[1]) === JSON.stringify({ chan: 100, 'khach-la': 20, nghi: 30 }), 'lưu ngưỡng gửi đúng thân, banner tắt', JSON.stringify(o.gui));
    kiem(await p.textContent('#the button[data-ma="an-ninh"]') === 'An ninh', 'hết cảnh báo -> thẻ không còn đếm');
    // Sửa hạn chặn.
    await p.locator('tr:has-text("192.0.2.0/24") button:has-text("Sửa hạn")').click();
    await p.fill('#hop input[name="gio"]', '48');
    await p.click('#hop-luu');
    await p.waitForSelector('text=Đã sửa hạn CB-3', { timeout: 30000 });
    kiem(o.gui.find((g) => g[0] === 'han')?.[1].gio === 48, 'sửa hạn chặn -> PUT chan-ip/3 {gio: 48}');
    // Tài khoản studio.
    await p.click('#the button[data-ma="tai-khoan"]');
    await p.waitForSelector('text=Tài khoản studio', { timeout: 30000 });
    await p.waitForSelector('td:has-text("gs@xa.vn")', { timeout: 30000 });
    kiem(await p.locator('tr:has-text("qt@xa.vn") button:has-text("Thu hồi vai trò")').count() === 0, 'chính mình / chủ sở hữu: không có nút thu hồi');
    await p.locator('tr:has-text("gs@xa.vn") button:has-text("Chi tiết")').click();
    await p.waitForSelector('text=Tài khoản: gs@xa.vn', { timeout: 30000 });
    kiem(await p.locator('.chi-tiet-nc td:has-text("khoa-thiet-bi")').count() === 1 && await p.locator('.chi-tiet-nc td:has-text("198.51.100.9 / VN")').count() === 1, 'chi tiết: đăng nhập + thao tác');
    await p.locator('tr:has-text("gs@xa.vn") button:has-text("Thu hồi vai trò")').click();
    await p.click('#hop-luu');
    await cho(() => o.gui.some((g) => g[0] === 'vai-tro'));
    kiem(JSON.stringify(o.gui.find((g) => g[0] === 'vai-tro')?.[1]) === '{"vaiTro":[]}', 'thu hồi -> PUT nguoi-dung/gs@xa.vn {vaiTro: []}');
    if (ANH) await p.screenshot({ path: `${ANH}/dot-q2-tai-khoan.png`, fullPage: true }).catch(() => null);
    await p.context().close();
  },

  async 'giam-sat'() {
    console.log('STUDIO - THẺ AN NINH (Giám sát)');
    const o = { vaiTro: 'giam-sat', nguong: { nghi: 30, 'khach-la': 20, chan: 50 }, gui: [], dong: [], goiTk: 0 };
    const p = await moi('/quan-tri.html#an-ninh', { choGame: false, khung: { width: 1280, height: 900 }, tuyen: TUYEN(o) });
    await p.waitForSelector('text=Nhật ký an ninh', { timeout: 120000 });
    kiem(await p.locator('label.chip:has-text("Đăng nhập studio")').count() === 0, 'không có chip "Đăng nhập studio"');
    kiem(await p.locator('#the button[data-ma="tai-khoan"]').count() === 0, 'không có thẻ Tài khoản studio');
    kiem(await p.locator('input[aria-label="Ngưỡng Bị chặn"]').isDisabled() && await p.locator('button:has-text("Lưu ngưỡng")').count() === 0, 'ô ngưỡng khóa, không có nút lưu');
    kiem(await p.locator('button:has-text("Chặn IP này")').count() === 0, 'không có nút chặn IP');
    await p.context().close();
  },
};

await chay(nhom);
