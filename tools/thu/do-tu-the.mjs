/**
 * ĐO TƯ THẾ nhân vật thật qua nhiều khung hình (Phase 4 đợt 2): đầu / cột sống quay khỏi tư thế nghỉ bao nhiêu độ, đầu lệch ngang
 * bao nhiêu, bàn tay rung bao nhiêu giữa hai khung liên tiếp - ở từng trạng thái (đứng, đi, chạy, ngồi từng loại xe: đứng yên,
 * chạy thẳng, vào cua). Dùng để TÁI HIỆN lỗi "đầu ngước trời / quay ngược / thân cong / tay run" và làm phép thử hồi quy.
 * Cách chạy: đầu `chung.mjs`. In bảng; `GIOI=nam` đổi giới tính.
 */
import { br, chay, kiem, moi } from './chung.mjs';

const GIOI = process.env.GIOI ?? 'nu';
const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': JSON.stringify({ gioiTinh: GIOI, dang: process.env.DANG ?? 'vua' }) };
const choGame = async (p, giay) => { const t0 = await p.evaluate(() => window.__tg ?? 0); await p.waitForFunction(([a, g]) => (window.__tg ?? 0) - a >= g, [t0, giay], { timeout: 300000, polling: 100 }); };
const chonXe = (p, ma) => p.evaluate((m) => { document.querySelector('#doi-xe').click(); document.querySelector(`.menu:not([hidden]) [data-ma="${m}"]`).click(); document.activeElement?.blur(); }, ma);
/** Ghi tư thế trong `giay` giây trò chơi (bỏ 0,6 giây đầu cho hoạt ảnh chuyển xong) rồi tóm tắt. */
export const ghi = async (p, giay, phim = []) => {
  for (const k of phim) await p.keyboard.down(k);
  await choGame(p, 0.6);
  await p.evaluate(() => { window.__tuThe(true); window.__ghiTuThe = true; });
  await choGame(p, giay);
  const ds = await p.evaluate(() => { window.__ghiTuThe = false; return window.__tuThe(); });
  for (const k of phim) await p.keyboard.up(k);
  const max = (f) => Math.max(...ds.map(f));
  let rung = 0;
  for (let i = 1; i < ds.length; i += 1) for (const o of [0, 3]) rung = Math.max(rung, Math.hypot(ds[i].tay[o] - ds[i - 1].tay[o], ds[i].tay[o + 1] - ds[i - 1].tay[o + 1], ds[i].tay[o + 2] - ds[i - 1].tay[o + 2]));
  return { khung: ds.length, gocDau: max((t) => t.gocDau), gocLung: max((t) => t.gocLung), lech: max((t) => Math.abs(t.dauLech)), truoc: max((t) => Math.abs(t.dauTruoc)), caoMin: Math.min(...ds.map((t) => t.dauCao)), rungTay: rung };
};
const dong = (ten, s) => `  ${ten.padEnd(34)} khung ${String(s.khung).padStart(3)} | đầu ${s.gocDau.toFixed(0).padStart(3)}° lưng ${s.gocLung.toFixed(0).padStart(3)}° | đầu lệch ngang ${s.lech.toFixed(2)} m, ra trước ${s.truoc.toFixed(2)} m, cao hơn chậu ${s.caoMin.toFixed(2)} m | tay rung ${(s.rungTay * 100).toFixed(1)} cm/khung`;

await chay({
  async do() {
    console.log(`ĐO TƯ THẾ (giới ${GIOI})`);
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO });
    await p.evaluate(() => window.__raDuong());
    await p.mouse.click(550, 350);
    const kq = {};
    kq.dung = await ghi(p, 2); console.log(dong('đứng', kq.dung));
    kq.di = await ghi(p, 2.5, ['KeyW']); console.log(dong('đi', kq.di));
    kq.chay = await ghi(p, 2.5, ['KeyW', 'ShiftLeft']); console.log(dong('chạy', kq.chay));
    for (const xe of ['xe-dap', 'xe-dap-dien', 'xe-may', 'xe-may-dien', 'o-to', 'xe-dien', 'xe-khach']) {
      await p.evaluate(() => window.__raDuong());
      await chonXe(p, xe);
      await p.mouse.click(550, 350);
      kq[`${xe}:yen`] = await ghi(p, 2); console.log(dong(`${xe} đứng yên`, kq[`${xe}:yen`]));
      kq[`${xe}:thang`] = await ghi(p, 3, ['KeyW']); console.log(dong(`${xe} chạy thẳng`, kq[`${xe}:thang`]));
      kq[`${xe}:cua`] = await ghi(p, 3, ['KeyW', 'KeyA']); console.log(dong(`${xe} vào cua trái`, kq[`${xe}:cua`]));
      await chonXe(p, 'di-bo');
    }
    // Giới hạn chấp nhận: đầu không quay quá 75 độ khỏi tư thế nghỉ, đầu không lệch ngang quá 25 cm (xe hai bánh nghiêng cua thì cả
    // người nghiêng nhưng đầu vẫn thẳng hàng với chậu TRONG HỆ THÂN), bàn tay không nhảy quá 6 cm giữa hai khung khi ngồi xe.
    for (const [ten, s] of Object.entries(kq)) {
      const ngoi = ten.includes(':');
      kiem(s.gocDau < 75 && s.lech < 0.25 && s.caoMin > 0.3 && (!ngoi || s.rungTay < 0.06), `${ten}: tư thế trong giới hạn`, `đầu ${s.gocDau.toFixed(0)}°, lệch ${s.lech.toFixed(2)} m, tay rung ${(s.rungTay * 100).toFixed(1)} cm`);
    }
    await p.context().close();
  },
});
