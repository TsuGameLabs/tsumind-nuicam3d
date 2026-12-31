/**
 * NT1 (30/11/2026) - LỚP NỀN TẢNG, phần KIỂU. Mục 3.1 của `docs/ke-hoach/KE_HOACH_NATIVE_29_11.md`: MỘT giao diện, hai hiện thực
 * (`web/` và `tauri/`) để trò chơi + studio không bao giờ phải biết nó đang chạy trong trình duyệt hay trong vỏ native.
 *
 * LUẬT (vitest `nt1-nen-tang.test.ts` chặn khi vi phạm):
 *   - `src/loi/` KHÔNG được nhập `src/nen-tang/` (lõi thuần không biết nền tảng).
 *   - `src/nen-tang/` KHÔNG được nhập three.js (đây là lớp nền tảng, không dựng hình).
 *   - `window.__TAURI__` chỉ được xuất hiện trong `src/nen-tang/tauri/`.
 */
/** `android` (31/12/2026) = bản web đóng gói TRONG app Android (WebView gốc, `app/`): cùng hiện thực với `web`, chỉ khác là không có máy chủ. */
export type Nen = 'web' | 'tauri' | 'android';

/** NGUỒN TÀI NGUYÊN. Web: URL công khai qua CDN. Native (NT3): giao thức `tg://` đọc khối đã mã hóa trong Rust, không có tệp rõ. */
export interface NguonTep {
  /** URL dùng được cho bộ nạp three.js / `<img>` / `fetch`. `ten` là đường dẫn tương đối như `models/cay.abc123.glb`. */
  duong: (ten: string) => string;
  /** Đọc thẳng byte - cho tệp nhỏ (manifest, JSON cấu hình). */
  byte: (ten: string) => Promise<Uint8Array>;
  /** Tài nguyên nằm SẴN trong máy (không cần mạng để vào game)? web = false, native = true. */
  trongMay: boolean;
}

/** LƯU TRỮ theo thiết bị. Web: `localStorage` (có thể bị chặn / đầy). Native: kho của vỏ (không bị chế độ riêng tư xóa). */
export interface Luu {
  doc: (khoa: string) => string | null;
  /** `false` = không ghi được (riêng tư / đầy) - người gọi PHẢI chạy tiếp bình thường, không ném lỗi. */
  ghi: (khoa: string, giaTri: string) => boolean;
  xoa: (khoa: string) => void;
}

/** MẠNG. Native (NT5) thêm pin SPKI + cấm cleartext; web dùng `fetch` của trình duyệt. */
export interface Mang {
  goi: (duong: string, o?: RequestInit) => Promise<Response>;
  /** Gốc tuyệt đối của API. Web = '' (cùng origin); native = `https://<tên miền>` vì vỏ không có origin như trang web. */
  gocApi: string;
}

/** THÔNG TIN NỀN đang chạy (hạng máy tính riêng bằng `src/loi/hang-may.ts`). */
export interface TinNen {
  nen: Nen;
  heDieuHanh: import('../loi/hang-may').HeDieuHanh;
  /** Phiên bản WebView / Chromium nếu đọc được từ UA - `null` = không biết. */
  webView: number | null;
  /** Phiên bản ứng dụng (web: phiên bản bản build; native: phiên bản bộ cài). */
  phienBanUngDung: string;
}

/** CHỨNG THỰC NỀN TẢNG (NT5): Android Play Integrity, iOS App Attest. Trả `null` = nền này không có (web, Windows). */
export interface ChungThuc {
  the: (thachThuc: string) => Promise<string | null>;
}

/** CẬP NHẬT (NT6). Web: service worker tự lo nên `kiem` trả `null`. Native: manifest ký Ed25519 trên R2. */
export interface CapNhat {
  kiem: () => Promise<{ phienBan: string; ghiChu: string } | null>;
  ap: () => Promise<void>;
}

export interface NenTang {
  nen: Nen;
  tep: NguonTep;
  luu: Luu;
  mang: Mang;
  may: TinNen;
  chungThuc: ChungThuc;
  capNhat: CapNhat;
}
