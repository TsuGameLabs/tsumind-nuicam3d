/**
 * THỬ T1 (kế hoạch bảo mật + giám sát + cây, 26/10/2026) - bộ cây cay-2 (`dua`, `xoai`, `tre`, `cay-rung`). Cách chạy: đầu tệp
 * `chung.mjs` (cần dev server :3010).
 *   nap   - bốn cây nạp ĐÚNG tệp có băm trong manifest (không 404, không lỗi JS), bể cây gần dùng mô hình thật (số tam giác = manifest)
 *   chup  - chụp rừng + phum sóc ra `RA=<thư mục>/` (mặc định scratch hệ thống) để so trước / sau BẰNG MẮT - không kiểm tự động
 */
import { readFileSync, mkdirSync } from 'node:fs';
import { chay, kiem, moi } from './chung.mjs';

const CAY = ['dua', 'xoai', 'tre', 'cay-rung'];
const manifest = () => JSON.parse(readFileSync(new URL('../../public/models/manifest.json', import.meta.url), 'utf8'));
const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 2400000 }));
// Toạ độ cảnh (x, z) như `chup-nen.mjs`: phum sóc trước Chùa Svai Ta Som (dừa, xoài, tre quanh nhà); sườn Núi Cấm dưới cáp treo (cây rừng).
const CANH = {
  'phum-soc': { duong: '/tham-quan.html?x=-1406&z=-1110&gio=10&dong=0', xoay: 0.6, ngang90: 0.12, kc: 18 },
  rung: { duong: '/tham-quan.html?x=-2300&z=-2370&gio=10&dong=0', xoay: 2.4, ngang90: 0.08, kc: 16 },
};
/** Số tam giác các bể cây gần (InstancedMesh hai mặt con trực tiếp của nhóm `cay`), gần trước. */
const beCay = (p) => p.evaluate(() => {
  const ra = [];
  window.__canh.getObjectByName('cay')?.children.forEach((m) => {
    if (!m.isInstancedMesh || m.material.side !== 2) return;
    const g = m.geometry;
    ra.push({ tamGiac: (g.index ? g.index.count : g.attributes.position.count) / 3, ve: m.count });
  });
  return ra;
});

await chay({
  nap: async () => {
    console.log('NẠP CÂY cay-2');
    const mf = manifest();
    const p = await moi(CANH['phum-soc'].duong, { kho: KHO });
    await p.waitForFunction(() => window.__canh.getObjectByName('cay'), null, { timeout: 300000 });
    await choTg(p, 2);
    const loi = [];
    p.on('response', (r) => { if (r.url().includes('/models/') && r.status() >= 400) loi.push(`${r.status()} ${r.url()}`); });
    for (const ten of CAY) {
      const duong = mf.tep[ten]?.duong;
      kiem(Boolean(duong) && p.yeuCau.some((u) => u.endsWith(duong)), `${ten}: nạp tệp có băm của manifest`, duong);
      kiem(!p.yeuCau.some((u) => new RegExp(`/models/${ten}\\.(?!${duong?.split('.')[1]})[0-9a-f]{8}\\.glb`).test(u)), `${ten}: không nạp bản băm khác`);
    }
    const be = await beCay(p);
    const tg = be.map((b) => b.tamGiac).sort((a, b) => a - b);
    const mong = CAY.map((t) => mf.tep[t].tamGiac);
    kiem(mong.every((n) => tg.includes(n)), 'bể cây gần dùng đúng 4 mô hình mới (số tam giác = manifest)', `be ${tg.join(',')} / manifest ${mong.join(',')}`);
    kiem(mong.every((n) => n < 900), 'mỗi cây < 900 tam giác', mong.join(','));
    kiem(be.some((b) => b.ve > 0), 'có cây thật đang vẽ quanh người chơi', JSON.stringify(be));
    kiem(loi.length === 0, 'không tệp mô hình nào lỗi', loi.join(' '));
    await p.context().close();
  },
  chup: async () => {
    const RA = process.env.RA ?? '/tmp/t1-anh/';
    mkdirSync(RA, { recursive: true });
    for (const [ten, c] of Object.entries(CANH)) {
      console.log('Chụp', ten);
      const p = await moi(c.duong, { kho: KHO, khung: { width: 1280, height: 720 } });
      await p.addStyleTag({ content: '#vung > :not(#canh) { visibility: hidden !important; } #vung #canh { visibility: visible !important; }' });
      await p.evaluate((o) => { window.__dk.xoay = o.xoay; window.__dk.ngang90 = o.ngang90; window.__dk.khoangCach = o.kc; }, c);
      await p.waitForFunction(() => !window.__troi || window.__troi().vom, null, { timeout: 300000 }).catch(() => null);
      await choTg(p, Number(process.env.CHO_TG ?? 3));
      await p.screenshot({ path: `${RA}${process.env.TIEN_TO ?? ''}${ten}.jpg`, type: 'jpeg', quality: 85, timeout: 300000 });
      console.log(`  ✓ ${RA}${process.env.TIEN_TO ?? ''}${ten}.jpg`);
      await p.context().close();
    }
  },
});
