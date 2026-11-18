/**
 * ST4g (18/11/2026) - TRÒ CHƠI DỰNG MẶT BẰNG + VẠCH KẺ của studio. Cách chạy: đầu `chung.mjs` (cần dev server :3010).
 *   bai-xe  - gói thế giới giả lập có bãi xe nhựa (bám địa hình, bó vỉa) + sân bê tông NÂNG 1,2 m + dãy ô đỗ / mũi tên / chữ:
 *             trò chơi dựng đủ lưới, vật liệu có ảnh vân + ảnh nhám, mặt bằng NÂNG mặt đi, phần mặt vào vật lý (đứng được trên
 *             bãi, không chìm xuống đất), vạch kẻ gộp theo ô và nằm TRÊN bãi.
 *   goi-xau - gói có mặt bằng sai (ít đỉnh, vật liệu lạ) + mặt bằng ở xa: không làm hỏng gói, không dựng cái sai.
 */
import { chay, kiem, moi } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap' };
const HAN = Math.max(120000, Number(process.env.HAN_CHO ?? 0));
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const cho = (p, dk, ms = HAN) => p.waitForFunction(dk, null, { timeout: ms, polling: 300 }).then(() => true).catch(() => false);
const so = (p) => p.evaluate(() => window.__st4g());
const caoTai = (p, x, z) => p.evaluate(([a, b]) => ({ mat: window.__st4g().cao(a, b), dat: window.__st4g().dat(a, b) }), [x, z]);

/** Chỗ xuất phát (cùng ô phòng với các bài khác). */
const X0 = -1700; const Z0 = -960;
const goi = (patch) => ({ data: { bam: 'thu-st4g', patch } });
const chuNhat = (x, z, rong, dai) => [[x - rong / 2, z - dai / 2], [x + rong / 2, z - dai / 2], [x + rong / 2, z + dai / 2], [x - rong / 2, z + dai / 2]];

