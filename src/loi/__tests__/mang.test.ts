import { describe, expect, it } from 'vitest';
import { chuoiNhiPhan, hopBao, lonNhat, nhoNhat, noiVao } from '../mang';
import { dungDaiPhanCach } from '../dai-phan-cach';

describe('mảng an toàn ngăn xếp (lỗi production 20/10: Maximum call stack size exceeded)', () => {
  it('trải 1 triệu phần tử vào push thì sập - noiVao thì không', () => {
    const lon = new Array<number>(1_000_000).fill(1);
    expect(() => [].push(...(lon as never[]))).toThrow(RangeError);
    const d: number[] = [5];
    expect(noiVao(d, lon).length).toBe(1_000_001);
    expect(noiVao([1], new Float32Array([2, 3]))).toEqual([1, 2, 3]);
  });
  it('nhỏ nhất / lớn nhất như Math.min / Math.max, cả mảng rỗng và NaN', () => {
    const lon = Array.from({ length: 500_000 }, (_, i) => Math.sin(i) * i);
    expect(nhoNhat(lon)).toBe(lon.reduce((a, b) => Math.min(a, b)));
    expect(lonNhat(lon)).toBe(lon.reduce((a, b) => Math.max(a, b)));
    expect(nhoNhat([])).toBe(Infinity);
    expect(lonNhat([])).toBe(-Infinity);
    expect(nhoNhat([1, NaN, 0])).toBeNaN();
    expect(lonNhat([3, -1, 7, 2])).toBe(7);
  });
  it('hộp bao', () => {
    expect(hopBao([[1, 5], [-2, 3], [4, -1]])).toEqual([-2, -1, 4, 5]);
  });
  it('chuỗi nhị phân đúng từng byte, 3 MB không sập', () => {
    const b = new Uint8Array(3_000_000); for (let i = 0; i < b.length; i += 1) b[i] = i & 255;
    const s = chuoiNhiPhan(b);
    expect(s.length).toBe(b.length);
    expect(s.charCodeAt(0x80)).toBe(0x80);
    expect(s.charCodeAt(2_999_999)).toBe(2_999_999 & 255);
  });
  it('dải bồn hoa hai bên tuyến 520 m (đúng dữ liệu đã làm sập production) dựng + gom được', () => {
    const diem: Array<[number, number]> = [[-1829.3, -1625.6], [-1871.6, -1633], [-1955.91, -1651.52], [-2001.4, -1662.9], [-2042.6, -1683.8], [-2133, -1736.5], [-2173.9, -1773.5], [-2210.8, -1806.8], [-2242.5, -1831.9], [-2274.2, -1857]];
    const r = dungDaiPhanCach(diem, { kieu: 'bon-hoa', viTri: 'hai-ben' }, 15, () => 0);
    expect(r.vt.length).toBeGreaterThan(120_000);
    const vt: number[] = [];
    expect(() => noiVao(vt, r.vt)).not.toThrow();
    expect(vt.length).toBe(r.vt.length);
  });
});
