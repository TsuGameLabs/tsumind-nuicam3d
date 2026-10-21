/**
 * THỬ NHÚNG TRÊN BẢN PAGES THẬT (CSP / frame-ancestors chỉ có ở Pages - máy dev không có). Trang chủ GIẢ mang đúng nguồn
 * https://trungtamdieuhanh.xanuicam.vn (Playwright route trả HTML) nhúng `${NHUNG}/nhung`; nguồn lạ https://la.example phải bị chặn.
 *   NHUNG=https://<id>.ubnd-3d.pages.dev CHROME=... node tools/thu/nhung-that.mjs      (mặc định NHUNG=https://3d.xanuicam.vn)
 */
import { readFileSync } from 'node:fs';
import { transformSync } from 'esbuild';
import { br, chay, kiem, ANH } from './chung.mjs';

const NHUNG = process.env.NHUNG ?? 'https://3d.xanuicam.vn';
const sdk = transformSync(readFileSync(new URL('../../sdk/ban-do-xa.ts', import.meta.url), 'utf8'), { loader: 'ts', format: 'esm' }).code;
const chu = (goc) => `<!doctype html><html lang="vi"><meta charset="utf-8"><body style="margin:0">
<iframe id="bd" title="Bản đồ" allow="fullscreen" style="width:1000px;height:560px;border:0"></iframe>
<script type="module">
${sdk.replace(/^export /gm, '')}
const f = document.getElementById('bd');
f.src = urlNhung({ goc: ${JSON.stringify(goc)} });
const bd = taoBanDoXa(f, ${JSON.stringify(goc)}, 120000);
window.__chu = { bd, su: [] };
for (const su of ['sanSang', 'chonAp', 'loi']) bd.on(su, (e) => window.__chu.su.push({ su, ...e }));
</script></body></html>`;

const moTrang = async (nguon) => {
  const ctx = await br.newContext({ viewport: { width: 1040, height: 600 } });
  const p = await ctx.newPage();
  await p.route(`${nguon}/**`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: chu(NHUNG) }));
  const loiCsp = [];
  p.on('console', (m) => { if (/frame-ancestors|Refused to frame/i.test(m.text())) loiCsp.push(m.text()); });
  await p.goto(`${nguon}/bang/dat-dai`);
  return { ctx, p, loiCsp };
};

await chay({
  'dung-nguon': async () => {
    const { ctx, p } = await moTrang('https://trungtamdieuhanh.xanuicam.vn');
    const ok = await p.waitForFunction(() => window.__chu?.su.some((x) => x.su === 'sanSang'), null, { timeout: 300000 }).then(() => true, () => false);
    kiem(ok, `trungtamdieuhanh.xanuicam.vn nhúng được ${NHUNG}/nhung (sanSang)`);
    if (ok) {
      const ss = await p.evaluate(() => window.__chu.su.find((x) => x.su === 'sanSang'));
      kiem(ss.dsAp.length === 7, 'đủ 7 ấp qua API thật', ss.trangThaiRanh);
      await p.evaluate(() => window.__chu.bd.toMau({ 'Ấp An Hòa': 12, 'An Lợi': 3 }, { tieuDe: 'Thử' }));
      await p.evaluate(() => window.__chu.bd.chonAp('Ấp Vồ Đầu'));
      const f = p.frames().find((x) => x.url().includes('/nhung'));
      kiem(await f.getAttribute('#khung', 'data-chon') === 'vo-dau', 'lệnh SDK qua khác nguồn thật');
      kiem((await f.locator('#dau-tam, .ghi-cong').count()) === 0, 'khung sạch (không dải TẠM / ghi nguồn)');
      const tg = await f.getAttribute('#khung', 'data-the-gioi');
      kiem(tg !== null, 'khung đọc gói thế giới World Editor đã xuất bản', tg || '(chưa xuất bản gói nào)');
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
