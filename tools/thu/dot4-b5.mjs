/**
 * ĐỢT 4 - PHASE B5: người qua lại dùng hồ sơ v2 sinh từ seed; ngân sách tam giác MỖI nhân vật thật theo mức đồ họa. Cách chạy: đầu
 * tệp `chung.mjs`. Đếm tam giác theo LƯỚI ĐANG HIỆN của từng mô hình thật trong cảnh (gồm người chơi).
 */
import { ANH, chay, doLai, duLieu, kiem, moi } from './chung.mjs';

const MAY_CHU = duLieu('ban-do-3d-public-phase-2.json');
const TRAN = { vua: 25000, cao: 40000 };
const choDen = async (p, dk, lan = 25) => { let d = await doLai(p); for (let i = 0; i < lan && !dk(d); i += 1) d = await doLai(p); return d; };

await chay({
  async 'nguoi-qua-lai'() {
    console.log('NGƯỜI QUA LẠI v2 + NGÂN SÁCH TAM GIÁC');
    for (const muc of ['vua', 'cao']) {
      const p = await moi('/tham-quan.html', { mayChu: MAY_CHU, kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': muc, 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu","toc":"xoan","mu":"non-coi","che":"khan","trangPhuc":"trekking"}' } });
      const d = await choDen(p, (x) => x.nguoi && x.nguoi.that >= 3, 40);
      const nv = await p.evaluate(() => {
        const ra = [];
        window.__canh.traverse((g) => {
          if (g.name !== 'nhan-vat-that') return;
          let tg = 0; const toc = []; const ao = [];
          g.traverse((m) => {
            if (!m.isMesh) return;
            let v = true; for (let x = m; x && x !== g.parent; x = x.parent) if (!x.visible) v = false;
            if (!v) return;
            tg += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
            if (m.name.startsWith('toc-')) toc.push(m.name);
            if (m.name.startsWith('ao-')) ao.push(m.name);
          });
          ra.push({ tg: Math.round(tg), toc: toc.join(','), ao: ao.join(','), hoaVan: (() => { let h = false; g.traverse((m) => { if (m.material?.userData?.hoaVan) h = true; }); return h; })() });
        });
        return ra;
      });
      const max = Math.max(...nv.map((x) => x.tg));
      kiem(nv.length >= 3, `mức ${muc}: có mô hình thật (người chơi + người qua lại)`, `${nv.length} mô hình, ${d.nguoi.that} người qua lại`);
      kiem(max <= TRAN[muc] && max <= 15000, `mức ${muc}: tam giác mỗi nhân vật <= trần (${TRAN[muc]}; cả trần Thấp 15k)`, `lớn nhất ${max}`);
      kiem(nv.every((x) => x.ao.split(',').filter(Boolean).length <= 1), `mức ${muc}: không ai chồng hai áo`, nv.map((x) => x.ao).join(' | '));
      const tocKhac = new Set(nv.map((x) => x.toc)).size;
      console.log(`    (${muc}: ${d.fps} khung/giây, ${d.tamGiac} tam giác cảnh; tóc: ${nv.map((x) => x.toc || 'trọc').join(' | ')})`);
      kiem(tocKhac >= 2, `mức ${muc}: người qua lại không đồng phục một kiểu tóc`, String(tocKhac));
      if (ANH) await p.screenshot({ path: `${ANH}/dot4-b5-${muc}.png` });
      await p.context().close();
    }
  },
});
