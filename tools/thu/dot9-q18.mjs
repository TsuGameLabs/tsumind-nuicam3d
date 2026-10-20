/**
 * ĐỢT 9 Q18 - dữ liệu + quyền (studio, API giả lập). Cách chạy: đầu tệp `chung.mjs`. Kiểm: bản nháp được TỰ LƯU vào IndexedDB; xóa
 * localStorage rồi mở lại -> đề nghị "Khôi phục bản tự lưu" và khôi phục đúng; NGOẠI TUYẾN gửi duyệt -> xếp hàng, có mạng lại tự gửi;
 * bảng Phiên bản: số phiên bản + so sánh với nháp theo đối tượng; hiện diện: đối tượng người khác đang chọn có viền cam.
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const T = (id, x, z) => ({ loai: 'them', id, mo: 'xoai', x, z, xoay: 0, co: 1 });
const goiPhat = { v: 1, o: { '-8_-7': [T('them-1', -1900, -1580)] } };
let guiDuyet = 0;
let matMang = false;
const moStudio = async (ctxCu) => {
  const p = ctxCu ? await ctxCu.newPage() : await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 860 }, choGame: false });
  await p.route('**/api/studio/**', (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'], phamVi: null });
    if (u.endsWith('/hien-dien')) return ok([{ email: 'khac@xa.vn', dangChon: 'them-1', x: 0, z: 0 }]);
    if (u.endsWith('/gui-duyet') && r.request().method() === 'POST') { if (matMang) return r.abort('internetdisconnected'); guiDuyet += 1; return ok({}, 201); }
    if (u.endsWith('/the-gioi')) return ok([{ bam: 'b2', so: 2, luc: '2026-10-20 08:00:00', nguoi: 'thu@xa.vn', ghiChu: 'Lần 2', moiNhat: 1, co: 100 }, { bam: 'b1', so: 1, luc: '2026-10-19 08:00:00', nguoi: 'thu@xa.vn', ghiChu: 'Lần 1', moiNhat: 0, co: 80 }]);
    if (u.endsWith('/the-gioi/b1')) return ok({ bam: 'b1', moiNhat: false, patch: { v: 1, o: { '0_0': [] } } });
    if (/\/(dia-danh|don-vi|gui-duyet|tai-nguyen|luoc-do-diem)$/.test(u)) return ok([]);
    return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  await p.route('**/api/the-gioi', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 'success', data: { bam: 'b2', patch: goiPhat } }) }));
  if (!ctxCu) await p.reload(); else await p.goto(`${process.env.GOC ?? 'http://localhost:3010'}/studio.html`);
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};

await chay({
  async duLieu() {
    console.log('TỰ LƯU, NGOẠI TUYẾN, PHIÊN BẢN, HIỆN DIỆN');
    const p = await moStudio();
    // Thêm 2 mô hình -> chờ tự lưu (chu kỳ 30 giây; ép bằng sự kiện rời trang).
    await p.evaluate(() => { const s = window.__studio; window.__studio.datChon(null); });
    await p.evaluate(() => { const ds = window.__studio.ds(); localStorage.setItem('x', '1'); return ds.length; });
    const s0 = await p.evaluate(() => window.__studio.ds().length);
    await p.keyboard.press('5'); await p.waitForSelector('.luoi-tn .the-tn');
    await p.click('.luoi-tn .the-tn[data-ma="xoai"]');
    const c = await p.evaluate(() => { const s = window.__studio; const r = s.raManHinh(-1880, s.caoTai(-1880, -1570), -1570); return { x: r[0], y: r[1] }; });
    await p.mouse.click(c.x, c.y); await p.waitForTimeout(800);
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); });
    await p.waitForTimeout(1500);
    const idb = await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('ban-do-3d-studio', 1); r.onsuccess = () => { const g = r.result.transaction('kv').objectStore('kv').get('nhap'); g.onsuccess = () => ok(g.result?.so ?? 0); }; r.onerror = () => ok(-1); }));
    kiem(idb === s0 + 1, 'bản nháp tự lưu vào IndexedDB', `${idb} thao tác`);
    // Mất localStorage -> mở lại: đề nghị khôi phục.
    await p.evaluate(() => { localStorage.removeItem('ban-do-3d.studio-nhap'); localStorage.removeItem('ban-do-3d.studio-nhap-luc'); });
    const ctx = p.context();
    await p.close();
    const q = await moStudio(ctx);
    await q.waitForSelector('#canh-goc:not([hidden]) button:has-text("Khôi phục bản tự lưu")', { timeout: 30000 }).catch(() => null);
    const coNut = await q.$('#canh-goc button:has-text("Khôi phục bản tự lưu")');
    kiem(Boolean(coNut), 'mở lại sau khi mất nháp: đề nghị khôi phục bản tự lưu');
    if (coNut) { await coNut.click(); await q.waitForTimeout(800); }
    kiem(await q.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'them').length) === s0 + 1, 'khôi phục đúng bản tự lưu', String(await q.evaluate(() => window.__studio.ds().length)));
    // Hiện diện: viền cam đối tượng người khác chọn.
    await q.waitForTimeout(2000);
    kiem(/khac@xa\.vn/.test(await q.getAttribute('#chi-so', 'title') ?? ''), 'hiện diện: thấy người khác đang mở studio', await q.getAttribute('#chi-so', 'title'));
    // Bảng phiên bản + so sánh.
    await q.click('[data-bang="phien-ban"]'); await q.waitForSelector('#phai-than table');
    kiem(/#2/.test(await q.textContent('#phai-than table')), 'bảng Phiên bản có số phiên bản');
    await q.click('#phai-than button:has-text("So với nháp") >> nth=1'); await q.waitForTimeout(1200);
    kiem(/So với bản NHÁP: \d+ đối tượng đổi/.test(await q.textContent('#phai-than')), 'so sánh phiên bản #1 với nháp theo đối tượng', (await q.textContent('#phai-than h3'))?.slice(0, 80));
    // Ngoại tuyến: gửi duyệt xếp hàng, có mạng lại tự gửi.
    matMang = true; await q.evaluate(() => dispatchEvent(new Event('offline')));
    await q.keyboard.press('Control+s'); await q.waitForSelector('#hop-xuat-ban[open]');
    await q.fill('#xb-ghi-chu', 'gửi lúc mất mạng');
    await q.click('#xb-gui-duyet'); await q.waitForTimeout(1200);
    kiem(/NGOẠI TUYẾN/.test(await q.textContent('#trang-thai')) && guiDuyet === 0, 'ngoại tuyến: gửi duyệt được xếp hàng', await q.textContent('#trang-thai'));
    matMang = false;
    await q.evaluate(() => dispatchEvent(new Event('online')));
    await q.waitForTimeout(2500);
    kiem(guiDuyet === 1, 'có mạng lại: bản chờ tự gửi', String(guiDuyet));
    if (ANH) await q.screenshot({ path: `${ANH}/dot9-q18.png`, timeout: 180000 }).catch(() => null);
    await ctx.close();
  },
});
