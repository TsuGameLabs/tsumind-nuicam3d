// BÀI THỬ ĐỘ BỀN CỦA BẢN APP (01/01/2027, phiếu LO-0130): một khung hỏng không làm đứng trò chơi, lỗi liền thì có nút "Mở lại", mất
// ngữ cảnh đồ họa thì tự khôi phục, máy hết bộ nhớ thì hạ mức, `?nhe=1` mở ở Thấp.
//   npm run build:app && CHROME=<chrome> node tools/thu/app-ben.mjs
import { phucVu, vaoCanh } from './phuc-vu-app.mjs';

const { goc, tb, thieu, dong } = await phucVu();
let hong = 0;
const ket = (dat, ten, them = '') => { if (!dat) hong += 1; console.log(`${dat ? 'ĐẠT ' : 'HỎNG'} ${ten}${them ? ` (${them})` : ''}`); };
const mo = async (duong) => {
  const tr = await tb.newPage({ viewport: { width: 480, height: 216 }, hasTouch: true, isMobile: true });
  await tr.addInitScript(() => {
    localStorage.setItem('ban-do-3d.da-xem-huong-dan', '1');
    localStorage.setItem('ban-do-3d.nhan-vat', '{"gioiTinh":"nu"}');
    window.__ghi = [];
    window.TsuApp = { thoat() {}, luuTep() {}, ghiLoi(s) { window.__ghi.push(s); } };
    // `getGamepads` được gọi trong mỗi khung: chỗ ném lỗi giả mà không sửa mã trò chơi.
    window.__nem = 0;
    window.__daNem = 0;
    navigator.getGamepads = () => { if (window.__nem > 0) { window.__nem -= 1; window.__daNem += 1; throw new Error('loi-gia'); } return []; };
  });
  await tr.goto(goc + duong);
  await vaoCanh(tr);
  return tr;
};
const cho = (tr, f, a) => tr.waitForFunction(f, a, { timeout: 180_000, polling: 500 }).then(() => true, () => false);
const chayTiep = async (tr) => { const g = await tr.evaluate(() => window.__tg); return cho(tr, (x) => window.__tg > x + 0.3, g); };
const mucDoHoa = (tr) => tr.evaluate(() => window.__chatLuong.trangThai());

try {
  let tr = await mo('/?nhe=1');
  let tt = await mucDoHoa(tr);
  ket(tt.muc === 'thap' && tt.tran === 'thap', '?nhe=1 mở ở Thấp', JSON.stringify(tt));
  await tr.evaluate(() => { window.__nem = 1; });
  ket(await cho(tr, () => window.__daNem === 1), 'một khung đã ném lỗi');
  ket(await chayTiep(tr), 'một khung hỏng: trò chơi chạy tiếp');
  ket(await tr.evaluate(() => window.__ghi.some((s) => s.includes('loi-gia'))), 'lỗi được ghi qua cầu nối');
  ket(await tr.evaluate(() => !document.querySelector('#mo-lai')), 'một khung hỏng: không hiện "Mở lại"');
  // Mất ngữ cảnh rồi trả lại sau 1 giây.
  await tr.evaluate(() => { const g = document.querySelector('#canh').getContext('webgl2'); const e = g.getExtension('WEBGL_lose_context'); e.loseContext(); setTimeout(() => e.restoreContext(), 1000); });
  ket(await cho(tr, () => window.__chatLuong.trangThai().matNguCanh === 1 && document.querySelector('#thong-bao').hidden), 'mất ngữ cảnh: đã khôi phục');
  ket(await chayTiep(tr), 'mất ngữ cảnh: trò chơi chạy tiếp');
  await tr.evaluate(() => { window.__nem = 1e9; });
  ket(await cho(tr, () => document.querySelector('#mo-lai button')), 'lỗi liền nhiều khung: hiện "Mở lại"', `${await tr.evaluate(() => window.__daNem)} khung lỗi`);
  await tr.close();

  tr = await mo('/');
  await tr.evaluate(() => { const g = document.querySelector('#canh').getContext('webgl2'); g.getExtension('WEBGL_lose_context').loseContext(); });
  ket(await cho(tr, () => document.querySelector('#mo-lai button')), 'mất ngữ cảnh không trả lại: hiện "Mở lại"');
  await Promise.all([tr.waitForNavigation({ timeout: 60_000 }), tr.evaluate(() => document.querySelector('#mo-lai button').click())]);
  await vaoCanh(tr);
  tt = await mucDoHoa(tr);
  ket(tt.muc === 'thap', 'bấm "Mở lại": vào lại ở Thấp', JSON.stringify(tt));
  ket(await tr.evaluate(() => localStorage.getItem('ban-do-3d.mo-nhe') === null), 'cờ mở nhẹ đã xóa');
  ket(await tr.evaluate(() => { window.__tsuItNho(); return window.__chatLuong.trangThai().muc === 'thap'; }), 'báo hết bộ nhớ ở mức Thấp: không đổi gì');
  if (thieu.length) console.log('tệp thiếu:', [...new Set(thieu)].join(', '));
} finally { await dong(); }
if (hong) process.exit(1);
