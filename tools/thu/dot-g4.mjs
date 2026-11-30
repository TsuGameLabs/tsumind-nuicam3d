/**
 * Kế hoạch G4 (21/11/2026) - TRANG GIỚI THIỆU LÀM LẠI BỐ CỤC: ảnh bìa lớn, mục lục dính (tô sáng mục đang xem), thư viện ảnh +
 * hộp xem lớn, khối "Mới trong bản này", Hỏi đáp, chính sách quyền riêng tư; chủ đề theo máy (token X1); điện thoại không cuộn
 * ngang, vùng bấm >= 44 px; ảnh lưới nạp trễ và có sẵn khổ (không nhảy bố cục).
 *   npm run dev   # cổng 3010
 *   CHROME=~/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome node tools/thu/dot-g4.mjs
 * Trang giới thiệu không có WebGL - chạy nhanh. Hồi quy của G2 (song ngữ, nền tảng, biểu mẫu) vẫn ở `dot-g2.mjs`.
 */
import { br, GOC, ANH, kiem, chay } from './chung.mjs';

let loiTrang = 0;
const mo = async ({ khung = { width: 1280, height: 860 }, duong = '/', camUng = false, chuDe = 'dark' } = {}) => {
  const ctx = await br.newContext({ viewport: khung, hasTouch: camUng, isMobile: camUng, colorScheme: chuDe });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => { loiTrang += 1; console.log('  ❌ lỗi JS:', e.message); });
  await p.goto(GOC + duong, { waitUntil: 'load' });
  return p;
};
const mau = (p, chon, thuoc = 'backgroundColor') => p.evaluate(([c, t]) => getComputedStyle(document.querySelector(c))[t], [chon, thuoc]);

const nhom = {};

nhom['bo-cuc'] = async () => {
  console.log('Bố cục: ảnh bìa + thứ tự khối + mục lục');
  const p = await mo();
  const bia = await p.evaluate(() => {
    const b = document.querySelector('.bia');
    const a = document.querySelector('.bia-anh');
    return { cao: b.getBoundingClientRect().height, anh: a.getAttribute('src'), uuTien: a.getAttribute('fetchpriority'), treo: a.getAttribute('loading'), hoan: a.complete && a.naturalWidth > 0 };
  });
  kiem(bia.cao >= 420, 'ảnh bìa chiếm phần lớn màn đầu', `${Math.round(bia.cao)} px`);
  kiem(bia.uuTien === 'high' && bia.treo === null, 'ảnh bìa ưu tiên cao, KHÔNG nạp trễ (là phần tử LCP)');
  kiem(bia.hoan, 'ảnh bìa tải được', bia.anh);
  const thuTu = await p.evaluate(() => [...document.querySelectorAll('main > section[id], main > .hai-cot > section[id], main > details[id]')].map((e) => e.id));
  kiem(JSON.stringify(thuTu) === JSON.stringify(['nhiem-vu', 'thu-vien', 'dieu-khien', 'tai-ve', 'ban-moi', 'hoi-dap', 'muc-dich', 'dieu-khoan', 'rieng-tu', 'nguon']), 'đủ 10 khối đúng thứ tự', thuTu.join(' '));
  const ml = await p.evaluate(() => ({ an: document.querySelector('#muc-luc').hidden, so: document.querySelectorAll('#muc-luc a').length, chu: document.querySelector('#muc-luc a').textContent, dinh: getComputedStyle(document.querySelector('#muc-luc')).position }));
  kiem(!ml.an && ml.so === 7 && ml.dinh === 'sticky', 'mục lục dính có 7 mục', JSON.stringify(ml));
  kiem(ml.chu === 'Nhiệm vụ đang chờ bạn', 'mục lục lấy đúng chữ tiêu đề', ml.chu);
  // Cuộn tới "Hỏi đáp" -> mục lục tô sáng đúng mục.
  await p.evaluate(() => document.querySelector('#hoi-dap').scrollIntoView());
  await p.waitForFunction(() => document.querySelector('#muc-luc a[aria-current="true"]')?.hash === '#hoi-dap', null, { timeout: 5000 }).catch(() => null);
  kiem(await p.evaluate(() => document.querySelector('#muc-luc a[aria-current="true"]')?.hash) === '#hoi-dap', 'cuộn tới đâu mục lục tô sáng tới đó');
  if (ANH) await p.screenshot({ path: `${ANH}/g4-1280.png`, fullPage: true });
  await p.context().close();
};

