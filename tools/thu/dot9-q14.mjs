/**
 * ĐỢT 9 Q14 - địa hình + mẫu kiến trúc. Cách chạy: đầu tệp `chung.mjs`. Kiểm (studio, API giả lập): cọ Nâng kéo một nét -> thao tác
 * `net-co`, đất ở nét cao lên; Sơn mặt đất -> `son-dat` + lớp ô phủ; nhập .asc (tọa độ UTM) -> `luoi-cao`; xuất PNG 16-bit + .pgw
 * (hai tệp tải về); mẫu Vòng xoay -> đường vòng + đảo; San nền dưới vùng -> `san-nen`. (Trò chơi): nét cọ + sơn áp vào.
 */
import { writeFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chay, kiem, moi, ANH } from './chung.mjs';

const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 860 }, choGame: false });
  await p.route('**/api/**', (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'] });
    if (/\/(dia-danh|don-vi|gui-duyet|tai-nguyen)$/.test(u)) return ok([]);
    return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
const manHinh = (p, x, z) => p.evaluate(([x, z]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z), z); return r ? { x: r[0], y: r[1] } : null; }, [x, z]);
const chonO = (p, nhan, gt) => p.evaluate(([n, v]) => { const l = [...document.querySelectorAll('#bang-trai label')].find((e) => e.textContent.trim().startsWith(n)); const s = l?.querySelector('select, input'); if (!s) return false; s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [nhan, gt]);
const keo = async (p, a, b) => { const s0 = await manHinh(p, ...a); const s1 = await manHinh(p, ...b); await p.mouse.move(s0.x, s0.y); await p.mouse.down(); for (let k = 1; k <= 6; k += 1) await p.mouse.move(s0.x + ((s1.x - s0.x) * k) / 6, s0.y + ((s1.y - s0.y) * k) / 6); await p.mouse.up(); await p.waitForTimeout(1500); };
const op = (p, loai) => p.evaluate((l) => window.__studio.ds().filter((t) => t.loai === l), loai);

await chay({
  async studio() {
    console.log('STUDIO: CỌ, SƠN, HEIGHTMAP, MẪU NHANH, SAN NỀN');
    const p = await moStudio();
    await p.keyboard.press('d'); await p.waitForTimeout(2000);
    const [tx, tz] = await p.evaluate(() => [window.__studio.quyDao.target.x, window.__studio.quyDao.target.z]);
    const goc = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8')).gocUtm;
    await p.keyboard.press('6'); await p.waitForTimeout(400);
    kiem(await chonO(p, 'Công cụ', 'nang'), 'Bút địa hình có chọn công cụ (Nâng)'); await p.waitForTimeout(400);
    await chonO(p, 'Cường độ', '4'); await chonO(p, 'Bán kính', '60');
    const h0 = await p.evaluate(([x, z]) => window.__studio.caoTai(x, z), [tx, tz]);
    await keo(p, [tx - 60, tz], [tx + 60, tz]);
    const n = await op(p, 'net-co');
    const h1 = await p.evaluate(([x, z]) => window.__studio.caoTai(x, z), [tx, tz]);
    kiem(n.length === 1 && n[0].diem.length >= 2 && h1 > h0 + 3, 'kéo nét cọ Nâng -> thao tác net-co, đất cao lên', `${n[0]?.diem.length} điểm; ${h0.toFixed(1)} -> ${h1.toFixed(1)} m`);
    await chonO(p, 'Công cụ', 'son'); await p.waitForTimeout(400);
    await chonO(p, 'Lớp', 'cat'); await chonO(p, 'Bán kính cọ', '10');
    await keo(p, [tx - 30, tz + 40], [tx + 30, tz + 40]);
    const s = await op(p, 'son-dat');
    const coLop = await p.evaluate(() => { let n = 0; window.__studio.canh.traverse((o) => { if (o.name === 'son-dat') n = o.userData.soO; }); return n; });
    kiem(s.length === 1 && s[0].lop === 'cat' && coLop > 10, 'sơn lớp Cát -> son-dat + lớp ô phủ', `${coLop} ô`);
    // Nhập .asc: lưới 4 x 4 ô 30 m cao 100 m ngay tại tâm khung nhìn (tọa độ UTM).
    const thu = mkdtempSync(join(tmpdir(), 'q14-'));
    const asc = join(thu, 'nui.asc');
    const [e0, n0] = [goc.e + tx - 45, goc.n - tz - 45];
    writeFileSync(asc, `ncols 4\nnrows 4\nxllcorner ${e0}\nyllcorner ${n0}\ncellsize 30\nNODATA_value -9999\n${Array(4).fill('100 100 100 100').join('\n')}\n`);
    await chonO(p, 'Công cụ', 'nang'); await p.waitForTimeout(400);
    await p.setInputFiles('#bang-trai input[type=file]', asc);
    await p.click('#bang-trai button:has-text("Nhập")'); await p.waitForTimeout(1500);
    const l = await op(p, 'luoi-cao');
    const h2 = await p.evaluate(([x, z]) => window.__studio.caoTai(x, z), [tx, tz]);
    kiem(l.length === 1 && Math.abs(h2 - 100) < 1, 'nhập .asc (UTM) -> luoi-cao, đất tại chỗ = 100 m', `${h2.toFixed(1)} m`);
    const tai = [];
    p.on('download', (d) => tai.push(d.suggestedFilename()));
    await p.click('#bang-trai button:has-text("Xuất PNG 16-bit")'); await p.waitForTimeout(3000);
    kiem(tai.some((t) => t.endsWith('.png')) && tai.some((t) => t.endsWith('.pgw')), 'xuất PNG 16-bit + world file', tai.join(', '));
    // Mẫu nhanh vòng xoay + san nền dưới đảo.
    await p.keyboard.press('9'); await p.waitForTimeout(400);
    await chonO(p, 'Mẫu', 'vong-xoay'); await p.waitForTimeout(400);
    const c = await manHinh(p, tx + 150, tz - 150); await p.mouse.click(c.x, c.y); await p.waitForTimeout(1200);
    const vx = await p.evaluate(() => ({ duong: window.__studio.ds().filter((t) => t.loai === 'them-duong' && t.ten === 'Vòng xoay').length, vung: window.__studio.ds().filter((t) => t.loai === 'vung').length }));
    kiem(vx.duong === 1 && vx.vung === 1, 'mẫu Vòng xoay: đường vòng + đảo cây', JSON.stringify(vx));
    const idVung = await p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'vung').id);
    await p.evaluate((id) => window.__studio.datChon({ kieu: 'tao', id }), idVung); await p.waitForTimeout(600);
    await p.click('#bang-trai button:has-text("San nền dưới đối tượng")'); await p.waitForTimeout(1000);
    kiem((await op(p, 'san-nen')).length === 1, 'san nền dưới vùng -> san-nen');
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q14-studio.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
  async game() {
    console.log('TRÒ CHƠI: NÉT CỌ + SƠN MẶT ĐẤT (BẢN NHÁP)');
    const nhap = { v: 1, o: { '0_0': [
      { loai: 'net-co', id: 'dh-1', kieu: 'nang', diem: [[100, 100], [160, 100]], banKinh: 50, cuong: 6, falloff: 'muot' },
      { loai: 'son-dat', id: 'dh-2', lop: 'soi', diem: [[0, 0], [30, 0]], banKinh: 8 },
    ] } };
    const p0 = await moi('/tham-quan.html?dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua' } });
    const goc = await p0.evaluate(() => window.__caoTai(130, 100));
    await p0.context().close();
    const p = await moi('/tham-quan.html?nhap=1&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.studio-nhap': JSON.stringify(nhap) } });
    const moi2 = await p.evaluate(() => window.__caoTai(130, 100));
    kiem(moi2 > goc + 5, 'nét cọ nâng đất trong trò chơi', `${goc.toFixed(1)} -> ${moi2.toFixed(1)} m`);
    await p.waitForFunction(() => window.__sonDat() > 0, null, { timeout: 120000 }).catch(() => null);
    kiem(await p.evaluate(() => window.__sonDat()) > 10, 'lớp sơn mặt đất trong trò chơi', String(await p.evaluate(() => window.__sonDat())));
    await p.context().close();
  },
});
