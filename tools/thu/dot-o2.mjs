/**
 * THỬ O2 (kế hoạch O, 22/10/2026) - chất lượng tự thích ứng v2. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 *   hang      - phân hạng máy (SwiftShader = GPU yếu -> Thấp), tỉ lệ điểm ảnh <= 0,75; máy chậm (1-3 khung) -> độ phân giải động HẠ
 *   cay       - mật độ cây Thấp ~35 % số cây sinh (thưa đều, không mất hẳn ô)
 *   matNgu    - mất ngữ cảnh WebGL (WEBGL_lose_context) giữa chừng ở mức chọn tay Cao -> tự khôi phục, về Thấp + Tự động, trò chơi chạy tiếp
 *   pin       - pin 10 % không sạc (giả lập getBattery) -> khóa 30 khung, trần Vừa
 *   giamHu    - prefers-reduced-motion -> "Giảm hiệu ứng" bật sẵn (chưa chọn tay)
 *   chonTay   - chọn tay Cao: không bị tự hạ, tỉ lệ = min(DPR, 2)
 */
import { chay, kiem, moi, DA_QUA_MAN_DAU } from './chung.mjs';

const KHOA = 'ban-do-3d.do-hoa';
const tt = (p) => p.evaluate(() => window.__chatLuong?.trangThai());
const choTg = (p, giay) => p.evaluate((g) => { const d = (window.__tg ?? 0) + g; return new Promise((ok) => { const t = setInterval(() => { if ((window.__tg ?? 0) >= d) { clearInterval(t); ok(); } }, 200); }); }, giay);

