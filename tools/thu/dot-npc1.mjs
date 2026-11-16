/**
 * NPC1 (kế hoạch 11/11 mục 5): NPC CÂU HỎI + KHUNG TÊN. (a) dấu "?" trên đầu NPC có câu hỏi (NPC chỉ trò chuyện: không dấu), ẩn ngoài
 * 40 m; (b) đứng gần CHỈ hiện gợi ý (không bấm được), mở hộp bằng phím E hoặc bấm vào chính NPC, hộp GIỮA màn qua lớp nổi;
 * (c) khung tên vàng có đuôi bong bóng SVG cùng màu viền. Cách chạy: đầu tệp `chung.mjs`.
 */
import { chay, kiem, moi, doLai, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' };

const taoGoi = (p) => p.evaluate(async () => {
  const m = await import('/src/loi/noi-dung.ts');
  const luat = new Map([['nd168-d7', { id: 'nd168-d7', soHieu: '168/2024/NĐ-CP', ten: 'Xử phạt', dieuKhoan: 'Điều 7', trich: 'Trích thử', hieuLucTu: '2025-01-01', hieuLucDen: null, nguon: 'https://vbpl.vn' }]]);
  const xb = (nd) => ({ noiDung: nd, trangThai: 'xuat-ban', phienBan: 1, nguoiSoan: 'a', nguoiDuyet: 'b', nguoiThamDinh: 'c', lichSu: [] });
  return m.goiNoiDung([xb({ id: 'mu', chuDe: 'ttatgt', doKho: 2, cauHoi: 'Đi xe máy phải làm gì?', luaChon: ['Đội mũ bảo hiểm', 'Không cần gì'], dapAn: 0, giaiThich: 'Đội mũ là bắt buộc.', luatIds: ['nd168-d7'] })],
    [xb({ id: 'cskv-1', ten: 'Anh Cảnh sát khu vực', vai: 'cskv', x: -1810, z: -679, luatIds: [], thoai: [{ id: 'chao', chu: 'Chào bạn! Thử một câu về an toàn giao thông nhé?', tiep: [], cauHoiIds: ['mu'] }] }),
      xb({ id: 'dan-1', ten: 'Cô bán nước', vai: 'nguoi-dan', x: -1790, z: -679, luatIds: [], thoai: [{ id: 'chao', chu: 'Mời bạn uống nước!', tiep: [] }] }),
      xb({ id: 'xa-1', ten: 'Người ở xa', vai: 'nguoi-dan', x: -1700, z: -679, luatIds: [], thoai: [{ id: 'chao', chu: 'Hỏi nhé?', tiep: [], cauHoiIds: ['mu'] }] })], luat, '2026-11-16', 'muoi-thu');
});

/** Tọa độ màn hình (px) của điểm cao `cao` m trên chân NPC `ma`. */
const diemManHinh = (p, ma, cao) => p.evaluate(({ ma, cao }) => {
  const T = window.__THREE; const may = window.__may(); const o = window.__canh.getObjectByName(`npc:${ma}`);
  const v = new T.Vector3(o.position.x, o.position.y + cao, o.position.z).project(may);
  const r = document.querySelector('#canh').getBoundingClientRect();
  return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, sau: v.z > 1 };
}, { ma, cao });

