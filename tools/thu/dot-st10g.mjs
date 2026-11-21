/**
 * ST10g (21/11/2026) - TRÒ CHƠI DỰNG BẢN SỬA của TÀI NGUYÊN SINH TỪ MÃ (ST10). Cách chạy: đầu `chung.mjs` (cần dev server :3010).
 *   ven-duong - đo thế giới GỐC (đèn, cột điện, thùng rác trò chơi tự đặt), rồi mở lại với gói ẩn / dời / co ĐÚNG những bản đó:
 *               số vật giảm, vật dời sang chỗ mới, BẢNG VẬT CẢN theo (xe không còn tông vào chỗ trống), cột co thì to ra.
 *   cay       - ẩn + dời một cây rừng tự sinh (đồ họa Cao: mật độ cây 100 % nên cây nào cũng có trong lưới).
 *   ma-la     - gói có mã sinh không khớp bản nào / mã lạ: thế giới y như gốc, không lỗi.
 */
import { chay, kiem, moi } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}', 'ban-do-3d.tu-xoay': '0' };
const KHO_CAO = { ...KHO, 'ban-do-3d.do-hoa': 'cao' };
const HAN = Math.max(120000, Number(process.env.HAN_CHO ?? 0));
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const cho = (p, dk, ms = HAN) => p.waitForFunction(dk, null, { timeout: ms, polling: 300 }).then(() => true).catch(() => false);
const so = (p) => p.evaluate(() => window.__st10g());

