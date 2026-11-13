/**
 * ST7 (13/11/2026) - TRÌNH DỰNG FORM ĐẦY ĐỦ: LƯỢC ĐỒ TRƯỜNG + DANH MỤC DROPDOWN (lõi thuần - Worker api, studio, vitest dùng chung).
 *
 * - LƯỢC ĐỒ (`LuocDoForm`) của từng loại tài nguyên: nhóm (thứ tự, số cột) + trường (khóa, nhãn, kiểu, bắt buộc, danh mục, mặc định,
 *   ràng buộc, nhóm, độ rộng, ẩn). Thứ tự trong mảng = thứ tự trên form. Mỗi trường có `id` BẤT BIẾN: đổi khóa = cùng id khác khóa
 *   (di trú dữ liệu theo id, không đoán theo tên).
 * - TRƯỜNG LÕI (`TRUONG_LOI`) gắn với cột D1 và / hoặc trò chơi đang đọc: khóa, kiểu, danh mục, ràng buộc lấy từ MÃ (máy khách không
 *   đổi được); quản trị chỉ đổi nhãn, gợi ý, nhóm, thứ tự, độ rộng, siết "bắt buộc", ẩn (trừ trường bắt buộc). Đổi khóa / kiểu / xóa
 *   trường lõi -> CHẶN ở bản xem trước di trú (`xemTruocDiTru`).
 * - TRƯỜNG TUỲ BIẾN lưu trong cột JSON `thuoc_tinh` của bản ghi. Đổi khóa / kiểu / ràng buộc / xóa -> xem trước: đếm bản ghi bị ảnh
 *   hưởng + giá trị KHÔNG chuyển được (mất dữ liệu phải xác nhận rõ); xuất bản thì `diTruThuocTinh` chuyển từng bản ghi trong CÙNG lô.
 * - DANH MỤC (`BoDanhMuc`): mục dropdown (thêm / sửa nhãn / xóa / sắp xếp / ẩn). Mục HỆ THỐNG (trò chơi hiểu mã) chỉ ẩn / đổi nhãn,
 *   không xóa; xóa mục đang được bản ghi dùng -> chặn. Ẩn = không hiện khi chọn mới, bản ghi cũ vẫn giữ và vẫn hiện nhãn.
 * - Lược đồ / danh mục có PHIÊN BẢN (D1 `luoc_do`, `danh_muc`); hoàn tác = xuất bản lại nội dung bản cũ qua đúng bản xem trước này.
 */

import { NHOM_DICH_VU_GOC } from './gia-dich-vu';
import { BAN_KINH, LOAI_HINH_NGUOI_CHOI_GOC, LOAI_SAN_PHAM_GOC, SO_LUONG_ROI, THUONG } from './tai-san';

export const LOAI_TAI_NGUYEN = ['dia-danh', 'don-vi', 'npc', 'mo-hinh', 'nhiem-vu', 'vat-pham', 'dich-vu', 'san-pham'] as const;
export type LoaiTaiNguyen = (typeof LOAI_TAI_NGUYEN)[number];
export const NHAN_LOAI_TN: Record<LoaiTaiNguyen, string> = {
  'dia-danh': 'Địa danh', 'don-vi': 'Cơ quan, đơn vị', npc: 'NPC', 'mo-hinh': 'Mô hình 3D', 'nhiem-vu': 'Nhiệm vụ', 'vat-pham': 'Vật phẩm',
  'dich-vu': 'Dịch vụ (giá)', 'san-pham': 'Sản phẩm địa phương',
};
/** Loại có bản ghi trong D1 (có cột `thuoc_tinh`) - các loại khác: lược đồ soạn sẵn cho trang Tài sản & Nhiệm vụ. */
export const LOAI_CO_BAN_GHI: readonly LoaiTaiNguyen[] = ['dia-danh', 'don-vi', 'dich-vu', 'vat-pham', 'san-pham', 'nhiem-vu'];

export const KIEU_TRUONG = ['chu', 'van-ban', 'so', 'chon', 'tich', 'lien-ket', 'ngay'] as const;
export type KieuTruong = (typeof KIEU_TRUONG)[number];
export const NHAN_KIEU: Record<KieuTruong | 'dac-biet', string> = {
  chu: 'Chữ một dòng', 'van-ban': 'Đoạn văn', so: 'Số', chon: 'Chọn từ danh mục', tich: 'Có / không', 'lien-ket': 'Liên kết (http/https)',
  ngay: 'Ngày', 'dac-biet': 'Điều khiển riêng',
};
export type GiaTri = string | number | boolean;

export interface TruongForm {
  id: string; khoa: string; nhan: string; kieu: KieuTruong | 'dac-biet';
  goiY?: string; batBuoc?: boolean; danhMuc?: string; nhanRong?: string; macDinh?: GiaTri | null;
  tran?: number; min?: number; max?: number; nguyen?: boolean;
  nhom: string; rong: 1 | 2; an?: boolean;
  /** Chỉ máy chủ / mã gắn (suy từ `id` 'loi-...'), không tin máy khách. */
  loi?: boolean;
}
export interface NhomForm { id: string; nhan: string; soCot: 1 | 2 }
export interface LuocDoForm { loai: LoaiTaiNguyen; nhom: NhomForm[]; truong: TruongForm[] }

export interface MucDanhMuc { ma: string; nhan: string; an?: boolean; heThong?: boolean }
export interface BoDanhMuc { ma: string; nhan: string; heThong?: boolean; muc: MucDanhMuc[] }

// ------------------------------------------------------------------------------------------------ danh mục gốc (mã hệ thống)
const mucHt = (ds: Record<string, string>): MucDanhMuc[] => Object.entries(ds).map(([ma, nhan]) => ({ ma, nhan, heThong: true }));
/** Bộ danh mục HỆ THỐNG: trò chơi / Worker hiểu các mã này (`src/loi/poi.ts`). Quản trị thêm mục mới, đổi nhãn, ẩn - không xóa mục gốc. */
export const DANH_MUC_GOC: readonly BoDanhMuc[] = [
  { ma: 'loai-dia-danh', nhan: 'Loại địa danh', heThong: true, muc: mucHt({ 'tham-quan': 'Tham quan', 'tin-nguong': 'Tín ngưỡng', 'dinh-nui': 'Đỉnh núi', 'diem-ngam': 'Điểm ngắm', 'di-tich': 'Di tích', moc: 'Mốc', 'tram-kiem-soat': 'Trạm kiểm soát', 'vi-tri-camera': 'Vị trí camera (chỉ studio)' }) },
  { ma: 'kieu-cong-trinh', nhan: 'Kiểu công trình', heThong: true, muc: mucHt({ 'tru-so': 'Trụ sở', 'cong-an': 'Công an', 'y-te': 'Y tế', 'truong-hoc': 'Trường học', cho: 'Chợ', 'chua-khmer': 'Chùa Khmer', chua: 'Chùa', khac: 'Khác' }) },
  // ST8: nhóm mục ở trang Giá dịch vụ (`src/loi/gia-dich-vu.ts`).
  { ma: 'nhom-dich-vu', nhan: 'Nhóm dịch vụ', heThong: true, muc: mucHt(NHOM_DICH_VU_GOC) },
  // ST9: loại sản phẩm địa phương (`src/loi/tai-san.ts`) + loại hình người chơi (hồ sơ nhân vật NV1).
  { ma: 'loai-san-pham', nhan: 'Loại sản phẩm địa phương', heThong: true, muc: mucHt(LOAI_SAN_PHAM_GOC) },
  { ma: 'loai-hinh-nguoi-choi', nhan: 'Loại hình người chơi', heThong: true, muc: mucHt(LOAI_HINH_NGUOI_CHOI_GOC) },
];

