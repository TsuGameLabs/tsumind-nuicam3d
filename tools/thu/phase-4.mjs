/**
 * PHÉP THỬ TRÌNH DUYỆT - Phase 3 + 4 đợt 13/10/2026: nhân vật (tay xuôi, trang phục Khmer) và bảy loại xe (người lái ngồi đúng
 * yên, tay trên tay lái, chân trên chỗ để chân). Cách chạy: đầu `chung.mjs`. Phần lớn là ẢNH để người xem (ANH=<thư mục>); phần tự
 * kiểm là các số đo `window.__nguoiLai()` (khoảng cách bàn tay - tay lái, xương chậu - yên).
 */
import { ANH, chay, doLai, kiem, moi } from './chung.mjs';

const NV = (o) => ({ 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': JSON.stringify(o) });
/** Quay camera nhìn nhân vật từ phía trước - bên (kéo chuột trên canvas). */
const xoayCamera = async (p, dx, dy = 0) => {
  await p.mouse.move(550, 350);
  await p.mouse.down();
  await p.mouse.move(550 + dx, 350 + dy, { steps: 6 });
  await p.mouse.up();
};
const XE = ['Xe đạp', 'Xe đạp điện', 'Xe máy', 'Xe máy điện', 'Ô tô 7 chỗ', 'Xe điện du lịch', 'Xe khách 16 chỗ'];

await chay({
  async 'nhan-vat'() {
    console.log('NHÂN VẬT: tay xuôi sát thân, trang phục Khmer');
    for (const [ten, c] of [['khmer-nu', { gioiTinh: 'nu', trangPhuc: 'khmer', toc: 'bui', mauAo: 1 }], ['du-khach-nam', { gioiTinh: 'nam', trangPhuc: 'du-khach' }]]) {
      const p = await moi('/tham-quan.html?x=-1700&z=-960', { kho: NV(c) });
      const d = await doLai(p);
      kiem(d.nvThat === true, `${ten}: dùng mô hình thật`);
      await xoayCamera(p, 260, -30);
      await p.waitForTimeout(2500);
      const t = await p.evaluate(() => window.__nguoiLai());
      // Đứng yên: cổ tay thấp hơn khớp vai ít nhất 26% chiều cao người (cánh tay gần thẳng đứng - tay dang 45 độ như trước chỉ đạt
      // ~20%) và nằm sát thân (cách trục thân dưới 0,3 m).
      kiem(t && t.tayThapHonVai > 0.26 * t.cao && t.tayCachTruc < 0.3, `${ten}: tay xuôi sát thân`, t ? `tay thấp hơn vai ${t.tayThapHonVai.toFixed(2)} m, cách trục ${t.tayCachTruc.toFixed(2)} m, cao ${t.cao.toFixed(2)} m` : 'không đo được');
      if (ANH) await p.screenshot({ path: `${ANH}/phase-3-${ten}.png` });
      await p.context().close();
    }
    const p = await moi('/tham-quan.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' } });
    const bo = await p.evaluate(() => [...document.querySelectorAll('#nv-trang-phuc option')].map((o) => o.value));
    kiem(bo.includes('khmer') && bo.length === 5, 'màn tạo nhân vật có 5 bộ trang phục, gồm Khmer', bo.join(', '));
    await p.context().close();
  },

  async xe() {
    console.log('PHƯƠNG TIỆN: bảy loại xe, người lái đặt bằng mốc + IK');
    const p = await moi('/tham-quan.html?x=-1700&z=-960', { kho: NV({ gioiTinh: 'nam', trangPhuc: 'du-khach', cao: 1.68 }) });
    await xoayCamera(p, 230, -40);
    for (const ten of XE) {
      await p.keyboard.press('KeyX');
      await p.waitForFunction((t) => document.querySelector('#doi-xe').textContent === t, ten, { timeout: 20000 });
      await doLai(p);
      await p.waitForTimeout(1200);
      const t = await p.evaluate(() => window.__nguoiLai());
      kiem(t && t.ngoi && t.chauCachYen < 0.05, `${ten}: xương chậu nằm đúng yên`, t ? `${(t.chauCachYen * 100).toFixed(1)} cm` : 'không đo được');
      kiem(t && t.tayCachLai !== null && t.tayCachLai < 0.12, `${ten}: hai tay trên tay lái`, t?.tayCachLai !== null ? `${(t.tayCachLai * 100).toFixed(1)} cm` : 'xe không có mốc');
      kiem(t && t.chanCachMoc !== null && t.chanCachMoc < 0.2, `${ten}: hai chân trên chỗ để chân`, t?.chanCachMoc !== null ? `${(t.chanCachMoc * 100).toFixed(1)} cm` : 'xe không có mốc');
      kiem(t && t.hien, `${ten}: người lái hiện (không bị ẩn)`);
      if (ANH) await p.screenshot({ path: `${ANH}/phase-4-${ten.replace(/\s+/g, '-')}.png` });
    }
    await p.keyboard.press('KeyX');
    // Đợt 3 (14/10/2026): đang đi bộ thì nút phương tiện ghi "Chọn phương tiện" - chữ "Đi bộ" thuộc nút chế độ.
    await p.waitForFunction(() => document.querySelector('#doi-xe').textContent === 'Chọn phương tiện', null, { timeout: 20000 });
    kiem((await doLai(p)).phuongTien === 'di-bo', 'hết vòng thì về đi bộ');
    await p.context().close();
  },
});
