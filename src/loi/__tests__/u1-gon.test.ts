import { describe, expect, it } from 'vitest';
import { heSoSuong, khoangCachRanh, luoiSuongXa } from '../khoang-cach-xa';

const VUONG: Array<[number, number]> = [[-100, -100], [100, -100], [100, 100], [-100, 100]];
describe('U1 - sương theo khoảng cách tới ranh xã', () => {
  it('hệ số: trong 0, ~60% ở 1,5 km, ~88% ở 4 km, tăng dần, không quá 95%', () => {
    expect(heSoSuong(0)).toBe(0); expect(heSoSuong(-5)).toBe(0);
    expect(heSoSuong(1500)).toBeGreaterThan(0.55); expect(heSoSuong(1500)).toBeLessThan(0.65);
    expect(heSoSuong(4000)).toBeGreaterThan(0.85);
    expect(heSoSuong(1e6)).toBeLessThanOrEqual(0.95);
    expect(heSoSuong(800)).toBeLessThan(heSoSuong(900));
  });
  it('khoảng cách tới ranh: 0 trong đa giác, đúng hình học ngoài', () => {
    expect(khoangCachRanh(0, 0, VUONG)).toBe(0);
    expect(khoangCachRanh(150, 0, VUONG)).toBeCloseTo(50, 9);
    expect(khoangCachRanh(130, 140, VUONG)).toBeCloseTo(50, 9);
  });
  it('lưới: ô trong xã = 0, xa dần thì đậm dần', () => {
    const l = luoiSuongXa(VUONG, { x0: -2000, z0: -2000, x1: 2000, z1: 2000 }, 40, 40);
    expect(l[20 * 40 + 20]).toBe(0);
    expect(l[20 * 40 + 30]).toBeGreaterThan(l[20 * 40 + 25]);
    expect(l[0]).toBeGreaterThan(l[20 * 40 + 30]);
  });
});

describe('U1 - cấu hình 3d=0 (chỉ 2D)', async () => {
  const { docCauHinhUrl, vietCauHinhUrl } = await import('../nhung');
  const { urlNhung } = await import('../../../sdk/ban-do-xa');
  it('3d=0: không 3D, không chơi, bỏ qua che-do=3d; ghi URL giữ được', () => {
    const c = docCauHinhUrl(new URLSearchParams('3d=0&che-do=3d'));
    expect(c.ba).toBe(false); expect(c.cheDo).toBe('2d'); expect(c.choi).toBe(false);
    expect(docCauHinhUrl(new URLSearchParams('')).ba).toBe(true);
    expect(vietCauHinhUrl({ ba: false })).toContain('3d=0');
    expect(urlNhung({ ba: false })).toContain('3d=0');
    expect(urlNhung({ cheDo: '3d' })).not.toContain('3d=0');
  });
});
