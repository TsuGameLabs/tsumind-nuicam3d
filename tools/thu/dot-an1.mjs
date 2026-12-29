/**
 * AN1 (27/10/2026) - AN NINH: NỀN TẢNG API. Cách chạy: đầu `chung.mjs` (cần dev server :3010). Máy dev không có Worker: giả lập ĐÚNG hợp
 * đồng của `workers/api/src/studio.ts` sau AN1 (Origin + X-Studio-Csrf, 403 code csrf / nguon, 429 Retry-After, kiem-toan). Kiểm Worker thật
 * (HMAC, trần theo email + IP, RBAC, trigger chỉ-thêm) ở vitest `an1-nen-tang-api.test.ts` trên SQLite đủ migration 0022.
 *   csrf      - mọi lượt GHI mang X-Studio-Csrf lấy từ /toi + Origin của trang; phiên đổi (403 csrf) -> lấy mã mới, thử lại MỘT lần;
 *               429 hiện thông điệp máy chủ (không treo)
 *   kiem-toan - /an-ninh/kiem-toan mở đúng thẻ con; bảng kiểm toán Quản trị thấy cột IP; lọc gửi ?email= &hanhDong=
 *   quyen     - vai trò an-ninh-xem: có thẻ An ninh, không ô chặn, ô ngưỡng khoá, bảng kiểm toán KHÔNG có cột IP;
 *               an-ninh-chan: có ô chặn, ngưỡng khoá; an-ninh-nguong: lưu ngưỡng được, không ô chặn
 *   bien      - (mạng) production: /api/studio/toi không có phiên Access KHÔNG bao giờ 200 (Access chặn ở biên); bỏ qua khi không có mạng
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const tra = (r, data, status = 200, them = {}) => r.fulfill({ status, contentType: 'application/json', headers: them, body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const cho = async (dk) => { for (let i = 0; i < 120 && !dk(); i += 1) await new Promise((x) => setTimeout(x, 250)); };
const gioCot = () => {
  const gio = Math.floor(Date.now() / 3_600_000) * 3_600_000;
  return Array.from({ length: 168 }, (_, i) => ({ gio: new Date(gio - (167 - i) * 3_600_000).toISOString().slice(0, 13).replace('T', ' '), so: { 'thong-tin': 0, nghi: 0, 'khach-la': 0, chan: 0 } }));
};
const KT = [
  { id: 9, luc: '2026-10-27 08:00:00', email: 'qt@xa.vn', hanhDong: 'chan-ip', doiTuong: '203.0.113.9', truoc: null, sau: '{"ma":4,"gio":24}', ip: '198.51.100.1', ua: 'Chrome thu' },
  { id: 8, luc: '2026-10-27 07:00:00', email: 'qt@xa.vn', hanhDong: 'sua-nguong-an-ninh', doiTuong: 'nguong_an_ninh', truoc: '{"chan":50}', sau: '{"chan":60}', ip: '198.51.100.1', ua: 'Chrome thu' },
];

const TUYEN = (o) => [[/\/api\/studio\//, (r) => {
  const q = r.request(); const u = new URL(q.url()); const p = decodeURIComponent(u.pathname.slice('/api/studio/'.length)); const m = q.method();
  if (p === 'toi') { o.soToi += 1; return tra(r, { email: 'qt@xa.vn', vaiTro: [o.vaiTro], chuSoHuu: o.vaiTro === 'quan-tri', phamVi: null, csrf: o.ma }); }
  if (m !== 'GET') {
    const h = q.headers();
    o.ghi.push({ p, m, csrf: h['x-studio-csrf'], origin: h.origin, xStudio: h['x-studio'] });
    if (h['x-studio-csrf'] !== o.ma) return tra(r, { status: 'error', code: 'csrf', message: 'Phiên làm việc đã đổi - tải lại trang rồi thử lại.' }, 403);
    if (o.qua429) return tra(r, { status: 'error', code: 'qua-nhanh', message: 'Quá nhiều yêu cầu tới khu vực An ninh - đợi một chút rồi thử lại.' }, 429, { 'retry-after': '30' });
  }
  if (p === 'an-ninh/thong-ke') return tra(r, { cot: gioCot(), dem60: {}, nguong: o.nguong, canhBao: [] });
  if (p === 'an-ninh/nguong' && m === 'PUT') { o.nguong = JSON.parse(q.postData()); return tra(r, o.nguong); }
  if (p === 'an-ninh/dong') return tra(r, { ds: [], tiep: null });
  if (p === 'chan-ip' && m === 'GET') return tra(r, []);
  if (p === 'chan-ip/xem') return tra(r, { muc: '203.0.113.9/32', soPhien: 0, soThietBi: 0 });
  if (p === 'chan-ip' && m === 'POST') return tra(r, { ma: 4, cidr: '203.0.113.9', quocGia: null, gio: 24 }, 201);
  if (p === 'kiem-toan') {
    o.kt.push(u.search);
    const an = o.vaiTro !== 'quan-tri';
    return tra(r, { ds: KT.map((d) => (an ? { ...d, ip: null, ua: null } : d)), tiep: null });
  }
  if (p === 'cau-hinh/bao-mat') return tra(r, {});
  if (p === 'truy-vet') return tra(r, { ma: 'MA', tuDong: false }, 201);
  return tra(r, { status: 'error', code: 'khong-tim-thay', message: 'không có' }, 404);
}]];
const trangThai = (vaiTro) => ({ vaiTro, ma: 'MA-1', nguong: { nghi: 30, 'khach-la': 20, chan: 50 }, ghi: [], kt: [], soToi: 0, qua429: false });
const mo = async (o, duong = '/an-ninh') => {
  const p = await moi(duong, { choGame: false, khung: { width: 1280, height: 900 }, tuyen: TUYEN(o) });
  await p.waitForSelector('text=Nhật ký kiểm toán', { timeout: 120000 });
  return p;
};

export const nhom = {
  async csrf() {
    console.log('STUDIO - X-Studio-Csrf + Origin (Quản trị)');
    const o = trangThai('quan-tri');
    const p = await mo(o);
    await p.fill('input[aria-label="Ngưỡng Bị chặn"]', '70');
    await p.click('button:has-text("Lưu ngưỡng")');
    await cho(() => o.ghi.length >= 1);
    const g0 = o.ghi[0];
    kiem(g0?.csrf === 'MA-1' && g0?.xStudio === '1' && /^http:\/\/localhost:\d+$/.test(g0?.origin ?? ''), 'lượt ghi mang X-Studio-Csrf từ /toi + Origin của trang', JSON.stringify(g0));
    await p.waitForSelector('text=Đã lưu.', { timeout: 30000 });
    // Phiên Access đổi: Worker đổi mã -> lượt ghi kế bị 403 csrf -> trang lấy mã mới rồi thử lại đúng một lần.
    o.ma = 'MA-2';
    const n = o.ghi.length; const t0 = o.soToi;
    await p.fill('input[aria-label="Ngưỡng Bị chặn"]', '80');
    await p.click('button:has-text("Lưu ngưỡng")');
    await cho(() => o.ghi.length >= n + 2);
    await p.waitForTimeout(500);
    kiem(o.ghi.length === n + 2 && o.ghi[n].csrf === 'MA-1' && o.ghi[n + 1].csrf === 'MA-2' && o.soToi === t0 + 1 && o.nguong.chan === 80, '403 csrf -> /toi lấy mã mới -> thử lại MỘT lần, lưu được', JSON.stringify(o.ghi.slice(n)));
    // Trần tần suất: 429 hiện thông điệp máy chủ.
    o.qua429 = true;
    await p.fill('input[aria-label="Ngưỡng Bị chặn"]', '90');
    await p.click('button:has-text("Lưu ngưỡng")');
    await p.waitForSelector('text=Quá nhiều yêu cầu tới khu vực An ninh', { timeout: 30000 });
    kiem(true, '429 -> hiện thông điệp "Quá nhiều yêu cầu..." (không treo)');
    await p.context().close();
  },
  async 'kiem-toan'() {
    console.log('STUDIO - THẺ CON KIỂM TOÁN (Quản trị)');
    const o = trangThai('quan-tri');
    const p = await mo(o, '/an-ninh/kiem-toan');
    kiem(await p.title().then((t) => t.includes('Kiểm toán')), 'tiêu đề trang theo thẻ con Kiểm toán', await p.title());
    kiem(await p.locator('nav.the-con a[aria-current="page"]').textContent() === 'Kiểm toán', 'thẻ con Kiểm toán được đánh dấu');
    await p.waitForSelector('#an-ninh-kiem-toan td:has-text("198.51.100.1")', { timeout: 30000 });
    kiem(await p.locator('#an-ninh-kiem-toan th:has-text("IP")').count() === 1 && await p.locator('#an-ninh-kiem-toan td:has-text("Đổi ngưỡng")').count() === 1, 'Quản trị thấy cột IP; nhãn hành động tiếng Việt');
    kiem(await p.locator('#an-ninh-kiem-toan button:has-text("Xóa"), #an-ninh-kiem-toan button:has-text("Sửa")').count() === 0, 'không có nút sửa / xoá trong kiểm toán');
    await p.fill('input[aria-label="Lọc kiểm toán theo email"]', 'qt@xa.vn');
    await p.selectOption('select[aria-label="Lọc kiểm toán theo hành động"]', 'chan-ip');
    const n = o.kt.length;
    await p.click('#an-ninh-kiem-toan button:has-text("Lọc")');
    await cho(() => o.kt.length > n);
    kiem(o.kt.at(-1) === '?email=qt%40xa.vn&hanhDong=chan-ip', 'lọc gửi ?email=&hanhDong=', o.kt.at(-1));
    if (ANH) await p.screenshot({ path: `${ANH}/dot-an1-kiem-toan.png`, fullPage: true }).catch(() => null);
    await p.context().close();
  },
  async quyen() {
    console.log('STUDIO - QUYỀN AN NINH TÁCH (Xem / Chặn / Đổi ngưỡng)');
    for (const [vaiTro, chan, nguong] of [['an-ninh-xem', false, false], ['an-ninh-chan', true, false], ['an-ninh-nguong', false, true]]) {
      const o = trangThai(vaiTro);
      const p = await mo(o);
      await p.waitForSelector('#an-ninh-kiem-toan tbody tr', { timeout: 30000 });
      const coChan = await p.locator('input[aria-label="IP, mạng hoặc quốc gia cần chặn"]').count() === 1;
      const coLuu = await p.locator('button:has-text("Lưu ngưỡng")').count() === 1;
      const khoa = await p.locator('input[aria-label="Ngưỡng Bị chặn"]').isDisabled();
      const ip = await p.locator('#an-ninh-kiem-toan th:has-text("IP")').count();
      kiem(coChan === chan && coLuu === nguong && khoa === !nguong && ip === 0, `${vaiTro}: ô chặn ${chan ? 'có' : 'không'}, lưu ngưỡng ${nguong ? 'có' : 'không'}, không cột IP`, JSON.stringify({ coChan, coLuu, khoa, ip }));
      await p.context().close();
    }
  },
  async bien() {
    console.log('PRODUCTION - Access chặn ở biên');
    try {
      const r = await fetch('https://studio-nuicam3d.tsumind.com/api/studio/toi', { redirect: 'manual', signal: AbortSignal.timeout(15000) });
      kiem(r.status !== 200, 'GET /api/studio/toi không phiên Access -> không phải 200', String(r.status));
      const g = await fetch('https://studio-nuicam3d.tsumind.com/api/studio/chan-ip', { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/json', 'x-studio': '1', origin: 'https://evil.vn' }, body: '{"muc":"1.2.3.4"}', signal: AbortSignal.timeout(15000) });
      kiem(g.status !== 200 && g.status !== 201, 'POST chặn IP từ nguồn lạ không phiên -> bị từ chối', String(g.status));
    } catch (e) { console.log(`  - bỏ qua (không có mạng: ${e.message})`); }
  },
};

await chay(nhom);
