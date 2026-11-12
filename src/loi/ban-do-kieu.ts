/**
 * KIỂU BẢN ĐỒ LỚN + MỨC HIỆN TUYẾN ĐƯỜNG (TT1 (c), 12/11/2026) - LÕI THUẦN, không DOM / canvas.
 *
 * Ba kiểu nền đều dựng từ dữ liệu CÓ SẴN trong `public/data/` (ảnh vệ tinh đã vá mây, lưới độ cao DEM, tuyến đường OSM) - không
 * thêm dịch vụ bản đồ nào, không tile của bên thứ ba (tiêu chí 0 đồng).
 *
 * Quy tắc "cấp đường lớn trước": mỗi cấp đường có mức phóng NHỎ NHẤT mà nó bắt đầu hiện - thu nhỏ thì chỉ còn quốc lộ / tỉnh lộ,
 * phóng to dần mới ra đường ấp, ngõ, đường mòn. Nhãn tên đường luôn hiện SAU nét đường của chính cấp đó.
 */

export type KieuBanDo = 've-tinh' | 'dia-hinh' | 'duong-sa';
export const DS_KIEU_BAN_DO: readonly KieuBanDo[] = ['ve-tinh', 'dia-hinh', 'duong-sa'];
export const NHAN_KIEU_BAN_DO: Record<KieuBanDo, string> = { 've-tinh': 'Vệ tinh', 'dia-hinh': 'Địa hình', 'duong-sa': 'Đường sá' };
/** Khóa nhớ lựa chọn (tên khóa nội bộ giữ tiền tố cũ - xem AGENTS.md mục B.4). */
export const KHOA_KIEU_BAN_DO = 'ban-do-3d.kieu-ban-do';

/** Mức phóng nhỏ nhất (1 = toàn xã, 12 = sát nhất) để một CẤP đường bắt đầu hiện. */
export const PHONG_HIEN_DUONG: Record<string, number> = {
  primary: 1, trunk: 1, secondary: 1, tertiary: 1.8, unclassified: 2.6, residential: 4, living_street: 4, service: 6, track: 6, path: 8, footway: 8,
};
/** Cấp lạ (dữ liệu OSM đổi) coi như đường nhỏ. */
export const PHONG_MAC_DINH = 5;
/** Bề rộng nét nhỏ nhất (điểm ảnh canvas) của từng cấp - thu nhỏ hết cỡ thì quốc lộ vẫn còn thấy được. */
export const NET_TOI_THIEU: Record<string, number> = {
  primary: 3.2, trunk: 3.2, secondary: 2.6, tertiary: 2, unclassified: 1.6, residential: 1.3, living_street: 1.3, service: 1, track: 1, path: 0.8, footway: 0.8,
};

/** Cấp đường `cap` có hiện ở mức phóng `k` không. */
export const hienDuong = (cap: string, k: number): boolean => k >= (PHONG_HIEN_DUONG[cap] ?? PHONG_MAC_DINH);

/** Bề rộng nét vẽ (điểm ảnh canvas): ít nhất bằng mức tối thiểu của cấp, lớn hơn thì vẽ đúng bề rộng thật đã quy ra điểm ảnh. */
export const netDuong = (cap: string, rongAnh: number): number =>
  Math.min(26, Math.max(NET_TOI_THIEU[cap] ?? 1, rongAnh));

/** Nhãn TÊN ĐƯỜNG: chỉ khi nét đường của cấp đó đã hiện và đã phóng đủ to để chữ không rối. */
export const hienNhanDuong = (cap: string, k: number): boolean => k >= Math.max(2.6, PHONG_HIEN_DUONG[cap] ?? PHONG_MAC_DINH);

/** Nhãn TÊN ĐỊA DANH trên bản đồ lớn (giữ nguyên quy tắc cũ: hiện khi đã phóng to). */
export const hienNhanPoi = (k: number): boolean => k >= 2;

const laKieu = (x: unknown): x is KieuBanDo => DS_KIEU_BAN_DO.includes(x as KieuBanDo);
/** Kiểu bản đồ đã lưu; chưa chọn / giá trị lạ -> Địa hình (nền tự vẽ, luôn có kể cả khi ảnh vệ tinh hỏng). */
export const docKieuBanDo = (kho: Pick<Storage, 'getItem'> | null): KieuBanDo => {
  try { const x = kho?.getItem(KHOA_KIEU_BAN_DO); return laKieu(x) ? x : 'dia-hinh'; } catch { return 'dia-hinh'; }
};
export const luuKieuBanDo = (kho: Pick<Storage, 'setItem'> | null, k: KieuBanDo): void => {
  try { kho?.setItem(KHOA_KIEU_BAN_DO, laKieu(k) ? k : 'dia-hinh'); } catch { /* riêng tư: bỏ qua */ }
};
