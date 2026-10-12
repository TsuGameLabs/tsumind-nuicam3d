/** Giai đoạn 2 - cấu hình nhân vật và ngày/đêm (phần thuần). */
import { describe, expect, it } from 'vitest';
import { KHOA_NHAN_VAT, MAC_DINH, MAU_AO, chuanHoa, docNhanVat, luuNhanVat } from '../nhan-vat';
import { anhSangLuc, chuGio, chuanGio, laBanNgay } from '../thoi-gian';

describe('cấu hình nhân vật', () => {
  it('dữ liệu rác / thiếu trường về mặc định; chiều cao bị kẹp 1,50 - 1,85', () => {
    expect(chuanHoa(null)).toEqual(MAC_DINH);
    expect(chuanHoa({ gioiTinh: 'robot', toc: 42, da: 99, trangPhuc: '<script>' })).toEqual(MAC_DINH);
    expect(chuanHoa({ cao: 3 }).cao).toBe(1.85);
    expect(chuanHoa({ cao: 0.2 }).cao).toBe(1.5);
    expect(chuanHoa({ gioiTinh: 'nu', trangPhuc: 'ao-dai', mauAo: MAU_AO.length - 1, toc: 'bui' }))
      .toMatchObject({ gioiTinh: 'nu', trangPhuc: 'ao-dai', mauAo: MAU_AO.length - 1, toc: 'bui' });
  });

  it('lưu rồi đọc lại đúng; chưa lưu trả null; kho hỏng không ném', () => {
    const kho = new Map<string, string>();
    const k = { getItem: (x: string) => kho.get(x) ?? null, setItem: (x: string, v: string) => { kho.set(x, v); } };
    expect(docNhanVat(k)).toBeNull();
    luuNhanVat(k, { ...MAC_DINH, gioiTinh: 'nu', trangPhuc: 'ao-ba-ba' });
    expect(docNhanVat(k)).toMatchObject({ gioiTinh: 'nu', trangPhuc: 'ao-ba-ba' });
    kho.set(KHOA_NHAN_VAT, '{hong');
    expect(docNhanVat(k)).toBeNull();
    expect(docNhanVat(null)).toBeNull();
    expect(() => luuNhanVat({ setItem: () => { throw new Error('đầy'); } }, MAC_DINH)).not.toThrow();
  });
});

describe('ngày / đêm', () => {
  it('trưa sáng hơn đêm; đêm không tối đen; mặt trời luôn ở trên đường chân trời của nguồn sáng', () => {
    const trua = anhSangLuc(12);
    const dem = anhSangLuc(1);
    expect(trua.cuongDoMatTroi).toBeGreaterThan(dem.cuongDoMatTroi * 3);
    expect(dem.cuongDoMoiTruong).toBeGreaterThan(0.2);
    for (const g of [0, 3, 6, 9, 12, 15, 18, 21, 23.9]) {
      const a = anhSangLuc(g);
      expect(a.huong[1]).toBeGreaterThan(0);
      expect(Math.hypot(...a.huong)).toBeCloseTo(1, 5);
      for (const m of [...a.troi, ...a.matTroi]) { expect(m).toBeGreaterThanOrEqual(0); expect(m).toBeLessThanOrEqual(1); }
    }
  });

  it('sáng mặt trời ở phía ĐÔNG, chiều ở phía TÂY; nội suy liên tục qua nửa đêm', () => {
    expect(anhSangLuc(7).huong[0]).toBeGreaterThan(0);
    expect(anhSangLuc(17).huong[0]).toBeLessThan(0);
    const a = anhSangLuc(23.99).troi;
    const b = anhSangLuc(0.01).troi;
    expect(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])).toBeLessThan(0.02);
  });

  it('chuẩn giờ và hiển thị', () => {
    expect(chuanGio(25)).toBe(1);
    expect(chuanGio(-1)).toBe(23);
    expect(chuGio(6.5)).toBe('06:30');
    expect(laBanNgay(12)).toBe(true);
    expect(laBanNgay(22)).toBe(false);
  });
});
