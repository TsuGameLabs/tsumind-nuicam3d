/**
 * Vai trò của STUDIO (đợt 4, Phase C3) phía giao diện - CÙNG bảng với Worker (`workers/api/src/studio.ts`). Giao diện chỉ ẩn / hiện
 * nút; quyền THẬT kiểm ở Worker, nên lệch ở đây chỉ làm nút hiện ra rồi bị máy chủ từ chối 403, không mở lỗ nào.
 */
export type VaiTro = 'quan-tri' | 'bien-tap' | 'tham-dinh' | 'xuat-ban' | 'giam-sat' | 'agent' | 'nguoi-xem';
export const nhanVaiTro: Record<VaiTro, string> = {
  'quan-tri': 'Quản trị', 'bien-tap': 'Biên tập', 'tham-dinh': 'Thẩm định pháp lý', 'xuat-ban': 'Xuất bản', 'giam-sat': 'Giám sát', agent: 'Agent (chỉ xem)', 'nguoi-xem': 'Người xem (chỉ xem studio)',
};
export interface Quyen { sua: boolean; xuatBan: boolean; giamSat: boolean; quanTri: boolean }
export const quyenCua = (ds: readonly VaiTro[]): Quyen => ({
  sua: ds.includes('quan-tri') || ds.includes('bien-tap'),
  xuatBan: ds.includes('quan-tri') || ds.includes('xuat-ban'),
  giamSat: ds.includes('quan-tri') || ds.includes('giam-sat'),
  quanTri: ds.includes('quan-tri'),
});

export interface NhanSu { hoTen: string; chucVu: string | null; sdt: string | null }
/** Ô nhân sự của form đơn vị: mỗi dòng "Họ tên | Chức vụ | SĐT" (hai cột sau tùy chọn); dòng không có tên bị bỏ. */
export const docNhanSu = (s: string): NhanSu[] => s.split('\n').map((d) => d.split('|').map((x) => x.trim())).filter((c) => c[0]).map(([hoTen, chucVu, sdt]) => ({ hoTen, chucVu: chucVu || null, sdt: sdt || null }));
export const vietNhanSu = (ds: readonly NhanSu[]): string => ds.map((n) => [n.hoTen, n.chucVu ?? '', n.sdt ?? ''].join(' | ').replace(/( \| )+$/, '')).join('\n');
