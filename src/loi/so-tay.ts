/**
 * SỔ TAY NGƯỜI CHƠI (mục 2.2 "điểm danh / huy hiệu nhẹ", mục 7.3 "danh sách yêu thích") - phần THUẦN, lưu CỤC BỘ ở trình
 * duyệt, không gửi đi đâu (mục 11.4). Hai tập mã địa danh: đã ghé và yêu thích. Dữ liệu hỏng thì coi như rỗng.
 */
type Kho = Pick<Storage, 'getItem' | 'setItem'> | null;
export const KHOA_DA_GHE = 'ban-do-3d.da-ghe';
export const KHOA_YEU_THICH = 'ban-do-3d.yeu-thich';
export const TIEN_TO_KHOA = 'ban-do-3d.';

export const docTap = (kho: Kho, khoa: string): Set<string> => {
  try {
    const x: unknown = JSON.parse(kho?.getItem(khoa) ?? '[]');
    return new Set(Array.isArray(x) ? x.filter((m): m is string => typeof m === 'string' && m.length <= 80).slice(0, 500) : []);
  } catch { return new Set(); }
};
const ghi = (kho: Kho, khoa: string, tap: Set<string>): void => { try { kho?.setItem(khoa, JSON.stringify([...tap])); } catch { /* riêng tư: bỏ qua */ } };

/** Ghi nhận đã ghé. Trả `true` nếu là LẦN ĐẦU (để nơi gọi báo "điểm mới"). */
export const ghiGhe = (kho: Kho, ma: string): boolean => {
  const tap = docTap(kho, KHOA_DA_GHE);
  if (tap.has(ma)) return false;
  tap.add(ma);
  ghi(kho, KHOA_DA_GHE, tap);
  return true;
};

/** Bật / tắt yêu thích. Trả trạng thái SAU khi đổi. */
export const doiYeuThich = (kho: Kho, ma: string): boolean => {
  const tap = docTap(kho, KHOA_YEU_THICH);
  const co = !tap.has(ma);
  if (co) tap.add(ma); else tap.delete(ma);
  ghi(kho, KHOA_YEU_THICH, tap);
  return co;
};

/** Danh hiệu theo tỉ lệ địa danh đã ghé. */
export const danhHieu = (daGhe: number, tong: number): string => {
  const tl = tong > 0 ? daGhe / tong : 0;
  return tl >= 1 ? 'Thổ địa Núi Cấm' : tl >= 0.6 ? 'Nhà thám hiểm' : tl >= 0.25 ? 'Người hành hương' : daGhe > 0 ? 'Du khách' : 'Chưa ghé điểm nào';
};

/** Xoá mọi thứ trang này đã lưu ở máy (nút "Xoá dữ liệu của tôi", mục 11.4). */
export const xoaTatCa = (kho: Pick<Storage, 'length' | 'key' | 'removeItem'> | null): void => {
  if (!kho) return;
  try {
    const khoa: string[] = [];
    for (let i = 0; i < kho.length; i += 1) { const k = kho.key(i); if (k?.startsWith(TIEN_TO_KHOA)) khoa.push(k); }
    for (const k of khoa) kho.removeItem(k);
  } catch { /* bỏ qua */ }
};

/** Lọc + xếp danh sách địa danh cho hộp dịch chuyển: khớp tên không phân biệt dấu / hoa thường; yêu thích lên đầu. */
export const boDau = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
/**
 * Khớp theo TỪNG TỪ: mọi từ gõ vào phải có mặt trong tên (không cần đúng thứ tự, không cần liền nhau) - "cho hao" ra "Chợ An Hảo".
 * `them` = chữ phụ để tìm (loại địa danh, địa chỉ...).
 */
export const locDiaDanh = <T extends { ma: string; ten: string }>(ds: T[], tim: string, yeuThich: Set<string>, them?: (p: T) => string): T[] => {
  const tu = boDau(tim).split(/\s+/).filter(Boolean);
  return ds
    .filter((p) => { const chu = boDau(`${p.ten} ${them ? them(p) : ''}`); return tu.every((k) => chu.includes(k)); })
    .sort((a, b) => Number(yeuThich.has(b.ma)) - Number(yeuThich.has(a.ma)));
};