// ------------------------------------------------------------------------------------------------ trường lõi
interface DinhNghiaLoi {
  khoa: string; nhan: string; kieu: KieuTruong | 'dac-biet'; nhom: string; rong: 1 | 2;
  batBuocCung?: boolean; danhMuc?: string; nhanRong?: string; tran?: number; min?: number; max?: number; nguyen?: boolean;
  /** Trò chơi đọc trường này qua gói công khai (ngoài lý do gắn cột D1). */
  troChoiDoc?: boolean; goiY?: string; macDinh?: GiaTri;
}
const NHOM_GOC: NhomForm[] = [
  { id: 'chung', nhan: 'Thông tin chung', soCot: 2 }, { id: 'vi-tri', nhan: 'Vị trí', soCot: 2 },
  // ST9: nhóm của vật phẩm / nhiệm vụ (chỉ hiện ở loại có trường lõi trong nhóm - `luocDoGoc` lọc).
  { id: 'buoc', nhan: 'Các bước', soCot: 1 }, { id: 'thuong', nhan: 'Phần thưởng', soCot: 2 }, { id: 'lich', nhan: 'Lịch bật / tắt', soCot: 2 },
  { id: 'hien-thi', nhan: 'Hiển thị', soCot: 2 }, { id: 'them', nhan: 'Thuộc tính thêm', soCot: 2 },
];
export const TRUONG_LOI: Record<LoaiTaiNguyen, readonly DinhNghiaLoi[]> = {
  'dia-danh': [
    { khoa: 'ten', nhan: 'Tên', kieu: 'chu', nhom: 'chung', rong: 2, batBuocCung: true, tran: 200, troChoiDoc: true },
    { khoa: 'loai', nhan: 'Loại', kieu: 'chon', nhom: 'chung', rong: 1, batBuocCung: true, danhMuc: 'loai-dia-danh', troChoiDoc: true, macDinh: 'tham-quan' },
    { khoa: 'moTa', nhan: 'Mô tả', kieu: 'van-ban', nhom: 'chung', rong: 2, tran: 2000, troChoiDoc: true },
    { khoa: 'lienKet', nhan: 'Liên kết (http/https)', kieu: 'lien-ket', nhom: 'chung', rong: 2, tran: 500, troChoiDoc: true },
    { khoa: 'nhan', nhan: 'Nhãn (cách nhau dấu phẩy)', kieu: 'dac-biet', nhom: 'chung', rong: 2 },
    { khoa: 'anh', nhan: 'Ảnh (PNG / JPEG / WebP)', kieu: 'dac-biet', nhom: 'chung', rong: 2 },
    { khoa: 'viDo', nhan: 'Vĩ độ', kieu: 'so', nhom: 'vi-tri', rong: 1, batBuocCung: true, min: 10.2, max: 10.8, troChoiDoc: true },
    { khoa: 'kinhDo', nhan: 'Kinh độ', kieu: 'so', nhom: 'vi-tri', rong: 1, batBuocCung: true, min: 104.7, max: 105.3, troChoiDoc: true },
    { khoa: 'thuTu', nhan: 'Thứ tự (trống = giữ nguyên / cuối danh sách)', kieu: 'so', nhom: 'hien-thi', rong: 1, min: 0, max: 1e6, nguyen: true },
    { khoa: 'hienThi', nhan: 'Hiện trong trò chơi', kieu: 'tich', nhom: 'hien-thi', rong: 1, troChoiDoc: true, macDinh: true },
  ],
  'don-vi': [
    { khoa: 'ten', nhan: 'Tên đơn vị', kieu: 'chu', nhom: 'chung', rong: 2, batBuocCung: true, tran: 300, troChoiDoc: true },
    { khoa: 'loai', nhan: 'Loại', kieu: 'chu', nhom: 'chung', rong: 1, tran: 200, troChoiDoc: true },
    { khoa: 'kieu', nhan: 'Kiểu công trình', kieu: 'chon', nhom: 'chung', rong: 1, danhMuc: 'kieu-cong-trinh', nhanRong: '(tự đoán theo tên)', troChoiDoc: true },
    { khoa: 'diaChi', nhan: 'Địa chỉ', kieu: 'chu', nhom: 'chung', rong: 2, tran: 500, troChoiDoc: true },
    { khoa: 'gioLamViec', nhan: 'Giờ làm việc', kieu: 'chu', nhom: 'chung', rong: 2, tran: 300, troChoiDoc: true },
    { khoa: 'sdt', nhan: 'Số điện thoại cơ quan (công khai)', kieu: 'chu', nhom: 'chung', rong: 1, tran: 40, troChoiDoc: true },
    { khoa: 'moTa', nhan: 'Mô tả', kieu: 'van-ban', nhom: 'chung', rong: 2, tran: 2000, troChoiDoc: true },
    { khoa: 'nhanSu', nhan: 'Nhân sự công khai - mỗi dòng: Họ tên | Chức vụ | SĐT', kieu: 'dac-biet', nhom: 'chung', rong: 2, troChoiDoc: true },
    { khoa: 'viDo', nhan: 'Vĩ độ', kieu: 'so', nhom: 'vi-tri', rong: 1, batBuocCung: true, min: 10.2, max: 10.8, troChoiDoc: true },
    { khoa: 'kinhDo', nhan: 'Kinh độ', kieu: 'so', nhom: 'vi-tri', rong: 1, batBuocCung: true, min: 104.7, max: 105.3, troChoiDoc: true },
    { khoa: 'tenCong', nhan: 'Tên trên cổng (trống = tên đơn vị)', kieu: 'chu', nhom: 'hien-thi', rong: 2, tran: 120, troChoiDoc: true },
    { khoa: 'logo', nhan: 'Logo trên cổng (PNG / JPEG / WebP)', kieu: 'dac-biet', nhom: 'hien-thi', rong: 2, troChoiDoc: true },
    { khoa: 'thuTu', nhan: 'Thứ tự', kieu: 'so', nhom: 'hien-thi', rong: 1, min: 0, max: 1e6, nguyen: true },
    { khoa: 'hienThi', nhan: 'Hiện trong trò chơi', kieu: 'tich', nhom: 'hien-thi', rong: 1, troChoiDoc: true, macDinh: true },
  ],
  // ST8: mục ở trang "Giá dịch vụ" (bảng `dich_vu`; giá + lịch sử giá quản lý riêng, không qua form).
  'dich-vu': [
    { khoa: 'ten', nhan: 'Tên dịch vụ', kieu: 'chu', nhom: 'chung', rong: 2, batBuocCung: true, tran: 120, troChoiDoc: true },
    { khoa: 'nhom', nhan: 'Nhóm', kieu: 'chon', nhom: 'chung', rong: 1, batBuocCung: true, danhMuc: 'nhom-dich-vu', troChoiDoc: true, macDinh: 'khac' },
    { khoa: 'donVi', nhan: 'Đơn vị tính', kieu: 'chu', nhom: 'chung', rong: 1, batBuocCung: true, tran: 40, troChoiDoc: true, macDinh: 'vé / người', goiY: 'Ví dụ: vé / người, lượt, giờ.' },
    { khoa: 'moTa', nhan: 'Mô tả', kieu: 'van-ban', nhom: 'chung', rong: 2, tran: 1000, troChoiDoc: true },
    { khoa: 'thuTu', nhan: 'Thứ tự', kieu: 'so', nhom: 'hien-thi', rong: 1, min: 0, max: 1e6, nguyen: true },
    { khoa: 'hienThi', nhan: 'Hiện trong trò chơi', kieu: 'tich', nhom: 'hien-thi', rong: 1, troChoiDoc: true, macDinh: true },
  ],
  // ST9: trang "Tài sản & Nhiệm vụ" (`src/loi/tai-san.ts`, bảng 0028). Trường 'dac-biet' có điều khiển riêng ở `tai-san-trang.ts`.
  'vat-pham': [
    { khoa: 'ten', nhan: 'Tên vật phẩm', kieu: 'chu', nhom: 'chung', rong: 2, batBuocCung: true, tran: 120, troChoiDoc: true },
    { khoa: 'moTa', nhan: 'Mô tả', kieu: 'van-ban', nhom: 'chung', rong: 2, tran: 1000, troChoiDoc: true },
    { khoa: 'anh', nhan: 'Ảnh (PNG / JPEG / WebP)', kieu: 'dac-biet', nhom: 'chung', rong: 1, troChoiDoc: true },
    { khoa: 'moHinh', nhan: 'Mô hình 3D', kieu: 'dac-biet', nhom: 'chung', rong: 1, troChoiDoc: true },
    { khoa: 'viDo', nhan: 'Vĩ độ (điểm đặt / tâm vùng rơi)', kieu: 'so', nhom: 'vi-tri', rong: 1, batBuocCung: true, min: 10.2, max: 10.8, troChoiDoc: true },
    { khoa: 'kinhDo', nhan: 'Kinh độ', kieu: 'so', nhom: 'vi-tri', rong: 1, batBuocCung: true, min: 104.7, max: 105.3, troChoiDoc: true },
    { khoa: 'roiNgauNhien', nhan: 'Rơi ngẫu nhiên trong vùng (đổi chỗ mỗi ngày)', kieu: 'tich', nhom: 'vi-tri', rong: 2, troChoiDoc: true, macDinh: false },
    { khoa: 'banKinh', nhan: 'Bán kính vùng rơi (m)', kieu: 'so', nhom: 'vi-tri', rong: 1, min: BAN_KINH.min, max: BAN_KINH.max, nguyen: true, troChoiDoc: true, macDinh: 50 },
    { khoa: 'soLuong', nhan: 'Số cái rơi', kieu: 'so', nhom: 'vi-tri', rong: 1, min: SO_LUONG_ROI.min, max: SO_LUONG_ROI.max, nguyen: true, troChoiDoc: true, macDinh: 1 },
    { khoa: 'batTu', nhan: 'Bật từ ngày (trống = ngay)', kieu: 'ngay', nhom: 'lich', rong: 1, troChoiDoc: true },
    { khoa: 'tatSau', nhan: 'Tắt sau ngày (trống = không hạn)', kieu: 'ngay', nhom: 'lich', rong: 1, troChoiDoc: true },
    { khoa: 'thuTu', nhan: 'Thứ tự', kieu: 'so', nhom: 'hien-thi', rong: 1, min: 0, max: 1e6, nguyen: true },
    { khoa: 'hienThi', nhan: 'Hiện trong trò chơi', kieu: 'tich', nhom: 'hien-thi', rong: 1, troChoiDoc: true, macDinh: true },
  ],
  'san-pham': [
    { khoa: 'ten', nhan: 'Tên sản phẩm / dịch vụ', kieu: 'chu', nhom: 'chung', rong: 2, batBuocCung: true, tran: 120, troChoiDoc: true },
    { khoa: 'loai', nhan: 'Loại', kieu: 'chon', nhom: 'chung', rong: 1, batBuocCung: true, danhMuc: 'loai-san-pham', troChoiDoc: true, macDinh: 'dac-san' },
    { khoa: 'saoOcop', nhan: 'Hạng OCOP (số sao 3 - 5)', kieu: 'so', nhom: 'chung', rong: 1, min: 3, max: 5, nguyen: true, troChoiDoc: true },
    { khoa: 'moTa', nhan: 'Mô tả', kieu: 'van-ban', nhom: 'chung', rong: 2, tran: 1000, troChoiDoc: true },
    { khoa: 'anh', nhan: 'Ảnh (PNG / JPEG / WebP)', kieu: 'dac-biet', nhom: 'chung', rong: 1, troChoiDoc: true },
    { khoa: 'dichVu', nhan: 'Giá theo mục Giá dịch vụ', kieu: 'dac-biet', nhom: 'chung', rong: 1, troChoiDoc: true },
    { khoa: 'noiBan', nhan: 'Nơi bán / điểm phục vụ', kieu: 'chu', nhom: 'vi-tri', rong: 2, tran: 200, troChoiDoc: true },
    { khoa: 'viDo', nhan: 'Vĩ độ (tùy chọn)', kieu: 'so', nhom: 'vi-tri', rong: 1, min: 10.2, max: 10.8, troChoiDoc: true },
    { khoa: 'kinhDo', nhan: 'Kinh độ (tùy chọn)', kieu: 'so', nhom: 'vi-tri', rong: 1, min: 104.7, max: 105.3, troChoiDoc: true },
    { khoa: 'thuTu', nhan: 'Thứ tự', kieu: 'so', nhom: 'hien-thi', rong: 1, min: 0, max: 1e6, nguyen: true },
    { khoa: 'hienThi', nhan: 'Hiện trong trò chơi', kieu: 'tich', nhom: 'hien-thi', rong: 1, troChoiDoc: true, macDinh: true },
  ],
  'nhiem-vu': [
    { khoa: 'ten', nhan: 'Tên nhiệm vụ', kieu: 'chu', nhom: 'chung', rong: 2, batBuocCung: true, tran: 120, troChoiDoc: true },
    { khoa: 'moTa', nhan: 'Mô tả', kieu: 'van-ban', nhom: 'chung', rong: 2, tran: 1000, troChoiDoc: true },
    { khoa: 'buoc', nhan: 'Các bước (theo thứ tự)', kieu: 'dac-biet', nhom: 'buoc', rong: 2, batBuocCung: true, troChoiDoc: true },
    { khoa: 'thuongDiem', nhan: 'Điểm thưởng', kieu: 'so', nhom: 'thuong', rong: 1, min: 0, max: THUONG.diem, nguyen: true, troChoiDoc: true, macDinh: 50 },
    { khoa: 'thuongXp', nhan: 'Điểm kinh nghiệm (XP)', kieu: 'so', nhom: 'thuong', rong: 1, min: 0, max: THUONG.xp, nguyen: true, troChoiDoc: true, macDinh: 20 },
    { khoa: 'danhHieu', nhan: 'Danh hiệu (huy hiệu) nhận được', kieu: 'dac-biet', nhom: 'thuong', rong: 2, troChoiDoc: true },
    { khoa: 'batTu', nhan: 'Bật từ ngày (trống = ngay)', kieu: 'ngay', nhom: 'lich', rong: 1, troChoiDoc: true },
    { khoa: 'tatSau', nhan: 'Tắt sau ngày (trống = không hạn)', kieu: 'ngay', nhom: 'lich', rong: 1, troChoiDoc: true },
    { khoa: 'thuTu', nhan: 'Thứ tự', kieu: 'so', nhom: 'hien-thi', rong: 1, min: 0, max: 1e6, nguyen: true },
    { khoa: 'hienThi', nhan: 'Hiện trong trò chơi', kieu: 'tich', nhom: 'hien-thi', rong: 1, troChoiDoc: true, macDinh: true },
  ],
  npc: [], 'mo-hinh': [],
};
const idLoi = (khoa: string) => `loi-${khoa}`;
const loiCua = (loai: LoaiTaiNguyen, id: string): DinhNghiaLoi | undefined => TRUONG_LOI[loai].find((d) => idLoi(d.khoa) === id);
/** Khóa lõi của một loại (chặn trường tùy biến trùng tên cột). */
export const khoaLoi = (loai: LoaiTaiNguyen): Set<string> => new Set(TRUONG_LOI[loai].map((d) => d.khoa.toLowerCase()));

