/**
 * CHIA SẺ VỊ TRÍ (mục 7.4) - phần THUẦN: liên kết `tham-quan.html?x=..&z=..` (mét trong hệ toạ độ cảnh, số nguyên) đưa người
 * mở tới đúng chỗ đó. Số đọc từ URL là dữ liệu KHÔNG TIN ĐƯỢC: chỉ nhận số hữu hạn; có nằm trong xã không thì nơi gọi kiểm.
 */
export const taoLienKet = (goc: string, x: number, z: number): string => `${goc}/tham-quan.html?x=${Math.round(x)}&z=${Math.round(z)}`;

export const docLienKet = (truyVan: string): { x: number; z: number } | null => {
  const q = new URLSearchParams(truyVan);
  const [tx, tz] = [q.get('x'), q.get('z')];
  if (tx === null || tz === null || !/^-?\d{1,6}$/.test(tx) || !/^-?\d{1,6}$/.test(tz)) return null;
  return { x: Number(tx), z: Number(tz) };
};
