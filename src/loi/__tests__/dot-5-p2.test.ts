import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buocLoXo, buocLoXoGoc, deMem, matNguoiLai, nangCung, quyGoc, thoiGianChuyen } from '../chuyen-canh';
import { nghiengXe, thamSoXe } from '../lai-xe';

describe('Đợt 5 P2 - lò xo tới hạn', () => {
  it('về đích, không vượt quá, cùng kết quả ở 20 và 120 khung/giây', () => {
    const chay = (fps: number) => { let s = { x: 0, v: 0 }; let max = 0; for (let i = 0; i < fps * 2; i += 1) { s = buocLoXo(s, 1, 9, 1 / fps); max = Math.max(max, s.x); } return { s, max }; };
    const a = chay(20); const b = chay(120);
    expect(a.s.x).toBeCloseTo(1, 3);
    expect(a.max).toBeLessThanOrEqual(1 + 1e-9);
    expect(Math.abs(a.s.x - b.s.x)).toBeLessThan(1e-6);
  });
  it('đích đổi liên tục (bẻ lái đều): bước góc mỗi khung đều nhau, không khựng / vọt', () => {
    let s = { x: 0, v: 0 }; let dich = 0; const buoc: number[] = [];
    for (let i = 0; i < 240; i += 1) { dich += 0.6 / 60; const cu = s.x; s = buocLoXoGoc(s, dich, 9, 1 / 60); buoc.push(s.x - cu); }
    const cuoi = buoc.slice(120);
    expect(Math.max(...cuoi) - Math.min(...cuoi)).toBeLessThan(1e-4);
  });
  it('góc đi đường ngắn nhất qua mốc pi', () => {
    const s = buocLoXoGoc({ x: 3.1, v: 0 }, -3.1, 9, 1);
    expect(Math.abs(quyGoc(s.x - -3.1))).toBeLessThan(0.01);
    expect(s.x).toBeGreaterThan(3.1);
  });
});

describe('Đợt 5 P2 - chuyển cảnh', () => {
  it('dễ vào dễ ra: 0, 0.5, 1 và đơn điệu', () => {
    expect(deMem(0)).toBe(0); expect(deMem(1)).toBe(1); expect(deMem(0.5)).toBeCloseTo(0.5);
    for (let t = 0; t < 1; t += 0.05) expect(deMem(t + 0.05)).toBeGreaterThanOrEqual(deMem(t));
  });
  it('thời lượng 0,55 - 1,6 giây; giảm chuyển động = 0', () => {
    expect(thoiGianChuyen(0, 0, false)).toBe(0.55);
    expect(thoiGianChuyen(500, 3, false)).toBe(1.6);
    expect(thoiGianChuyen(10, 3, true)).toBe(0);
  });
  it('đường bay nâng ở giữa, bằng 0 ở hai đầu', () => {
    expect(nangCung(0, 10)).toBe(0);
    expect(nangCung(1, 10)).toBeCloseTo(0);
    expect(nangCung(0.5, 10)).toBeGreaterThan(1);
  });
  it('mở "Nhân vật của bạn" chờ camera bay xong mới hiện hộp', () => {
    const ma = readFileSync('src/main.ts', 'utf8');
    // Đợt 8 P2 (Y14): camera QUAY VÒNG ra trước mặt (xoayMo), xong mới mở hộp.
    expect(ma).toContain('if (xoayMo.t >= 1 && !chuyen) { xoayMo = null; moHopNvNgay(); }');
    expect(ma).not.toMatch(/const moTaoNv = \(\) => \{[^}]*moHop\(hopNv\)/);
  });
});

describe('Đợt 5 P2 - camera thứ nhất trên xe + lùi xe', () => {
  it('mắt người lái tính trong hệ xe từ mốc yên', () => {
    const m = matNguoiLai({ x: 0, y: 0.8, z: 0.1 }, 1.7, false);
    expect(m.y).toBeCloseTo(0.8 + 0.748, 3);
    expect(m.z).toBeCloseTo(0.3);
  });
  it('camera không còn đọc xương đầu khi ngồi xe', () => {
    const ma = readFileSync('src/main.ts', 'utf8');
    expect(ma).not.toContain('if (dauNl && ngoi)');
    expect(ma).toContain('matNguoiLai(');
  });
  it('lùi xe hai bánh không nghiêng thân', () => {
    const ts = thamSoXe('xe-may');
    expect(nghiengXe({ huong: 0, toc: -1.6, lai: 0.5 }, ts)).toBe(0);
    expect(Math.abs(nghiengXe({ huong: 0, toc: 8, lai: 0.3 }, ts))).toBeGreaterThan(0.1);
  });
  it('ngoái đầu khi lùi: xương đầu vào daChinh (không cộng dồn)', () => {
    const ma = readFileSync('src/the-gioi/mo-hinh.ts', 'utf8');
    const i = ma.indexOf('if (ngoi.quayDau && dauX)');
    const doan = ma.slice(i, i + 900);
    expect(doan.indexOf('daChinh.push')).toBeGreaterThan(0);
    expect(doan.indexOf('daChinh.push')).toBeLessThan(doan.indexOf('xoayQuanhTruc(dauX'));
  });
});
