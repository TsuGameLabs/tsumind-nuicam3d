/**
 * ST10 (14/11/2026) - TÀI NGUYÊN SINH TỪ MÃ ở studio. Cách chạy: đầu `chung.mjs` (cần dev server). ANH= lưu ảnh.
 *   lop   - bảng Lớp có khối "Tài nguyên sinh từ mã" (kiểm kê đủ loại); tick Đèn đường -> điểm đánh dấu dựng bằng lõi trò chơi
 *           (`viTriVenDuong`), số khớp `st10().dem`; tick Cây -> cây tự sinh liệt kê theo lưới.
 *   sua   - chọn một đèn (danh sách vị trí + bấm điểm trên bản đồ): bảng thuộc tính "Đèn đường tự đặt"; dời x 3 m -> MỘT thao tác
 *           `sua-sinh` (không chép cả lớp), bản thể dời đúng 3 m; Delete -> `an` cùng mã, bản biến mất; Ctrl+Z trả lại; "Về chỗ trò
 *           chơi tự đặt" bỏ sửa.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const moStudio = async (khung = { width: 1440, height: 900 }) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.studio-nhap': JSON.stringify({ v: 1, o: {} }), 'ban-do-3d.studio-an-loai': '[]', 'ban-do-3d.studio-an': '[]', 'ban-do-3d.studio-ban-the': '[]' }, khung, choGame: false });
  p.setDefaultTimeout(120000);
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload({ timeout: 180000 });
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  await p.waitForSelector('#tab-trai');
  return p;
};
const cho = (p, f, a, ms = 30000) => p.waitForFunction(f, a, { timeout: ms }).catch(() => undefined);
const so = (p) => p.evaluate(() => window.__studio.st10());
const moLop = async (p) => { await p.keyboard.press('Escape'); await p.keyboard.press('l'); await cho(p, () => document.querySelector('.cay-loai.ban-the'), null, 20000); };

await chay({
  async lop() {
    console.log('ST10 (a) - KIỂM KÊ + ĐIỂM ĐÁNH DẤU');
    const p = await moStudio();
    await moLop(p);
    const khoi = await p.evaluate(() => { const k = document.querySelector('.cay-loai.ban-the'); return k ? { loai: [...k.querySelectorAll('[data-ban-the]')].map((x) => x.dataset.banThe), dong: k.querySelectorAll('.dong-loai').length } : null; });
    kiem(khoi?.loai.length === 5, 'bảng Lớp có 5 loại bản thể (đèn, cột điện, thùng rác, biển thi công, cây)', JSON.stringify(khoi?.loai));
    kiem((khoi?.dong ?? 0) >= 18, `kiểm kê đủ các lớp sinh (${khoi?.dong} dòng)`);
    await p.click('[data-ban-the="den-duong"] input[type=checkbox]');
    await cho(p, () => window.__studio.st10().ve > 0, null, 60000);
    let s = await so(p);
    kiem(s.bat.includes('den-duong') && s.ve === s.dem['den-duong'] && s.ve > 50, `tick Đèn đường -> ${s.ve} điểm đánh dấu = số bản thể (${s.dem['den-duong']})`);
    kiem(s.dem['cot-dien'] > 50 && s.dem['thung-rac'] > 0, `cột điện ${s.dem['cot-dien']}, thùng rác ${s.dem['thung-rac']} bản`);
    await p.click('[data-ban-the="cay"] input[type=checkbox]');
    await cho(p, () => window.__studio.st10().dem.cay > 0, null, 90000);
    s = await so(p);
    kiem(s.dem.cay > 1000, `tick Cây -> ${s.dem.cay} cây tự sinh (lưới 30 m, suy từ ảnh vệ tinh)`);
    const nho = await p.evaluate(() => localStorage.getItem('ban-do-3d.studio-ban-the'));
    kiem(nho?.includes('cay') && nho.includes('den-duong'), 'nhớ loại đang hiện trên máy', nho);
    if (ANH) await p.screenshot({ path: `${ANH}/st10-lop.png` });
    await p.close();
  },
  async sua() {
    console.log('ST10 (b) - CỤ THỂ HÓA MỘT BẢN');
    const p = await moStudio();
    await p.evaluate(() => window.__studio.st10Bat('den-duong', true));
    await cho(p, () => window.__studio.st10().ve > 0, null, 60000);
    await moLop(p);
    await p.click('[data-ban-the="den-duong"] .ten-loai');
    await cho(p, () => document.querySelector('.ban-the .ds-vi-tri li[data-id]'), null, 20000);
    const id = await p.evaluate(() => document.querySelector('.ban-the .ds-vi-tri li[data-id]').dataset.id);
    await p.click(`.ban-the .ds-vi-tri li[data-id="${id}"] button`);
    await cho(p, (id) => window.__studio.chon() === id, id, 20000);
    const g0 = await p.evaluate((id) => window.__studio.st10Goc(id), id);
    const bang = await p.evaluate(() => document.querySelector('#bang-trai, #tab-trai')?.closest('aside, section, div')?.textContent ?? document.body.textContent);
    kiem(bang.includes('Đèn đường tự đặt') && bang.includes('Dời ngang x'), 'chọn từ danh sách -> bảng thuộc tính bản thể', id);
    // Bấm thẳng điểm đánh dấu trên bản đồ (bỏ chọn trước).
    await p.evaluate(() => window.__studio.datChon(null));
    await p.evaluate(([x, z]) => { const k = window.__studio.kn; k.datCheDo('3d'); k.bayToi(x, z, 60); }, [g0.x, g0.z]);
    await cho(p, ([x, z]) => { const t = window.__studio.quyDao.target; return Math.hypot(t.x - x, t.z - z) < 1; }, [g0.x, g0.z], 120000);
    await p.evaluate(() => window.__studio.st10VeNgay());
    await p.waitForTimeout(3000);
    const m = await p.evaluate(([x, z]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z) + 4, z); return r ? { x: r[0], y: r[1] } : null; }, [g0.x, g0.z]);
    if (m) { await p.mouse.click(m.x, m.y); await cho(p, (id) => window.__studio.chon() === id, id, 15000); }
    kiem(await p.evaluate((id) => window.__studio.chon() === id, id), 'bấm điểm đánh dấu trên bản đồ -> chọn đúng bản thể', JSON.stringify(m));
    await p.evaluate((id) => window.__studio.datChon({ kieu: 'ban-the', id }), id);
    const o = p.locator('label', { hasText: 'Dời ngang x' }).locator('input');
    await o.fill('3'); await o.press('Enter'); await o.dispatchEvent('change');
    await cho(p, (id) => window.__studio.ds().some((t) => t.loai === 'sua-sinh' && t.id === id), id, 15000);
    const ds = await p.evaluate(() => window.__studio.ds());
    const g1 = await p.evaluate((id) => window.__studio.st10Tim(id), id);
    kiem(ds.length === 1 && ds[0].loai === 'sua-sinh' && ds[0].gt.dx === 3, 'dời 3 m -> đúng MỘT thao tác sua-sinh trong bản nháp', JSON.stringify(ds));
    kiem(Math.abs(g1.x - g0.x - 3) < 1e-6 && g1.z === g0.z, `bản thể dời đúng 3 m (${g0.x.toFixed(1)} -> ${g1.x.toFixed(1)})`);
    await p.mouse.move(700, 450);
    await p.keyboard.press('Delete');
    await cho(p, (id) => window.__studio.ds().some((t) => t.loai === 'an' && t.id === id), id, 15000);
    const s2 = await so(p);
    kiem(await p.evaluate((id) => window.__studio.st10Tim(id) === null, id) && s2.ve === s2.dem['den-duong'] - 1, `Delete -> ẩn (an), còn ${s2.ve} điểm`);
    await p.keyboard.press('Control+z');
    await cho(p, (id) => !window.__studio.ds().some((t) => t.loai === 'an' && t.id === id), id, 15000);
    kiem(await p.evaluate((id) => window.__studio.st10Tim(id) !== null, id), 'Ctrl+Z trả lại bản thể');
    await p.evaluate((id) => window.__studio.datChon({ kieu: 'ban-the', id }), id);
    await p.getByRole('button', { name: 'Về chỗ trò chơi tự đặt' }).click();
    await cho(p, () => window.__studio.ds().length === 0, null, 15000);
    kiem(await p.evaluate(() => window.__studio.ds().length === 0), '"Về chỗ trò chơi tự đặt" bỏ sửa');
    if (ANH) await p.screenshot({ path: `${ANH}/st10-sua.png` });
    await p.close();
  },
});