const truongTuLoi = (d: DinhNghiaLoi): TruongForm => ({
  id: idLoi(d.khoa), khoa: d.khoa, nhan: d.nhan, kieu: d.kieu, nhom: d.nhom, rong: d.rong, loi: true,
  ...(d.batBuocCung ? { batBuoc: true } : {}), ...(d.danhMuc ? { danhMuc: d.danhMuc } : {}), ...(d.nhanRong ? { nhanRong: d.nhanRong } : {}),
  ...(d.tran !== undefined ? { tran: d.tran } : {}), ...(d.min !== undefined ? { min: d.min, max: d.max } : {}), ...(d.nguyen ? { nguyen: true } : {}),
  ...(d.macDinh !== undefined ? { macDinh: d.macDinh } : {}), ...(d.goiY ? { goiY: d.goiY } : {}),
});

/** Lược đồ cũ của đợt 9 Q17 (`cau_hinh.luoc_do_diem`): [{ khoa, nhan, kieu: chu | so | lien-ket }]. */
export interface TruongCu { khoa: string; nhan: string; kieu: string }

/** Lược đồ MẶC ĐỊNH khi D1 chưa có phiên bản nào (= form cứng trước ST7 + thuộc tính điểm cũ thành trường tùy biến). */
export const luocDoGoc = (loai: LoaiTaiNguyen, cu: readonly TruongCu[] = []): LuocDoForm => {
  const loi = TRUONG_LOI[loai].map(truongTuLoi);
  const daCo = khoaLoi(loai);
  const them = cu.filter((t) => /^[a-z0-9_-]{1,40}$/.test(t.khoa) && !daCo.has(t.khoa.toLowerCase()) && !CAM_KHOA.has(t.khoa)).slice(0, 30)
    .map((t): TruongForm => ({ id: `tt-${t.khoa}`.slice(0, 40), khoa: t.khoa, nhan: String(t.nhan).slice(0, 80) || t.khoa, kieu: t.kieu === 'so' || t.kieu === 'lien-ket' ? t.kieu : 'chu', nhom: 'them', rong: 1, ...(t.kieu === 'so' ? {} : { tran: 500 }) }));
  // Chỉ nhóm có trường lõi (+ "Thuộc tính thêm") - loại không có tọa độ (dịch vụ) không hiện nhóm "Vị trí" rỗng.
  const nhom = loi.length ? NHOM_GOC.filter((n) => n.id === 'them' || loi.some((t) => t.nhom === n.id)).map((n) => ({ ...n })) : [{ id: 'them', nhan: 'Thuộc tính', soCot: 2 as const }];
  return { loai, nhom, truong: [...loi, ...them] };
};

