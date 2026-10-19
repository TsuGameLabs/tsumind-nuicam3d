/**
 * ĐỢT 9 Q9 - studio nền tảng (API studio giả lập). Cách chạy: đầu tệp `chung.mjs`. Kiểm: vẽ một đường -> chú giải "Nháp chưa gửi: 1"
 * (viền cam); máy chủ có bản chờ duyệt của mình chứa đúng thao tác đó -> "Đã gửi duyệt: 1" (xanh, mờ); hộp xuất bản có nút Gửi
 * duyệt; bảng Lịch sử quay về bước đầu; bắt lưới (X) + độ rộng bảng trái được nhớ; chỉ số FPS / tam giác / lượt vẽ; ở chế độ 3D
 * kéo đỉnh đường đổi được hình (Z8).
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

let choDuyet = null;
const moStudio = async (kho = {}) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', ...kho }, khung: { width: 1280, height: 800 }, choGame: false });
  await p.route('**/api/the-gioi', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"status":"error"}' }));
  await p.route('**/api/studio/**', (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'] });
    if (u.endsWith('/dia-danh') || u.endsWith('/don-vi')) return ok([]);
    if (u.endsWith('/gui-duyet')) return ok(choDuyet ? [{ id: 7, nguoi: 'thu@xa.vn', ghiChu: 'thử', guiLuc: '2026-10-19 10:00:00', trangThai: 'cho', xuLyBoi: null, lyDo: null, noiDung: JSON.stringify(choDuyet) }] : []);
    return r.fulfill({ status: 404, body: '{}' });
  });
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
const manHinh = (p, x, z) => p.evaluate(([x, z]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z) + 2, z); return r ? { x: r[0], y: r[1] } : null; }, [x, z]);
const choYen = (p) => p.waitForTimeout(2500);

await chay({
  async trangThai() {
    console.log('TRẠNG THÁI NHÁP / CHỜ DUYỆT + LỊCH SỬ + BẮT LƯỚI + 3D');
    const p = await moStudio();
    await p.keyboard.press('d'); await choYen(p);
    // Vẽ một đường mới 3 điểm quanh tâm màn hình.
    await p.keyboard.press('2');
    const tam = await p.evaluate(() => [window.__studio.quyDao.target.x, window.__studio.quyDao.target.z]);
    for (const [dx, dz] of [[-30, 0], [0, 10], [30, 0]]) { const s = await manHinh(p, tam[0] + dx, tam[1] + dz); await p.mouse.click(s.x, s.y); await p.waitForTimeout(300); }
    await p.keyboard.press('Enter');
    await p.waitForTimeout(800);
    const op = await p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'them-duong').at(-1));
    kiem(Boolean(op), 'vẽ được một đường mới', JSON.stringify(op?.diem?.length));
    const cg = await p.textContent('#chu-giai-tt');
    kiem(/Nháp chưa gửi: 1/.test(cg), 'chú giải: 1 thay đổi NHÁP chưa gửi (viền cam)', cg);
    // Z8: ở 3D kéo đỉnh giữa của đường đi 15 m.
    await p.keyboard.press('v');
    const s0 = await manHinh(p, op.diem[1][0], op.diem[1][1]);
    await p.mouse.click(s0.x, s0.y); await p.waitForTimeout(600);
    const s1 = await manHinh(p, op.diem[1][0], op.diem[1][1] + 15);
    await p.mouse.move(s0.x, s0.y); await p.mouse.down(); await p.mouse.move((s0.x + s1.x) / 2, (s0.y + s1.y) / 2, { steps: 4 }); await p.mouse.move(s1.x, s1.y, { steps: 4 }); await p.mouse.up();
    await p.waitForTimeout(800);
    const sau = await p.evaluate((id) => window.__studio.ds().find((t) => t.id === id)?.diem, op.id);
    kiem(sau && Math.hypot(sau[1][0] - op.diem[1][0], sau[1][1] - op.diem[1][1]) > 5, 'chế độ 3D: kéo đỉnh đường đổi được hình (Z8)', JSON.stringify(sau?.[1]));
    // Lịch sử: quay về lúc mở studio.
    await p.keyboard.press('h');
    await p.waitForSelector('#phai-than ol li');
    const soBuoc = await p.$$eval('#phai-than ol li', (l) => l.length);
    kiem(soBuoc >= 3, 'bảng Lịch sử liệt kê các bước', `${soBuoc} bước`);
    await p.click('#phai-than ol li:last-child button');
    kiem(await p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'them-duong').length === 0), 'bấm bước đầu: quay về lúc mở (không còn đường mới)');
    // Bắt lưới + bảng trái.
    await p.keyboard.press('Escape');
    await p.keyboard.press('x');
    kiem(await p.evaluate(() => localStorage.getItem('ban-do-3d.studio-bat-luoi') === '1'), 'phím X bật bắt lưới (nhớ)');
    const tay = await p.$('#trai .keo-rong');
    const bb = await tay.boundingBox();
    await p.mouse.move(bb.x + 2, bb.y + 200); await p.mouse.down(); await p.mouse.move(bb.x + 120, bb.y + 200, { steps: 4 }); await p.mouse.up();
    const rong = await p.evaluate(() => Number(localStorage.getItem('ban-do-3d.studio-rong-trai')));
    kiem(rong > bb.x + 60, 'kéo đổi rộng bảng trái (nhớ)', `${Math.round(rong)} px`);
    await p.waitForFunction(() => /FPS/.test(document.querySelector('#chi-so').textContent), null, { timeout: 30000 }).catch(() => null);
    kiem(/FPS · \d+k tam giác · \d+ lượt vẽ/.test(await p.textContent('#chi-so')), 'chỉ số FPS / tam giác / lượt vẽ', await p.textContent('#chi-so'));
    await p.context().close();
    // Bản chờ duyệt của mình có đúng thao tác -> "Đã gửi duyệt".
    choDuyet = { v: 1, o: { '0_0': [op] } };
    const q = await moStudio({ 'ban-do-3d.studio-nhap': JSON.stringify(choDuyet) });
    await q.waitForTimeout(1500);
    const cg2 = await q.textContent('#chu-giai-tt');
    kiem(/Đã gửi duyệt: 1/.test(cg2), 'thao tác đã gửi duyệt hiện trạng thái "Đã gửi duyệt" (xanh, mờ)', cg2);
    await q.keyboard.press('Control+s');
    await q.waitForSelector('#hop-xuat-ban[open]', { timeout: 10000 }).catch(() => null);
    kiem(await q.evaluate(() => !document.querySelector('#xb-gui-duyet').hidden), 'hộp xuất bản có nút Gửi duyệt');
    if (ANH) await q.screenshot({ path: `${ANH}/dot9-q9.png`, timeout: 180000 }).catch(() => null);
    await q.context().close();
  },
});
