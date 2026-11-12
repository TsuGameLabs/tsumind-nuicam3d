/**
 * TT1 (12/11/2026) - THỜI TIẾT + BẢN ĐỒ. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 *   troi    - (a) sương mù / mưa KHÔNG còn lớp mây fbm, vòm phẳng về màu sương (hết lệch màu núi / trời)
 *   may     - (b) trời quang có 2-5 cụm mây thấp trôi theo gió; mức đồ họa Thấp và thời tiết khác thì tắt
 *   bando   - (c) bản đồ lớn: ba kiểu nền + tuyến đường / nhãn hiện dần theo mức phóng
 *   ditoi   - (d) nút mũi tên TRONG ô tọa độ; Enter trong ô cũng đi
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
/**
 * Chờ tới khi điều kiện ĐÚNG (máy không card đồ họa chạy 0-1 khung/giây, mà đồng hồ trò chơi kẹp 0,1 giây mỗi khung - chờ theo
 * số giây trò chơi thì một lần đổi thời tiết mất hàng chục phút). Hết hạn thì trả false để mục kiểm báo hỏng, không ném lỗi.
 */
const cho = (p, ham, han = 300000, doi = null) => p.waitForFunction(ham, doi, { timeout: han }).then(() => true).catch(() => false);
const chup = (p, ten) => (ANH ? p.screenshot({ path: `${ANH}/tt1-${ten}.png`, timeout: 180000 }).catch(() => null) : null);
const datTT = (p, ma) => p.evaluate((m) => { const s = document.querySelector('#thoi-tiet'); s.value = m; s.dispatchEvent(new Event('change')); }, ma);
const nhinTroi = (p, goc = -0.45) => p.evaluate((g) => { window.__dk.ngang90 = g; window.__dk.khoangCach = 6; }, goc);
const moBanDo = async (p) => { await p.evaluate(() => document.getElementById('ban-do').click()); await cho(p, () => document.getElementById('ban-do-lon').open, 60000); };