/**
 * ST9: lược đồ đã xuất bản TRƯỚC khi mã có thêm trường lõi (vd 'vat-pham' / 'nhiem-vu' soạn sẵn ở ST7 khi chưa có trường lõi) -> bổ sung
 * trường lõi còn thiếu (+ nhóm của nó) vào cuối, để form / Worker luôn thấy đủ trường gắn cột D1. Không đổi gì nếu đã đủ.
 */
export const boSungLoi = (ld: LuocDoForm): LuocDoForm => {
  const coId = new Set(ld.truong.map((t) => t.id));
  const thieu = TRUONG_LOI[ld.loai].filter((d) => !coId.has(idLoi(d.khoa)));
  if (!thieu.length) return ld;
  const nhom = [...ld.nhom];
  for (const d of thieu) if (!nhom.some((n) => n.id === d.nhom)) { const g = NHOM_GOC.find((n) => n.id === d.nhom); if (g) nhom.push({ ...g }); }
  // Trường TÙY BIẾN trùng khóa với trường lõi mới: trường lõi thắng (cột D1), định nghĩa tùy biến bỏ khỏi form.
  const moi = new Set(thieu.map((d) => d.khoa.toLowerCase()));
  return { ...ld, nhom, truong: [...ld.truong.filter((t) => t.loi || !moi.has(t.khoa.toLowerCase())), ...thieu.map(truongTuLoi)] };
};

// ------------------------------------------------------------------------------------------------ kiểm lược đồ
export class LoiLuocDo extends Error {}
const CAM_KHOA = new Set(['__proto__', 'constructor', 'prototype', 'tostring', 'valueof', 'hasownproperty']);
const ID = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,39}$/;
const KHOA_TUY_BIEN = /^[a-z0-9_-]{1,40}$/;
const chuGon = (x: unknown, tran: number, ten: string, batBuoc = true): string => {
  const s = typeof x === 'string' ? x.normalize('NFC').replace(/\s+/g, ' ').trim() : '';
  if (!s && batBuoc) throw new LoiLuocDo(`Thiếu ${ten}.`);
  if (s.length > tran) throw new LoiLuocDo(`${ten} tối đa ${tran} ký tự.`);
  return s;
};
const soHuuHan = (x: unknown): number | undefined => (typeof x === 'number' && Number.isFinite(x) ? x : typeof x === 'string' && x.trim() && Number.isFinite(Number(x)) ? Number(x) : undefined);

/**
 * Kiểm + chuẩn hóa lược đồ máy khách gửi. Trường lõi: khóa / kiểu / danh mục / ràng buộc GIỮ NGUYÊN giá trị máy khách gửi để bản xem
 * trước còn thấy người dùng định đổi gì (`xemTruocDiTru` chặn), nhưng cờ `loi` suy từ id. `boDanhMuc` = mã bộ đang có.
 */
