/**
 * ĐỢT 9 Q6 - phép thử trình duyệt (va chạm phá hủy + biển tốc độ). Cách chạy: đầu tệp `chung.mjs`. Kiểm: lái ô tô tông một thùng
 * rác ven đường -> thùng đổ (lớp phá hủy nạp trễ), xe không đứng khựng; tin `do-vat` của người cùng phòng (giả lập) làm cột đèn cong;
 * đồng hồ tốc độ luôn hiện biển giới hạn của tuyến; bể trụ vật cản (thân cây / cột) được dựng.
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));

await chay({
  async tongThung() {
    console.log('TÔNG THÙNG RÁC + CỘT CONG + BIỂN TỐC ĐỘ');
    const p = await moi('/tham-quan.html?dong=0', { kho: KHO });
    await choTg(p, 1);
    const tru = await p.evaluate(() => window.__q6.tru());
    kiem(Math.abs(tru.x) < 1e8, 'bể trụ vật cản (thân cây / cột / thùng) ĐÃ dựng (trước: không bao giờ)', JSON.stringify(tru));
    // Chọn thùng trên hè đường rộng: xuất phát ở TIM ĐƯỜNG ngay ngang thùng, lái vuông góc sang (qua bó vỉa) tông thẳng vào.
    const ch = await p.evaluate(() => {
      for (const t of window.__q6.thung()) {
        const g = window.__duongGan(t.x, t.z);
        if (g && g.rong >= 6 && g.kc > g.rong / 2 && g.kc < g.rong / 2 + 4) return { ...t, gx: g.x, gz: g.z };
      }
      return null;
    });
    kiem(Boolean(ch), 'tìm được thùng rác ven đường', JSON.stringify(ch));
    if (ch) {
      const [ux, uz] = [(ch.x - ch.gx) / Math.hypot(ch.x - ch.gx, ch.z - ch.gz), (ch.z - ch.gz) / Math.hypot(ch.x - ch.gx, ch.z - ch.gz)];
      const [x, z] = [ch.x - ux * 9, ch.z - uz * 9];
      await p.evaluate(([x, z, h]) => { window.__q3.xe('o-to'); window.__q3.den(x, z, h); }, [x, z, Math.atan2(-ux, -uz)]);
      await choTg(p, 1);
      await p.keyboard.down('KeyW');
      await p.keyboard.down('ShiftLeft');
      await p.waitForFunction(() => window.__q6.so() > 0, null, { timeout: 240000, polling: 200 }).catch(() => null);
      const tocSau = await p.evaluate(() => window.__dieuToc().toc);
      await p.keyboard.up('ShiftLeft');
      await p.keyboard.up('KeyW');
      const so = await p.evaluate(() => window.__q6.so());
      kiem(so >= 1, 'tông thùng rác: thùng đổ (văng / vỡ / xê dịch)', `${so} vật`);
      kiem(tocSau > 0.5, 'xe không đứng khựng như đâm tường', `${tocSau.toFixed(1)} m/giây`);
      const bien = await p.evaluate(() => { const b = document.querySelector('#dong-ho-toc .dht-bien'); return { hien: !b.hidden, chu: b.textContent }; });
      kiem(bien.hien && /^\d+$/.test(bien.chu), 'đồng hồ luôn hiện biển giới hạn của tuyến', JSON.stringify(bien));
      if (ANH) await p.screenshot({ path: `${ANH}/dot9-q6-tong.png`, timeout: 180000 }).catch(() => null);
    }
    // Tin `do-vat` từ người cùng phòng: cột đèn đầu tiên cong.
    const truoc = await p.evaluate(() => window.__q6.so());
    await p.evaluate(() => window.__q6.tin({ ma: 'den:0', x: 0, z: 0, vx: 12, vz: 0, id: 99 }));
    await p.waitForFunction((n) => window.__q6.so() > n, truoc, { timeout: 30000 }).catch(() => null);
    kiem(await p.evaluate((n) => window.__q6.so() > n, truoc), 'tin do-vat của người khác: cột đèn cong trên máy này');
    await p.evaluate(() => window.__q6.tin({ ma: 'den:0', x: 0, z: 0, vx: 12, vz: 0, id: 99 }));
    kiem(await p.evaluate((n) => window.__q6.so() === n + 1, truoc), 'tin trùng (vật đang đổ) bị bỏ qua');
    await p.context().close();
  },
});
