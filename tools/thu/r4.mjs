/**
 * KẾ HOẠCH R4 (22/10/2026): vành đai 5 km trong studio (xem + sửa nhẹ), trò chơi (cảnh xa), bản đồ nhúng 3D (sửa độ cao ngoài xã hiện trên
 * vành). Chỉ dev server.
 *   npm run dev   rồi   CHROME=... node tools/thu/r4.mjs
 */
import { br, chay, GOC, kiem, moi, sanSang } from './chung.mjs';

const NGOAI = [11000, 1000]; // ngoài xã, trong vành (phía đông)
const goi = { v: 1, o: { '0_0': [{ loai: 'do-cao', id: 'dc-r4', x: NGOAI[0], z: NGOAI[1], banKinh: 150, doi: 40 }] } };
const ganGoi = (ctx) => ctx.route('**/api/the-gioi', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: { bam: 'r4', patch: goi } }) }));

await chay({
  'studio': async () => {
    const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 760 }, choGame: false });
    await p.waitForFunction(() => window.__studio && document.getElementById('khung').dataset.vanh, null, { timeout: 300000 });
    kiem(await p.getAttribute('#khung', 'data-vanh') === '7', 'studio: vành đai + 7 xã lân cận hiện làm ngữ cảnh');
    const n0 = await p.evaluate(() => window.__studio.ds().length);
    const cao0 = await p.evaluate(([x, z]) => window.__studio.caoTai(x, z), NGOAI);
    // Mô hình ngoài xã -> chặn.
    await p.evaluate(([x, z]) => { const s = window.__studio; s.apLenh([...s.ds(), { loai: 'them', id: 'm-r4', mo: 'tru-so', x, z, xoay: 0, co: 1 }]); }, NGOAI);
    kiem(await p.evaluate(() => window.__studio.ds().length) === n0, 'studio: đặt mô hình ngoài xã bị chặn (có thông báo)');
    // Đắp độ cao ngoài xã -> được, vành nâng lên.
    await p.evaluate(([x, z]) => { const s = window.__studio; s.apLenh([...s.ds(), { loai: 'do-cao', id: 'dc-r4s', x, z, banKinh: 150, doi: 40 }]); }, NGOAI);
    await p.waitForFunction(([x, z, c]) => window.__studio.caoTai(x, z) > c + 20, [NGOAI[0], NGOAI[1], cao0], { timeout: 60000 }).catch(() => null);
    const cao1 = await p.evaluate(([x, z]) => window.__studio.caoTai(x, z), NGOAI);
    kiem(await p.evaluate(() => window.__studio.ds().length) === n0 + 1 && cao1 > cao0 + 20, 'studio: đắp độ cao ngoài xã -> áp lên lưới vành', `${cao0.toFixed(1)} -> ${cao1.toFixed(1)} m`);
    await p.context().close();
  },
  'tro-choi': async () => {
    const p = await moi('/tham-quan.html?dong=0', { khung: { width: 1100, height: 700 }, kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}', 'ban-do-3d.do-hoa': 'vua' } }); // máy không card tự chọn Thấp (tắt vành)
    await ganGoi(p.context());
    await p.reload();
    await sanSang(p);
    await p.waitForFunction(() => window.__vanh?.() > 0, null, { timeout: 300000 }).catch(() => null);
    kiem(await p.evaluate(() => window.__vanh?.() ?? -1) > 0, 'trò chơi: vành đai nạp làm cảnh xa (chỉ hình)', String(await p.evaluate(() => window.__vanh?.())));
    await p.context().close();
  },
  'nhung-3d': async () => {
    const ctx = await br.newContext({ viewport: { width: 1100, height: 700 } });
    await ganGoi(ctx);
    const p = await ctx.newPage();
    await p.goto(`${GOC}/nhung.html?che-do=3d`);
    await p.waitForFunction(() => document.getElementById('khung')?.dataset.vanh, null, { timeout: 300000 });
    const c = await p.evaluate(([x, z]) => window.__caoTong3(x, z), NGOAI);
    // Cùng điểm ở vành gốc (không gói) để so.
    const p2 = await (await br.newContext({ viewport: { width: 1100, height: 700 } })).newPage();
    await p2.route('**/api/the-gioi', (r) => r.fulfill({ status: 404, body: '{}' }));
    await p2.goto(`${GOC}/nhung.html?che-do=3d`);
    await p2.waitForFunction(() => document.getElementById('khung')?.dataset.vanh, null, { timeout: 300000 });
    const c0 = await p2.evaluate(([x, z]) => window.__caoTong3(x, z), NGOAI);
    kiem(c > c0 + 20, 'nhúng 3D: sửa độ cao ngoài xã của gói hiện trên vành', `${c0.toFixed(1)} -> ${c.toFixed(1)} m`);
    await ctx.close(); await p2.context().close();
  },
});
