/**
 * ST6g (18/11/2026) - TRÒ CHƠI DỰNG NPC TỪ GÓI XUẤT BẢN. Cách chạy: đầu `chung.mjs` (cần dev server :3010).
 *   goi      - gói `/api/noi-dung` giả lập (hai NPC có `hoSo` + `huong`, một công an đứng cạnh một CSKV "cứng", một bản ghi SAI):
 *              trò chơi dựng đúng hồ sơ + hướng, bỏ bản ghi sai, CSKV cứng bị thay thì ẩn, NPC có va chạm (không đi xuyên).
 *   goi-cu   - gói CŨ (không có `huong` / `hoSo`): vẫn dựng được, hướng 0, hồ sơ sinh tất định theo mã.
 */
import { chay, kiem, moi } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.hoat-canh-xe': '0', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const HAN = Math.max(120000, Number(process.env.HAN_CHO ?? 0));
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const cho = (p, dk, ms = HAN) => p.waitForFunction(dk, null, { timeout: ms, polling: 300 }).then(() => true).catch(() => false);
const so = (p) => p.evaluate(() => window.__st6g());

/** Chỗ xuất phát của trang thử (cùng ô phòng với các bài khác). */
const X0 = -1700; const Z0 = -960;

/** Gói nội dung giả: `npc` theo kiểu `src/loi/noi-dung.ts`. */
const goi = (npc) => ({ data: { v: 1, ngay: '2026-11-18', muoi: 'thu', cauHoi: [], npc, luat: [] } });
const nutThoai = [{ id: 'n0', chu: 'Xin chào', chon: [] }];
const nen = (id, p = {}) => ({ id, ten: `NPC ${id}`, vai: 'nguoi-dan', x: X0, z: Z0, thoai: nutThoai, luatIds: [], ...p });

