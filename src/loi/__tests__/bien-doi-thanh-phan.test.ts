import { describe, expect, it } from 'vitest';
import {
  apDinh, chenGiuaCanh, chiSoHopLe, coGianDinh, dichDinh, dienTichCoDau, dinhCuaCanh, doiChon, kiemHinhTP, latDinh, tamDinh, trongKhung, tuCat,
  xoaCacDinh, xoayDinh, type D,
} from '../bien-doi-hinh';

// E2b (26/10/2026): chế độ THÀNH PHẦN - biến đổi CÁC ĐỈNH CHỌN của một hình, chặn tự cắt.
const VUONG: D[] = [[0, 0], [10, 0], [10, 10], [0, 10]];
const TUYEN: D[] = [[0, 0], [10, 0], [20, 0], [30, 0]];
const gan = (a: D[], b: D[]) => { expect(a.length).toBe(b.length); a.forEach((p, i) => { expect(p[0]).toBeCloseTo(b[i][0], 6); expect(p[1]).toBeCloseTo(b[i][1], 6); }); };
const hinh = (r: { hinh?: D[]; loi?: string }) => { expect(r.loi).toBeUndefined(); return r.hinh!; };

describe('E2b - chỉ số, cạnh, khung', () => {
  it('apDinh chỉ đổi đỉnh chọn, không sửa mảng gốc', () => {
    const g = JSON.stringify(VUONG);
    gan(apDinh(VUONG, [1], ([x, z]) => [x + 1, z]), [[0, 0], [11, 0], [10, 10], [0, 10]]);
    expect(JSON.stringify(VUONG)).toBe(g);
  });
  it('chỉ số lọc trùng / ngoài khoảng; tâm các đỉnh', () => {
    expect(chiSoHopLe(4, [3, 1, 1, -1, 7, 1.5])).toEqual([1, 3]);
    expect(tamDinh(VUONG, [0, 1])).toEqual([5, 0]);
    expect(tamDinh(VUONG, [])).toBeNull();
  });
  it('đỉnh của cạnh: vòng kín có cạnh cuối -> đầu, tuyến hở không', () => {
    expect(dinhCuaCanh([3], 4, true)).toEqual([0, 3]);
    expect(dinhCuaCanh([3], 4, false)).toEqual([]);
    expect(dinhCuaCanh([0, 1], 4, false)).toEqual([0, 1, 2]);
  });
  it('trongKhung + doiChon (Shift bật / tắt)', () => {
    expect(trongKhung([[5, 5], null, [50, 50], [12, 1]], [20, 0, 0, 20])).toEqual([0, 3]);
    expect(doiChon([1, 2], 2, true)).toEqual([1]);
    expect(doiChon([1], 3, true)).toEqual([1, 3]);
    expect(doiChon([1, 2], 3, false)).toEqual([3]);
  });
});

describe('E2b - biến đổi đỉnh chọn', () => {
  it('dời hai đỉnh = kéo một cạnh; đỉnh khác đứng yên', () => {
    gan(hinh(dichDinh(VUONG, [1, 2], 5, 0, true)), [[0, 0], [15, 0], [15, 10], [0, 10]]);
  });
  it('xoay 90 độ quanh tâm các đỉnh chọn, xoay 4 lần = bản gốc', () => {
    let h = TUYEN;
    for (let k = 0; k < 4; k += 1) h = hinh(xoayDinh(h, [2, 3], Math.PI / 2, false));
    gan(h, TUYEN);
    gan(hinh(xoayDinh(TUYEN, [2, 3], Math.PI / 2, false)), [[0, 0], [10, 0], [25, -5], [25, 5]]);
  });
  it('co giãn quanh tâm các đỉnh chọn', () => {
    gan(hinh(coGianDinh(VUONG, [1, 2], 1, 2, true)), [[0, 0], [10, -5], [10, 15], [0, 10]]);
    expect(coGianDinh(VUONG, [1], 0, 1, true).loi).toMatch(/lớn hơn 0/);
  });
  it('lật một phần không đảo thứ tự; lật CẢ vòng giữ chiều vòng; lật hai lần = gốc', () => {
    const L: D[] = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]];
    const ca = hinh(latDinh(L, [0, 1, 2, 3, 4, 5], 'dong-tay', true));
    expect(dienTichCoDau(ca)).toBeCloseTo(dienTichCoDau(L), 6);
    gan(hinh(latDinh(hinh(latDinh(TUYEN, [0, 1], 'bac-nam', false)), [0, 1], 'bac-nam', false)), TUYEN);
  });
  it('CHẶN tự cắt: kéo một đỉnh vuông qua cạnh đối diện -> từ chối, hình giữ nguyên', () => {
    const r = dichDinh(VUONG, [1], -15, 5, true);
    expect(r.loi).toMatch(/tự cắt/);
    expect(tuCat([[0, 0], [-5, 5], [10, 10], [0, 10]])).toBe(true);
    expect(kiemHinhTP([[0, 0], [0, 0], [5, 5]], true)).toMatch(/trùng/);
    // Tuyến hở được phép tự giao (vòng xoay, đường quành).
    expect(dichDinh(TUYEN, [3], -15, -5, false).loi).toBeUndefined();
  });
  it('chèn đỉnh giữa các cạnh chọn (cả cạnh khép), trả chỉ số đỉnh mới', () => {
    const r = chenGiuaCanh(VUONG, [0, 3], true);
    if ('loi' in r) throw new Error(r.loi);
    gan(r.hinh, [[0, 0], [5, 0], [10, 0], [10, 10], [0, 10], [0, 5]]);
    expect(r.moi).toEqual([1, 5]);
    expect('loi' in chenGiuaCanh(TUYEN, [3], false)).toBe(true);
  });
  it('xóa nhiều đỉnh giữ >= 3 (vòng) / >= 2 (tuyến)', () => {
    gan(hinh(xoaCacDinh(TUYEN, [1, 2], false)), [[0, 0], [30, 0]]);
    expect(xoaCacDinh(TUYEN, [0, 1, 2], false).loi).toMatch(/ít nhất 2/);
    expect(xoaCacDinh(VUONG, [0, 1], true).loi).toMatch(/ít nhất 3/);
    gan(hinh(xoaCacDinh(VUONG, [2], true)), [[0, 0], [10, 0], [0, 10]]);
  });
});
