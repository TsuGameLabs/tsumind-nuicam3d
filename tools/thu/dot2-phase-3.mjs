/**
 * PHÉP THỬ TRÌNH DUYỆT - ĐỢT 2 ngày 13/10/2026, Phase 3: không đi xuyên nhà / công trình, lái xe có ga - phanh - lùi - bẻ lái từ từ,
 * bánh xe nằm trên mặt đường, đường tỉnh rộng gấp đôi, nhà không đè lên đường. Cách chạy: đầu `chung.mjs`.
 */
import { ANH, chay, doLai, duLieu, kiem, moi } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const MAY_CHU = duLieu('ban-do-3d-public-phase-2.json');
/** Chờ `giay` giây của ĐỒNG HỒ TRÒ CHƠI (`window.__tg`) - không phải đồng hồ thật. */
const choGame = async (p, giay) => { const t0 = await p.evaluate(() => window.__tg ?? 0); await p.waitForFunction(([a, g]) => (window.__tg ?? 0) - a >= g, [t0, giay], { timeout: 300000, polling: 200 }); };
const giu = async (p, phim, giay) => { await p.keyboard.down(phim); await choGame(p, giay); await p.keyboard.up(phim); };
const chonXe = (p, ma) => p.evaluate((m) => { document.querySelector('#doi-xe').click(); document.querySelector(`.menu:not([hidden]) [data-ma="${m}"]`).click(); document.activeElement?.blur(); }, ma);

