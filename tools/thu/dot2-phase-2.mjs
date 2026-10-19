/**
 * PHÉP THỬ TRÌNH DUYỆT - ĐỢT 2 ngày 13/10/2026, Phase 2: bố cục trên mọi cỡ màn hình (không nút / nhãn nào chồng lên nhau, không
 * thứ gì tràn khỏi màn hình), tự xoay ngang trên điện thoại, cần điều khiển khóa chạy, hộp nhân vật có khung xem trước, tên màu.
 * Cách chạy: đầu `chung.mjs`. Nhóm `bo-cuc` chụp ảnh từng cỡ vào ANH.
 */
import { ANH, chay, doLai, duLieu, kiem, moi, moThe } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const MAY_CHU = duLieu('ban-do-3d-public-phase-2.json');
/** [tên, rộng, cao, cảm ứng] */
export const CO = [
  ['dt-doc-nho', 360, 640, true], ['dt-doc', 390, 844, true], ['dt-ngang', 844, 390, true], ['dt-ngang-nho', 640, 360, true],
  ['bang-doc', 768, 1024, true], ['bang-ngang', 1024, 768, true], ['may-tinh-nho', 1280, 720, false], ['may-tinh', 1920, 1080, false], ['rat-rong', 2560, 1080, false],
];

/** Hộp bao (tọa độ màn hình) của mọi thứ NỔI trên cảnh đang hiện, ngoài hộp thoại. */
const hopBao = (p) => p.evaluate(() => {
  const vung = document.querySelector('#vung');
  const ds = [];
  const them = (e, ten) => {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return;
    const o = e.getBoundingClientRect();
    if (o.width < 2 || o.height < 2) return;
    ds.push({ ten, x: o.left, y: o.top, r: o.right, b: o.bottom });
  };
  const CHON = '#hang-nut .nut, #tour-tien-do, #hud, #nhan-thu, #canh-bao, #thong-bao, #trang-thai, #ban-do, #dia-danh, [data-can], [data-nut], #hien-lai';
  for (const e of vung.querySelectorAll(CHON)) them(e, e.id || e.getAttribute('data-nut') || (e.hasAttribute('data-can') ? 'can' : e.tagName));
  return { ds, w: window.innerWidth, h: window.innerHeight, xoay: vung.classList.contains('xoay') };
});
const giao = (a, b) => Math.min(a.r, b.r) - Math.max(a.x, b.x) > 1.5 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 1.5;
export const soatBoCuc = async (p, nhan) => {
  const { ds, w, h } = await hopBao(p);
  const chong = [];
  for (let i = 0; i < ds.length; i += 1) for (let j = i + 1; j < ds.length; j += 1) if (giao(ds[i], ds[j])) chong.push(`${ds[i].ten} x ${ds[j].ten}`);
  const tran = ds.filter((o) => o.x < -1 || o.y < -1 || o.r > w + 1 || o.b > h + 1).map((o) => o.ten);
  kiem(chong.length === 0, `${nhan}: không thứ gì chồng lên nhau (${ds.length} khối)`, chong.join('; '));
  kiem(tran.length === 0, `${nhan}: không thứ gì tràn khỏi màn hình`, tran.join('; '));
};

const batMoiNhan = (p) => p.evaluate(() => { for (const id of ['canh-bao', 'trang-thai', 'thong-bao', 'tour-tien-do']) { const e = document.querySelector(`#${id}`); if (e) { e.hidden = false; if (!e.textContent.trim()) e.textContent = id === 'tour-tien-do' ? 'Điểm 12 / 39' : 'Địa danh mới: Chùa Phật Lớn (Đại Tòng Lâm Tự)'; } } });
const cham = async (p, sel, ham) => p.evaluate(([s, h]) => { const e = document.querySelector(s); const o = e.getBoundingClientRect(); return { x: o.left + o.width / 2, y: o.top + o.height / 2, r: o.width / 2 }; }, [sel, ham]);
/** Phát chuỗi sự kiện con trỏ THẬT qua CDP (chạm một ngón). */
const ngon = async (p) => {
  const cdp = await p.context().newCDPSession(p);
  const gui = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  return { xuong: (x, y) => gui('touchStart', x, y), di: (x, y) => gui('touchMove', x, y), nha: () => gui('touchEnd', 0, 0) };
};

