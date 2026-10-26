/**
 * E0 (23/10/2026) - studio SỬA DÁN + TÁCH TUYẾN. Cách chạy: đầu tệp `chung.mjs`. Bản nháp có Hàng pin mặt trời 5 nút + mô hình + vùng.
 * Kiểm: Ctrl+C / Ctrl+V với con trỏ TRÊN địa hình (dán tại con trỏ) và TRÊN bảng (E2c: vào chế độ đặt) - luôn có thông báo; chọn
 * nhiều -> dán cả nhóm = MỘT bước hoàn tác; bộ nhớ tạm sống qua tải lại; bấm chấm giữa đoạn + Delete -> hai tuyến; hoàn tác; Tách tại
 * đỉnh chọn cho hạ tầng.
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const PIN = { loai: 'ha-tang', id: 'ht-1', kieu: 'pin-mat-troi', ten: 'Hàng pin A', diem: [[-1940, -1600], [-1920, -1600], [-1900, -1600], [-1880, -1600], [-1860, -1600]] };
const nhap = { v: 1, o: { '-8_-7': [PIN, { loai: 'them', id: 'them-1', mo: 'xoai', x: -1900, z: -1580, xoay: 0, co: 1 }, { loai: 'vung', id: 'vung-1', kieu: 'vuon-cay', vong: [[-1930, -1570], [-1910, -1570], [-1910, -1555], [-1930, -1555]] }] } };
const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.studio-nhap': JSON.stringify(nhap) }, khung: { width: 1280, height: 860 }, choGame: false });
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
// `nang` = 2: tay cầm đỉnh / chấm giữa đoạn vẽ cao hơn mặt đất 2 m (`gan` trong studio).
const manHinh = (p, x, z, nang = 0) => p.evaluate(([x, z, nang]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z) + nang, z); return r ? { x: r[0], y: r[1] } : null; }, [x, z, nang]);
const ds = (p) => p.evaluate(() => window.__studio.ds());
const baoCo = (p, re) => p.waitForFunction((s) => new RegExp(s).test(document.querySelector('#trang-thai')?.textContent ?? ''), re.source, { timeout: 60000 }).then(() => true, () => false);
const tamCua = (t) => { const v = t.diem ?? t.vong; return v ? [v.reduce((a, q) => a + q[0], 0) / v.length, v.reduce((a, q) => a + q[1], 0) / v.length] : [t.x, t.z]; };
// Chờ camera bay xong (bayToi chạy theo KHUNG HÌNH - máy chậm bay lâu hơn đồng hồ thật): vị trí đứng yên qua hai lần đo.
const choYen = async (p) => { let a = ''; for (let i = 0; i < 60; i += 1) { const b = await p.evaluate(() => window.__studio.may.position.toArray().map((v) => v.toFixed(2)).join()); if (b === a) return; a = b; await p.waitForTimeout(1000); } };
// Rê chuột tới điểm màn hình rồi chờ khung hình xử lý (máy không card đồ hoạ 1-3 khung/giây).
const reToi = async (p, s) => { await p.mouse.move(s.x - 3, s.y - 3); await p.mouse.move(s.x, s.y, { steps: 2 }); await p.waitForTimeout(1500); };

await chay({
  async dan() {
    console.log('CHÉP / DÁN: con trỏ trên địa hình, trên bảng, chọn nhiều, hoàn tác, tải lại');
    const p = await moStudio();
    await p.evaluate(() => window.__studio.kn.bayToi(-1900, -1590, 160)); await choYen(p);
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'ht-1' })); await p.waitForTimeout(700);
    // E2c: con trỏ NGOÀI bản đồ lúc chép -> điểm gốc = tâm nhóm (con trỏ trên phần chọn thì gốc là chính nó - dot-e2 c).
    const ngoai = await p.$eval('#bang-trai', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 40 }; });
    await p.mouse.move(ngoai.x, ngoai.y, { steps: 3 }); await p.waitForTimeout(300);
    await p.keyboard.press('Control+c');
    kiem(await baoCo(p, /Đã sao chép 1 đối tượng/), 'Ctrl+C hạ tầng (trước E0 im lặng) -> báo đã sao chép');
    // Con trỏ trên địa hình.
    const dich = await manHinh(p, -1900, -1630);
    await reToi(p, dich);
    await p.keyboard.press('Control+v');
    kiem(await baoCo(p, /Đã dán 1 đối tượng tại con trỏ/), 'Ctrl+V con trỏ trên địa hình -> báo dán tại con trỏ');
    let d = await ds(p); let b = d.find((t) => t.id === 'ht-2');
    const c = b ? tamCua(b) : [NaN, NaN];
    kiem(b?.kieu === 'pin-mat-troi' && b.ten === 'Hàng pin A' && Math.hypot(c[0] + 1900, c[1] + 1630) < 6, 'bản dán ht-2 giữ kiểu + tên, tâm tại con trỏ', b ? c.map(Math.round).join(', ') : 'không có');
    kiem(await p.evaluate(() => window.__studio.chon()) === 'ht-2', 'bản dán được chọn sẵn');
    // Con trỏ trên bảng trái -> (E2c) vào chế độ ĐẶT, không dán giữa khung nhìn nữa (dán chỗ không nhìn thấy = gốc lệch).
    const bang = await p.$eval('#bang-trai', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 40 }; });
    await p.mouse.move(bang.x, bang.y, { steps: 3 }); await p.waitForTimeout(500);
    await p.keyboard.press('Control+v');
    kiem(await baoCo(p, /Rê chuột lên bản đồ/) && Boolean((await p.evaluate(() => window.__studio.dan())).dat), 'Ctrl+V con trỏ trên bảng -> báo + vào chế độ đặt (E2c)');
    d = await ds(p);
    kiem(!d.some((t) => t.id === 'ht-3'), 'không dán mù giữa khung');
    await p.keyboard.press('Escape');
    // Chọn nhiều: hạ tầng + mô hình + vùng.
    await p.evaluate(() => window.__studio.chonNhieu(['ht-1', 'them-1', 'vung-1'])); await p.waitForTimeout(700);
    await p.keyboard.press('Control+c');
    kiem(await baoCo(p, /Đã sao chép 3 đối tượng/), 'chọn nhiều + Ctrl+C -> sao chép 3 đối tượng');
    const n0 = (await ds(p)).length;
    await reToi(p, await manHinh(p, -1880, -1650));
    await p.keyboard.press('Control+v');
    kiem(await baoCo(p, /Đã dán 3 đối tượng/), 'Ctrl+V dán cả nhóm 3 đối tượng');
    d = await ds(p);
    const moi3 = await p.evaluate(() => window.__studio.dangChon());
    kiem(d.length === n0 + 3 && moi3.length === 3 && moi3.every((id) => !['ht-1', 'them-1', 'vung-1'].includes(id)), 'nhóm dán mã mới, chọn sẵn cả 3', moi3.join(', '));
    const g = Object.fromEntries(['ht-1', 'them-1'].map((id) => [id, tamCua(d.find((t) => t.id === id))]));
    const m = Object.fromEntries(moi3.map((id) => [d.find((t) => t.id === id).loai, tamCua(d.find((t) => t.id === id))]));
    kiem(Math.abs((m['them'][0] - m['ha-tang'][0]) - (g['them-1'][0] - g['ht-1'][0])) < 0.05 && Math.abs((m['them'][1] - m['ha-tang'][1]) - (g['them-1'][1] - g['ht-1'][1])) < 0.05, 'giữ vị trí tương đối trong nhóm');
    await p.mouse.move(640, 430); await p.keyboard.press('Control+z'); await p.waitForTimeout(800);
    kiem((await ds(p)).length === n0, 'Ctrl+Z bỏ cả nhóm dán trong MỘT bước', `${(await ds(p)).length} / ${n0}`);
    // Tải lại: bộ nhớ tạm (sessionStorage) còn.
    await p.reload(); await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
    await p.evaluate(() => window.__studio.kn.bayToi(-1900, -1590, 160)); await choYen(p);
    const n1 = (await ds(p)).length;
    await reToi(p, await manHinh(p, -1880, -1650));
    await p.keyboard.press('Control+v');
    kiem(await baoCo(p, /Đã dán 3 đối tượng/) && (await ds(p)).length === n1 + 3, 'sau tải lại Ctrl+V vẫn dán được nhóm 3 đối tượng');
    if (ANH) await p.screenshot({ path: `${ANH}/dot-e0-dan.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },

  async tach() {
    console.log('TÁCH TUYẾN: xoá đoạn giữa -> hai tuyến, hoàn tác, tách tại đỉnh');
    const p = await moStudio();
    await p.evaluate(() => window.__studio.kn.bayToi(-1900, -1600, 140)); await choYen(p);
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'ht-1' })); await p.waitForTimeout(800);
    // Chấm giữa đoạn 2 (nút 2 - nút 3).
    const g = await manHinh(p, -1910, -1600, 2);
    await p.mouse.move(g.x, g.y); await p.waitForTimeout(300); await p.mouse.down(); await p.mouse.up();
    const coDoan = await p.waitForFunction(() => /Đoạn 2 đang chọn/.test(document.querySelector('#bang-trai')?.textContent ?? ''), null, { timeout: 60000 }).then(() => true, () => false);
    kiem(coDoan, 'bấm chấm xám giữa đoạn -> chọn đoạn (không thêm đỉnh)', String((await ds(p)).find((t) => t.id === 'ht-1').diem.length));
    await p.keyboard.press('Delete');
    kiem(await baoCo(p, /tuyến tách thành hai/), 'Delete -> báo tách thành hai');
    let d = (await ds(p)).filter((t) => t.loai === 'ha-tang');
    kiem(d.length === 2 && d[0].diem.length === 2 && d[1].diem.length === 3 && d[1].ten === 'Hàng pin A' && d[1].kieu === 'pin-mat-troi', 'Hàng pin thành 2 tuyến (2 + 3 nút), giữ kiểu + tên', d.map((t) => `${t.id}:${t.diem.length}`).join(' '));
    await p.keyboard.press('Control+z'); await p.waitForTimeout(800);
    d = (await ds(p)).filter((t) => t.loai === 'ha-tang');
    kiem(d.length === 1 && d[0].diem.length === 5, 'Ctrl+Z gộp lại một tuyến 5 nút');
    // Tách tại đỉnh chọn (nút 3).
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'ht-1' })); await p.waitForTimeout(800);
    const dinh = await manHinh(p, -1900, -1600, 2);
    await p.mouse.move(dinh.x, dinh.y); await p.waitForTimeout(300); await p.mouse.down(); await p.mouse.up();
    await p.waitForFunction(() => /Đỉnh 3 đang chọn/.test(document.querySelector('#bang-trai')?.textContent ?? ''), null, { timeout: 60000 }).catch(() => null);
    await p.click('#bang-trai button:has-text("Tách tại đỉnh chọn")'); await p.waitForTimeout(800);
    d = (await ds(p)).filter((t) => t.loai === 'ha-tang');
    kiem(d.length === 2 && d.every((t) => t.diem.length === 3) && d[0].diem[2][0] === d[1].diem[0][0], 'Tách tại đỉnh chọn -> 2 tuyến chung đỉnh', d.map((t) => `${t.id}:${t.diem.length}`).join(' '));
    if (ANH) await p.screenshot({ path: `${ANH}/dot-e0-tach.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
});
