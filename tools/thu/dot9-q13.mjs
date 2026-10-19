/**
 * ĐỢT 9 Q13 - công trình tham số. Cách chạy: đầu tệp `chung.mjs`. Kiểm (studio, API giả lập): công cụ Công trình (9) đặt nhà 2 tầng ->
 * thao tác `cong-trinh-ts` + lưới; thêm tầng / đục lỗ sàn / đổi cầu thang chữ L đổi lược đồ; "xem tới tầng 1" cắt mái. (Trò chơi, bản
 * nháp): nhà 3 tầng có vật cản; nhân vật đứng được trên sàn tầng 2 (mặt dưới chân dò theo Rapier).
 */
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
const manHinh = (p, x, z) => p.evaluate(([x, z]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z) + 2, z); return r ? { x: r[0], y: r[1] } : null; }, [x, z]);
const ct = (p) => p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'cong-trinh-ts'));
const bamNut = (p, chu) => p.evaluate((c) => { const b = [...document.querySelectorAll('#bang-trai button')].find((x) => x.textContent === c); b?.click(); return Boolean(b); }, chu);
const chonO = (p, nhan, gt, thu = 0) => p.evaluate(([n, v, k]) => {
  const l = [...document.querySelectorAll('#bang-trai label')].filter((e) => e.textContent.trim().startsWith(n))[k];
  const s = l?.querySelector('select, input'); if (!s) return false;
  s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, [nhan, gt, thu]);

await chay({
  async studio() {
    console.log('STUDIO: ĐẶT + SỬA CÔNG TRÌNH THAM SỐ');
    const p = await moStudio();
    await p.keyboard.press('d'); await p.waitForTimeout(2000);
    const tam = await p.evaluate(() => [window.__studio.quyDao.target.x, window.__studio.quyDao.target.z]);
    await p.keyboard.press('9'); await p.waitForTimeout(400);
    const s = await manHinh(p, tam[0] + 30, tam[1] + 30);
    await p.mouse.click(s.x, s.y); await p.waitForTimeout(1200);
    const a = await ct(p);
    kiem(a && a.ts.tang.length === 2 && a.ts.cauThang.length === 1, 'đặt nhà mẫu 2 tầng có cầu thang', JSON.stringify(a && { tang: a.ts.tang.length, thang: a.ts.cauThang.length }));
    kiem(await p.evaluate(() => { let n = 0; window.__studio.canh.traverse((o) => { if (o.name?.startsWith('ctts:')) n += 1; }); return n; }) === 1, 'studio dựng lưới công trình');
    kiem(await bamNut(p, 'Thêm tầng'), 'nút Thêm tầng'); await p.waitForTimeout(700);
    kiem(await bamNut(p, 'Đục lỗ sàn'), 'nút Đục lỗ sàn'); await p.waitForTimeout(700);
    await chonO(p, 'Kiểu', 'L', 1); await p.waitForTimeout(700);
    const b = await ct(p);
    kiem(b.ts.tang.length === 3 && b.ts.lo?.length === 1 && b.ts.cauThang[0].kieu === 'L', 'thêm tầng + đục lỗ sàn + cầu thang chữ L', JSON.stringify({ tang: b.ts.tang.length, lo: b.ts.lo?.length, thang: b.ts.cauThang[0].kieu }));
    const tg0 = await p.evaluate(() => { let n = 0; window.__studio.canh.traverse((o) => { if (o.name?.startsWith('ctts:')) n += o.geometry.attributes.position.count; }); return n; });
    await chonO(p, 'Xem tới tầng', '0'); await p.waitForTimeout(700);
    const tg1 = await p.evaluate(() => { let n = 0; window.__studio.canh.traverse((o) => { if (o.name?.startsWith('ctts:')) n += o.geometry.attributes.position.count; }); return n; });
    kiem(tg1 < tg0, '"Xem tới tầng 1" cắt bỏ tầng trên + mái', `${tg0} -> ${tg1} đỉnh`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q13-studio.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
  async game() {
    console.log('TRÒ CHƠI: NHÀ 3 TẦNG THAM SỐ, ĐỨNG TRÊN SÀN TẦNG 2');
    const nhap = { v: 1, o: { '0_0': [{ loai: 'cong-trinh-ts', id: 'ctts-1', x: 60, z: 60, huong: 0, ts: { tang: [{ cao: 3.4 }, { cao: 3.4 }, { cao: 3.4 }], vien: [[-3, -8], [3, -8], [3, 8], [-3, 8]], day: 0.2, mai: { kieu: 'doc-2', cao: 2 }, cauThang: [{ kieu: 'U', tuTang: 0, x: -1.8, z: 7.6, huong: 0, rong: 1.2 }, { kieu: 'U', tuTang: 1, x: -1.8, z: 7.6, huong: 0, rong: 1.2 }] } }] } };
    const p = await moi('/tham-quan.html?nhap=1&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.studio-nhap': JSON.stringify(nhap) } });
    await p.waitForFunction(() => window.__vl, null, { timeout: 300000 });
    const c = await p.evaluate(() => window.__congTrinhTs());
    kiem(c.so === 1 && c.vatCan > 200, 'nhà tham số có lưới vật cản', JSON.stringify(c));
    const san = await p.evaluate(() => { const y0 = window.__caoTai(60, 60); return { y0, tren: window.__vl?.matDuoi?.(61, 0 + 58, y0 + 5.5) ?? null }; });
    kiem(san.tren !== null && san.tren > san.y0 + 3, 'dò từ trên xuống ở tầng 2: gặp sàn tầng 2 (đứng được)', JSON.stringify(san));
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q13-game.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
});
