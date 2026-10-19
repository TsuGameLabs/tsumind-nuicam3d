import { describe, expect, it } from 'vitest';
import { THAM_SO, doanMuc, hopLe, taoBoTuDong } from '../chat-luong';

describe('mức đồ họa', () => {
  it('đoán theo cấu hình máy; thiếu thông tin thì "vừa"', () => {
    expect(doanMuc({})).toBe('vua');
    expect(doanMuc({ soLoi: 2, boNhoGb: 8 })).toBe('thap');
    expect(doanMuc({ soLoi: 8, boNhoGb: 2 })).toBe('thap');
    expect(doanMuc({ soLoi: 12, boNhoGb: 16 })).toBe('cao');
    expect(doanMuc({ soLoi: 8, boNhoGb: 4, camUng: true })).toBe('thap');
    expect(doanMuc({ soLoi: 8, boNhoGb: 8, camUng: true })).toBe('vua');
  });

  it('tự động: hạ MỘT bậc sau 4 giây dưới ngưỡng, không hạ khi đủ nhanh, không xuống dưới "thấp", không tự nâng', () => {
    const b = taoBoTuDong('cao');
    expect([b.ghi(60), b.ghi(58), b.ghi(61), b.ghi(59)]).toEqual([null, null, null, null]);
    expect([b.ghi(15), b.ghi(18), b.ghi(20), b.ghi(16)]).toEqual([null, null, null, 'vua']);
    expect([b.ghi(10), b.ghi(10), b.ghi(10), b.ghi(10)].at(-1)).toBe('thap');
    expect([b.ghi(5), b.ghi(5), b.ghi(5), b.ghi(5)].at(-1)).toBeNull();
    expect([b.ghi(60), b.ghi(60), b.ghi(60), b.ghi(60)].at(-1)).toBeNull();
    expect(b.muc()).toBe('thap');
  });

  it('tham số tăng dần theo mức; chỉ nhận bốn giá trị lựa chọn', () => {
    expect(THAM_SO.thap.heSoLod).toBeLessThan(THAM_SO.vua.heSoLod);
    expect(THAM_SO.vua.tamNhin).toBeLessThan(THAM_SO.cao.tamNhin);
    expect(hopLe('tu-dong')).toBe(true);
    expect(hopLe('sieu-cao')).toBe(false);
    expect(hopLe(null)).toBe(false);
  });
});
