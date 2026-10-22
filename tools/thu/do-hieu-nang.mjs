/**
 * ĐO HIỆU NĂNG / KPI (đợt 3 Phase 17; mở rộng kế hoạch O phase O1 ngày 22/10/2026 - baseline, đo lại ở O4 / O6 / O8).
 * KHÔNG phải phép thử đạt / hỏng mà in bảng (và `--json <tệp>`). Đo trên BẢN BUILD, không trên máy dev (Vite dev phục vụ hàng trăm
 * module rời - byte / thời gian vô nghĩa):
 *   npm run build && npx vite preview --port 3010                      # cửa sổ khác; nhóm `tro-choi`
 *   npm run build:studio && npx vite preview --config vite.studio.config.ts --outDir dist-studio --port 3011   # nhóm `studio`
 *   CHROME=... node tools/thu/do-hieu-nang.mjs [tro-choi] [studio] [--json <tệp>]
 * Mỗi mức (Thấp / Vừa / Cao) x ba chỗ (trụ sở UBND - đông công trình / người / xe; giữa ruộng; ga cáp treo Lâm Viên) + studio:
 *  - BYTE: mọi phản hồi mạng (CDP), quy ra byte QUA DÂY như Cloudflare Pages theo tệp trong dist (`nen-cloudflare.mjs`; preview không nén). "Đầu" = tới mốc
 *    TƯƠNG TÁC ĐƯỢC (vòng lặp trò chơi ghi số đo đầu tiên `__do`), "toàn cảnh" = sau 4 giây trò chơi + mạng lặng 6 giây.
 *  - Mạng 4G của TTI = `giayTaiMang` (byte đầu, hồ sơ 4G) - phần CPU chỉ đo được ở máy thật.
 *  - Lượt vẽ / tam giác (`renderer.info`), bộ nhớ GPU ước (`src/loi/bo-nho-gpu.ts`, duyệt cảnh: bộ đệm + kết cấu + bóng + khung vẽ).
 * Tắt TẢI NGẦM gói offline (chỉ chạy khi Wi-Fi - người dùng di động không có) và nhiều người chơi (không mở wss tới production).
 * ⚠️ Chromium không đầu dựng hình bằng PHẦN MỀM - khung/giây và mốc thời gian ở đây không đại diện cho máy thật.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { transform } from 'esbuild';
import { br, GOC } from './chung.mjs';
import { byteCloudflare } from '../kiem-tra/nen-cloudflare.mjs';

const GOC_STUDIO = process.env.GOC_STUDIO ?? 'http://localhost:3011';
const thamSo = process.argv.slice(2);
const iJson = thamSo.indexOf('--json');
const raJson = iJson >= 0 ? thamSo.splice(iJson, 2)[1] : null;
const chon = thamSo.length ? thamSo : ['tro-choi', 'studio'];
const loi = await import('data:text/javascript,' + encodeURIComponent((await transform(readFileSync(new URL('../../src/loi/bo-nho-gpu.ts', import.meta.url), 'utf8'), { loader: 'ts', format: 'esm' })).code));

const CHO = [['tru-so', ''], ['ruong', '&x=-1812&z=-679'], ['cap-treo', '&x=-2388&z=-2379']];
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 240000 }));

// Byte qua dây (Cloudflare) của một đường dẫn theo tệp trong bản build (nhớ đệm); không thấy tệp (API giả, data: ...) thì giữ byte nhận được.
const nenDa = new Map();
const byteNen = (thuMuc, duong, nhan) => {
  const k = `${thuMuc}${duong}`;
  if (!nenDa.has(k)) {
    const f = `${thuMuc}${duong === '/' ? '/index.html' : duong}`;
    const f2 = existsSync(f) ? f : existsSync(`${f}.html`) ? `${f}.html` : null;
    if (!f2) nenDa.set(k, null);
    else {
      nenDa.set(k, byteCloudflare(duong, readFileSync(f2)));
    }
  }
  return nenDa.get(k) ?? nhan;
};

/** Theo dõi byte qua CDP; trả hàm chụp tổng (thô nhận được + qua dây quy đổi) tại một thời điểm. */
const ghiMang = async (p, thuMuc) => {
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Network.enable');
  const url = new Map();
  const xong = [];
  cdp.on('Network.responseReceived', (e) => url.set(e.requestId, e.response.url));
  cdp.on('Network.loadingFinished', (e) => {
    const u = url.get(e.requestId);
    if (!u || u.startsWith('data:')) return;
    const duong = new URL(u).pathname;
    xong.push({ duong, nhan: e.encodedDataLength, br: byteNen(thuMuc, duong, e.encodedDataLength), luc: Date.now() });
  });
  return {
    chup: () => ({ so: xong.length, nhan: xong.reduce((a, x) => a + x.nhan, 0), br: xong.reduce((a, x) => a + x.br, 0) }),
    cuoi: () => xong.at(-1)?.luc ?? 0,
    ds: () => xong,
  };
};
/** Chờ mạng lặng `lang` ms (không phản hồi mới), tối đa `toiDa` ms. */
const choLang = async (m, lang = 6000, toiDa = 90000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < toiDa && Date.now() - Math.max(m.cuoi(), t0) < lang) await new Promise((r) => setTimeout(r, 500));
};

