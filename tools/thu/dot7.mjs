/**
 * ĐỢT 7 - công cụ đường + khuôn viên: nối đường mới vào THÂN đường có sẵn (chèn đỉnh = nút giao), mặt cắt lấy theo đường gốc, hai làn
 * xe máy song song, nhấp đúp thêm / xoá đỉnh, mặt cắt ngang, biên tập khuôn viên (dời bộ phận, ẩn cây), trò chơi chạy được gói nháp.
 *   npm run dev   +   CHROME=~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome node tools/thu/dot7.mjs [duong|khuon-vien|tro-choi]
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 800 }, choGame: false });
  await p.route('**/api/the-gioi', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"status":"error"}' }));
  await p.route('**/api/studio/**', (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'] });
    if (u.endsWith('/dia-danh')) return ok([]);
    if (u.endsWith('/don-vi')) return ok([{ ma: 'dv-2', ten: 'Đảng ủy - HĐND - UBND - UBMTTQVN xã Núi Cấm', loai: 'Cơ quan', kieu: 'tru-so', diaChi: null, gioLamViec: null, viDo: 10.48279, kinhDo: 105.02383, moTa: null, sdt: null, hienThi: 1, thuTu: 0, nhanSu: [] }]);
    return r.fulfill({ status: 404, body: '{}' });
  });
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
const choYen = async (p) => {
  // Ba lần đọc liên tiếp KHÔNG đổi, cách 700 ms: máy 1-3 khung/giây có thể giữ nguyên một khung qua 400 ms dù camera còn đang bay.
  let truoc = ''; let giong = 0;
  for (let i = 0; i < 90 && giong < 3; i += 1) {
    await p.waitForTimeout(700);
    const v = await p.evaluate(() => { const s = window.__studio; return [s.may.position.x, s.may.position.y, s.may.position.z, s.quyDao.target.x, s.quyDao.target.z].map((x) => x.toFixed(2)).join(); });
    giong = v === truoc ? giong + 1 : 0;
    truoc = v;
  }
};
/** Toạ độ màn hình của điểm cảnh (x, z). */
const manHinh = (p, x, z) => p.evaluate(([x, z]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z) + 2, z); return r ? { x: r[0], y: r[1] } : null; }, [x, z]);

