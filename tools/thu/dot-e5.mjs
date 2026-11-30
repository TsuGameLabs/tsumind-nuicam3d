/**
 * E5 - THẢ NƯỚC THEO MỰC + SO SÁNH HAI PHIÊN BẢN (studio, API giả lập). Cách chạy: đầu tệp `chung.mjs`.
 * Kiểm: (1) bảng Địa hình có khối "Thả nước theo mực"; độ sâu lớn -> báo TRÀN và KHÔNG tạo vùng nửa vời; độ sâu nhỏ -> lời báo và
 * số vùng `mat-nuoc` tạo ra PHẢI khớp nhau. (2) bảng Phiên bản: tích HAI bản bất kỳ -> so trực tiếp, đếm đúng thêm / sửa / xóa và
 * mở được TRƯỚC / SAU theo từng trường.
 * Con số chính xác của thuật toán lan nước đã có vitest `e5-phien-ban-nuoc.test.ts` - ở đây chỉ kiểm nối dây trong studio thật.
 */
import { chay, kiem, moi } from './chung.mjs';

const nha = (id, cao, ten) => ({ loai: 'them-nha', id, kieuNha: 'nha', cao, vong: [[0, 0], [10, 0], [10, 10], [0, 10]], ...(ten ? { ten } : {}) });
const BAN = {
  bamA: { bam: 'a'.repeat(32), so: 1, luc: '2026-11-01 08:00:00', nguoi: 'a@xa.vn', ghiChu: 'Bản đầu', moiNhat: 0, co: 100 },
  bamB: { bam: 'b'.repeat(32), so: 2, luc: '2026-11-20 09:00:00', nguoi: 'b@xa.vn', ghiChu: 'Nâng nhà', moiNhat: 1, co: 120 },
};
const PATCH = { [BAN.bamA.bam]: [nha('nha-1', 6, 'Nhà A')], [BAN.bamB.bam]: [nha('nha-1', 9, 'Nhà A'), nha('nha-2', 4)] };

