/**
 * PHƯƠNG TIỆN (Giai đoạn 3, mục 2.2; mở rộng đợt 13/10/2026 Phase 4) - phần THUẦN. Đi bộ, xe đạp, xe đạp điện, xe máy, xe máy
 * điện, ô tô 7 chỗ, xe điện du lịch, xe khách 16 chỗ; cáp treo chờ dữ liệu tuyến (người dùng chốt 12/10/2026). Phương tiện đổi TỐC
 * ĐỘ, tư thế và mô hình (`tools/blender/xe.py`); va chạm vẫn là viên nang của nhân vật. Xuống nước sâu (đang bơi) thì tự xuống xe.
 */
export type PhuongTien = 'di-bo' | 'xe-dap' | 'xe-dap-dien' | 'xe-may' | 'xe-may-dien' | 'o-to' | 'xe-dien' | 'xe-khach';
export type LoaiXe = Exclude<PhuongTien, 'di-bo'>;
export const THU_TU_PT: PhuongTien[] = ['di-bo', 'xe-dap', 'xe-dap-dien', 'xe-may', 'xe-may-dien', 'o-to', 'xe-dien', 'xe-khach'];
export const CAC_LOAI_XE = THU_TU_PT.filter((p): p is LoaiXe => p !== 'di-bo');
export const NHAN_PT: Record<PhuongTien, string> = {
  'di-bo': 'Đi bộ', 'xe-dap': 'Xe đạp', 'xe-dap-dien': 'Xe đạp điện', 'xe-may': 'Xe máy', 'xe-may-dien': 'Xe máy điện',
  'o-to': 'Ô tô 7 chỗ', 'xe-dien': 'Xe điện du lịch', 'xe-khach': 'Xe khách 16 chỗ',
};
/** Hệ số nhân tốc độ đi / chạy của nhân vật. */
export const HE_SO_TOC: Record<PhuongTien, number> = {
  'di-bo': 1, 'xe-dap': 1.7, 'xe-dap-dien': 2.3, 'xe-may': 3.2, 'xe-may-dien': 2.8, 'o-to': 4.2, 'xe-dien': 3, 'xe-khach': 3.6,
};

const HAI_BANH: ReadonlySet<PhuongTien> = new Set(['xe-dap', 'xe-dap-dien', 'xe-may', 'xe-may-dien']);
/** Xe hai bánh: người lái ngồi yên, lộ ra ngoài. */
export const laHaiBanh = (pt: PhuongTien): boolean => HAI_BANH.has(pt);
/** Chỉ xe đạp có bàn đạp quay (chân đạp theo tốc độ); xe còn lại để chân yên trên gác / sàn. */
export const coBanDap = (pt: PhuongTien): boolean => pt === 'xe-dap';
/** Nửa bề ngang + nửa chiều dài của xe (mét) - dùng cho tránh va chạm ở Phase 5. */
export const KICH_XE: Record<LoaiXe, { rong: number; dai: number }> = {
  'xe-dap': { rong: 0.6, dai: 1.8 }, 'xe-dap-dien': { rong: 0.6, dai: 1.6 }, 'xe-may': { rong: 0.7, dai: 1.9 }, 'xe-may-dien': { rong: 0.7, dai: 1.7 },
  'o-to': { rong: 1.8, dai: 4.5 }, 'xe-dien': { rong: 1.5, dai: 4.4 }, 'xe-khach': { rong: 2, dai: 6 },
};

/** Bảng màu sơn xe thường gặp (trắng, bạc, đen, đỏ, xanh...). Xe của người chơi dùng màu đầu của từng loại. */
export const MAU_SON = ['#f1f1ee', '#b9bec4', '#22262b', '#b3261e', '#1f4f8f', '#0f7b6c', '#d98a1c', '#6d28d9', '#5c6b3a', '#c2185b'];
const MAU_MAC_DINH: Record<LoaiXe, string> = {
  'xe-dap': '#1f4f8f', 'xe-dap-dien': '#d98a1c', 'xe-may': '#b3261e', 'xe-may-dien': '#0f7b6c', 'o-to': '#b9bec4', 'xe-dien': '#0f7b6c', 'xe-khach': '#f1f1ee',
};
export const mauXeNguoiChoi = (loai: LoaiXe): string => MAU_MAC_DINH[loai];
/** Màu sơn của một xe TỰ ĐỘNG từ số ngẫu nhiên tất định `r` trong [0, 1). Xe điện du lịch và xe khách thiên về màu sáng. */
export const mauXeTuDong = (loai: LoaiXe, r: number): string => {
  const bang = loai === 'xe-dien' ? ['#0f7b6c', '#f1f1ee', '#1f4f8f', '#d98a1c'] : loai === 'xe-khach' ? ['#f1f1ee', '#b9bec4', '#1f4f8f', '#b3261e'] : MAU_SON;
  return bang[Math.min(bang.length - 1, Math.floor(Math.max(0, r) * bang.length))];
};
/**
 * Loại xe của một xe TỰ ĐỘNG trên đường từ số ngẫu nhiên `r`: xe máy áp đảo (đúng cảnh đường quê), xe lớn chỉ chạy đường rộng
 * (`rongDuong` mét) - đường dưới 5 m không có ô tô / xe khách.
 */