await chay({
  async duong() {
    console.log('ĐƯỜNG: nối vào thân đường, mặt cắt theo gốc, làn xe máy, nhấp đúp, mặt cắt ngang');
    const p = await moStudio();
    // Một đường tỉnh dài (có vỉa hè mặc định 2,5 m) làm đường gốc.
    const goc = await p.evaluate(() => { const g = window.__studio.duongHien().filter((x) => x.d.cap === 'secondary' && x.d.diem.length >= 2).map((x) => ({ id: x.id, ten: x.d.ten, diem: x.d.diem })).sort((a, b) => b.diem.length - a.diem.length)[0]; return g; });
    const [a, b] = [goc.diem[0], goc.diem[1]];
    const giua = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
    await p.keyboard.press('d'); await choYen(p);
    await p.evaluate(([x, z]) => window.__studio.kn.bayToi(x, z, 160), giua); await choYen(p);
    await p.keyboard.press('2');
    const s0 = await manHinh(p, giua[0] + n[0] * 0.8, giua[1] + n[1] * 0.8); // lệch 0,8 m khỏi tim: phải BẮT vào thân đường
    const s1 = await manHinh(p, giua[0] + n[0] * 45, giua[1] + n[1] * 45);
    await p.mouse.move(s0.x, s0.y); await p.waitForTimeout(500);
    await p.mouse.click(s0.x, s0.y); await p.waitForTimeout(300);
    await p.mouse.click(s1.x, s1.y); await p.waitForTimeout(300);
    await p.keyboard.press('Enter'); await p.waitForTimeout(900);
    let ds = await p.evaluate(() => window.__studio.ds());
    const moi1 = ds.find((t) => t.loai === 'them-duong');
    const cd = ds.find((t) => t.loai === 'chen-dinh');
    kiem(Boolean(moi1), 'vẽ được đường mới');
    kiem(cd && cd.duong === goc.id, 'bắt vào THÂN đường gốc -> thao tác chen-dinh (nút giao thật)', cd ? `${cd.diem}` : 'không có');
    kiem(cd && moi1 && cd.diem[0] === moi1.diem[0][0] && cd.diem[1] === moi1.diem[0][1], 'điểm đầu đường mới TRÙNG đỉnh chèn');
    kiem(moi1?.viaHe === 2.5, 'mặt cắt lấy theo đường gốc (vỉa hè 2,5 m)', String(moi1?.viaHe));
    const hien = await p.evaluate((id) => window.__studio.duongHien().find((x) => x.id === id).d.diem.length, goc.id);
    kiem(hien === goc.diem.length + 1, 'đường gốc có thêm một đỉnh', `${goc.diem.length} -> ${hien}`);
    // Nhấp đúp lên cạnh đường mới: thêm đỉnh; nhấp đúp lên đỉnh đó: xoá.
    await p.evaluate((id) => window.__studio.datChon({ kieu: 'tao', id }), moi1.id); await p.waitForTimeout(300);
    const m = await manHinh(p, giua[0] + n[0] * 25, giua[1] + n[1] * 25);
    await p.mouse.dblclick(m.x, m.y); await p.waitForTimeout(700);
    let soDinh = await p.evaluate((id) => window.__studio.ds().find((t) => t.id === id).diem.length, moi1.id);
    kiem(soDinh === 3, 'nhấp đúp lên cạnh: thêm đỉnh', String(soDinh));
    const dinh = await p.evaluate((id) => window.__studio.ds().find((t) => t.id === id).diem[1], moi1.id);
    const md = await manHinh(p, dinh[0], dinh[1]);
    await p.mouse.dblclick(md.x, md.y); await p.waitForTimeout(700);
    soDinh = await p.evaluate((id) => window.__studio.ds().find((t) => t.id === id).diem.length, moi1.id);
    kiem(soDinh === 2, 'nhấp đúp lên đỉnh: xoá đỉnh', String(soDinh));
    // Hai làn xe máy song song đường gốc.
    await p.evaluate((id) => window.__studio.datChon({ kieu: 'duong-sinh', id }), goc.id); await p.waitForTimeout(500);
    await p.click('text=Hai làn xe máy một chiều'); await p.waitForTimeout(900);
    ds = await p.evaluate(() => window.__studio.ds());
    const lan = ds.filter((t) => t.loai === 'them-duong' && (t.ten ?? '').endsWith('làn xe máy'));
    kiem(lan.length === 2 && lan.every((t) => t.motChieu && t.rong === 3), 'hai làn xe máy một chiều rộng 3 m', String(lan.length));
    const goc2 = await p.evaluate((id) => window.__studio.duongHien().find((x) => x.id === id).d.diem, goc.id);
    const dauGoc = [goc2[0], goc2[goc2.length - 1]].map((q) => q.join());
    kiem(lan.every((t) => [t.diem[0], t.diem[t.diem.length - 1]].every((q) => dauGoc.includes(q.join()))), 'hai đầu mỗi làn vát nối ĐÚNG đỉnh đầu / cuối đường gốc');
    // Mặt cắt ngang của đường gốc: vỉa hè 4 m, cống 12 m.
    await p.evaluate((id) => window.__studio.datChon({ kieu: 'duong-sinh', id }), goc.id); await p.waitForTimeout(400);
    await p.fill('label:has-text("Vỉa hè mỗi bên") input', '4'); await p.press('label:has-text("Vỉa hè mỗi bên") input', 'Enter'); await p.waitForTimeout(500);
    await p.fill('label:has-text("Miệng cống cách") input', '12'); await p.press('label:has-text("Miệng cống cách") input', 'Enter'); await p.waitForTimeout(500);
    const sd = (await p.evaluate(() => window.__studio.ds())).find((t) => t.loai === 'sua-duong' && t.id === goc.id);
    kiem(sd?.gt.viaHe === 4 && sd?.gt.cachCong === 12, 'mặt cắt: vỉa hè 4 m, miệng cống 12 m', JSON.stringify(sd?.gt));
    kiem(await p.isVisible('svg.so-do-mat-cat'), 'có sơ đồ mặt cắt');
    if (ANH) await p.screenshot({ path: `${ANH}/dot7-duong.png` });
    await p.context().close();
  },
  async 'khuon-vien'() {
    console.log('KHUÔN VIÊN: tách bộ phận, dời cột cờ, ẩn cây, hoàn tác');
    const p = await moStudio();
    await p.waitForFunction(() => window.__studio.kv() && window.__studio.kv().soCongTrinh() > 0, null, { timeout: 180000 });
    const vt = await p.evaluate(() => window.__studio.kv().viTri('dv-2'));
    kiem(Boolean(vt), 'trụ sở UBND được dựng ở studio (giống trò chơi)', JSON.stringify(vt));
    await p.evaluate(() => window.__studio.datChon({ kieu: 'cong-trinh', id: 'dv-2' })); await p.waitForTimeout(500);
    await p.click('text=Biên tập khuôn viên'); await choYen(p);
    const soPhan = await p.$$eval('#bang-trai .ds li', (l) => l.length);
    kiem(soPhan >= 15, 'tách thành các bộ phận (nhà chính, hàng rào, cột cờ, cây, nội thất...)', String(soPhan));
    await p.click('#bang-trai .ds li button.lien:has-text("Cột cờ")'); await p.waitForTimeout(500);
    await p.fill('label:has-text("Dời ngang") input', '3'); await p.press('label:has-text("Dời ngang") input', 'Enter'); await p.waitForTimeout(600);
    await p.click('#bang-trai .ds li:has(button.lien:has-text("Cây 1")) button:has-text("Ẩn")'); await p.waitForTimeout(600);
    const op = (await p.evaluate(() => window.__studio.ds())).find((t) => t.loai === 'cong-trinh');
    kiem(op?.ma === 'dv-2' && op.phan['cot-co']?.dx === 3 && op.phan['cay-1']?.an === true, 'thao tác cong-trinh: cột cờ dời 3 m, cây 1 ẩn', JSON.stringify(op?.phan));
    kiem(Number(await p.textContent('#so-thay-doi')) === 1, 'một khuôn viên = một thay đổi');
    await p.keyboard.press('Control+z'); await p.waitForTimeout(500);
    const op2 = (await p.evaluate(() => window.__studio.ds())).find((t) => t.loai === 'cong-trinh');
    kiem(op2 && !op2.phan['cay-1'], 'Ctrl+Z: cây 1 hiện lại, cột cờ vẫn dời');
    const cat = await p.$('label:has-text("Cắt ngang") input');
    kiem(Boolean(cat), 'có thanh cắt ngang để xem nội thất');
    if (ANH) await p.screenshot({ path: `${ANH}/dot7-khuon-vien.png` });
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    kiem(!(await p.evaluate(() => window.__studio.kv().dangSua())), 'Esc: thoát biên tập khuôn viên');
    await p.context().close();
  },
  async 'tro-choi'() {
    console.log('TRÒ CHƠI đọc gói nháp có đường mới + mặt cắt + khuôn viên sửa');
    const nhap = { v: 1, o: { '0_0': [
      { loai: 'cong-trinh', id: 'ct:x', ma: 'dv-2', phan: { 'cot-co': { dx: 3 }, 'cay-1': { an: true } }, dich: { dx: 2, dz: 0, xoay: 0 } },
      { loai: 'them-duong', id: 'duong-moi-1', cap: 'service', rong: 3, ten: 'Làn thử', diem: [[-1700, -950], [-1650, -950]], viaHe: 1.5, cachCong: 10, motChieu: true },
    ] } };
    const p = await moi('/tham-quan.html?nhap=1', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}', 'ban-do-3d.studio-nhap': JSON.stringify(nhap) } });
    const tg = await p.evaluate(() => window.__theGioi());
    kiem(tg.coGoi && tg.duong >= 1, 'trò chơi nạp gói nháp', JSON.stringify(tg));
    await p.context().close();
  },
});