await chay({
  async goi() {
    console.log('ST6g - NPC CỦA GÓI: HỒ SƠ + HƯỚNG + VA CHẠM + THAY CSKV CỨNG');
    // Hồ sơ v2 do "biên tập viên" tạo: nữ, áo dài - khác hẳn bản đoán theo vai (nam, du-khach) của bản trước ST6g.
    const hoSo = { v: 2, gioiTinh: 'nu', dang: 'vua', cao: 1.6, da: 1, toc: 'dai', mauToc: 0, trangPhuc: 'ao-dai', mauAo: 2, ao: 'theo-bo', quan: 'theo-bo', giay: 'giay-the-thao' };
    const ds = [
      nen('ok1', { x: X0 + 6, z: Z0 + 2, huong: 1.5, hoSo }),
      nen('ok2', { x: X0 - 10, z: Z0 + 8, huong: -2 }),
      { id: '', ten: 'rong', vai: 'nguoi-dan', x: X0, z: Z0, thoai: [], luatIds: [] },
      { ...nen('nan'), x: 'khong-phai-so' },
      nen('cong', { vai: 'cskv', x: X0 + 40, z: Z0 + 40 }),
    ];
    const tuyen = [['**/api/noi-dung*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goi(ds)) })]];
    const p = await moi(`/tham-quan.html?dong=0&nhieu=0&x=${X0}&z=${Z0}`, { kho: KHO, tuyen });
    try {
      await choTg(p, 1);
      kiem(await cho(p, () => window.__st6g().so > 0), 'trò chơi đọc gói và dựng NPC');
      const s = await so(p);
      kiem(s.so === 3, 'bỏ bản ghi SAI (thiếu mã, tọa độ không phải số), giữ 3 NPC đúng', `${s.so} NPC: ${s.npc.map((n) => n.id).join(', ')}`);
      const a = s.npc.find((n) => n.id === 'ok1');
      kiem(a?.hoSo.v === 2 && a.hoSo.gioiTinh === 'nu' && a.hoSo.trangPhuc === 'ao-dai', 'dựng theo HỒ SƠ của studio (nữ, áo dài), không đoán theo vai', JSON.stringify(a?.hoSo));
      const c = s.npc.find((n) => n.id === 'cong');
      kiem(c?.hoSo.trangPhuc === 'cskv', 'NPC vai công an mặc sắc phục', JSON.stringify(c?.hoSo));
      kiem(a?.hien === true, 'NPC gần người chơi được dựng (hiện)');
      // Hướng: `nv.rotation.y` = huong + pi (quy ước như CSKV). Người chơi đứng xa hơn tầm gợi ý thì NPC giữ hướng của studio.
      const sai = s.npc.filter((n) => n.goc !== null && n.kc > 12).map((n) => ({ id: n.id, lech: Math.abs(Math.atan2(Math.sin(n.goc - (n.huong + Math.PI)), Math.cos(n.goc - (n.huong + Math.PI)))) }));
      kiem(sai.every((x) => x.lech < 0.2), 'NPC đứng theo `huong` của studio', JSON.stringify(sai));
      kiem(await cho(p, () => window.__st6g().npc.some((n) => n.that)), 'tới gần thì dựng MÔ HÌNH THẬT (hồ sơ v2)');

      // CSKV "cứng" đứng cạnh NPC công an của gói -> ẩn (studio là nguồn). CSKV cứng sinh từ điểm tham quan loại `co-quan` /
      // `cong-an` của MÁY CHỦ; tệp địa danh tạm trong `public/data` không có loại đó nên bài thử ngoại tuyến có thể không có
      // chỗ nào - khi đó chỉ IN (luật đã có vitest `st6g-npc-goi` phủ: `boCskvTrung` + điểm nối trong `canh-sat.ts`).
      const cskv = s.cskv;
      if (!cskv.length) console.log('  ℹ không có CSKV "cứng" trong thế giới thử (địa danh tạm không có loại co-quan / cong-an) - phần thay CSKV xem vitest');
      else {
        const gan = { x: cskv[0].x, z: cskv[0].z };
        await p.route('**/api/noi-dung*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goi([nen('thay', { vai: 'cskv', x: gan.x + 3, z: gan.z })])) }));
        await p.reload({ waitUntil: 'load', timeout: 300000 });
        await choTg(p, 1);
        kiem(await cho(p, () => window.__st6g().so === 1), 'nạp lại với gói có công an đứng chỗ CSKV cứng');
        kiem(await cho(p, () => window.__st6g().cskv[0]?.hien === false), 'CSKV "cứng" bị NPC của studio THAY -> không dựng chồng', JSON.stringify((await so(p)).cskv[0]));
        const conCskv = (await so(p)).cskv.slice(1);
        kiem(conCskv.every((c) => c.hien === false || Math.hypot(c.x - gan.x, c.z - gan.z) > 25), 'các chỗ CSKV khác KHÔNG bị bỏ oan', JSON.stringify(conCskv.slice(0, 3)));
      }

      // VA CHẠM: đi thẳng vào NPC thì bị chặn, không đi xuyên qua.
      const n = (await so(p)).npc[0];
      await p.evaluate(([x, z, h]) => { window.__q3.den(x, z, h); }, [n.x, n.z + 4, 0]);
      await choTg(p, 1);
      const truoc = (await p.evaluate(() => window.__st6g().nv));
      await p.keyboard.down('KeyW');
      await choTg(p, 3);
      await p.keyboard.up('KeyW');
      await choTg(p, 0.5);
      const sau = await p.evaluate(() => window.__st6g().nv);
      const conLai = Math.hypot(sau[0] - n.x, sau[1] - n.z);
      kiem(Math.hypot(sau[0] - truoc[0], sau[1] - truoc[1]) > 0.5, 'người chơi đi được', `${Math.hypot(sau[0] - truoc[0], sau[1] - truoc[1]).toFixed(2)} m`);
      kiem(conLai > 0.5, 'KHÔNG đi xuyên qua NPC (bị viên nang va chạm chặn)', `còn cách ${conLai.toFixed(2)} m`);
    } finally { await p.context().close().catch(() => null); }
  },

  async 'goi-cu'() {
    console.log('ST6g - GÓI CŨ (KHÔNG CÓ huong / hoSo) VẪN CHẠY');
    const ds = [nen('cu1', { x: X0 + 5, z: Z0 }), nen('cu2', { x: X0 - 5, z: Z0, vai: 'huong-dan-vien' })];
    const tuyen = [['**/api/noi-dung*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goi(ds)) })]];
    const p = await moi(`/tham-quan.html?dong=0&nhieu=0&x=${X0}&z=${Z0}`, { kho: KHO, tuyen });
    try {
      await choTg(p, 1);
      kiem(await cho(p, () => window.__st6g().so === 2), 'gói cũ: dựng đủ NPC');
      const s = await so(p);
      kiem(s.npc.every((n) => n.huong === 0), 'không có `huong` -> hướng 0 (không NaN)', JSON.stringify(s.npc.map((n) => n.huong)));
      kiem(s.npc.every((n) => n.hoSo.v === 2 && typeof n.hoSo.gioiTinh === 'string'), 'không có `hoSo` -> sinh hồ sơ v2 tất định theo mã', JSON.stringify(s.npc.map((n) => n.hoSo)));
      // Hồ sơ sinh theo MÃ nên hai NPC khác mã ra hai người khác nhau (tính tất định qua các lượt gọi: vitest `st6g-npc-goi`).
      const ta = s.npc.map((n) => `${n.hoSo.gioiTinh}:${n.hoSo.trangPhuc}`);
      kiem(new Set(ta).size === 2, 'hai NPC khác mã -> hai người khác nhau (không ai cũng giống nhau như trước ST6g)', ta.join(' | '));
      kiem(s.npc.every((n) => n.hien), 'gói cũ: NPC vẫn dựng và hiện bình thường');
    } finally { await p.context().close().catch(() => null); }
  },
});
