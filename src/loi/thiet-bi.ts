/**
 * THIẾT BỊ + TẢI (đợt 9 Q4, Z26) - phần THUẦN. Ba quyết định theo thiết bị đang chạy, không hỏi người dùng:
 *  1. TẢI NGẦM gói offline (`giao-dien/goi-offline.ts`): chỉ khi Wi-Fi / mạng dây / mạng không đo lưu lượng; 4G hoặc bật "Tiết kiệm
 *     dữ liệu" thì chỉ tải phần đang cần (như cũ). Trình duyệt không khai loại mạng: máy tính thì tải, điện thoại thì không.
 *  2. TOÀN MÀN HÌNH + KHÓA NGANG ở lượt chạm đầu - chỉ nơi có `screen.orientation.lock` (Android Chrome); iPhone giữ quay bằng CSS.
 *  3. MỨC ĐỒ HỌA ban đầu theo GPU (`WEBGL_debug_renderer_info`) + lõi / bộ nhớ, rồi đo khung hình 5 giây đầu để hạ nếu cần.
 */
import type { MucDoHoa } from './chat-luong';

/** Thông tin mạng (`navigator.connection`, chỉ Chromium khai). */
export interface MangTin { type?: string; effectiveType?: string; saveData?: boolean }

/** Có tự tải ngầm toàn bộ gói offline không. `diDong` = màn cảm ứng / thiết bị cầm tay. */
export const nenTaiNgam = (mang: MangTin | null | undefined, diDong: boolean, tatTay = false): boolean => {
  if (tatTay) return false;
  if (!mang) return !diDong;
  if (mang.saveData) return false;
  if (mang.type === 'wifi' || mang.type === 'ethernet') return true;
  if (mang.type && mang.type !== 'unknown' && mang.type !== 'other' && mang.type !== 'none') return false; // cellular, bluetooth, wimax
  // Không khai loại (máy tính Chrome chỉ khai `effectiveType`): máy tính tải khi mạng không quá chậm; điện thoại không tải.
  return !diDong && mang.effectiveType !== 'slow-2g' && mang.effectiveType !== '2g';
};

/** Lượt chạm đầu có nên vào toàn màn hình + khóa ngang không. */
export const nenToanManHinh = (tb: { coKhoaHuong: boolean; choToanManHinh: boolean; camUng: boolean; dangToanManHinh: boolean; kiosk?: boolean }): boolean =>
  tb.coKhoaHuong && tb.choToanManHinh && tb.camUng && !tb.dangToanManHinh && !tb.kiosk;

/** GPU yếu (đồ họa tích hợp đời cũ / điện thoại tầm thấp) - đọc từ chuỗi bộ dựng hình WebGL. */
const GPU_YEU = /(mali-(?:4|t[67])\d{2}|mali-g(?:3[1-9]|5[1-2])\b|adreno \(tm\) (?:[1-4]\d{2}|50\d|51\d|60\d)\b|powervr|sgx|intel\(r\) (?:hd|uhd) graphics(?: [1-6]\d{2})?\b|swiftshader|llvmpipe|software|microsoft basic render)/i;
const GPU_MANH = /(nvidia|geforce|rtx|radeon (?:rx|pro)|apple m[1-9]|apple gpu|adreno \(tm\) (?:7[3-9]\d|8\d{2})|mali-g7[1-9]|mali-g[6-9]1\d|immortalis|iris xe|arc)/i;

/**
 * Mức đồ họa ban đầu cho "Tự động": GPU yếu -> Thấp; GPU mạnh trên máy đủ lõi / bộ nhớ -> Cao (điện thoại tối đa Vừa); còn lại theo
 * `goc` (đoán từ lõi / bộ nhớ - `doanMuc`). Không đọc được tên GPU thì giữ `goc`.
 */
export const mucTheoGpu = (gpu: string | null | undefined, goc: MucDoHoa, may: { diDong: boolean; soLoi?: number; boNhoGb?: number }): MucDoHoa => {
  if (!gpu) return goc;
  if (GPU_YEU.test(gpu)) return 'thap';
  if (GPU_MANH.test(gpu)) {
    if (may.diDong) return (may.boNhoGb ?? 4) >= 4 ? 'vua' : goc;
    return (may.soLoi ?? 4) >= 6 && (may.boNhoGb ?? 8) >= 8 ? 'cao' : 'vua';
  }
  return goc;
};

/**
 * Đo khung hình 5 GIÂY ĐẦU sau khi cảnh sẵn sàng: trung bình < 22 khung/giây thì hạ NGAY một bậc (không chờ bộ tự động 4 giây x nhiều
 * lượt); < 12 thì về Thấp luôn. Trả mức mới hoặc `null` (giữ).
 */
export const mucSauDoDau = (muc: MucDoHoa, fpsTb: number): MucDoHoa | null => {
  if (!Number.isFinite(fpsTb) || fpsTb <= 0) return null;
  if (fpsTb < 12 && muc !== 'thap') return 'thap';
  if (fpsTb < 22) return muc === 'cao' ? 'vua' : muc === 'vua' ? 'thap' : null;
  return null;
};
