/**
 * NT1 (30/11/2026) - DÒ KHẢ NĂNG của máy đang chạy (mục 3.1). Đọc môi trường thật nhưng MỌI phép quyết định nằm trong hàm nhận
 * `MoiTruongDo` nên vitest kiểm được không cần DOM.
 *
 * KTX2: web TẮT, native BẬT. Lý do ở kế hoạch native mục 1 - bản web tắt vì CSP thật của Pages (16/10/2026 treo production 10
 * phút, `docs/BAY_DA_GAP.md`), còn trong vỏ Tauri thì CSP do CHÍNH ta đặt ở `tauri.conf.json` nên hết rào.
 */
import { docNenTuUa, docHangMay, type KetQuaHang, type TinHieuMay } from '../loi/hang-may';
import { duocDungKtx2 } from './do-hoa';
import type { Nen } from './kieu';

export interface KhaNang {
  webgl2: boolean;
  webgpu: boolean;
  /** Được phép dùng texture nén KTX2 / Basis hay không (xem chú thích đầu tệp). */
  ktx2: boolean;
  soLoi: number;
  /** RAM gần đúng (GB) - `null` = trình duyệt không khai (Safari / Firefox). */
  boNhoGb: number | null;
  camUng: boolean;
  dpr: number;
  /** Ghi được vào kho của thiết bị? `false` = chế độ riêng tư / bị chặn. */
  luuDuoc: boolean;
  tinHieu: TinHieuMay;
  hang: KetQuaHang;
}

/** Môi trường để dò - tách ra để phép thử tiêm được giá trị thay vì cần trình duyệt thật. */
export interface MoiTruongDo {
  ua?: string;
  soLoi?: number;
  boNhoGb?: number;
  soCham?: number;
  dpr?: number;
  coWebGpu?: boolean;
  thuWebGl2?: () => boolean;
  thuLuu?: () => boolean;
}

/** Số bản Chromium trong UA (WebView Android dùng chung số này) - `null` nếu không có. THUẦN. */
export const docBanChromium = (ua: string): number | null => {
  const m = /(?:Chrome|Chromium|CriOS)\/(\d+)/.exec(ua);
  const v = m ? Number(m[1]) : Number.NaN;
  return Number.isFinite(v) && v > 0 ? v : null;
};

/** Quyết định khả năng từ môi trường đã đọc. THUẦN (không đụng `window`). */
export const tinhKhaNang = (nen: Nen, mt: MoiTruongDo): KhaNang => {
  const ua = mt.ua ?? '';
  const webgl2 = mt.thuWebGl2 ? mt.thuWebGl2() : false;
  const camUng = (mt.soCham ?? 0) > 0;
  const tinHieu: TinHieuMay = {
    heDieuHanh: docNenTuUa(ua),
    soLoi: mt.soLoi,
    boNhoGb: mt.boNhoGb,
    camUng,
    webView: docBanChromium(ua),
    gles3: webgl2,
  };
  return {
    webgl2,
    webgpu: Boolean(mt.coWebGpu),
    ktx2: duocDungKtx2(nen, webgl2),
    soLoi: mt.soLoi ?? 4,
    boNhoGb: mt.boNhoGb ?? null,
    camUng,
    dpr: mt.dpr ?? 1,
    luuDuoc: mt.thuLuu ? mt.thuLuu() : false,
    tinHieu,
    hang: docHangMay(tinHieu),
  };
};

/** Đọc môi trường THẬT của trình duyệt / WebView (mọi phép thử đều bọc try - thiếu gì thì coi như không có). */
export const docMoiTruong = (): MoiTruongDo => {
  const n = typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { deviceMemory?: number });
  const thuWebGl2 = (): boolean => {
    try {
      if (typeof document === 'undefined') return false;
      const c = document.createElement('canvas');
      const g = c.getContext('webgl2');
      // Nhả ngữ cảnh ngay: WebView Android chỉ cho vài ngữ cảnh WebGL sống cùng lúc.
      (g?.getExtension('WEBGL_lose_context') as { loseContext?: () => void } | null)?.loseContext?.();
      return Boolean(g);
    } catch { return false; }
  };
  const thuLuu = (): boolean => {
    try { const k = '__nt1'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch { return false; }
  };
  return {
    ua: n?.userAgent ?? '',
    soLoi: n?.hardwareConcurrency,
    boNhoGb: n?.deviceMemory,
    soCham: n?.maxTouchPoints,
    dpr: typeof devicePixelRatio === 'number' ? devicePixelRatio : 1,
    coWebGpu: typeof navigator !== 'undefined' && 'gpu' in navigator,
    thuWebGl2,
    thuLuu,
  };
};

/** Khả năng của máy đang chạy. Gọi MỘT lần lúc khởi động rồi truyền đi (dò WebGL2 phải tạo canvas). */
export const doKhaNang = (nen: Nen): KhaNang => tinhKhaNang(nen, docMoiTruong());
