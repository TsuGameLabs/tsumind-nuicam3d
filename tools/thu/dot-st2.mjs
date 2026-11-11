/**
 * ST2 (12/11/2026) - STUDIO LỌC + CHỌN. Cách chạy: đầu `chung.mjs` (cần dev server). ANH= lưu ảnh.
 * Bản nháp: 3 xoài + 1 dừa thẳng hàng (cách 12 m) trong một vùng hàng rào (tâm vùng xa về nam), 1 đường 4 nút bên ngoài.
 *   loai   - bảng Lớp (L) có cây loại: Mô hình (4) -> Xoài (3) / Dừa (1); bỏ tick Xoài = ẩn trong studio; "Chỉ loại này"; bấm tên
 *            = danh sách vị trí, bấm dòng = chọn + bay tới.
 *   khung  - kéo trái trên nền trống = chọn khung (thay); Shift thêm; Ctrl + kéo = bỏ; Delete xóa cả nhóm, Ctrl+Z một bước.
 *   nut    - chọn đường, Ctrl+A = mọi nút (chế độ Đỉnh); Ctrl + bấm nút = bỏ; Shift + bấm = thêm lại.
 *   vung   - chọn vùng hàng rào -> "Đối tượng trong vùng (4)", Ẩn / Hiện / Xóa từng cái, Chọn tất cả.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const T = (id, mo, x, z) => ({ loai: 'them', id, mo, x, z, xoay: 0, co: 1 });
const X0 = -1900; const Z0 = -1590;
const nhap = { v: 1, o: { '-8_-7': [
  T('st2-a', 'xoai', X0, Z0), T('st2-b', 'xoai', X0 + 12, Z0), T('st2-c', 'xoai', X0 + 24, Z0), T('st2-d', 'dua', X0 + 36, Z0),
  { loai: 'vung', id: 'st2-vung', kieu: 'hang-rao', vong: [[X0 - 10, Z0 - 10], [X0 + 46, Z0 - 10], [X0 + 46, Z0 + 70], [X0 - 10, Z0 + 70]] },
  { loai: 'them-duong', id: 'st2-duong', cap: 'residential', rong: 5, ten: 'Đường ST2', diem: [[X0 - 10, Z0 - 40], [X0 + 5, Z0 - 40], [X0 + 20, Z0 - 40], [X0 + 35, Z0 - 40]] },
] } };
const moStudio = async (khung = { width: 1440, height: 900 }) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.studio-nhap': JSON.stringify(nhap), 'ban-do-3d.studio-an-loai': '[]', 'ban-do-3d.studio-an': '[]' }, khung, choGame: false });
  p.setDefaultTimeout(120000);
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload({ timeout: 180000 });
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  await p.waitForSelector('#tab-trai');
  return p;
};
const cho = (p, f, a) => p.waitForFunction(f, a, { timeout: 20000 }).catch(() => undefined);
const manHinh = (p, x, z, len = 0) => p.evaluate(([x, z, len]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z) + len, z); return r ? { x: r[0], y: r[1] } : null; }, [x, z, len]);
const op = (p, id) => p.evaluate((id) => window.__studio.ds().find((t) => t.id === id) ?? null, id);
const dangChon = (p) => p.evaluate(() => window.__studio.dangChon().sort());
/** Nhìn 2D (bắc lên trên, hướng tất định) + bay tới rồi chờ camera ĐỨNG YÊN (máy chậm 1-3 khung/giây). */
const bayVaCho = async (p, x, z, kc) => {
  await p.evaluate(([x, z, kc]) => { const k = window.__studio.kn; k.datCheDo('2d'); k.veBac(); k.bayToi(x, z, kc); }, [x, z, kc]);
  // Đo ĐIỂM LỆCH khỏi tâm: "về hướng Bắc" xoay quanh tâm nên chính tâm đứng yên dù camera còn quay.
  // Chờ tâm quay TỚI đích (máy chậm: hoạt cảnh bay có thể chưa bắt đầu ở lần đo đầu - hai lần đo trùng nhau giả "đứng yên").
  await p.waitForFunction(([x, z]) => { const t = window.__studio.quyDao.target; return Math.hypot(t.x - x, t.z - z) < 1; }, [x, z], { timeout: 120000 }).catch(() => console.log('  (camera chưa tới đích sau 2 phút)'));
  for (let i = 0, cu = ''; i < 40; i += 1) { await p.waitForTimeout(1500); const m = JSON.stringify([await manHinh(p, x + 30, z), await manHinh(p, x, z + 30)]); if (m === cu) break; cu = m; }
};
const soMoHinhVe = (p) => p.evaluate(() => { const s = new Set(); window.__studio.canh.traverse((o) => { if (o.userData.idThem && o.visible) s.add(o.userData.idThem); for (const id of o.userData.idsInst ?? []) s.add(id); }); return [...s].filter((x) => x.startsWith('st2-')).sort(); });
/** Kéo chuột trái từ a tới b (tọa độ màn hình) với phím giữ. */
const keo = async (p, a, b, phim) => {
  if (phim) await p.keyboard.down(phim);
  await p.mouse.move(a.x, a.y); await p.mouse.down();
  await p.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await p.mouse.move(b.x, b.y, { steps: 4 });
  await p.waitForTimeout(400); await p.mouse.up(); await p.waitForTimeout(500);
  if (phim) await p.keyboard.up(phim);
};
/**
 * Khung màn hình bao chân các điểm thế giới: bắt đầu ở góc DƯỚI-trái cách chân 45 px (nền trống - tán cây vươn lên phía trên màn),
 * kết thúc góc trên-phải; nới ngang `le` px (nhỏ hơn nửa khoảng hai cây).
 */
