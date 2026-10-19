/**
 * ĐỢT 9 Q10 - studio đường A. Cách chạy: đầu tệp `chung.mjs`. Kiểm (studio, API giả lập): vẽ hai đường nối nhau -> chọn mặt "Đang
 * thi công" + mặt nền, cấp Cao tốc, cột dọc tuyến, đặt biển ở đầu tuyến; Shift chọn thêm tuyến thứ hai -> "Gộp hai tuyến" ra MỘT
 * tuyến. (Trò chơi, bản nháp studio `?nhap=1`): tuyến thi công có biển cảnh báo hai đầu + biển studio đặt, dải phân cách có lưới.
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 800 }, choGame: false });
  await p.route('**/api/the-gioi', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"status":"error"}' }));
  await p.route('**/api/studio/**', (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'] });
    if (u.endsWith('/dia-danh') || u.endsWith('/don-vi') || u.endsWith('/gui-duyet')) return ok([]);
    return r.fulfill({ status: 404, body: '{}' });
  });
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
const manHinh = (p, x, z) => p.evaluate(([x, z]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z) + 2, z); return r ? { x: r[0], y: r[1] } : null; }, [x, z]);
const veDuong = async (p, diem) => {
  await p.keyboard.press('2');
  for (const [x, z] of diem) { const s = await manHinh(p, x, z); await p.mouse.click(s.x, s.y); await p.waitForTimeout(300); }
  await p.keyboard.press('Enter');
  await p.waitForTimeout(800);
  return p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'them-duong').at(-1));
};
const chonO = (p, nhan, gt) => p.evaluate(([n, v]) => {
  const l = [...document.querySelectorAll('#bang-trai label')].find((e) => e.textContent.trim().startsWith(n));
  const s = l?.querySelector('select') ?? l?.nextElementSibling;
  if (!s || s.tagName !== 'SELECT') return false;
  s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); s.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}, [nhan, gt]);

