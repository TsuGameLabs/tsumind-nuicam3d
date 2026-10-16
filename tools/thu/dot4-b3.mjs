/**
 * ĐỢT 4 - PHASE B3: áo / quần / giày dép tách slot + hoa văn. Cách chạy: đầu tệp `chung.mjs`.
 * Kiểm: đúng lưới hiện trong cảnh (không chồng hai áo / hai quần), ảnh toàn thân để duyệt.
 */
import { chay, kiem, moi, doLai, ANH } from './chung.mjs';

const HO_SO = [
  ['nam-polo-dui-dep', { gioiTinh: 'nam', toc: 'ngan', ao: 'polo', quan: 'dui', giay: 'dep-to-ong', hoaVanAo: 'soc' }, ['ao-polo', 'quan-dui', 'de-dep'], ['ao-ngan-tay', 'quan']],
  ['nam-somi-tay-giayda', { gioiTinh: 'nam', toc: 'cat-cao', ao: 'so-mi', quan: 'tay', giay: 'giay-da', hoaVanAo: 'caro' }, ['ao-so-mi', 'quan'], ['de-dep', 'ao-ngan-tay']],
  ['nam-khoac-lung', { gioiTinh: 'nam', toc: 'ngan', ao: 'khoac', quan: 'lung', hoaVanQuan: 'ran' }, ['ao-khoac', 'quan-lung'], ['quan']],
  ['nu-croptop-chanvay-guoc', { gioiTinh: 'nu', toc: 'dai', ao: 'croptop', quan: 'chan-vay', giay: 'guoc', hoaVanQuan: 'hoa' }, ['ao-croptop', 'de-guoc'], ['ao-ngan-tay', 'quan']],
  ['nu-thun-boi', { gioiTinh: 'nu', toc: 'duoi-ngua', ao: 'thun-co-tron', quan: 'boi', giay: 'dep-lao', hoaVanAo: 'cham-bi' }, ['quan-boi', 'de-dep'], ['quan', 'quan-dui']],
];

await chay({
  async slot() {
    console.log('ÁO / QUẦN / GIÀY DÉP THEO SLOT');
    for (const [ten, hs, co, khong] of HO_SO) {
      const p = await moi('/tham-quan.html?gio=10&x=-1812&z=-679&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'cao', 'ban-do-3d.nhan-vat': JSON.stringify(hs) } });
      await p.evaluate((kc) => window.__nhinMat(kc), Number(process.env.KC_B3 ?? 2.4));
      await doLai(p); await doLai(p);
      const hien = await p.evaluate(() => { const ra = new Set(); window.__canh.traverse((o) => { if (!o.isMesh || !/^(ao|quan|de|giay|xa-rong)/.test(o.name)) return; let v = true; for (let x = o; x; x = x.parent) if (!x.visible) v = false; if (v) ra.add(o.name.replace(/_\d+$/, '')); }); return [...ra]; });
      kiem(co.every((l) => hien.includes(l)) && khong.every((l) => !hien.includes(l)), `${ten}: lưới đúng slot`, hien.join(','));
      const ao = hien.filter((l) => l.startsWith('ao-')).length;
      kiem(ao <= 1, `${ten}: không chồng hai áo`, String(ao));
      if (hs.hoaVanAo || hs.hoaVanQuan) {
        const hv = await p.evaluate(() => { let n = 0; window.__canh.traverse((o) => { if (o.isMesh && o.material?.userData?.hoaVan && o.material.userData.hoaVan !== 'tron') n += 1; }); return n; });
        kiem(hv > 0, `${ten}: có vật liệu mang hoa văn`, String(hv));
      }
      const c = await p.evaluate(() => window.__chieuDau());
      if (ANH && c) await p.screenshot({ path: `${ANH}/dot4-b3-${ten}.png`, clip: { x: Math.max(0, c.x - 160), y: Math.max(0, c.y - 30), width: 320, height: Math.min(460, 720 - Math.max(0, c.y - 30)) } });
      await p.context().close();
    }
  },
});
