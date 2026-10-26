/**
 * Kế hoạch G2 (26/10/2026) - TRANG GIỚI THIỆU: đổi ngôn ngữ tại chỗ (không điều hướng), thẻ Điều khiển, hộp nền tảng khóa + Esc trả
 * tiêu điểm, biểu mẫu nhận tin (kiểm ở trình duyệt, gửi đúng thân), nút Cài như ứng dụng (hiện khi có `beforeinstallprompt`, ẩn khi
 * đã cài), điện thoại dọc không cuộn ngang.
 *   npm run dev   # cổng 3010
 *   CHROME=~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome node tools/thu/dot-g2.mjs
 * Trang giới thiệu không có WebGL - chạy nhanh. Tuyến /api/dang-ky-phat-hanh được chặn ở trình duyệt (Worker kiểm ở vitest).
 */
import { br, GOC, ANH, kiem, chay } from './chung.mjs';

let loiTrang = 0;
const mo = async ({ khung = { width: 1280, height: 800 }, duong = '/', truoc = null, camUng = false } = {}) => {
  const ctx = await br.newContext({ viewport: khung, hasTouch: camUng, isMobile: camUng });
  if (truoc) await ctx.addInitScript(truoc);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => { loiTrang += 1; console.log('  ❌ lỗi JS:', e.message); });
  await p.goto(GOC + duong, { waitUntil: 'load' });
  return p;
};
const chuChao = (p) => p.textContent('h1 .chao');

console.log('Đổi ngôn ngữ tại chỗ');
{
  const p = await mo();
  kiem(/^v\d+\.\d+\.\d+ · build \d{6}\.[0-9a-f]{0,7}$/.test(await p.textContent('#so-ban')), 'chân trang có phiên bản', await p.textContent('#so-ban'));
  await p.evaluate(() => { window.__danhDau = 1; });
  await p.click('#doi-ngon-ngu');
  await p.waitForFunction(() => document.documentElement.lang === 'en');
  const st = await p.evaluate(() => ({ danhDau: window.__danhDau, url: location.pathname + location.search, vao: document.querySelector('#bat-dau').getAttribute('href'), nho: localStorage.getItem('ban-do-3d.ngon-ngu'), td: document.title, nut: document.querySelector('#doi-ngon-ngu').textContent }));
  kiem(st.danhDau === 1, 'không điều hướng (trang không nạp lại)');
  kiem(await chuChao(p) === 'Hello, Explorer!' && st.td.includes('Explore'), 'chữ + tiêu đề sang tiếng Anh', st.td);
  kiem(st.url === '/?lang=en' && st.vao === '/tham-quan.html?lang=en' && st.nho === 'en', 'URL, nút Bắt đầu, lựa chọn đã nhớ', JSON.stringify(st));
  kiem(st.nut === 'Phiên bản tiếng Việt', 'nút đổi về tiếng Việt');
  if (ANH) await p.screenshot({ path: `${ANH}/g2-en-1280.png`, fullPage: true });
  await p.click('#doi-ngon-ngu');
  await p.waitForFunction(() => document.documentElement.lang === 'vi');
  kiem(await chuChao(p) === 'Xin chào Nhà khám phá!' && (await p.getAttribute('#bat-dau', 'href')) === '/tham-quan.html', 'đổi về tiếng Việt trả đúng chữ gốc');
  await p.context().close();
  const q = await mo({ duong: '/?lang=en' });
  await q.waitForFunction(() => document.querySelector('h1 .chao').textContent === 'Hello, Explorer!');
  kiem(true, 'vào bằng ?lang=en ra tiếng Anh ngay');
  await q.context().close();
}

console.log('Thẻ Điều khiển');
{
  const p = await mo();
  const hien = () => p.evaluate(() => [...document.querySelectorAll('.bang-dk')].filter((b) => !b.hidden).map((b) => b.id).join());
  kiem(await hien() === 'dk-may', 'máy tính mở sẵn thẻ Máy tính');
  await p.click('#dk-the-tc');
  kiem(await hien() === 'dk-tc', 'bấm Tay cầm');
  await p.keyboard.press('ArrowLeft');
  kiem(await hien() === 'dk-dt' && await p.evaluate(() => document.activeElement.id) === 'dk-the-dt', 'mũi tên trái chuyển thẻ + tiêu điểm');
  await p.context().close();
}