/** Chỗ xuất phát: ngã ba trung tâm (có vỉa hè nên có đèn / cột điện / thùng rác). */
const X0 = -1700; const Z0 = -960;
const goi = (patch) => ({ data: { bam: 'thu-st10g', patch } });
const tuyenGoi = (patch) => [['**/api/the-gioi*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goi(patch)) })]];
/** ĐÚNG công thức mã của ST10 (`maBanThe` / `maCay`) - lặp lại ở đây để bài thử kiểm cả hợp đồng mã, không chỉ gọi lại hàm. */
const maVat = (loai, x, z) => `sinh:${loai}:${Math.round(x * 10)}_${Math.round(z * 10)}`;
const maCay = (luoi, x, z) => `sinh:cay:${Math.floor((x - luoi.x0) / luoi.buoc)}_${Math.floor((z - luoi.z0) / luoi.buoc)}`;
const gan = (ds, x, z) => [...ds].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
const co = (ds, x, z, bk = 0.05) => ds.some((q) => Math.hypot(q.x - x, q.z - z) < bk);
/** Có vật cản tĩnh ở (x, z) không (bảng `luoiVatCan` của trò chơi - xe người chơi + người đi bộ tự động dùng). */
const coVatCan = (p, q) => p.evaluate(([x, z]) => window.__st10g().canVat(x, z, 0.05), [q.x, q.z]);

/** Mở thế giới và đọc mốc ST10g (gói `patch`, mặc định rỗng). */
const doThegioi = async (patch, kho = KHO) => {
  const p = await moi(`/tham-quan.html?dong=0&nhieu=0&x=${X0}&z=${Z0}`, { kho, tuyen: tuyenGoi(patch) });
  await choTg(p, 1);
  const xong = await cho(p, () => window.__st10g && window.__st10g().soDen > 0);
  const s = xong ? await so(p) : null;
  return { p, s, xong };
};

await chay({
  async 'ven-duong'() {
    console.log('ST10g - ĐÈN ĐƯỜNG / CỘT ĐIỆN / THÙNG RÁC: ẨN, DỜI, CO');
    const goc = await doThegioi([]);
    kiem(goc.xong, 'thế giới gốc dựng xong (đèn tự đặt ven đường)');
    const g = goc.s;
    let keHoach = null;
    try {
      kiem(g.soDen > 50 && g.soCot > 50 && g.soThung > 20, 'trò chơi tự đặt đủ đèn / cột điện / thùng rác', JSON.stringify({ den: g.soDen, cot: g.soCot, thung: g.soThung }));
      kiem(g.an === 0 && g.sua === 0 && g.loai.length === 0, 'gói rỗng: không có bản thể nào bị sửa');
      const den = gan(g.den, X0, Z0);
      const cot = gan(g.cot, X0, Z0);
      const thung = gan(g.thung, X0, Z0);
      keHoach = { anDen: den[0], coDen: den[1], anCot: cot[0], doiThung: thung[0], rDen: den[1].r };
      kiem(Math.hypot(den[0].x - X0, den[0].z - Z0) < 400, 'có đèn gần chỗ xuất phát để sửa', `${Math.round(Math.hypot(den[0].x - X0, den[0].z - Z0))} m`);
      kiem(await coVatCan(goc.p, den[0]), 'cột đèn gốc CÓ trong bảng vật cản');
    } finally { await goc.p.context().close(); }
    if (!keHoach) return;

    const { anDen, coDen, anCot, doiThung } = keHoach;
    const patch = [
      { loai: 'an', id: maVat('den-duong', anDen.x, anDen.z) },
      { loai: 'sua-sinh', id: maVat('den-duong', coDen.x, coDen.z), x: coDen.x, z: coDen.z, gt: { co: 2 } },
      { loai: 'an', id: maVat('cot-dien', anCot.x, anCot.z) },
      { loai: 'sua-sinh', id: maVat('thung-rac', doiThung.x, doiThung.z), x: doiThung.x, z: doiThung.z, gt: { dx: 4, dz: -3, xoay: 1 } },
    ];
    const moiThe = await doThegioi(patch);
    try {
      kiem(moiThe.xong, 'thế giới có gói sửa bản thể vẫn dựng xong');
      const s = moiThe.s;
      kiem(s.an === 2 && s.sua === 2, 'trò chơi đọc đúng 2 lệnh ẩn + 2 lệnh sửa', JSON.stringify({ an: s.an, sua: s.sua }));
      kiem(s.loai.includes('den-duong') && s.loai.includes('cot-dien') && s.loai.includes('thung-rac'), 'nhận đúng ba loại bản thể trong gói', JSON.stringify(s.loai));
      kiem(s.soDen === g.soDen - 1, 'ẩn một cột đèn: trò chơi dựng ít đi ĐÚNG một cột', JSON.stringify({ goc: g.soDen, moi: s.soDen }));
      kiem(s.soCot === g.soCot - 1, 'ẩn một cột điện: ít đi đúng một cột', JSON.stringify({ goc: g.soCot, moi: s.soCot }));
      kiem(s.soThung === g.soThung, 'dời thùng rác KHÔNG làm mất thùng nào', JSON.stringify({ goc: g.soThung, moi: s.soThung }));
      kiem(!co(s.den, anDen.x, anDen.z), 'ĐÚNG cột đèn đó mất khỏi cảnh (không mất cột khác)');
      kiem(!co(s.cot, anCot.x, anCot.z), 'đúng cột điện đó mất khỏi cảnh');
      // VẬT CẢN: bảng dựng TỪ danh sách đã áp bản sửa - chỗ cột đã ẩn không còn chặn xe / người đi bộ.
      kiem(!(await coVatCan(moiThe.p, anDen)), 'chỗ cột đèn đã ẩn KHÔNG còn vật cản (xe không tông vào chỗ trống)');
      kiem(s.soVatCan === g.soVatCan - 2, 'bảng vật cản bớt đúng hai vật (một đèn + một cột điện)', JSON.stringify({ goc: g.soVatCan, moi: s.soVatCan }));
      // CO: bán kính vật cản của cột đèn = 0,14 * ti + 0,04 -> co 2 lần thì to hẳn.
      const to = gan(s.den, coDen.x, coDen.z)[0];
      kiem(Math.hypot(to.x - coDen.x, to.z - coDen.z) < 0.05 && to.r > keHoach.rDen * 1.5, 'cột đèn CO 2 lần: cột (và chân va chạm) to theo', JSON.stringify({ r: to.r, rGoc: keHoach.rDen }));
      // DỜI thùng rác: có thùng ở chỗ mới, không còn ở chỗ cũ.
      kiem(co(s.thung, doiThung.x + 4, doiThung.z - 3, 0.05), 'thùng rác đứng ở CHỖ MỚI studio dời tới');
      kiem(!co(s.thung, doiThung.x, doiThung.z), 'thùng rác không còn ở chỗ trò chơi tự đặt');
      const t = gan(s.thung, doiThung.x + 4, doiThung.z - 3)[0];
      kiem(Math.abs(t.huong - (doiThung.huong + 1)) < 1e-6, 'thùng rác xoay thêm đúng góc studio đặt', JSON.stringify({ huong: t.huong, goc: doiThung.huong }));
      kiem(await coVatCan(moiThe.p, { x: doiThung.x + 4, z: doiThung.z - 3 }), 'vật cản của thùng rác đi theo chỗ mới');
    } finally { await moiThe.p.context().close(); }
  },

  async cay() {
    console.log('ST10g - CÂY RỪNG TỰ SINH: ẨN + DỜI (đồ họa Cao, mật độ cây 100 %)');
    const goc = await doThegioi([], KHO_CAO);
    kiem(goc.xong, 'thế giới gốc dựng xong (đồ họa Cao)');
    let dsGoc = null; let luoi = null;
    try {
      luoi = goc.s.luoi;
      kiem(goc.s.soCay > 1000, 'cây rừng tự sinh có trong cảnh', `${goc.s.soCay} cây`);
      dsGoc = await goc.p.evaluate(([x, z]) => window.__st10g().cayQuanh(x, z, 300), [X0, Z0]);
      kiem(dsGoc.length >= 2, 'đọc được danh sách cây quanh chỗ xuất phát', `${dsGoc.length} cây`);
    } finally { await goc.p.context().close(); }
    if (!dsGoc || dsGoc.length < 2) return;

    // Hai cây ở hai ô lưới KHÁC nhau (mã cây theo ô 30 m - hai cây cùng ô sẽ cùng mã).
    const [a, b] = [dsGoc[0], dsGoc.find((c) => maCay(luoi, c.x, c.z) !== maCay(luoi, dsGoc[0].x, dsGoc[0].z))];
    kiem(Boolean(b), 'tìm được hai cây ở hai ô lưới khác nhau');
    if (!b) return;
    const patch = [
      { loai: 'an', id: maCay(luoi, a.x, a.z) },
      { loai: 'sua-sinh', id: maCay(luoi, b.x, b.z), x: b.x, z: b.z, gt: { dx: 9, dz: 7, xoay: 0.8, co: 1.5 } },
    ];
    const moiThe = await doThegioi(patch, KHO_CAO);
    try {
      kiem(moiThe.xong, 'thế giới có gói sửa cây vẫn dựng xong');
      kiem(moiThe.s.soCay === goc.s.soCay - 1, 'ẩn một cây: tổng cây giảm ĐÚNG một', JSON.stringify({ goc: goc.s.soCay, moi: moiThe.s.soCay }));
      const ds = await moiThe.p.evaluate(([x, z]) => window.__st10g().cayQuanh(x, z, 300), [X0, Z0]);
      kiem(!co(ds, a.x, a.z, 0.2), 'ĐÚNG cây đó mất khỏi cảnh (studio ẩn được từng cây)');
      const c = gan(ds, b.x + 9, b.z + 7)[0];
      kiem(Math.hypot(c.x - (b.x + 9), c.z - (b.z + 7)) < 0.05, 'cây dời sang chỗ mới studio chỉ', JSON.stringify({ x: Math.round(c.x * 10) / 10, z: Math.round(c.z * 10) / 10 }));
      kiem(Math.abs(c.tiLe - b.tiLe * 1.5) < 1e-6, 'cây CO theo đúng tỉ lệ studio đặt', JSON.stringify({ tiLe: c.tiLe, goc: b.tiLe }));
      kiem(Math.abs(c.xoay - (b.xoay + 0.8)) < 1e-6, 'cây xoay thêm đúng góc studio đặt');
      // Cao độ lấy lại theo đất ở chỗ mới: cây dời trên sườn núi mà giữ y cũ sẽ lơ lửng / chìm nửa thân.
      kiem(c.loai === b.loai, 'vẫn đúng loài cây đó');
      const dat = await moiThe.p.evaluate(([x, z]) => window.__st10g().dat(x, z), [b.x + 9, b.z + 7]);
      kiem(Math.abs(c.y - dat) < 0.01, 'cao độ cây LẤY LẠI theo đất chỗ mới (giữ y cũ là lơ lửng / chìm nửa thân)', JSON.stringify({ y: Math.round(c.y * 100) / 100, dat: Math.round(dat * 100) / 100, yGoc: Math.round(b.y * 100) / 100 }));
    } finally { await moiThe.p.context().close(); }
  },

  async 'ma-la'() {
    console.log('ST10g - MÃ KHÔNG KHỚP / MÃ LẠ: THẾ GIỚI Y NHƯ GỐC');
    const goc = await doThegioi([]);
    const g = goc.s;
    try { kiem(goc.xong, 'thế giới gốc dựng xong'); } finally { await goc.p.context().close(); }
    const patch = [
      // Mã sinh ĐÚNG dạng nhưng không có bản thể nào ở đó (dữ liệu nguồn đổi: dời đường, sửa vỉa hè).
      { loai: 'an', id: 'sinh:den-duong:99999_99999' },
      { loai: 'sua-sinh', id: 'sinh:thung-rac:-99999_12345', x: 0, z: 0, gt: { dx: 5 } },
      { loai: 'an', id: 'sinh:cay:9999_9999' },
      // Mã không phải bản thể sinh (đối tượng khác) - KHÔNG được lẫn sang tập bản thể.
      { loai: 'an', id: 'nha:123456' },
    ];
    const moiThe = await doThegioi(patch);
    try {
      kiem(moiThe.xong, 'gói toàn mã không khớp vẫn vào được trò chơi');
      const s = moiThe.s;
      kiem(s.an === 2 && s.sua === 1, 'chỉ mã SINH vào tập bản thể (mã nhà đi đường cũ của `an`)', JSON.stringify({ an: s.an, sua: s.sua }));
      kiem(s.soDen === g.soDen && s.soCot === g.soCot && s.soThung === g.soThung, 'số đèn / cột / thùng y như gốc', JSON.stringify({ den: s.soDen, cot: s.soCot, thung: s.soThung }));
      kiem(s.soVatCan === g.soVatCan, 'bảng vật cản y như gốc', JSON.stringify({ goc: g.soVatCan, moi: s.soVatCan }));
    } finally { await moiThe.p.context().close(); }
  },
});
