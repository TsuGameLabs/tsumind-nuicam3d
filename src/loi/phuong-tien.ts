/**
 * PHƯƠNG TIỆN (Giai đoạn 3, mục 2.2) - phần THUẦN. Đi bộ -> xe đạp -> xe máy -> ô tô du lịch (mô hình tạm bằng khối); cáp treo chờ dữ liệu
 * (cáp treo: người dùng chốt 12/10/2026 chưa làm vì chưa có dữ liệu tuyến). Phương tiện chỉ đổi TỐC ĐỘ và tư thế; va chạm
 * vẫn là viên nang của nhân vật. Xuống nước sâu (đang bơi) thì tự xuống xe.
 */
export type PhuongTien = 'di-bo' | 'xe-dap' | 'xe-may' | 'o-to';
export const THU_TU_PT: PhuongTien[] = ['di-bo', 'xe-dap', 'xe-may', 'o-to'];
export const NHAN_PT: Record<PhuongTien, string> = { 'di-bo': 'Đi bộ', 'xe-dap': 'Xe đạp', 'xe-may': 'Xe máy', 'o-to': 'Ô tô du lịch' };
/** Hệ số nhân tốc độ đi / chạy của nhân vật. */
export const HE_SO_TOC: Record<PhuongTien, number> = { 'di-bo': 1, 'xe-dap': 1.7, 'xe-may': 3.2, 'o-to': 4 };

export const keTiep = (pt: PhuongTien): PhuongTien => THU_TU_PT[(THU_TU_PT.indexOf(pt) + 1) % THU_TU_PT.length];
/** Phương tiện thực dùng: đang bơi thì luôn là đi bộ. */
export const hieuLuc = (pt: PhuongTien, dangBoi: boolean): PhuongTien => (dangBoi ? 'di-bo' : pt);