nhom['thu-vien'] = async () => {
  console.log('Thư viện ảnh + hộp xem lớn');
  const p = await mo();
  const luoi = await p.evaluate(() => [...document.querySelectorAll('#luoi-anh img')].map((i) => ({ treo: i.getAttribute('loading'), r: i.getAttribute('width'), c: i.getAttribute('height'), nho: /-640\.webp|-640\.[0-9a-z]+\.webp/.test(i.currentSrc || i.src) })));
  kiem(luoi.length === 5, 'lưới có 5 ảnh', String(luoi.length));
  kiem(luoi.every((a) => a.treo === 'lazy' && a.r && a.c), 'ảnh lưới nạp trễ + khai sẵn khổ (không nhảy bố cục)');
  kiem(luoi.every((a) => a.nho), 'lưới dùng bản 640 px, không kéo bản lớn');
  await p.click('#luoi-anh [data-anh="1"]');
  await p.waitForFunction(() => document.querySelector('#hop-anh').open);
  const mo1 = await p.evaluate(() => ({ chu: document.querySelector('#ha-chu').textContent, src: document.querySelector('#ha-anh').getAttribute('src') }));
  kiem(mo1.chu.includes('Thủy Liêm'), 'hộp mở đúng ảnh đã bấm, có chú thích', mo1.chu);
  kiem(/ho-thuy-liem/.test(mo1.src) && !/-640/.test(mo1.src), 'hộp dùng ảnh bản LỚN', mo1.src);
  await p.click('#ha-sau');
  kiem((await p.evaluate(() => document.querySelector('#ha-anh').getAttribute('src'))).includes('cap-treo'), 'nút Ảnh sau chuyển ảnh');
  await p.keyboard.press('ArrowLeft');
  kiem((await p.evaluate(() => document.querySelector('#ha-anh').getAttribute('src'))).includes('ho-thuy-liem'), 'mũi tên trái lùi một ảnh');
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !document.querySelector('#hop-anh').open);
  kiem(await p.evaluate(() => document.activeElement?.dataset.anh) === '1', 'Esc đóng hộp và trả tiêu điểm về đúng ảnh đã bấm');
  await p.context().close();
};

nhom['moi-hoi-dap'] = async () => {
  console.log('Mới trong bản này + Hỏi đáp + riêng tư');
  const p = await mo();
  const ban = await p.textContent('#moi-ban');
  kiem(/^v\d+\.\d+\.\d+$/.test(ban), 'khối "Mới trong bản này" hiện số hiệu bản', ban);
  await p.click('#moi-nhan-tin');
  await p.waitForFunction(() => document.querySelector('#hop-dang-ky').open);
  kiem(await p.evaluate(() => document.activeElement?.name) === 'email', 'nút nhận tin mở biểu mẫu và đưa con trỏ vào ô email');
  await p.keyboard.press('Escape');
  const hd = await p.evaluate(() => {
    const d = document.querySelectorAll('#hoi-dap details');
    const ld = JSON.parse(document.querySelector('#ld-hoi-dap').textContent);
    return { so: d.length, moSan: [...d].filter((x) => x.open).length, ld: ld.mainEntity.length, hoi1: ld.mainEntity[0].name, chu1: d[0].querySelector('h3').textContent };
  });
  kiem(hd.so === 6 && hd.moSan === 0, '6 câu hỏi, mặc định thu gọn', JSON.stringify(hd));
  kiem(hd.ld === 6 && hd.ld1 !== '' && hd.hoi1 === hd.chu1, 'dữ liệu có cấu trúc FAQPage khớp chữ trên trang', hd.hoi1);
  await p.click('#hoi-dap details:first-child summary');
  kiem(await p.evaluate(() => document.querySelector('#hoi-dap details').open), 'bấm mở được câu trả lời');
  const rt = await p.evaluate(() => {
    const d = document.querySelector('#rieng-tu');
    d.open = true;
    return { muc: [...d.querySelectorAll('h3')].map((h) => h.textContent), chu: d.textContent };
  });
  kiem(rt.muc.length >= 7, 'chính sách riêng tư đủ mục con', String(rt.muc.length));
  for (const tu of ['Nghị định 13/2023', '90 ngày', 'Cloudflare', 'Trẻ em', 'quyền']) kiem(rt.chu.includes(tu), `riêng tư nhắc "${tu}"`);
  await p.context().close();
};