const khungBao = async (p, diem, le = 10) => {
  const s = await Promise.all(diem.map(([x, z]) => manHinh(p, x, z)));
  const xs = s.map((q) => q.x); const ys = s.map((q) => q.y);
  return [{ x: Math.min(...xs) - le, y: Math.max(...ys) + 45 }, { x: Math.max(...xs) + le, y: Math.min(...ys) - 15 }];
};

await chay({
  async loai() {
    console.log('ST2 (a) - CÂY LOẠI ở bảng Lớp');
    const p = await moStudio();
    await p.click('#khung canvas.ve', { position: { x: 5, y: 5 }, trial: true }).catch(() => undefined);
    await p.evaluate(() => document.body.focus());
    await p.keyboard.press('l');
    await cho(p, () => document.querySelector('#phai .cay-loai'));
    const dong = await p.$$eval('#phai .cay-loai .dong-loai', (l) => l.map((d) => ({ k: d.dataset.khoa, t: d.querySelector('.ten-loai').textContent })));
    const lay = (k) => dong.find((d) => d.k === k)?.t ?? '';
    kiem(/\(4\)/.test(lay('them')) && /\(3\)/.test(lay('them:xoai')) && /\(1\)/.test(lay('them:dua')), 'cây: Mô hình (4) -> xoài (3), dừa (1)', JSON.stringify(dong));
    kiem(dong.some((d) => d.k === 'vung') && dong.some((d) => d.k === 'them-duong'), 'cây có cả Vùng + Đường vẽ mới');
    if (ANH) await p.screenshot({ path: `${ANH}/st2-cay-loai.png`, clip: { x: 1000, y: 0, width: 440, height: 900 } }).catch(() => undefined);
    await cho(p, () => { let n = 0; window.__studio.canh.traverse((o) => { if (String(o.userData.idThem ?? '').startsWith('st2-')) n += 1; }); return n >= 4; });
    await p.click('#phai .dong-loai[data-khoa="them:xoai"] input[type="checkbox"]');
    await p.waitForTimeout(800);
    let ve = await soMoHinhVe(p);
    kiem(!ve.includes('st2-a') && ve.includes('st2-d'), 'bỏ tick Xoài: xoài ẩn, dừa còn', ve.join(','));
    kiem(await p.evaluate(() => JSON.parse(localStorage.getItem('ban-do-3d.studio-an-loai'))).then((x) => x.includes('them:xoai')), 'nhớ trên máy (localStorage)');
    kiem(await p.evaluate(() => window.__studio.ds().filter((t) => t.id.startsWith('st2-')).length) === 6, 'bản nháp KHÔNG đổi (chỉ ẩn trong studio)');
    await p.click('#phai .dong-loai[data-khoa="them:dua"] button:text("Chỉ loại này")');
    await p.waitForTimeout(800);
    ve = await soMoHinhVe(p);
    const an = await p.evaluate(() => JSON.parse(localStorage.getItem('ban-do-3d.studio-an-loai')).sort());
    kiem(ve.join(',') === 'st2-d' && an.includes('vung') && an.includes('them-duong') && an.includes('them:xoai'), '"Chỉ loại này" (dừa): chỉ còn dừa', `${ve} | ${an}`);
    await p.click('#phai .cay-loai button:text("Hiện mọi loại")');
    await p.waitForTimeout(800);
    kiem((await soMoHinhVe(p)).length === 4, 'Hiện mọi loại: 4 mô hình vẽ lại');
    await p.click('#phai .dong-loai[data-khoa="them:xoai"] .ten-loai');
    await cho(p, () => document.querySelectorAll('#phai .ds-vi-tri li').length === 3);
    const vt = await p.$$eval('#phai .ds-vi-tri li', (l) => l.map((x) => x.dataset.id));
    kiem(vt.join(',') === 'st2-a,st2-b,st2-c', 'bấm tên: danh sách vị trí 3 xoài', vt.join(','));
    await p.click('#phai .ds-vi-tri li[data-id="st2-c"] button');
    await cho(p, () => window.__studio.chon() === 'st2-c');
    kiem(await p.evaluate(() => window.__studio.chon()) === 'st2-c', 'bấm dòng: chọn bản đó (+ bay tới)');
    await p.click('#phai .dong-loai[data-khoa="them:xoai"] button:text("Chọn tất cả")');
    kiem((await dangChon(p)).join(',') === 'st2-a,st2-b,st2-c', '"Chọn tất cả": chọn 3 xoài', (await dangChon(p)).join(','));
  },
  async khung() {
    console.log('ST2 (b) - KÉO CHỌN KHUNG (bắt đầu trong vùng hàng rào - vùng không chặn khung)');
    const p = await moStudio();
    await bayVaCho(p, X0 + 18, Z0, 110);
    // Khung bao xoài a + b (không gồm c / d).
    const [a, b] = await khungBao(p, [[X0, Z0], [X0 + 12, Z0]]);
    await keo(p, a, b);
    kiem((await dangChon(p)).join(',') === 'st2-a,st2-b', 'kéo trái (bắt đầu trong vùng): chọn khung a + b, không lấy vùng', `${await dangChon(p)} khung ${JSON.stringify([a, b])} · ${await p.textContent('#trang-thai')} · dưới trỏ: ${await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.className, [a.x, a.y])}`);
    if (ANH) await p.screenshot({ path: `${ANH}/st2-khung.png` }).catch(() => undefined);
    const [c0, c1] = await khungBao(p, [[X0 + 24, Z0]]);
    await keo(p, c0, c1, 'Shift');
    kiem((await dangChon(p)).join(',') === 'st2-a,st2-b,st2-c', 'Shift + kéo: thêm c', (await dangChon(p)).join(','));
    const [d0, d1] = await khungBao(p, [[X0 + 12, Z0]]);
    await keo(p, d0, d1, 'Control');
    kiem((await dangChon(p)).join(',') === 'st2-a,st2-c', 'Ctrl + kéo: bỏ b', (await dangChon(p)).join(','));
    const ten = await p.evaluate(() => document.querySelector('#bang-trai h2')?.textContent ?? '');
    kiem(/Đang chọn 2/.test(ten), 'bảng trái: "Đang chọn 2 đối tượng"', ten);
    await p.keyboard.press('Delete'); await p.waitForTimeout(500);
    kiem(!(await op(p, 'st2-a')) && !(await op(p, 'st2-c')) && !!(await op(p, 'st2-b')), 'Delete: xóa cả nhóm');
    await p.keyboard.press('Control+z'); await p.waitForTimeout(500);
    kiem(!!(await op(p, 'st2-a')) && !!(await op(p, 'st2-c')), 'Ctrl+Z: một bước trả cả hai');
    // Bấm (không kéo) nền trống: bỏ chọn; kéo chuột GIỮA: dời bản đồ, không chọn.
    await p.evaluate(() => window.__studio.chonNhieu(['st2-a', 'st2-b']));
    const t0 = await p.evaluate(() => window.__studio.quyDao.target.toArray());
    await p.mouse.move(a.x, a.y); await p.mouse.down({ button: 'middle' }); await p.mouse.move(a.x + 120, a.y + 60, { steps: 6 }); await p.mouse.up({ button: 'middle' });
    await p.waitForTimeout(1500);
    const t1 = await p.evaluate(() => window.__studio.quyDao.target.toArray());
    kiem(Math.hypot(t1[0] - t0[0], t1[2] - t0[2]) > 3 && (await dangChon(p)).length === 2, 'kéo chuột giữa: dời bản đồ, giữ phần chọn', `${t0.map(Math.round)} -> ${t1.map(Math.round)}`);
  },
  async nut() {
    console.log('ST2 (c) - Ctrl+A / Ctrl + bấm / Shift + bấm nút đường');
    const p = await moStudio();
    await bayVaCho(p, X0 + 12, Z0 - 40, 110);
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'st2-duong' }));
    await p.click('#khung canvas.ve', { position: { x: 5, y: 5 }, trial: true }).catch(() => undefined);
    await p.evaluate(() => document.body.focus());
    await p.keyboard.press('Control+a'); await p.waitForTimeout(400);
    let tp = await p.evaluate(() => window.__studio.tp());
    kiem(tp.cheDo === 'dinh' && tp.dinh.join(',') === '0,1,2,3', 'Ctrl+A: chế độ Đỉnh, chọn 4 nút', JSON.stringify(tp));
    const s1 = await manHinh(p, X0 + 5, Z0 - 40, 2);
    await p.keyboard.down('Control'); await p.mouse.click(s1.x, s1.y); await p.keyboard.up('Control'); await p.waitForTimeout(400);
    tp = await p.evaluate(() => window.__studio.tp());
    kiem(tp.dinh.join(',') === '0,2,3', 'Ctrl + bấm nút 2: bỏ khỏi phần chọn', JSON.stringify(tp.dinh));
    await p.keyboard.down('Shift'); await p.mouse.click(s1.x, s1.y); await p.keyboard.up('Shift'); await p.waitForTimeout(400);
    tp = await p.evaluate(() => window.__studio.tp());
    kiem(tp.dinh.join(',') === '0,1,2,3', 'Shift + bấm nút 2: thêm lại', JSON.stringify(tp.dinh));
    const d0 = await op(p, 'st2-duong');
    kiem(d0.diem.length === 4, 'hình đường không đổi khi chọn nút');
    // Thoát chế độ thành phần; Shift + bấm nút khi CHƯA ở chế độ thành phần = vào chế độ Đỉnh.
    await p.evaluate(() => window.__studio.datTP(null));
    const s3 = await manHinh(p, X0 + 35, Z0 - 40, 2);
    await p.keyboard.down('Shift'); await p.mouse.click(s3.x, s3.y); await p.keyboard.up('Shift'); await p.waitForTimeout(400);
    tp = await p.evaluate(() => window.__studio.tp());
    kiem(tp.cheDo === 'dinh' && tp.dinh.includes(3), 'Shift + bấm nút (ngoài chế độ thành phần): vào Đỉnh, chọn nút đó', JSON.stringify(tp));
  },
  async vung() {
    console.log('ST2 (d) - ĐỐI TƯỢNG TRONG VÙNG');
    const p = await moStudio();
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'st2-vung' }));
    await cho(p, () => document.querySelector('#bang-trai .trong-vung'));
    const ds = await p.$$eval('#bang-trai .trong-vung li[data-id]', (l) => l.map((x) => x.dataset.id).sort());
    const h = await p.evaluate(() => document.querySelector('#bang-trai .trong-vung h3').textContent);
    kiem(ds.join(',') === 'st2-a,st2-b,st2-c,st2-d' && /\(4\)/.test(h), 'chọn vùng: liệt kê 4 mô hình trong (đường ngoài không có)', `${h} ${ds}`);
    if (ANH) await p.screenshot({ path: `${ANH}/st2-trong-vung.png`, clip: { x: 1000, y: 0, width: 440, height: 900 } }).catch(() => undefined);
    await p.click('#bang-trai .trong-vung li[data-id="st2-d"] button:text("Ẩn")');
    await p.waitForTimeout(600);
    kiem(!(await soMoHinhVe(p)).includes('st2-d') && await p.evaluate(() => JSON.parse(localStorage.getItem('ban-do-3d.studio-an')).includes('st2-d')), 'Ẩn: dừa không vẽ, nhớ trên máy');
    await p.click('#bang-trai .trong-vung li[data-id="st2-d"] button:text("Hiện")');
    await p.waitForTimeout(600);
    kiem((await soMoHinhVe(p)).includes('st2-d'), 'Hiện: vẽ lại');
    await p.click('#bang-trai .trong-vung li[data-id="st2-c"] button:text("Xóa")');
    await p.waitForTimeout(600);
    kiem(!(await op(p, 'st2-c')), 'Xóa: bỏ khỏi bản nháp');
    await p.keyboard.press('Control+z'); await p.waitForTimeout(500);
    kiem(!!(await op(p, 'st2-c')), 'Ctrl+Z: trả lại');
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'st2-vung' }));
    await cho(p, () => document.querySelector('#bang-trai .trong-vung'));
    await p.click('#bang-trai .trong-vung button:text("Chọn tất cả")');
    kiem((await dangChon(p)).join(',') === 'st2-a,st2-b,st2-c,st2-d', '"Chọn tất cả": chọn 4 mô hình', (await dangChon(p)).join(','));
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'st2-vung' }));
    await cho(p, () => document.querySelector('#bang-trai .trong-vung'));
    await p.click('#bang-trai .trong-vung li[data-id="st2-a"] button:text("Sửa")');
    kiem(await p.evaluate(() => window.__studio.chon()) === 'st2-a', '"Sửa": chọn mô hình đó');
  },
});