export const kiemLuocDo = (x: unknown, loai: LoaiTaiNguyen, boDanhMuc: ReadonlySet<string>): LuocDoForm => {
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw new LoiLuocDo('Lược đồ phải là đối tượng JSON.');
  const o = x as Record<string, unknown>;
  if (!Array.isArray(o.nhom) || !o.nhom.length || o.nhom.length > 12) throw new LoiLuocDo('Lược đồ cần 1 - 12 nhóm.');
  if (!Array.isArray(o.truong) || o.truong.length > 60) throw new LoiLuocDo('Lược đồ tối đa 60 trường.');
  const idNhom = new Set<string>();
  const nhom = o.nhom.map((n, i): NhomForm => {
    const q = (n ?? {}) as Record<string, unknown>;
    if (typeof q.id !== 'string' || !ID.test(q.id) || idNhom.has(q.id)) throw new LoiLuocDo(`Nhóm #${i + 1}: mã nhóm không hợp lệ hoặc trùng.`);
    idNhom.add(q.id);
    return { id: q.id, nhan: chuGon(q.nhan, 80, `nhãn nhóm #${i + 1}`), soCot: q.soCot === 1 ? 1 : 2 };
  });
  const ids = new Set<string>(); const khoas = new Set<string>(); const loiCuaLoai = khoaLoi(loai);
  const truong = o.truong.map((t, i): TruongForm => {
    const q = (t ?? {}) as Record<string, unknown>;
    const ten = `Trường #${i + 1}`;
    if (typeof q.id !== 'string' || !ID.test(q.id) || ids.has(q.id)) throw new LoiLuocDo(`${ten}: mã nội bộ (id) không hợp lệ hoặc trùng.`);
    ids.add(q.id);
    const dn = loiCua(loai, q.id);
    if (q.id.startsWith('loi-') && !dn) throw new LoiLuocDo(`${ten}: id "loi-..." dành cho trường lõi.`);
    const khoa = typeof q.khoa === 'string' ? q.khoa.trim() : '';
    if (!khoa || khoa.length > 40 || CAM_KHOA.has(khoa.toLowerCase())) throw new LoiLuocDo(`${ten}: khóa không hợp lệ.`);
    if (!dn && !KHOA_TUY_BIEN.test(khoa)) throw new LoiLuocDo(`${ten}: khóa chỉ gồm a-z, 0-9, - và _ (tối đa 40).`);
    if (!dn && loiCuaLoai.has(khoa.toLowerCase())) throw new LoiLuocDo(`${ten}: khóa "${khoa}" trùng trường lõi.`);
    if (khoas.has(khoa.toLowerCase())) throw new LoiLuocDo(`${ten}: khóa "${khoa}" bị trùng.`);
    khoas.add(khoa.toLowerCase());
    const kieu = q.kieu === 'dac-biet' ? 'dac-biet' : (KIEU_TRUONG as readonly string[]).includes(q.kieu as string) ? q.kieu as KieuTruong : null;
    if (!kieu || (kieu === 'dac-biet' && dn?.kieu !== 'dac-biet')) throw new LoiLuocDo(`${ten}: kiểu không hợp lệ.`);
    const nhomId = typeof q.nhom === 'string' ? q.nhom : '';
    if (!idNhom.has(nhomId)) throw new LoiLuocDo(`${ten}: nhóm "${nhomId.slice(0, 40)}" không có.`);
    const r: TruongForm = { id: q.id, khoa, nhan: chuGon(q.nhan, 120, `nhãn ${ten.toLowerCase()}`), kieu, nhom: nhomId, rong: q.rong === 1 ? 1 : 2 };
    if (dn) r.loi = true;
    const goiY = chuGon(q.goiY, 200, `gợi ý ${ten.toLowerCase()}`, false); if (goiY) r.goiY = goiY;
    if (q.batBuoc === true) r.batBuoc = true;
    if (q.an === true) r.an = true;
    if (r.an && (r.batBuoc || dn?.batBuocCung)) throw new LoiLuocDo(`${ten} ("${r.nhan}"): trường bắt buộc không ẩn được.`);
    if (kieu === 'chon') {
      if (typeof q.danhMuc !== 'string' || !boDanhMuc.has(q.danhMuc)) throw new LoiLuocDo(`${ten}: chọn danh mục có sẵn.`);
      r.danhMuc = q.danhMuc;
      const nr = chuGon(q.nhanRong, 80, 'nhãn ô trống', false); if (nr) r.nhanRong = nr;
    }
    if (kieu === 'chu' || kieu === 'van-ban' || kieu === 'lien-ket') {
      const tran = soHuuHan(q.tran) ?? (kieu === 'van-ban' ? 2000 : 200);
      if (!Number.isInteger(tran) || tran < 1 || tran > 2000) throw new LoiLuocDo(`${ten}: độ dài tối đa trong 1 - 2000.`);
      r.tran = tran;
    }
    if (kieu === 'so') {
      const min = soHuuHan(q.min); const max = soHuuHan(q.max);
      if (min !== undefined) r.min = min;
      if (max !== undefined) r.max = max;
      if (min !== undefined && max !== undefined && min > max) throw new LoiLuocDo(`${ten}: nhỏ nhất lớn hơn lớn nhất.`);
      if (q.nguyen === true) r.nguyen = true;
    }
    if (q.macDinh !== undefined && q.macDinh !== null && q.macDinh !== '' && kieu !== 'dac-biet') {
      const v = chuyenGiaTri(r, q.macDinh, null);
      if (v === undefined) throw new LoiLuocDo(`${ten}: giá trị mặc định không hợp với kiểu / ràng buộc.`);
      r.macDinh = v;
    }
    return r;
  });
  // Nhóm rỗng được giữ (người dùng đang soạn); form bỏ qua nhóm rỗng (`boCucForm`).
  return { loai, nhom, truong };
};

// ------------------------------------------------------------------------------------------------ giá trị
/** Mã mục hợp lệ của một bộ (kể cả mục ẩn - bản ghi cũ vẫn hợp lệ). `null` = không kiểm danh mục. */
export type TraDanhMuc = ((bo: string) => ReadonlySet<string> | null) | null;
const LA_NGAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
/**
 * Chuyển `x` sang đúng kiểu của trường + kiểm ràng buộc. `undefined` = KHÔNG chuyển được (giá trị sai); chuỗi rỗng / null -> null.
 * Dùng cho cả kiểm đầu vào (Worker) lẫn di trú khi đổi kiểu.
 */
