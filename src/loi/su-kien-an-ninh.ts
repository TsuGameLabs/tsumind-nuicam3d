/**
 * Q0 (23/10/2026): nhãn tiếng Việt cho bảng "Sự kiện an ninh gần đây" (thẻ Bảo mật studio) - lõi THUẦN, không DOM.
 * Nguồn sự kiện: `workers/api/src/khach-la.ts` (khach-la / ghi-tu-khach-la / ip-bi-chan), `workers/api/src/index.ts` (tan-suat),
 * `workers/phong/src/index.ts` (phong-khach-la / phong-nguon-la), `workers/api/src/tuyen-bay.ts` (tuyen-bay).
 * Loại lạ (thêm sau) hiện nguyên mã.
 */

export type MucSuKien = 'thong-tin' | 'nghi' | 'khach-la' | 'chan';

export const NHAN_MUC_SU_KIEN: Record<MucSuKien, string> = {
  chan: 'Bị chặn', 'khach-la': 'Khách lạ', nghi: 'Nghi', 'thong-tin': 'Thông tin',
};

export const NHAN_LOAI_SU_KIEN: Record<string, string> = {
  'khach-la': 'Phần mềm / terminal gọi tuyến đọc',
  'ghi-tu-khach-la': 'Phần mềm / terminal gọi tuyến ghi (đã từ chối)',
  'ip-bi-chan': 'IP / quốc gia trong danh sách chặn',
  'tan-suat': 'Vượt giới hạn tần suất',
  'phong-khach-la': 'Phần mềm nối phòng chơi (đã từ chối)',
  'phong-nguon-la': 'Phòng chơi: trang nguồn lạ (đã từ chối)',
  'chan-thiet-bi': 'Mã thiết bị vượt ngưỡng - chặn tự động',
  'chan-ip-tu-dong': 'IP vượt ngưỡng xa (CGNAT) - chặn tự động',
  'rui-ro-cao': 'Thiết bị có dấu hiệu tự động hóa (điểm rủi ro cao)',
  'ky-sai': 'Chữ ký URL thiếu / sai lặp lại - chặn tự động',
  'tuyen-bay': 'Gọi tuyến bẫy (máy quét lỗ hổng) - chặn tự động',
};

const NHAN_LY_DO: Record<string, string> = {
  'ua-trong': 'không có User-Agent', 'ua-cong-cu': 'UA công cụ dòng lệnh', 'ua-tu-dong': 'trình duyệt tự động',
  'thieu-origin': 'ghi thiếu Origin', 'cheo-trang': 'ghi chéo trang', 'thieu-sec-fetch': 'thiếu Sec-Fetch',
  'thieu-ngon-ngu': 'thiếu Accept-Language', 'cf-bot': 'Cloudflare chấm là bot',
};

export const nhanLoaiSuKien = (loai: string): string => NHAN_LOAI_SU_KIEN[loai] ?? loai;
export const nhanMucSuKien = (muc: string): string => NHAN_MUC_SU_KIEN[muc as MucSuKien] ?? muc;

/** `chi_tiet` (JSON tối đa 1000 ký tự) -> một dòng dễ đọc. JSON hỏng / lạ thì trả nguyên văn (không ném). */
export const tomTatChiTiet = (tho: string | null): string => {
  if (!tho) return '';
  let d: unknown;
  try { d = JSON.parse(tho); } catch { return tho; }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return tho;
  const o = d as Record<string, unknown>;
  const phan: string[] = [];
  if (typeof o.quyTac === 'string') phan.push(`quy tắc ${o.quyTac}`);
  if (typeof o.diem === 'number') phan.push(`${o.diem} điểm`);
  if (Array.isArray(o.lyDo) && o.lyDo.length) phan.push(o.lyDo.map((x) => NHAN_LY_DO[String(x)] ?? String(x)).join(', '));
  if (typeof o.nguon === 'string') phan.push(`nguồn ${o.nguon || '(trống)'}`);
  return phan.length ? phan.join(' - ') : tho;
};
