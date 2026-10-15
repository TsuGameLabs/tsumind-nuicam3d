/**
 * ĐO RÒ RỈ BỘ NHỚ (đợt 4, Phase R1 - số liệu GỐC cho đợt R; R4 phải làm các số này về mức gốc). Cách chạy: đầu tệp `chung.mjs`.
 * 20 vòng, mỗi vòng: dịch chuyển qua 5 chỗ khác nhau của xã, đổi kiểu tóc nhân vật, đổi phương tiện đi / về, đổi thời tiết mưa / quang.
 * In `renderer.info.memory` (geometries, textures) + heap JS sau vòng 1, 10, 20. Rò rỉ = số tăng dần theo vòng.
 *   SO_VONG=20 node tools/thu/do-ro-ri.mjs   (KHÔNG truyền số làm tham số: `chay()` hiểu tham số là TÊN NHÓM và sẽ không chạy gì)
 */
import { chay, kiem, moi } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const SO_VONG = Number(process.env.SO_VONG ?? 8);
/** Chờ vài khung hình TRÒ CHƠI (máy dựng hình phần mềm 1-3 khung/giây - chờ nhịp đo cả giây thì 20 vòng mất hàng giờ). */
const khung = (p) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction((a) => window.__tg > a + 0.12, t0, { timeout: 120000 }));
const CHO = [[-1812, -679], [-2327, -2362], [900, 100], [-1700, -980], [1500, 300]];
const chonMenu = async (p, nut, chu) => {
  await p.click(nut);
  await p.waitForTimeout(80);
  await p.evaluate(([n, c]) => [...document.querySelector(n).parentElement.querySelectorAll('[role="menuitemradio"]')].find((x) => x.textContent.trim() === c)?.click(), [nut, chu]);
};

await chay({
  async roRi() {
    console.log(`RÒ RỈ BỘ NHỚ: ${SO_VONG} vòng`);
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO });
    const doBoNho = () => p.evaluate(() => ({ hinh: window.__ve.info.memory.geometries, anh: window.__ve.info.memory.textures, ct: window.__ve.info.programs.length, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576) }));
    const ket = [];
    const toc = ['ngan', 'dai', 'bui', 'duoi-ngua'];
    for (let v = 1; v <= SO_VONG; v += 1) {
      for (const [x, z] of CHO) { await p.evaluate(([x, z]) => window.__den(x, z), [x, z]); await khung(p); }
      await p.evaluate((t) => { const o = document.querySelector('#nv-toc'); if (o) { o.value = t; o.dispatchEvent(new Event('input')); } }, toc[v % toc.length]);
      await chonMenu(p, '#doi-xe', 'Xe máy');
      await khung(p);
      await chonMenu(p, '#doi-xe', 'Đi bộ');
      await chonMenu(p, '#doi-thoi-tiet', v % 2 ? 'Mưa' : 'Trời quang');
      await khung(p);
      if (v === 1 || v === Math.ceil(SO_VONG / 2) || v === SO_VONG) { const m = await doBoNho(); ket.push({ v, ...m }); console.log(`  vòng ${v}:`, JSON.stringify(m)); }
    }
    const [a, b] = [ket[0], ket[ket.length - 1]];
    kiem(true, `geometries ${a.hinh} -> ${b.hinh} (+${b.hinh - a.hinh}), textures ${a.anh} -> ${b.anh} (+${b.anh - a.anh}), heap ${a.heap} -> ${b.heap} MB`);
    await p.context().close();
  },
});
