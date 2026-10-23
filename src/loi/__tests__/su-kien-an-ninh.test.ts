/** Q0 (23/10/2026): nhãn bảng "Sự kiện an ninh gần đây" ở thẻ Bảo mật studio. */
import { describe, expect, it } from 'vitest';
import { nhanLoaiSuKien, nhanMucSuKien, tomTatChiTiet } from '../su-kien-an-ninh';

describe('sự kiện an ninh', () => {
  it('nhãn loại / mức; mã lạ hiện nguyên', () => {
    expect(nhanLoaiSuKien('ip-bi-chan')).toBe('IP / quốc gia trong danh sách chặn');
    expect(nhanLoaiSuKien('loai-moi')).toBe('loai-moi');
    expect(nhanMucSuKien('khach-la')).toBe('Khách lạ');
    expect(nhanMucSuKien('x')).toBe('x');
  });
  it('tóm tắt chi tiết của từng nguồn ghi', () => {
    expect(tomTatChiTiet(JSON.stringify({ diem: 6, lyDo: ['ua-cong-cu', 'thieu-origin', 'la'] }))).toBe('6 điểm - UA công cụ dòng lệnh, ghi thiếu Origin, la');
    expect(tomTatChiTiet(JSON.stringify({ quyTac: 'CB-3' }))).toBe('quy tắc CB-3');
    expect(tomTatChiTiet(JSON.stringify({ diem: 0, lyDo: [], nguon: '' }))).toBe('0 điểm - nguồn (trống)');
  });
  it('trống / JSON hỏng / không phải đối tượng: không ném', () => {
    expect(tomTatChiTiet(null)).toBe('');
    expect(tomTatChiTiet('{hong')).toBe('{hong');
    expect(tomTatChiTiet('[1]')).toBe('[1]');
    expect(tomTatChiTiet('{"a":1}')).toBe('{"a":1}');
  });
});