export const nhom = {
  async troi() {
    console.log('(a) SƯƠNG MÙ / MƯA: bỏ lớp mây, vòm phẳng về màu sương');
    const p = await moi('/tham-quan.html?gio=15&dong=0', { kho: KHO, khung: { width: 960, height: 540 } });
    await p.waitForFunction(() => window.__troi().vom, null, { timeout: 120000 });
    await nhinTroi(p);
    await choTg(p, 0.5);
    const q = await p.evaluate(() => window.__troi());
    kiem(q.lopMayVom > 0.1, 'trời quang: VẪN có lớp mây trên vòm', JSON.stringify({ lop: q.lopMayVom, duc: q.ducVom }));
    kiem(q.ducVom < 0.05, 'trời quang: vòm trong (độ đục ~ 0)', String(q.ducVom));
    await chup(p, 'troi-quang');
    await datTT(p, 'suong-mu');
    await cho(p, () => window.__troi().lopMayVom < 0.05 && window.__troi().ducVom > 0.6);
    const s = await p.evaluate(() => window.__troi());
    kiem(s.lopMayVom < 0.05, 'sương mù: KHÔNG còn lớp mây fbm', String(s.lopMayVom));
    kiem(s.ducVom > 0.6, 'sương mù: vòm phẳng về màu sương (đục cao)', String(s.ducVom));
    kiem(s.may > 0.5, 'sương mù: độ phủ vẫn cao (mặt trời / sao vẫn bị mờ đi)', String(s.may));
    await chup(p, 'suong-mu');
    await datTT(p, 'mua');
    await cho(p, () => window.__troi().ducVom < 0.76 && window.__troi().lopMayVom < 0.05);
    const m = await p.evaluate(() => window.__troi());
    kiem(m.lopMayVom < 0.05, 'mưa: KHÔNG còn lớp mây fbm', String(m.lopMayVom));
    kiem(m.ducVom > 0.4 && m.ducVom < s.ducVom, 'mưa: đục vừa (ít hơn sương mù)', `${m.ducVom} / ${s.ducVom}`);
    await chup(p, 'mua');
    await p.context().close();
  },

  async may() {
    console.log('(b) MÂY THẤP TRÔI XUYÊN SƯỜN NÚI');
    // Đứng ở sườn Núi Cấm nhìn lên: mây thấp bay ngang sườn.
    const p = await moi('/tham-quan.html?gio=9&dong=0', { kho: KHO, khung: { width: 960, height: 540 } });
    await nhinTroi(p, -0.25);
    await cho(p, () => window.__troi().mayThap >= 2);
    const t = await p.evaluate(() => window.__troi());
    kiem(t.mayThap >= 2 && t.mayThap <= 5, 'trời quang: có 2-5 cụm mây thấp', String(t.mayThap));
    const hien = await p.evaluate(() => Boolean(window.__canh.getObjectByName('may-thap')?.visible));
    kiem(hien, 'nhóm `may-thap` đang hiện trong cảnh');
    // Cụm phải TRÔI (cùng hướng gió) chứ không đứng im.
    await p.evaluate(() => { window.__mocMay = window.__canh.getObjectByName('may-thap').children.map((o) => [o.position.x, o.position.z]); });
    await cho(p, () => window.__canh.getObjectByName('may-thap').children.some((o, i) => Math.hypot(o.position.x - window.__mocMay[i][0], o.position.z - window.__mocMay[i][1]) > 2));
    const di = await p.evaluate(() => Math.max(...window.__canh.getObjectByName('may-thap').children.map((o, i) => Math.hypot(o.position.x - window.__mocMay[i][0], o.position.z - window.__mocMay[i][1]))));
    kiem(di > 2, 'cụm mây có TRÔI theo gió', `${di.toFixed(1)} m`);
    await chup(p, 'may-thap');
    await datTT(p, 'mua');
    kiem(await cho(p, () => !window.__canh.getObjectByName('may-thap').visible, 60000), 'mưa: lớp mây thấp TẮT');
    await p.context().close();
    // Mức đồ họa Thấp: không có mây thấp.
    const q = await moi('/tham-quan.html?gio=9&dong=0', { kho: { ...KHO, 'ban-do-3d.do-hoa': 'thap' }, khung: { width: 800, height: 480 } });
    await choTg(q, 0.5);
    kiem((await q.evaluate(() => window.__do.muc)) === 'thap', 'đang ở mức đồ họa Thấp');
    kiem(!(await q.evaluate(() => window.__canh.getObjectByName('may-thap').visible)), 'mức THẤP: lớp mây thấp TẮT');
    await q.context().close();
  },

  async bando() {
    console.log('(c) BẢN ĐỒ LỚN: kiểu nền + tuyến đường theo mức phóng');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 1100, height: 700 } });
    await moBanDo(p);
    const nut = await p.evaluate(() => [...document.querySelectorAll('#ban-do-lon-kieu button')].map((b) => [b.dataset.kieu, b.textContent, b.getAttribute('aria-pressed')]));
    kiem(nut.length === 3, 'có ba nút kiểu nền', JSON.stringify(nut));
    kiem(nut.filter((n) => n[2] === 'true').length === 1, 'đúng MỘT nút đang được chọn', JSON.stringify(nut.map((n) => n[2])));
    await chup(p, 'ban-do-dia-hinh');
    for (const kieu of ['ve-tinh', 'duong-sa']) {
      await p.click(`#ban-do-lon-kieu button[data-kieu="${kieu}"]`);
      await cho(p, (k) => window.__bdLon().kieu === k, 60000, kieu);
      const d = await p.evaluate(() => window.__bdLon());
      kiem(d.kieu === kieu, `đổi sang kiểu ${kieu}`, d.kieu);
      kiem((await p.evaluate((k) => document.querySelector(`#ban-do-lon-kieu button[data-kieu="${k}"]`).getAttribute('aria-pressed'), kieu)) === 'true', `nút ${kieu} có aria-pressed`);
      await chup(p, `ban-do-${kieu}`);
    }
    // Lựa chọn được nhớ qua lần mở trang sau.
    kiem((await p.evaluate(() => localStorage.getItem('ban-do-3d.kieu-ban-do'))) === 'duong-sa', 'kiểu bản đồ đã được LƯU');
    // Toàn xã -> chỉ đường lớn; phóng to quanh chỗ người chơi -> thêm đường nhỏ + nhãn. Số nét / nhãn là của LƯỢT VẼ gần nhất
    // (vòng lặp chỉ vẽ bản đồ lớn khi hộp đang mở, 0-1 khung/giây) - phải chờ một lượt vẽ MỚI rồi mới đọc.
    const veLai = async () => { const l = (await p.evaluate(() => window.__bdLon())).luot; await cho(p, (a) => window.__bdLon().luot > a + 1, 120000, l); };
    await p.evaluate(() => document.getElementById('bd-toan-xa').click());
    await veLai();
    const xa = await p.evaluate(() => window.__bdLon());
    await p.evaluate(() => document.getElementById('bd-ve-giua').click());
    for (let i = 0; i < 3; i += 1) await p.evaluate(() => document.getElementById('bd-phong-to').click());
    await veLai();
    const gan = await p.evaluate(() => window.__bdLon());
    kiem(xa.duong > 0, 'toàn xã: vẫn vẽ các tuyến đường lớn', String(xa.duong));
    kiem(gan.duong > xa.duong, 'phóng to: hiện THÊM đường nhỏ', `${xa.duong} -> ${gan.duong}`);
    kiem(gan.k > xa.k, 'mức phóng đã tăng', `${xa.k} -> ${gan.k}`);
    kiem(xa.nhanDuong === 0, 'toàn xã: chưa hiện nhãn tên đường', String(xa.nhanDuong));
    kiem(gan.nhanDuong > 0 || gan.nhanPoi > 0, 'phóng to: có nhãn (tên đường / địa danh)', JSON.stringify({ duong: gan.nhanDuong, poi: gan.nhanPoi }));
    await chup(p, 'ban-do-phong-to');
    await p.context().close();
  },

  async ditoi() {
    console.log('(d) "ĐI TỚI" = MŨI TÊN TRONG Ô TỌA ĐỘ');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 1100, height: 700 } });
    await moBanDo(p);
    const o = await p.evaluate(() => {
      const i = document.getElementById('bd-o-toa-do').getBoundingClientRect();
      const b = document.getElementById('bd-di').getBoundingClientRect();
      return { trong: b.left >= i.left && b.right <= i.right + 1 && b.top >= i.top - 1 && b.bottom <= i.bottom + 1, svg: Boolean(document.querySelector('#bd-di svg')), chu: document.getElementById('bd-di').textContent.trim() };
    });
    kiem(o.trong, 'nút nằm TRONG ô tọa độ', JSON.stringify(o));
    kiem(o.svg && o.chu === '', 'nút là MŨI TÊN SVG, không còn chữ');
    // Enter trong ô: đi tới tọa độ.
    const truoc = await p.evaluate(() => [window.__do.x, window.__do.z]);
    await p.fill('#bd-o-toa-do', '10.48172, 104.99001');
    await p.press('#bd-o-toa-do', 'Enter');
    await cho(p, () => !document.getElementById('ban-do-lon').open, 60000);
    await choTg(p, 0.5);
    const sau = await p.evaluate(() => [window.__do.x, window.__do.z]);
    kiem(Math.hypot(sau[0] - truoc[0], sau[1] - truoc[1]) > 5, 'Enter trong ô: đã dịch chuyển', `${truoc} -> ${sau}`);
    kiem(!(await p.evaluate(() => document.getElementById('ban-do-lon').open)), 'hộp bản đồ đã đóng sau khi đi');
    // Bấm mũi tên: cũng đi.
    await moBanDo(p);
    await p.fill('#bd-o-toa-do', '10.5107, 104.9975');
    await p.click('#bd-di');
    await cho(p, () => !document.getElementById('ban-do-lon').open, 60000);
    await choTg(p, 0.5);
    const sau2 = await p.evaluate(() => [window.__do.x, window.__do.z]);
    kiem(Math.hypot(sau2[0] - sau[0], sau2[1] - sau[1]) > 5, 'bấm mũi tên: đã dịch chuyển', `${sau} -> ${sau2}`);
    await chup(p, 'di-toi');
    await p.context().close();
  },
};

await chay(nhom);
