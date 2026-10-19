/**
 * BOT RONG RUỔI (đợt 9 Q3, Z13): dịch tới `SO` điểm mẫu dọc đường thật khắp xã, lần lượt ĐI BỘ / LÁI Ô TÔ / XE MÁY theo hướng tuyến
 * 3 giây trò chơi, ghi mỗi khung (`__ghiChan`) rồi tìm: KẸT (giữ phím đi mà gần như không nhích, phía trước KHÔNG có tường), CHÌM
 * (chân dưới mặt đi > 0,2 m), GIẬT LÙI (một khung lùi ngược hướng đi > 0,25 m), RUNG (độ cao đổi chiều liên tục > 4 cm trên đường).
 * Cách chạy: như `chung.mjs`; `SO=24` đổi số điểm. In bảng chỗ hỏng (tọa độ để dịch tới xem: `?x=..&z=..`).
 */
import { chay, kiem, moi } from './chung.mjs';

const SO = Number(process.env.SO ?? 12);
const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const KIEU = ['di-bo', 'o-to', 'xe-may'];

await chay({
  async rongRuoi() {
    console.log(`BOT RONG RUỔI: ${SO} điểm x đi bộ / ô tô / xe máy`);
    const p = await moi('/tham-quan.html?dong=0', { kho: KHO });
    const mau = await p.evaluate((n) => window.__q3.mau(n), SO);
    const hong = [];
    for (const [k, m] of mau.entries()) {
      const kieu = KIEU[k % KIEU.length];
      await p.evaluate(([x, z, h, ma]) => { window.__q3.xe(ma); window.__q3.den(x, z, h); }, [m.x, m.z, m.h, kieu]);
      await choTg(p, 0.8);
      await p.evaluate(() => { window.__ghiChan = []; });
      const dau = await p.evaluate(() => window.__q3.trang());
      await p.keyboard.down('KeyW');
      await choTg(p, 3);
      await p.keyboard.up('KeyW');
      const [cuoi, ghi, tuong] = await Promise.all([
        p.evaluate(() => window.__q3.trang()),
        p.evaluate(() => window.__ghiChan),
        // Phía trước có tường / nhà trong 3 m?
        p.evaluate(([x, z, h, y]) => window.__vl.tiaTuong({ x, y: y + 0.9, z }, { x: -Math.sin(h), y: 0, z: -Math.cos(h) }, 3), [m.x, m.z, m.h, dau.chan]),
      ]);
      const [fx, fz] = [-Math.sin(m.h), -Math.cos(m.h)];
      const di = (cuoi.x - dau.x) * fx + (cuoi.z - dau.z) * fz;
      let lui = 0; let chim = 0; let doiChieu = 0; let dyTruoc = 0;
      for (let i = 1; i < ghi.length; i += 1) {
        const [x0, z0, y0] = ghi[i - 1];
        const [x1, z1, y1, mat] = ghi[i];
        if ((x1 - x0) * fx + (z1 - z0) * fz < -0.25) lui += 1;
        if (y1 < mat - 0.2) chim += 1;
        const dy = y1 - y0;
        if (Math.abs(dy) > 0.04 && Math.sign(dy) !== Math.sign(dyTruoc) && dyTruoc !== 0) doiChieu += 1;
        if (Math.abs(dy) > 0.04) dyTruoc = dy;
      }
      const ket = di < (kieu === 'di-bo' ? 2 : 1) && tuong === null;
      const loi = [ket && 'kẹt', chim && `chìm ${chim}`, lui && `giật lùi ${lui}`, doiChieu > 3 && `rung ${doiChieu}`].filter(Boolean);
      console.log(`  ${loi.length ? '!' : '·'} ${String(k).padStart(2)} ${kieu.padEnd(6)} ${m.ten.slice(0, 22).padEnd(22)} x=${m.x.toFixed(0)} z=${m.z.toFixed(0)} đi ${di.toFixed(1)} m${tuong !== null ? ' (tường trước)' : ''} ${loi.join(', ')}`);
      if (loi.length) hong.push({ k, kieu, x: Math.round(m.x), z: Math.round(m.z), loi });
    }
    kiem(hong.filter((h) => h.loi.some((l) => l.startsWith('chìm'))).length === 0, 'không điểm nào CHÌM dưới mặt đi');
    kiem(hong.filter((h) => h.loi.some((l) => l.startsWith('giật'))).length === 0, 'không điểm nào GIẬT LÙI');
    kiem(hong.filter((h) => h.loi.includes('kẹt')).length === 0, 'không điểm nào KẸT khi phía trước thoáng', JSON.stringify(hong.filter((h) => h.loi.includes('kẹt'))));
    kiem(hong.filter((h) => h.loi.some((l) => l.startsWith('rung'))).length <= Math.ceil(SO / 12), 'rung độ cao: tối đa 1 / 12 điểm', JSON.stringify(hong.filter((h) => h.loi.some((l) => l.startsWith('rung')))));
    // Lên bậc cổng công trình (sân cao hơn đường): từ chân cầu thang đi bộ thẳng vào cổng phải tới mặt sân.
    const cong = (await p.evaluate(() => window.__q3.cong()));
    await p.evaluate(() => window.__q3.xe('di-bo'));
    let lenSan = 0; let canLen = 0; const ketBac = [];
    for (const c of cong) {
      await p.evaluate(([x, z, h]) => window.__q3.den(x, z, h), [c.x, c.z, c.h]);
      await choTg(p, 0.8);
      const dau = await p.evaluate(() => window.__q3.trang());
      // Chân cầu thang ngoài ranh giới xã (dịch tới bị kẹp về ranh) hoặc sân không cao hơn chân: bỏ qua.
      if (Math.hypot(dau.x - c.x, dau.z - c.z) > 3) { console.log(`  - cổng ${c.ten} x=${c.x.toFixed(0)} z=${c.z.toFixed(0)}: chân cầu thang ngoài vùng chơi, bỏ qua`); continue; }
      if (c.san - dau.chan < 0.15) continue;
      canLen += 1;
      await p.keyboard.down('KeyW');
      await choTg(p, c.giay);
      await p.keyboard.up('KeyW');
      const cuoi = await p.evaluate(() => window.__q3.trang());
      const ok = cuoi.chan > c.san - 0.12;
      if (ok) lenSan += 1; else ketBac.push({ ten: c.ten, x: Math.round(c.x), z: Math.round(c.z), chan: +(cuoi.chan - dau.chan).toFixed(2), san: +(c.san - dau.chan).toFixed(2) });
      console.log(`  ${ok ? '·' : '!'} cổng ${c.ten.padEnd(12)} x=${c.x.toFixed(0)} z=${c.z.toFixed(0)} sân cao ${(c.san - dau.chan).toFixed(2)} m -> lên ${(cuoi.chan - dau.chan).toFixed(2)} m`);
    }
    kiem(canLen === 0 || lenSan === canLen, `đi bộ vào cổng lên được mặt sân (${lenSan} / ${canLen})`, JSON.stringify(ketBac));
    await p.context().close();
  },
});
