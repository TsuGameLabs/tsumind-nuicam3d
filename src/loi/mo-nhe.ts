/**
 * MỞ NHẸ (LO-0130): phiên trước chết vì đồ họa (mất ngữ cảnh WebGL không khôi phục, tiến trình vẽ bị giết vì hết bộ nhớ) thì phiên kế
 * bắt đầu ở đồ họa Thấp, kể cả khi người chơi chọn tay mức cao. Chỉ MỘT phiên: không ghi đè lựa chọn đã lưu. THUẦN.
 * Hai nguồn: cờ trong kho (trang tự tải lại) và `?nhe=1` (vỏ Android mở lại sau khi tiến trình vẽ chết - lúc đó trang không kịp ghi cờ).
 */
export const KHOA_MO_NHE = 'ban-do-3d.mo-nhe';
type Kho = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const datMoNhe = (kho: Kho | null): void => { try { kho?.setItem(KHOA_MO_NHE, '1'); } catch { /* riêng tư */ } };

/** Đọc rồi xóa cờ. */
export const layMoNhe = (timKiem: string, kho: Kho | null): boolean => {
  let co = new URLSearchParams(timKiem).get('nhe') === '1';
  try { if (kho?.getItem(KHOA_MO_NHE) === '1') { co = true; kho.removeItem(KHOA_MO_NHE); } } catch { /* riêng tư */ }
  return co;
};