await chay({
  hang: async () => {
    console.log('PHÂN HẠNG + ĐỘ PHÂN GIẢI ĐỘNG');
    const p = await moi('/tham-quan.html?dong=0');
    const h = await p.evaluate(() => window.__chatLuong?.hang);
    kiem(h?.muc === 'thap', 'SwiftShader -> hạng Thấp', JSON.stringify(h));
    const a = await tt(p);
    kiem(a.tiLe <= 0.75 && a.tiLe >= 0.5, 'tỉ lệ điểm ảnh Thấp <= 0,75', JSON.stringify(a));
    await p.waitForFunction(() => window.__chatLuong.doi.some((x) => x.startsWith('ha-phan-giai')), null, { timeout: 120000 }).catch(() => null);
    const b = await tt(p);
    const doi = await p.evaluate(() => window.__chatLuong.doi);
    kiem(b.heSo < 1 && b.tiLe < a.tiLe, 'máy chậm: độ phân giải động hạ bậc', `${JSON.stringify(b)} ${doi.join(',')}`);
    await p.context().close();
  },
  cay: async () => {
    console.log('MẬT ĐỘ CÂY');
    const p = await moi('/tham-quan.html?dong=0', { kho: { ...DA_QUA_MAN_DAU, [KHOA]: 'thap' } });
    await p.waitForFunction(() => window.__canh.getObjectByName('cay'), null, { timeout: 120000 });
    await choTg(p, 1);
    const r = await p.evaluate(() => {
      let ve = 0; let tong = 0; let oRong = 0; let o = 0;
      window.__canh.getObjectByName('cay')?.children.forEach((g) => g.children?.forEach((m) => { if (m.isInstancedMesh) { o += 1; ve += m.count; tong += m.instanceMatrix.count; if (m.count === 0) oRong += 1; } }));
      return { ve, tong, oRong, o };
    });
    const tl = r.ve / Math.max(1, r.tong);
    kiem(r.tong > 0 && tl > 0.3 && tl < 0.45 && r.oRong === 0, 'Thấp: vẽ ~35 % cây, không lô nào trống', `${JSON.stringify(r)} tỉ lệ ${tl.toFixed(3)}`);
    await p.context().close();
  },
  matNgu: async () => {
    console.log('MẤT NGỮ CẢNH WEBGL');
    const p = await moi('/tham-quan.html?dong=0', { kho: { ...DA_QUA_MAN_DAU, [KHOA]: 'cao' } });
    await choTg(p, 0.5);
    kiem((await tt(p)).muc === 'cao', 'trước: chọn tay Cao');
    await p.evaluate(() => { window.__mat = window.__ve.getContext().getExtension('WEBGL_lose_context'); window.__mat.loseContext(); });
    await p.waitForTimeout(1500);
    kiem(await p.locator('#thong-bao').isVisible(), 'báo "đang khôi phục"');
    await p.evaluate(() => window.__mat.restoreContext());
    await p.waitForFunction(() => window.__chatLuong.trangThai().muc === 'thap', null, { timeout: 30000 }).catch(() => null);
    const s = await tt(p);
    kiem(s.muc === 'thap' && s.tran === 'thap' && s.luaChon === 'tu-dong' && s.matNguCanh === 1, 'khôi phục: Thấp, trần Thấp, Tự động', JSON.stringify(s));
    kiem(await p.evaluate(() => localStorage.getItem('ban-do-3d.do-hoa')) === 'cao', 'không ghi đè lựa chọn đã lưu');
    const tg0 = await p.evaluate(() => window.__tg);
    await p.waitForFunction((t) => window.__tg > t + 0.3, tg0, { timeout: 60000 }).catch(() => null);
    kiem(await p.evaluate((t) => window.__tg > t + 0.3, tg0), 'trò chơi chạy tiếp sau khôi phục');
    kiem(await p.locator('#thong-bao').isHidden(), 'ẩn thông báo');
    const ve = await p.evaluate(() => ({ tamGiac: window.__ve.info.render.triangles, luot: window.__ve.info.render.calls, mat: window.__ve.getContext().isContextLost() }));
    kiem(!ve.mat && ve.tamGiac > 10000 && ve.luot > 20, 'cảnh vẽ lại thật (tài nguyên tải lại GPU)', JSON.stringify(ve));
    await p.context().close();
  },
  pin: async () => {
    console.log('TIẾT KIỆM PIN');
    const truoc = `navigator.getBattery = () => Promise.resolve(Object.assign(new EventTarget(), { charging: false, level: 0.1 }));`;
    const p = await moi('/tham-quan.html?dong=0', { truoc });
    const s = await tt(p);
    kiem(s.khoaFps === 30 && s.tran !== 'cao', 'pin 10 %: khóa 30 khung, trần <= Vừa', JSON.stringify(s));
    await p.context().close();
  },
  giamHu: async () => {
    console.log('PREFERS-REDUCED-MOTION');
    const truoc = `{ const g = window.matchMedia.bind(window); window.matchMedia = (q) => q.includes('prefers-reduced-motion') ? g('(min-width: 0px)') : g(q); }`;
    const p = await moi('/tham-quan.html?dong=0', { truoc });
    kiem(await p.evaluate(() => document.documentElement.classList.contains('giam-hu')), 'hệ thống giảm chuyển động -> Giảm hiệu ứng bật');
    await p.context().close();
    const q = await moi('/tham-quan.html?dong=0', { truoc, kho: { ...DA_QUA_MAN_DAU, 'ban-do-3d.giam-hieu-ung': '0' } });
    kiem(await q.evaluate(() => !document.documentElement.classList.contains('giam-hu')), 'đã chọn tay TẮT thì giữ');
    await q.context().close();
  },
  chonTay: async () => {
    console.log('CHỌN TAY');
    const p = await moi('/tham-quan.html?dong=0', { kho: { ...DA_QUA_MAN_DAU, [KHOA]: 'cao' } });
    await p.waitForTimeout(15000);
    const s = await tt(p);
    const doi = await p.evaluate(() => window.__chatLuong.doi);
    kiem(s.muc === 'cao' && s.tiLe === 1 && !doi.length, 'Cao chọn tay: giữ nguyên, tỉ lệ = min(DPR 1, 2)', `${JSON.stringify(s)} ${doi.join(',')}`);
    await p.context().close();
  },
});
