/**
 * X2 (27/10/2026) - ĐỊNH TUYẾN HISTORY CỦA TRANG QUẢN TRỊ STUDIO (lõi thuần, không DOM). Một nguồn duy nhất cho: trang quản trị
 * (`src/studio/quan-tri.ts` - khớp đường dẫn -> thẻ / thẻ con, tiêu đề), Pages Function `studio-pages/functions/_middleware.js`
 * (đường dẫn ĐÃ LIỆT KÊ -> trả `quan-tri.html` có nonce; đường lạ -> 404 thật bằng `404.html`), máy dev (`vite.config.ts`) và
 * vitest so với `studio-pages/_routes.json` (mỗi đường dẫn mới PHẢI vào đó - CSP NONCE).
 * Tiếng Việt không dấu; `/#<the>` cũ tự chuyển (`replaceState`).
 */

/** Mã thẻ quản trị (= đường dẫn `/<ma>`). Thứ tự không quan trọng ở đây - thứ tự hiển thị nằm ở `NHOM_QT`. */
export const THE_QT = [
  'dia-danh', 'don-vi', 'noi-dung', 'the-gioi', 'luoc-do', 'dich-vu', 'tai-san', 'sao-luu',
  'nguoi-choi', 'giam-sat', 'bao-sai', 'bao-loi', 'dang-ky',
  'an-ninh', 'bao-mat', 'nhat-ky',
  'nguoi-dung', 'tai-khoan',
] as const;
export type TheQt = (typeof THE_QT)[number];

/** Thẻ con (đường dẫn `/<the>/<con>`). Kiểm toán (`/an-ninh/kiem-toan`) thêm ở phase AN1. */
export const CON_QT: Partial<Record<TheQt, Record<string, string>>> = {
  // ST7: Lược đồ & Danh mục - trang chính là lược đồ trường, thẻ con là danh mục dropdown.
  'luoc-do': { 'danh-muc': 'Danh mục' },
  // ST8: Giá dịch vụ - trang chính là mục + giá, thẻ con là số nhân sự dịch vụ (NPC2).
  'dich-vu': { 'nhan-su': 'Nhân sự dịch vụ' },
  // ST6: Nội dung trò chơi - trang chính là câu nói CSKV / câu mẫu, thẻ con: NPC, câu hỏi, thư viện luật, hàng chờ duyệt + xuất bản.
  'noi-dung': { npc: 'NPC', 'cau-hoi': 'Câu hỏi', luat: 'Văn bản luật', 'cho-duyet': 'Chờ duyệt & xuất bản' },
  // ST9: Tài sản & Nhiệm vụ - trang chính là vật phẩm, thẻ con: sản phẩm địa phương, nhiệm vụ, xuất bản vào gói nội dung.
  'tai-san': { 'san-pham': 'Sản phẩm địa phương', 'nhiem-vu': 'Nhiệm vụ', 'xuat-ban': 'Xuất bản' },
  'an-ninh': { 'su-kien': 'Sự kiện', nguong: 'Ngưỡng', 'chan-ip': 'Chặn IP', 'chan-thiet-bi': 'Chặn thiết bị', 'lien-ket': 'Liên kết ký', csp: 'Báo cáo CSP', 'kiem-toan': 'Kiểm toán', 'san-sang': 'Sẵn sàng' },
};

export type NhomQt = 'noi-dung' | 'nguoi-choi' | 'an-ninh' | 'he-thong';
/** Nhóm của thanh bên (thứ tự hiển thị). */
export const NHOM_QT: ReadonlyArray<{ ma: NhomQt; nhan: string; the: readonly TheQt[] }> = [
  { ma: 'noi-dung', nhan: 'Nội dung', the: ['dia-danh', 'don-vi', 'noi-dung', 'dich-vu', 'tai-san', 'the-gioi', 'luoc-do'] },
  { ma: 'nguoi-choi', nhan: 'Người chơi', the: ['nguoi-choi', 'giam-sat', 'bao-sai', 'bao-loi', 'dang-ky'] },
  { ma: 'an-ninh', nhan: 'An ninh', the: ['an-ninh', 'bao-mat', 'nhat-ky'] },
  { ma: 'he-thong', nhan: 'Hệ thống', the: ['sao-luu', 'nguoi-dung', 'tai-khoan'] },
];

export const TEN_STUDIO = 'Studio Núi Cấm 3D';

/** Đường dẫn của CHÍNH trang quản trị (phục vụ thẻ mặc định). */
const GOC_QT = new Set(['/', '/index.html', '/quan-tri', '/quan-tri.html']);
const LA_THE = new Set<string>(THE_QT);

export interface TuyenQt { ma: TheQt | ''; con: string }

/** Khớp `location.pathname` -> thẻ (`ma: ''` = thẻ mặc định). Đường lạ -> null (máy chủ trả 404). Bỏ MỘT gạch chéo cuối. */
export const khopDuong = (duong: string): TuyenQt | null => {
  if (!/^\/(?:[a-z0-9.-]+(?:\/[a-z0-9-]+)?\/?)?$/.test(duong)) return null;
  const d = duong.length > 1 && duong.endsWith('/') ? duong.slice(0, -1) : duong;
  if (GOC_QT.has(d)) return { ma: '', con: '' };
  const [, ma = '', con = '', thua] = d.split('/');
  if (thua !== undefined || !LA_THE.has(ma)) return null;
  if (!con) return { ma: ma as TheQt, con: '' };
  return CON_QT[ma as TheQt]?.[con] ? { ma: ma as TheQt, con } : null;
};

/** Đường dẫn RIÊNG của các thẻ (không gồm trang gốc) - middleware viết lại sang `/`, `_routes.json` phải có đủ. */
export const DUONG_DAN_THE: readonly string[] = THE_QT.flatMap((ma) => [`/${ma}`, ...Object.keys(CON_QT[ma] ?? {}).map((c) => `/${ma}/${c}`)]);

export const duongCua = (ma: string, con = ''): string => (con ? `/${ma}/${con}` : `/${ma}`);

/** `#the-gioi` (dấu trang trước X2) -> `/the-gioi`; hash không phải thẻ -> null. */
export const tuHashCu = (hash: string): string | null => {
  const m = hash.replace(/^#/, '');
  return LA_THE.has(m) ? `/${m}` : null;
};

export const tieuDeQt = (nhan: string, nhanCon = ''): string => [nhanCon, nhan, TEN_STUDIO].filter(Boolean).join(' - ');

/** Bỏ dấu + chữ thường để tìm ("an ninh" khớp "An ninh", "dia danh" khớp "Địa danh"). */
export const boDau = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();

/** Ô tìm ở thanh trên: thẻ đầu tiên có nhãn chứa chuỗi (không dấu). */
export const timThe = <T extends { nhan: string }>(ds: readonly T[], q: string): T | null => {
  const k = boDau(q.trim());
  if (!k) return null;
  return ds.find((m) => boDau(m.nhan) === k) ?? ds.find((m) => boDau(m.nhan).includes(k)) ?? null;
};