await chay({
  async studio() {
    console.log('STUDIO: MẶT ĐƯỜNG, CẤP, CỘT DỌC, BIỂN, GỘP HAI TUYẾN');
    const p = await moStudio();
    await p.keyboard.press('d'); await p.waitForTimeout(2500);
    const tam = await p.evaluate(() => [window.__studio.quyDao.target.x, window.__studio.quyDao.target.z]);
    const a = await veDuong(p, [[tam[0] - 40, tam[1]], [tam[0] - 5, tam[1] + 4]]);
    await p.keyboard.press('Escape');
    const b = await veDuong(p, [[tam[0] - 5, tam[1] + 4], [tam[0] + 35, tam[1]]]);
    kiem(a && b && a.id !== b.id, 'vẽ được hai tuyến nối nhau', `${a?.id} ${b?.id}`);
    await p.evaluate((id) => window.__studio.datChon({ kieu: 'tao', id }), a.id);
    await p.waitForTimeout(500);
    kiem(await chonO(p, 'Loại đường', 'motorway'), 'có ô Loại đường');
    await p.waitForTimeout(400);
    const capOk = await p.evaluate((id) => window.__studio.ds().find((t) => t.id === id), a.id);
    kiem(capOk?.cap === 'motorway' && capOk.rong === 22 && capOk.tocMin === 60, 'cấp Cao tốc: rộng 22 m + tốc độ tối thiểu 60', JSON.stringify({ cap: capOk?.cap, rong: capOk?.rong, tocMin: capOk?.tocMin }));
    const coDuongDat = await p.evaluate(() => [...document.querySelectorAll('#bang-trai select option')].some((o) => o.textContent === 'Đường đất'));
    kiem(!coDuongDat, 'không còn cấp "Đường đất" khi chọn');
    await chonO(p, 'Mặt đường', 'thi-cong'); await p.waitForTimeout(400);
    await chonO(p, 'Mặt nền đang làm', 'nhua'); await p.waitForTimeout(400);
    await chonO(p, 'Dải phân cách', 'bon-hoa'); await p.waitForTimeout(400);
    await chonO(p, 'Kiểu', 'den'); await p.waitForTimeout(400);
    const sau = await p.evaluate((id) => window.__studio.ds().find((t) => t.id === id), a.id);
    kiem(sau?.mat === 'thi-cong' && sau.matNen === 'nhua', 'mặt "Đang thi công" + mặt nền nhựa', JSON.stringify({ mat: sau?.mat, matNen: sau?.matNen }));
    kiem(sau?.phanCach?.kieu === 'bon-hoa', 'dải phân cách bồn hoa', JSON.stringify(sau?.phanCach));
    kiem(sau?.cotDoc?.kieu === 'den' && sau.cotDoc.cach === 30, 'cột đèn dọc tuyến (mặc định 30 m, hai bên)', JSON.stringify(sau?.cotDoc));
    await chonO(p, 'Vạch tim', 'doi'); await p.waitForTimeout(400);
    await chonO(p, 'Gạch vỉa hè', 'do-the'); await p.waitForTimeout(400);
    await p.click('button:has-text("Áp gạch cho đoạn")'); await p.waitForTimeout(400);
    const vg = await p.evaluate((id) => { const t = window.__studio.ds().find((q) => q.id === id); return { vachKe: t?.vachKe, gachHe: t?.gachHe, doan: t?.gachHeDoan }; }, a.id);
    kiem(vg.vachKe?.tim === 'doi' && vg.gachHe === 'do-the' && vg.doan?.length === 1, 'vạch tim đôi liền + gạch thẻ đỏ cả tuyến + áp một đoạn gạch', JSON.stringify(vg));
    const bienNut = await p.$('button:has-text("Đặt ở đầu tuyến")');
    await bienNut.click(); await p.waitForTimeout(600);
    const bien = await p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'bien-bao'));
    kiem(bien.length === 1 && bien[0].kieu === 'toc-do', 'đặt biển tốc độ ở đầu tuyến (đang chọn biển)', JSON.stringify(bien[0]));
    kiem(await p.evaluate(() => window.__studio.chon()) === bien[0]?.id, 'biển mới đang được chọn (bảng sửa biển)');
    // Gộp: chọn A rồi Shift chọn thêm B.
    await p.evaluate((id) => window.__studio.datChon({ kieu: 'tao', id }), a.id);
    await p.waitForTimeout(400);
    const sb = await manHinh(p, (b.diem[0][0] + b.diem[1][0]) / 2, (b.diem[0][1] + b.diem[1][1]) / 2);
    await p.keyboard.press('v');
    await p.keyboard.down('Shift'); await p.mouse.click(sb.x, sb.y); await p.keyboard.up('Shift');
    await p.waitForTimeout(800);
    const gop = await p.$('button:has-text("Gộp hai tuyến")');
    kiem(Boolean(gop), 'Shift chọn thêm -> bảng "Đang chọn 2 tuyến" có nút Gộp', await p.textContent('#bang-trai').then((t) => t.slice(0, 80)));
    if (gop) {
      await gop.click(); await p.waitForTimeout(800);
      const con = await p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'them-duong'));
      kiem(con.length === 1 && con[0].diem.length >= 3 && con[0].mat === 'thi-cong', 'gộp còn MỘT tuyến, mang thuộc tính tuyến chọn đầu', JSON.stringify(con.map((t) => [t.id, t.diem.length, t.mat])));
    }
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q10-studio.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
  async game() {
    console.log('TRÒ CHƠI: BIỂN THI CÔNG + BIỂN STUDIO + DẢI PHÂN CÁCH (BẢN NHÁP)');
    const nhap = { v: 1, o: { '0_0': [
      { loai: 'them-duong', id: 'd-1', cap: 'huong-lo', rong: 8, ten: 'Thử Q10', diem: [[10, 20], [60, 22], [120, 30]], mat: 'thi-cong', matNen: 'nhua', phanCach: { kieu: 'bon-hoa', viTri: 'giua' }, cotDoc: { kieu: 'den', cach: 20, ben: 'hai-ben' } },
      { loai: 'bien-bao', id: 'bb-1', kieu: 'toc-do', x: 30, z: 40, huong: 0, so: 50 },
    ] } };
    const p = await moi('/tham-quan.html?nhap=1&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.studio-nhap': JSON.stringify(nhap) } });
    await choTg(p, 2);
    await p.waitForFunction(() => window.__bienBao?.() > 0, null, { timeout: 300000 }).catch(() => null);
    kiem(await p.evaluate(() => window.__bienBao?.()) === 3, 'biển: 1 biển studio + 2 biển thi công hai đầu tuyến', String(await p.evaluate(() => window.__bienBao?.())));
    const dai = await p.evaluate(() => { let n = 0; window.__canh.traverse((o) => { if (o.name === 'dai-phan-cach') n += o.geometry.attributes.position.count; }); return n; });
    kiem(dai > 0, 'dải phân cách bồn hoa có lưới trong trò chơi', `${dai} đỉnh`);
    const den = await p.evaluate(() => window.__venDuong().den.filter((d) => d.tx > 5 && d.tx < 125 && d.tz > 10 && d.tz < 40).length);
    kiem(den >= 4, 'cột đèn đặt hàng loạt dọc tuyến (cách 20 m, hai bên)', `${den} đèn`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q10-game.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
});
