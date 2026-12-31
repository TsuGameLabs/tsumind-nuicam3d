/**
 * NT1 (30/11/2026) - CỬA DUY NHẤT của lớp nền tảng. Phần còn lại của mã (trò chơi, studio) CHỈ nhập từ đây, không nhập thẳng
 * `web/` hay `tauri/`.
 *
 * `__NEN_TANG__` do vite `define` đặt ở `vite.config.ts` ('web'; bản studio dùng chung define đó). Nhánh `tauri` nạp TRỄ bằng
 * `import()` nên khi build bản web, hằng số gập thành `'web'` -> nhánh kia bị bỏ hẳn, KHÔNG một byte nào của vỏ native vào gói
 * khởi động (ngân sách 300 kB gzip của `tools/kiem-tra/ngan-sach.mjs`). Phép thử `nt1-nen-tang.test.ts` kiểm tệp này không
 * nhập TĨNH `./tauri`.
 */
import type { Nen, NenTang } from './kieu';

declare const __NEN_TANG__: Nen | undefined;

export type { CapNhat, ChungThuc, Luu, Mang, Nen, NenTang, NguonTep, TinNen } from './kieu';
export { docBanChromium, doKhaNang, tinhKhaNang, type KhaNang, type MoiTruongDo } from './kha-nang';

/** Nền đang build. Thiếu `define` (vd chạy bằng ts-node trần) thì coi là web. */
export const NEN: Nen = typeof __NEN_TANG__ === 'string' ? __NEN_TANG__ : 'web';

/**
 * Đang chạy trong app Android? Bản này không có máy chủ: mọi tệp nằm trong APK, `/api/*` luôn trả 404 ngay trong máy, nên bỏ
 * nhiều người, tài khoản, thủy vân truy vết, service worker và mọi lượt gửi dữ liệu.
 */
export const LA_APP = NEN === 'android';

/** Cầu nối với vỏ Android (thoát, lưu ảnh / phim, giữ màn hình sáng). Nạp trễ nên không vào gói web. */
export const caiCauNoiApp = (): Promise<void> => (NEN === 'android' ? import('./android/cau-noi').then((m) => m.caiCauNoi()) : Promise.resolve());

let danhCho: Promise<NenTang> | null = null;

/** Hiện thực của nền đang build. Gọi nhiều lần vẫn MỘT đối tượng (nạp trễ đúng một lượt). */
export const layNenTang = (): Promise<NenTang> => {
  danhCho ??= NEN === 'tauri'
    ? import('./tauri').then((m) => m.nenTangTauri)
    : import('./web').then((m) => m.nenTangWeb);
  return danhCho;
};
