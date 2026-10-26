/**
 * E2 (26/10/2026) - BIẾN ĐỔI HÌNH World Editor. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 *   a - E2a: nút thẻ Sửa của ribbon trên phần chọn: chưa chọn -> báo; lật đông-tây / bắc-nam (lật hai lần = bản gốc, một bước hoàn
 *       tác); co giãn 200% neo tây bắc (khung bao gấp đôi, góc tây bắc đứng yên); căn / phân bố (thiếu đối tượng -> báo); Mảng mở khối
 *       ở bảng trái; lưới cao độ bị bỏ qua có lý do.
 *   b - E2b: CHẾ ĐỘ THÀNH PHẦN: 1 / 2 / 3 khi chưa chọn = công cụ vẽ, khi chọn một hình = đỉnh / cạnh / mặt; bấm + Shift + bấm chọn nhiều
 *       đỉnh, kéo đỉnh = dời cả nhóm (một bước hoàn tác); lật làm tự cắt -> bị chặn; tay cầm 2D dời; Shift + kéo khung chọn đỉnh; đổi sang
 *       Cạnh giữ phần chọn, chèn đỉnh giữa, xóa đỉnh chọn; Mặt chọn cả vòng; Esc lùi từng bậc; tuyến: Cạnh + Delete = tách hai tuyến.
 *   c - E2c: DÁN CHUẨN HOÁ (phím c đã đổi cho bảng khác vẫn Ctrl+C được; Ctrl+C trên phần chọn = điểm gốc + chế độ đặt; bóng mờ theo
 *       chuột; R xoay; bấm đặt đúng gốc, dán liên tiếp; Esc thôi; nút Dán chỉ vào chế độ đặt) + MẶT (đẩy mặt đứng / mặt bằng, lùi quá
 *       bị chặn) + lật theo đường tự vẽ + xoay quanh điểm bấm.
 *   d - E2d (studio): ĐƠN VỊ -> TÒA NHÀ: "Gắn vào tòa nhà" rồi bấm nhà trên bản đồ (bấm đất trống -> báo, Esc thôi); viền tòa khi chọn
 *       ghim; bảng tòa liệt kê + gắn thêm đơn vị (nhiều đơn vị một tòa); Vấn đề "chưa gắn" / "tòa đã dời" + Cập nhật khung; gắn mô hình
 *       (khung = bao lồi lưới thật); Bỏ gắn.
 *   dg - E2d (trò chơi): gói thế giới có hai đơn vị gắn mô hình trụ sở -> một điểm liệt kê cả hai, dịch chuyển tới -> bảng hiện + tòa
 *       tô sáng; đơn vị còn lại của điểm UBND giữ nguyên.
 */
import { ANH, chay, duLieu, kiem, moi, sanSang } from './chung.mjs';

const moStudio = async (kho = {}) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', ...kho }, khung: { width: 1280, height: 860 }, choGame: false });
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
const baoCo = (p, re) => p.waitForFunction((s) => new RegExp(s).test(document.querySelector('#trang-thai')?.textContent ?? ''), re.source, { timeout: 10000 }).then(() => true, () => false);
const bam = async (p, ma) => { await p.click('#rb-the-sua'); await p.click(`#cong-cu [data-r="${ma}"]`); await p.waitForTimeout(150); };
const khung = (p, ids) => p.evaluate((ids) => {
  const pts = window.__studio.ds().filter((t) => ids.includes(t.id)).flatMap((t) => t.vong ?? (typeof t.x === 'number' ? [[t.x, t.z]] : []));
  const xs = pts.map((q) => q[0]); const zs = pts.map((q) => q[1]);
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
}, ids);

const manHinh = (p, x, z, nang = 2) => p.evaluate(([x, z, nang]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z) + nang, z); return r ? { x: r[0], y: r[1] } : null; }, [x, z, nang]);
const choYen = async (p) => { let a = ''; for (let i = 0; i < 60; i += 1) { const b = await p.evaluate(() => window.__studio.may.position.toArray().map((v) => v.toFixed(2)).join()); if (b === a) return; a = b; await p.waitForTimeout(1000); } };
const tp = (p) => p.evaluate(() => window.__studio.tp());
const hinhCua = (p, id) => p.evaluate((id) => { const t = window.__studio.ds().find((q) => q.id === id); return t ? (t.vong ?? t.diem) : null; }, id);
const ccBat = (p, ma) => p.evaluate((ma) => document.querySelector(`#cong-cu [data-cc="${ma}"]`)?.getAttribute('aria-pressed') === 'true', ma);
// Kéo chuột từng bước rồi chờ khung hình (máy không card đồ hoạ 1-3 khung/giây).
const keoChuot = async (p, a, b, shift = false) => {
  if (shift) await p.keyboard.down('Shift');
  await p.mouse.move(a.x, a.y); await p.waitForTimeout(300); await p.mouse.down(); await p.waitForTimeout(300);
  await p.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await p.waitForTimeout(600);
  await p.mouse.move(b.x, b.y, { steps: 4 }); await p.waitForTimeout(600); await p.mouse.up(); await p.waitForTimeout(800);
  if (shift) await p.keyboard.up('Shift');
};
const bamChuot = async (p, s, shift = false) => { if (shift) await p.keyboard.down('Shift'); await p.mouse.click(s.x, s.y); if (shift) await p.keyboard.up('Shift'); await p.waitForTimeout(700); };

