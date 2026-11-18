/**
 * NPC2 (18/11/2026) - ĐỘI NPC DỊCH VỤ. Cách chạy: đầu `chung.mjs` (cần dev server :3010).
 *   dieu-phoi - bảng nhân sự của xã; báo sự cố -> đội nhận -> xe vào xã chạy TRÊN ĐƯỜNG (làn phải) tới nơi -> đặt biển -> sửa ->
 *               dọn; sự cố thứ hai cùng nghề phải CHỜ (giới hạn nhân sự); bảng "Sự cố đang xử lý" nói đúng trạng thái.
 *   tong-cot  - lái ô tô tông đổ cột ven đường -> modal "Xử lý thế nào?" có đủ lựa chọn + câu trạng thái thật; chọn "Gọi thợ
 *               điện" thì sự cố vào hàng đợi; chọn "Bỏ đi" vẫn báo cho xã.
 */
import { chay, kiem, moi } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.hoat-canh-xe': '0', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const HAN = Math.max(120000, Number(process.env.HAN_CHO ?? 0));
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const cho = (p, dk, ms = HAN) => p.waitForFunction(dk, null, { timeout: ms, polling: 300 }).then(() => true).catch(() => false);
const so = (p) => p.evaluate(() => window.__npc2());

await chay({
  async 'dieu-phoi'() {
    console.log('NPC2 - ĐIỀU PHỐI SỰ CỐ + XE DỊCH VỤ');
    const p = await moi('/tham-quan.html?dong=0&nhieu=0', { kho: KHO });
    try {
    await choTg(p, 1);
    const d0 = await so(p);
    kiem(d0.doi.length >= 5, 'bảng đội dựng từ nhân sự của xã (ST8)', JSON.stringify(d0.doi.map((x) => `${x.nghe}:${x.so}`)));
    kiem(d0.doi.every((x) => x.pha === 'ranh' && x.viec === null), 'chưa có sự cố: mọi đội đang rảnh');
    kiem(d0.nutBang === false, 'chưa có sự cố: nút "Sự cố" ẩn');

    // Một điểm ven đường rộng để sự cố nằm ĐÚNG trên tuyến (xe dịch vụ mới có đường tới).
    const diem = await p.evaluate(() => {
      const q = window.__npc2().nv;
      for (let r = 20; r < 400; r += 20) for (let a = 0; a < 12; a += 1) {
        const x = q[0] + Math.cos((a * Math.PI) / 6) * r;
        const z = q[1] + Math.sin((a * Math.PI) / 6) * r;
        const g = window.__duongGan(x, z);
        if (g && g.rong >= 5 && g.kc < 2) return { x: g.x, z: g.z, ten: g.ten, rong: g.rong };
      }
      return null;
    });
    kiem(Boolean(diem), 'tìm được một điểm trên tuyến đường để đặt sự cố', JSON.stringify(diem));
    if (!diem) return;

    await p.evaluate(([x, z]) => window.__npc2Them('cot-dien', x, z), [diem.x, diem.z]);
    kiem(await cho(p, () => window.__npc2().suCo.length === 1), 'sự cố vào hàng đợi');
    kiem(await cho(p, () => window.__npc2().doi.some((d) => d.nghe === 'tho-dien' && d.viec !== null)), 'đội thợ điện NHẬN việc');
    kiem(await cho(p, () => window.__npc2().nutBang === true), 'nút "Sự cố" hiện khi có sự cố');
    const nhan = await so(p);
    kiem(nhan.doi.find((d) => d.nghe === 'tho-dien')?.pha === 'toi', 'đội đang CHẠY TỚI', JSON.stringify(nhan.doi.find((d) => d.nghe === 'tho-dien')));

    // Xe chạy TRÊN ĐƯỜNG: mỗi lượt đo, xe phải ở trong lòng đường (cách tim đường không quá nửa bề rộng + lề).
    const ngoai = [];
    const vet = [];
    for (let i = 0; i < 14; i += 1) {
      const v = await p.evaluate(() => {
        const s = window.__npc2();
        const x = s.veDs.find((d) => d.nghe === 'tho-dien');
        if (!x) return null;
        const g = window.__duongGan(x.x, x.z);
        return { x: x.x, z: x.z, pha: x.pha, kc: g ? g.kc : 999, nua: g ? g.ngoai / 2 : 0 };
      });
      if (v) { vet.push(v); if (v.kc > v.nua + 1.2) ngoai.push(v); }
      await choTg(p, 0.4);
    }
    kiem(vet.length >= 6, 'đo được đường đi của xe dịch vụ', `${vet.length} mẫu`);
    kiem(ngoai.length === 0, 'xe dịch vụ luôn ở TRONG lòng đường (không băng qua ruộng / sân nhà)', JSON.stringify(ngoai.slice(0, 3)));
    const diChuyen = vet.length > 2 ? Math.hypot(vet[vet.length - 1].x - vet[0].x, vet[vet.length - 1].z - vet[0].z) : 0;
    kiem(diChuyen > 3 || vet.some((v) => v.pha !== 'toi'), 'xe thực sự di chuyển tới nơi', `${diChuyen.toFixed(1)} m`);

    // Sự cố THỨ HAI cùng nghề: phải chờ (xã chỉ có 2 thợ điện = MỘT đội).
    await p.evaluate(([x, z]) => window.__npc2Them('cot-den', x + 40, z), [diem.x, diem.z]);
    await choTg(p, 1);
    const hai = await so(p);
    kiem(hai.suCo.length === 2, 'hai sự cố trong danh sách');
    kiem(hai.doi.filter((d) => d.nghe === 'tho-dien' && d.viec !== null).length === 1, 'giới hạn nhân sự: đội thợ điện chỉ làm MỘT việc một lúc');

    // Bảng "Sự cố đang xử lý".
    await p.click('#mo-su-co');
    const bang = await so(p);
    kiem(bang.bang.length >= 3, 'bảng liệt kê sự cố + trạng thái từng đội', JSON.stringify(bang.bang.slice(0, 4)));
    kiem(bang.bang.some((c) => c.includes('đang tới') || c.includes('đang đặt biển') || c.includes('đang sửa')), 'bảng nói đúng pha của đội', JSON.stringify(bang.bang[0]));
    kiem(bang.bang.some((c) => /ước chờ ~\d+ phút/.test(c)), 'sự cố chưa có đội -> hiện ước chờ', JSON.stringify(bang.bang.find((c) => c.includes('ước chờ'))));
    await p.click('#dong-doi-dich-vu');

    // Tới nơi -> đặt biển -> sửa. Pha `toi` dài theo quãng đường nên chờ theo trạng thái, không theo đồng hồ.
    kiem(await cho(p, () => ['dat-bien', 'sua', 'don'].includes(window.__npc2().doi.find((d) => d.nghe === 'tho-dien')?.pha ?? ''), 240000), 'đội tới nơi và đặt biển cảnh báo');
    const tai = await so(p);
    const ve = tai.veDs.find((d) => d.nghe === 'tho-dien');
    kiem(Boolean(ve?.viec) && Math.hypot(ve.x - diem.x, ve.z - diem.z) < 40, 'xe đỗ cạnh chỗ sự cố', JSON.stringify(ve && { x: +ve.x.toFixed(1), z: +ve.z.toFixed(1), pha: ve.pha }));
    } finally { await p.context().close().catch(() => null); } // trang WebGL còn mở sẽ giành CPU của nhóm sau
  },

  async 'tong-cot'() {
    console.log('NPC2 - MODAL KHI TÔNG ĐỔ CỘT');
    const p = await moi('/tham-quan.html?dong=0&nhieu=0', { kho: KHO });
    try {
    await choTg(p, 1);
    const q = await so(p);
    // Gọi thẳng đường mở modal (lái tông cột đã có phép thử riêng ở đợt 9 Q6; ở đây kiểm NỘI DUNG modal).
    await p.evaluate(([x, z]) => window.__npc2Tong(x + 8, z, 'cot'), [q.nv[0], q.nv[1]]);
    kiem(await cho(p, () => window.__npc2().hopMo), 'tông đổ cột -> mở modal xử lý');
    const m = await so(p);
    kiem(m.nut.length === 5, 'modal có 5 lựa chọn (thợ điện / điện lực / công an xã / chờ / bỏ đi)', JSON.stringify(m.nut));
    kiem(m.nut[0].includes('thợ điện') && m.nut.some((c) => c.includes('điện lực')) && m.nut.some((c) => c.includes('Công an xã')), 'đủ ba cách báo', JSON.stringify(m.nut));
    kiem(m.nut.some((c) => c.includes('Chờ')) && m.nut.some((c) => c.includes('Bỏ đi')), 'có Chờ / Bỏ đi', JSON.stringify(m.nut));
    kiem(m.trangThai.length === 2 && m.trangThai.every((c) => c.length > 10), 'modal nói TRẠNG THÁI thật của đội (thợ điện + CSGT)', JSON.stringify(m.trangThai));
    kiem(m.trangThai[0].includes('rảnh') || m.trangThai[0].includes('ước chờ') || m.trangThai[0].includes('Xã chưa có'), 'câu trạng thái đúng mẫu', JSON.stringify(m.trangThai[0]));
    kiem(m.suCo.length === 0, 'chưa chọn thì chưa báo sự cố nào');

    await p.evaluate(() => window.__npc2Chon(0));
    kiem(await cho(p, () => !window.__npc2().hopMo && window.__npc2().suCo.length === 1), 'chọn "Gọi thợ điện": modal đóng, sự cố vào hàng đợi');
    const sau = await so(p);
    kiem(sau.suCo[0].loai === 'cot-dien', 'sự cố đúng loại cột điện', JSON.stringify(sau.suCo[0].loai));
    kiem((sau.suCo[0].sanSang ?? 0) <= sau.dongHo + 1, 'thợ của xã đi NGAY (không phải chờ như đơn vị ngoài xã)');

    // "Bỏ đi": vẫn báo cho xã (sự cố vẫn được xử lý).
    await p.evaluate(([x, z]) => window.__npc2Tong(x - 8, z, 'den'), [sau.nv[0], sau.nv[1]]);
    kiem(await cho(p, () => window.__npc2().hopMo), 'tông cột đèn -> mở modal');
    const den = await so(p);
    kiem(den.nut.length === 4, 'cột đèn: không có lựa chọn "Báo công ty điện lực"', JSON.stringify(den.nut));
    await p.evaluate(() => window.__npc2Chon(3));
    kiem(await cho(p, () => !window.__npc2().hopMo && window.__npc2().suCo.length === 2), 'chọn "Bỏ đi": sự cố vẫn được báo cho xã');
    } finally { await p.context().close().catch(() => null); }
  },
});