await chay({
  async 'va-cham'() {
    console.log('VA CHẠM: đi thẳng vào công trình thì bị chặn; tắt va chạm (?va=0) thì đi xuyên như trước');
    for (const [nhan, them] of [['có va chạm', ''], ['đối chứng ?va=0', '&va=0']]) {
      const p = await moi(`/tham-quan.html?gio=10${them}`, { kho: KHO, mayChu: MAY_CHU });
      const d0 = await doLai(p);
      // Đứng trước cổng trụ sở 10 m, nhìn thẳng vào tòa nhà, đi tới 12 giây trò chơi (50 m): không va chạm thì xuyên qua cả khuôn viên.
      const dat = await p.evaluate(() => window.__thuVaCham?.('tru-so', 10));
      if (!dat) { kiem(false, `${nhan}: không tìm thấy trụ sở để thử`); await p.context().close(); continue; }
      await doLai(p);
      await p.mouse.click(550, 350);
      await giu(p, 'KeyW', 12);
      const d1 = await doLai(p);
      const qua = await p.evaluate(() => window.__thuVaCham('tru-so', 10, true));
      console.log(`    (${nhan}: sau 12 giây đi tới, còn cách tâm ${qua.doc.toFixed(1)} m; xuất phát ở 26 m)`);
      // Qua cổng, qua sân là được; tới TƯỜNG tòa nhà (quanh tâm khuôn viên) thì phải dừng. Không va chạm thì ra tận sau khuôn viên.
      if (them) kiem(qua.doc < -15, `${nhan}: nhân vật đi XUYÊN ra sau tòa nhà (đúng là lỗi cũ)`, `cách tâm ${qua.doc.toFixed(1)} m theo trục trước-sau`);
      else kiem(qua.doc > -6 && d1.vatCan > 100, `${nhan}: nhân vật bị TƯỜNG tòa nhà chặn lại`, `còn ở ${qua.doc.toFixed(1)} m trước tâm; ${d1.vatCan} vật cản; ban đầu ${d0.vatCan}`);
      if (ANH && !them) await p.screenshot({ path: `${ANH}/dot2-p3-va-cham.png` });
      await p.context().close();
    }
  },
  async 'lai-xe'() {
    console.log('LÁI XE: tăng tốc dần, bẻ lái từ từ, lùi được, đứng yên không quay tại chỗ');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, mayChu: MAY_CHU });
    // Ra giữa Đường tỉnh 948.
    const tren = await p.evaluate(() => window.__raDuong?.());
    kiem(Boolean(tren), 'đặt được người chơi lên tim Đường tỉnh 948', JSON.stringify(tren));
    await chonXe(p, 'o-to');
    await doLai(p);
    await p.mouse.click(550, 350);
    const d0 = await doLai(p);
    kiem(d0.phuongTien === 'o-to' && d0.lai.toc === 0, 'lên ô tô: xe đứng yên');
    // Đứng yên bẻ lái: không quay tại chỗ.
    await giu(p, 'KeyA', 1.5);
    const d1 = await doLai(p);
    kiem(Math.abs(d1.lai.huong - d0.lai.huong) < 0.01, 'đứng yên bấm trái: xe KHÔNG quay tại chỗ', `hướng ${d0.lai.huong} -> ${d1.lai.huong}`);
    // Ga: tốc độ tăng dần.
    await p.keyboard.down('KeyW');
    await choGame(p, 0.6);
    const d2 = await p.evaluate(() => window.__do.lai);
    await choGame(p, 4);
    const d3 = await doLai(p);
    kiem(d3.lai.toc > 4 && d3.lai.toc > (d2?.toc ?? 0), 'giữ ga: tốc độ tăng dần', `${d2?.toc} -> ${d3.lai.toc} m/giây`);
    // Đợt 3 (14/10/2026): mặt đường là VẬT CẢN THẬT - vật lý đặt xe đúng mặt đường, không còn "nâng khi vẽ". Đo xe nằm đúng mặt đi.
    kiem(d3.trenDuong && d3.nangMat < 0.05, 'đang chạy trên đường: xe đứng ĐÚNG mặt đường (vật cản thật, không cộng độ nâng)', `nâng ${d3.nangMat} m`);
    // Bẻ lái khi đang chạy: hướng đổi dần.
    const h0 = d3.lai.huong;
    await p.keyboard.down('KeyA');
    await choGame(p, 2);
    await p.keyboard.up('KeyA');
    const d4 = await doLai(p);
    kiem(d4.lai.huong > h0 + 0.15 && d4.lai.huong < h0 + 4, 'đang chạy bấm trái: xe rẽ trái dần (không xoay tức thì)', `hướng ${h0} -> ${d4.lai.huong}`);
    await p.keyboard.up('KeyW');
    // Lùi.
    await p.keyboard.down('KeyS');
    await choGame(p, 6);
    const d5 = await doLai(p);
    await p.keyboard.up('KeyS');
    kiem(d5.lai.toc < -0.5, 'giữ lùi: xe phanh rồi chạy LÙI', `${d5.lai.toc} m/giây`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot2-p3-lai-xe.png` });
    // Xuống xe: đi bộ lại theo hướng camera như cũ.
    await chonXe(p, 'di-bo');
    const e0 = await doLai(p);
    await p.mouse.click(550, 350);
    await giu(p, 'KeyW', 2.5);
    const e1 = await doLai(p);
    kiem(e1.phuongTien === 'di-bo' && Math.hypot(e1.x - e0.x, e1.z - e0.z) > 1, 'xuống xe: đi bộ bình thường');
    await p.context().close();
  },
  async duong() {
    console.log('ĐƯỜNG VÀ NHÀ: số liệu cảnh');
    const p = await moi('/tham-quan.html?gio=10', { kho: KHO, mayChu: MAY_CHU });
    const d = await doLai(p);
    const s = await p.evaluate(() => window.__duong?.());
    kiem(s && s.rong948 === 16, 'Đường tỉnh 948 rộng 16 m (trước: 8 m)', JSON.stringify(s));
    kiem(s && s.nhaTrenDuong === 0, 'không căn nhà mẫu nào có góc nằm trên mặt đường', `${d.soNhaMau} căn giữ lại / ${d.soNhaTho} căn sinh ra`);
    kiem(d.soNhaMau > 300 && d.soNhaMau <= d.soNhaTho, 'lọc chồng lấn không xóa sạch khu dân cư', `${d.soNhaMau}`);
    if (ANH) { await p.evaluate(() => window.__raDuong()); await doLai(p); await p.screenshot({ path: `${ANH}/dot2-p3-duong.png` }); }
    await p.context().close();
  },
});
