/**
 * ĐỢT 6 - World Editor kiểu iD: kéo trái DỜI bản đồ (gốc rễ lỗi 17/10), vẽ đường / nhà, kéo đỉnh, chế độ mặt đất, xuất bản có
 * chống ghi đè (409). API studio giả lập bằng `route` (vai trò Quản trị, chưa có gói thế giới).
 *   npm run dev   +   CHROME=~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome node tools/thu/dot6.mjs [keo|ve|xuat-ban|anh]
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const moStudio = async (khung = { width: 1280, height: 800 }) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung, choGame: false });
  p.daGui = [];
  let lanXuatBan = 0;
  await p.route('**/api/the-gioi', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"status":"error"}' }));
  await p.route('**/api/studio/**', async (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'], chuSoHuu: true });
    if (u.endsWith('/dia-danh')) return ok([{ ma: 'a', ten: 'Chùa Vạn Linh', loai: 'tin-nguong', viDo: 10.5034, kinhDo: 104.98073, moTa: null, lienKet: null, hienThi: 1, thuTu: 0 }]);
    if (u.endsWith('/don-vi')) return ok([]);
    if (u.endsWith('/the-gioi') && r.request().method() === 'POST') {
      lanXuatBan += 1;
      p.daGui.push(JSON.parse(r.request().postData()));
      if (lanXuatBan === 1) return r.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ status: 'error', message: 'Có người vừa xuất bản.' }) });
      return ok({ bam: 'b'.repeat(32) }, 201);
    }
    return r.fulfill({ status: 404, body: '{}' });
  });
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  await p.waitForTimeout(1500);
  return p;
};
const tam = async (p) => p.$eval('#khung canvas.ve', (c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; });
const trangThai = (p) => p.evaluate(() => { const s = window.__studio; return { x: s.quyDao.target.x, z: s.quyDao.target.z, az: s.quyDao.getAzimuthalAngle(), kc: s.may.position.distanceTo(s.quyDao.target) }; });
/** Chờ camera ĐỨNG YÊN (máy không card đồ họa 1-3 khung/giây: hoạt ảnh bay 0,6 giây có thể mất vài giây đồng hồ thật). */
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

