/** Đợt 4, Phase F1: chế độ chụp ảnh - hệ số dựng lại an toàn (GPU / iOS), khung cắt theo tỉ lệ, bộ lọc. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BO_LOC, TI_LE, heSoAnToan, khungCat } from '../../giao-dien/che-do-anh';
import { nguonGame } from './nguon-game';

describe('hệ số dựng lại', () => {
  it('giữ nguyên khi vừa; hạ khi vượt cạnh GPU hoặc trần điểm ảnh iOS; không dưới 1', () => {
    expect(heSoAnToan(1280, 720, 4, 16384)).toBe(4);
    expect(heSoAnToan(1280, 720, 4, 4096)).toBe(3);
    expect(heSoAnToan(2560, 1440, 4, 16384)).toBe(2); // 4x = 59 triệu điểm ảnh > 16,7 triệu
    expect(heSoAnToan(9000, 9000, 2, 8192)).toBe(1);
  });
});

describe('khung cắt', () => {
  it('giữa ảnh, đúng tỉ lệ; gốc = cả ảnh', () => {
    expect(khungCat(1600, 900, null)).toEqual({ x: 0, y: 0, w: 1600, h: 900 });
    expect(khungCat(1600, 900, 1)).toEqual({ x: 350, y: 0, w: 900, h: 900 });
    expect(khungCat(900, 1600, 16 / 9)).toEqual({ x: 0, y: 547, w: 900, h: 506 });
    for (const tl of Object.values(TI_LE)) if (tl) { const k = khungCat(1280, 720, tl); expect(Math.abs(k.w / k.h - tl)).toBeLessThan(0.01); }
  });
  it('bộ lọc đều là CSS filter hợp lệ; "gốc" là none', () => {
    expect(BO_LOC.goc.css).toBe('none');
    for (const b of Object.values(BO_LOC)) expect(b.css).toMatch(/^(none|([a-z-]+\([^)]+\)\s*)+)$/);
  });
  it('module chế độ ảnh nạp TRỄ (không vào gói khởi động); thế giới đóng băng khi mở', () => {
    const m = nguonGame();
    expect(m).toContain("import('./giao-dien/che-do-anh')");
    expect(m).not.toMatch(/^import .*che-do-anh/m);
    expect(m).toContain('if (cheDoAnh) { cheDoAnh.khung(dt); cheDoAnh.veKhung(); requestAnimationFrame(vong); return; }');
  });
});
