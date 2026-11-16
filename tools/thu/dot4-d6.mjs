/**
 * ĐỢT 4 - PHASE D6: nhắc vi phạm trong trò chơi. Xe máy đặt trên vỉa hè đường tỉnh, hướng dọc đường, giữ ga -> thẻ "Xe đang chạy
 * trên vỉa hè"; đặt giữa làn, giữ ga vừa phải -> không nhắc; tắt tùy chọn -> không nhắc. Cách chạy: đầu tệp `chung.mjs`.
 */
import { chay, kiem, moi, doLai, sanSang, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' };

const datLenDuong = async (p, lech) => p.evaluate(async (lech) => {
  const ds = (await (await fetch('/data/duong.json')).json()).duong;
  for (const d of ds) {
    if (d.cap !== 'secondary' || d.ngoaiXa) continue;
    for (let i = 0; i + 1 < d.diem.length; i += 1) {
      const [ax, az] = d.diem[i]; const [bx, bz] = d.diem[i + 1]; const l = Math.hypot(bx - ax, bz - az);
      if (l < 120 || Math.hypot(ax, az) > 3500) continue;
      const fx = (bx - ax) / l; const fz = (bz - az) / l;
      const x = ax + fx * 20 - fz * lech; const z = az + fz * 20 + fx * lech;
      const g = window.__duongGan(x, z);
      if (!g || g.cap !== 'secondary') continue;
      window.__den(x, z);
      return { x, z, h: Math.atan2(-fx, -fz), g: { kc: g.kc, rong: g.rong, ngoai: g.ngoai } };
    }
  }
  return null;
}, lech);

const laiThu = async (p, lech, giayGa) => {
  const vt = await datLenDuong(p, lech);
  await doLai(p);
  await p.keyboard.press('x'); // lên xe (đổi nhanh, không hoạt cảnh)
  await doLai(p);
  await p.evaluate((h) => window.__datHuongXe(h), vt.h);
  await p.evaluate(() => { document.querySelector('#nhac-vp').hidden = true; localStorage.removeItem('ban-do-3d.vi-pham'); });
  await p.keyboard.down('w');
  for (let i = 0; i < giayGa; i += 1) await doLai(p);
  const d = await doLai(p);
  await p.keyboard.up('w');
  // Thẻ tự ẩn sau 9 s (máy nhanh có thể qua mốc đó trước lúc đo) - đo NHẬT KÝ vi phạm đã ghi, không đo trạng thái hiện tức thời.
  const nk = await p.evaluate(() => JSON.parse(localStorage.getItem('ban-do-3d.vi-pham') ?? '[]').map((x) => x.loai));
  return { vt, hien: nk.includes('leo-via-he'), nk, td: await p.textContent('#nhac-vp-td') };
};

await chay({
  async 'leo-via-he'() {
    console.log('NHẮC VI PHẠM');
    const p = await moi('/tham-quan.html?gio=10', { kho: KHO });
    await p.waitForFunction(() => window.__viPham?.sanSang(), null, { timeout: 60000 });
    kiem(true, 'bộ phát hiện nạp trễ xong');
    const giua = await laiThu(p, 4, 6);
    kiem(!giua.nk.length, 'lái giữa làn đường tỉnh: không nhắc', JSON.stringify(giua.vt?.g));
    const he = await laiThu(p, 9.2, 8);
    kiem(he.hien && /vỉa hè/.test(he.td), 'lái trên vỉa hè: thẻ nhắc leo vỉa hè', `${he.td} ${JSON.stringify(he.vt?.g)}`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-d6.png` });
    await p.evaluate(() => window.__viPham.hien({ loai: 'leo-via-he', t: 0, ten: 'Đường tỉnh 948' }));
    await p.click('#nhac-vp-sai');
    const sai = await p.evaluate(() => JSON.parse(localStorage.getItem('ban-do-3d.bao-sai') ?? '[]'));
    kiem(sai.length === 1 && sai[0].loai === 'leo-via-he', '"Báo thông báo sai" ghi nhận', JSON.stringify(sai[0]));
    await p.context().close();
  },
  async npc() {
    console.log('NPC + TRẮC NGHIỆM');
    const p = await moi('/tham-quan.html?gio=10&x=-1812&z=-679&dong=0', { kho: KHO });
    const goi = await p.evaluate(async () => {
      const m = await import('/src/loi/noi-dung.ts');
      const luat = new Map([['nd168-d7', { id: 'nd168-d7', soHieu: '168/2024/NĐ-CP', ten: 'Xử phạt', dieuKhoan: 'Điều 7', trich: 'Trích thử', hieuLucTu: '2025-01-01', hieuLucDen: null, nguon: 'https://vbpl.vn' }]]);
      const q = window.__vl ? null : null;
      const xb = (nd) => ({ noiDung: nd, trangThai: 'xuat-ban', phienBan: 1, nguoiSoan: 'a', nguoiDuyet: 'b', nguoiThamDinh: 'c', lichSu: [] });
      return m.goiNoiDung([xb({ id: 'mu', chuDe: 'ttatgt', doKho: 2, cauHoi: 'Đi xe máy phải làm gì?', luaChon: ['Đội mũ bảo hiểm', 'Không cần gì'], dapAn: 0, giaiThich: 'Đội mũ là bắt buộc.', luatIds: ['nd168-d7'] })],
        [xb({ id: 'cskv-1', ten: 'Anh Cảnh sát khu vực', vai: 'cskv', x: -1810, z: -679, luatIds: [], thoai: [{ id: 'chao', chu: 'Chào bạn! Thử một câu về an toàn giao thông nhé?', tiep: [], cauHoiIds: ['mu'] }] })], luat, '2026-10-16', 'muoi-thu');
    });
    await p.route('**/api/noi-dung', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: goi }) }));
    await p.reload();
    await sanSang(p);
    let n = await p.evaluate(() => window.__npc());
    for (let i = 0; i < 10 && !n.gan; i += 1) { await doLai(p); n = await p.evaluate(() => window.__npc()); }
    kiem(n.so === 1 && n.gan === 'cskv-1', 'NPC đặt đúng chỗ; đứng gần thì nhận ra', JSON.stringify(n));
    // NPC1: nút "Trò chuyện" thành GỢI Ý - mở bằng phím E (hoặc bấm vào NPC, `dot-npc1.mjs`).
    kiem(await p.isVisible('#npc-noi') && /Cảnh sát/.test(await p.textContent('#npc-noi')), 'gợi ý trò chuyện hiện');
    await p.keyboard.press('e');
    await p.waitForSelector('#hoi-dap-npc[open]');
    await p.click('#hoi-dap-npc .ht-than > button');
    await p.click('#hoi-dap-npc .ht-chon button:has-text("Đội mũ bảo hiểm")');
    const kq = await p.textContent('#hoi-dap-npc .ht-than');
    kiem(/Chính xác/.test(kq) && /168\/2024\/NĐ-CP/.test(kq), 'chấm tạm offline đúng + hiện trích luật đã thẩm định', kq.slice(0, 120));
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-d6-npc.png` });
    await p.click('#hoi-dap-npc .ht-than > button');
    await p.click('#hoi-dap-npc .ht-chon button');
    const diem = await p.evaluate(() => localStorage.getItem('ban-do-3d.diem-tam'));
    kiem(diem === '20', 'điểm tạm tính lưu trên máy (độ khó 2 = 20)', String(diem));
    await p.context().close();
  },
});
