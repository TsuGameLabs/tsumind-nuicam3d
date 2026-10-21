import { describe, expect, it } from 'vitest';
import { diemThaAnToan, docLenhChoi, docSuKienChoi, goiChoi, laCheDoNhung } from '../choi-nhung';

describe('P4 - chế độ chơi nhúng (thuần)', () => {
  it('nhận đường /nhung-choi (có / không .html, dấu /) và tham số che-do', () => {
    expect(laCheDoNhung('/nhung-choi')).toBe(true);
    expect(laCheDoNhung('/nhung-choi.html')).toBe(true);
    expect(laCheDoNhung('/nhung-choi/')).toBe(true);
    expect(laCheDoNhung('/tham-quan')).toBe(false);
    expect(laCheDoNhung('/tham-quan.html', '?che-do=nhung-choi')).toBe(true);
  });
  it('điểm thả an toàn: đứng được -> giữ; không -> điểm đứng được GẦN NHẤT theo vòng', () => {
    expect(diemThaAnToan(5, 5, () => true)).toEqual({ x: 5, z: 5 });
    // Hồ tròn bán kính 50 quanh gốc: điểm giữa hồ -> ra mép hồ (~51-53 m), không xa hơn.
    const ho = (x: number, z: number) => Math.hypot(x, z) > 50;
    const p = diemThaAnToan(0, 0, ho)!;
    expect(Math.hypot(p.x, p.z)).toBeGreaterThan(50);
    expect(Math.hypot(p.x, p.z)).toBeLessThan(54);
    // Gần mép đông: đi về phía đông (gần nhất), không vòng qua tâm.
    const q = diemThaAnToan(45, 0, ho)!;
    expect(q.x).toBeGreaterThan(45);
    expect(diemThaAnToan(0, 0, () => false, 3, 30)).toBeNull();
    // Tất định.
    expect(diemThaAnToan(0, 0, ho)).toEqual(diemThaAnToan(0, 0, ho));
  });
  it('tin nhắn cha <-> con: chỉ đúng kênh, số hợp lệ', () => {
    expect(docLenhChoi(goiChoi({ lenh: 'vaoDiem', x: 1, z: 2, huong: 0.5, vienAp: false }))).toEqual({ lenh: 'vaoDiem', x: 1, z: 2, huong: 0.5, vienAp: false });
    expect(docLenhChoi({ lenh: 'vaoDiem', x: 1, z: 2 })).toBeNull();
    expect(docLenhChoi(goiChoi({ lenh: 'vaoDiem', x: 'a', z: 2 }))).toBeNull();
    expect(docLenhChoi(goiChoi({ lenh: 'vaoDiem', x: Infinity, z: 2 }))).toBeNull();
    expect(docLenhChoi(goiChoi({ lenh: 'dung' }))).toEqual({ lenh: 'dung' });
    expect(docSuKienChoi(goiChoi({ su: 'veBanDo', x: 3, z: 4, huong: 1 }))).toEqual({ su: 'veBanDo', x: 3, z: 4, huong: 1 });
    expect(docSuKienChoi(goiChoi({ su: 'sanSang' }))).toEqual({ su: 'sanSang' });
    expect(docSuKienChoi(goiChoi({ su: 'la' }))).toBeNull();
    expect(docSuKienChoi(null)).toBeNull();
  });
});
