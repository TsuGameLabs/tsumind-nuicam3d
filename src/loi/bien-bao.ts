/**
 * BIỂN BÁO + CỘT DỌC TUYẾN (đợt 9 Q10, Z11) - phần THUẦN.
 *  - Thao tác `bien-bao` của studio: một biển đặt BẤT KỲ chỗ nào (chọn kiểu, số với biển tốc độ, hướng mặt biển).
 *  - Thuộc tính `cotDoc` của tuyến: đặt / thay CỘT ĐÈN hoặc CỘT ĐIỆN HÀNG LOẠT dọc tuyến (kiểu, khoảng cách, bên trái / phải / hai bên).
 *  - Tuyến "Đang thi công" tự có biển cảnh báo thi công ở hai đầu (`bienThiCong`).
 */
export const KIEU_BIEN = ['toc-do', 'toc-min', 'cam-di-nguoc', 'cam-dung', 'cam-do', 'thi-cong', 'tre-em', 'giao-nhau', 'nguoi-di-bo', 'nguy-hiem'] as const;
export type KieuBien = (typeof KIEU_BIEN)[number];
export const NHAN_BIEN: Record<KieuBien, string> = {
  'toc-do': 'Tốc độ tối đa', 'toc-min': 'Tốc độ tối thiểu', 'cam-di-nguoc': 'Cấm đi ngược chiều', 'cam-dung': 'Cấm dừng và đỗ xe', 'cam-do': 'Cấm đỗ xe',
  'thi-cong': 'Công trường - đang thi công', 'tre-em': 'Trẻ em', 'giao-nhau': 'Giao nhau', 'nguoi-di-bo': 'Người đi bộ cắt ngang', 'nguy-hiem': 'Nguy hiểm khác',
};
/** Hình biển: tròn cấm (viền đỏ), tròn hiệu lệnh (nền xanh), tam giác cảnh báo (viền đỏ nền vàng). */
export const HINH_BIEN: Record<KieuBien, 'tron-cam' | 'tron-xanh' | 'tam-giac'> = {
  'toc-do': 'tron-cam', 'toc-min': 'tron-xanh', 'cam-di-nguoc': 'tron-cam', 'cam-dung': 'tron-cam', 'cam-do': 'tron-cam',
  'thi-cong': 'tam-giac', 'tre-em': 'tam-giac', 'giao-nhau': 'tam-giac', 'nguoi-di-bo': 'tam-giac', 'nguy-hiem': 'tam-giac',
};
export const laKieuBien = (v: unknown): v is KieuBien => typeof v === 'string' && (KIEU_BIEN as readonly string[]).includes(v);
/** Chữ / ký hiệu vẽ trên biển (canvas). */
export const kyHieuBien = (k: KieuBien, so?: number): string =>
  k === 'toc-do' || k === 'toc-min' ? String(so ?? (k === 'toc-do' ? 40 : 30)) : k === 'cam-dung' ? 'X' : k === 'cam-do' ? 'P' : k === 'cam-di-nguoc' ? '' : k === 'giao-nhau' ? '+' : k === 'nguy-hiem' ? '!' : k === 'tre-em' ? 'TE' : k === 'nguoi-di-bo' ? 'ĐB' : 'TC';

export interface CotDoc { kieu: 'den' | 'cot-dien' | 'khong'; cach: number; ben: 'trai' | 'phai' | 'hai-ben' }
export const laCotDoc = (v: unknown): v is CotDoc => {
  if (!v || typeof v !== 'object') return false;
  const o = v as CotDoc;
  return (o.kieu === 'den' || o.kieu === 'cot-dien' || o.kieu === 'khong') && typeof o.cach === 'number' && o.cach >= 8 && o.cach <= 200 && (o.ben === 'trai' || o.ben === 'phai' || o.ben === 'hai-ben');
};

/**
 * Tuyến để đặt cột theo bên: `datDoc` của lớp ven đường đặt cột về bên PHẢI chiều điểm (lệch (-tz, tx)), so le khi hai bên - bên
 * trái = đảo chiều tuyến. Trả danh sách (tuyến, so le). THUẦN.
 */
export const tuyenCotDoc = (diem: ReadonlyArray<[number, number]>, c: CotDoc): Array<{ diem: Array<[number, number]>; soLe: boolean }> =>
  c.kieu === 'khong' ? [] : c.ben === 'hai-ben' ? [{ diem: [...diem], soLe: true }] : c.ben === 'phai' ? [{ diem: [...diem], soLe: false }] : [{ diem: [...diem].reverse(), soLe: false }];

/** Biển "đang thi công" ở hai đầu tuyến thi công: lệch sang lề phải theo chiều đi vào tuyến, mặt quay về xe tới. THUẦN. */
export const bienThiCong = (diem: ReadonlyArray<[number, number]>, rong: number): Array<{ x: number; z: number; huong: number }> => {
  if (diem.length < 2) return [];
  const dau = (a: readonly number[], b: readonly number[]) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [tx, tz] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    // Xe đi vào theo (tx, tz); lề phải của chiều đó = (-tz, tx) (quy ước bên phải (-fz, fx) của cả repo). `huong` = mặt biển nhìn
    // về (sin, cos) - quay về phía xe đang tới (-t).
    const [rx, rz] = [-tz, tx];
    return { x: a[0] + tx * 3 + rx * (rong / 2 + 0.8), z: a[1] + tz * 3 + rz * (rong / 2 + 0.8), huong: Math.atan2(-tx, -tz) };
  };
  return [dau(diem[0], diem[1]), dau(diem[diem.length - 1], diem[diem.length - 2])];
};
