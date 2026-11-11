/**
 * X3 (27/10/2026) - WORLD EDITOR GIAO DIỆN. Cách chạy: đầu `chung.mjs` (cần dev server :3010). ANH= lưu ảnh.
 *   bo-cuc    - 1440 px: bảng thuộc tính (#trai) bên PHẢI bản đồ, bảng phụ (#phai) giữa bản đồ và bảng thuộc tính; kéo mép trái đổi rộng.
 *   bieu-tuong - dải nút dọc bản đồ + thanh truy cập nhanh có <svg.bt>, chữ còn cho trình đọc (.an-chu), bấm nút bảng phụ vẫn mở bảng.
 *   trang-thai - ô chế độ đổi theo công cụ; nút bắt lưới bật / tắt (đồng bộ phím X); nút Lưu báo đã lưu.
 *   dien-thoai - 390 px: bảng dưới bản đồ như cũ, không cuộn ngang trang.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const moStudio = async (khung = { width: 1440, height: 900 }) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung, choGame: false });
  p.setDefaultTimeout(120000); // máy chung tải cao: thao tác chờ trang bận tới 2 phút
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  await p.waitForSelector('#tt-bat');
  return p;
};
const hop = (p, s) => p.evaluate((x) => { const r = document.querySelector(x).getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width, t: r.top, b: r.bottom }; }, s);

await chay({
  async 'bo-cuc'() {
    console.log('X3 - BỐ CỤC: bảng thuộc tính bên phải');
    const p = await moStudio();
    const [k, t] = [await hop(p, '#khung'), await hop(p, '#trai')];
    kiem(t.l >= k.r - 1 && t.r >= 1430, 'bảng thuộc tính nằm bên phải bản đồ, sát mép phải', JSON.stringify({ k, t }));
    kiem((await p.textContent('#trai .tt-dau')) === 'Thuộc tính', 'tiêu đề "Thuộc tính"');
    await p.click('.dai-nut [data-bang="nen"]');
    await p.waitForTimeout(200);
    const f = await hop(p, '#phai');
    kiem(f.l >= k.l && f.r <= t.l + 1, 'bảng phụ giữa bản đồ và bảng thuộc tính', JSON.stringify({ f, t }));
    if (ANH) await p.screenshot({ path: `${ANH}/x3-bo-cuc.png` });
    await p.click('#phai-dong');
    // Kéo mép trái sang trái 80 px = rộng thêm ~80 px.
    const tay = await hop(p, '#trai .keo-rong');
    const w0 = t.w;
    await p.mouse.move(tay.l + 3, 300); await p.mouse.down(); await p.mouse.move(tay.l - 77, 300, { steps: 4 }); await p.mouse.up();
    const w1 = (await hop(p, '#trai')).w;
    kiem(Math.abs(w1 - w0 - 80) < 12, 'kéo mép trái: bảng rộng thêm ~80 px', `${w0} -> ${w1}`);
    await p.click('#tab-trai');
    kiem((await hop(p, '#trai')).w < 40, 'nút Thu gọn (ST1: ngoài mép) thu gọn bảng thuộc tính');
    await p.click('#tab-trai');
  },
  async 'bieu-tuong'() {
    console.log('X3 - BIỂU TƯỢNG: dải nút dọc + thanh truy cập nhanh');
    const p = await moStudio();
    const r = await p.evaluate(() => {
      const dai = [...document.querySelectorAll('.dai-nut button')];
      const coBt = dai.filter((b) => b.querySelector(':scope > svg.bt'));
      return {
        coBt: coBt.length, tong: dai.length,
        chu: coBt.every((b) => b.querySelector('.an-chu')?.textContent && b.getAttribute('aria-label')),
        qat: ['#nut-luu', '#hoan-tac', '#lam-lai', '#nut-xuat-ban'].every((s) => document.querySelector(`${s} > svg.bt`)),
        thuTu: [...document.querySelector('.rb-nhanh').children].map((b) => b.id).filter(Boolean).slice(0, 3).join(','),
        goc: document.querySelector('#nut-xuat-ban').closest('.tren-phai') !== null,
        xb: document.querySelector('#nut-xuat-ban').textContent.includes('Xuất bản'),
      };
    });
    kiem(r.coBt === r.tong - 3, 'mọi nút dải dọc có biểu tượng trừ 2D/3D, la bàn, chủ đề', `${r.coBt}/${r.tong}`);
    kiem(r.chu, 'chữ còn cho trình đọc (.an-chu + aria-label)');
    kiem(r.qat && r.thuTu === 'hoan-tac,lam-lai,nut-luu' && r.goc && r.xb, 'thanh truy cập nhanh: Lưu / Hoàn tác / Làm lại (+ Xuất bản ở góc phải) có biểu tượng', r.thuTu);
    await p.click('.dai-nut [data-bang="van-de"]');
    kiem(await p.evaluate(() => !document.querySelector('#phai').hidden && document.querySelector('.dai-nut [data-bang="van-de"]').getAttribute('aria-pressed') === 'true'), 'bấm nút biểu tượng Vấn đề: mở bảng + đánh dấu');
    if (ANH) await p.screenshot({ path: `${ANH}/x3-bieu-tuong.png`, clip: { x: 900, y: 0, width: 540, height: 400 } });
  },
  async 'trang-thai'() {
    console.log('X3 - THANH TRẠNG THÁI');
    const p = await moStudio();
    kiem((await p.textContent('#tt-che-do')) === 'Chọn', 'ô chế độ: "Chọn"');
    await p.evaluate(() => window.__studio.datCongCu('duong'));
    await p.waitForFunction(() => document.querySelector('#tt-che-do').textContent === 'Đường', null, { timeout: 5000 }).catch(() => undefined);
    kiem((await p.textContent('#tt-che-do')) === 'Đường', 'đổi công cụ Đường: ô chế độ theo');
    await p.evaluate(() => window.__studio.datCongCu('chon'));
    const b0 = await p.getAttribute('#tt-bat', 'aria-pressed');
    await p.click('#tt-bat');
    const b1 = await p.getAttribute('#tt-bat', 'aria-pressed');
    kiem(b0 !== b1, 'bấm nút bắt lưới: đổi trạng thái', `${b0} -> ${b1}`);
    await p.click('#khung canvas.ve', { position: { x: 300, y: 300 } });
    await p.keyboard.press('x');
    await p.waitForFunction((v) => document.querySelector('#tt-bat').getAttribute('aria-pressed') === v, b0, { timeout: 5000 }).catch(() => undefined);
    kiem((await p.getAttribute('#tt-bat', 'aria-pressed')) === b0, 'phím X: nút bắt lưới đồng bộ');
    await p.click('#nut-luu');
    await p.waitForTimeout(400);
    kiem(/lưu nháp/i.test(await p.textContent('#trang-thai')), 'nút Lưu: báo đã lưu nháp', await p.textContent('#trang-thai'));
    kiem(await p.evaluate(() => document.querySelector('.day-duoi').getBoundingClientRect().height < 40), 'thanh trạng thái một dòng');
    if (ANH) await p.screenshot({ path: `${ANH}/x3-trang-thai.png`, clip: { x: 0, y: 860, width: 1440, height: 40 } });
  },
  async 'dien-thoai'() {
    console.log('X3 - ĐIỆN THOẠI 390 px');
    const p = await moStudio({ width: 390, height: 844 });
    const [k, t] = [await hop(p, '#khung'), await hop(p, '#trai')];
    kiem(t.t >= k.b - 1, 'bảng dưới bản đồ (bố cục cũ)', JSON.stringify({ k, t }));
    kiem(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'không cuộn ngang trang');
    if (ANH) await p.screenshot({ path: `${ANH}/x3-dien-thoai.png` });
  },
});
