/**
 * Phase AN1 (27/10/2026): LÕI THUẦN bảo vệ tuyến studio - nguồn (Origin) được phép, mã chống CSRF theo phiên Access, nhóm tuyến An ninh
 * và trần tần suất của chúng, quyền An ninh tách theo hành động. Worker (`workers/api/src/studio.ts`) và vitest dùng chung.
 */

import { NGUON_STUDIO, XEM_TRUOC_STUDIO } from './ten-mien';

/** Nguồn mặc định của studio (`src/loi/ten-mien.ts`). Bản xem trước Pages (`<id>.<du-an-studio>.pages.dev`) cũng qua Access + cùng Worker. */
export { NGUON_STUDIO };
const XEM_TRUOC = XEM_TRUOC_STUDIO;

/** `them` = biến `STUDIO_NGUON` (danh sách cách nhau bởi dấu phẩy / khoảng trắng) - chỉ nhận `https://<host>` không đường dẫn. */
export const dsNguon = (them: string | undefined): string[] => [
  ...NGUON_STUDIO,
  ...(them ?? '').split(/[,\s]+/).map((s) => s.trim().toLowerCase()).filter((s) => /^https:\/\/[a-z0-9.-]+(:\d+)?$/.test(s)),
];
/** Origin trình duyệt gửi kèm mọi yêu cầu ghi. Thiếu / "null" / lạ -> không hợp lệ. */
export const nguonHopLe = (origin: string | null, ds: readonly string[]): boolean => {
  if (!origin || origin === 'null') return false;
  const o = origin.trim().toLowerCase();
  return ds.includes(o) || XEM_TRUOC.test(o);
};

/** Chuỗi được ký thành mã CSRF: gắn với email + định danh người dùng Access + lúc cấp phiên (`iat`) - phiên Access mới = mã mới. */
export const chuoiCsrf = (email: string, sub: string, iat: number): string => `csrf|v1|${email}|${sub}|${iat}`;

/** So sánh hằng thời gian (độ dài khác -> sai ngay, độ dài là công khai). */
export const bangNhau = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i += 1) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

/** Nhóm tuyến AN NINH (`/api/studio/<p0>/...`) - trần tần suất riêng theo email + IP (tài liệu 20261026 mục 5.2). */
export const TUYEN_AN_NINH = ['an-ninh', 'chan-ip', 'chan-thiet-bi', 'tai-khoan', 'kiem-toan', 'lien-ket', 've-thao-tac', 'bao-cao-csp'] as const;
export const laTuyenAnNinh = (p0: string | undefined): boolean => (TUYEN_AN_NINH as readonly string[]).includes(p0 ?? '');
export const TRAN_AN_NINH = { doc: 60, ghi: 10 } as const;
/** Số giây tới đầu phút kế (cửa sổ đếm theo phút lịch). */
export const giayConLai = (bayGio: number): number => 60 - Math.floor((bayGio % 60_000) / 1000);

/** Quyền An ninh tách theo hành động (bảng vai trò D1, migration 0022). Quản trị luôn đủ cả ba; Giám sát chỉ Xem (như trước AN1). */
export const QUYEN_AN_NINH = {
  xem: ['quan-tri', 'giam-sat', 'an-ninh-xem', 'an-ninh-chan', 'an-ninh-nguong'],
  chan: ['quan-tri', 'an-ninh-chan'],
  nguong: ['quan-tri', 'an-ninh-nguong'],
} as const;
export interface QuyenAnNinh { xem: boolean; chan: boolean; nguong: boolean }
export const quyenAnNinh = (vaiTro: readonly string[]): QuyenAnNinh => ({
  xem: vaiTro.some((v) => (QUYEN_AN_NINH.xem as readonly string[]).includes(v)),
  chan: vaiTro.some((v) => (QUYEN_AN_NINH.chan as readonly string[]).includes(v)),
  nguong: vaiTro.some((v) => (QUYEN_AN_NINH.nguong as readonly string[]).includes(v)),
});

/** Nhật ký kiểm toán: hành động nhạy cảm được ghi (tài liệu 20261026 mục 3.G). */
export const HANH_DONG_KIEM_TOAN = ['chan-ip', 'sua-han-chan-ip', 'go-chan-ip', 'sua-nguong-an-ninh', 'dat-vai-tro', 'chan-thiet-bi', 'mo-chan-thiet-bi', 'sua-chan-tu-dong', 'thu-hoi-lien-ket', 'tao-ve-thao-tac'] as const;