await chay({
  async 'bai-xe'() {
    console.log('ST4g - BÃI XE NHỰA + SÂN NÂNG + VẠCH KẺ');
    // Bãi nhựa 30 x 20 m bám địa hình quanh chỗ xuất phát, có bó vỉa 15 cm; sân bê tông PHẲNG nâng cao hẳn 1,2 m ở cạnh bên.
    const bai = chuNhat(X0, Z0, 30, 20);
    const patch = [
      { loai: 'mat-bang', id: 'mb-1', vong: bai, vl: 'nhua', boVia: 0.15 },
      { loai: 'mat-bang', id: 'mb-2', vong: chuNhat(X0 + 45, Z0, 16, 16), vl: 'be-tong', muc: null, doc: 1.5, huongDoc: 0 },
      // Dãy 6 ô đỗ xe dọc cạnh dài của bãi + mũi tên đi thẳng + chữ STOP: cả ba phải nằm TRÊN mặt bãi.
      { loai: 'vach-ke', id: 'vk-1', kieu: 'o-do', diem: [[X0 - 14, Z0 - 8], [X0 + 14, Z0 - 8]], goc: 90, dai: 5, ngang: 2.5 },
      { loai: 'vach-ke', id: 'vk-2', kieu: 'mui-ten', diem: [[X0 - 10, Z0 + 6], [X0 + 2, Z0 + 6]], muiTen: 'thang' },
      { loai: 'vach-ke', id: 'vk-3', kieu: 'chu', diem: [[X0 + 8, Z0 + 6], [X0 + 8, Z0 + 2]], chu: 'STOP' },
      { loai: 'vach-ke', id: 'vk-4', kieu: 'net', diem: [[X0 - 14, Z0 + 9], [X0 + 14, Z0 + 9]], net: 'dut', mau: 'vang' },
    ];
    const tuyen = [['**/api/the-gioi*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goi(patch)) })]];
    const p = await moi(`/tham-quan.html?dong=0&nhieu=0&x=${X0}&z=${Z0}`, { kho: KHO, tuyen });
    try {
      await choTg(p, 1);
      kiem(await cho(p, () => window.__st4g && window.__st4g().matBang > 0), 'trò chơi đọc gói và dựng lớp mặt bằng');
      const s = await so(p);
      kiem(s.mb === 2 && s.matBang === 2, 'dựng cả hai mặt bằng', JSON.stringify({ mb: s.mb, luoi: s.matBang }));
      kiem(s.vk === 4 && s.vachKeO >= 1, 'vạch kẻ gộp theo ô 256 m (một lưới mỗi ô)', JSON.stringify({ vk: s.vk, o: s.vachKeO }));
      kiem(s.tgMat > 100, 'mặt bám địa hình chia ô nhỏ (nhiều tam giác mặt)', `${s.tgMat} tam giác mặt`);
      kiem(s.tgVach > 20, 'vạch kẻ có hình thật', `${s.tgVach} tam giác vạch`);
      kiem(s.dinhMon > 0, 'MÉP MÒN: có đỉnh ở viền bãi được pha bụi đất', `${s.dinhMon} đỉnh`);
      kiem(s.vatCan === s.tgMat, 'va chạm = ĐÚNG phần mặt (không có bó vỉa)', JSON.stringify({ vatCan: s.vatCan, tgMat: s.tgMat }));

      // Vật liệu: ảnh vân (map) + ảnh nhám (roughnessMap) lặp liền, uv có thật.
      const vl = await p.evaluate(() => {
        const n = window.__canh?.getObjectByName('mat-bang');
        if (!n) return null;
        const m = n.children.filter((o) => o.name.startsWith('mat-bang:')).map((o) => ({
          ten: o.name, map: Boolean(o.material.map), nham: Boolean(o.material.roughnessMap),
          lap: o.material.map ? o.material.map.wrapS === 1000 && o.material.map.wrapT === 1000 : false,
          uv: Boolean(o.geometry.getAttribute('uv')),
          co: o.material.map ? o.material.map.image.width : 0,
        }));
        return m;
      });
      kiem(vl && vl.length === 2 && vl.every((x) => x.map && x.nham && x.lap && x.uv && x.co === 128), 'vật liệu có ảnh vân + ảnh nhám lặp liền 128 px và lưới có uv', JSON.stringify(vl));

      // Cao độ: giữa bãi = đất + nâng mặc định 0,05 m; ngoài bãi = đất; sân nâng = cao hơn đất hẳn.
      const giua = await caoTai(p, X0, Z0);
      kiem(Math.abs(giua.mat - (giua.dat + 0.05)) < 0.02, 'mặt bãi nhựa nâng 5 cm trên đất', JSON.stringify(giua));
      const ngoai = await caoTai(p, X0, Z0 + 40);
      kiem(Math.abs(ngoai.mat - ngoai.dat) < 0.01, 'ngoài mặt bằng thì mặt đi vẫn là đất', JSON.stringify(ngoai));
      // Sân bê tông là MẶT PHẲNG dốc 1,5% theo trục x: ba điểm cách nhau 6 m phải chênh đúng 0,09 m (đất thì không thẳng thế).
      const sanY = [];
      for (const dx of [-6, 0, 6]) sanY.push(await caoTai(p, X0 + 45 + dx, Z0));
      const b1 = sanY[1].mat - sanY[0].mat; const b2 = sanY[2].mat - sanY[1].mat;
      kiem(Math.abs(b1 + 0.09) < 0.004 && Math.abs(b2 + 0.09) < 0.004, 'sân bê tông là MẶT PHẲNG dốc 1,5% thoát nước (không bám đất)', JSON.stringify({ b1, b2, dat: sanY.map((x) => Math.round(x.dat * 100) / 100) }));

      // VẬT LÝ: đứng giữa bãi thì chân ở mặt bãi, không tụt xuống đất.
      await p.evaluate(([x, z]) => { window.__q3.den(x, z, 0); }, [X0 + 4, Z0 - 2]);
      await choTg(p, 2);
      kiem(await cho(p, () => window.__q3.trang().dung), 'đứng được trên bãi (vật lý có mặt bãi)');
      const t = await p.evaluate(() => window.__q3.trang());
      kiem(t.chan >= t.dat - 0.12, 'chân KHÔNG chìm xuống dưới mặt đất của bãi', JSON.stringify({ chan: t.chan, dat: t.dat, mat: t.mat }));
      kiem(Math.abs(t.chan - t.mat) < 0.35, 'chân đứng sát mặt bãi', JSON.stringify({ chan: t.chan, mat: t.mat }));
    } finally { await p.context().close(); }
  },

  async 'goi-xau'() {
    console.log('ST4g - GÓI CÓ MẶT BẰNG SAI: KHÔNG LÀM HỎNG THẾ GIỚI');
    const patch = [
      { loai: 'mat-bang', id: 'mb-it', vong: [[X0, Z0], [X0 + 5, Z0]], vl: 'nhua' },
      { loai: 'mat-bang', id: 'mb-la', vong: chuNhat(X0, Z0, 10, 10), vl: 'khong-co-vat-lieu-nay' },
      { loai: 'mat-bang', id: 'mb-ok', vong: chuNhat(X0 + 20, Z0 + 20, 12, 12), vl: 'gach' },
      { loai: 'vach-ke', id: 'vk-la', kieu: 'khong-phai-kieu', diem: [[X0, Z0], [X0 + 4, Z0]] },
      { loai: 'vach-ke', id: 'vk-ok', kieu: 'tron', diem: [[X0 + 20, Z0 + 20], [X0 + 23, Z0 + 20]] },
    ];
    const tuyen = [['**/api/the-gioi*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goi(patch)) })]];
    const p = await moi(`/tham-quan.html?dong=0&nhieu=0&x=${X0}&z=${Z0}`, { kho: KHO, tuyen });
    try {
      await choTg(p, 1);
      kiem(await cho(p, () => window.__st4g && window.__st4g().matBang > 0), 'gói có bản ghi sai vẫn vào được trò chơi');
      const s = await so(p);
      kiem(s.mb === 1 && s.matBang === 1, 'chỉ dựng mặt bằng ĐÚNG, bỏ cái thiếu đỉnh / vật liệu lạ', JSON.stringify({ mb: s.mb, luoi: s.matBang }));
      kiem(s.vk === 1 && s.vachKeO === 1, 'chỉ dựng vạch kẻ đúng kiểu', JSON.stringify({ vk: s.vk, o: s.vachKeO }));
      // Gạch là mặt cứng nên vẫn có mép mòn; không có mặt bằng ở chỗ xuất phát thì cao độ vẫn là đất.
      const q = await caoTai(p, X0, Z0);
      kiem(Math.abs(q.mat - q.dat) < 0.01, 'chỗ KHÔNG có mặt bằng giữ nguyên cao độ đất', JSON.stringify(q));
      kiem(s.dinhMon > 0, 'mặt gạch cũng có mép mòn', `${s.dinhMon} đỉnh`);
    } finally { await p.context().close(); }
  },
});