/**
 * Thu thập (trong trang) mọi thứ đã lên GPU: bộ đệm (khử trùng lặp theo mảng), kết cấu (khử trùng theo uuid), bóng, khung vẽ. Duyệt CẢ đối
 * tượng đang ẩn (đã vẽ một lần là đã tải lên) - cận trên. `ten` = biến toàn cục giữ { canh, ve }.
 */
const thuGpu = (p, lay) => p.evaluate((lay) => {
  const { canh, ve } = new Function(`return (${lay})()`)();
  const mang = new Set(); const boDem = []; const tex = new Map(); const bong = [];
  const them = (a) => { if (!a) return; const arr = a.isInterleavedBufferAttribute ? a.data.array : a.array; if (arr && !mang.has(arr)) { mang.add(arr); boDem.push(arr.byteLength); } };
  const themTex = (t) => {
    if (!t || !t.isTexture || tex.has(t.uuid) || t.isRenderTargetTexture) return;
    const anh = t.image ?? {}; const anh0 = Array.isArray(anh) ? anh[0] ?? {} : anh;
    const nen = Boolean(t.isCompressedTexture);
    tex.set(t.uuid, { rong: anh0.width ?? t.mipmaps?.[0]?.width ?? 0, cao: anh0.height ?? t.mipmaps?.[0]?.height ?? 0, dd: t.format, kieu: t.type,
      mipmap: nen ? (t.mipmaps?.length ?? 0) > 1 : t.generateMipmaps && [1004, 1005, 1007, 1008].includes(t.minFilter), lop: t.isCubeTexture ? 6 : anh0.depth ?? 1 });
  };
  canh.traverse((o) => {
    const g = o.geometry;
    if (g) { for (const a of Object.values(g.attributes)) them(a); them(g.index); for (const ds of Object.values(g.morphAttributes ?? {})) for (const a of ds) them(a); }
    if (o.isInstancedMesh) { them(o.instanceMatrix); them(o.instanceColor); }
    if (o.isSkinnedMesh) themTex(o.skeleton?.boneTexture);
    if (o.isLight && o.castShadow && o.shadow?.map) bong.push({ rong: o.shadow.map.width, cao: o.shadow.map.height });
    for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
      for (const v of Object.values(m)) if (v && v.isTexture) themTex(v);
      for (const u of Object.values(m.uniforms ?? {})) if (u?.value?.isTexture) themTex(u.value); else if (Array.isArray(u?.value)) u.value.forEach(themTex);
    }
  });
  themTex(canh.background); themTex(canh.environment);
  const gl = ve.getContext();
  return { boDem, ketCau: [...tex.values()], bong, khungVe: { rong: gl.drawingBufferWidth, cao: gl.drawingBufferHeight, mau: gl.getParameter(gl.SAMPLES) },
    hinh: ve.info.memory.geometries, soKetCau: ve.info.memory.textures, tiLe: ve.getPixelRatio() };
}, lay);
const tinhGpu = (g) => loi.uocBoNhoGpu({ ...g, ketCau: g.ketCau.map((k) => ({ ...k, bytePx: loi.bytePxTheoDinhDang(k.dd, k.kieu) })) });

