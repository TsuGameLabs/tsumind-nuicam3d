/**
 * PHÉP THỬ TRÌNH DUYỆT - Phase 5 đợt 13/10/2026: đám đông và giao thông tự động. Cách chạy: đầu `chung.mjs`.
 * Đo qua `window.__do.nguoi` / `.xe` (số người đang hiện, số mô hình thật, trạng thái, xe đang dừng) và dịch chuyển người chơi tới
 * sát một người / ra trước mũi một xe để xem phản ứng.
 */
import { ANH, cach, chay, doLai, duLieu, kiem, moi } from './chung.mjs';

const MAY_CHU = duLieu('ban-do-3d-public-phase-2.json');
const KHO = (muc) => ({ 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': muc, 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' });
/** Chờ tới khi `dk(__do)` đúng, tối đa `lan` nhịp đo. */
const choDen = async (p, dk, lan = 25) => {
  let d = await doLai(p);
  for (let i = 0; i < lan && !dk(d); i += 1) d = await doLai(p);
  return d;
};

await chay({
  async 'dam-dong'() {
    console.log('ĐÁM ĐÔNG: ngân sách theo mức đồ họa, mô hình thật cho người gần, chào khi người chơi lại gần');
    for (const [muc, tranThat] of [['vua', 6], ['cao', 12]]) {
      const p = await moi('/tham-quan.html', { mayChu: MAY_CHU, kho: KHO(muc) });
      const d = await choDen(p, (x) => x.nguoi && x.nguoi.that >= 2);
      kiem(d.nguoi.hien >= 5, `mức ${muc}: quanh trụ sở có người`, `${d.nguoi.hien} người đang hiện, ${d.soNguoi} tổng`);
      kiem(d.nguoi.that >= 2 && d.nguoi.that <= tranThat + 2, `mức ${muc}: mô hình thật trong ngân sách`, `${d.nguoi.that} / trần ${tranThat}`);
      kiem(d.xe.hien >= 1 && Object.keys(d.xe.loai).length >= 4, `mức ${muc}: có xe trên đường, nhiều loại`, JSON.stringify(d.xe.loai));
      console.log(`    (${muc}: ${d.fps} khung/giây, ${d.tamGiac} tam giác)`);
      if (ANH) await p.screenshot({ path: `${ANH}/phase-5-${muc}.png` });
      if (muc === 'vua') {
        // Lại gần một người (đi bộ) đã hết thời gian nghỉ giữa hai lần chào: người đó vẫy tay. Máy thử chỉ dựng 1-2 khung/giây và
        // mỗi khung mô phỏng tối đa 0,1 giây, nên chờ theo SỐ NHỊP ĐO chứ không theo đồng hồ.
        let sau = await choDen(p, (x) => x.nguoi.gan.some((g) => g.nghi === 0 && (g.trangThai === 'di' || g.trangThai === 'dung')), 60);
        const n = sau.nguoi.gan.find((g) => g.nghi === 0 && (g.trangThai === 'di' || g.trangThai === 'dung'));
        if (n) await p.evaluate(([x, z]) => window.__den(x + 1.0, z), [n.x, n.z]);
        sau = await choDen(p, (x) => x.nguoi.trangThai.includes('vay-tay'), 10);
        kiem(sau.nguoi.trangThai.includes('vay-tay'), 'người chơi đi bộ lại gần: có người vẫy tay chào', sau.nguoi.trangThai.join(', '));
        if (ANH) await p.screenshot({ path: `${ANH}/phase-5-chao.png` });
      }
      await p.context().close();
    }
    const p = await moi('/tham-quan.html', { mayChu: MAY_CHU, kho: KHO('thap') });
    const d = await doLai(p);
    kiem((d.nguoi?.hien ?? 0) === 0 && d.xe.hien === 0, 'mức Thấp: không người, không xe', `${d.nguoi?.hien ?? 0} người, ${d.xe.hien} xe`);
    await p.context().close();
  },

  async 'giao-thong'() {
    console.log('GIAO THÔNG: xe tự động dừng trước người chơi đứng giữa đường, hết vật cản thì chạy tiếp');
    const p = await moi('/tham-quan.html', { mayChu: MAY_CHU, kho: KHO('vua') });
    let d = await choDen(p, (x) => x.xe.gan.some((v) => v.toc > 2), 40);
    const xe = d.xe.gan.filter((v) => v.toc > 2).sort((a, b) => cach(a, d) - cach(b, d))[0];
    kiem(Boolean(xe), 'có xe đang chạy trong tầm', xe ? `${xe.loai}, ${xe.toc} m/giây` : 'không có');
    if (xe) {
      // Đứng chắn 9 m trước mũi xe, trên đúng làn của nó.
      await p.evaluate(([x, z]) => window.__den(x, z), [xe.x + xe.fx * 9, xe.z + xe.fz * 9]);
      d = await choDen(p, (x) => x.xe.dangDung >= 1, 60);
      kiem(d.xe.dangDung >= 1, 'đứng chắn trước mũi xe: xe dừng lại', `${d.xe.dangDung} xe đang dừng`);
      const gan = d.xe.gan.sort((a, b) => cach(a, d) - cach(b, d))[0];
      kiem(gan && cach(gan, d) > 1.2, 'xe dừng TRƯỚC người chơi, không đâm xuyên qua', gan ? `cách ${cach(gan, d).toFixed(1)} m` : '');
      if (ANH) await p.screenshot({ path: `${ANH}/phase-5-xe-dung.png` });
      // Tránh ra khỏi đường: xe chạy tiếp.
      await p.evaluate(([x, z]) => window.__den(x, z), [d.x + 60, d.z + 60]);
      d = await choDen(p, (x) => x.xe.dangDung === 0, 60);
      kiem(d.xe.dangDung === 0, 'tránh ra thì xe chạy tiếp');
    }
    await p.context().close();
  },
});
