/**
 * NT1 (30/11/2026) - HẠNG MÁY: một nguồn cho bảng mục 6.1 của `docs/ke-hoach/KE_HOACH_NATIVE_29_11.md` (ngưỡng thiết bị tối thiểu
 * công bố + chỉ tiêu FPS p95 theo hạng). LÕI THUẦN - không DOM, không three.js, không `src/nen-tang/`.
 *
 * Dùng cho: (a) bộ cài native chọn mức đồ họa ban đầu theo máy thật thay vì đoán chung (NT4); (b) chặn sớm máy dưới ngưỡng kèm
 * hướng dẫn (ma trận xung đột X8: WebView Android quá cũ thì nói rõ phải cập nhật, KHÔNG để trắng màn).
 * Mức đồ họa đề nghị lấy theo BẢNG của hạng, chỉ hạ xuống "thấp" khi `doanMuc` của `chat-luong.ts` thấy máy thật sự yếu -
 * không viết lại thuật toán đoán mức của bản web.
 */
import { doanMuc, type MucDoHoa } from './chat-luong';

export type HeDieuHanh = 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'khac';
export type Hang = 'android-toi-thieu' | 'android-pho-thong' | 'android-cao' | 'windows-toi-thieu' | 'windows-pho-thong' | 'khac';

/** Tín hiệu phần cứng / nền tảng đã đọc được (thiếu trường nào thì coi như không biết). */
export interface TinHieuMay {
  heDieuHanh: HeDieuHanh;
  soLoi?: number;
  boNhoGb?: number;
  camUng?: boolean;
  /** Phiên bản WebView / Chromium (Android: bản WebView hệ thống). `null` = không đọc được. */
  webView?: number | null;
  gles3?: boolean;
}

export interface KetQuaHang {
  hang: Hang;
  /** Mức đồ họa ĐỀ NGHỊ ban đầu (người chơi vẫn đổi được). */
  muc: MucDoHoa;
  /** Chỉ tiêu FPS p95 phải đạt ở mức trên (mục 6.2 của kế hoạch native). */
  fps: number;
  /** Đạt ngưỡng tối thiểu CÔNG BỐ hay không. `false` = chặn sớm, hiện `thieu` cho người chơi. */
  dat: boolean;
  /** Các điều kiện tối thiểu chưa đạt (chữ hiển thị được cho người chơi). */
  thieu: string[];
}

/** Ngưỡng tối thiểu công bố (mục 6.1). WebView Android < 110 có lỗi driver WebGL2 -> không đỡ được (bẫy BC-7). */
export const WEBVIEW_TOI_THIEU = 110;
export const RAM_TOI_THIEU_ANDROID = 4;
export const RAM_TOI_THIEU_WINDOWS = 8;

const CHI_TIEU: Record<Hang, { muc: MucDoHoa; fps: number }> = {
  'android-toi-thieu': { muc: 'thap', fps: 30 },
  'android-pho-thong': { muc: 'vua', fps: 45 },
  'android-cao': { muc: 'cao', fps: 58 },
  'windows-toi-thieu': { muc: 'vua', fps: 50 },
  'windows-pho-thong': { muc: 'cao', fps: 60 },
  khac: { muc: 'vua', fps: 45 },
};

/** Nền tảng từ chuỗi UA (UA của Chromium đã rút gọn nhưng tên hệ điều hành thì vẫn còn). THUẦN. */
export const docNenTuUa = (ua: string): HeDieuHanh => {
  const s = ua.toLowerCase();
  if (/android/.test(s)) return 'android';
  if (/iphone|ipad|ipod/.test(s) || (/macintosh/.test(s) && /mobile/.test(s))) return 'ios';
  if (/windows/.test(s)) return 'windows';
  if (/macintosh|mac os x/.test(s)) return 'macos';
  if (/linux|x11|cros/.test(s)) return 'linux';
  return 'khac';
};

/** Hạng máy + mức đồ họa đề nghị + chỉ tiêu FPS p95 + danh sách điều kiện tối thiểu chưa đạt. THUẦN. */
export const docHangMay = (t: TinHieuMay): KetQuaHang => {
  const ram = t.boNhoGb;
  const thieu: string[] = [];
  if (t.heDieuHanh === 'android') {
    if (t.webView !== undefined && t.webView !== null && t.webView < WEBVIEW_TOI_THIEU) thieu.push(`WebView hệ thống bản ${t.webView} quá cũ (cần từ ${WEBVIEW_TOI_THIEU}) - cập nhật "Android System WebView" hoặc Chrome trong Google Play`);
    if (ram !== undefined && ram < RAM_TOI_THIEU_ANDROID) thieu.push(`RAM khoảng ${ram} GB, dưới mức tối thiểu ${RAM_TOI_THIEU_ANDROID} GB`);
    if (t.gles3 === false) thieu.push('thiết bị không có OpenGL ES 3.0 / WebGL2');
  } else if (t.heDieuHanh === 'windows' && ram !== undefined && ram < RAM_TOI_THIEU_WINDOWS) {
    thieu.push(`RAM khoảng ${ram} GB, dưới mức tối thiểu ${RAM_TOI_THIEU_WINDOWS} GB`);
  }

  const loi = t.soLoi ?? 0;
  const hang: Hang = t.heDieuHanh === 'android'
    ? (ram !== undefined && ram >= 8 && loi >= 8 ? 'android-cao' : ram !== undefined && ram >= 6 && loi >= 6 ? 'android-pho-thong' : 'android-toi-thieu')
    : t.heDieuHanh === 'windows'
      ? (ram !== undefined && ram >= 16 ? 'windows-pho-thong' : 'windows-toi-thieu')
      : 'khac';

  // Mức: lấy theo BẢNG của hạng (bảng là nguồn cho bản native - tài nguyên nằm trong máy, CSP do ta đặt nên mạnh hơn bản web),
  // nhưng HẠ xuống "thấp" nếu `doanMuc` của bản web thấy máy thật sự yếu (vd 2 lõi) mà rổ hạng theo RAM không bắt được.
  // KHÔNG dùng min(doan, bảng): `doanMuc` kẹp mọi máy CẢM ỨNG ở "vừa", sẽ không bao giờ đề nghị "cao" cho điện thoại cờ đầu.
  const doan = doanMuc({ soLoi: t.soLoi, boNhoGb: t.boNhoGb, camUng: t.camUng });
  const muc: MucDoHoa = doan === 'thap' ? 'thap' : CHI_TIEU[hang].muc;
  return { hang, muc, fps: CHI_TIEU[hang].fps, dat: thieu.length === 0, thieu };
};