await chay({
  async 'bo-cuc'() {
    console.log('BỐ CỤC trên 9 cỡ màn hình, mọi nhãn nổi cùng hiện (điện thoại dọc: cả bản tự xoay lẫn bản giữ dọc)');
    for (const [ten, w, h, camUng] of CO) {
      const ds = [['vi', '']];
      if (camUng && h > w && w <= 600) ds.push(['vi-giu-doc', '&xoay=0']);
      if (ten === 'dt-ngang' || ten === 'may-tinh-nho' || ten === 'dt-doc') ds.push(['en', '&lang=en']);
      for (const [nn, them] of ds) {
        const p = await moi(`/tham-quan.html?gio=10${them}`, { kho: KHO, mayChu: MAY_CHU, khung: { width: w, height: h }, camUng });
        await p.waitForFunction(() => !document.querySelector('#dia-danh').hidden, null, { timeout: 60000 }).catch(() => {});
        await batMoiNhan(p);
        const d = await doLai(p);
        await soatBoCuc(p, `${ten} ${w}x${h} ${nn} [${d.boCuc}]`);
        // Bảng địa danh ở dạng CÒN LẠI (màn nhỏ mặc định thu gọn, máy tính mặc định mở) cũng không được đè lên nút nào.
        await p.evaluate(() => document.querySelector('#dd-thu-gon').click());
        await soatBoCuc(p, `${ten} ${w}x${h} ${nn} - đổi dạng bảng`);
        if (ANH) await p.screenshot({ path: `${ANH}/dot2-p2-${ten}-${nn}.png` });
        await p.context().close();
      }
    }
  },
  async xoay() {
    console.log('TỰ XOAY NGANG: điện thoại cầm dọc 390 x 844');
    const p = await moi('/tham-quan.html?gio=10', { kho: KHO, mayChu: MAY_CHU, khung: { width: 390, height: 844 }, camUng: true });
    const d = await doLai(p);
    const v = await p.evaluate(() => { const o = document.querySelector('#vung').getBoundingClientRect(); const c = document.querySelector('#canh'); return { hop: [o.left, o.top, o.width, o.height].map(Math.round), canh: [c.clientWidth, c.clientHeight] }; });
    kiem(/xoay/.test(d.boCuc) && d.kichVung[0] === 844 && d.kichVung[1] === 390, 'vùng chơi 844 x 390 (ngang) trong màn hình 390 x 844 (dọc)', `${d.boCuc} ${d.kichVung}`);
    kiem(v.hop.join() === '0,0,390,844' && v.canh.join() === '844,390', 'vùng đã quay phủ kín màn hình, khung vẽ là khung NGANG', `hộp ${v.hop} cảnh ${v.canh}`);
    // Cần điều khiển: vuốt sang PHẢI màn hình = LÊN trong trò chơi = đi tới.
    const c = await cham(p, '[data-can]');
    const n = await ngon(p);
    const truoc = await doLai(p);
    await n.xuong(c.x, c.y); await n.di(c.x + c.r * 0.9, c.y);
    await p.waitForTimeout(2500);
    const giua = await doLai(p);
    await n.nha();
    kiem(Math.hypot(giua.x - truoc.x, giua.z - truoc.z) > 0.5, 'đẩy cần về phía "trên" của trò chơi (phải màn hình): nhân vật đi', `${Math.hypot(giua.x - truoc.x, giua.z - truoc.z).toFixed(1)} m`);
    // Hộp thoại mở KHÔNG modal và nằm trong vùng đã quay; bấm bản đồ lớn vẫn dịch chuyển đúng chỗ.
    await p.tap('#mo-cai-dat');
    const hop = await p.evaluate(() => { const h = document.querySelector('#cai-dat'); const o = h.getBoundingClientRect(); return { mo: h.open, modal: h.matches(':modal'), trong: o.left >= -1 && o.top >= -1 && o.right <= innerWidth + 1 && o.bottom <= innerHeight + 1, cao: o.height > o.width }; });
    kiem(hop.mo && !hop.modal && hop.trong && hop.cao, 'hộp Cài đặt mở trong vùng đã quay, nằm trọn màn hình', JSON.stringify(hop));
    if (ANH) await p.screenshot({ path: `${ANH}/dot2-p2-xoay-cai-dat.png` });
    await moThe(p, 'dieu-khien');
    await p.uncheck('#tu-xoay');
    const d2 = await doLai(p);
    kiem(!/xoay/.test(d2.boCuc) && d2.kichVung[0] === 390, 'bỏ tích "Tự xoay ngang": về màn dọc', `${d2.boCuc} ${d2.kichVung}`);
    await p.reload(); await p.waitForFunction(() => window.__do?.fps !== undefined, null, { timeout: 180000 });
    kiem(!/xoay/.test((await doLai(p)).boCuc), 'lựa chọn được nhớ sau khi nạp lại');
    await p.context().close();
  },
  async can() {
    console.log('CẦN ĐIỀU KHIỂN: vuốt lên quá vành để khóa chạy tự động (điện thoại ngang 844 x 390)');
    // Xuất phát giữa Đường tỉnh 948 (chỗ trống): từ Phase 3 nhân vật không còn đi xuyên nhà nên ở sân trụ sở sẽ bị tường chặn.
    const p = await moi('/tham-quan.html?gio=10&x=-1812&z=-679&dong=0', { kho: KHO, mayChu: MAY_CHU, khung: { width: 844, height: 390 }, camUng: true });
    const c = await cham(p, '[data-can]');
    const n = await ngon(p);
    await n.xuong(c.x, c.y); await n.di(c.x, c.y - c.r * 0.8);
    await p.waitForTimeout(300);
    kiem(await p.evaluate(() => !document.querySelector('[data-can]').classList.contains('sap-khoa')), 'đẩy cần trong vành: chưa vào vùng khóa');
    // Đợt 3 ngày 14/10: vùng khóa dời ra 2,3 bán kính - 1,9 bán kính (ngưỡng cũ đã khóa) nay phải CHƯA khóa.
    await n.di(c.x, c.y - c.r * 1.9);
    await p.waitForTimeout(300);
    kiem(await p.evaluate(() => !document.querySelector('[data-can]').classList.contains('sap-khoa')), 'đẩy cần quá vành 1,9 bán kính: VẪN chưa khóa (dấu khóa đã dời xa)');
    await n.di(c.x, c.y - c.r * 2.6);
    await p.waitForFunction(() => document.querySelector('[data-can]').classList.contains('sap-khoa'), null, { timeout: 5000 }).catch(() => {});
    kiem(await p.evaluate(() => document.querySelector('[data-can]').classList.contains('sap-khoa')), 'vuốt lên quá vành: dấu khóa sáng lên');
    await n.nha();
    const d1 = await doLai(p);
    const d2 = await doLai(p);
    const tg2 = await p.evaluate(() => window.__tg);
    const d3 = await doLai(p);
    const tg3 = await p.evaluate(() => window.__tg);
    // Đo theo ĐỒNG HỒ TRÒ CHƠI (đợt 3, 15/10): "mét mỗi nhịp đo" phụ thuộc số khung/giây của máy (1 khung/giây = 0,9 m/nhịp).
    const v = Math.hypot(d3.x - d2.x, d3.z - d2.z) / Math.max(1e-3, tg3 - tg2);
    kiem(d1.tuChay && v > 3, 'nhả tay: nhân vật TỰ chạy tiếp', `${v.toFixed(1)} m/giây trò chơi`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot2-p2-khoa-chay.png` });
    await n.xuong(c.x, c.y); await n.nha();
    await doLai(p);
    const e1 = await doLai(p);
    const e2 = await doLai(p);
    kiem(!e1.tuChay && Math.hypot(e2.x - e1.x, e2.z - e1.z) < 0.3, 'chạm lại cần: dừng');
    await p.context().close();
  },
  async 'nhan-vat'() {
    console.log('HỘP NHÂN VẬT: khung xem trước ở TRÊN các ô chọn trên điện thoại; ô chọn hiện tên màu');
    for (const [ten, w, h, camUng, them] of [['dt-giu-doc', 390, 844, true, '&xoay=0'], ['dt-tu-xoay', 390, 844, true, ''], ['may-tinh', 1280, 720, false, '']]) {
      const p = await moi(`/tham-quan.html?gio=10${them}`, { kho: KHO, mayChu: MAY_CHU, khung: { width: w, height: h }, camUng });
      await p.evaluate(() => document.querySelector('#mo-nhan-vat').click());
      await p.waitForFunction(() => document.querySelector('#tao-nhan-vat').open);
      await doLai(p);
      const k = await p.evaluate(() => {
        const x = document.querySelector('#nv-xem'); const b = document.querySelector('#nv-bang');
        return { xem: [x.offsetLeft, x.offsetTop, x.offsetWidth, x.offsetHeight], bang: [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight],
          da: [...document.querySelector('#nv-da').options].map((o) => o.textContent), ao: [...document.querySelector('#nv-mau-ao').options].map((o) => o.textContent) };
      });
      const doc = ten === 'dt-giu-doc';
      kiem(k.xem[2] > 120 && k.xem[3] > 120, `${ten}: có khung xem trước đủ lớn`, `khung ${k.xem.slice(2)} bảng ${k.bang.slice(2)}`);
      kiem(doc ? k.xem[1] + k.xem[3] <= k.bang[1] + 1 : k.xem[0] + k.xem[2] <= k.bang[0] + 1, doc ? `${ten}: khung nằm TRÊN bảng lựa chọn` : `${ten}: khung nằm bên trái bảng lựa chọn`);
      if (ten === 'may-tinh') {
        kiem(k.da.join('|') === 'Tông da trắng|Tông da vàng|Tông da bánh mật|Tông da rám nắng|Tông da sạm', 'ô Màu da hiện tên tông da', k.da.join(', '));
        kiem(k.ao.includes('Màu áo tím') && k.ao.every((x) => !/\d/.test(x)), 'ô Màu trang phục hiện tên màu, không còn số thứ tự', k.ao.join(', '));
      }
      if (ANH) await p.screenshot({ path: `${ANH}/dot2-p2-nhan-vat-${ten}.png` });
      await p.context().close();
    }
  },
});
