import { describe, expect, it } from 'vitest';
import { chiaTamGiac, gomTheoO, xepTheo } from '../chia-o';
import { dungHaTang } from '../ha-tang-tuyen';

/** Tam giác vuông cạnh `c` nằm ngang, góc ở (x, z). */
const tg = (x: number, z: number, c: number) => [x, 0, z, x, 0, z + c, x + c, 0, z];

describe('chia lưới theo ô (LO-0130)', () => {
  it('giữ đủ mọi tam giác, mỗi tam giác đúng một lần', () => {
    const vt = [...tg(0, 0, 2), ...tg(500, 0, 2), ...tg(3, 3, 0.1), ...tg(-5, -5, 2), ...tg(5, 5, 2)];
    const { thuTu, o } = chiaTamGiac(vt, 100, 0.1);
    expect(Array.from(thuTu).sort()).toEqual([0, 1, 2, 3, 4]);
    expect(o).toHaveLength(3);
    expect(o.reduce((s, q) => s + q.so, 0)).toBe(5);
    o.forEach((q, i) => expect(q.dau).toBe(i === 0 ? 0 : o[i - 1].dau + o[i - 1].so));
  });
  it('chi tiết nhỏ đứng sau mảng lớn trong từng ô', () => {
    const { thuTu, o } = chiaTamGiac([...tg(1, 1, 0.1), ...tg(2, 2, 3)], 100, 0.1);
    expect(o[0]).toMatchObject({ dau: 0, so: 2, soTo: 1 });
    expect(Array.from(thuTu)).toEqual([1, 0]);
  });
  it('hình cầu bao chứa mọi đỉnh của ô; xếp lại đúng dữ liệu', () => {
    const vt = [...tg(0, 0, 4), ...tg(150, 20, 4), ...tg(10, 30, 4)];
    const { thuTu, o } = chiaTamGiac(vt, 100);
    const moi = xepTheo(vt, thuTu);
    for (const q of o) for (let i = q.dau * 9; i < (q.dau + q.so) * 9; i += 3) {
      expect(Math.hypot(moi[i] - q.x, moi[i + 1] - q.y, moi[i + 2] - q.z)).toBeLessThanOrEqual(q.r + 1e-6);
    }
    expect(Array.from(moi.slice(0, 9))).toEqual(vt.slice(thuTu[0] * 9, thuTu[0] * 9 + 9));
  });
  it('hàng pin mặt trời: ở xa chỉ còn mặt tấm pin (bỏ chân cột, từ 24 xuống 4 tam giác mỗi tấm)', () => {
    const h = dungHaTang({ kieu: 'pin-mat-troi', diem: [[0, 0], [110, 0]] }, () => 0);
    const { o } = chiaTamGiac(h.vt, 80, 0.1);
    const tam = h.vt.length / 9 / 24;
    expect(o.reduce((s, q) => s + q.soTo, 0)).toBe(tam * 4);
  });
  it('rỗng thì không có ô; gom điểm theo ô giữ thứ tự', () => {
    expect(chiaTamGiac([], 100).o).toEqual([]);
    const [a, b, c] = [{ x: 1, z: 1 }, { x: 200, z: 1 }, { x: 2, z: 2 }];
    expect(gomTheoO([a, b, c], 100)).toEqual([[a, c], [b]]);
  });
});
