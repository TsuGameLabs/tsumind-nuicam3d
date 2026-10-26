/**
 * ĐĂNG KÝ NHẬN TIN PHÁT HÀNH (kế hoạch G2, 26/10/2026) - biểu mẫu ở trang giới thiệu: email (bắt buộc), tên gọi (tùy chọn), nền tảng
 * (một hoặc nhiều), ngôn ngữ, ô đồng ý. THUẦN, dùng chung trang (`src/gioi-thieu.ts`) và Worker (`workers/api/src/dang-ky.ts`).
 * Chống spam KHÔNG dùng Turnstile (phải nới CSP): ô bẫy ẩn `web` (người thật để trống) + giới hạn tần suất theo IP đã băm ở Worker.
 */
export const NEN_TANG = ['windows', 'macos', 'linux', 'google-play', 'app-store', 'steam', 'microsoft-store'] as const;
export type NenTang = (typeof NEN_TANG)[number];
export const TEN_NEN_TANG: Record<NenTang, string> = {
  windows: 'Windows', macos: 'macOS', linux: 'Linux', 'google-play': 'Google Play', 'app-store': 'App Store', steam: 'Steam', 'microsoft-store': 'Microsoft Store',
};
export const laNenTang = (x: unknown): x is NenTang => typeof x === 'string' && (NEN_TANG as readonly string[]).includes(x);

export interface DangKy { email: string; ten: string; nenTang: NenTang[]; ngonNgu: 'vi' | 'en'; bay: boolean }

/** Dạng email đủ dùng (không thay được thư xác nhận): một `@`, phần tên miền có dấu chấm, không khoảng trắng, <= 254 ký tự. */
export const laEmail = (s: string): boolean => s.length <= 254 && /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(s);

// Ký tự điều khiển + định hướng chữ (giả mạo hiển thị trong bảng quản trị).
const KY_TU_LA = /[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g;

/** Kiểm thân yêu cầu; trả chuỗi lỗi (tiếng Việt, hiện cho người dùng) hoặc bản đã chuẩn hóa. */
export const docDangKy = (x: unknown): DangKy | string => {
  if (!x || typeof x !== 'object') return 'Thiếu dữ liệu.';
  const o = x as Record<string, unknown>;
  const email = typeof o.email === 'string' ? o.email.trim().toLowerCase() : '';
  if (!laEmail(email)) return 'Email không hợp lệ.';
  const ten = typeof o.ten === 'string' ? o.ten.replace(KY_TU_LA, '').replace(/\s+/g, ' ').trim() : '';
  if (ten.length > 60) return 'Tên gọi dài quá 60 ký tự.';
  const ds = Array.isArray(o.nenTang) ? o.nenTang.filter(laNenTang) : [];
  const nenTang = NEN_TANG.filter((n) => ds.includes(n));
  if (!nenTang.length) return 'Chọn ít nhất một nền tảng.';
  if (o.dongY !== true) return 'Cần đồng ý để chúng tôi lưu email.';
  return { email, ten, nenTang, ngonNgu: o.ngonNgu === 'en' ? 'en' : 'vi', bay: typeof o.web === 'string' && o.web.trim() !== '' };
};

/** Cột `nen_tang` lưu dạng `,windows,linux,` - gỡ một nền tảng bằng `replace(',x,', ',')`, tìm bằng `LIKE '%,x,%'`. */
export const vietNenTang = (ds: readonly NenTang[]): string => `,${NEN_TANG.filter((n) => ds.includes(n)).join(',')},`;
export const docNenTang = (s: string): NenTang[] => s.split(',').filter(laNenTang);
/** Gộp lần đăng ký lại cùng email: hợp hai danh sách. */
export const gopNenTang = (cu: string, moi: readonly NenTang[]): string => vietNenTang([...docNenTang(cu), ...moi]);
