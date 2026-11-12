/**
 * THỬ V1 (kế hoạch V, 22/10/2026): bản đồ 3D không còn chia sẻ cho bên nhúng. Cách chạy: đầu tệp `chung.mjs`.
 *   la    - trang chủ ở NGUỒN LẠ (127.0.0.1, ví như một website ngoài) nhúng khung localhost + `che-do=3d`: khung vẫn 2D, không nút 3D,
 *           không nút Thả nhân vật, KHÔNG tải mã 3D.
 *   ba0   - `3d=0` ép 2D cả khi mở trực tiếp.
 *   truc  - mở trực tiếp (không khung, như studio "Xem như bản đồ nhúng"): còn nút 3D.
 */
import { br, GOC, kiem, chay } from './chung.mjs';

const LA = GOC.replace('localhost', '127.0.0.1');
const ma3d = (ds) => ds.filter((u) => /ban-do-3d|three\/build|three\.module|dung-the-gioi/.test(u));

await chay({
  la: async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    const yeuCau = [];
    p.on('request', (r) => yeuCau.push(r.url()));
    await p.goto(`${LA}/tools/thu/nhung/chu.html?che-do=3d&goc=${encodeURIComponent(GOC)}`);
    await p.waitForFunction(() => document.getElementById('bd')?.contentWindow, null, { timeout: 60000 });
    const f = await (async () => { for (let i = 0; i < 120; i += 1) { const x = p.frames().find((y) => y.url().includes('/nhung.html')); if (x) return x; await p.waitForTimeout(500); } return null; })();
    kiem(!!f, 'có khung nhúng');
    await f.waitForFunction(() => document.querySelector('#lop-2d .maplibregl-canvas'), null, { timeout: 240000 });
    await p.waitForTimeout(3000);
    kiem(await f.getAttribute('#khung', 'data-che-do') === '2d', 'nguồn lạ + che-do=3d: khung vẫn 2D');
    kiem(await f.locator('#nut-che-do').isHidden(), 'không nút đổi 3D');
    kiem(await f.locator('#nut-tha').isHidden(), 'không nút Thả nhân vật');
    kiem(!ma3d(yeuCau).length, 'không tải mã 3D', ma3d(yeuCau).slice(0, 3).join(' '));
    await ctx.close();
  },
  ba0: async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    const yeuCau = [];
    p.on('request', (r) => yeuCau.push(r.url()));
    await p.goto(`${GOC}/nhung.html?3d=0&che-do=3d`);
    await p.waitForFunction(() => document.querySelector('#lop-2d .maplibregl-canvas'), null, { timeout: 240000 });
    kiem(await p.getAttribute('#khung', 'data-che-do') === '2d' && await p.locator('#nut-che-do').isHidden(), '3d=0: 2D, không nút 3D');
    kiem(!ma3d(yeuCau).length, '3d=0: không tải mã 3D');
    await ctx.close();
  },
  truc: async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } });
    const p = await ctx.newPage();
    await p.goto(`${GOC}/nhung.html`);
    await p.waitForFunction(() => document.querySelector('#lop-2d .maplibregl-canvas'), null, { timeout: 240000 });
    kiem(await p.locator('#nut-che-do').isVisible(), 'mở trực tiếp: còn nút 3D');
    await ctx.close();
  },
});