export const loaiXeTuDong = (r: number, rongDuong: number): LoaiXe => {
  const bang: Array<[LoaiXe, number]> = rongDuong >= 5
    ? [['xe-may', 0.38], ['xe-may-dien', 0.12], ['xe-dap', 0.07], ['xe-dap-dien', 0.08], ['o-to', 0.17], ['xe-dien', 0.1], ['xe-khach', 0.08]]
    : [['xe-may', 0.5], ['xe-may-dien', 0.18], ['xe-dap', 0.16], ['xe-dap-dien', 0.16]];
  let tong = 0;
  for (const [ten, tl] of bang) { tong += tl; if (r < tong) return ten; }
  return 'xe-may';
};

// ---- XE CHỈ CÓ Ở GIAO THÔNG TỰ ĐỘNG (đợt 9 Q7, Z27): xe chở hàng + máy công trình - người chơi không lái (mô hình `tools/blender/xe.py`).
export const XE_CHI_TU_DONG = ['xe-tai', 'xe-ben', 'may-cay', 'may-ui', 'may-xuc', 'can-cau'] as const;
export type LoaiXeTD = LoaiXe | (typeof XE_CHI_TU_DONG)[number];
export const CAC_LOAI_XE_TD: LoaiXeTD[] = [...CAC_LOAI_XE, ...XE_CHI_TU_DONG];
export const KICH_XE_TD: Record<LoaiXeTD, { rong: number; dai: number }> = {
  ...KICH_XE, 'xe-tai': { rong: 1.95, dai: 5.6 }, 'xe-ben': { rong: 2.35, dai: 6.8 }, 'may-cay': { rong: 1.5, dai: 3.8 },
  'may-ui': { rong: 3, dai: 4.7 }, 'may-xuc': { rong: 2.7, dai: 6.4 }, 'can-cau': { rong: 2.4, dai: 7.4 },
};
/** Xe chậm (máy công trình): chạy dưới 20 km/h, chỉ trên đường vùng ruộng / đường thi công. */
export const laMayCongTrinh = (l: LoaiXeTD): boolean => l === 'may-cay' || l === 'may-ui' || l === 'may-xuc';

/**
 * LUẬT LOẠI XE THEO LOẠI ĐƯỜNG (Z27) - xe tự động trên một tuyến từ số tất định `r`:
 *  - đường lớn (>= 6 m, cấp quốc / tỉnh / huyện): thêm xe tải, xe ben, thỉnh thoảng xe cẩu;
 *  - đường ruộng / đường đất cạnh RUỘNG (`ganRuong`): máy cày kéo rơ-moóc là chính, ít máy xúc / máy ủi; không ô tô khách;
 *  - đường đang thi công (`thiCong`, mặt "Đang thi công" ở studio): máy xúc, máy ủi, xe ben, xe cẩu;
 *  - còn lại như cũ (`loaiXeTuDong`). THUẦN.
 */
export const loaiXeTheoDuong = (r: number, d: { rong: number; cap?: string; ganRuong?: boolean; thiCong?: boolean }): LoaiXeTD => {
  const chon = (bang: Array<[LoaiXeTD, number]>): LoaiXeTD => {
    const tong = bang.reduce((t, [, w]) => t + w, 0);
    let c = 0;
    for (const [l, w] of bang) { c += w / tong; if (r < c) return l; }
    return bang[bang.length - 1][0];
  };
  if (d.thiCong) return chon([['may-xuc', 0.3], ['may-ui', 0.25], ['xe-ben', 0.3], ['can-cau', 0.15]]);
  if (d.ganRuong && (d.cap === 'track' || d.cap === 'unclassified' || d.cap === 'path' || d.rong < 5)) return chon([['may-cay', 0.45], ['xe-may', 0.3], ['xe-dap', 0.12], ['may-xuc', 0.07], ['may-ui', 0.06]]);
  if (d.rong >= 6 && (d.cap === 'primary' || d.cap === 'secondary' || d.cap === 'tertiary' || d.cap === 'trunk')) {
    if (r < 0.14) return chon([['xe-tai', 0.6], ['xe-ben', 0.3], ['can-cau', 0.1]]);
    return loaiXeTuDong((r - 0.14) / 0.86, d.rong);
  }
  return loaiXeTuDong(r, d.rong);
};

export const keTiep = (pt: PhuongTien): PhuongTien => THU_TU_PT[(THU_TU_PT.indexOf(pt) + 1) % THU_TU_PT.length];
/** Phương tiện thực dùng: đang bơi thì luôn là đi bộ. */
export const hieuLuc = (pt: PhuongTien, dangBoi: boolean): PhuongTien => (dangBoi ? 'di-bo' : pt);
