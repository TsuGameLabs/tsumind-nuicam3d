/**
 * THỬ NHÚNG TRÊN BẢN PAGES THẬT (CSP / frame-ancestors chỉ có ở Pages - máy dev không có). Trang chủ GIẢ mang đúng nguồn
 * studio GOC_STUDIO (Playwright route trả HTML) nhúng `${NHUNG}/nhung`; nguồn lạ https://la.example phải bị chặn (không khách nhúng ngoài).
 *   NHUNG=https://<id>.<du-an-game>.pages.dev CHROME=... node tools/thu/nhung-that.mjs      (mặc định NHUNG=https://ban-do-3d.tsudev.com)
 */
import { GOC_STUDIO } from '../../src/loi/ten-mien.ts';
import { br, chay, kiem, ANH } from './chung.mjs';

const NHUNG = process.env.NHUNG ?? 'https://ban-do-3d.tsudev.com';
// Trang chủ GIẢ (studio) nói chuyện thẳng bằng postMessage v1 (src/loi/nhung.ts) - không còn SDK bên nhúng từ 12/11/2026.
const chu = (goc) => `<!doctype html><html lang="vi"><meta charset="utf-8"><body style="margin:0">
<iframe id="bd" title="Bản đồ" allow="fullscreen" style="width:1000px;height:560px;border:0" src="${goc}/nhung"></iframe>
<script type="module">
const GOC = ${JSON.stringify(goc)}, f = document.getElementById('bd'), cho = new Map();
let id = 0, san = false;
const gui = (lenh, them = {}) => new Promise((xong, hong) => { id += 1; cho.set(id, { xong, hong }); f.contentWindow.postMessage({ kenh: 'ban-do-xa', v: 1, id, lenh, ...them }, GOC); });
window.__chu = { su: [], bd: {
  toMau: (giaTri, thang) => gui('toMau', { giaTri, thang: { mau: ['#fde7e1', '#b9381c'], ...thang } }),
  chonAp: (ma) => gui('chonAp', { ma }), datCheDo: (cheDo) => gui('datCheDo', { cheDo }), chupAnh: () => gui('chupAnh'),
} };
addEventListener('message', (e) => {
  const d = e.data;
  if (e.origin !== GOC || e.source !== f.contentWindow || !d || d.kenh !== 'ban-do-xa' || d.v !== 1) return;
  if (d.su === 'traLoi') { const c = cho.get(d.id); cho.delete(d.id); if (c) (d.ok ? c.xong(d.duLieu) : c.hong(new Error(d.loi))); return; }
  if (d.su === 'sanSang') { if (san) return; san = true; }
  window.__chu.su.push(d);
});
const chao = () => { if (!san) f.contentWindow.postMessage({ kenh: 'ban-do-xa', v: 1, lenh: 'chao' }, GOC); };
f.addEventListener('load', chao); setInterval(chao, 1500);
</script></body></html>`;

const moTrang = async (nguon) => {
  const ctx = await br.newContext({ viewport: { width: 1040, height: 600 } });
  const p = await ctx.newPage();
  await p.route(`${nguon}/**`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: chu(NHUNG) }));
  const loiCsp = [];
  p.on('console', (m) => { if (/Content Security Policy|frame-ancestors|Refused to/i.test(m.text())) loiCsp.push(m.text()); });
  await p.goto(`${nguon}/bang/dat-dai`);
  return { ctx, p, loiCsp };
};

