/**
 * TAM GIÁC THEO LỚP (đợt 3 ngày 15/10/2026, Phase 17): ẩn lần lượt từng nhóm con cấp một của cảnh, đo tam giác / lượt vẽ giảm bao
 * nhiêu. Tham số: mức (thap / vua / cao), mặc định thap. In bảng xếp theo tam giác giảm.
 */
import { br, GOC, sanSang, doLai } from './chung.mjs';

const muc = process.argv[2] ?? 'thap';
const ctx = await br.newContext({ viewport: { width: 1280, height: 720 } });
await ctx.addInitScript((m) => { localStorage.setItem('ban-do-3d.da-xem-huong-dan', '1'); localStorage.setItem('ban-do-3d.do-hoa', m); localStorage.setItem('ban-do-3d.nhan-vat', '{"gioiTinh":"nu"}'); }, muc);
const p = await ctx.newPage();
await p.route('**/api/ban-do-3d/public*', (r) => r.fulfill({ status: 502, body: '{}' }));
await p.goto(`${GOC}/tham-quan.html?gio=10`);
await sanSang(p);
const goc = await doLai(p);
const ds = await p.evaluate(() => window.__canh.children.map((c, i) => ({ i, ten: c.name || c.type, hien: c.visible })));
const kq = [];
for (const c of ds.filter((x) => x.hien)) {
  await p.evaluate((i) => { window.__canh.children[i].visible = false; }, c.i);
  const d = await doLai(p);
  await p.evaluate((i) => { window.__canh.children[i].visible = true; }, c.i);
  kq.push({ ten: c.ten, giam: goc.tamGiac - d.tamGiac, luot: goc.luotVe - d.luotVe });
}
await br.close();
console.log(`mức ${muc}: ${goc.tamGiac} tam giác, ${goc.luotVe} lượt vẽ`);
for (const r of kq.sort((a, b) => b.giam - a.giam).slice(0, 25)) console.log(`${String(r.giam).padStart(8)} ${String(r.luot).padStart(4)}  ${r.ten}`);
