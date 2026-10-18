/**
 * ĐỢT 8 P5 - phép thử trình duyệt (bầu trời + mưa). Cách chạy: đầu tệp `chung.mjs`. Chụp ảnh nhìn lên trời ở: đêm (sao, ngân hà,
 * trăng), trời quang (mây), nắng gắt (chói), mưa (u ám + hạt mềm), vừa tạnh (cầu vồng); kiểm vòm trời đã nạp + số liệu trời.
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const chup = (p, ten) => (ANH ? p.screenshot({ path: `${ANH}/dot8-p5-${ten}.png`, timeout: 180000 }).catch(() => null) : null);
const datTT = (p, ma) => p.evaluate((m) => { const s = document.querySelector('#thoi-tiet'); s.value = m; s.dispatchEvent(new Event('change')); }, ma);
const nhinTroi = (p, goc = -0.45) => p.evaluate((g) => { window.__dk.ngang90 = g; window.__dk.khoangCach = 6; }, goc);

await chay({
  async dem() {
    console.log('ĐÊM: sao + ngân hà + trăng');
    const p = await moi('/tham-quan.html?gio=22&dong=0', { kho: KHO, khung: { width: 960, height: 540 } });
    await p.waitForFunction(() => window.__troi().vom, null, { timeout: 120000 });
    await nhinTroi(p, -0.9);
    await choTg(p, 1);
    const t = await p.evaluate(() => window.__troi());
    kiem(t.vom, 'vòm trời đã nạp', JSON.stringify(t));
    await chup(p, 'dem');
    await p.context().close();
  },
  async ngay() {
    console.log('NGÀY: trời quang (mây), nắng gắt, mưa, vừa tạnh (cầu vồng)');
    const p = await moi('/tham-quan.html?gio=16&dong=0', { kho: KHO, khung: { width: 960, height: 540 } });
    await p.waitForFunction(() => window.__troi().vom, null, { timeout: 120000 });
    await nhinTroi(p);
    await choTg(p, 1);
    await chup(p, 'quang');
    await datTT(p, 'nang-gat');
    await choTg(p, 4);
    kiem((await p.evaluate(() => window.__troi().choi)) > 0.4, 'nắng gắt: chói tăng');
    await chup(p, 'nang-gat');
    await datTT(p, 'mua');
    await choTg(p, 4);
    const m = await p.evaluate(() => window.__troi());
    kiem(m.may > 0.8 && m.mayToi > 0.5, 'mưa: mây phủ kín, tối', JSON.stringify(m));
    await nhinTroi(p, 0.15);
    await choTg(p, 1);
    await chup(p, 'mua');
    await datTT(p, 'quang');
    // Cầu vồng đối diện mặt trời: quay camera lưng về mặt trời chiều (mặt trời ở tây -> nhìn về đông).
    await p.evaluate(() => { window.__dk.xoay = Math.PI / 2 + Math.PI; window.__dk.ngang90 = -0.25; window.__dk.khoangCach = 6; });
    await choTg(p, 8);
    const c = await p.evaluate(() => window.__troi());
    kiem(c.cauVong > 0.15, 'vừa tạnh: có cầu vồng', JSON.stringify(c));
    await chup(p, 'cau-vong');
    await p.context().close();
  },
});
