/**
 * LOẠI MẶT ĐƯỜNG + CẤP ĐƯỜNG MỚI (đợt 9 Q10, Z6 / Z7) - phần THUẦN, dùng chung studio + trò chơi + Worker (kiểm gói thế giới).
 *
 * Trước đợt này ô "Mặt đường" của studio KHÔNG tác động lên trò chơi (lưới đường tự chọn nhựa / bê tông / đất theo bề rộng). Nay
 * `matCua(d)` = mặt studio đặt, không đặt thì như cũ. Mỗi loại có màu, có / không vạch sơn, khe co giãn, hệ số tốc độ xe (lầy, cát
 * chạy chậm). "Đang thi công" mang theo MẶT NỀN đang làm (`matNen`) + biển cảnh báo hai đầu tuyến.
 */
export const LOAI_MAT = ['nhua', 'be-tong', 'be-tong-duc', 'dat-do', 'dat-cung', 'dat-set', 'dat-lay', 'cat', 'da-dam', 'cap-phoi', 'gach', 'thi-cong'] as const;
export type LoaiMat = (typeof LOAI_MAT)[number];
export const NHAN_MAT_DUONG: Record<LoaiMat, string> = {
  nhua: 'Nhựa (bê tông nhựa)', 'be-tong': 'Bê tông (liền, không khe)', 'be-tong-duc': 'Bê tông đúc (khe co giãn mỗi 10 m)', 'dat-do': 'Đất đỏ',
  'dat-cung': 'Đường đất cứng', 'dat-set': 'Đất sét', 'dat-lay': 'Đất lầy', cat: 'Cát', 'da-dam': 'Đá dăm', 'cap-phoi': 'Cấp phối (sỏi đỏ)',
  gach: 'Lát gạch', 'thi-cong': 'Đang thi công',
};
/** Mặt nền có thể đang thi công (đang làm dở mặt gì). */
export const MAT_NEN_THI_CONG: LoaiMat[] = ['nhua', 'be-tong', 'be-tong-duc', 'da-dam', 'cap-phoi', 'gach'];
export const laLoaiMat = (v: unknown): v is LoaiMat => typeof v === 'string' && (LOAI_MAT as readonly string[]).includes(v);

/** Màu sRGB 0..1 của từng mặt (khớp bảng `MAU` của `hinh-duong.ts`: nhựa, bê tông, đất). */
export const MAU_MAT: Record<LoaiMat, readonly [number, number, number]> = {
  nhua: [0.31, 0.32, 0.345], 'be-tong': [0.54, 0.545, 0.53], 'be-tong-duc': [0.56, 0.56, 0.545], 'dat-do': [0.6, 0.52, 0.4],
  'dat-cung': [0.55, 0.47, 0.36], 'dat-set': [0.62, 0.45, 0.32], 'dat-lay': [0.33, 0.27, 0.2], cat: [0.82, 0.74, 0.55],
  'da-dam': [0.47, 0.46, 0.44], 'cap-phoi': [0.66, 0.42, 0.3], gach: [0.68, 0.4, 0.3], 'thi-cong': [0.5, 0.45, 0.38],
};
/** Có vạch sơn (tim đường, mép) không - chỉ mặt cứng phẳng. */
export const coVachSon = (m: LoaiMat): boolean => m === 'nhua' || m === 'be-tong' || m === 'be-tong-duc';
/** Hệ số tốc độ tối đa của xe trên mặt này (lầy / cát lún, đất / đá chạy chậm hơn). */
export const HE_SO_TOC_MAT: Record<LoaiMat, number> = {
  nhua: 1, 'be-tong': 1, 'be-tong-duc': 1, gach: 0.9, 'dat-do': 0.75, 'dat-cung': 0.8, 'dat-set': 0.7, 'da-dam': 0.75, 'cap-phoi': 0.8,
  cat: 0.55, 'dat-lay': 0.4, 'thi-cong': 0.5,
};

/** Mặt đường thật dùng: studio đặt thì theo đó; không thì như trò chơi tự chọn (nhựa >= 6,5 m, bê tông >= 4 m, còn lại đất). THUẦN. */
export const matCua = (d: { mat?: string; rong: number; nui?: boolean; cap?: string }): LoaiMat => {
  if (laLoaiMat(d.mat)) return d.mat;
  if (d.cap === 'track') return 'dat-cung';
  return d.rong >= 6.5 && !d.nui ? 'nhua' : d.rong >= 4 ? 'be-tong' : 'dat-do';
};
/** Màu hiển thị: đang thi công thì màu mặt nền đang làm, tối đi một chút (bụi, vật liệu ngổn ngang). THUẦN. */
export const mauHienThi = (d: { mat?: string; matNen?: string; rong: number; nui?: boolean; cap?: string }): readonly [number, number, number] => {
  const m = matCua(d);
  if (m !== 'thi-cong') return MAU_MAT[m];
  const nen = laLoaiMat(d.matNen) ? MAU_MAT[d.matNen] : MAU_MAT['cap-phoi'];
  return [nen[0] * 0.85, nen[1] * 0.85, nen[2] * 0.85];
};
/** Khe co giãn: cách nhau (m) theo dọc, có khe dọc giữa không. `null` = không khe. THUẦN. */
export const kheCoGian = (d: { mat?: string; rong: number; nui?: boolean; cap?: string }): { cach: number; doc: boolean } | null => {
  if (d.nui && !laLoaiMat(d.mat)) return { cach: 5, doc: false };
  return matCua(d) === 'be-tong-duc' ? { cach: 10, doc: d.rong >= 10 } : null;
};

// ---- CẤP ĐƯỜNG (Z7): thêm Cao tốc, Hương lộ; "Đường huyện / xã" -> "Đường xã"; BỎ "Đường đất" (dữ liệu cũ tự chuyển).
export const RONG_CAP_MOI: Record<string, number> = { motorway: 22, 'huong-lo': 7 };
export const TOC_DO_CAP_MOI: Record<string, number> = { motorway: 100, 'huong-lo': 50 };
/** Tốc độ tối thiểu mặc định của cao tốc (km/h). */
export const TOC_MIN_CAP: Record<string, number> = { motorway: 60 };

/**
 * Chuyển dữ liệu cũ của studio: đường vẽ mới cấp "Đường đất" (`track`) thành Đường xã (`tertiary`) + mặt Đường đất cứng (giữ bề rộng
 * đã vẽ). Trả danh sách mới + mã các đường đã chuyển (bảng "Vấn đề" liệt kê để biên tập viên rà). THUẦN.
 */
export const chuyenDuongDat = <T extends { loai: string; id: string; cap?: string; mat?: string }>(ds: readonly T[]): { ds: T[]; doi: string[] } => {
  const doi: string[] = [];
  const ra = ds.map((t) => {
    if (t.loai !== 'them-duong' || t.cap !== 'track') return t;
    doi.push(t.id);
    return { ...t, cap: 'tertiary', mat: laLoaiMat(t.mat) && t.mat !== 'dat-do' ? t.mat : 'dat-cung' };
  });
  return { ds: ra, doi };
};