const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 900 }, choGame: false });
  await p.route('**/api/studio/**', (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'], phamVi: null });
    if (u.endsWith('/the-gioi')) return ok([BAN.bamB, BAN.bamA]);
    const m = /\/the-gioi\/([0-9a-f]{32})$/.exec(u);
    if (m) return ok({ bam: m[1], moiNhat: m[1] === BAN.bamB.bam, patch: PATCH[m[1]] });
    if (/\/(dia-danh|don-vi|gui-duyet|tai-nguyen|luoc-do-diem|hien-dien)$/.test(u)) return ok([]);
    return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  await p.route('**/api/the-gioi', (r) => r.fulfill({ status: 404, body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};

/** Đặt giá trị ô số theo nhãn trong bảng trái. */
const datSo = (p, nhan, gt) => p.evaluate(([n, v]) => {
  const l = [...document.querySelectorAll('#bang-trai label')].find((e) => e.textContent.trim().startsWith(n));
  const i = l?.querySelector('input[type=number]');
  if (!i) return false;
  i.value = String(v); i.dispatchEvent(new Event('change', { bubbles: true })); i.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}, [nhan, gt]);
const soMatNuoc = (p) => p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'vung' && t.kieu === 'mat-nuoc').length);
const chuBao = (p) => p.evaluate(() => [...document.querySelectorAll('#bang-trai .o')].map((e) => e.textContent).find((x) => x.includes('Thả nước theo mực')) ?? '');

await chay({
  async thaNuoc() {
    console.log('THẢ NƯỚC THEO MỰC (bảng Địa hình)');
    const p = await moStudio();
    await p.keyboard.press('6');
    await p.waitForSelector('#bang-trai h3:has-text("Thả nước theo mực")', { timeout: 30000 });
    kiem(true, 'bảng Địa hình có khối "Thả nước theo mực"');

    kiem(await datSo(p, 'Độ sâu ở tâm khung nhìn', 50), 'đặt độ sâu 50 m');
    await p.click('#bang-trai button:has-text("Thả nước")');
    await p.waitForTimeout(1500);
    const chuTran = await chuBao(p);
    kiem(/TRÀN (tới biên bản đồ|quá hạn vùng ngập)/.test(chuTran), 'độ sâu 50 m -> báo TRÀN kèm nguyên nhân', chuTran.slice(-120));
    kiem(await soMatNuoc(p) === 0, 'tràn thì KHÔNG tạo vùng mặt nước nửa vời');

    kiem(await datSo(p, 'Độ sâu ở tâm khung nhìn', 0.5), 'đặt độ sâu 0,5 m');
    await p.click('#bang-trai button:has-text("Xem trước")');
    await p.waitForTimeout(1200);
    const xem = await chuBao(p);
    kiem(/Ngập \d+ mắt lưới|Không ngập được/.test(xem), 'xem trước báo số mắt ngập hoặc nêu lý do không ngập', xem.slice(-140));
    await p.click('#bang-trai button:has-text("Thả nước")');
    await p.waitForTimeout(1500);
    const sau = await chuBao(p);
    const so = await soMatNuoc(p);
    const tran = /TRÀN/.test(sau) || /Không ngập được/.test(sau);
    kiem(tran ? so === 0 : so === 1, 'lời báo và số vùng tạo ra khớp nhau (tràn / không ngập -> 0, ngập được -> đúng 1)', `${tran ? 'tràn/không ngập' : 'ngập'} -> ${so} vùng`);
    if (!tran) {
      const v = await p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'vung' && t.kieu === 'mat-nuoc'));
      kiem(typeof v.muc === 'number' && v.vong.length >= 3, 'vùng mặt nước có mực nước và viền >= 3 đỉnh', JSON.stringify({ muc: v.muc, dinh: v.vong.length, lo: v.lo?.length ?? 0 }));
    }
  },

  async soSanhHaiBan() {
    console.log('SO SÁNH HAI PHIÊN BẢN + TRƯỚC / SAU THEO TRƯỜNG');
    const p = await moStudio();
    await p.click('[data-bang="phien-ban"]');
    await p.waitForSelector('#phai-than button:has-text("So sánh hai bản đã tích")', { timeout: 30000 });
    const nutHai = '#phai-than button:has-text("So sánh hai bản đã tích")';
    kiem(await p.isDisabled(nutHai), 'chưa tích đủ hai bản thì nút so sánh bị tắt');
    await p.click('#phai-than table tr:nth-child(1) input[type=checkbox]');
    await p.click('#phai-than table tr:nth-child(2) input[type=checkbox]');
    kiem(!(await p.isDisabled(nutHai)), 'tích hai bản -> nút bật');
    await p.click(nutHai);
    await p.waitForSelector('#phai-than h3:has-text("đối tượng đổi")', { timeout: 30000 });
    const tieuDe = await p.textContent('#phai-than h3:has-text("đối tượng đổi")');
    kiem(/#1 -> #2: 2 đối tượng đổi \(1 thêm, 1 sửa, 0 xóa\)/.test(tieuDe), 'tích bản mới trước vẫn so theo thứ tự thời gian #1 -> #2: 1 thêm + 1 sửa', tieuDe);

    await p.click('#phai-than details summary');
    // CHỈ details của mục "Sửa" (mục đầu danh sách); mục "Thêm" liệt kê mọi trường là đúng (trước = không có).
    const o = await p.evaluate(() => [...document.querySelector('#phai-than details').querySelectorAll('table tr')].slice(1).map((tr) => [...tr.children].map((td) => td.textContent)));
    kiem(o.some(([k, a, b]) => k === 'cao' && a === '6' && b === '9'), 'mở ra thấy TRƯỚC / SAU của trường "cao": 6 -> 9', JSON.stringify(o));
    kiem(o.map(([k]) => k).join(',') === 'cao', 'mục "Sửa" chỉ nêu TRƯỜNG đã đổi, không liệt kê trường giữ nguyên (vong, kieuNha...)', JSON.stringify(o.map((x) => x[0])));
  },
});
