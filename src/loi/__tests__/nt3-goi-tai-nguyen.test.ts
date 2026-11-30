/**
 * NT3 (30/11/2026) - GÓI TÀI NGUYÊN MÃ HÓA. Phần LÕI (định dạng `tn.pak`, AES-256-GCM, Merkle BLAKE3, chống thoát thư mục) nằm
 * ở crate Rust THUẦN `native/tn-pak` và có 12 phép thử `cargo test -p tn-pak` - KHÔNG lặp lại ở đây.
 * Tệp này kiểm phần JS / cấu hình mà vitest kiểm được:
 *   - đường `tg://` đúng cho từng nền (WebView2 của Windows KHÔNG nhận lược đồ lạ, phải là `http://tg.localhost/`);
 *   - chuỗi build native chạy trên THƯ MỤC DÀN RIÊNG, không sửa `dist/` của bản web (bẫy deploy web thiếu tài nguyên);
 *   - crate thuần không bị kéo phụ thuộc tauri vào (nếu không thì `cargo test` trên máy không có webkit lại chết).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { duongTg, nenTangTauri } from '../../nen-tang/tauri';

const sh = readFileSync('tools/dong-goi/native.sh', 'utf8');
const goi = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
const cargoThuan = readFileSync('native/tn-pak/Cargo.toml', 'utf8');
const cargoVo = readFileSync('native/Cargo.toml', 'utf8');
const libThuan = readFileSync('native/tn-pak/src/lib.rs', 'utf8');

describe('NT3 - đường tài nguyên theo nền', () => {
  it('Android / Linux dùng `tg://tn/`, Windows dùng `http://tg.localhost/tn/`', () => {
    expect(duongTg('models/cay.glb', false)).toBe('tg://tn/models/cay.glb');
    expect(duongTg('models/cay.glb', true)).toBe('http://tg.localhost/tn/models/cay.glb');
  });

  it('bỏ dấu `/` đầu để tên khớp tên trong gói (gói lưu `models/...`, không phải `/models/...`)', () => {
    expect(duongTg('/data/dia-hinh.bin', false)).toBe('tg://tn/data/dia-hinh.bin');
    expect(duongTg('///a.glb', true)).toBe('http://tg.localhost/tn/a.glb');
  });

  it('hiện thực tauri đã dùng lối này và vẫn khai tài nguyên nằm trong máy', () => {
    expect(nenTangTauri.tep.duong('models/cay.glb')).toMatch(/^(tg:\/\/tn\/|http:\/\/tg\.localhost\/tn\/)models\/cay\.glb$/);
    expect(nenTangTauri.tep.trongMay).toBe(true);
  });
});

describe('NT3 - chuỗi đóng gói trong build native', () => {
  it('chạy trên `dist-native/`, KHÔNG xóa gì trong `dist/` của bản web', () => {
    expect(sh).toContain('cp -r dist dist-native');
    expect(sh).toContain('rm -rf dist-native/models dist-native/data');
    expect(sh).not.toMatch(/rm -rf dist\/models/);
  });

  it('gộp `models` + `data` vào gói rồi mới biên dịch vỏ, và truyền CÙNG bí mật build cho cả hai', () => {
    expect(sh).toMatch(/--vao models --vao data/);
    expect(sh).toContain('TN_PAK_BAM');
    expect(sh).toContain('export TN_PAK_BAM');
    expect(sh).toContain('export TN_PAK_GOC');
    // Thứ tự bắt buộc: đóng gói TRƯỚC khi gọi Tauri CLI (biên dịch) để hằng số nhúng đúng gốc Merkle.
    expect(sh.indexOf('dong-goi')).toBeLessThan(sh.indexOf('exec npx tauri'));
  });

  it('dừng hẳn nếu không đọc được gốc Merkle (không âm thầm biên dịch vỏ thiếu hằng số)', () => {
    expect(sh).toMatch(/Không đọc được gốc Merkle[\s\S]*exit 1/);
  });

  it('`dist-native/` bị .gitignore', () => {
    expect(readFileSync('.gitignore', 'utf8')).toMatch(/^dist-native\/$/m);
  });

  it('có lối chạy phép thử của crate thuần (NT7 sẽ nối vào cổng phát hành native)', () => {
    expect(goi.scripts['native:test']).toContain('tn-pak');
  });

  it('bộ đóng gói THỰC SỰ nằm trong repo - luật `bin/` của .gitignore khớp cả `src/bin/` của Cargo', () => {
    // Bẫy 30/11/2026: `.gitignore` có `bin/` nên `native/tn-pak/src/bin/dong-goi.rs` bị lặng lẽ loại, commit xong mới biết.
    const theoDoi = execSync('git ls-files native/tn-pak', { encoding: 'utf8' }).split('\n').filter(Boolean);
    expect(theoDoi).toContain('native/tn-pak/src/bin/dong-goi.rs');
    expect(theoDoi).toContain('native/tn-pak/src/lib.rs');
  });
});

describe('NT3 - crate lõi phải THUẦN để test được ở máy không có webkit', () => {
  it('`tn-pak` KHÔNG phụ thuộc tauri; crate vỏ mới là bên phụ thuộc `tn-pak`', () => {
    expect(cargoThuan).not.toMatch(/^tauri/m);
    expect(cargoThuan).not.toContain('tauri =');
    expect(cargoVo).toContain('tn-pak = { path = "tn-pak" }');
    expect(cargoVo).toContain('members = ["tn-pak"]');
  });

  it('lõi có đủ bốn phần của L2 / L3: AEAD, HKDF, Merkle BLAKE3, chống thoát thư mục', () => {
    expect(cargoThuan).toMatch(/aes-gcm/);
    expect(cargoThuan).toMatch(/hkdf/);
    expect(cargoThuan).toMatch(/blake3/);
    for (const f of ['pub fn khoa(', 'pub fn goc_merkle(', 'pub fn giai_ma_tep(', 'pub fn kiem_toan_ven(', 'pub fn ten_tu_uri(', 'pub fn dong_goi(']) {
      expect(libThuan).toContain(f);
    }
  });

  it('AAD của từng khối có TÊN TỆP (chống đổi khối giữa hai tệp) và nonce không lặp trong gói', () => {
    expect(libThuan).toMatch(/aad\.extend_from_slice\(ten\.as_bytes\(\)\)/);
    expect(libThuan).toMatch(/chi_so_toan_goi/);
  });
});
