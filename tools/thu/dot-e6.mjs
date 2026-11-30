/**
 * E6 - CHÍNH XÁC KIỂU AUTOCAD (studio, API giả lập). Cách chạy: đầu tệp `chung.mjs`.
 * Kiểm: (1) đang vẽ đường mà gõ SỐ / `@` thì mở Ô NHẬP SỐ ĐỘNG cạnh con trỏ (không đổi công cụ); `@50,0` và `30<90` đặt điểm
 * ĐÚNG toạ độ; chuỗi rác chỉ báo lỗi, không đặt điểm; Esc đóng ô mà KHÔNG hủy hình đang vẽ. (2) tuyến đã vẽ có nút "Chia đều"
 * chèn điểm chia mà giữ nguyên hai đầu.
 * Con số của bộ đọc và hàm chia đã có vitest `e6-hinh-hoc-cad.test.ts` - ở đây kiểm nối dây trong studio thật.
 */
import { chay, kiem, moi } from './chung.mjs';

const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 900 }, choGame: false });
  await p.route('**/api/studio/**', (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'], phamVi: null });
    if (/\/(dia-danh|don-vi|gui-duyet|tai-nguyen|luoc-do-diem|hien-dien|the-gioi)$/.test(u)) return ok([]);
    return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  await p.route('**/api/the-gioi', (r) => r.fulfill({ status: 404, body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};

const manHinh = (p, x, z) => p.evaluate(([x, z]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z) + 2, z); return r ? { x: r[0], y: r[1] } : null; }, [x, z]);
const dangVe = (p) => p.evaluate(() => window.__studio.e6().dangVe.map((q) => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]));
const coO = (p) => p.evaluate(() => window.__studio.e6().oNhap);
const datSo = (p, nhan, gt) => p.evaluate(([n, v]) => {
  const l = [...document.querySelectorAll('#bang-trai label')].find((e) => e.textContent.trim().startsWith(n));
  const i = l?.querySelector('input[type=number]');
  if (!i) return false;
  i.value = String(v); i.dispatchEvent(new Event('change', { bubbles: true })); i.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}, [nhan, gt]);

await chay({
  async nhapSoDong() {
    console.log('Ô NHẬP SỐ ĐỘNG + CHIA ĐỀU');
    const p = await moStudio();
    // __studio chưa phơi `dangVe` thì bài thử này vô nghĩa -> báo rõ thay vì đạt giả.
    const coDangVe = await p.evaluate(() => typeof window.__studio.e6 === 'function');
    kiem(coDangVe, '__studio.e6() phơi công cụ / điểm đang vẽ / ô nhập cho bài thử');
    if (!coDangVe) return;

    await p.keyboard.press('2');                       // công cụ Đường
    // Bấm ở TÂM KHUNG NHÌN (toạ độ 0,0 có thể nằm ngoài màn hình).
    const tam = await p.evaluate(() => { const t = window.__studio.quyDao.target; return [t.x, t.z]; });
    const s0 = await manHinh(p, tam[0], tam[1]);
    kiem(Boolean(s0), 'tâm khung nhìn có trên màn hình', JSON.stringify(tam));
    if (!s0) return;
    await p.mouse.click(s0.x, s0.y);
    await p.waitForTimeout(400);
    const d1 = await dangVe(p);
    kiem(d1 && d1.length === 1, 'bấm một điểm -> đang vẽ 1 điểm', JSON.stringify(d1));

    await p.keyboard.type('@50,0');
    kiem(await coO(p), 'gõ `@` khi đang vẽ -> MỞ ô nhập số động (không đổi công cụ)');
    kiem(await p.evaluate(() => window.__studio.e6().cc) === 'duong', 'công cụ vẫn là Đường (số không bị hiểu là lối tắt)');
    await p.keyboard.press('Enter');
    await p.waitForTimeout(400);
    const d2 = await dangVe(p);
    kiem(d2 && d2.length === 2 && Math.abs(d2[1][0] - (d1[0][0] + 50)) < 0.2 && Math.abs(d2[1][1] - d1[0][1]) < 0.2, '`@50,0` đặt điểm TƯƠNG ĐỐI đúng 50 m về phía đông', JSON.stringify(d2));
    kiem(await coO(p), 'ô vẫn mở để gõ tiếp đoạn sau (như dòng lệnh AutoCAD)');

    await p.keyboard.type('30<180');
    await p.keyboard.press('Enter');
    await p.waitForTimeout(400);
    const d3 = await dangVe(p);
    kiem(d3 && d3.length === 3 && Math.abs(d3[2][0] - d2[1][0]) < 0.2 && Math.abs(d3[2][1] - (d2[1][1] + 30)) < 0.2, '`30<180` đặt điểm CỰC đúng 30 m về phía nam', JSON.stringify(d3));

    await p.keyboard.type('abc');
    await p.keyboard.press('Enter');
    await p.waitForTimeout(400);
    const d4 = await dangVe(p);
    kiem(d4 && d4.length === 3, 'chuỗi rác KHÔNG đặt điểm', JSON.stringify(d4));
    kiem(await p.evaluate(() => document.querySelector('input.nhap-so-dong')?.classList.contains('loi')), 'ô đổi màu báo lỗi');

    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    kiem(!(await coO(p)), 'Esc ĐÓNG ô nhập');
    kiem((await dangVe(p))?.length === 3, 'Esc đóng ô KHÔNG hủy hình đang vẽ', JSON.stringify(await dangVe(p)));

    await p.keyboard.press('Enter');                   // xong tuyến
    await p.waitForTimeout(800);
    const duong = await p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'them-duong').at(-1));
    kiem(duong && duong.diem.length === 3, 'Enter xong tuyến -> đường mới 3 đỉnh', JSON.stringify(duong?.diem));
    kiem(!(await coO(p)), 'xong hình thì ô nhập tự đóng');

    // ---- Chia đều tuyến vừa vẽ (đang được chọn sau khi xong).
    await p.waitForSelector('#bang-trai button:has-text("Chia đều")', { timeout: 30000 });
    kiem(await datSo(p, 'Số phần', 4), 'đặt số phần = 4');
    await p.click('#bang-trai button:has-text("Chia đều")');
    await p.waitForTimeout(800);
    const sau = await p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'them-duong').at(-1));
    kiem(sau.diem.length > duong.diem.length, 'Chia đều CHÈN thêm đỉnh', `${duong.diem.length} -> ${sau.diem.length}`);
    const nhu = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.2;
    kiem(nhu(sau.diem[0], duong.diem[0]) && nhu(sau.diem[sau.diem.length - 1], duong.diem[duong.diem.length - 1]), 'hai đầu tuyến KHÔNG đổi (hình giữ nguyên)');
  },
});
