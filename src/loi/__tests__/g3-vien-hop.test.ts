import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// G3 (26/10/2026): viền hộp cuộn + thanh cuộn chung. Hình học thật kiểm ở `tools/thu/dot-g3.mjs`; ở đây giữ các luật khỏi bị gỡ nhầm.
const css = readFileSync('src/tham-quan.css', 'utf8');
const khung = readFileSync('src/giao-dien/khung.css', 'utf8');
const g3 = css.slice(css.indexOf('==== G3'));

describe('G3 - viền hộp không bị chữ cuộn đè', () => {
  it('hộp cuộn có dải viền trong suốt, nền tính từ mép ngoài, viền vàng là bóng ngoài', () => {
    expect(khung).toMatch(/--dai-vien: 16px;/);
    expect(g3).toMatch(/dialog:not\(#tao-nhan-vat\), #nv-bang \{[^}]*border: var\(--dai-vien\) solid transparent;[^}]*background-origin: border-box;[^}]*0 0 0 1px var\(--vien-hop\)[^}]*scrollbar-gutter: stable;/);
    expect(g3).toMatch(/\.menu \{ border: 0\.3rem solid transparent;[^}]*background-origin: border-box;/);
  });
  it('dải viền chứa trọn góc trang trí (24px cách mép 5px)', () => {
    expect(khung).toContain('top 5px left 5px / 24px');
    // Điểm sâu nhất của hình thoi trong góc: (10,5 + 2,5 / 2) / 28 * 24 + 5 = 15,07px < 16px (px, không rem: cỡ chữ gốc trò chơi 14px).
    expect(((10.5 + 1.25) / 28) * 24 + 5).toBeLessThan(16);
  });
  it('Giảm hiệu ứng giữ nền phủ cả dải viền', () => {
    expect(css).toContain('html.giam-hu #hoi-dap-npc { background: var(--nen-hop) border-box; }');
  });
  it('studio dùng chung thanh cuộn của trò chơi', () => {
    for (const t of ['src/studio/quan-tri.css', 'src/studio/studio.css']) {
      // X1: token chung + bộ con trỏ nhập TRƯỚC (thanh cuộn dùng token).
      expect(readFileSync(t, 'utf8').startsWith("@import '../chung/thiet-ke.css';\n@import '../chung/con-tro.css';\n@import '../giao-dien/thanh-cuon.css';")).toBe(true);
    }
    expect(readFileSync('ranh-gioi.html', 'utf8')).toContain('/src/studio/studio.css');
  });
});
