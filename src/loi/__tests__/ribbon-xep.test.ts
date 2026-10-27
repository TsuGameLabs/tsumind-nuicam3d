import { describe, expect, it } from 'vitest';
import { ganKeyTip, xepRibbon } from '../../studio/ribbon-xep';

// E1b (27/10/2026): thu gọn thích ứng kiểu Office + chữ KeyTips. Đo thật trong trình duyệt ở `tools/thu/dot-e1b.mjs`.
const nhom = [
  { uuTien: 9, rong: [200, 150, 90, 60] },
  { uuTien: 3, rong: [180, 120, 70, 60] },
  { uuTien: 5, rong: [160, 110, 60, 60] },
  { uuTien: 3, rong: [100, 80, 50, 60] },
];
const tong = (muc: number[]) => muc.reduce((s, m, i) => s + nhom[i].rong[m], 0);

describe('E1b - xepRibbon', () => {
  it('khung đủ rộng: mọi nhóm mức 0', () => {
    expect(xepRibbon(640, nhom)).toEqual([0, 0, 0, 0]);
    expect(xepRibbon(9999, [])).toEqual([]);
  });
  it('thiếu chỗ: hạ ưu tiên thấp trước, bằng nhau thì nhóm bên phải trước, dừng ngay khi vừa', () => {
    expect(xepRibbon(620, nhom)).toEqual([0, 0, 0, 1]);
    expect(xepRibbon(570, nhom)).toEqual([0, 1, 0, 1]);
    expect(xepRibbon(520, nhom)).toEqual([0, 1, 1, 1]);
  });
  it('khung hẹp dần: mức không giảm, tổng bề rộng vừa khung khi còn thu được', () => {
    let truoc = [0, 0, 0, 0];
    for (let w = 700; w >= 200; w -= 5) {
      const m = xepRibbon(w, nhom);
      m.forEach((x, i) => expect(x, `w=${w} nhóm ${i}`).toBeGreaterThanOrEqual(truoc[i]));
      if (w >= 240) expect(tong(m), `w=${w}`).toBeLessThanOrEqual(w);
      truoc = m;
    }
    expect(xepRibbon(100, nhom)).toEqual([3, 3, 3, 2]); // nhóm cuối: một nút nhóm (60) rộng hơn chỉ biểu tượng (50)
  });
  it('mức sau rộng hơn (nút lớn nhãn dài -> nút nhỏ nằm ngang) thì bỏ qua, không làm nhóm rộng ra', () => {
    const ds = [{ uuTien: 5, rong: [70, 96, 45, 60] }, { uuTien: 5, rong: [100, 100, 80, 102] }];
    expect(xepRibbon(160, ds)).toEqual([0, 2]);
    expect(xepRibbon(120, ds)).toEqual([2, 2]);
    expect(xepRibbon(10, ds)).toEqual([2, 2]);
  });
});

describe('E1b - ganKeyTip', () => {
  it('chữ đầu không dấu, trùng thì chữ đầu từ sau / chữ khác, hết chữ thì Y1, Y2', () => {
    expect(ganKeyTip(['Tệp', 'Trang chủ', 'Vẽ', 'Sửa', 'Địa hình', 'Đối tượng'])).toEqual(['T', 'C', 'V', 'S', 'D', 'O']);
    expect(ganKeyTip(['A', 'A', 'A'])).toEqual(['A', 'Y1', 'Y2']);
    expect(ganKeyTip(['Hoàn tác'], ['H'])).toEqual(['T']);
  });
  it('luôn khác nhau và không mã nào là tiền tố của mã khác; không dùng Y đơn', () => {
    const nhan = Array.from({ length: 40 }, (_, i) => (i % 2 ? 'Lật' : 'Lớp'));
    const ma = ganKeyTip(nhan, ['1', '2']);
    expect(new Set(ma).size).toBe(ma.length);
    for (const a of ma) for (const b of ma) if (a !== b) expect(b.startsWith(a), `${a} / ${b}`).toBe(false);
    expect(ma).not.toContain('Y');
    expect(ma).not.toContain('1');
  });
});
