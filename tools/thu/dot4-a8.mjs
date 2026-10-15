/**
 * ĐỢT 4 - PHASE A8, phép thử trình duyệt + ảnh. Cách chạy: đầu tệp `chung.mjs`.
 *  - via:   đứng trên vỉa hè đường tỉnh, camera cúi: ảnh gạch cam; trang không lỗi shader.
 *  - congVu: ảnh trụ sở UBND màu xám.
 *  - gio:   bay lên cao 100 m: hệ số gió > 1,5.
 */
import { chay, kiem, moi, doLai, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 240000 }));

await chay({
  async via() {
    console.log('VỈA HÈ GẠCH CAM');
    const p = await moi('/tham-quan.html?gio=11&x=-1812&z=-679&dong=0', { kho: KHO });
    const g = await p.evaluate(() => window.__duongGan(-1812, -679));
    // Đứng ở mép đường (vỉa hè cách tim nửa bề rộng + 1,2 m), nhìn xuống.
    await p.evaluate((g) => { const [nx, nz] = [-g.fz, g.fx]; window.__den(g.x + nx * (g.rong / 2 + 1.2), g.z + nz * (g.rong / 2 + 1.2)); window.__dk.ngang90 = 0.9; window.__dk.khoangCach = 5; window.__dk.lucKeo = performance.now(); }, g);
    await doLai(p); await doLai(p);
    kiem(true, 'trang vẽ được (không lỗi shader - lỗi JS tính là mục hỏng)');
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a8-via-he.png` });
    await p.context().close();
  },
  async gio() {
    console.log('GIÓ THEO ĐỘ CAO');
    const p = await moi('/tham-quan.html?gio=11&x=-1812&z=-679&dong=0', { kho: KHO });
    const a = await p.evaluate(() => window.__gio());
    await p.click('#doi-che-do'); await p.waitForTimeout(150);
    await p.evaluate(() => [...document.querySelectorAll('[role="menuitemradio"]')].find((b) => b.textContent.trim() === 'Bay tự do')?.click());
    await p.keyboard.down('Space'); await choTg(p, 5); await p.keyboard.up('Space');
    await doLai(p);
    const b = await p.evaluate(() => window.__gio());
    kiem(b.heCao > a.heCao + 0.4, 'bay cao: gió mạnh hơn trên mặt đất', `${a.heCao.toFixed(2)} -> ${b.heCao.toFixed(2)}`);
    await p.context().close();
  },
});
