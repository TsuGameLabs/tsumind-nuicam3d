/**
 * B1 (23/10/2026) - THỦY VÂN + MÃ TRUY VẾT. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Máy dev không có Worker: bài này giả
 * lập ĐÚNG hợp đồng của `workers/api/src/bao-mat.ts` bằng một trạng thái chung trong Node (studio ghi -> trò chơi đọc). Logic máy chủ thật
 * đã kiểm ở vitest `thuy-van.test.ts` trên SQLite.
 *   studio  - thẻ Bảo mật: đổi chế độ / kiểu / độ mờ / dòng 1 / trang -> Lưu -> cấu hình máy chủ đổi; studio tự hiện thủy vân
 *   troChoi - trò chơi hiện lớp thủy vân + mã; gỡ / ẩn / chèn CSS che -> tự dựng lại; ảnh chế độ Ảnh IN thủy vân; tra mã ở studio
 *   cheDo   - Tự động: không cờ -> không hiện, có cờ -> hiện; Tắt -> không hiện, không xin mã
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const BANG = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const mc = { cauHinh: { thuyVan: { cheDo: 'bat', kieu: 'lap', doMo: 8, goc: -30, dong1: 'BẢN THỬ KỸ THUẬT', trang: ['tro-choi'] } }, ma: new Map(), coCo: false, soMa: 0 };
const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status < 400 ? { status: 'success', data } : { status: 'error', message: data }) });
const maMoi = (trang) => {
  const ma = Array.from({ length: 8 }, () => BANG[Math.floor(Math.random() * 32)]).join('');
  mc.ma.set(ma, { ma, thietBi: 'tb-thu-b1', tenThietBi: 'Máy thử B1', soPhien: mc.ma.size + 1, ip: '203.0.113.7', quocGia: 'VN', asn: 'AS7552 Viettel', trinhDuyet: 'Chrome 141', heDieuHanh: 'Linux', ua: 'thu', trang, taoLuc: '2026-10-23 08:00:00' });
  mc.soMa += 1;
  return ma;
};
const TUYEN_TRO_CHOI = [
  [/\/api\/cau-hinh-bao-mat$/, (r) => tra(r, { thuyVan: mc.cauHinh.thuyVan })],
  [/\/api\/truy-vet$/, (r) => tra(r, { ma: maMoi(JSON.parse(r.request().postData() ?? '{}').trang ?? 'tro-choi'), tuDong: mc.coCo }, 201)],
];
const TUYEN_STUDIO = [[/\/api\/studio\//, (r) => {
  const u = new URL(r.request().url()); const p = u.pathname.slice('/api/studio/'.length); const m = r.request().method();
  if (p === 'toi') return tra(r, { email: 'chu@xa.vn', vaiTro: ['quan-tri'], chuSoHuu: true, phamVi: null });
  if (p === 'cau-hinh/bao-mat' && m === 'GET') return tra(r, mc.cauHinh);
  if (p === 'cau-hinh/bao-mat' && m === 'PUT') { mc.cauHinh = JSON.parse(r.request().postData()).giaTri; return tra(r, mc.cauHinh); }
  if (p === 'truy-vet' && m === 'POST') return tra(r, { ma: maMoi('studio'), tuDong: false }, 201);
  if (p.startsWith('truy-vet/')) { const ma = decodeURIComponent(p.slice(9)).toUpperCase().replace(/[#\s-]/g, ''); const d = mc.ma.get(ma); return d ? tra(r, d) : tra(r, `Không có mã ${ma}.`, 404); }
  return tra(r, 'không có', 404);
}]];

const lop = (p) => p.evaluate(() => {
  const c = [...document.body.children].find((x) => x.tagName === 'CANVAS' && x.getAttribute('aria-hidden') === 'true' && getComputedStyle(x).position === 'fixed');
  if (!c) return null;
  const k = getComputedStyle(c);
  return { hien: k.display !== 'none' && k.visibility === 'visible' && Number(k.opacity) === 1, chuot: k.pointerEvents, z: k.zIndex, w: c.width, h: c.height, phu: c.getBoundingClientRect().width >= innerWidth - 1 };
});
const choLop = (p, coLop = true, ms = 30000) => p.waitForFunction((co) => Boolean([...document.body.children].find((x) => x.tagName === 'CANVAS' && x.getAttribute('aria-hidden') === 'true' && getComputedStyle(x).position === 'fixed' && getComputedStyle(x).display !== 'none' && getComputedStyle(x).visibility === 'visible')) === co, coLop, { timeout: ms }).then(() => true, () => false);
const moQuanTri = async () => {
  const p = await moi('/quan-tri.html#bao-mat', { choGame: false, khung: { width: 1280, height: 900 }, tuyen: TUYEN_STUDIO });
  await p.waitForSelector('.bao-mat select', { timeout: 120000 });
  return p;
};
const moTroChoi = async () => {
  const p = await moi('/tham-quan.html?dong=0', { tuyen: TUYEN_TRO_CHOI });
  await p.waitForFunction(() => window.__thuyVan?.() || window.__tg > 30, null, { timeout: 600000 });
  return p;
};

const traMa = async (ma) => {
  const q = await moQuanTri();
  await q.fill('input[aria-label="Mã thủy vân"]', `#${ma.slice(0, 4)}-${ma.slice(4)}`.toLowerCase());
  await q.click('button:has-text("Tra")');
  kiem(await q.waitForSelector('td:has-text("Máy thử B1 (tb-thu-b1)")', { timeout: 30000 }).then(() => true, () => false), 'tra mã (gõ chữ thường) -> ra đúng thiết bị');
  kiem(await q.locator('td:has-text("203.0.113.7")').count() > 0, 'kết quả có IP');
  await q.context().close();
};

await chay({
  async studio() {
    console.log('STUDIO - THẺ BẢO MẬT');
    const p = await moQuanTri();
    const sl = p.locator('.bao-mat select');
    await sl.nth(0).selectOption('bat'); await sl.nth(1).selectOption('giua');
    await p.locator('.bao-mat input[type=range]').nth(0).evaluate((e) => { e.value = '30'; e.dispatchEvent(new Event('input')); });
    await p.locator('.bao-mat input[type=range]').nth(1).evaluate((e) => { e.value = '-20'; e.dispatchEvent(new Event('input')); });
    await p.locator('.bao-mat label:has-text("Dòng 1") input').fill('THỬ B1');
    await p.locator('.bao-mat fieldset label:has-text("Studio") input').check();
    const xem = await p.locator('.xem-thuy-van').evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) n += 1; return n; });
    kiem(xem > 200, 'xem trước vẽ chữ thủy vân (điểm ảnh sáng)', `${xem} điểm`);
    await p.click('button:has-text("Lưu cấu hình")');
    await p.waitForSelector('text=Đã lưu', { timeout: 30000 });
    const tv = mc.cauHinh.thuyVan;
    kiem(tv.cheDo === 'bat' && tv.kieu === 'giua' && tv.doMo === 30 && tv.goc === -20 && tv.dong1 === 'THỬ B1' && tv.trang.join() === 'tro-choi,studio', 'Lưu -> cấu hình máy chủ đổi đúng', JSON.stringify(tv));
    await p.reload(); await p.waitForSelector('.bao-mat select', { timeout: 120000 });
    kiem(await choLop(p), 'studio (trang "Studio" được chọn) tự hiện thủy vân');
    kiem(mc.ma.size > 0 && [...mc.ma.values()].some((x) => x.trang === 'studio'), 'studio xin mã truy vết cho phiên của mình');
    if (ANH) await p.screenshot({ path: `${ANH}/dot-b1-studio.png` }).catch(() => null);
    await p.context().close();
  },

  async troChoi() {
    console.log('TRÒ CHƠI - LỚP THỦY VÂN, TỰ DỰNG LẠI, ẢNH, TRA MÃ');
    mc.cauHinh.thuyVan = { cheDo: 'bat', kieu: 'lap', doMo: 20, goc: -30, dong1: 'BẢN THỬ KỸ THUẬT', trang: ['tro-choi'] };
    const p = await moTroChoi();
    kiem(await choLop(p, true, 120000), 'lớp thủy vân hiện');
    const l = await lop(p);
    kiem(l && l.chuot === 'none' && l.z === '20' && l.phu, 'phủ toàn màn, không chặn chuột, z-index 20', JSON.stringify(l));
    const ma = await p.evaluate(() => window.__thuyVan()?.ma());
    kiem(ma && mc.ma.has(ma), 'mã truy vết của phiên = mã máy chủ cấp', ma);
    await p.evaluate(() => [...document.body.children].find((x) => x.tagName === 'CANVAS' && x.getAttribute('aria-hidden') === 'true')?.remove());
    kiem(await choLop(p, true, 60000), 'gỡ phần tử -> tự dựng lại');
    await p.evaluate(() => { const c = [...document.body.children].find((x) => x.tagName === 'CANVAS' && x.getAttribute('aria-hidden') === 'true'); c.style.display = 'none'; });
    kiem(await choLop(p, true, 60000), 'đặt display:none -> tự hiện lại');
    await p.addStyleTag({ content: 'canvas[aria-hidden] { visibility: hidden !important; opacity: 0 !important; }' });
    kiem(await choLop(p, true, 60000), 'chèn CSS che (!important) -> vẫn hiện');
    // Chế độ Ảnh: ảnh xuất có thủy vân IN vào điểm ảnh.
    await p.keyboard.press('p');
    await p.waitForFunction(() => window.__cheDoAnh?.(), null, { timeout: 300000 });
    const anh = await p.evaluate(() => {
      const tv = window.__thuyVan(); const goc = tv.veLen; let doi = 0; let goi = 0;
      tv.veLen = (g, w, h) => { goi += 1; const a = g.getImageData(0, 0, w, h).data.slice(); goc(g, w, h); const b = g.getImageData(0, 0, w, h).data; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1]) doi += 1; };
      const c = window.__cheDoAnh().dungAnh(); tv.veLen = goc;
      return { goi, doi, w: c.width, h: c.height };
    });
    kiem(anh.goi === 1 && anh.doi > 500, 'ảnh chế độ Ảnh: thủy vân in vào điểm ảnh', JSON.stringify(anh));
    if (ANH) await p.screenshot({ path: `${ANH}/dot-b1-tro-choi.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
    await traMa(ma);
  },

  async traMaRieng() {
    console.log('TRA MÃ (mã giả lập)');
    await traMa(maMoi('tro-choi'));
  },

  async cheDo() {
    console.log('CHẾ ĐỘ TỰ ĐỘNG / TẮT');
    mc.cauHinh.thuyVan = { cheDo: 'tu-dong', kieu: 'lap', doMo: 10, goc: -30, dong1: 'BẢN THỬ KỸ THUẬT', trang: ['tro-choi'] };
    mc.coCo = false;
    const n0 = mc.soMa;
    const p = await moTroChoi();
    await p.waitForFunction(() => window.__thuyVan?.(), null, { timeout: 120000 }).catch(() => null);
    kiem(mc.soMa > n0 && !(await choLop(p, true, 8000)) && (await p.evaluate(() => window.__thuyVan()?.dangHien())) === false, 'Tự động, thiết bị sạch -> có mã nhưng KHÔNG hiện');
    mc.coCo = true;
    await p.reload();
    await p.waitForFunction(() => window.__thuyVan?.(), null, { timeout: 600000 }).catch(() => null);
    kiem(await choLop(p, true, 60000), 'Tự động, thiết bị có tín hiệu DevTools -> hiện');
    await p.evaluate(() => window.__thuyVan().huy());
    mc.cauHinh.thuyVan = { ...mc.cauHinh.thuyVan, cheDo: 'tat' };
    const n1 = mc.soMa;
    await p.reload();
    await p.waitForFunction(() => window.__thuyVan?.(), null, { timeout: 600000 }).catch(() => null);
    kiem(!(await choLop(p, true, 8000)) && mc.soMa === n1, 'Tắt -> không hiện, không xin mã');
    await p.context().close();
  },
});
