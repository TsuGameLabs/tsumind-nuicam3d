/**
 * ĐỢT 9 Q4 - phép thử trình duyệt (thiết bị + tải, Z26). Chạy trên BẢN XEM TRƯỚC Pages (CSP thật + `/offline-manifest.json` chỉ có
 * ở bản dựng): `GOC=https://<id>.<du-an-game>.pages.dev CHROME=... node tools/thu/dot9-q4.mjs`. Kiểm: tự tải ngầm gói offline khi "Wi-Fi"
 * (giả lập `navigator.connection`), KHÔNG tải khi 4G; lượt chạm đầu trên Android vào toàn màn hình + khóa ngang; đoán mức đồ họa
 * theo GPU; nền tối chống chớp.
 */
import { chay, kiem, moi } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
/** Giả lập loại mạng + API toàn màn hình / khóa hướng (trình duyệt thử không có màn hình thật). */
const giaLap = (mang) => `(() => {
  const mang = ${JSON.stringify(mang)};
  Object.defineProperty(navigator, 'connection', { configurable: true, get: () => Object.assign(new EventTarget(), mang) });
  window.__fs = 0; window.__khoa = null;
  Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => true });
  Element.prototype.requestFullscreen = function () { window.__fs += 1; return Promise.resolve(); };
  if (screen.orientation) screen.orientation.lock = (h) => { window.__khoa = h; return Promise.resolve(); };
})()`;

await chay({
  async taiNgam() {
    console.log('TẢI NGẦM THEO LOẠI MẠNG');
    const p = await moi('/tham-quan.html?dong=0&tai-ngam-sau=1500', { kho: KHO, truoc: giaLap({ type: 'wifi', effectiveType: '4g', saveData: false }) });
    const tb = await p.evaluate(() => window.__thietBi?.());
    kiem(Boolean(tb), 'có đầu dò thiết bị', JSON.stringify(tb));
    console.log('    GPU:', tb?.gpu, '-> mức', tb?.muc);
    const xong = await p.waitForFunction(() => window.__taiNgam?.().trang === 'xong', null, { timeout: 600000, polling: 1000 }).then(() => true).catch(() => false);
    const so = await p.evaluate(async () => (await (await caches.open('ban-do-3d-goi')).keys()).length);
    kiem(xong && so > 20, 'Wi-Fi: tự tải ngầm XONG mọi gói, không hộp thoại', `${so} tệp`);
    kiem(await p.evaluate(() => localStorage.getItem('ban-do-3d.offline-ban') !== null), 'ghi phiên bản gói đã tải');
    await p.context().close();
    const q = await moi('/tham-quan.html?dong=0&tai-ngam-sau=500', { kho: KHO, truoc: giaLap({ type: 'cellular', effectiveType: '4g', saveData: false }), camUng: true, khung: { width: 900, height: 420 } });
    await q.waitForTimeout(4000);
    const t4 = await q.evaluate(() => window.__taiNgam?.());
    kiem(t4 && !t4.duoc && t4.trang === 'chua', '4G: KHÔNG tải ngầm', JSON.stringify(t4));
    await q.context().close();
  },
  async toanManHinh() {
    console.log('TOÀN MÀN HÌNH + KHÓA NGANG (Android giả lập)');
    const p = await moi('/tham-quan.html?dong=0', { kho: KHO, camUng: true, khung: { width: 900, height: 420 }, truoc: giaLap({ type: 'cellular' }) });
    kiem(await p.evaluate(() => window.__fs === 0), 'chưa chạm: chưa vào toàn màn hình');
    await p.touchscreen.tap(450, 200);
    await p.waitForFunction(() => window.__khoa !== null, null, { timeout: 20000 }).catch(() => null);
    const r = await p.evaluate(() => ({ fs: window.__fs, khoa: window.__khoa }));
    kiem(r.fs === 1 && r.khoa === 'landscape', 'lượt chạm đầu (đang cầm NGANG): toàn màn hình + khóa ngang', JSON.stringify(r));
    const nen = await p.evaluate(() => ({ cs: getComputedStyle(document.documentElement).colorScheme, canh: getComputedStyle(document.querySelector('#canh')).backgroundColor }));
    kiem(nen.cs === 'dark' && nen.canh !== 'rgba(0, 0, 0, 0)', 'chống chớp: color-scheme tối + nền canvas', JSON.stringify(nen));
    await p.context().close();
  },
});
