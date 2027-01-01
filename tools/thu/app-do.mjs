// ĐO CPU CỦA BẢN APP (01/01/2027, phiếu LO-0130): tác vụ dài lúc tải + hồ sơ CPU của mã JavaScript khi chạy bộ dưới mưa. Máy không
// card đồ họa nên thời gian VẼ ở đây vô nghĩa; phần JavaScript (vật lý, dựng lớp, ghi DOM) thì so trước / sau được.
//   npm run build:app && CHROME=<chrome> node tools/thu/app-do.mjs            # GOI=<thư mục> để đo bản khác
import { phucVu, vaoCanh } from './phuc-vu-app.mjs';

const { goc, tb, dong } = await phucVu();
try {
  const tr = await tb.newPage({ viewport: { width: 640, height: 288 }, hasTouch: true, isMobile: true });
  await tr.addInitScript(() => {
    localStorage.setItem('ban-do-3d.da-xem-huong-dan', '1');
    localStorage.setItem('ban-do-3d.nhan-vat', '{"gioiTinh":"nu"}');
    window.TsuApp = { thoat() {}, luuTep() {} };
    window.__dai = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__dai.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true });
  });
  const cdp = await tr.context().newCDPSession(tr);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
  await cdp.send('Profiler.start');
  const t0 = Date.now();
  await tr.goto(goc);
  await vaoCanh(tr);
  const dai = await tr.evaluate(() => window.__dai);
  console.log(`vào cảnh: ${((Date.now() - t0) / 1000).toFixed(1)} s; tác vụ dài nhất lúc tải (ms):`, dai.sort((a, b) => b - a).slice(0, 8).join(', '));
  // Lúc tải: thời gian GỒM CẢ hàm con (mỗi hàm một lần trên một ngăn xếp) - chỉ ra khối nào chiếm luồng chính.
  const tai = (await cdp.send('Profiler.stop')).profile;
  const nut = new Map(tai.nodes.map((n) => [n.id, n]));
  const cha = new Map();
  for (const n of tai.nodes) for (const c of n.children ?? []) cha.set(c, n.id);
  const gom = new Map();
  tai.samples.forEach((id, i) => {
    const da = new Set();
    for (let n = id; n !== undefined; n = cha.get(n)) {
      const c = nut.get(n).callFrame;
      const k = `${c.functionName || '(vô danh)'} ${c.url.split('/').pop()}:${c.lineNumber}:${c.columnNumber}`;
      if (!da.has(k)) { da.add(k); gom.set(k, (gom.get(k) ?? 0) + tai.timeDeltas[i] / 1000); }
    }
  });
  console.log('ms lúc tải, gồm cả hàm con:');
  const xep = Array.from(gom).sort((a, b) => b[1] - a[1]).slice(0, Number(process.env.SO_HAM ?? 45));
  for (const [k, v] of xep) console.log(`  ${v.toFixed(0).padStart(8)}  ${k}`);
  await tr.evaluate(() => { const c = document.querySelector('#thoi-tiet'); if (c) { c.value = 'mua'; c.dispatchEvent(new Event('change')); } });
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  await tr.keyboard.down('KeyW');
  const g0 = await tr.evaluate(() => { window.__k = 0; const f = () => { window.__k += 1; requestAnimationFrame(f); }; f(); return window.__tg; });
  await cdp.send('Profiler.start');
  await tr.waitForTimeout(Number(process.env.GIAY ?? 60) * 1000);
  const { profile } = await cdp.send('Profiler.stop');
  await tr.keyboard.up('KeyW');
  const [khung, g1] = await tr.evaluate(() => [window.__k, window.__tg]);
  const rieng = new Map();
  const doi = new Map(profile.nodes.map((n) => [n.id, n]));
  profile.samples.forEach((id, i) => {
    const c = doi.get(id).callFrame;
    const k = `${c.functionName || '(vô danh)'} ${c.url.split('/').pop()}:${c.lineNumber}:${c.columnNumber}`;
    rieng.set(k, (rieng.get(k) ?? 0) + profile.timeDeltas[i] / 1000);
  });
  console.log(`${khung} khung, ${(g1 - g0).toFixed(1)} giây trò chơi; ms CPU / khung theo hàm:`);
  for (const [k, v] of [...rieng].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`  ${(v / khung).toFixed(2).padStart(8)}  ${k}`);
} finally { await dong(); }
