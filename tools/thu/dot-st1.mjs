/**
 * ST1 (11/11/2026) - STUDIO GIAO DIỆN. Cách chạy: đầu `chung.mjs` (cần dev server). ANH= lưu ảnh. Bản nháp: 2 mô hình + 1 đường.
 *   thu-gon   - nút "Thu gọn" / "Mở rộng" NGOÀI mép bảng thuộc tính + bảng phụ (chữ theo trạng thái); mở bảng phụ khác = hiện lại; 390 px.
 *   khoi      - chọn tuyến đường: 4 khối công cụ thành accordion đóng; mở một khối, bảng vẽ lại vẫn mở.
 *   mo-hinh   - công cụ Mô hình mở modal "Đặt mô hình 3D" có tab nhóm; ribbon không còn Cây / Phương tiện; bấm ô = chọn + đóng;
 *               Esc thôi mẫu rồi về Chọn.
 *   keo       - mô hình chọn có viền; kéo thân mô hình bám con trỏ = MỘT bước hoàn tác (Ctrl+Z); Esc giữa cú kéo trả chỗ cũ; Ctrl+Z
 *               hoàn tác thêm / xóa.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const T = (id, x, z) => ({ loai: 'them', id, mo: 'xoai', x, z, xoay: 0, co: 1 });
const nhap = { v: 1, o: { '-8_-7': [T('st1-a', -1900, -1590), T('st1-b', -1870, -1590), { loai: 'them-duong', id: 'st1-duong', cap: 'residential', rong: 5, ten: 'Đường ST1', diem: [[-1950, -1620], [-1850, -1620]] }] } };
const moStudio = async (khung = { width: 1440, height: 900 }) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.studio-nhap': JSON.stringify(nhap) }, khung, choGame: false });
  p.setDefaultTimeout(120000); // máy chung tải cao: thao tác chờ trang bận tới 2 phút
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload({ timeout: 180000 });
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  await p.waitForSelector('#tab-trai');
  return p;
};
const hop = (p, s) => p.evaluate((x) => { const e = document.querySelector(x); const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width, t: r.top, b: r.bottom, an: e.hidden || getComputedStyle(e).display === 'none' }; }, s);
const cho = (p, f, a) => p.waitForFunction(f, a, { timeout: 20000 }).catch(() => undefined);
const manHinh = (p, x, z, len = 0) => p.evaluate(([x, z, len]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z) + len, z); return r ? { x: r[0], y: r[1] } : null; }, [x, z, len]);
const op = (p, id) => p.evaluate((id) => window.__studio.ds().find((t) => t.id === id) ?? null, id);

await chay({
  async 'thu-gon'() {
    console.log('ST1 (a) - THU GỌN / MỞ RỘNG ngoài mép sidebar');
    const p = await moStudio();
    let [tab, trai] = [await hop(p, '#tab-trai'), await hop(p, '#trai')];
    kiem(tab.r <= trai.l + 1 && tab.l >= trai.l - 40 && !tab.an, 'tab nằm NGOÀI mép trong bảng thuộc tính (phía bản đồ)', JSON.stringify({ tab, trai }));
    kiem((await p.textContent('#tab-trai')).trim() === 'Thu gọn', 'chữ "Thu gọn" khi bảng mở');
    await p.click('#tab-trai'); await p.waitForTimeout(300);
    [tab, trai] = [await hop(p, '#tab-trai'), await hop(p, '#trai')];
    kiem(trai.an && tab.r >= 1430 && (await p.textContent('#tab-trai')).trim() === 'Mở rộng', 'bấm: bảng thu gọn, tab "Mở rộng" ở mép phải', JSON.stringify(tab));
    if (ANH) await p.screenshot({ path: `${ANH}/st1-thu-gon.png` }).catch(() => console.log('  (bỏ ảnh chụp: trang bận)'));
    await p.click('#tab-trai'); await p.waitForTimeout(300);
    kiem(!(await hop(p, '#trai')).an, 'bấm "Mở rộng": bảng hiện lại');
    kiem((await hop(p, '#tab-phai')).an, 'bảng phụ đóng: không có tab bảng phụ');
    await p.click('.dai-nut [data-bang="nen"]'); await cho(p, () => !document.querySelector('#tab-phai').hidden);
    const [tp, ph] = [await hop(p, '#tab-phai'), await hop(p, '#phai')];
    kiem(!tp.an && tp.r <= ph.l + 1 && tp.l >= ph.l - 40, 'bảng phụ mở: tab ngoài mép bảng phụ', JSON.stringify({ tp, ph }));
    const dn = await hop(p, '.dai-nut');
    const tt = await hop(p, '#tab-trai');
    kiem(dn.r <= tp.l + 1 || dn.b <= tp.t || dn.r <= tt.l + 1, 'dải nút bản đồ không đè tab', JSON.stringify({ dn, tp }));
    await p.click('#tab-phai'); await p.waitForTimeout(300);
    kiem((await hop(p, '#phai')).an && (await p.textContent('#tab-phai')).trim() === 'Mở rộng', 'thu gọn bảng phụ: tab "Mở rộng"');
    await p.click('.dai-nut [data-bang="van-de"]'); await p.waitForTimeout(300);
    kiem(!(await hop(p, '#phai')).an, 'mở bảng phụ khác: bảng phụ hiện đầy đủ');
    await p.click('[data-r="thu-gon-trai"]', { force: true }).catch(() => p.evaluate(() => window.__studio.rb && document.querySelector('[data-r="thu-gon-trai"]')?.click()));
    await p.waitForTimeout(300);
    kiem((await hop(p, '#trai')).an, 'lệnh ribbon "Thuộc tính" vẫn thu gọn bảng');
    await p.close();
    const q = await moStudio({ width: 390, height: 844 });
    await q.evaluate(() => localStorage.removeItem('ban-do-3d.studio-thu-gon'));
    const [t2, b2] = [await hop(q, '#tab-trai'), await hop(q, '#trai')];
    kiem(!t2.an && Math.abs(t2.b - b2.t) < 3 || b2.an, '390 px: tab ngang ở mép trên bảng thuộc tính', JSON.stringify({ t2, b2 }));
    kiem(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '390 px: không cuộn ngang');
    if (ANH) await q.screenshot({ path: `${ANH}/st1-dien-thoai.png` }).catch(() => console.log('  (bỏ ảnh chụp: trang bận)'));
  },
  async khoi() {
    console.log('ST1 (b) - KHỐI CÔNG CỤ THU GỌN theo ngữ cảnh');
    const p = await moStudio();
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'st1-duong' }));
    await cho(p, () => document.querySelectorAll('#bang-trai details.khoi-thu').length >= 4);
    const r = await p.evaluate(() => [...document.querySelectorAll('#bang-trai details.khoi-thu')].map((d) => ({ t: d.querySelector('summary').textContent, mo: d.open })));
    kiem(r.length === 4 && r.every((x) => !x.mo), '4 khối (Cột dọc tuyến, Vạch kẻ, Biển báo, Đường song song) đóng mặc định', JSON.stringify(r));
    kiem(await p.evaluate(() => [...document.querySelectorAll('#bang-trai > div.o > h3')].some((h) => h.textContent === 'Mặt cắt ngang')), 'khối thường dùng (Mặt cắt ngang) vẫn mở');
    await p.click('#bang-trai details.khoi-bien-bao > summary');
    await p.evaluate(() => { window.__studio.datChon(null); window.__studio.datChon({ kieu: 'tao', id: 'st1-duong' }); });
    await cho(p, () => document.querySelector('#bang-trai details.khoi-bien-bao'));
    kiem(await p.evaluate(() => document.querySelector('#bang-trai details.khoi-bien-bao').open), 'mở "Biển báo" rồi bảng vẽ lại: vẫn mở (nhớ)');
    kiem(await p.evaluate(() => !!document.querySelector('#bang-trai details.khoi-bien-bao select')), 'nội dung khối còn nguyên (ô Kiểu biển)');
    if (ANH) await p.screenshot({ path: `${ANH}/st1-khoi.png`, clip: { x: 1000, y: 0, width: 440, height: 900 } }).catch(() => console.log('  (bỏ ảnh chụp: trang bận)'));
  },
  async 'mo-hinh'() {
    console.log('ST1 (e) - MODAL "Đặt mô hình 3D" có tab');
    const p = await moStudio();
    kiem(await p.evaluate(() => !document.querySelector('#cong-cu [data-r="cay"], #cong-cu [data-r="phuong-tien"]')), 'ribbon không còn Cây / Phương tiện trùng lặp');
    await p.evaluate(() => window.__studio.datCongCu('mo-hinh'));
    await cho(p, () => document.querySelector('#hop-dat-mo-hinh')?.open);
    const tabs = await p.$$eval('#hop-dat-mo-hinh [role="tab"]', (l) => l.map((b) => ({ nhom: b.dataset.nhom, so: Number(b.querySelector('.dem').textContent), chon: b.getAttribute('aria-selected') })));
    kiem(tabs.length >= 3 && tabs[0].nhom === 'tat-ca' && tabs.some((t) => t.nhom === 'thuc-vat'), 'modal mở, tab Tất cả + nhóm (có Thực vật)', tabs.map((t) => `${t.nhom}:${t.so}`).join(' '));
    await p.click('#hop-dat-mo-hinh [data-nhom="thuc-vat"]', { force: true });
    const tv = tabs.find((t) => t.nhom === 'thuc-vat');
    const o = await p.$$eval('#hop-dat-mo-hinh .the-tn', (l) => l.length);
    kiem(o === tv.so, 'tab Thực vật: lưới đúng số mẫu', `${o}/${tv.so}`);
    const hd = await hop(p, '#hop-dat-mo-hinh');
    kiem(hd.l >= 0 && hd.r <= 1440 && hd.t >= 0 && hd.b <= 900, 'modal nằm trọn trong màn');
    if (ANH) await p.screenshot({ path: `${ANH}/st1-modal.png` }).catch(() => console.log('  (bỏ ảnh chụp: trang bận)'));
    await p.keyboard.press('ArrowRight');
    kiem(await p.evaluate(() => document.activeElement?.getAttribute('role') === 'tab' && document.activeElement.dataset.nhom !== 'thuc-vat'), 'mũi tên phải: sang tab kế');
    await p.click('#hop-dat-mo-hinh .the-tn', { force: true });
    await cho(p, () => !document.querySelector('#hop-dat-mo-hinh'));
    kiem(await p.evaluate(() => !document.querySelector('#hop-dat-mo-hinh') && document.querySelector('#bang-trai').textContent.includes('Đổi mẫu')), 'bấm ô: chọn mẫu + đóng hộp, bảng trái hiện mẫu đang chọn');
    await p.click('#khung canvas.ve', { position: { x: 5, y: 5 }, trial: true }).catch(() => undefined);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    kiem(await p.evaluate(() => document.querySelector('#bang-trai').textContent.includes('Chưa chọn mẫu')), 'Esc: thôi mẫu đang đặt (còn công cụ Mô hình)');
    await p.keyboard.press('Escape'); await cho(p, () => document.querySelector('#tt-che-do').textContent === 'Chọn');
    kiem((await p.textContent('#tt-che-do')) === 'Chọn', 'Esc lần nữa: về công cụ Chọn', await p.textContent('#tt-che-do'));
    await p.evaluate(() => window.__studio.datCongCu('mo-hinh'));
    await cho(p, () => document.querySelector('#hop-dat-mo-hinh')?.open);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    kiem(await p.evaluate(() => !document.querySelector('#hop-dat-mo-hinh')) && (await p.textContent('#tt-che-do')) !== 'Chọn', 'Esc trong modal chỉ đóng modal');
  },
  async keo() {
    console.log('ST1 (c, d) - VIỀN, KÉO BÁM CON TRỎ, Esc, Ctrl+Z');
    const p = await moStudio();
    await p.evaluate(() => window.__studio.kn.bayToi(-1900, -1590, 90));
    // Máy chậm (1-3 khung/giây): chờ camera ĐỨNG YÊN (tọa độ màn hình của mô hình không đổi qua hai lần đo) rồi mới tính điểm kéo.
    for (let i = 0, cu = ''; i < 40; i += 1) { await p.waitForTimeout(1500); const m = JSON.stringify(await manHinh(p, -1870, -1590)); if (m === cu) break; cu = m; }
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'st1-a' }));
    await cho(p, () => { let n = 0; window.__studio.canh.traverse((o) => { if (o.userData.vienChon) n += 1; }); return n > 0; });
    const vien = await p.evaluate(() => { let n = 0; window.__studio.canh.traverse((o) => { if (o.userData.vienChon && o.parent) n += 1; }); return n; });
    kiem(vien > 0, 'mô hình chọn có viền phát sáng', `${vien} vỏ`);
    if (ANH) await p.screenshot({ path: `${ANH}/st1-vien.png`, clip: { x: 300, y: 150, width: 700, height: 500 } }).catch(() => console.log('  (bỏ ảnh chụp: trang bận)'));
    await p.keyboard.press('Escape'); await cho(p, () => window.__studio.chon() === null);
    // Kéo mô hình CHƯA chọn (st1-b): nhấn thân + rê = chọn + dời. (Mô hình đang chọn: nhấn trúng tay cầm gizmo thì gizmo nhận cú kéo.)
    const a0 = await op(p, 'st1-b');
    const s = await manHinh(p, a0.x, a0.z, 1.2);
    await p.mouse.move(s.x, s.y); await p.mouse.down(); await p.mouse.move(s.x + 40, s.y, { steps: 4 }); await p.mouse.move(s.x + 80, s.y, { steps: 4 });
    await p.waitForTimeout(500);
    await p.mouse.up(); await p.waitForTimeout(500);
    const a1 = await op(p, 'st1-b');
    // Bám con trỏ: điểm nắm (cao 1,2 m) của vật ở chỗ mới chiếu ra màn hình phải gần chỗ thả chuột (hướng camera tùy lượt).
    const s1 = await manHinh(p, a1.x, a1.z, 1.2);
    const lechPx = s1 ? Math.hypot(s1.x - (s.x + 80), s1.y - s.y) : 999;
    kiem(Math.hypot(a1.x - a0.x, a1.z - a0.z) > 2 && lechPx < 30, 'kéo thân mô hình: dời theo con trỏ, vật ở dưới chỗ thả', `(${a0.x}, ${a0.z}) -> (${a1.x.toFixed(1)}, ${a1.z.toFixed(1)}); lệch ${lechPx.toFixed(0)} px`);
    kiem(await p.evaluate(() => window.__studio.chon()) === 'st1-b', 'kéo mô hình chưa chọn: chọn nó');
    await p.keyboard.press('Control+z'); await p.waitForTimeout(500);
    const a2 = await op(p, 'st1-b');
    kiem(Math.abs(a2.x - a0.x) < 0.01 && Math.abs(a2.z - a0.z) < 0.01, 'Ctrl+Z: một bước về chỗ cũ', `(${a2.x}, ${a2.z})`);
    await p.keyboard.press('Escape'); await cho(p, () => window.__studio.chon() === null);
    // Esc giữa cú kéo (st1-a, chưa chọn).
    const viTri = (id) => p.evaluate((id) => { let v = null; window.__studio.canh.traverse((o) => { if (o.userData.idThem === id && o.userData.mo) v = [o.position.x, o.position.z]; }); return v; }, id);
    const b0 = await op(p, 'st1-a');
    const sb = await manHinh(p, b0.x, b0.z, 1.2);
    await p.mouse.move(sb.x, sb.y); await p.mouse.down(); await p.mouse.move(sb.x - 30, sb.y + 30, { steps: 5 }); await p.waitForTimeout(800);
    const giua = await viTri('st1-a');
    kiem(giua && Math.hypot(giua[0] - b0.x, giua[1] - b0.z) > 1, 'đang kéo: vật đi theo con trỏ', JSON.stringify(giua));
    await p.keyboard.press('Escape'); await p.mouse.up(); await p.waitForTimeout(500);
    const b1 = await op(p, 'st1-a');
    const vt = await viTri('st1-a');
    kiem(b1.x === b0.x && b1.z === b0.z && vt && Math.abs(vt[0] - b0.x) < 0.01, 'Esc giữa cú kéo: không ghi, vật về chỗ cũ', JSON.stringify({ b1: [b1.x, b1.z], vt }));
    // Ctrl+Z hoàn tác XÓA / THÊM.
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'st1-b' }));
    await p.click('#khung canvas.ve', { position: { x: 5, y: 5 }, trial: true }).catch(() => undefined);
    await p.keyboard.press('Delete'); await p.waitForTimeout(300);
    kiem(!(await op(p, 'st1-b')), 'Delete xóa mô hình');
    await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
    kiem(!!(await op(p, 'st1-b')), 'Ctrl+Z: hoàn tác xóa');
    const n0 = await p.evaluate(() => window.__studio.ds().length);
    await p.evaluate(() => window.__studio.apLenh([...window.__studio.ds(), { loai: 'them', id: 'st1-c', mo: 'xoai', x: -1880, z: -1600, xoay: 0, co: 1 }]));
    await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
    kiem(await p.evaluate(() => window.__studio.ds().length) === n0, 'Ctrl+Z: hoàn tác thêm');
  },
});
