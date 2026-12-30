/**
 * NT2 (30/11/2026) - CỔNG KIỂM CẤU HÌNH VỎ TAURI (`npm run native:kiem`, chạy trước mọi lệnh native).
 *
 * VÌ SAO KHÔNG SINH TỆP CẤU HÌNH: ý đầu tiên là để CSP dùng chỗ giữ `__GOC_TRO_CHOI__` rồi sinh `tauri.conf.gen.json` như
 * `public/_headers`. KHÔNG DÙNG ĐƯỢC: plugin Gradle của Tauri tự gọi lại `npm run tauri -- android android-studio-script` từ
 * trong `native/gen/android`, lượt gọi đó KHÔNG mang theo `--config` của lệnh ngoài nên nó đọc tệp nguồn - APK sẽ nhúng CSP còn
 * nguyên chỗ giữ mà không ai thấy (đo 30/11/2026, Gradle đổ ở task `:app:rustBuildArm64Debug`).
 * Vì vậy `native/tauri.conf.json` ghi TÊN MIỀN THẬT, và luật "một nguồn" được giữ bằng cách ĐỐI CHIẾU ở đây + vitest
 * `nt2-vo-native.test.ts`: mọi gốc https / wss trong CSP phải TRÙNG giá trị của `src/loi/ten-mien.ts`.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const DUONG = resolve(GOC, 'native/tauri.conf.json');

/** Kiểm cấu hình vỏ. Trả danh sách lỗi (rỗng = đạt). */
export const kiemCauHinh = async () => {
  const { GOC_TRO_CHOI, PHONG_WSS } = await import(resolve(GOC, 'src/loi/ten-mien.ts'));
  const tho = readFileSync(DUONG, 'utf8');
  const c = JSON.parse(tho);
  const csp = c.app?.security?.csp ?? '';
  const loi = [];

  // Bẫy BC-2: Rapier + Meshopt là WebAssembly - thiếu `wasm-unsafe-eval` là vỏ TRẮNG MÀN, y như sự cố KTX2 trên Pages 16/10/2026.
  if (!csp.includes("'wasm-unsafe-eval'")) loi.push("CSP thiếu 'wasm-unsafe-eval' - Rapier (WASM) sẽ không biên dịch được trong vỏ.");
  if (/(?<!wasm-)'unsafe-eval'/.test(csp)) loi.push("CSP có 'unsafe-eval' trần - luật của repo cấm (AGENTS.md B.5).");
  for (const x of ["default-src 'self'", "form-action 'none'", "frame-ancestors 'none'", "base-uri 'none'", "object-src 'none'"]) {
    if (!csp.includes(x)) loi.push(`CSP thiếu "${x}" (bản web có, vỏ không được lỏng hơn).`);
  }
  // Giao thức tài nguyên riêng của vỏ (NT3) + IPC của Tauri.
  for (const [ten, re] of [['img-src', /img-src[^;]*\btg:/], ['media-src', /media-src[^;]*\btg:/], ['connect-src', /connect-src[^;]*\btg:/]]) {
    if (!re.test(csp)) loi.push(`CSP thiếu \`tg:\` ở ${ten} - tài nguyên đã mã hóa sẽ bị chặn.`);
  }
  if (!/connect-src[^;]*\bipc:/.test(csp)) loi.push('CSP thiếu `ipc:` ở connect-src - lệnh Tauri sẽ bị chặn.');

  // MỘT NGUỒN: mọi gốc https / wss trong CSP phải trùng `src/loi/ten-mien.ts`.
  const chapNhan = new Set([GOC_TRO_CHOI.trim(), PHONG_WSS.trim()]);
  for (const g of csp.match(/\b(?:https|wss):\/\/[^\s;]+/g) ?? []) {
    if (!chapNhan.has(g)) loi.push(`CSP có gốc "${g}" KHÔNG khai trong src/loi/ten-mien.ts (một nguồn - AGENTS.md B.5).`);
  }
  if (c.version !== '../package.json') loi.push('`version` phải là "../package.json" để phiên bản vỏ không lệch phiên bản phase.');
  if (c.identifier !== 'com.tsumind.nuicam3d') loi.push(`\`identifier\` lạ: ${c.identifier} - đổi applicationId là TÁCH dữ liệu người chơi (bẫy BC-1).`);
  return { loi, csp };
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { loi, csp } = await kiemCauHinh();
  if (loi.length) {
    console.error(`❌ Cấu hình vỏ Tauri có ${loi.length} lỗi:`);
    for (const l of loi) console.error(`  - ${l}`);
    process.exit(1);
  }
  console.log(`✓ Cấu hình vỏ Tauri đạt.\n  CSP: ${csp}`);
}
