/**
 * ĐỢT 9 Q11 - studio đường B + hạ tầng nước. Cách chạy: đầu tệp `chung.mjs`. Kiểm (studio, API giả lập): công cụ Hạ tầng (7) vẽ
 * một cầu -> thao tác `ha-tang` + bảng sửa có độ dốc; công cụ Hư hỏng (8) đặt ổ gà; bấm vào hồ Thủy Liêm -> bảng mực nước, đổi
 * mực -> thao tác `sua-ho`. (Trò chơi, bản nháp `?nhap=1`): cầu + mương + dây điện có lưới / vật cản; sông vẽ mới thêm vào lớp
 * hồ; ổ gà có độ lõm + hệ số chậm; vùng mặt nước + mực hồ sửa áp vào.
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
const chonO = (p, nhan, gt) => p.evaluate(([n, v]) => {
  const l = [...document.querySelectorAll('#bang-trai label')].find((e) => e.textContent.trim().startsWith(n));
  const s = l?.querySelector('select, input');
  if (!s) return false;
  s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); s.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}, [nhan, gt]);

await chay({
  async studio() {
    console.log('STUDIO: CẦU, Ổ GÀ, MỰC NƯỚC HỒ');
    const p = await moStudio();
    await p.keyboard.press('d'); await p.waitForTimeout(2500);
    const tam = await p.evaluate(() => [window.__studio.quyDao.target.x, window.__studio.quyDao.target.z]);
    await p.keyboard.press('7'); await p.waitForTimeout(400);
    kiem(await chonO(p, 'Loại', 'cau-sat'), 'công cụ Hạ tầng có ô Loại');
    for (const [dx, dz] of [[-20, 0], [20, 0]]) { const s = await manHinh(p, tam[0] + dx, tam[1] + dz); await p.mouse.click(s.x, s.y); await p.waitForTimeout(300); }
    await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    const cau = await p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'ha-tang'));
    kiem(cau?.kieu === 'cau-sat' && cau.diem.length === 2, 'vẽ được cầu sắt (thao tác ha-tang)', JSON.stringify(cau));
    kiem(/Dốc trung bình/.test(await p.textContent('#bang-trai')), 'bảng sửa cầu có độ dốc / chênh cao');
    await chonO(p, 'Bề rộng mặt', '4'); await p.waitForTimeout(400);
    kiem(await p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'ha-tang')?.rong === 4), 'đổi bề rộng mặt cầu');
    await p.keyboard.press('Escape');
    await p.keyboard.press('8'); await p.waitForTimeout(400);
    const so = await manHinh(p, tam[0], tam[1] + 30); await p.mouse.click(so.x, so.y); await p.waitForTimeout(600);
    const hh = await p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'hu-hong'));
    kiem(hh?.kieu === 'o-ga' && hh.r > 0, 'đặt ổ gà (thao tác hu-hong)', JSON.stringify(hh));
    // Hồ Thủy Liêm: bay tới, bấm vào giữa hồ.
    await p.keyboard.press('Escape'); await p.keyboard.press('v');
    await p.evaluate(() => window.__studio.kn.bayToi(-6135.8, -3304.3, 400));
    await p.waitForTimeout(3000);
    const sh = await manHinh(p, -6135.8, -3304.3);
    await p.mouse.click(sh.x, sh.y); await p.waitForTimeout(800);
    const tieuDe = await p.textContent('#bang-trai h2').catch(() => '');
    kiem(/Thủy Liêm/.test(tieuDe ?? ''), 'bấm vào hồ -> bảng hồ', tieuDe);
    await chonO(p, 'Mực nước', '512.3'); await p.waitForTimeout(500);
    const sh2 = await p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'sua-ho'));
    kiem(sh2?.id === 'ho:934549621' && sh2.muc === 512.3, 'đổi mực nước hồ (thao tác sua-ho)', JSON.stringify(sh2));
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q11-studio.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
  async game() {
    console.log('TRÒ CHƠI: CẦU, MƯƠNG, DÂY ĐIỆN, SÔNG, Ổ GÀ, MẶT NƯỚC (BẢN NHÁP)');
    const nhap = { v: 1, o: { '0_0': [
      { loai: 'ha-tang', id: 'ht-1', kieu: 'cau-be-tong', diem: [[10, 10], [40, 10]] },
      { loai: 'ha-tang', id: 'ht-2', kieu: 'muong', diem: [[10, 30], [120, 30]] },
      { loai: 'ha-tang', id: 'ht-3', kieu: 'day-dien', diem: [[10, 60], [150, 60]] },
      { loai: 'ha-tang', id: 'ht-4', kieu: 'song', diem: [[10, 100], [200, 110]], rong: 16 },
      { loai: 'hu-hong', id: 'hh-1', kieu: 'o-voi', x: 60, z: 80, r: 1.2, sau: 0.2 },
      { loai: 'vung', id: 'vung-1', kieu: 'mat-nuoc', vong: [[150, 150], [200, 150], [200, 200], [150, 200]] },
      { loai: 'vung', id: 'vung-2', kieu: 'ruong-lua', vong: [[0, 150], [100, 150], [100, 250], [0, 250]], mucNuoc: 0.1 },
      { loai: 'sua-ho', id: 'ho:934549621', muc: 512.3 },
    ] } };
    const p = await moi('/tham-quan.html?nhap=1&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.studio-nhap': JSON.stringify(nhap) } });
    await choTg(p, 2);
    const ht = await p.evaluate(() => window.__haTang());
    kiem(ht.tuyen === 4 && ht.vatCan > 100, 'hạ tầng: 4 tuyến, cầu / bờ mương / cột điện là vật cản', JSON.stringify(ht));
    const luoi = await p.evaluate(() => ['ha-tang-luoi', 'nuoc-muong', 'day-dien'].map((n) => Boolean(window.__canh.getObjectByName(n))));
    kiem(luoi.every(Boolean), 'có lưới hạ tầng + mặt nước mương + dây điện', JSON.stringify(luoi));
    const goc = await p.evaluate(async () => (await fetch('/data/nuoc.json').then((r) => r.json())).ho.length);
    kiem(ht.ho >= goc + 4, 'sông vẽ mới + vùng mặt nước vào lớp hồ (bơi được)', `${goc} -> ${ht.ho}`);
    await p.waitForFunction(() => window.__huHong().lom(60, 80) > 0, null, { timeout: 120000 }).catch(() => null);
    const hh = await p.evaluate(() => { const h = window.__huHong(); return { so: h.so, lom: h.lom(60, 80), heSo: h.heSo(60, 80), ngoai: h.lom(70, 80) }; });
    kiem(hh.lom > 0.15 && hh.heSo < 1 && hh.ngoai === 0, 'ổ voi: xe sa xuống (độ lõm) + chậm lại', JSON.stringify(hh));
    kiem(await p.evaluate(() => Boolean(window.__canh.getObjectByName('hu-hong'))), 'có lưới miếng lõm');
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q11-game.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
});
