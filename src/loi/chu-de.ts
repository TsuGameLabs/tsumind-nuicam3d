/**
 * CHỦ ĐỀ SÁNG / TỐI (phase X1, 26/10/2026) - LÕI THUẦN. Studio + trang quản trị: SÁNG mặc định, lần đầu theo `prefers-color-scheme`,
 * người dùng bấm nút thì nhớ theo máy (`localStorage`). Token màu ở `src/chung/thiet-ke.css` (thuộc tính `data-chu-de` trên `<html>`).
 */
export type ChuDe = 'sang' | 'toi';
export const KHOA_CHU_DE = 'nc3d-chu-de';

/** Đọc giá trị đã lưu (chuỗi lạ / null = chưa chọn -> theo hệ điều hành). */
export const docChuDe = (luu: string | null): ChuDe | null => (luu === 'sang' || luu === 'toi' ? luu : null);

/** Chủ đề dùng: đã chọn > hệ điều hành tối > sáng. */
export const chonChuDe = (luu: string | null, heToi: boolean): ChuDe => docChuDe(luu) ?? (heToi ? 'toi' : 'sang');

export const doiChuDe = (cd: ChuDe): ChuDe => (cd === 'sang' ? 'toi' : 'sang');

/** Nhãn + tooltip của nút (nút cho biết chủ đề SẼ chuyển sang). */
export const nhanNutChuDe = (cd: ChuDe): { chu: string; goiY: string } =>
  cd === 'sang' ? { chu: 'Tối', goiY: 'Chuyển giao diện TỐI (nhớ trên máy này)' } : { chu: 'Sáng', goiY: 'Chuyển giao diện SÁNG (nhớ trên máy này)' };
