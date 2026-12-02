/**
 * NT4 (30/11/2026) - CHÍNH SÁCH ĐỒ HỌA THEO NỀN (mục 1 + 6 của `docs/ke-hoach/KE_HOACH_NATIVE_29_11.md`).
 *
 * Một chỗ trả lời ba câu mà bản web và bản native trả lời KHÁC nhau:
 *   1. Có được dùng texture nén KTX2 / Basis không? (web KHÔNG, vỏ native CÓ - xem `duocDungKtx2`)
 *   2. Mức đồ họa + trần tự nâng + ngân sách thời gian khung ban đầu là gì? (native lấy theo BẢNG hạng máy mục 6.1 vì tài
 *      nguyên nằm trong máy; web vẫn đi đường đoán của `src/loi/thiet-bi.ts` - không đổi hành vi đang chạy)
 *   3. Có bật đường WebGPU không? (CHỈ khi có cờ - mặc định tắt, xem `nenDungWebGpu`)
 *
 * Không nhập three.js (luật mục 3.1, vitest NT1 chặn): tệp này chỉ QUYẾT ĐỊNH, nơi dựng hình tự áp.
 */
import { nguongTheoChiTieu, THAM_SO, type MucDoHoa } from '../loi/chat-luong';
import { nganSachKhung } from '../loi/nhip-khung';
import type { KhaNang } from './kha-nang';
import type { Nen } from './kieu';

/**
 * KTX2 chỉ bật trong vỏ native. Bản web TẮT vì CSP thật của Pages (16/10/2026 treo production 10 phút, `docs/BAY_DA_GAP.md`):
 * bộ giải mã Basis của Emscripten dựng hàm từ chuỗi, `script-src 'self' 'wasm-unsafe-eval'` chặn. Trong vỏ thì CSP do chính
 * ta đặt ở `native/tauri.conf.json` - nhưng ta KHÔNG nới `unsafe-eval` ở đó (cổng `tools/dong-goi/cau-hinh-tauri.mjs` chặn),
 * nên điều kiện bật là bộ giải mã đi kèm KHÔNG cần eval: cổng `tools/dong-goi/kiem-basis.mjs` kiểm đúng chuyện đó trước khi
 * chuỗi build native đóng gói ảnh KTX2.
 */
export const duocDungKtx2 = (nen: Nen, webgl2: boolean): boolean => nen === 'tauri' && webgl2;

/** Thư mục bộ giải mã Basis - nằm RỜI trong bộ cài (không vào `tn.pak`) nên cả hai nền đọc cùng một đường. */
export const DUONG_BASIS = '/basis/';

export interface CauHinhDoHoa {
  nen: Nen;
  /** Mức đồ họa ban đầu. */
  muc: MucDoHoa;
  /** Mức cao nhất bộ thích ứng được tự nâng tới. */
  tran: MucDoHoa;
  /** Trần tỉ lệ điểm ảnh của mức (kẹp thêm theo DPR ở nơi dựng hình). */
  tiLeTran: number;
  /** Chỉ tiêu FPS p95 của hạng máy (mục 6.1). */
  chiTieuFps: number;
  /** Ngân sách thời gian một khung (ms) suy từ chỉ tiêu trên. */
  nganSachKhungMs: number;
  /** Ngưỡng hạ / nâng MỨC cho đúng mức đề nghị của hạng máy (các mức khác giữ bảng của bản web). */
  nguongMuc: { ha: number; nang: number };
  ktx2: boolean;
  duongBasis: string;
  webgpu: boolean;
}

/** Cờ bật đường WebGPU: `?webgpu=1` trên URL hoặc biến môi trường lúc build. Chuỗi nào khác đều là TẮT. */
export const coBat = (x: string | null | undefined): boolean => x === '1' || x === 'true';

/**
 * ĐƯỜNG WEBGPU LÀ TÙY CHỌN SAU CỜ, mặc định TẮT ở cả hai nền. Vì sao không bật dù WebView2 / WebView Android đã có WebGPU:
 * 12 tệp của `src/the-gioi/` + `src/studio/` dựng hình bằng `ShaderMaterial` / `onBeforeCompile` (GLSL), mà
 * `WebGPURenderer` của three.js chỉ hiểu vật liệu nút (TSL) - bật lên là mất vòm trời, nước, mưa, ra-đa. Cờ này để ĐO khả
 * năng của WebView và để phần chuyển TSL về sau thử từng bước, không phải công tắc phát hành.
 */
export const nenDungWebGpu = (nen: Nen, kn: Pick<KhaNang, 'webgpu' | 'webgl2'>, bat: boolean): boolean =>
  bat && nen === 'tauri' && kn.webgpu && kn.webgl2;

/** Chính sách đồ họa cho máy đang chạy. `co.webgpu` là cờ của mục trên. THUẦN với `KhaNang` đã dò. */
export const cauHinhDoHoa = (nen: Nen, kn: KhaNang, co: { webgpu?: boolean } = {}): CauHinhDoHoa => {
  // Native: tin BẢNG hạng máy (tài nguyên trong máy, CSP của chính ta, không có hạn mức CDN) - `docHangMay` đã hạ về "thấp"
  // khi máy thật sự yếu. Web: giữ nguyên đường đoán cũ của `src/loi/thiet-bi.ts`, tệp này chỉ trả lại mức đang có.
  const muc: MucDoHoa = kn.hang.muc;
  const chiTieuFps = kn.hang.fps;
  return {
    nen,
    muc,
    tran: muc,
    tiLeTran: THAM_SO[muc].tiLeDiemAnh,
    chiTieuFps,
    nganSachKhungMs: nganSachKhung(chiTieuFps),
    nguongMuc: nguongTheoChiTieu(chiTieuFps),
    ktx2: duocDungKtx2(nen, kn.webgl2),
    duongBasis: DUONG_BASIS,
    webgpu: nenDungWebGpu(nen, kn, Boolean(co.webgpu)),
  };
};
