/**
 * ĐỢT 4 - PHASE A7, phép thử trình duyệt + ảnh. Cách chạy: đầu tệp `chung.mjs`.
 *  - mua:  chọn Mưa: có tia nước bắn khi hạt chạm (đếm vụ bắn đang sống), mặt đất ướt dần, vũng nước hiện; lượt vẽ trong chỉ tiêu.
 *  - nang: chọn Nắng gắt lúc 12 giờ, đứng yên ngoài nắng: mồ hôi + cử chỉ mệt sau ~40 giây trò chơi (ép bằng __phoiNang).
 */
import { chay, kiem, moi, doLai, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' };
const chonMenu = async (p, nut, chu) => {
  await p.click(nut);
  await p.waitForTimeout(150);
  return p.evaluate(([n, c]) => { const b = [...document.querySelector(n).parentElement.querySelectorAll('[role="menuitemradio"]')].find((x) => x.textContent.trim() === c); b?.click(); return Boolean(b); }, [nut, chu]);
};

await chay({
  async mua() {
    console.log('MƯA: tia nước, đất ướt, vũng');
    const p = await moi('/tham-quan.html?gio=11&x=-1812&z=-679&dong=0', { kho: KHO });
    kiem(await chonMenu(p, '#doi-thoi-tiet', 'Mưa'), 'chọn Mưa');
    await doLai(p); await doLai(p);
    const s = await p.evaluate(() => window.__thoiTiet());
    kiem(s.tia > 3, 'hạt mưa chạm bề mặt: có tia nước đang bắn', JSON.stringify(s));
    await p.evaluate(() => window.__thoiTiet(1));
    await doLai(p);
    const s2 = await p.evaluate(() => window.__thoiTiet());
    kiem(s2.uot > 0.9 && s2.vung, 'ướt hẳn: vũng nước hiện', JSON.stringify(s2));
    const d = await doLai(p);
    kiem(d.luotVe <= 800, 'lượt vẽ khi mưa (mức Vừa) trong chỉ tiêu', `${d.luotVe}`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a7-mua.png` });
    await p.context().close();
  },
  async nang() {
    console.log('NẮNG GẮT: mồ hôi + cử chỉ mệt');
    const p = await moi('/tham-quan.html?gio=12&x=-1812&z=-679&dong=0', { kho: KHO });
    kiem(await chonMenu(p, '#doi-thoi-tiet', 'Nắng gắt'), 'chọn Nắng gắt');
    await p.evaluate(() => window.__thoiTiet(undefined, 60));
    await p.waitForFunction(() => window.__thoiTiet().cuChi, null, { timeout: 120000 });
    const s = await p.evaluate(() => window.__thoiTiet());
    kiem(s.cuChi === 'lau-mo-hoi' || s.cuChi === 'tho-doc' || s.cuChi === 'nhin-quanh', 'đứng yên ngoài nắng lâu: có cử chỉ mệt', JSON.stringify(s));
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a7-nang-gat.png` });
    await p.context().close();
  },
});
