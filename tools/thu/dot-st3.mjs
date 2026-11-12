/**
 * ST3 (12/11/2026) - STUDIO DỰNG 3D ĐÚNG NHƯ TRÒ CHƠI + ĐẶT CHỒNG. Cách chạy: đầu `chung.mjs` (cần dev server). ANH= lưu ảnh.
 *   dung3d - bản nháp có sông, mương, mặt nước, ruộng lúa, hàng rào, ổ gà, biển báo, đường có dải phân cách: studio dựng bằng bộ dựng
 *            của trò chơi (lưới `ha-tang-luoi`, `nuoc-muong`, `st3-nuoc` có mặt sông / mặt nước, vùng có mặt phủ + cọc, hư hỏng,
 *            biển báo, dải phân cách), mực nước sông / mặt nước đúng luật, tắt lớp Nước ẩn mặt nước; ẩn sông (Outliner) -> mặt sông mất.
 *   chong  - "Xếp chồng": bấm 3 lần cùng chỗ -> 3 ô tô, mỗi chiếc nằm trên đỉnh chiếc trước; "Bám mặt đất": bấm tiếp -> nằm đất.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const X0 = -1900; const Z0 = -1590;
const nhap = { v: 1, o: { '-8_-7': [
  { loai: 'ha-tang', id: 'st3-song', kieu: 'song', diem: [[X0 - 120, Z0 + 60], [X0 + 120, Z0 + 60]], rong: 24 },
  { loai: 'ha-tang', id: 'st3-muong', kieu: 'muong', diem: [[X0 - 60, Z0 - 60], [X0 + 60, Z0 - 60]] },
  { loai: 'vung', id: 'st3-ho', kieu: 'mat-nuoc', vong: [[X0 + 60, Z0 - 40], [X0 + 90, Z0 - 40], [X0 + 90, Z0 - 10], [X0 + 60, Z0 - 10]] },
  { loai: 'vung', id: 'st3-ruong', kieu: 'ruong-lua', vong: [[X0 - 90, Z0 - 40], [X0 - 50, Z0 - 40], [X0 - 50, Z0 - 10], [X0 - 90, Z0 - 10]], mucNuoc: 0.1 },
  { loai: 'vung', id: 'st3-rao', kieu: 'hang-rao', vong: [[X0 - 40, Z0 + 10], [X0 - 10, Z0 + 10], [X0 - 10, Z0 + 30], [X0 - 40, Z0 + 30]] },
  { loai: 'hu-hong', id: 'st3-hh', kieu: 'o-voi', x: X0 + 20, z: Z0 - 100, r: 1.5, sau: 0.25 },
  { loai: 'bien-bao', id: 'st3-bien', kieu: 'tre-em', x: X0 + 30, z: Z0 - 95, huong: 0 },
  { loai: 'them-duong', id: 'st3-duong', cap: 'tertiary', rong: 10, ten: 'Đường ST3', diem: [[X0 - 20, Z0 - 100], [X0 + 60, Z0 - 100]], phanCach: { kieu: 'bon-hoa', viTri: 'giua' } },
] } };
const moStudio = async (khung = { width: 1440, height: 900 }) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.studio-nhap': JSON.stringify(nhap), 'ban-do-3d.studio-an-loai': '[]', 'ban-do-3d.studio-an': '[]', 'ban-do-3d.studio-bam-mat': '0' }, khung, choGame: false });
  p.setDefaultTimeout(120000);
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload({ timeout: 180000 });
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  await p.waitForSelector('#tab-trai');
  return p;
};
const cho = (p, f, a, ms = 30000) => p.waitForFunction(f, a, { timeout: ms }).catch(() => undefined);
const st3 = (p) => p.evaluate(() => window.__studio.st3());
/** Tên + số lưới của các vật thể có tên trong cảnh (để biết bộ dựng nào của trò chơi đã chạy). */
const coTen = (p, ten) => p.evaluate((ten) => { let n = 0; window.__studio.canh.traverse((o) => { if (o.name === ten && o.visible !== false) n += 1; }); return n; }, ten);
const luoiTrong = (p, ten) => p.evaluate((ten) => { const g = window.__studio.canh.getObjectByName(ten); if (!g) return -1; let n = 0; g.traverse((o) => { if (o.isMesh) n += 1; }); return g.visible ? n : 0; }, ten);
const manHinh = (p, x, z) => p.evaluate(([x, z]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z), z); return r ? { x: r[0], y: r[1] } : null; }, [x, z]);
/** Bấm lên CANVAS tại điểm màn hình: nhãn gợi ý của công cụ vừa chọn có thể che đúng chỗ một lúc - chờ nó đi rồi mới bấm. */
const bamCanvas = async (p, m) => {
  await p.mouse.move(m.x, m.y);
  await p.waitForFunction(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', [m.x, m.y], { timeout: 20000 }).catch(() => console.log('  (điểm bấm vẫn bị che)'));
  await p.mouse.click(m.x, m.y);
};
const bayVaCho = async (p, x, z, kc) => {
  await p.evaluate(([x, z, kc]) => { const k = window.__studio.kn; k.datCheDo('2d'); k.veBac(); k.bayToi(x, z, kc); }, [x, z, kc]);
  await p.waitForFunction(([x, z]) => { const t = window.__studio.quyDao.target; return Math.hypot(t.x - x, t.z - z) < 1; }, [x, z], { timeout: 120000 }).catch(() => console.log('  (camera chưa tới đích sau 2 phút)'));
  for (let i = 0, cu = ''; i < 40; i += 1) { await p.waitForTimeout(1500); const m = JSON.stringify(await manHinh(p, x + 20, z)); if (m === cu) break; cu = m; }
};

await chay({
  async dung3d() {
    console.log('ST3 (a) - DỰNG 3D BẰNG BỘ DỰNG CỦA TRÒ CHƠI');
    const p = await moStudio();
    await cho(p, () => window.__studio.st3().lop && window.__studio.st3().lop.huHong > 0 && window.__studio.st3().lop.vung > 0, null, 90000);
    const s = await st3(p);
    kiem(s.lop && s.lop.vung >= 2, 'vùng: ruộng + hàng rào dựng bằng `dungVung` (mặt phủ, cọc, thanh)', JSON.stringify(s.lop));
    kiem(s.lop?.huHong === 1, 'ổ voi: lưới lõm `luoiHuHong` (không chỉ vòng cam)');
    kiem(s.lop?.bienBao === 1, 'biển báo: cột + mặt biển `dungBienBao`');
    kiem(s.lop?.phanCach === 1, 'đường có dải phân cách: `dungDaiPhanCach`');
    kiem(await coTen(p, 'ha-tang-luoi') >= 1 && await coTen(p, 'nuoc-muong') >= 1, 'mương: lưới hạ tầng + mặt nước mương của `dungLopHaTang`');
    // Lớp nước: hồ OSM + 1 mặt nước + các đoạn sông (~60 m mỗi đoạn, 240 m -> >= 4).
    const soSong = await p.evaluate(() => window.__studio.st3().khoet.length);
    kiem(soSong >= 5, `sông / kênh + mặt nước vào lớp nước (${soSong} đoạn mới)`, JSON.stringify(s.khoet.slice(0, 6)));
    const nuoc = await luoiTrong(p, 'st3-nuoc');
    kiem(nuoc >= s.ho && s.ho >= soSong, `mặt nước dựng bằng \`dungMatNuoc\` (${nuoc} lưới / ${s.ho} hồ)`);
    // Sông hẹp (< 30 m) -> mực = đất CAO nhất của đoạn + 4 cm: mặt nước nổi trên đất ở tim từng đoạn (nhìn thấy, không chìm).
    const lech = await p.evaluate(() => window.__studio.st3().khoet.slice(1).map(([m, x, z]) => Math.round((m - window.__studio.caoTai(x, z)) * 100) / 100));
    kiem(lech.length >= 4 && lech.every((d) => d >= -0.01), 'mực từng đoạn sông >= mặt đất ở tim đoạn', JSON.stringify(lech));
    await bayVaCho(p, X0, Z0 - 20, 260);
    if (ANH) await p.screenshot({ path: `${ANH}/st3-dung3d.png` }).catch(() => undefined);
    // Tắt lớp Nước (bảng Lớp) -> mặt nước ẩn; bật lại -> hiện.
    const tat = await p.evaluate(() => { const g = window.__studio.canh.getObjectByName('st3-nuoc'); return g ? g.visible : null; });
    kiem(tat === true, 'lớp nước đang hiện');
    // Ẩn sông bằng danh sách lọc (Outliner): áp danh sách không có sông -> mặt sông biến mất sau 150 ms.
    const truoc = s.khoet.length;
    await p.evaluate(() => { const s = window.__studio; s.apLenh(s.ds().filter((t) => t.id !== 'st3-song')); s.st3Dung(); });
    await cho(p, (n) => window.__studio.st3().khoet.length < n, truoc);
    const sau = await st3(p);
    kiem(sau.khoet.length === 1, 'xóa sông -> lớp nước chỉ còn mặt nước khoanh', String(sau.khoet.length));
    await p.keyboard.press('Control+z'); await p.waitForTimeout(400);
    await p.evaluate(() => window.__studio.st3Dung());
    kiem((await st3(p)).khoet.length === truoc, 'Ctrl+Z -> sông quay lại');
    await p.close();
  },
  async chong() {
    console.log('ST3 (b) - ĐẶT CHỒNG');
    const p = await moStudio();
    const x = X0 + 10; const z = Z0 - 40;
    await bayVaCho(p, x, z, 90);
    // Cú bấm ĐẦU TIÊN lên khung sau khi mở trang không tới bộ xử lý bản đồ (có sẵn trước ST3, ngoài phạm vi) - bấm khởi động một
    // lần ở công cụ Chọn, chỗ trống xa điểm thử.
    const kd = await manHinh(p, x + 40, z + 30);
    await p.mouse.click(kd.x, kd.y); await p.waitForTimeout(1500);
    await p.evaluate(() => window.__studio.chonMau('o-to'));
    kiem((await st3(p)).cheDoDat === 'xep-chong', 'mặc định: Xếp chồng');
    kiem(await p.$eval('#trai', (e) => /Khi đặt/.test(e.textContent ?? '') && /Xếp chồng/.test(e.textContent ?? '')).catch(() => false), 'bảng Đặt mô hình 3D có ô "Khi đặt"');
    const dsOto = () => p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'them' && t.mo === 'o-to').map((t) => ({ x: t.x, z: t.z, y: t.y ?? null })));
    for (let i = 1; i <= 3; i += 1) {
      const m = await manHinh(p, x, z);
      await bamCanvas(p, m);
      await cho(p, (n) => window.__studio.ds().filter((t) => t.loai === 'them' && t.mo === 'o-to').length >= n, i);
      // Bỏ chọn chiếc vừa đặt (tay cầm của nó nằm đúng chỗ bấm tiếp) rồi chọn lại mẫu.
      await p.evaluate(() => { window.__studio.datChon(null); window.__studio.chonMau('o-to'); });
      await p.waitForTimeout(300);
    }
    const ds = await dsOto();
    const dat = await p.evaluate(([x, z]) => window.__studio.caoTai(x, z), [ds[0]?.x ?? x, ds[0]?.z ?? z]);
    kiem(ds.length === 3, '3 lần bấm -> 3 ô tô', JSON.stringify(ds));
    kiem(ds[0]?.y === null && ds[1]?.y > dat + 0.5 && ds[2]?.y > ds[1]?.y + 0.5, 'chiếc 1 bám đất, chiếc 2 trên nóc chiếc 1, chiếc 3 trên nóc chiếc 2', JSON.stringify({ dat, y: ds.map((t) => t.y) }));
    if (ANH) await p.screenshot({ path: `${ANH}/st3-chong.png` }).catch(() => undefined);
    // Đổi sang "Bám mặt đất" ở bảng trái -> bấm cùng chỗ: không lưu y.
    await cho(p, () => /Khi đặt/.test(document.querySelector('#trai')?.textContent ?? ''));
    await p.selectOption('#trai label:has-text("Khi đặt") select', 'bam-dat');
    kiem(await p.evaluate(() => localStorage.getItem('ban-do-3d.studio-che-do-dat')) === 'bam-dat', 'nhớ chế độ trên máy');
    const m = await manHinh(p, x, z);
    await bamCanvas(p, m);
    await cho(p, () => window.__studio.ds().filter((t) => t.loai === 'them' && t.mo === 'o-to').length >= 4);
    const ds4 = await dsOto();
    kiem(ds4.length === 4 && ds4[3].y === null, '"Bám mặt đất": chiếc 4 nằm đất (không y)', JSON.stringify(ds4[3]));
    await p.close();
  },
});