const MB = (x) => Math.round((x / 1048576) * 100) / 100;
const kq = [];
if (chon.includes('tro-choi')) {
  for (const muc of ['thap', 'vua', 'cao']) {
    for (const [ten, them] of CHO) {
      const ctx = await br.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });
      await ctx.addInitScript((m) => {
        localStorage.setItem('ban-do-3d.da-xem-huong-dan', '1'); localStorage.setItem('ban-do-3d.do-hoa', m); localStorage.setItem('ban-do-3d.nhan-vat', '{"gioiTinh":"nu"}');
        localStorage.setItem('ban-do-3d.tai-ngam', '0');
      }, muc);
      const p = await ctx.newPage();
      const m = await ghiMang(p, 'dist');
      const t0 = Date.now();
      await p.goto(`${GOC}/tham-quan?gio=10&nhieu=0${them}`);
      await p.waitForFunction(() => window.__do && window.__do.fps !== undefined, null, { timeout: 300000 });
      const tSan = (Date.now() - t0) / 1000;
      const dau = m.chup();
      await choTg(p, 4);
      await choLang(m);
      const ca = m.chup();
      const d = await p.evaluate(() => window.__do);
      const g = await thuGpu(p, '() => ({ canh: window.__canh, ve: window.__ve })');
      const gpu = tinhGpu(g);
      const r = {
        noi: 'tro-choi', muc, ten, tamGiac: d.tamGiac, luotVe: d.luotVe, hinh: g.hinh, ketCau: g.soKetCau, tiLe: g.tiLe,
        gpuMB: MB(gpu.tong), gpu: { boDem: MB(gpu.boDem), ketCau: MB(gpu.ketCau), bong: MB(gpu.bong), khungVe: MB(gpu.khungVe) },
        dauMB: MB(dau.br), dauTep: dau.so, toanMB: MB(ca.br), toanTep: ca.so, mang4g: loi.giayTaiMang(dau.br, loi.HO_SO_MANG['4g']), tSan,
        jsMB: await p.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576)), fps: d.fps, bong: d.bong, nguoi: d.soNguoi, cay: d.soCay,
      };
      r.kpi = loi.doiChieuKpi(muc, { taiDauMB: r.dauMB, luotVe: r.luotVe, tamGiac: r.tamGiac, gpuMB: r.gpuMB, ttiGiay: r.mang4g }).filter((x) => !x.dat).map((x) => `${x.chiTieu} x${x.tiLe}`);
      r.tepToan = m.ds().map((x) => [x.duong, x.br]);
      kq.push(r);
      console.log(JSON.stringify({ ...r, tepToan: undefined }));
      await ctx.close();
    }
  }
}
if (chon.includes('studio')) {
  const ctx = await br.newContext({ viewport: { width: 1280, height: 760 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => localStorage.setItem('ban-do-3d.da-xem-huong-dan', '1'));
  const p = await ctx.newPage();
  const m = await ghiMang(p, 'dist-studio');
  const t0 = Date.now();
  await p.goto(`${GOC_STUDIO}/studio.html`);
  await p.waitForFunction(() => window.__studio && window.__studio.ve.info.render.frame > 2, null, { timeout: 300000 });
  const tSan = (Date.now() - t0) / 1000;
  const dau = m.chup();
  await choLang(m);
  await p.waitForFunction((f) => window.__studio.ve.info.render.frame > f + 2, await p.evaluate(() => window.__studio.ve.info.render.frame), { timeout: 120000 });
  const ca = m.chup();
  const info = await p.evaluate(() => ({ ...window.__studio.ve.info.render }));
  const g = await thuGpu(p, '() => window.__studio');
  const gpu = tinhGpu(g);
  const r = {
    noi: 'studio', muc: '-', ten: 'mac-dinh', tamGiac: info.triangles, luotVe: info.calls, hinh: g.hinh, ketCau: g.soKetCau, tiLe: g.tiLe,
    gpuMB: MB(gpu.tong), gpu: { boDem: MB(gpu.boDem), ketCau: MB(gpu.ketCau), bong: MB(gpu.bong), khungVe: MB(gpu.khungVe) },
    dauMB: MB(dau.br), dauTep: dau.so, toanMB: MB(ca.br), toanTep: ca.so, mang4g: loi.giayTaiMang(dau.br, loi.HO_SO_MANG['4g']), tSan,
    jsMB: await p.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576)), kpi: [], tepToan: m.ds().map((x) => [x.duong, x.br]),
  };
  kq.push(r);
  console.log(JSON.stringify({ ...r, tepToan: undefined }));
  await ctx.close();
}
await br.close();
console.log('\n| Nơi | Mức | Chỗ | Tải đầu MB (tệp) | Toàn cảnh MB (tệp) | Mạng 4G s | Lượt vẽ | Tam giác | GPU MB (đệm / ảnh / bóng / khung) | Hình | Kết cấu | JS MB | Vượt KPI |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of kq) {
  console.log(`| ${r.noi} | ${r.muc} | ${r.ten} | ${r.dauMB} (${r.dauTep}) | ${r.toanMB} (${r.toanTep}) | ${r.mang4g} | ${r.luotVe} | ${r.tamGiac.toLocaleString('vi')} | ${r.gpuMB} (${r.gpu.boDem} / ${r.gpu.ketCau} / ${r.gpu.bong} / ${r.gpu.khungVe}) | ${r.hinh} | ${r.ketCau} | ${r.jsMB} | ${r.kpi.join(', ') || '-'} |`);
}
if (raJson) writeFileSync(raJson, JSON.stringify(kq, null, 1));