export const chuyenGiaTri = (t: Pick<TruongForm, 'kieu' | 'tran' | 'min' | 'max' | 'nguyen' | 'danhMuc'>, x: unknown, dm: TraDanhMuc): GiaTri | null | undefined => {
  if (x === null || x === undefined || (typeof x === 'string' && !x.trim())) return null;
  if (typeof x !== 'string' && typeof x !== 'number' && typeof x !== 'boolean') return undefined;
  const s = String(x).normalize('NFC').trim();
  switch (t.kieu) {
    case 'chu': case 'lien-ket': case 'van-ban': {
      const v = t.kieu === 'van-ban' ? s.replace(/\r\n?/g, '\n') : s.replace(/\s+/g, ' ');
      if (v.length > (t.tran ?? 2000)) return undefined;
      if (t.kieu === 'lien-ket' && !/^https?:\/\/[^\s<>"']+$/i.test(v)) return undefined;
      return v;
    }
    case 'so': {
      const n = typeof x === 'number' ? x : typeof x === 'boolean' ? NaN : Number(s.replace(',', '.'));
      if (!Number.isFinite(n) || (t.min !== undefined && n < t.min) || (t.max !== undefined && n > t.max) || (t.nguyen && !Number.isInteger(n))) return undefined;
      return n;
    }
    case 'tich':
      if (typeof x === 'boolean') return x;
      if (/^(1|true|co|có|x)$/i.test(s)) return true;
      if (/^(0|false|khong|không)$/i.test(s)) return false;
      return undefined;
    case 'ngay': return LA_NGAY.test(s) ? s : undefined;
    case 'chon': {
      const ds = dm && t.danhMuc ? dm(t.danhMuc) : null;
      if (dm && !ds) return undefined;
      return !ds || ds.has(s) ? s : undefined;
    }
    default: return undefined;
  }
};

const rong = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);

/**
 * Kiểm + chuẩn hóa `thuoc_tinh` (trường TUỲ BIẾN) theo lược đồ: khóa lạ bị bỏ (khách cũ / dữ liệu trước lược đồ), giá trị sai kiểu /
 * ràng buộc -> lỗi nói rõ trường; bắt buộc mà trống -> lỗi. Trả đối tượng chỉ gồm giá trị khác rỗng.
 */
export const kiemThuocTinh = (ld: LuocDoForm, x: unknown, dm: TraDanhMuc): Record<string, GiaTri> => {
  const o = x && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : {};
  const ra: Record<string, GiaTri> = {};
  for (const t of ld.truong) {
    if (t.loi || t.kieu === 'dac-biet') continue;
    const tho = Object.prototype.hasOwnProperty.call(o, t.khoa) ? o[t.khoa] : undefined;
    const v = chuyenGiaTri(t, tho, dm);
    if (v === undefined) throw new LoiLuocDo(`${t.nhan}: giá trị không hợp lệ${t.kieu === 'so' ? ` (số${t.nguyen ? ' nguyên' : ''}${t.min !== undefined ? ` >= ${t.min}` : ''}${t.max !== undefined ? ` <= ${t.max}` : ''})` : t.kieu === 'chon' ? ' (không có trong danh mục)' : t.kieu === 'ngay' ? ' (YYYY-MM-DD)' : t.kieu === 'lien-ket' ? ' (http/https)' : t.tran ? ` (tối đa ${t.tran} ký tự)` : ''}.`);
    if (v === null) { if (t.batBuoc) throw new LoiLuocDo(`Thiếu ${t.nhan}.`); continue; }
    ra[t.khoa] = v;
  }
  return ra;
};

/** Trường LÕI quản trị đặt "bắt buộc" thêm (cột cho phép trống): trống -> lỗi. `banGhi` = thân yêu cầu đã chuẩn hóa. */
export const kiemBatBuocLoi = (ld: LuocDoForm, banGhi: Record<string, unknown>): void => {
  for (const t of ld.truong) if (t.loi && t.batBuoc && rong(banGhi[t.khoa])) throw new LoiLuocDo(`Thiếu ${t.nhan}.`);
};

// ------------------------------------------------------------------------------------------------ xem trước di trú
export interface BanGhiDiTru { ma: string; thuocTinh: Record<string, unknown>; loi?: Record<string, unknown> }
export interface KetQuaXemTruoc {
  thayDoi: string[];
  /** Không xuất bản được (trường lõi / trò chơi đang đọc / lược đồ sai). */
  chan: string[];
  /** Xuất bản sẽ XOÁ dữ liệu - phải xác nhận `dongYMatDuLieu`. */
  matDuLieu: string[];
  soBanGhi: number;
  /** Số bản ghi `thuoc_tinh` sẽ đổi khi xuất bản. */
  soBanGhiDoi: number;
}
const CHU_RANG_BUOC = ['kieu', 'tran', 'min', 'max', 'nguyen', 'danhMuc'] as const;

/** Chuyển `thuoc_tinh` của MỘT bản ghi từ lược đồ `cu` sang `moi` (theo id). Giá trị không chuyển được + khóa không thuộc lược đồ: bỏ. */
export const diTruThuocTinh = (cu: LuocDoForm, moi: LuocDoForm, tt: Record<string, unknown>, dm: TraDanhMuc): { tt: Record<string, GiaTri>; mat: string[] } => {
  const theoId = new Map(cu.truong.filter((t) => !t.loi).map((t) => [t.id, t]));
  const ra: Record<string, GiaTri> = {}; const mat: string[] = [];
  const dung = new Set<string>();
  for (const t of moi.truong) {
    if (t.loi || t.kieu === 'dac-biet') continue;
    const c = theoId.get(t.id);
    if (!c) continue;
    dung.add(c.khoa);
    if (!Object.prototype.hasOwnProperty.call(tt, c.khoa) || rong(tt[c.khoa])) continue;
    const v = chuyenGiaTri(t, tt[c.khoa], dm);
    if (v === undefined || v === null) { mat.push(c.khoa); continue; }
    ra[t.khoa] = v;
  }
  for (const k of Object.keys(tt)) if (!dung.has(k) && !rong(tt[k])) mat.push(k);
  return { tt: ra, mat };
};

const giongNhau = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Bản XEM TRƯỚC khi xuất bản lược đồ `moi` thay `cu`: danh sách thay đổi, điều CHẶN, dữ liệu sẽ MẤT (đếm trên `banGhi` thật).
 * Rào an toàn mục 2: đổi khóa / kiểu / danh mục / ràng buộc / xóa trường LÕI -> chặn (gắn cột D1; nếu trò chơi đọc thì nói rõ).
 */
export const xemTruocDiTru = (cu: LuocDoForm, moi: LuocDoForm, banGhi: readonly BanGhiDiTru[], dm: TraDanhMuc): KetQuaXemTruoc => {
  const thayDoi: string[] = []; const chan: string[] = []; const matDuLieu: string[] = [];
  const cuId = new Map(cu.truong.map((t) => [t.id, t]));
  const moiId = new Map(moi.truong.map((t) => [t.id, t]));
  const dem = (khoa: string) => banGhi.filter((b) => !rong(b.thuocTinh[khoa])).length;
  // Mọi trường lõi phải còn (kể cả khi lược đồ cũ thiếu - vd lược đồ gốc của bản trước ST7).
  for (const d of TRUONG_LOI[moi.loai]) {
    const t = moiId.get(idLoi(d.khoa));
    const lyDo = d.troChoiDoc ? 'trò chơi đang đọc trường này' : 'trường gắn cột dữ liệu D1';
    if (!t) { chan.push(`Không xóa được trường lõi "${d.nhan}" (${lyDo}) - hãy ẩn nếu không bắt buộc.`); continue; }
    if (t.khoa !== d.khoa) chan.push(`Không đổi khóa trường lõi "${d.khoa}" thành "${t.khoa}" (${lyDo}).`);
    if (t.kieu !== d.kieu) chan.push(`Không đổi kiểu trường lõi "${d.khoa}" (${NHAN_KIEU[d.kieu]} -> ${NHAN_KIEU[t.kieu]}): ${lyDo}.`);
    if ((t.danhMuc ?? '') !== (d.danhMuc ?? '')) chan.push(`Không đổi danh mục của trường lõi "${d.khoa}" (${lyDo}).`);
    if (d.tran !== undefined && t.tran !== d.tran) chan.push(`Không đổi độ dài tối đa của trường lõi "${d.khoa}" (máy chủ kiểm ${d.tran}).`);
    if (d.min !== undefined && (t.min !== d.min || t.max !== d.max)) chan.push(`Không đổi khoảng giá trị của trường lõi "${d.khoa}".`);
    if (d.batBuocCung && !t.batBuoc) chan.push(`Trường lõi "${d.nhan}" luôn bắt buộc.`);
  }
  for (const c of cu.truong) {
    if (moiId.has(c.id) || c.loi) continue;
    const n = dem(c.khoa);
    thayDoi.push(`Xóa trường "${c.nhan}" (${c.khoa}).`);
    if (n) matDuLieu.push(`Xóa trường "${c.nhan}": mất giá trị của ${n} bản ghi.`);
  }
  for (const t of moi.truong) {
    const c = cuId.get(t.id);
    if (!c) {
      thayDoi.push(`Thêm trường "${t.nhan}" (${t.khoa}, ${NHAN_KIEU[t.kieu]}).`);
      if (t.batBuoc && banGhi.length) thayDoi.push(`"${t.nhan}" bắt buộc: ${banGhi.length} bản ghi hiện có sẽ phải điền khi sửa lần tới.`);
      continue;
    }
    if (c.nhan !== t.nhan) thayDoi.push(`Đổi nhãn "${c.nhan}" -> "${t.nhan}".`);
    if (c.nhom !== t.nhom || c.rong !== t.rong) thayDoi.push(`Bố cục "${t.nhan}": nhóm / độ rộng.`);
    if (Boolean(c.an) !== Boolean(t.an)) thayDoi.push(`${t.an ? 'Ẩn' : 'Hiện lại'} trường "${t.nhan}" trên form.`);
    if (Boolean(c.batBuoc) !== Boolean(t.batBuoc)) thayDoi.push(`"${t.nhan}": ${t.batBuoc ? 'bắt buộc' : 'không bắt buộc'}.`);
    if (!giongNhau(c.macDinh, t.macDinh) || (c.goiY ?? '') !== (t.goiY ?? '') || (c.nhanRong ?? '') !== (t.nhanRong ?? '')) thayDoi.push(`"${t.nhan}": mặc định / gợi ý.`);
    if (t.loi) continue;
    if (c.khoa !== t.khoa) thayDoi.push(`Đổi khóa "${c.khoa}" -> "${t.khoa}": chuyển ${dem(c.khoa)} bản ghi.`);
    if (CHU_RANG_BUOC.some((k) => !giongNhau(c[k], t[k]))) {
      thayDoi.push(`"${t.nhan}": ${c.kieu !== t.kieu ? `đổi kiểu ${NHAN_KIEU[c.kieu]} -> ${NHAN_KIEU[t.kieu]}` : 'đổi ràng buộc / danh mục'}.`);
      const hong = banGhi.filter((b) => !rong(b.thuocTinh[c.khoa]) && chuyenGiaTri(t, b.thuocTinh[c.khoa], dm) === undefined);
      if (hong.length) matDuLieu.push(`"${t.nhan}": ${hong.length} giá trị không chuyển được sang ràng buộc mới (vd bản ghi ${hong.slice(0, 3).map((b) => b.ma).join(', ')}) - sẽ bị xóa.`);
    }
  }
  const thuTu = (l: LuocDoForm) => JSON.stringify([l.nhom, l.truong.map((t) => t.id)]);
  if (thuTu(cu) !== thuTu(moi)) thayDoi.push('Bố cục: nhóm / thứ tự trường.');
  // Khóa thừa trong dữ liệu (không thuộc lược đồ cũ) - di trú sẽ dọn.
  const khoaCu = new Set(cu.truong.filter((t) => !t.loi).map((t) => t.khoa));
  const thua = banGhi.filter((b) => Object.keys(b.thuocTinh).some((k) => !khoaCu.has(k) && !rong(b.thuocTinh[k]))).length;
  if (thua) matDuLieu.push(`${thua} bản ghi có thuộc tính không nằm trong lược đồ - sẽ bị dọn.`);
  let soBanGhiDoi = 0;
  for (const b of banGhi) { const r = diTruThuocTinh(cu, moi, b.thuocTinh, dm); if (!giongNhau(sapXepKhoa(r.tt), sapXepKhoa(b.thuocTinh))) soBanGhiDoi += 1; }
  return { thayDoi: [...new Set(thayDoi)], chan, matDuLieu, soBanGhi: banGhi.length, soBanGhiDoi };
};
export const sapXepKhoa = (o: Record<string, unknown>): Record<string, unknown> => Object.fromEntries(Object.entries(o).filter(([, v]) => !rong(v)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

// ------------------------------------------------------------------------------------------------ bố cục form
export interface NhomBoCuc { nhom: NhomForm; truong: TruongForm[] }
/** Nhóm theo thứ tự lược đồ, trường theo thứ tự mảng; bỏ trường ẩn (trừ khi `kemAn`) và nhóm rỗng. */
export const boCucForm = (ld: LuocDoForm, kemAn = false): NhomBoCuc[] =>
  ld.nhom.map((nhom) => ({ nhom, truong: ld.truong.filter((t) => t.nhom === nhom.id && (kemAn || !t.an)) })).filter((g) => g.truong.length);

/**
 * KÉO THẢ: chuyển trường `id` tới TRƯỚC trường `truocId` (null = cuối nhóm `nhom`) và nhận nhóm đích. Trả lược đồ MỚI (không sửa gốc).
 */
export const diChuyenTruong = (ld: LuocDoForm, id: string, truocId: string | null, nhom?: string): LuocDoForm => {
  const t = ld.truong.find((x) => x.id === id);
  if (!t || id === truocId) return ld;
  const con = ld.truong.filter((x) => x.id !== id);
  const dich = truocId ? con.find((x) => x.id === truocId) : undefined;
  const nhomDich = dich?.nhom ?? nhom ?? t.nhom;
  const moi = { ...t, nhom: nhomDich };
  let i = dich ? con.indexOf(dich) : -1;
  if (i < 0) { const cuoi = con.map((x) => x.nhom).lastIndexOf(nhomDich); i = cuoi < 0 ? con.length : cuoi + 1; }
  con.splice(i, 0, moi);
  return { ...ld, truong: con };
};
export const diChuyenNhom = (ld: LuocDoForm, id: string, buoc: -1 | 1): LuocDoForm => {
  const i = ld.nhom.findIndex((n) => n.id === id); const j = i + buoc;
  if (i < 0 || j < 0 || j >= ld.nhom.length) return ld;
  const nhom = [...ld.nhom]; [nhom[i], nhom[j]] = [nhom[j], nhom[i]];
  return { ...ld, nhom };
};
/** Đổi thứ tự lên / xuống trong CÙNG nhóm (bàn phím - thay kéo thả). */
export const doiThuTuTruong = (ld: LuocDoForm, id: string, buoc: -1 | 1): LuocDoForm => {
  const t = ld.truong.find((x) => x.id === id);
  if (!t) return ld;
  const cung = ld.truong.filter((x) => x.nhom === t.nhom);
  const k = cung.indexOf(t) + buoc;
  if (k < 0 || k >= cung.length) return ld;
  return buoc < 0 ? diChuyenTruong(ld, id, cung[k].id) : diChuyenTruong(ld, cung[k].id, id);
};

/** Id ngắn cho trường / nhóm mới (máy khách) - không trùng `daCo`. */
export const idMoi = (tienTo: string, daCo: Iterable<string>, ngauNhien: () => number = Math.random): string => {
  const co = new Set(daCo);
  for (;;) { const id = `${tienTo}-${Math.floor(ngauNhien() * 36 ** 6).toString(36).padStart(6, '0')}`; if (!co.has(id)) return id; }
};

// ------------------------------------------------------------------------------------------------ danh mục
const MA_MUC = /^[a-z0-9][a-z0-9-]{0,39}$/;
/** Kiểm bộ danh mục gửi lên; cờ `heThong` lấy từ `goc` (mã), mục hệ thống không được thiếu. */
export const kiemBoDanhMuc = (x: unknown, goc: BoDanhMuc | undefined): BoDanhMuc => {
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw new LoiLuocDo('Danh mục phải là đối tượng JSON.');
  const o = x as Record<string, unknown>;
  const ma = typeof o.ma === 'string' ? o.ma : '';
  if (!MA_MUC.test(ma)) throw new LoiLuocDo('Mã danh mục chỉ gồm a-z, 0-9, - (tối đa 40).');
  if (!Array.isArray(o.muc) || o.muc.length > 200) throw new LoiLuocDo('Danh mục tối đa 200 mục.');
  const htGoc = new Set((goc?.muc ?? []).filter((m) => m.heThong).map((m) => m.ma));
  const thay = new Set<string>();
  const muc = o.muc.map((m, i): MucDanhMuc => {
    const q = (m ?? {}) as Record<string, unknown>;
    const mm = typeof q.ma === 'string' ? q.ma : '';
    if (!MA_MUC.test(mm)) throw new LoiLuocDo(`Mục #${i + 1}: mã chỉ gồm a-z, 0-9, - (tối đa 40).`);
    if (thay.has(mm)) throw new LoiLuocDo(`Mục #${i + 1}: mã "${mm}" bị trùng.`);
    thay.add(mm);
    return { ma: mm, nhan: chuGon(q.nhan, 80, `nhãn mục #${i + 1}`), ...(q.an === true ? { an: true } : {}), ...(htGoc.has(mm) ? { heThong: true } : {}) };
  });
  const thieu = [...htGoc].filter((m) => !thay.has(m));
  if (thieu.length) throw new LoiLuocDo(`Mục hệ thống không xóa được (trò chơi hiểu mã này): ${thieu.join(', ')} - hãy ẩn.`);
  if (muc.length && muc.every((m) => m.an)) throw new LoiLuocDo('Phải còn ít nhất một mục đang hiện.');
  return { ma, nhan: chuGon(o.nhan, 80, 'tên danh mục'), ...(goc?.heThong ? { heThong: true } : {}), muc };
};
/** Mục bị xóa mà còn bản ghi dùng -> danh sách lý do chặn. `dangDung`: mã mục -> số bản ghi. */
export const chanXoaMuc = (cu: BoDanhMuc | undefined, moi: BoDanhMuc, dangDung: ReadonlyMap<string, number>): string[] => {
  const con = new Set(moi.muc.map((m) => m.ma));
  return (cu?.muc ?? []).filter((m) => !con.has(m.ma) && (dangDung.get(m.ma) ?? 0) > 0)
    .map((m) => `Mục "${m.nhan}" (${m.ma}) đang được ${dangDung.get(m.ma)} bản ghi dùng - đổi các bản ghi đó trước hoặc ẩn mục.`);
};
/** Trường (lõi hoặc tùy biến) của mọi lược đồ đang dùng bộ `bo`. */
export const truongDungBo = (dsLd: readonly LuocDoForm[], bo: string): Array<{ loai: LoaiTaiNguyen; truong: TruongForm }> =>
  dsLd.flatMap((ld) => ld.truong.filter((t) => t.kieu === 'chon' && t.danhMuc === bo).map((truong) => ({ loai: ld.loai, truong })));

/** Tùy chọn dropdown: mục đang hiện theo thứ tự + mục ẩn nếu đó là giá trị hiện tại (ghi "(đã ẩn)"). */
export const tuyChonDanhMuc = (bo: BoDanhMuc | undefined, hienTai: string | null | undefined): Array<{ ma: string; nhan: string }> => {
  const ds = (bo?.muc ?? []).filter((m) => !m.an || m.ma === hienTai).map((m) => ({ ma: m.ma, nhan: m.an ? `${m.nhan} (đã ẩn)` : m.nhan }));
  if (hienTai && !ds.some((m) => m.ma === hienTai)) ds.push({ ma: hienTai, nhan: `${hienTai} (không có trong danh mục)` });
  return ds;
};
/** Nhãn của các mục (kể cả ẩn) - bảng danh sách / gói công khai cho trò chơi. */
export const nhanDanhMuc = (bo: BoDanhMuc | undefined): Record<string, string> => Object.fromEntries((bo?.muc ?? []).map((m) => [m.ma, m.nhan]));

/** Gộp danh mục đọc từ D1 với gốc mã: bộ hệ thống thiếu thì lấy gốc; cờ hệ thống luôn theo mã. */
export const gopDanhMuc = (tuD1: readonly BoDanhMuc[]): BoDanhMuc[] => {
  const ra = new Map<string, BoDanhMuc>();
  for (const g of DANH_MUC_GOC) ra.set(g.ma, { ...g, muc: g.muc.map((m) => ({ ...m })) });
  for (const b of tuD1) {
    const g = DANH_MUC_GOC.find((x) => x.ma === b.ma);
    const ht = new Set((g?.muc ?? []).map((m) => m.ma));
    const muc = b.muc.map((m) => ({ ma: m.ma, nhan: m.nhan, ...(m.an ? { an: true } : {}), ...(ht.has(m.ma) ? { heThong: true } : {}) }));
    for (const m of g?.muc ?? []) if (!muc.some((x) => x.ma === m.ma)) muc.push({ ...m });
    ra.set(b.ma, { ma: b.ma, nhan: b.nhan, ...(g ? { heThong: true } : {}), muc });
  }
  return [...ra.values()];
};
export const traDanhMuc = (ds: readonly BoDanhMuc[]): TraDanhMuc => (bo) => { const b = ds.find((x) => x.ma === bo); return b ? new Set(b.muc.map((m) => m.ma)) : null; };

// ------------------------------------------------------------------------------------------------ dữ liệu studio đọc
/** `GET /api/studio/luoc-do`: lược đồ hiện hành mọi loại + danh mục. */
export interface DuLieuLuocDo { luocDo: Array<{ loai: LoaiTaiNguyen; nhan: string; phienBan: number; ld: LuocDoForm }>; danhMuc: Array<BoDanhMuc & { phienBan: number }> }
/** Lược đồ của `loai` (chưa nối máy chủ -> gốc trong mã). */
export const ldCua = (du: DuLieuLuocDo | null | undefined, loai: LoaiTaiNguyen): LuocDoForm => du?.luocDo.find((x) => x.loai === loai)?.ld ?? luocDoGoc(loai);
export const dmCua = (du: DuLieuLuocDo | null | undefined): readonly BoDanhMuc[] => du?.danhMuc ?? DANH_MUC_GOC;
/** Nhãn của mục `ma` trong bộ `bo` (kể cả mục ẩn); không có -> `ma`. */
export const nhanMuc = (du: DuLieuLuocDo | null | undefined, bo: string, ma: string): string => dmCua(du).find((b) => b.ma === bo)?.muc.find((m) => m.ma === ma)?.nhan ?? ma;
