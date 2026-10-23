/**
 * CHỐNG SAO CHÉP + DEVTOOLS (kế hoạch B2, 23/10/2026) - LÕI THUẦN cấu hình, dùng chung trò chơi / trang giới thiệu / nhúng / studio /
 * Worker `ban-do-3d-api`. Nằm trong CÙNG đối tượng `cau_hinh.bao_mat` với thủy vân (trường `baoVe`), quản trị bật / tắt TỪNG LỚP
 * theo TỪNG trang ở studio thẻ "Bảo mật".
 *  - Không có bảo vệ tuyệt đối cho mã chạy trên máy người chơi: các lớp này chỉ làm tốn công + để lại dấu vết (tín hiệu, thủy vân).
 *  - DevTools: `tat` (không đo), `ghi` (đo -> gửi tín hiệu + bật thủy vân Tự động), `man-den` (thêm màn đen phủ cho tới khi đóng).
 */
import type { TrangBaoMat } from './thuy-van';

export type CheDoDevtools = 'tat' | 'ghi' | 'man-den';
export interface LopBaoVe {
  /** Chặn menu chuột phải (ngoài ô nhập). */
  chuotPhai: boolean;
  /** Chặn bôi đen chữ (CSS `user-select` + `selectstart`, ngoài ô nhập). */
  boiDen: boolean;
  /** Chặn kéo ảnh / canvas ra ngoài. */
  keoTha: boolean;
  /** Chặn sự kiện chép / cắt ngoài ô nhập. */
  saoChep: boolean;
  /** Chặn phím lưu / xem nguồn / in / mở DevTools (cố gắng - trình duyệt có thể không cho chặn). */
  phim: boolean;
  /** Trang in ra trắng. */
  inAn: boolean;
  devtools: CheDoDevtools;
}
export type CauHinhBaoVe = Record<TrangBaoMat, LopBaoVe>;

export const TEN_LOP: ReadonlyArray<[Exclude<keyof LopBaoVe, 'devtools'>, string]> = [
  ['chuotPhai', 'Chuột phải'], ['boiDen', 'Bôi đen chữ'], ['keoTha', 'Kéo ảnh'], ['saoChep', 'Chép / cắt'], ['phim', 'Phím lưu / nguồn / in / DevTools'], ['inAn', 'In trang'],
];
export const NHAN_DEVTOOLS: Record<CheDoDevtools, string> = { tat: 'Tắt', ghi: 'Chỉ ghi tín hiệu', 'man-den': 'Ghi + màn đen' };

const DAY_DU: LopBaoVe = { chuotPhai: true, boiDen: true, keoTha: true, saoChep: true, phim: true, inAn: true, devtools: 'man-den' };
/** Mặc định khi phát hành B2: mọi lớp BẬT ở trang công khai (màn đen chỉ có trên máy tính - điện thoại không đo). Studio là công cụ
 *  của đội ngũ (editor dùng chuột phải, quản trị cần chép email / IP): chỉ chặn phím + in, DevTools chỉ ghi. */
export const BAO_VE_MAC_DINH: CauHinhBaoVe = {
  'tro-choi': DAY_DU,
  'gioi-thieu': DAY_DU,
  nhung: DAY_DU,
  studio: { chuotPhai: false, boiDen: false, keoTha: false, saoChep: false, phim: true, inAn: true, devtools: 'ghi' },
};

const docLop = (v: unknown, md: LopBaoVe): LopBaoVe => {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
  const b = (k: keyof LopBaoVe) => (typeof o[k] === 'boolean' ? o[k] as boolean : md[k] as boolean);
  return {
    chuotPhai: b('chuotPhai'), boiDen: b('boiDen'), keoTha: b('keoTha'), saoChep: b('saoChep'), phim: b('phim'), inAn: b('inAn'),
    devtools: o.devtools === 'tat' || o.devtools === 'ghi' || o.devtools === 'man-den' ? o.devtools : md.devtools,
  };
};

/** Chuẩn hóa `baoVe` đọc từ D1 / máy chủ: trang thiếu / trường hỏng -> mặc định. */
export const docCauHinhBaoVe = (tho: unknown): CauHinhBaoVe => {
  const o = tho && typeof tho === 'object' && !Array.isArray(tho) ? tho as Record<string, unknown> : {};
  return {
    'tro-choi': docLop(o['tro-choi'], BAO_VE_MAC_DINH['tro-choi']),
    'gioi-thieu': docLop(o['gioi-thieu'], BAO_VE_MAC_DINH['gioi-thieu']),
    nhung: docLop(o.nhung, BAO_VE_MAC_DINH.nhung),
    studio: docLop(o.studio, BAO_VE_MAC_DINH.studio),
  };
};

// ---------------------------------------------------------------- quyết định theo sự kiện (lớp DOM chỉ việc gọi)
/** Phần tử cho phép chọn / chép / chuột phải: ô nhập, vùng soạn thảo, phần tử đánh dấu `data-cho-chep`. */
export const CHON_CHO_PHEP = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [data-cho-chep]';

export interface PhimTho { key: string; code?: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }

/** Tổ hợp phím cần chặn (lưu trang, xem nguồn, in, mở DevTools). KHÔNG chặn Ctrl+C / V / Z / F - editor + ô nhập dùng. */
export const laPhimCam = (e: PhimTho): boolean => {
  // macOS: Opt đổi `key` thành ký tự lạ (Cmd+Opt+I -> 'ˆ') - lấy chữ từ `code` (vị trí phím) khi có.
  const k = e.code && /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'F12') return true;
  const mod = e.ctrlKey || e.metaKey;
  if (!mod) return false;
  if (!e.shiftKey && !e.altKey && (k === 's' || k === 'u' || k === 'p')) return true;
  // Ctrl+Shift+I / J / C (Windows / Linux), Cmd+Opt+I / J / C / U (macOS).
  if ((e.shiftKey || e.altKey) && (k === 'i' || k === 'j' || k === 'c' || (e.altKey && k === 'u'))) return true;
  return false;
};