await chay({
  async keo() {
    console.log('KÉO / XOAY / PHÓNG BẢN ĐỒ (gốc rễ lỗi 17/10)');
    const p = await moStudio();
    const k = await tam(p);
    const a = await trangThai(p);
    await p.mouse.move(k.x, k.y); await p.mouse.down(); await p.mouse.move(k.x - 200, k.y - 80, { steps: 12 }); await p.mouse.up();
    await choYen(p);
    const b = await trangThai(p);
    kiem(Math.hypot(b.x - a.x, b.z - a.z) > 30, 'kéo CHUỘT TRÁI dời tâm bản đồ', `${Math.round(Math.hypot(b.x - a.x, b.z - a.z))} m`);
    kiem(Math.abs(b.az - a.az) < 0.02, 'kéo chuột trái KHÔNG xoay (bản cũ xoay)', b.az.toFixed(3));
    await p.mouse.move(k.x, k.y); await p.mouse.down({ button: 'right' }); await p.mouse.move(k.x + 150, k.y, { steps: 10 }); await p.mouse.up({ button: 'right' });
    await choYen(p);
    const c = await trangThai(p);
    kiem(Math.abs(c.az - b.az) > 0.2, 'kéo chuột phải xoay', (c.az - b.az).toFixed(2));
    await p.mouse.move(k.x + 100, k.y + 50); await p.mouse.wheel(0, -600); await choYen(p);
    const d = await trangThai(p);
    kiem(d.kc < c.kc * 0.8, 'cuộn phóng to', `${Math.round(c.kc)} -> ${Math.round(d.kc)} m`);
    await p.keyboard.press('n'); await choYen(p);
    kiem(Math.abs((await trangThai(p)).az) < 0.02, 'N: về hướng Bắc');
    await p.keyboard.press('d'); await choYen(p);
    kiem((await p.textContent('#che-do-nhin')).trim() === '3D', 'D: chế độ 2D (nút đổi thành "3D")');
    const e = await trangThai(p);
    await p.keyboard.press('ArrowUp'); await choYen(p);
    const f = await trangThai(p);
    kiem(f.z < e.z - 5, 'mũi tên lên: dời về phía Bắc (z giảm)', `${Math.round(e.z)} -> ${Math.round(f.z)}`);
    await p.keyboard.press('g'); await choYen(p);
    const y = await p.evaluate(() => { const s = window.__studio; return s.may.position.y - s.caoTai(s.may.position.x, s.may.position.z); });
    kiem(y > 1 && y < 3, 'G: nhìn từ mặt đất (mắt ~1,7 m)', y.toFixed(2));
    await p.keyboard.press('Escape'); await choYen(p);
    kiem(await p.evaluate(() => window.__studio.kn.cheDo()) !== 'mat-dat', 'Esc: ra khỏi mặt đất');
    await p.context().close();
  },
  async ve() {
    console.log('VẼ ĐƯỜNG / NHÀ, KÉO ĐỈNH, VẤN ĐỀ');
    const p = await moStudio();
    await p.keyboard.press('d'); await choYen(p); // 2D: bấm chính xác hơn
    await p.evaluate(() => { const s = window.__studio; s.kn.bayToi(-1000, -900, 300); });
    await choYen(p);
    const k = await tam(p);
    await p.keyboard.press('2');
    for (const [dx, dy] of [[-150, 0], [0, 10], [150, 0]]) { await p.mouse.click(k.x + dx, k.y + dy); await p.waitForTimeout(300); }
    await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    let ds = await p.evaluate(() => window.__studio.ds());
    const duong = ds.find((t) => t.loai === 'them-duong');
    kiem(duong && duong.diem.length === 3, 'công cụ Đường: 3 cú bấm + Enter = đường mới 3 điểm', duong ? String(duong.diem.length) : 'không có');
    kiem(await p.evaluate(() => window.__studio.chon()) === duong?.id, 'vẽ xong tự chọn đường mới');
    kiem((await p.textContent('#bang-trai')).includes('Đường mới'), 'bảng trái hiện "Đường mới" + thuộc tính');
    // Kéo đỉnh giữa xuống 60 px.
    const dinh = await p.evaluate((id) => { const s = window.__studio; const t = s.ds().find((x) => x.id === id); const [x, z] = t.diem[1]; const v = new s.may.position.constructor(x, s.caoTai(x, z) + 2, z).project(s.may); const c = document.querySelector('#khung canvas.ve').getBoundingClientRect(); return { x: c.left + ((v.x + 1) / 2) * c.width, y: c.top + ((1 - v.y) / 2) * c.height, z }; }, duong.id);
    await p.mouse.move(dinh.x, dinh.y); await p.mouse.down(); await p.mouse.move(dinh.x, dinh.y + 60, { steps: 8 }); await p.mouse.up();
    await p.waitForTimeout(600);
    ds = await p.evaluate(() => window.__studio.ds());
    const moi2 = ds.find((t) => t.id === duong.id);
    kiem(Math.abs(moi2.diem[1][1] - dinh.z) > 10, 'kéo đỉnh: hình đường đổi (bản đồ KHÔNG bị dời theo)', `${Math.round(dinh.z)} -> ${Math.round(moi2.diem[1][1])}`);
    await p.keyboard.press('Control+z'); await p.waitForTimeout(400);
    kiem(Math.abs((await p.evaluate((id) => window.__studio.ds().find((x) => x.id === id).diem[1][1], duong.id)) - dinh.z) < 0.5, 'Ctrl+Z trả đỉnh về chỗ cũ');
    await p.keyboard.press('Escape');
    // Nhà: 4 góc lệch nhẹ -> tự vuông góc.
    await p.keyboard.press('4');
    for (const [dx, dy] of [[-40, 60], [42, 62], [40, 120], [-41, 118]]) { await p.mouse.click(k.x + dx, k.y + dy); await p.waitForTimeout(250); }
    await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    const nha = (await p.evaluate(() => window.__studio.ds())).find((t) => t.loai === 'them-nha');
    kiem(nha && nha.vong.length === 4, 'công cụ Nhà: 4 góc + Enter = nhà mới');
    if (nha) {
      const [a, b, c] = nha.vong;
      const tich = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]);
      kiem(Math.abs(tich) < 1, 'nhà tự vuông góc (góc 90 độ)', tich.toFixed(2));
    }
    kiem(Number(await p.textContent('#so-thay-doi')) === 2, 'đếm thay đổi = 2 (một đường, một nhà)', await p.textContent('#so-thay-doi'));
    await p.keyboard.press('Escape'); await p.keyboard.press('i'); await p.waitForTimeout(600);
    const vd = await p.evaluate(() => window.__studio.vanDe());
    kiem(vd.some((v) => v.ma === 'duong-cut'), 'bảng Vấn đề: đường mới chưa nối -> cảnh báo "đường cụt"', String(vd.length));
    if (ANH) await p.screenshot({ path: `${ANH}/dot6-ve.png` });
    await p.context().close();
  },
  async 'xuat-ban'() {
    console.log('XUẤT BẢN: ghi chú bắt buộc, 409 chống ghi đè, ghi đè có xác nhận');
    const p = await moStudio();
    p.on('dialog', (d) => d.accept());
    await p.evaluate(() => { const s = window.__studio; s.kn.bayToi(-1000, -900, 300); });
    await choYen(p);
    const k = await tam(p);
    await p.keyboard.press('5');
    await p.click('#bang-trai .luoi-mo button >> nth=0');
    await p.mouse.click(k.x, k.y); await p.waitForTimeout(800);
    kiem(Number(await p.textContent('#so-thay-doi')) === 1, 'đặt một mô hình = 1 thay đổi');
    await p.keyboard.press('Escape'); await p.keyboard.press('Control+s'); await p.waitForTimeout(300);
    kiem(await p.$eval('#hop-xuat-ban', (d) => d.open), 'Ctrl+S mở hộp xuất bản');
    await p.fill('#xb-ghi-chu', 'Thử đợt 6');
    await p.click('#xb-gui'); await p.waitForTimeout(600);
    kiem(await p.isVisible('#xb-ghi-de'), '409 (có người vừa xuất bản): hiện nút Ghi đè, không đóng hộp');
    kiem(p.daGui[0]?.goc === null && p.daGui[0]?.ghiChu === 'Thử đợt 6', 'gửi kèm mã gói gốc + ghi chú', JSON.stringify({ goc: p.daGui[0]?.goc }));
    await p.click('#xb-ghi-de'); await p.waitForTimeout(800);
    kiem(p.daGui[1]?.ghiDe === true, 'Ghi đè: gửi lại với ghiDe');
    kiem(Number(await p.textContent('#so-thay-doi')) === 0, 'xuất bản xong: không còn thay đổi (gốc = bản vừa xuất bản)');
    await p.context().close();
  },
  async anh() {
    if (!ANH) { console.log('(bỏ qua ảnh - đặt ANH=<thư mục>)'); return; }
    for (const [w, h] of [[1280, 800], [390, 844]]) {
      const p = await moStudio({ width: w, height: h });
      await p.keyboard.press('l');
      await p.waitForTimeout(800);
      await p.screenshot({ path: `${ANH}/dot6-studio-${w}.png` });
      const tran = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      kiem(tran <= 0, `${w} px: không cuộn ngang`, String(tran));
      await p.context().close();
    }
  },
});