const DV = [
  { ma: 'dv-7', ten: 'Phòng Kinh tế', viDo: 10.48329, kinhDo: 105.02384, kieu: 'tru-so' },
  { ma: 'dv-8', ten: 'Phòng Văn hóa - Xã hội', viDo: 10.483214, kinhDo: 105.023953, kieu: 'tru-so' },
];
const bangTrai = (p) => p.evaluate(() => document.querySelector('#bang-trai')?.textContent ?? '');
const bamNut = (p, chu) => p.evaluate((chu) => { const b = [...document.querySelectorAll('#bang-trai button')].find((x) => x.textContent === chu); b?.click(); return Boolean(b); }, chu);
const ganDs = (p) => p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'gan-toa'));
const vanDeMa = (p) => p.waitForTimeout(600).then(() => p.evaluate(() => window.__studio.vanDe().map((v) => `${v.ma}|${v.id}`)));

await chay({
  async d() {
    console.log('E2d - GẮN ĐƠN VỊ VÀO TÒA NHÀ (studio)');
    const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 860 }, choGame: false });
    await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
    await p.route('**/api/ban-do-3d/public*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: { diaDanh: [], donVi: DV } }) }));
    await p.reload();
    await p.waitForFunction(() => window.__studio && window.__studio.gan().ghim['dv:dv-7'], null, { timeout: 180000 });
    const [GX, GZ] = await p.evaluate(() => window.__studio.gan().ghim['dv:dv-7']);
    const [X, Z] = [Math.round(GX) + 25, Math.round(GZ) - 6];
    await p.evaluate(([X, Z]) => {
      const s = window.__studio;
      s.datCongCu('chon');
      s.apLenh([...s.ds(),
        { loai: 'them-nha', id: 'nha-moi-904', kieuNha: 'nha', cao: 9, vong: [[X, Z], [X + 20, Z], [X + 20, Z + 12], [X, Z + 12]] },
        { loai: 'them', id: 'them-904', mo: 'xoai', x: X + 10, z: Z + 45, xoay: 0, co: 1 }]);
      s.kn.datCheDo('2d');
      s.kn.bayToi(X + 10, Z + 20, 160);
    }, [X, Z]);
    await choYen(p); await p.waitForTimeout(3000); await choYen(p);
    kiem((await vanDeMa(p)).some((v) => v === 'don-vi-chua-gan|dv:dv-7'), 'Vấn đề: "Phòng Kinh tế" chưa gắn tòa nhà');

    await p.evaluate(() => window.__studio.datChon({ kieu: 'don-vi', id: 'dv-7' }));
    kiem(/Tòa nhà.*Chưa gắn tòa nhà/.test(await bangTrai(p)), 'bảng đơn vị: khối "Tòa nhà" - chưa gắn');
    kiem(await bamNut(p, 'Gắn vào tòa nhà'), 'nút "Gắn vào tòa nhà"');
    kiem((await p.evaluate(() => window.__studio.gan().cho))?.ma === 'dv-7', 'vào chế độ chờ bấm tòa');
    await p.keyboard.press('Escape');
    kiem((await p.evaluate(() => window.__studio.gan().cho)) === null, 'Esc thôi chế độ gắn');
    await bamNut(p, 'Gắn vào tòa nhà');
    const trong = await manHinh(p, X - 30, Z + 6, 0);
    await bamChuot(p, trong);
    kiem(await baoCo(p, /không phải tòa nhà/), 'bấm đất trống -> báo, vẫn chờ');
    const nha = await manHinh(p, X + 10, Z + 6, 0);
    await bamChuot(p, nha);
    let g = await ganDs(p);
    kiem(g.length === 1 && g[0].toa === 'nha-moi-904' && g[0].ma === 'dv-7' && g[0].cao === 9 && g[0].vong.length === 4, 'bấm khối nhà -> thao tác gan-toa (tòa, cao, khung 4 đỉnh)', JSON.stringify(g[0] ?? null).slice(0, 160));
    kiem((await p.evaluate(() => window.__studio.chon())) === 'dv-7' && (await p.evaluate(() => window.__studio.gan().vien)) >= 2, 'quay lại chọn đơn vị + viền hổ phách quanh tòa');
    kiem(/Gắn vào: Nhà mới/.test(await bangTrai(p)), 'bảng: "Gắn vào: Nhà mới ..."', (await bangTrai(p)).slice(0, 200));
    kiem(!(await vanDeMa(p)).some((v) => v.endsWith('dv:dv-7')), 'hết vấn đề của dv-7');

    // Bảng tòa: liệt kê + gắn thêm đơn vị thứ hai.
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'nha-moi-904' }));
    kiem(/Đơn vị \/ địa danh trong tòa \(1\).*Phòng Kinh tế/.test(await bangTrai(p)), 'bảng tòa: "trong tòa (1)" có Phòng Kinh tế');
    await p.evaluate(() => { const s = [...document.querySelectorAll('#bang-trai label')].find((l) => l.textContent.startsWith('Gắn đơn vị vào tòa này')).querySelector('select'); s.value = 'dv-8'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    g = await ganDs(p);
    kiem(g.length === 2 && g.every((x) => x.toa === 'nha-moi-904'), 'gắn thêm dv-8 vào CÙNG tòa (nhiều đơn vị một tòa)');
    await p.evaluate(() => window.__studio.datChon({ kieu: 'don-vi', id: 'dv-8' }));
    kiem(/Cùng tòa: Phòng Kinh tế/.test(await bangTrai(p)), 'bảng dv-8: "Cùng tòa: Phòng Kinh tế"');

    // Tòa dời -> cảnh báo + Cập nhật khung.
    await p.evaluate(() => { const s = window.__studio; s.apLenh(s.ds().map((t) => (t.id === 'nha-moi-904' ? { ...t, vong: t.vong.map(([x, z]) => [x + 5, z]) } : t))); });
    kiem((await vanDeMa(p)).includes('gan-doi-toa|dv:dv-7'), 'tòa dời 5 m -> Vấn đề "tòa đã dời"');
    await p.evaluate(() => window.__studio.datChon({ kieu: 'don-vi', id: 'dv-7' }));
    kiem(await bamNut(p, 'Cập nhật khung'), 'nút "Cập nhật khung"');
    kiem(!(await vanDeMa(p)).includes('gan-doi-toa|dv:dv-7'), 'cập nhật khung -> hết cảnh báo dv-7');

    // Mô hình: khung = bao lồi lưới thật.
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'them-904' }));
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const s = [...document.querySelectorAll('#bang-trai label')].find((l) => l.textContent.startsWith('Gắn đơn vị vào tòa này')).querySelector('select'); s.value = 'dv-8'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    g = await ganDs(p);
    const m = g.find((x) => x.ma === 'dv-8');
    kiem(m?.toa === 'them-904' && m.vong.length >= 3 && m.cao > 1, 'gắn dv-8 sang mô hình: khung bao lồi + cao từ lưới', JSON.stringify(m ?? null).slice(0, 160));
    kiem((await ganDs(p)).filter((x) => x.ma === 'dv-8').length === 1, 'gắn lại thay liên kết cũ (một đơn vị một tòa)');

    await p.evaluate(() => window.__studio.datChon({ kieu: 'don-vi', id: 'dv-7' }));
    await bamNut(p, 'Bỏ gắn');
    kiem(!(await ganDs(p)).some((x) => x.ma === 'dv-7'), 'Bỏ gắn -> mất liên kết dv-7');
    await p.keyboard.press('Control+z');
    kiem((await ganDs(p)).some((x) => x.ma === 'dv-7'), 'Ctrl+Z khôi phục liên kết');
    await p.context().close();
  },
  async dg() {
    console.log('E2d - TRÒ CHƠI: điểm theo tòa + tô sáng');
    const patch = { v: 1, o: { '-7_-5': [
      { loai: 'them', id: 'them-1', mo: 'tru-so', x: -1677.2, z: -1044, xoay: 0, co: 1 },
      { loai: 'gan-toa', id: 'gan:dv:dv-3', kieu: 'dv', ma: 'dv-3', toa: 'them-1', x: -1677.2, z: -1044, cao: 12, vong: [[-1689, -1053], [-1665, -1053], [-1665, -1035], [-1689, -1035]] },
      { loai: 'gan-toa', id: 'gan:dv:dv-11', kieu: 'dv', ma: 'dv-11', toa: 'them-1', x: -1677.2, z: -1044, cao: 12, vong: [[-1689, -1053], [-1665, -1053], [-1665, -1035], [-1689, -1035]] },
    ] } };
    const p = await moi('/tham-quan.html', { mayChu: duLieu('ban-do-3d-public-phase-2.json'), tuyen: [['**/api/the-gioi*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: { bam: 'thu-e2d', patch } }) })]] });
    await sanSang(p);
    await p.click('#mo-dich-chuyen');
    const ds = await p.evaluate(() => [...document.querySelectorAll('#dich-chuyen-ds li button:first-child')].map((b) => b.textContent));
    kiem(ds.some((t) => t.includes('Ban Xây dựng Đảng')) && ds.some((t) => t.includes('Đảng ủy - HĐND')), 'danh sách: điểm "Ban Xây dựng Đảng" (theo tòa) + điểm UBND còn lại', ds.join(' / ').slice(0, 300));
    kiem(!ds.some((t) => t.includes('Trạm Y tế')), 'Trạm Y tế gắn cùng tòa -> không còn điểm riêng');
    await p.evaluate(() => [...document.querySelectorAll('#dich-chuyen-ds li button:first-child')].find((b) => b.textContent.includes('Ban Xây dựng Đảng')).click());
    const ok = await p.waitForFunction(() => window.__do?.poiGan === 'Ban Xây dựng Đảng' && window.__toSangToa?.() === 'them-1', null, { timeout: 120000 }).then(() => true, () => false);
    kiem(ok, 'dịch chuyển tới -> bảng điểm hiện + tòa them-1 tô sáng', JSON.stringify(await p.evaluate(() => ({ g: window.__do?.poiGan, t: window.__toSangToa?.(), x: window.__do?.x, z: window.__do?.z }))));
    const dv = await p.evaluate(() => [...document.querySelectorAll('#dia-danh-don-vi li.don-vi')].map((l) => l.textContent));
    kiem(dv.some((t) => t.includes('Ban Xây dựng Đảng')) && dv.some((t) => t.includes('Trạm Y tế')), 'bảng thông tin liệt kê MỌI đơn vị cùng tòa', dv.join(' / '));
    if (ANH) { await p.mouse.move(550, 350); for (let i = 0; i < 8; i += 1) { await p.mouse.wheel(0, 600); await p.waitForTimeout(400); } await p.waitForTimeout(5000); await p.screenshot({ path: `${ANH}/e2d-to-sang.png` }); }
    await p.context().close();
  },
  async c() {
    console.log('E2c - DÁN CHUẨN HOÁ + MẶT');
    // Phím "c" (bảng Thay đổi) bị đổi sang... chính "c" của phím b: Ctrl+C KHÔNG được đi qua bảng đổi phím.
    const p = await moStudio({ 'ban-do-3d.studio-phim': JSON.stringify({ b: 'c' }) });
    const [X, Z] = [-1900, -1600];
    await p.evaluate(([X, Z]) => {
      const s = window.__studio;
      s.datCongCu('chon');
      s.apLenh([...s.ds(),
        { loai: 'them-nha', id: 'nha-moi-903', kieuNha: 'nha', cao: 6, vong: [[X, Z], [X + 20, Z], [X + 20, Z + 12], [X, Z + 12]] },
        { loai: 'them', id: 'them-903', mo: 'xoai', x: X + 10, z: Z + 40, xoay: 0, co: 1 }]);
      s.kn.datCheDo('2d');
      s.kn.bayToi(X + 40, Z + 20, 170);
    }, [X, Z]);
    await choYen(p); await p.waitForTimeout(3000); await choYen(p);
    const dem = () => p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'them-nha').length);
    const n0 = await dem();

    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'nha-moi-903' })); await p.waitForTimeout(500);
    const trenNha = await manHinh(p, X + 4, Z + 3, 0);
    await p.mouse.move(trenNha.x, trenNha.y, { steps: 3 }); await p.waitForTimeout(1200);
    await p.keyboard.press('Control+c'); await p.waitForTimeout(400);
    let d = await p.evaluate(() => window.__studio.dan());
    // Tia trúng MÁI (cao 6 m) nên lệch điểm đất cùng điểm ảnh vài mét - vẫn phải KHÁC tâm nhóm (X+10, Z+6).
    kiem(Boolean(d.dat) && d.goc && Math.hypot(d.goc[0] - (X + 4), d.goc[1] - (Z + 3)) < 3 && Math.hypot(d.goc[0] - (X + 10), d.goc[1] - (Z + 6)) > 4, 'Ctrl+C (phím c đã đổi) trên nhà: điểm gốc = con trỏ (bắt mái), vào chế độ đặt', `${JSON.stringify(d)} ${await p.evaluate(() => document.querySelector('#toa-do').textContent)}`);

    const dich = await manHinh(p, X + 60, Z + 3, 0);
    await p.mouse.move(dich.x, dich.y, { steps: 4 }); await p.waitForTimeout(1500);
    d = await p.evaluate(() => window.__studio.dan());
    kiem(d.bong >= 2, `rê chuột: bóng mờ hiện (${d.bong} lớp)`);
    await p.keyboard.press('r'); await p.waitForTimeout(300);
    kiem((await p.evaluate(() => window.__studio.dan())).dat.quay === -1, 'R: xoay bóng 90 độ (kim đồng hồ)');
    await p.mouse.click(dich.x, dich.y); await p.waitForTimeout(1000);
    const moi1 = await p.evaluate(() => { const s = window.__studio; return s.ds().find((t) => t.id === s.dangChon()[0]); });
    // Gốc (X+4, Z+3) rơi vào điểm bấm; góc nhà (X, Z) lệch (-4, -3) xoay 90 độ kim đồng hồ -> (+3, -4).
    const goc1 = moi1?.vong?.[0];
    kiem(goc1 && Math.hypot(goc1[0] - (X + 60 + 3), goc1[1] - (Z + 3 - 4)) < 1.5, 'bấm: đặt bản dán đúng gốc + xoay', JSON.stringify(goc1));
    const dich2 = await manHinh(p, X + 60, Z + 40, 0);
    await p.mouse.move(dich2.x, dich2.y, { steps: 3 }); await p.waitForTimeout(1000);
    await p.keyboard.press('Control+v'); await p.waitForTimeout(800);
    kiem(await dem() === n0 + 2, 'dán liên tiếp (Ctrl+V lần hai)');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    d = await p.evaluate(() => window.__studio.dan());
    kiem(!d.dat && d.bong === 0, 'Esc: thôi chế độ đặt, bóng tắt');
    await p.click('#rb-the-trang-chu'); await p.click('#cong-cu [data-r="dan"]'); await p.waitForTimeout(300);
    kiem(Boolean((await p.evaluate(() => window.__studio.dan())).dat) && await dem() === n0 + 2, 'nút Dán: vào chế độ đặt, KHÔNG dán giữa khung');
    await p.keyboard.press('Escape');

    // MẶT
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'nha-moi-903' })); await p.waitForTimeout(500);
    await bam(p, 'day-mat');
    kiem(await p.evaluate(() => document.querySelector('#bang-trai details.day-mat')?.open === true), 'Đẩy mặt: mở khối Mặt ở bảng trái');
    const datO = (lop, nhan, v) => p.evaluate(([lop, nhan, v]) => {
      const k = document.querySelector(`#bang-trai details.${lop}`);
      const l = [...k.querySelectorAll('label')].find((x) => x.textContent.startsWith(nhan));
      const i = l.querySelector('input, select'); i.value = String(v);
      i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
    }, [lop, nhan, v]);
    const bamNut = (lop, chu) => p.evaluate(([lop, chu]) => [...document.querySelectorAll(`#bang-trai details.${lop} button`)].find((b) => b.textContent === chu).click(), [lop, chu]);
    await datO('day-mat', 'Mặt đứng', 1); await p.waitForTimeout(500);
    kiem(JSON.stringify((await tp(p)).canh) === '[1]', 'chọn mặt đứng 2 = chọn cạnh đó (chế độ Cạnh, thấy trên bản đồ)');
    await datO('day-mat', 'Khoảng', 3);
    await bamNut('day-mat', 'Đẩy ra'); await p.waitForTimeout(500);
    let h = await hinhCua(p, 'nha-moi-903');
    kiem(h[1][0] === X + 23 && h[2][0] === X + 23 && h[0][0] === X, 'đẩy mặt đông ra 3 m', JSON.stringify(h));
    kiem(await baoCo(p, /đẩy mặt đông 3 m/), 'báo hướng mặt');
    await datO('day-mat', 'Khoảng', 40);
    await bamNut('day-mat', 'Lùi vào'); await p.waitForTimeout(300);
    kiem(await baoCo(p, /Không đẩy được/) && (await hinhCua(p, 'nha-moi-903'))[1][0] === X + 23, 'lùi quá -> bị chặn, hình giữ');
    await datO('day-mat', 'Mặt bằng', 2.5);
    await bamNut('day-mat', 'Đẩy mặt bằng'); await p.waitForTimeout(300);
    kiem(await p.evaluate(() => window.__studio.ds().find((t) => t.id === 'nha-moi-903').cao) === 8.5, 'đẩy mặt bằng: cao 6 -> 8,5 m');

    // LẬT THEO ĐƯỜNG + XOAY QUANH ĐIỂM (mô hình 3D)
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
    await p.evaluate(() => window.__studio.chonNhieu(['them-903'])); await p.waitForTimeout(300);
    const mo0 = await p.evaluate(() => { const t = window.__studio.ds().find((q) => q.id === 'them-903'); return [t.x, t.z]; });
    await bam(p, 'lat-duong');
    kiem((await p.evaluate(() => window.__studio.dan())).layDiem === 'lat', 'Lật theo đường: chờ bấm hai điểm');
    await bamChuot(p, await manHinh(p, X - 20, Z + 30, 0));
    await bamChuot(p, await manHinh(p, X + 80, Z + 30, 0));
    const mo1 = await p.evaluate(() => { const t = window.__studio.ds().find((q) => q.id === 'them-903'); return [t.x, t.z]; });
    kiem(await baoCo(p, /Đã lật theo đường 1/) && Math.abs(mo1[0] - mo0[0]) < 1.5 && Math.abs(mo1[1] - (Z + 20)) < 1.5, 'lật qua trục đông-tây tự vẽ z = Z+30: mô hình Z+40 -> Z+20', JSON.stringify(mo1));
    await bam(p, 'xoay-diem');
    await bamChuot(p, await manHinh(p, mo1[0], mo1[1] - 20, 0));
    const mo2 = await p.evaluate(() => { const t = window.__studio.ds().find((q) => q.id === 'them-903'); return [t.x, t.z, t.xoay]; });
    // +90 độ (kim đồng hồ): điểm ở NAM tâm 20 m -> sang TÂY tâm.
    kiem(await baoCo(p, /Đã xoay 90° quanh điểm 1/) && Math.abs(mo2[0] - (mo1[0] - 20)) < 1.5 && Math.abs(mo2[1] - (mo1[1] - 20)) < 1.5, 'xoay 90 độ quanh điểm bấm', JSON.stringify(mo2));
    await p.context().close();
  },
  async b() {
    console.log('E2b - CHẾ ĐỘ THÀNH PHẦN (ĐỈNH / CẠNH / MẶT)');
    const p = await moStudio();
    const [X, Z] = [-1900, -1600];
    await p.evaluate(([X, Z]) => {
      const s = window.__studio;
      s.datCongCu('chon');
      s.apLenh([...s.ds(),
        { loai: 'vung', id: 'vung-902', kieu: 'ruong-lua', vong: [[X, Z], [X + 40, Z], [X + 40, Z + 40], [X, Z + 40]] },
        { loai: 'ha-tang', id: 'ht-902', kieu: 'pin-mat-troi', diem: [[X, Z + 80], [X + 20, Z + 80], [X + 40, Z + 80], [X + 60, Z + 80]] }]);
      s.kn.bayToi(X + 25, Z + 40, 170);
    }, [X, Z]);
    await choYen(p);
    await p.mouse.move(640, 500);
    await p.keyboard.press('3');
    kiem(await ccBat(p, 'vung'), 'chưa chọn gì: phím 3 = công cụ Vùng (như cũ)');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);

    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'vung-902' })); await p.waitForTimeout(500);
    await p.keyboard.press('1');
    kiem((await tp(p)).cheDo === 'dinh' && await ccBat(p, 'chon'), 'chọn một vùng: phím 1 = chế độ Đỉnh (không đổi công cụ)');
    await bamChuot(p, await manHinh(p, X + 40, Z));
    await bamChuot(p, await manHinh(p, X + 40, Z + 40), true);
    kiem(JSON.stringify((await tp(p)).dinh) === '[1,2]', 'bấm + Shift + bấm: chọn 2 đỉnh', JSON.stringify((await tp(p)).dinh));
    kiem(await p.evaluate(() => !document.querySelector('.gizmo-tp').hidden), 'tay cầm 2D hiện ở tâm phần chọn');

    const goc = await hinhCua(p, 'vung-902');
    await keoChuot(p, await manHinh(p, X + 40, Z), await manHinh(p, X + 52, Z, 0));
    let h = await hinhCua(p, 'vung-902');
    kiem(Math.abs(h[1][0] - h[2][0]) < 0.05 && h[1][0] - goc[1][0] > 6 && h[2][0] - goc[2][0] > 6 && JSON.stringify([h[0], h[3]]) === JSON.stringify([goc[0], goc[3]]), 'kéo một đỉnh chọn = dời CẢ HAI, đỉnh khác đứng yên', JSON.stringify(h));
    await p.mouse.move(640, 300); await p.keyboard.press('Control+z'); await p.waitForTimeout(600);
    kiem(JSON.stringify(await hinhCua(p, 'vung-902')) === JSON.stringify(goc), 'Ctrl+Z: một bước hoàn tác');

    await p.evaluate(() => { document.querySelector('#rb-the-sua').click(); document.querySelector('#cong-cu [data-r="lat-bac-nam"]').click(); });
    kiem(await baoCo(p, /tự cắt/), 'lật bắc-nam hai đỉnh của vuông = nơ bướm -> bị chặn, báo tự cắt');
    kiem(JSON.stringify(await hinhCua(p, 'vung-902')) === JSON.stringify(goc), 'hình giữ nguyên khi bị chặn');

    const g = await p.evaluate(() => { const r = document.querySelector('.gizmo-tp .tp-doi').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const dich = await manHinh(p, X + 40, Z + 20 - 10, 0); const tam = await manHinh(p, X + 40, Z + 20, 0);
    await keoChuot(p, g, { x: g.x + dich.x - tam.x, y: g.y + dich.y - tam.y });
    h = await hinhCua(p, 'vung-902');
    kiem(goc[1][1] - h[1][1] > 6 && goc[2][1] - h[2][1] > 6 && JSON.stringify(h[0]) === JSON.stringify(goc[0]), 'tay cầm vuông: dời các đỉnh chọn về bắc', JSON.stringify(h));
    await p.mouse.move(640, 300); await p.keyboard.press('Control+z'); await p.waitForTimeout(600);

    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    kiem((await tp(p)).cheDo === 'dinh' && !(await tp(p)).dinh.length, 'Esc lần 1: bỏ phần chọn đỉnh, còn chế độ');
    const a = await manHinh(p, X - 8, Z - 8, 0); const b = await manHinh(p, X + 8, Z + 48, 0);
    await keoChuot(p, a, b, true);
    kiem(JSON.stringify((await tp(p)).dinh) === '[0,3]', 'Shift + kéo khung: chọn 2 đỉnh phía tây', JSON.stringify((await tp(p)).dinh));
    await p.keyboard.press('2'); await p.waitForTimeout(300);
    let t = await tp(p);
    kiem(t.cheDo === 'canh' && JSON.stringify(t.canh) === '[3]', 'phím 2: chế độ Cạnh giữ phần chọn (cạnh tây)', JSON.stringify(t));
    await p.evaluate(() => document.querySelector('#cong-cu [data-r="tp-chen"]').click()); await p.waitForTimeout(500);
    h = await hinhCua(p, 'vung-902'); t = await tp(p);
    kiem(h.length === 5 && Math.abs(h[4][0] - X) < 0.01 && Math.abs(h[4][1] - (Z + 20)) < 0.01 && t.cheDo === 'dinh' && JSON.stringify(t.dinh) === '[4]', 'Chèn đỉnh giữa cạnh: 5 đỉnh, chọn sẵn đỉnh mới', JSON.stringify(h[4]));
    await p.keyboard.press('Delete'); await p.waitForTimeout(500);
    kiem((await hinhCua(p, 'vung-902')).length === 4, 'Delete: xóa đỉnh chọn (giữ một hình)');
    await p.keyboard.press('3'); await p.waitForTimeout(300);
    kiem((await tp(p)).dinh.length === 4, 'phím 3: chế độ Mặt chọn cả vòng');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    kiem((await tp(p)).cheDo === null && await p.evaluate(() => window.__studio.chon()) === 'vung-902', 'Esc: thoát chế độ, còn chọn vùng');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.keyboard.press('2');
    kiem(await ccBat(p, 'duong'), 'bỏ chọn rồi phím 2 = công cụ Đường (ngữ cảnh tách đúng)');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);

    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'ht-902' })); await p.waitForTimeout(500);
    await p.keyboard.press('3');
    kiem(await baoCo(p, /Mặt chỉ cho nhà \/ vùng/), 'tuyến: phím 3 -> báo Mặt chỉ cho hình khép');
    await p.keyboard.press('2'); await p.waitForTimeout(300);
    await bamChuot(p, await manHinh(p, X + 30, Z + 80));
    kiem(JSON.stringify((await tp(p)).canh) === '[1]', 'tuyến chế độ Cạnh: bấm chấm giữa = chọn cạnh 2', JSON.stringify(await tp(p)));
    await p.keyboard.press('Delete'); await p.waitForTimeout(600);
    const hai = await p.evaluate(() => window.__studio.ds().filter((q) => q.loai === 'ha-tang' && q.kieu === 'pin-mat-troi' && q.diem.some((d) => d[1] > -1530 && d[1] < -1510)).length);
    kiem(hai === 2, 'Delete cạnh giữa tuyến -> tách hai tuyến (hàm E0)', String(hai));
    await p.context().close();
  },
  async a() {
    console.log('E2a - LẬT / CO GIÃN / MẢNG / CĂN TỪ RIBBON');
    const p = await moStudio();
    await p.evaluate(() => {
      const s = window.__studio;
      s.datCongCu('chon');
      s.apLenh([...s.ds(),
        { loai: 'them-nha', id: 'nha-moi-901', kieuNha: 'nha', cao: 4.5, vong: [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]] },
        { loai: 'vung', id: 'vung-901', kieu: 'ruong-lua', vong: [[20, 0], [30, 0], [30, 10], [20, 10]] },
        { loai: 'luoi-cao', id: 'dh-901', x0: 40, z0: 40, buoc: 2, cot: 2, hang: 2, min: 0, max: 1, du: 'AAAAAAAAAAA=', cheDo: 'thay' }]);
    });
    await bam(p, 'lat-dong-tay');
    kiem(await baoCo(p, /Chọn đối tượng trước/), 'chưa chọn -> báo chọn trước');

    const ids = ['nha-moi-901', 'vung-901'];
    await p.evaluate((ids) => window.__studio.chonNhieu(ids), ids);
    const goc = await p.evaluate(() => JSON.stringify(window.__studio.ds()));
    const k0 = await khung(p, ids);
    await bam(p, 'lat-dong-tay');
    const nha1 = await p.evaluate(() => window.__studio.ds().find((t) => t.id === 'nha-moi-901').vong);
    kiem(await baoCo(p, /Đã lật đông-tây 2 đối tượng/), 'lật đông-tây 2 đối tượng (báo)');
    kiem(JSON.stringify(await khung(p, ids)) === JSON.stringify(k0) && nha1.some((q) => q[0] === 30), 'lật quanh tâm chung: khung bao giữ, nhà sang phía đông', JSON.stringify(nha1));
    await bam(p, 'lat-dong-tay');
    kiem(await p.evaluate(() => JSON.stringify(window.__studio.ds())) === goc, 'lật hai lần = bản gốc');
    await bam(p, 'lat-bac-nam');
    await p.keyboard.press('Control+z');
    kiem(await p.evaluate(() => JSON.stringify(window.__studio.ds())) === goc, 'lật bắc-nam + Ctrl+Z = bản gốc (một bước hoàn tác)');

    await bam(p, 'co-gian-hinh');
    const mo = await p.evaluate(() => document.querySelector('#bang-trai details.bien-doi')?.open === true);
    kiem(mo, 'Co giãn hình: mở khối "Lật / co giãn" ở bảng trái');
    await p.evaluate(() => {
      const k = document.querySelector('#bang-trai details.bien-doi');
      for (const i of k.querySelectorAll('input[type=number]')) { i.value = '200'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }
      const s = k.querySelector('select'); s.value = 'tay-bac'; s.dispatchEvent(new Event('change', { bubbles: true }));
      [...k.querySelectorAll('button')].find((b) => b.textContent === 'Co giãn').click();
    });
    const k1 = await khung(p, ids);
    kiem(k1[0] === k0[0] && k1[1] === k0[1] && k1[2] === k0[0] + (k0[2] - k0[0]) * 2 && k1[3] === k0[1] + (k0[3] - k0[1]) * 2, `co giãn 200% neo tây bắc: ${JSON.stringify(k0)} -> ${JSON.stringify(k1)}`);
    await p.keyboard.press('Control+z');

    await bam(p, 'phan-bo-x');
    kiem(await baoCo(p, /từ 3 đối tượng/), 'phân bố với 2 đối tượng -> báo cần 3');
    await bam(p, 'can-tay');
    const c = await p.evaluate(() => window.__studio.ds().filter((t) => ['nha-moi-901', 'vung-901'].includes(t.id)).map((t) => t.vong.reduce((a, q) => a + q[0], 0) / t.vong.length));
    kiem(Math.abs(c[0] - c[1]) < 0.02, `căn tây: tâm x bằng nhau (${c.map((x) => x.toFixed(2)).join(', ')})`);
    await p.keyboard.press('Control+z');

    await p.evaluate(() => window.__studio.chonNhieu(['nha-moi-901', 'dh-901']));
    await bam(p, 'lat-bac-nam');
    kiem(await baoCo(p, /Đã lật bắc-nam 1 đối tượng; bỏ qua 1 \(lưới cao độ/), 'lưới cao độ bị bỏ qua có lý do');
    await p.keyboard.press('Control+z');

    await p.evaluate(() => window.__studio.chonNhieu(['nha-moi-901']));
    await p.waitForTimeout(200);
    await bam(p, 'mang');
    kiem(await p.evaluate(() => document.querySelector('#bang-trai details.mang')?.open === true), 'Mảng: mở khối "Mảng / nhân bản"');
    await p.context().close();
  },
});