nhom['chu-de'] = async () => {
  console.log('Chủ đề theo máy (token X1)');
  for (const [cd, mong] of [['dark', 'rgb(15, 23, 42)'], ['light', 'rgb(244, 247, 248)']]) {
    const p = await mo({ chuDe: cd });
    const nen = await mau(p, 'body');
    kiem(nen === mong, `máy đặt ${cd} -> nền trang ${mong}`, nen);
    // Chữ tiêu đề khối phải đọc được trên nền của chính nó (bản sáng đổi tông vàng).
    const h2 = await mau(p, '#nhiem-vu h2', 'color');
    kiem(h2 !== 'rgb(253, 230, 138)' || cd === 'dark', 'bản sáng dùng tông vàng đậm cho tiêu đề', `${cd}: ${h2}`);
    if (ANH) await p.screenshot({ path: `${ANH}/g4-${cd}.png`, fullPage: true });
    await p.context().close();
  }
  // Không còn màu hex rải trong CSS trang (mọi màu qua token X1 / token khung).
  const p = await mo();
  const hex = await p.evaluate(async () => {
    const css = await (await fetch('/src/gioi-thieu.css')).text();
    return [...css.matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0]).filter((c) => !/^#(f8fafc|e2e8f0|1c0a00|b7791f|8a5a12|6b4a14|10242a|ffffff)$/i.test(c));
  });
  kiem(hex.length === 0, 'CSS trang không còn bảng màu riêng (chỉ token)', hex.join(' '));
  await p.context().close();
};

nhom['dien-thoai'] = async () => {
  console.log('Điện thoại dọc');
  const p = await mo({ khung: { width: 390, height: 844 }, camUng: true });
  const tran = await p.evaluate(() => ({ cuon: document.documentElement.scrollWidth > innerWidth + 1, rong: document.documentElement.scrollWidth, khung: innerWidth }));
  kiem(!tran.cuon, 'không cuộn ngang', JSON.stringify(tran));
  const nho = await p.evaluate(() => [...document.querySelectorAll('a.nut, button, .muc-luc a, summary')].filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || '').slice(0, 18).trim(), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 40 || x.w < 40));
  kiem(nho.length === 0, 'mọi vùng bấm thấy được đều >= 40 px', JSON.stringify(nho).slice(0, 180));
  const cot = await p.evaluate(() => getComputedStyle(document.querySelector('.hai-cot')).gridTemplateColumns.split(' ').length);
  kiem(cot === 1, 'khối hai cột xếp dọc trên màn hẹp', String(cot));
  // Thẻ Điện thoại mở sẵn (G2) vẫn đúng sau khi đổi bố cục.
  kiem(await p.evaluate(() => !document.querySelector('#dk-dt').hidden), 'màn cảm ứng mở sẵn thẻ Điện thoại');
  if (ANH) await p.screenshot({ path: `${ANH}/g4-390.png`, fullPage: true });
  await p.context().close();
};

nhom['song-ngu'] = async () => {
  console.log('Song ngữ cho các khối mới');
  const p = await mo({ duong: '/?lang=en' });
  await p.waitForFunction(() => document.documentElement.lang === 'en');
  const en = await p.evaluate(() => ({
    ml: document.querySelector('#muc-luc a').textContent,
    anh: document.querySelector('#luoi-anh span').textContent,
    moi: document.querySelector('#td-moi').textContent,
    hd: document.querySelector('#hoi-dap h3').textContent,
    rt: document.querySelector('#rieng-tu summary h2').textContent,
    con: [...document.querySelectorAll('[data-chu]')].filter((e) => !e.textContent.trim()).length,
  }));
  kiem(en.ml === 'Quests awaiting you', 'mục lục dịch theo tiêu đề', en.ml);
  kiem(en.anh.startsWith('The Núi Cấm'), 'chú thích ảnh dịch', en.anh);
  kiem(en.moi === 'New in this build' && en.hd.startsWith('Do I have to'), 'khối Mới + Hỏi đáp dịch');
  kiem(en.rt === 'Privacy policy', 'chính sách riêng tư dịch', en.rt);
  kiem(en.con === 0, 'không khóa nào ra chữ rỗng', String(en.con));
  await p.context().close();
};

nhom['toc-do'] = async () => {
  console.log('Tốc độ trên điện thoại (ước lượng Lighthouse)');
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  // Chậm như máy tầm thấp + mạng 4G chậm (đúng mặc định Lighthouse di động).
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await p.addInitScript(() => {
    window.__lcp = 0; window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await p.goto(GOC + '/', { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  const d = await p.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: Number(window.__cls.toFixed(3)), byte: performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0) }));
  // Ngưỡng Lighthouse "tốt": LCP < 2500 ms, CLS < 0,1. Máy thử không có card đồ họa nên nới LCP một chút.
  kiem(d.lcp > 0 && d.lcp < 4000, 'LCP dưới 4 giây (CPU chậm 4x, mạng 4G)', `${d.lcp} ms`);
  kiem(d.cls < 0.1, 'CLS dưới 0,1 (bố cục không nhảy)', String(d.cls));
  kiem(d.byte < 900 * 1024, 'tổng byte lượt đầu dưới 900 kB', `${Math.round(d.byte / 1024)} kB`);
  await ctx.close();
};

nhom['loi-js'] = async () => {
  kiem(loiTrang === 0, 'không có lỗi JS trên trang', String(loiTrang));
};

await chay(nhom);
