import { describe, expect, it } from 'vitest';
import { daToi, giamChan, log2Lan, TI_LE_NAC, vanTocPhim } from '../chuyen-dong-muot';

const chay = (tu: number, dich: number, T: number, dt: number, giay: number) => {
  const vt = { v: 0 }; let x = tu; const ds: number[] = [];
  for (let t = 0; t < giay; t += dt) { x = giamChan(x, dich, vt, T, dt); ds.push(x); }
  return { x, ds, vt };
};

describe('T1 - giảm chấn tới hạn', () => {
  it('tiến dần về đích, không vượt, không lùi', () => {
    const { x, ds } = chay(0, 100, 0.2, 1 / 60, 2);
    expect(x).toBeCloseTo(100, 3);
    for (let i = 1; i < ds.length; i += 1) { expect(ds[i]).toBeGreaterThanOrEqual(ds[i - 1]); expect(ds[i]).toBeLessThanOrEqual(100); }
    // Mượt: không bước nào quá 1/5 quãng đường (một nấc lăn đi qua ít nhất 5 khung).
    let buocLon = 0; for (let i = 1; i < ds.length; i += 1) buocLon = Math.max(buocLon, ds[i] - ds[i - 1]);
    expect(buocLon).toBeLessThan(20);
  });
  it('độc lập tốc độ khung hình: 30 / 60 / 144 khung/giây cùng vị trí sau 0,3 giây (lệch < 2%)', () => {
    const a = chay(0, 100, 0.2, 1 / 30, 0.3).x; const b = chay(0, 100, 0.2, 1 / 60, 0.3).x; const c = chay(0, 100, 0.2, 1 / 144, 0.3).x;
    expect(Math.abs(a - b)).toBeLessThan(2); expect(Math.abs(c - b)).toBeLessThan(2);
  });
  it('khung rất dài (máy chậm 1 khung/giây) vẫn không vượt đích', () => {
    const vt = { v: 0 };
    expect(giamChan(0, 100, vt, 0.2, 1)).toBeLessThanOrEqual(100);
    expect(giamChan(5, 5, { v: 0 }, 0.2, 0)).toBe(5);
  });
  it('daToi', () => { expect(daToi(99.99, 100, { v: 0 }, 0.05)).toBe(true); expect(daToi(90, 100, { v: 0 }, 0.05)).toBe(false); });
});

describe('T1 - vận tốc phím giữ + lăn chuột', () => {
  it('giữ phím: tăng tốc mềm tới tốc độ đích, nhả: hãm mềm về 0', () => {
    let v = 0;
    for (let i = 0; i < 6; i += 1) v = vanTocPhim(v, 1, 100, 1 / 60);
    expect(v).toBeGreaterThan(30); expect(v).toBeLessThan(100);
    for (let i = 0; i < 120; i += 1) v = vanTocPhim(v, 1, 100, 1 / 60);
    expect(v).toBeCloseTo(100, 1);
    for (let i = 0; i < 240; i += 1) v = vanTocPhim(v, 0, 100, 1 / 60);
    expect(v).toBe(0);
  });
  it('một nấc con lăn = x1,2; dòng / trang chuẩn hóa; tối đa 3 nấc / sự kiện; chụm nhạy riêng', () => {
    expect(2 ** log2Lan(100, 0, 600)).toBeCloseTo(TI_LE_NAC, 6);
    expect(2 ** log2Lan(-100, 0, 600)).toBeCloseTo(1 / TI_LE_NAC, 6);
    expect(log2Lan(2.5, 1, 600)).toBeCloseTo(log2Lan(100, 0, 600), 6);
    expect(2 ** log2Lan(5000, 0, 600)).toBeCloseTo(TI_LE_NAC ** 3, 6);
    expect(log2Lan(10, 0, 600, true)).toBeCloseTo(0.1, 6);
  });
});