await chay({
  'dung-nguon': async () => {
    const { ctx, p, loiCsp } = await moTrang(GOC_STUDIO);
    const ok = await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 }).then(() => true, () => false);
    kiem(ok, `${GOC_STUDIO} nhúng được ${NHUNG}/nhung (sanSang)`);
    if (ok) {
      const ss = await p.evaluate(() => window.__chu.su.find((x) => x.su === 'sanSang'));
      kiem(ss.dsAp.length === 7, 'đủ 7 ấp qua API thật', ss.trangThaiRanh);
      await p.evaluate(() => window.__chu.bd.toMau({ 'an-hoa': 12, 'an-loi': 3 }, { tieuDe: 'Thử' }));
      await p.evaluate(() => window.__chu.bd.chonAp('vo-dau'));
      const f = p.frames().find((x) => x.url().includes('/nhung'));
      kiem(await f.getAttribute('#khung', 'data-chon') === 'vo-dau', 'lệnh postMessage qua khác nguồn thật');
      kiem((await f.locator('#dau-tam, .ghi-cong').count()) === 0, 'khung sạch (không dải TẠM / ghi nguồn)');
      // N2: 2D MapLibre dưới CSP THẬT - worker cùng nguồn chạy (có ô vector đã giải mã -> nhãn nền), ô OpenFreeMap qua connect-src.
      kiem(await f.getAttribute('#khung', 'data-che-do') === '2d' && (await f.locator('#lop-2d .maplibregl-canvas').count()) === 1, 'mở mặc định 2D (MapLibre)');
      const o = await f.waitForFunction(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('tiles.openfreemap.org')).length >= 3, null, { timeout: 120000 }).then(() => true, () => false);
      kiem(o, 'tải kiểu + ô nền OpenFreeMap qua CSP thật');
      kiem(await f.evaluate(() => performance.getEntriesByType('resource').some((e) => /maplibre-gl-worker-.*\.js/.test(e.name))), 'worker MapLibre (tệp cùng nguồn) được nạp');
      const anh2 = await p.evaluate(() => window.__chu.bd.chupAnh());
      kiem(anh2.startsWith('data:image/png;base64,') && anh2.length > 20000, '2D vẽ được + chụp ảnh (canvas không bị "bẩn" nguồn khác)', `${anh2.length} ký tự`);
      await p.evaluate(() => window.__chu.bd.datCheDo('3d'));
      await f.waitForFunction(() => document.getElementById('khung').dataset.theGioi !== undefined, null, { timeout: 300000 }).catch(() => null);
      kiem(await f.getAttribute('#khung', 'data-che-do') === '3d', 'chuyển 3D (nạp trễ) dưới CSP thật');
      // N3: lớp thế giới tĩnh nạp .glb (Meshopt = WebAssembly, ảnh chất liệu qua blob:) dưới CSP thật.
      await f.waitForFunction(() => document.getElementById('khung').dataset.tinh, null, { timeout: 400000 }).catch(() => null);
      const tinh = await f.getAttribute('#khung', 'data-tinh');
      kiem(/cong-trinh=[1-9]/.test(tinh ?? ''), '3D: nhà / công trình / cây của studio dựng được dưới CSP thật', tinh);
      const tg = await f.getAttribute('#khung', 'data-the-gioi');
      kiem(tg !== null, 'khung đọc gói thế giới World Editor đã xuất bản', tg || '(chưa xuất bản gói nào)');
      // P4: thả nhân vật -> khung chơi CON `/nhung-choi` lồng trong `/nhung` lồng trong trang chủ: frame-ancestors xét MỌI tổ tiên,
      // Rapier (wasm) + Meshopt dưới CSP thật của /nhung-choi.
      await f.click('#nut-tha');
      const hopBd = await p.locator('#bd').boundingBox();
      await p.mouse.click(hopBd.x + hopBd.width * 0.45, hopBd.y + hopBd.height * 0.55);
      let con = null;
      for (let i = 0; i < 120 && !con; i += 1) { con = f.childFrames().find((x) => x.url().includes('/nhung-choi')) ?? null; if (!con) await p.waitForTimeout(500); }
      await con?.waitForFunction(() => window.__daVao, null, { timeout: 600000 }).catch(() => null);
      const vao = con ? await con.evaluate(() => window.__daVao ?? null).catch(() => null) : null;
      kiem(!!vao, 'P4: trò chơi trong khung con /nhung-choi chạy dưới CSP thật (3 tầng khung), nhân vật vào điểm đã chọn', JSON.stringify(vao));
      if (con) { await con.click('#ve-ban-do').catch(() => null); await f.waitForFunction(() => !document.querySelector('iframe.khung-choi'), null, { timeout: 30000 }).catch(() => null); }
      kiem((await f.locator('iframe.khung-choi').count()) === 0, 'P4: "Về bản đồ" gỡ khung chơi');
      // Bỏ qua script NỘI TUYẾN do Cloudflare tự chèn ở tên miền thật (phát hiện bot `__CF$cv$`, không có ở *.pages.dev): trang của mình
      // không có script nội tuyến nào, CSP chặn nó là đúng ý.
      const viPham = loiCsp.filter((m) => !/Executing inline script/.test(m) && !/frame-ancestors/.test(m));
      kiem(viPham.length === 0, 'không vi phạm CSP nào (trừ script Cloudflare chèn)', viPham[0]?.slice(0, 160));
      if (ANH) await p.screenshot({ path: `${ANH}/nhung-that.png` });
    }
    await ctx.close();
  },
  'nguon-la': async () => {
    const { ctx, p, loiCsp } = await moTrang('https://la.example');
    const ok = await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 25000 }).then(() => true, () => false);
    kiem(!ok, 'nguồn lạ https://la.example KHÔNG nhúng được (frame-ancestors)', loiCsp[0]?.slice(0, 120));
    await ctx.close();
  },
});
