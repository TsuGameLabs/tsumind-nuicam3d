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
  'o-to': { rong: 1.8, dai: 4.5 }, 'xe-dien': { rong: 1.5, dai: 4.4 }, 'xe-khach': { rong: 2, dai: 5.4 },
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

export const keTiep = (pt: PhuongTien): PhuongTien => THU_TU_PT[(THU_TU_PT.indexOf(pt) + 1) % THU_TU_PT.length];
/** Phương tiện thực dùng: đang bơi thì luôn là đi bộ. */
export const hieuLuc = (pt: PhuongTien, dangBoi: boolean): PhuongTien => (dangBoi ? 'di-bo' : pt);
