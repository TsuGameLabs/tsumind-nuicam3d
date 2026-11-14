/**
 * ST11 (14/11/2026) - TRÌNH DỰNG MÔ HÌNH 3D ở studio. Cách chạy: đầu `chung.mjs` (cần dev server). ANH= lưu ảnh.
 *   dung  - nút ribbon "Dựng mô hình" mở modal (khung 3D + bảng); thêm hộp bằng nút; kéo CHUỘT thật trên mặt đỉnh ở công cụ Đẩy / kéo ->
 *           hộp cao thêm; trụ khoét (CSG, nạp trễ three-bvh-csg) -> lưới đổi, khối khoét không xuất; nhóm / Ctrl+Z; dây LED có bóng;
 *           xuất .glb (magic glTF, ảnh xem trước) + khứ hồi tài liệu dựng qua extras; Esc về công cụ Chọn rồi đóng.
 *   dat   - modal "Đặt mô hình 3D" có nút "Dựng mô hình mới..."; màn hẹp 820 px không tràn khỏi màn.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const moStudio = async (khung = { width: 1440, height: 900 }) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.studio-nhap': JSON.stringify({ v: 1, o: {} }), 'ban-do-3d.studio-an-loai': '[]', 'ban-do-3d.studio-an': '[]', 'ban-do-3d.studio-ban-the': '[]' }, khung, choGame: false });
  p.setDefaultTimeout(120000);
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload({ timeout: 180000 });
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  await p.waitForSelector('#tab-trai');
  return p;
};
const cho = (p, f, a, ms = 30000) => p.waitForFunction(f, a, { timeout: ms }).catch(() => undefined);
const moDung = async (p) => {
  await p.evaluate(() => document.querySelector('[data-r="dung-mo-hinh"]').click());
  await cho(p, () => document.querySelector('#hop-dung-mo-hinh[open]') && window.__trinhDung, null, 60000);
};
const td = (p, f, a) => p.evaluate(f, a);
// Máy không card đồ hoạ vẽ 1-3 khung / giây: bấm nút DOM bằng click() trong trang (chờ "ổn định" của page.click quá lâu).
const bamNut = (p, chu) => p.evaluate((c) => [...document.querySelectorAll('#hop-dung-mo-hinh .dung-trai button')].find((b) => b.textContent === c).click(), chu);

await chay({
  async dung() {
    console.log('ST11 (a) - DỰNG + ĐẨY / KÉO + KHOÉT + LED + XUẤT');
    const p = await moStudio();
    kiem(await p.evaluate(() => Boolean(document.querySelector('[data-r="dung-mo-hinh"]'))), 'ribbon có nút "Dựng mô hình"');
    await moDung(p);
    kiem(await p.evaluate(() => Boolean(document.querySelector('#hop-dung-mo-hinh .dung-khung canvas'))), 'modal "Dựng mô hình" có khung 3D riêng');
    // Thêm hộp bằng nút thật.
    await bamNut(p, 'Hộp');
    await cho(p, () => window.__trinhDung.tl().khoi.length === 1);
    let tl = await td(p, () => window.__trinhDung.tl());
    kiem(tl.khoi[0]?.loai === 'hop' && tl.khoi[0].kich[1] === 2, 'nút Hộp thêm hộp 2 x 2 x 2 m', JSON.stringify(tl.khoi[0]?.kich));
    // Đẩy / kéo bằng CHUỘT: nhìn từ trên chéo, bấm giữa màn (đỉnh hộp ở tâm), kéo lên.
    await p.keyboard.press('p');
    const k = await p.evaluate(() => { const r = document.querySelector('#hop-dung-mo-hinh canvas').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: r.height }; });
    // Camera mặc định nhìn tâm (0, 1, 0) - giữa màn là mặt bên / đỉnh của hộp; dò điểm trúng trước khi kéo.
    await p.mouse.move(k.x, k.y - 30);
    await p.mouse.down();
    await p.mouse.move(k.x, k.y - 90, { steps: 6 });
    await p.mouse.up();
    tl = await td(p, () => window.__trinhDung.tl());
    const kich = tl.khoi[0].kich;
    kiem(kich.some((v) => Math.abs(v - 2) > 0.05), `kéo chuột trên mặt hộp ở công cụ Đẩy / kéo đổi cỡ (${kich.join(' x ')})`);
    await p.keyboard.press('Control+z');
    tl = await td(p, () => window.__trinhDung.tl());
    kiem(tl.khoi[0].kich.every((v) => v === 2), 'Ctrl+Z trả cỡ cũ (một bước cho cả lượt kéo)');
    // Đẩy mặt qua móc (tất định) + trụ khoét.
    await td(p, () => { const t = window.__trinhDung; t.day('k1', 'y+', 1); t.them('tru'); });
    await cho(p, () => window.__trinhDung.tl().khoi.length === 2);
    const tg0 = await td(p, () => window.__trinhDung.tamGiac());
    await td(p, () => { const t = window.__trinhDung; const x = t.tl(); t.dat({ ...x, khoi: x.khoi.map((k) => (k.id === 'k2' ? { ...k, phep: 'tru', kich: [0.5, 5, 0.5], viTri: [0, -1, 0] } : k)) }); });
    await cho(p, () => window.__trinhDung.coCsg() && window.__trinhDung.soLuoi() === 1, null, 60000);
    const tg1 = await td(p, () => window.__trinhDung.tamGiac());
    kiem(await td(p, () => window.__trinhDung.coCsg()), 'three-bvh-csg nạp trễ khi có khối khoét');
    kiem(tg1 > tg0 - 100 && tg1 !== 12, `hộp bị khoét lỗ: lưới CSG ${tg1} tam giác (hộp trơn 12), khối khoét không thuộc lưới xuất`);
    // Nhóm + LED.
    await td(p, () => { const t = window.__trinhDung; t.them('cau'); });
    await p.keyboard.press('Control+a');
    await p.keyboard.press('g');
    tl = await td(p, () => window.__trinhDung.tl());
    kiem(new Set(tl.khoi.map((k) => k.nhom)).size === 1 && tl.khoi[0].nhom, 'Ctrl+A + G gộp mọi khối thành một nhóm', tl.khoi[0].nhom);
    await bamNut(p, 'Dây LED');
    await cho(p, () => window.__trinhDung.tl().led.length === 1);
    const bong = await p.evaluate(() => document.querySelector('#hop-dung-mo-hinh .dung-tt').textContent);
    kiem(/bóng LED/.test(bong), `dây LED có bóng (${bong})`);
    // Sơn cũ (mài mòn) trên hộp.
    await td(p, () => { const t = window.__trinhDung; const x = t.tl(); t.dat({ ...x, khoi: x.khoi.map((k) => (k.id === 'k1' ? { ...k, vatLieu: { ...k.vatLieu, cu: 0.7, mau: '#6f8f6a' } } : k)) }); });
    // Xuất.
    const xuat = await td(p, () => window.__trinhDung.xuat());
    kiem(xuat.glb.join(',') === '103,108,84,70' && xuat.co > 1000, `xuất .glb tối ưu (${(xuat.co / 1024).toFixed(0)} kB, ${xuat.tamGiac} tam giác)`);
    kiem(xuat.coAnh, 'có ảnh xem trước cho thư viện');
    const kh = await td(p, () => window.__trinhDung.khuHoi());
    kiem(kh === true, 'nạp lại .glb -> đọc đúng tài liệu dựng trong extras (Đổi kiểu dáng mở lại được)', kh === true ? '' : String(kh));
    if (ANH) await p.screenshot({ path: `${ANH}/st11-dung.png` });
    // Esc: về Chọn trước, rồi mới đóng (hỏi khi chưa lưu).
    await p.keyboard.press('p');
    await p.keyboard.press('Escape');
    kiem(await p.evaluate(() => Boolean(document.querySelector('#hop-dung-mo-hinh[open]'))), 'Esc ở công cụ Đẩy / kéo chỉ về Chọn, chưa đóng');
    p.once('dialog', (d) => d.accept());
    await p.keyboard.press('Escape');
    await cho(p, () => !document.querySelector('#hop-dung-mo-hinh'), null, 10000);
    kiem(await p.evaluate(() => !document.querySelector('#hop-dung-mo-hinh') && !window.__trinhDung), 'Esc lần hai hỏi rồi đóng, trả ngữ cảnh WebGL');
    await p.close();
  },
  async dat() {
    console.log('ST11 (b) - LỐI VÀO + MÀN HẸP');
    const p = await moStudio({ width: 820, height: 700 });
    await p.evaluate(() => window.__studio && document.querySelector('[data-r="mo-hinh"]')?.click());
    await cho(p, () => document.querySelector('#hop-dat-mo-hinh[open]'), null, 20000);
    kiem(await p.evaluate(() => [...document.querySelectorAll('#hop-dat-mo-hinh button')].some((b) => b.textContent === 'Dựng mô hình mới...')), 'modal "Đặt mô hình 3D" có "Dựng mô hình mới..."');
    await p.evaluate(() => [...document.querySelectorAll('#hop-dat-mo-hinh button')].find((b) => b.textContent === 'Dựng mô hình mới...').click());
    await cho(p, () => document.querySelector('#hop-dung-mo-hinh[open]'), null, 60000);
    const tran = await p.evaluate(() => { const r = document.querySelector('#hop-dung-mo-hinh').getBoundingClientRect(); return { r: Math.round(r.right), b: Math.round(r.bottom), w: innerWidth, h: innerHeight, cuon: document.documentElement.scrollWidth > innerWidth }; });
    kiem(tran.r <= tran.w && tran.b <= tran.h && !tran.cuon, 'màn 820 px: modal nằm trong màn, không cuộn ngang', JSON.stringify(tran));
    if (ANH) await p.screenshot({ path: `${ANH}/st11-hep.png` });
    await p.close();
  },
});
