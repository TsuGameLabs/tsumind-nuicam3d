/**
 * ĐO HIỆU NĂNG BA MỨC (đợt 3 ngày 15/10/2026, Phase 17). Cách chạy: đầu tệp `chung.mjs`; KHÔNG phải phép thử đạt / hỏng mà in bảng.
 * Mỗi mức (Thấp / Vừa / Cao) mở ở ba chỗ: trụ sở UBND (đông công trình, người, xe), giữa ruộng (lúa, ven đường), ga cáp treo Lâm
 * Viên; đứng yên 4 giây trò chơi rồi ghi tam giác, lượt vẽ, số hình / kết cấu, bộ nhớ JS. Chỉ tiêu lượt vẽ: <= 300 Thấp, <= 800 Cao.
 * ⚠️ Chromium không đầu dựng hình bằng PHẦN MỀM - khung/giây ở đây không đại diện cho máy thật.
 */
import { br, GOC, sanSang, doLai } from './chung.mjs';

const CHO = [['tru-so', ''], ['ruong', '&x=-1812&z=-679'], ['cap-treo', '&x=-2388&z=-2379']];
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 240000 }));
const kq = [];
for (const muc of ['thap', 'vua', 'cao']) {
  for (const [ten, them] of CHO) {
    const ctx = await br.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript((m) => { localStorage.setItem('ban-do-3d.da-xem-huong-dan', '1'); localStorage.setItem('ban-do-3d.do-hoa', m); localStorage.setItem('ban-do-3d.nhan-vat', '{"gioiTinh":"nu"}'); }, muc);
    const p = await ctx.newPage();
    await p.route('**/api/ban-do-3d/public*', (r) => r.fulfill({ status: 502, body: '{}' }));
    const t0 = Date.now();
    await p.goto(`${GOC}/tham-quan.html?gio=10${them}`);
    await sanSang(p);
    const sanSau = Math.round((Date.now() - t0) / 1000);
    await choTg(p, 4);
    const d = await doLai(p);
    const mem = await p.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576));
    kq.push({ muc, ten, tamGiac: d.tamGiac, luotVe: d.luotVe, hinh: d.soHinh, ketCau: d.soKetCau, memMB: mem, fps: d.fps, sanSau, bong: d.bong, lua: d.soLua, nguoi: d.soNguoi });
    console.log(JSON.stringify(kq.at(-1)));
    await ctx.close();
  }
}
await br.close();
console.log('\n| Mức | Chỗ | Tam giác | Lượt vẽ | Hình | Kết cấu | JS MB | Sẵn sàng (s) | Bóng | Khóm lúa | Người |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of kq) console.log(`| ${r.muc} | ${r.ten} | ${r.tamGiac.toLocaleString('vi')} | ${r.luotVe} | ${r.hinh} | ${r.ketCau} | ${r.memMB} | ${r.sanSau} | ${r.bong ? 'có' : '-'} | ${r.lua} | ${r.nguoi} |`);