console.log('Nền tảng khóa + biểu mẫu');
{
  const p = await mo();
  const gui = [];
  await p.route('**/api/dang-ky-phat-hanh', (r) => { gui.push(JSON.parse(r.request().postData())); r.fulfill({ status: 202, contentType: 'application/json', body: '{"status":"success","data":{"daNhan":true}}' }); });
  await p.click('[data-nen-tang="steam"]');
  kiem(await p.evaluate(() => document.querySelector('#hop-nen-tang').open) && await p.textContent('#hnt-ten') === 'Steam', 'hộp "đang nỗ lực" đúng nền tảng');
  if (ANH) await p.screenshot({ path: `${ANH}/g2-hop-nen-tang.png` });
  await p.keyboard.press('Escape');
  kiem(await p.evaluate(() => !document.querySelector('#hop-nen-tang').open && document.activeElement.dataset.nenTang === 'steam'), 'Esc đóng + trả tiêu điểm về nút');
  await p.click('[data-nen-tang="steam"]');
  await p.click('#hnt-dang-ky');
  kiem(await p.evaluate(() => document.querySelector('#hop-dang-ky').open && !document.querySelector('#hop-nen-tang').open && document.querySelector('input[value="steam"]').checked), 'mở biểu mẫu, chọn sẵn Steam');
  await p.click('#dk-gui');
  await p.waitForFunction(() => document.querySelector('#dk-tt').textContent !== '');
  kiem(gui.length === 0 && (await p.textContent('#dk-tt')).includes('Email'), 'thiếu email: báo lỗi, không gửi', await p.textContent('#dk-tt'));
  await p.fill('input[name="email"]', 'Nguoi.Choi@Example.vn');
  await p.fill('input[name="ten"]', 'Người chơi');
  await p.check('input[value="linux"]');
  await p.click('#dk-gui');
  await p.waitForFunction(() => document.querySelector('#dk-tt').textContent.includes('đồng ý'), null, { timeout: 5000 }).catch(() => null);
  kiem(gui.length === 0 && (await p.textContent('#dk-tt')).includes('đồng ý'), 'chưa đồng ý: báo lỗi, không gửi');
  await p.check('input[name="dongY"]');
  if (ANH) await p.screenshot({ path: `${ANH}/g2-bieu-mau.png` });
  await p.click('#dk-gui');
  await p.waitForFunction(() => document.querySelector('#dk-tt').classList.contains('tot'));
  const b = gui[0] ?? {};
  kiem(gui.length === 1 && b.email === 'Nguoi.Choi@Example.vn' && b.nenTang.join() === 'linux,steam' && b.dongY === true && b.web === '' && b.ngonNgu === 'vi', 'gửi đúng thân', JSON.stringify(b));
  kiem(await p.inputValue('input[name="email"]') === '', 'gửi xong thì xóa ô');
  await p.context().close();
}

console.log('Cài như ứng dụng');
{
  const gia = () => { window.__gia = () => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.__daHoi = 1; }; e.userChoice = Promise.resolve({ outcome: 'dismissed' }); dispatchEvent(e); }; };
  const p = await mo({ truoc: gia });
  kiem(await p.isHidden('#o-cai'), 'mặc định ẩn (trình duyệt không hỗ trợ cài)');
  await p.evaluate(() => window.__gia());
  kiem(await p.isVisible('#o-cai'), 'hiện khi có beforeinstallprompt');
  await p.click('#cai-pwa');
  kiem(await p.evaluate(() => window.__daHoi === 1), 'bấm gọi hộp cài của trình duyệt');
  await p.context().close();
  const q = await mo({ truoc: () => { const goc = window.matchMedia.bind(window); window.matchMedia = (m) => (m.includes('display-mode') ? { matches: true, media: m, addEventListener() {}, removeEventListener() {} } : goc(m)); } });
  await q.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => {}; e.userChoice = Promise.resolve({ outcome: 'dismissed' }); dispatchEvent(e); });
  kiem(await q.isHidden('#o-cai'), 'đã cài (display-mode standalone / fullscreen) thì ẩn');
  await q.context().close();
}

console.log('Điện thoại dọc');
{
  const p = await mo({ khung: { width: 390, height: 844 }, camUng: true });
  const st = await p.evaluate(() => ({ rong: document.documentElement.scrollWidth, khung: innerWidth, the: [...document.querySelectorAll('.bang-dk')].find((b) => !b.hidden).id }));
  kiem(st.rong <= st.khung, 'không cuộn ngang', `${st.rong} / ${st.khung}`);
  kiem(st.the === 'dk-dt', 'màn cảm ứng mở sẵn thẻ Điện thoại');
  if (ANH) await p.screenshot({ path: `${ANH}/g2-390.png`, fullPage: true });
  await p.context().close();
}

kiem(loiTrang === 0, 'không lỗi JS trên trang');
await chay({});
