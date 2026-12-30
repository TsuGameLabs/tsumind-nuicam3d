/**
 * NT2 (30/11/2026) - VỎ TAURI. Chốt bằng phép thử những quyết định dễ bị đổi nhầm rồi chỉ phát hiện khi APK đã lên máy người chơi:
 *   - CSP của vỏ: PHẢI có `wasm-unsafe-eval` (Rapier / Meshopt là WASM - bẫy BC-2, y như sự cố KTX2 trên Pages 16/10/2026) và
 *     KHÔNG được có `unsafe-eval` trần; mọi gốc https / wss trong CSP phải TRÙNG `src/loi/ten-mien.ts` (luật một nguồn,
 *     AGENTS.md B.5 - không dùng chỗ giữ được, xem chú thích đầu `tools/dong-goi/cau-hinh-tauri.mjs`).
 *   - Phiên bản vỏ đọc từ `package.json` nên không bao giờ lệch với phiên bản phase.
 *   - Phiên bản Rust ghim ở HAI chỗ (`rust-toolchain.toml` + `cong-cu.json`) phải khớp - đúng bẫy "đổi BỐN chỗ" của gitleaks (SEC5).
 *   - Kiểm thiết bị X8: thiếu WebGL2 / dưới ngưỡng công bố thì CHẶN kèm hướng dẫn, không để trắng màn.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { GOC_TRO_CHOI, PHONG_WSS } from '../ten-mien';
import { kiemThietBi, dongThietBi } from '../../nen-tang/chan-webview';
import { tinhKhaNang } from '../../nen-tang/kha-nang';

const tho = readFileSync('native/tauri.conf.json', 'utf8');
const cf = JSON.parse(tho) as {
  identifier: string; version: string; productName: string;
  build: { frontendDist: string; devUrl: string; beforeBuildCommand?: string };
  app: { security: { csp: string; freezePrototype?: boolean }; windows: Array<{ title: string }> };
  bundle: { targets: string[]; windows?: { webviewInstallMode?: { type: string }; nsis?: { installMode: string; startMenuFolder: string } } };
};
const goi = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string>; devDependencies: Record<string, string> };
const congCu = JSON.parse(readFileSync('tools/kiem-tra/cong-cu.json', 'utf8')) as Record<string, { phienBan?: string; sha256?: string; ban?: string }>;
const toolchain = readFileSync('rust-toolchain.toml', 'utf8');

describe('NT2 - cấu hình vỏ Tauri', () => {
  it('danh tính ứng dụng + phiên bản lấy từ package.json (không chép tay, không lệch)', () => {
    expect(cf.identifier).toBe('com.tsumind.nuicam3d');
    expect(cf.version).toBe('../package.json');
    // NT3: build native chạy trên THƯ MỤC DÀN RIÊNG (gói mã hóa + xóa bản rõ) nên KHÔNG được sửa `dist/` của bản web.
    expect(cf.build.frontendDist).toBe('../dist-native');
    expect(cf.build.beforeBuildCommand).toBeUndefined();   // tools/dong-goi/native.sh lo cả chuỗi build
    expect(cf.build.devUrl).toBe('http://localhost:3010');   // cổng của repo này, KHÔNG phải 3008 của app khác
  });

  it('CSP của vỏ: có wasm-unsafe-eval, KHÔNG có unsafe-eval trần, giữ các luật chặt của bản web', () => {
    const csp = cf.app.security.csp;
    expect(csp).toContain("script-src 'self' 'wasm-unsafe-eval'");
    expect(csp).not.toMatch(/(?<!wasm-)'unsafe-eval'/);
    for (const x of ["default-src 'self'", "form-action 'none'", "frame-ancestors 'none'", "base-uri 'none'", "object-src 'none'"]) expect(csp).toContain(x);
  });

  it('CSP mở đúng chỗ cho vỏ native: giao thức tài nguyên `tg:` và IPC của Tauri', () => {
    const csp = cf.app.security.csp;
    expect(csp).toMatch(/img-src[^;]*\btg:/);
    expect(csp).toMatch(/media-src[^;]*\btg:/);
    expect(csp).toMatch(/connect-src[^;]*\btg:/);
    expect(csp).toMatch(/connect-src[^;]*\bipc:/);
  });

  it('mọi gốc https / wss trong CSP TRÙNG src/loi/ten-mien.ts (một nguồn) và không còn chỗ giữ nào', () => {
    const csp = cf.app.security.csp;
    const chapNhan = new Set([GOC_TRO_CHOI.trim(), PHONG_WSS.trim()]);
    const goc = csp.match(/\b(?:https|wss):\/\/[^\s;]+/g) ?? [];
    expect(goc.length).toBeGreaterThan(0);
    expect(goc.filter((g) => !chapNhan.has(g))).toEqual([]);
    expect(csp).toContain(GOC_TRO_CHOI.trim());
    expect(csp).toContain(PHONG_WSS.trim());
    expect(tho).not.toMatch(/__[A-Z_]+__/);
  });

  it('cổng `npm run native:kiem` CHẠY THẬT và đạt (phép thử này không phải nơi duy nhất kiểm)', () => {
    expect(execSync('node tools/dong-goi/cau-hinh-tauri.mjs', { encoding: 'utf8' })).toContain('Cấu hình vỏ Tauri đạt');
  });

  it('Windows: bộ nạp WebView2 tự tải (ma trận X6 - máy thiếu WebView2 vẫn cài được)', () => {
    expect(cf.bundle.windows?.webviewInstallMode?.type).toBe('downloadBootstrapper');
    // Chỉ NSIS, cài theo người dùng: MSI của Tauri cài theo máy, trái INSTALL_LOCATIONS.md mục 3 (bộ quy ước từ 13.22.0).
    expect(cf.bundle.targets).toEqual(['nsis']);
    expect(cf.bundle.windows?.nsis).toEqual({ installMode: 'currentUser', startMenuFolder: 'TsuMIND' });
  });

  it('mức SDK Android của dự án sinh ra KHỚP cong-cu.json (Play buộc nâng targetSdk hàng năm - bẫy BC-9)', () => {
    const g = readFileSync('native/gen/android/app/build.gradle.kts', 'utf8');
    const so = (k: string) => Number(new RegExp(`${k}\\s*=\\s*(\\d+)`).exec(g)?.[1]);
    const sdk = congCu.androidSdk as unknown as { compileSdk: number; targetSdk: number; minSdk: number };
    expect(so('compileSdk')).toBe(sdk.compileSdk);
    expect(so('targetSdk')).toBe(sdk.targetSdk);
    expect(so('minSdk')).toBe(sdk.minSdk);
  });

  it('hiện vật build của vỏ bị .gitignore (không đẩy APK / target vào repo)', () => {
    const gi = readFileSync('.gitignore', 'utf8');
    expect(gi).toContain('native/gen/android/app/build/');
    expect(gi).toMatch(/^target\/$|native\/target\//m);
  });
});

describe('NT2 - crate Rust + ghim chuỗi công cụ', () => {
  it('phiên bản Rust khớp giữa rust-toolchain.toml và cong-cu.json', () => {
    const ch = /channel\s*=\s*"([^"]+)"/.exec(toolchain)?.[1];
    expect(ch).toBe(congCu.rust?.phienBan);
  });

  it('rust-toolchain.toml khai đủ ba target Android', () => {
    for (const t of ['aarch64-linux-android', 'armv7-linux-androideabi', 'x86_64-linux-android']) expect(toolchain).toContain(t);
  });

  it('ghim cả NDK / JDK / Tauri CLI, JDK có mã băm (JDK không thể lấy qua sdkmanager)', () => {
    expect(congCu.androidNdk?.phienBan).toMatch(/^\d+\.\d+\.\d+$/);
    expect(congCu.jdk?.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(congCu.tauriCli?.phienBan).toMatch(/^\d+\.\d+\.\d+$/);
    expect(goi.devDependencies['@tauri-apps/cli']).toBeTruthy();
  });

  it('crate: vỏ di động có mobile_entry_point, bản Windows không mở console, bản phát hành đã siết', () => {
    expect(readFileSync('native/src/lib.rs', 'utf8')).toContain('mobile_entry_point');
    expect(readFileSync('native/src/main.rs', 'utf8')).toContain('windows_subsystem = "windows"');
    const cargo = readFileSync('native/Cargo.toml', 'utf8');
    expect(cargo).toMatch(/crate-type\s*=\s*\["staticlib", "cdylib", "rlib"\]/);
    expect(cargo).toContain('panic = "abort"');
    expect(cargo).toContain('strip = true');
  });

  it('npm có lối chạy vỏ + Android, và mọi lối đều đi qua tools/dong-goi/native.sh (dò SDK / NDK / JDK)', () => {
    for (const k of ['native', 'native:kiem', 'native:dev', 'native:android:init', 'native:android', 'tauri']) expect(goi.scripts[k]).toBeTruthy();
    expect(goi.scripts['native:android']).toContain('tools/dong-goi/native.sh');
    expect(readFileSync('tools/dong-goi/native.sh', 'utf8')).toMatch(/javac/);   // chặn trường hợp chỉ có JRE
    // Plugin Gradle của Tauri tự gọi `npm run tauri` từ trong native/gen/android - thiếu script này là Gradle đổ (đo 30/11).
    expect(goi.scripts.tauri).toBe('tauri');
  });
});

describe('NT2 - kiểm thiết bị trước khi vào game (X8)', () => {
  const UA_AND = 'Mozilla/5.0 (Linux; Android 13; K) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36';
  const tot = tinhKhaNang('tauri', { ua: UA_AND, soLoi: 8, boNhoGb: 8, soCham: 5, thuWebGl2: () => true, thuLuu: () => true });

  it('máy đạt ngưỡng -> KHÔNG chặn', () => {
    expect(kiemThietBi(tot).chan).toBe(false);
  });

  it('không có WebGL2 -> chặn kèm hướng dẫn cập nhật WebView qua Play (không trắng màn)', () => {
    const k = tinhKhaNang('tauri', { ua: UA_AND, soLoi: 8, boNhoGb: 8, soCham: 5, thuWebGl2: () => false });
    const r = kiemThietBi(k);
    expect(r.chan).toBe(true);
    expect(r.dong.join(' ')).toMatch(/WebGL2/);
    expect(r.huongDan).toMatch(/Android System WebView/);
  });

  it('WebView quá cũ -> chặn, lý do nêu đúng bản tối thiểu và cách cập nhật', () => {
    const ua = UA_AND.replace('Chrome/120', 'Chrome/105');
    const r = kiemThietBi(tinhKhaNang('tauri', { ua, soLoi: 8, boNhoGb: 8, soCham: 5, thuWebGl2: () => true }));
    expect(r.chan).toBe(true);
    expect(r.dong.join(' ')).toContain('110');
    expect(r.huongDan).toMatch(/Play/);
  });

  it('máy tính Windows thiếu RAM -> chặn, nhưng không gợi ý Play (không liên quan)', () => {
    const r = kiemThietBi(tinhKhaNang('tauri', { ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/121.0', soLoi: 4, boNhoGb: 4, thuWebGl2: () => true }));
    expect(r.chan).toBe(true);
    expect(r.huongDan).toBeNull();
  });

  it('dòng thông tin máy nêu đủ hạng / mức / chỉ tiêu / WebGL2 / WebView', () => {
    const s = dongThietBi(tot);
    expect(s).toContain('android-cao');
    expect(s).toContain('58 fps');
    expect(s).toMatch(/WebGL2 có/);
    expect(s).toContain('WebView 120');
  });
});