await chay({
  async npc1() {
    console.log('NPC1 - NPC CÂU HỎI + KHUNG TÊN');
    // Lần mở đầu chỉ để dựng gói nội dung bằng chính mã nguồn (không chờ trò chơi) - máy dùng chung chậm, đỡ một lượt tải cảnh.
    const p = await moi('/tham-quan.html?gio=10&x=-1812&z=-679&dong=0', { kho: KHO, choGame: false });
    const goi = await taoGoi(p);
    await p.route('**/api/noi-dung', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: goi }) }));
    await p.reload({ waitUntil: 'commit' }); // máy chậm: sự kiện load có thể quá 30 s - chờ theo `__do`
    await p.waitForFunction(() => window.__do && window.__do.fps !== undefined, null, { timeout: 480000 });
    await p.waitForFunction(() => window.__npc?.().so === 3, null, { timeout: 180000 });
    let n = await p.evaluate(() => window.__npc());
    for (let i = 0; i < 10 && !n.gan; i += 1) { await doLai(p); n = await p.evaluate(() => window.__npc()); }
    // (a) dấu: cskv-1 (câu hỏi, 2 m) hiện; dan-1 (không câu hỏi) không có dấu; xa-1 (112 m) ẩn.
    const dau = await p.evaluate(() => ['cskv-1', 'dan-1', 'xa-1'].map((m) => { const s = window.__canh.getObjectByName(`npc-dau:${m}`); return s ? s.visible : null; }));
    kiem(dau[0] === true && dau[1] === null && dau[2] === false, 'dấu "?" chỉ NPC có câu hỏi, ẩn ngoài 40 m', JSON.stringify(dau));
    const y1 = await p.evaluate(() => window.__canh.getObjectByName('npc-dau:cskv-1').position.y);
    await doLai(p);
    const y2 = await p.evaluate(() => window.__canh.getObjectByName('npc-dau:cskv-1').position.y);
    kiem(y1 !== y2 && Math.abs(y1 - y2) < 0.2, 'dấu nhún nhẹ', `${y1.toFixed(3)} -> ${y2.toFixed(3)}`);
    // (b) gợi ý, không phải nút.
    kiem(n.gan === 'cskv-1', 'đứng gần thì nhận ra NPC', JSON.stringify(n));
    const gy = await p.evaluate(() => { const e = document.querySelector('#npc-noi'); return { hien: !e.hidden, the: e.tagName, chu: e.textContent, pe: getComputedStyle(e).pointerEvents }; });
    kiem(gy.hien && gy.the === 'P' && gy.pe === 'none' && /Cảnh sát/.test(gy.chu) && /E/.test(gy.chu), 'gợi ý "Bấm E hoặc bấm vào NPC" (không bấm được)', JSON.stringify(gy));
    kiem(!(await p.evaluate(() => document.querySelector('#hoi-dap-npc').open)), 'tới gần KHÔNG tự mở hộp');
    await p.keyboard.press('e');
    await p.waitForSelector('#hoi-dap-npc[open]', { timeout: 30000 });
    const hop = await p.evaluate(() => { const r = document.querySelector('#hoi-dap-npc').getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: innerWidth, h: innerHeight, lop: window.__lop?.() ?? null }; });
    kiem(Math.abs(hop.cx - hop.w / 2) < 4 && Math.abs(hop.cy - hop.h / 2) < hop.h * 0.2, 'phím E mở hộp GIỮA màn', JSON.stringify(hop));
    kiem(await p.evaluate(() => document.querySelector('#npc-noi').hidden), 'mở hộp thì gợi ý ẩn');
    // (c) khung tên + đuôi.
    const ten = await p.evaluate(() => {
      const h = document.querySelector('#hoi-dap-npc .ht-ten'); const s = h.querySelector('svg.duoi-bong'); const pa = s?.querySelector('path');
      const rh = h.getBoundingClientRect(); const rs = s?.getBoundingClientRect();
      return { chu: h.textContent, nen: getComputedStyle(h).backgroundImage.slice(0, 15), vien: getComputedStyle(h).borderTopColor, net: pa ? getComputedStyle(pa).stroke : null, day: pa ? getComputedStyle(pa).strokeWidth : null, trai: rs ? rs.left - rh.left : null, duoi: rs ? rs.top - rh.bottom : null, hop: s ? getComputedStyle(document.querySelector('#hoi-dap-npc')).overflow : null };
    });
    kiem(ten.chu === 'Anh Cảnh sát khu vực' && ten.nen.includes('gradient'), 'khung tên vàng giữ tên NPC', JSON.stringify(ten));
    kiem(ten.net === ten.vien && ten.day === '1px' && ten.trai >= 0 && ten.trai < 24 && Math.abs(ten.duoi) <= 2, 'đuôi bong bóng góc dưới trái, cùng màu / độ dày viền', JSON.stringify(ten));
    const cs = await p.evaluate(() => Boolean(document.querySelector('#hoi-thoai .hoi-thoai-ten svg.duoi-bong')));
    kiem(cs, 'khung tên cảnh sát khu vực dùng chung đuôi');
    if (ANH) await p.screenshot({ path: `${ANH}/dot-npc1-hop.png` });
    await p.click('#hoi-dap-npc .ht-than > button');
    await p.click('#hoi-dap-npc .ht-chon button:has-text("Đội mũ bảo hiểm")');
    kiem(/Chính xác/.test(await p.textContent('#hoi-dap-npc .ht-than')), 'trắc nghiệm vẫn chấm tạm đúng');
    await p.click('#dong-hoi-dap-npc');
    await p.waitForFunction(() => !document.querySelector('#hoi-dap-npc').open);
    // Bấm vào chính NPC (chuột, cảnh 3D).
    for (let i = 0; i < 3; i += 1) await doLai(p);
    const d = await diemManHinh(p, 'cskv-1', 1.0);
    kiem(!d.sau, 'NPC trong khung nhìn', JSON.stringify(d));
    await p.mouse.click(d.x, d.y);
    const mo = await p.waitForSelector('#hoi-dap-npc[open]', { timeout: 30000 }).then(() => true).catch(() => false);
    kiem(mo, 'bấm vào NPC mở hộp hội thoại', JSON.stringify(d));
    if (ANH) await p.screenshot({ path: `${ANH}/dot-npc1-bam.png` });
    await p.context().close();
  },
});
