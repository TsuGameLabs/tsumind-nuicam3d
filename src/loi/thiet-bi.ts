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

/**
 * GPU yếu (đồ họa tích hợp đời cũ / điện thoại tầm thấp) - đọc từ chuỗi bộ dựng hình WebGL. Mali-G71 / G72 / G76 bản 1-4 nhân (`MP3`...)
 * là chip tầm trung, kém xa bản 8-20 nhân cùng tên của máy cờ đầu: đo Mali-G72 MP3 (Helio P70) không giữ nổi mức Vừa (LO-0130).
 */
const GPU_YEU = /(mali-(?:4|t[67])\d{2}|mali-g(?:3[1-9]|5[1-7]|68)\b|mali-g7[126] mp[1-4]\b|adreno \(tm\) (?:[1-4]\d{2}|50\d|51\d|60\d|61\d)\b|powervr|sgx|intel\(r\) (?:hd|uhd) graphics(?: [1-6]\d{2})?\b|swiftshader|llvmpipe|software|microsoft basic render)/i;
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

/**
 * O2 (tài liệu 21/10 mục 2.8): PHÂN HẠNG MÁY lúc khởi động từ mọi tín hiệu có sẵn, không thư viện / bảng benchmark tải ngoài. Trả
 * `muc` (mức bắt đầu) + `tran` (mức cao nhất bộ thích ứng được tự nâng tới) + lý do (ghi vào `__chatLuong` cho bài thử / gỡ lỗi).
 *  - GPU + lõi + bộ nhớ + cảm ứng: `mucTheoGpu(doanMuc(...))` như đợt 9.
 *  - Không WebGL2: Thấp (trò chơi vốn sang bản đồ 2D dự phòng - để hàm tự đủ).
 *  - Điện thoại DPR >= 3 bộ nhớ < 6 GB: hạ một bậc - màn dày điểm ảnh trên máy tầm trung là điểm nghẽn tô điểm ảnh.
 *  - Bật "Tiết kiệm dữ liệu" / mạng 2G: trần Vừa (người dùng đã chọn tiết kiệm; Cao vẽ xa hơn = nạp ô / mô hình xa hơn).
 */
export interface TinHieuMay { gpu?: string | null; soLoi?: number; boNhoGb?: number; diDong: boolean; dpr?: number; mang?: MangTin | null; webgl2?: boolean }
const BAC: MucDoHoa[] = ['thap', 'vua', 'cao'];
const thapHon = (a: MucDoHoa, b: MucDoHoa): MucDoHoa => (BAC.indexOf(a) <= BAC.indexOf(b) ? a : b);
export const phanHang = (t: TinHieuMay, goc: MucDoHoa): { muc: MucDoHoa; tran: MucDoHoa; lyDo: string[] } => {
  const lyDo: string[] = [];
  if (t.webgl2 === false) return { muc: 'thap', tran: 'thap', lyDo: ['khong-webgl2'] };
  let muc = mucTheoGpu(t.gpu, goc, { diDong: t.diDong, soLoi: t.soLoi, boNhoGb: t.boNhoGb });
  lyDo.push(t.gpu ? `gpu:${muc}` : `may:${muc}`);
  if (t.diDong && (t.dpr ?? 1) >= 3 && (t.boNhoGb ?? 4) < 6 && muc !== 'thap') { muc = BAC[BAC.indexOf(muc) - 1]; lyDo.push('dpr-cao'); }
  let tran = muc;
  if (t.mang?.saveData || t.mang?.effectiveType === '2g' || t.mang?.effectiveType === 'slow-2g') {
    tran = thapHon(tran, 'vua'); muc = thapHon(muc, tran); lyDo.push('tiet-kiem-mang');
  }
  return { muc, tran, lyDo };
};

/**
 * O2: TIẾT KIỆM PIN (Battery Status API - chỉ Chromium khai): đang KHÔNG sạc và pin <= 20 % -> khóa 30 khung/giây + trần Vừa. Không
 * khai = không đổi gì. THUẦN.
 */
export const cheDoPin = (pin: { charging?: boolean; level?: number } | null | undefined): { khoaFps: number; tran: MucDoHoa } | null =>
  pin && pin.charging === false && typeof pin.level === 'number' && pin.level <= 0.2 ? { khoaFps: 30, tran: 'vua' } : null;

/** Khóa khung hình: bỏ khung `bayGio` nếu chưa đủ khoảng cách tới khung đã vẽ trước (chừa 1,5 ms lệch đồng bộ màn hình). THUẦN. */
export const boKhung = (bayGio: number, khungTruoc: number, khoaFps: number): boolean =>
  khoaFps > 0 && khungTruoc >= 0 && bayGio - khungTruoc < 1000 / khoaFps - 1.5;

/** O2: "Giảm hiệu ứng" chưa từng chọn tay thì theo `prefers-reduced-motion` của hệ điều hành; đã chọn ('1' / '0') thì giữ. THUẦN. */
export const giamHieuUngMacDinh = (daLuu: string | null | undefined, heThongGiam: boolean): boolean =>
  daLuu === '1' ? true : daLuu === '0' ? false : heThongGiam;

/**
 * O2: mất ngữ cảnh WebGL - three.js tự dựng lại tài nguyên khi trình duyệt trả ngữ cảnh. Mời TẢI LẠI trang khi mất >= 3 lần trong phiên
 * (máy không giữ nổi kể cả ở Thấp) hoặc quá 10 giây chưa được trả. THUẦN.
 */
export const nenTaiLaiSauMat = (soLan: number, giayCho: number): boolean => soLan >= 3 || giayCho > 10;
