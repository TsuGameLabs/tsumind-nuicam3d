import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { chuoiPhienBan } from './src/loi/so-phien-ban';
import { khopDuong } from './src/loi/dinh-tuyen-studio';
import { bangThuGon, tenTraVe, tenTruongNguCanh, thuGonNc } from './src/loi/thu-gon-nc';
import { thayChoGiu } from './src/loi/ten-mien';

// Kích thước (byte, chưa nén) của mọi tệp dữ liệu / mô hình - màn tải dùng để hiện phần trăm THẬT (`src/giao-dien/man-tai.ts`).
const kichThuoc: Record<string, number> = {};
for (const thuMuc of ['data', 'models']) {
  for (const ten of readdirSync(resolve(__dirname, 'public', thuMuc))) {
    kichThuoc[`/${thuMuc}/${ten}`] = statSync(resolve(__dirname, 'public', thuMuc, ten)).size;
  }
}

// Kế hoạch G1: số phiên bản `v<SemVer package.json> · build YYMMDD.<commit>` gắn lúc dựng (`src/loi/phien-ban.ts`).
const maCommit = (() => { try { return execSync('git rev-parse --short=7 HEAD', { cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return ''; } })();
const phienBan = chuoiPhienBan(JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')).version, new Date(), maCommit);

// Kế hoạch B2: chunk được làm rối (tên chunk Rollup) + tùy chọn javascript-obfuscator an toàn CSP. `seed` cố định: bản build lặp lại được.
export const CHUNK_LAM_ROI = ['bao-ve', 've-thuy-van', 'quan-tri'];
const LAM_ROI = {
  compact: true, target: 'browser' as const, seed: 23102026, sourceMap: false,
  identifierNamesGenerator: 'hexadecimal' as const, renameGlobals: false, simplify: true,
  stringArray: true, stringArrayEncoding: ['base64'] as Array<'base64'>, stringArrayThreshold: 1, stringArrayRotate: true, stringArrayShuffle: true,
  stringArrayWrappersCount: 1, stringArrayWrappersType: 'variable' as const,
  controlFlowFlattening: false, deadCodeInjection: false, numbersToExpressions: false, splitStrings: false, transformObjectKeys: false, unicodeEscapeSequence: false,
  selfDefending: false, debugProtection: false, disableConsoleOutput: false,
  // 23/10 (studio bao-ve 404): `renderChunk` chạy TRƯỚC khi Rollup thay chỗ giữ mã băm `!~{NNN}~` và Vite điền danh sách nạp sẵn - chuỗi
  // đường dẫn mà vào mảng chuỗi base64 thì `import()` gọi `/assets/bao-ve-!~{005}~.js` (404 -> HTML). Giữ nguyên mọi chuỗi đường dẫn.
  reservedStrings: ['!~\\{', '^\\.{1,2}/', 'assets/', '__VITE'],
};

// Vite 8 (Rolldown) KHÔNG còn đọc `esbuild.drop` / `legalComments` (bỏ qua, không báo) - khai ở đầu ra Rolldown, dùng chung cho gói chính,
// worker và bản studio. Chỉ có tác dụng khi build.
export const DAU_RA_SACH = {
  minify: { compress: { dropConsole: true, dropDebugger: true }, mangle: true, codegen: { removeWhitespace: true } },
  comments: false,
  legalComments: 'none' as const,
};

// Hai trang: trang giới thiệu TĨNH (index.html - chữ + JSON-LD cho máy tìm kiếm, mục 4.3) và trang tham quan 3D.
export default defineConfig({
  // NT1: `__NEN_TANG__` = nền đang build ('web' | 'tauri'). `src/nen-tang/index.ts` gập hằng số này để nhánh vỏ native bị bỏ
  // hẳn khỏi gói web. Bản studio dùng CHUNG khối define này (`vite.studio.config.ts` lấy `g.define`).
  define: { __KICH_THUOC__: JSON.stringify(kichThuoc), __PHIEN_BAN__: JSON.stringify(phienBan), __NEN_TANG__: JSON.stringify(process.env.NEN_TANG === 'tauri' ? 'tauri' : 'web') },
  // Đợt 4 Phase G1 (vệ sinh bản build): bỏ console / debugger, bỏ chú thích giấy phép trong mã nén - ghi công đầy đủ phát hành kèm ở
  // `/LICENSES.md` (plugin bên dưới), không xoá khỏi phân phối. Không sourcemap. Kiểm bằng `tools/kiem-tra/ve-sinh.mjs`.
  plugins: [
    // Kế hoạch P4 (22/10/2026): `/nhung-choi` = CHÍNH trang trò chơi (main.ts tự nhận chế độ theo đường dẫn). Pages: `_redirects` viết lại
    // (200) sang /tham-quan.html, `_headers` đặt CSP riêng theo đường; máy dev: viết lại ở đây.
    { name: 'nhung-choi', configureServer: (sv: { middlewares: { use: (f: (req: { url?: string }, res: unknown, next: () => void) => void) => void } }) => {
      sv.middlewares.use((req, _res, next) => { if (req.url && /^\/nhung-choi(\.html)?(\?|$)/.test(req.url)) req.url = req.url.replace(/^\/nhung-choi(\.html)?/, '/tham-quan.html'); next(); });
    } },
    // X2 (27/10/2026): history routing trang quản trị studio - đường dẫn thẻ (`/an-ninh`, `/nguoi-choi`...) -> quan-tri.html (máy dev :3010 /
    // :3011; Pages: `studio-pages/functions/_middleware.js`). Trang gốc `/` của máy dev vẫn là trang giới thiệu trò chơi.
    { name: 'quan-tri-history', configureServer: (sv: { middlewares: { use: (f: (req: { url?: string }, res: unknown, next: () => void) => void) => void } }) => {
      sv.middlewares.use((req, _res, next) => { const d = req.url?.split('?')[0] ?? ''; if (d !== '/' && khopDuong(d)?.ma) req.url = `/quan-tri.html${req.url!.slice(d.length)}`; next(); });
    } },
    // Phase T2: tên trường ngữ cảnh `nc` (main + src/tro-choi/*) -> tên ngắn lúc dựng - giữ gói khởi động như trước khi tách.
    {
      name: 'thu-gon-nc', apply: 'build', enforce: 'pre',
      transform(ma: string, id: string) {
        if (!/[\\/]src[\\/](main|tro-choi[\\/][\w-]+)\.ts$/.test(id.split('?')[0])) return null;
        const dir = resolve(__dirname, 'src/tro-choi');
        const ten = [...tenTruongNguCanh(readFileSync(resolve(dir, 'ngu-canh.ts'), 'utf8')), ...readdirSync(dir).filter((t) => t.endsWith('.ts')).flatMap((t) => tenTraVe(readFileSync(resolve(dir, t), 'utf8')))];
        return { code: thuGonNc(ma, bangThuGon(ten)), map: null };
      },
    },
    { name: 'giay-phep', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'LICENSES.md', source: readFileSync(resolve(__dirname, 'LICENSES.md'), 'utf8') }); } },
    // Đợt 4 Phase E3: danh mục gói offline - MỌI tệp phát hành (trừ bộ giải mã Basis đang tắt, sw.js, tệp cấu hình Pages) kèm cỡ +
    // mã băm; trang HTML kèm cả đường dẫn "đẹp" (/tham-quan) vì Pages phục vụ trang ở đó và Cache API so khớp theo URL.
    {
      name: 'danh-muc-offline', apply: 'build', closeBundle() {
        const goc = resolve(__dirname, 'dist');
        const tep: Array<{ u: string; c: number; b: string }> = [];
        const duyet = (d: string) => { for (const f of readdirSync(d)) { const p = resolve(d, f); if (statSync(p).isDirectory()) { if (f !== 'basis') duyet(p); continue; } const u = p.slice(goc.length).replace(/\\/g, '/'); if (['/sw.js', '/_headers', '/_redirects', '/offline-manifest.json'].includes(u)) continue; const n = readFileSync(p); tep.push({ u, c: n.length, b: createHash('sha256').update(n).digest('hex').slice(0, 12) }); } };
        duyet(goc);
        const html = tep.filter((x) => x.u.endsWith('.html'));
        for (const h of html) tep.push({ ...h, u: h.u === '/index.html' ? '/' : h.u.replace(/\.html$/, '') });
        const ban = createHash('sha256').update(tep.map((x) => x.u + x.b).sort().join('|')).digest('hex').slice(0, 12);
        writeFileSync(resolve(goc, 'offline-manifest.json'), JSON.stringify({ v: 1, ban, goi: [{ ma: 'loi', ten: 'Lõi trò chơi', moTa: 'Trang, mã, địa hình, đường, nhà, mô hình - đủ để chơi khi không có mạng.', tep: tep.sort((a, b) => a.u.localeCompare(b.u)) }] }));
      },
    },
    // Kế hoạch N2: shader bầu khí quyển của MapLibre mang chú thích GLSL `/**...*/` TRONG chuỗi - gỡ (GLSL không cần chú thích) để cổng
    // vệ sinh giữ luật "0 /** trong JS" mà không phải nới. Chỉ đụng đúng mẫu đó trong chunk bản đồ 2D.
    { name: 'bo-chu-thich-glsl', apply: 'build', renderChunk: (code: string, chunk: { name: string }) => (chunk.name.startsWith('ban-do-2d') && code.includes('/**') ? { code: code.replace(/\/\*\*Shader use from[^*]*\*(?!\/)[^*]*\*\//g, ''), map: null } : null) },
    // Kế hoạch B2 (23/10/2026): LÀM RỐI CHỌN LỌC - chỉ chunk của mình trong `CHUNK_LAM_ROI` (nạp trễ / trang quản trị), KHÔNG đụng
    // three.js / Rapier / vòng lặp khung hình, chunk có mã node_modules thì bỏ qua. Tùy chọn AN TOÀN CSP: không `selfDefending` /
    // `debugProtection` / `disableConsoleOutput` / `domainLock` / mã hóa rc4 (sinh `Function(...)` -> CSP chặn -> trắng trang chỉ trên
    // Pages). Cổng `ve-sinh.mjs` kiểm chunk rối đúng danh sách + không có `Function(` / `eval(`.
    { name: 'lam-roi', apply: 'build', renderChunk: async (code: string, chunk: { name: string; moduleIds: string[] }) => {
      if (!CHUNK_LAM_ROI.includes(chunk.name) || chunk.moduleIds.some((m) => m.includes('node_modules') || m.startsWith('\0'))) return null;
      const { default: JO } = await import('javascript-obfuscator');
      return { code: JO.obfuscate(code, LAM_ROI).getObfuscatedCode(), map: null };
    } },
    // Chú thích HTML là ghi chú nội bộ của người phát triển - không gửi ra trình duyệt người chơi.
    { name: 'bo-chu-thich-html', apply: 'build', transformIndexHtml: (html: string) => html.replace(/<!--(?!\[if)[\s\S]*?-->\s*/g, '') },
    // Phiếu 20261112-01: tên miền CHỈ ở src/loi/ten-mien.ts - thẻ <head> (canonical, og:*) và `_headers` (CSP) mang chỗ giữ __TEN__.
    { name: 'ten-mien', transformIndexHtml: (html: string) => thayChoGiu(html), writeBundle(o: { dir?: string }) {
      const p = resolve(o.dir ?? resolve(__dirname, 'dist'), '_headers');
      try { writeFileSync(p, thayChoGiu(readFileSync(p, 'utf8'))); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; }
    } },
  ],
  // K1 (11/11/2026): cổng theo terminal / worktree - `eval "$(./agents.sh cong)"` (mặc định 3010).
  server: { port: Number(process.env.CONG_DEV ?? 3010), strictPort: true },
  // Đợt 9 Q12: phụ thuộc chỉ nạp trễ khi NHẬP mô hình ở studio - tối ưu sẵn lúc khởi động máy dev, kẻo Vite phát hiện giữa chừng và
  // nạp lại trang (mất hộp nhập, bài thử treo).
  optimizeDeps: { include: ['maplibre-gl', 'three/examples/jsm/exporters/GLTFExporter.js', 'meshoptimizer', '@gltf-transform/core', '@gltf-transform/extensions', '@gltf-transform/functions', 'three/examples/jsm/loaders/FBXLoader.js', 'three/examples/jsm/loaders/ColladaLoader.js', 'three/examples/jsm/loaders/OBJLoader.js', 'three/examples/jsm/loaders/MTLLoader.js', 'geotiff', 'proj4', 'rhino3dm/rhino3dm.module.js'] },
  preview: { port: Number(process.env.CONG_DEV ?? 3010) },
  worker: { rolldownOptions: { output: DAU_RA_SACH } },
  build: {
    // Giữ mức trình duyệt như khi còn Vite 5: Vite 7 mặc định Chrome 107 / Safari 16, máy và WebView Android cũ sẽ không chạy.
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
    sourcemap: false,
    // Studio KHÔNG vào bản phát hành của trò chơi: nó có cấu hình build riêng `vite.studio.config.ts` -> `dist-studio/` (Pages project
    // studio sau Cloudflare Access - đợt 4 C3). Máy dev vẫn mở được http://localhost:3010/studio.html và /quan-tri.html.
    // Kế hoạch M (20/10/2026): trang NHÚNG `/nhung` - bản đồ địa hình theo 7 ấp cho web cùng hệ thống (iframe).
    // Kế hoạch P2 (22/10/2026): mô-đun nhân vật dùng chung giữa trò chơi (nạp tĩnh) và `mo-hinh` (nạp trễ, cả bản đồ nhúng dùng) -> chunk
    // RIÊNG. Không thì Rollup gom chúng vào chunk ĐIỂM VÀO `tham-quan`, và trang nhúng nạp `mo-hinh` = chạy cả main.ts của trò chơi (hỏng,
    // mô hình không hiện). Cổng `ngan-sach.mjs` cấm chunk nào khác phụ thuộc chunk điểm vào.
    rolldownOptions: {
      input: { index: resolve(__dirname, 'index.html'), 'tham-quan': resolve(__dirname, 'tham-quan.html'), nhung: resolve(__dirname, 'nhung.html') },
      output: {
        ...DAU_RA_SACH,
        manualChunks: (id: string) => (/\/src\/(loi\/(chi-tay|nhan-vat|nhan-vat-v2|nhan-vat-that|ik)|the-gioi\/vua-mu)\.ts$/.test(id) ? 'nhan-vat-chung' : undefined),
      },
    },
  },
});
