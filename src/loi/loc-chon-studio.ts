/**
 * LỌC + CHỌN của studio ST2 (kế hoạch 11/11 mục 5 dòng ST2, gộp E3) - phần THUẦN (không DOM / three.js), test ở
 * `src/loi/__tests__/loc-chon-studio.test.ts`; bài thử trình duyệt `tools/thu/dot-st2.mjs`.
 *   - CÂY LOẠI: thao tác tạo xếp theo loại (`them`, `ha-tang`, `vung`...) rồi theo kiểu con (mẫu mô hình `mo`, `kieu`) - đếm số bản,
 *     ẩn / hiện từng loại (chỉ trong studio, nhớ trên máy), "Chỉ loại này", danh sách vị trí để bay tới.
 *   - CHỌN KHUNG: kéo trái trên nền trống = thay phần chọn; Shift = thêm; Ctrl = bỏ.
 *   - ĐỐI TƯỢNG TRONG VÙNG: chọn vùng / khuôn viên / hàng rào khép -> các thao tác có tâm nằm trong đa giác.
 */
import type { ThaoTac } from './the-gioi-patch';
import { viTriOp } from './chon-nhieu';
import { trongDaGiac } from './kiem-the-gioi';

type D = [number, number];

/** Thao tác KHÔNG phải đối tượng tạo (ẩn đối tượng sinh, sửa đối tượng sinh, khuôn viên công trình) - không vào cây / không chọn khung. */
const KHONG_TAO = new Set(['an', 'sua-sinh', 'sua-nha', 'sua-duong', 'sua-ho', 'cong-trinh']);
export const laTao = (t: ThaoTac): boolean => !KHONG_TAO.has(t.loai);

/** Kiểu con của thao tác: mẫu mô hình (`mo`), rồi `kieu`, rồi vật liệu mặt bằng (`vl`, ST4); không có -> null. */
export const kieuCon = (t: ThaoTac): string | null => {
  const o = t as unknown as Record<string, unknown>;
  for (const k of ['mo', 'kieu', 'vl'] as const) if (typeof o[k] === 'string' && o[k]) return o[k] as string;
  return null;
};
/** Khóa loại đầy đủ: `loai:kieuCon` (vd `them:thung-rac`, `vung:hang-rao`), không có kiểu con -> `loai`. */
export const khoaLoai = (t: ThaoTac): string => { const k = kieuCon(t); return k ? `${t.loai}:${k}` : t.loai; };
/** Khóa loại có khớp thao tác không: khóa cha (`them`) khớp mọi kiểu con, khóa con chỉ khớp đúng kiểu. */
export const khopKhoa = (t: ThaoTac, khoa: string): boolean => khoa === t.loai || khoa === khoaLoai(t);

export interface NutCay { khoa: string; loai: string; con: string | null; dem: number }
export interface NhanhCay extends NutCay { conCay: NutCay[] }
/** CÂY LOẠI: loại (đếm) -> kiểu con (đếm), sắp theo số bản giảm dần rồi theo khóa. THUẦN. */
export const cayLoai = (ds: readonly ThaoTac[]): NhanhCay[] => {
  const cha = new Map<string, NhanhCay>();
  for (const t of ds) {
    if (!laTao(t)) continue;
    const n = cha.get(t.loai) ?? cha.set(t.loai, { khoa: t.loai, loai: t.loai, con: null, dem: 0, conCay: [] }).get(t.loai)!;
    n.dem += 1;
    const k = kieuCon(t);
    if (!k) continue;
    const kh = `${t.loai}:${k}`;
    const c = n.conCay.find((x) => x.khoa === kh);
    if (c) c.dem += 1; else n.conCay.push({ khoa: kh, loai: t.loai, con: k, dem: 1 });
  }
  const xep = <T extends NutCay>(a: T, b: T) => b.dem - a.dem || a.khoa.localeCompare(b.khoa);
  const r = [...cha.values()].sort(xep);
  for (const n of r) n.conCay.sort(xep);
  return r;
};

/** Thao tác có bị ẩn theo loại không (khóa cha hoặc khóa con nằm trong tập ẩn). */
export const anTheoLoai = (t: ThaoTac, an: ReadonlySet<string>): boolean => an.size > 0 && (an.has(t.loai) || an.has(khoaLoai(t)));

/** Đổi ẩn / hiện một khóa: hiện một khóa con trong khi khóa cha đang ẩn -> bỏ ẩn cha, ẩn các khóa con còn lại. THUẦN. */
export const doiAnLoai = (cay: readonly NhanhCay[], an: ReadonlySet<string>, khoa: string, hien: boolean): Set<string> => {
  const r = new Set(an);
  const nhanh = cay.find((n) => n.khoa === khoa || n.conCay.some((c) => c.khoa === khoa));
  if (!nhanh) { if (hien) r.delete(khoa); else r.add(khoa); return r; }
  if (khoa === nhanh.khoa) {
    for (const c of nhanh.conCay) r.delete(c.khoa);
    if (hien) r.delete(khoa); else r.add(khoa);
    return r;
  }
  if (!hien) { r.add(khoa); if (nhanh.conCay.length && nhanh.conCay.every((c) => r.has(c.khoa))) { for (const c of nhanh.conCay) r.delete(c.khoa); r.add(nhanh.khoa); } return r; }
  if (r.has(nhanh.khoa)) { r.delete(nhanh.khoa); for (const c of nhanh.conCay) if (c.khoa !== khoa) r.add(c.khoa); }
  r.delete(khoa);
  return r;
};

/** "CHỈ LOẠI NÀY": tập khóa ẩn để chỉ còn `khoa` hiện (mọi loại khác ẩn; khóa con -> các kiểu con anh em ẩn). THUẦN. */
export const chiLoai = (cay: readonly NhanhCay[], khoa: string): Set<string> => {
  const r = new Set<string>();
  for (const n of cay) {
    if (n.khoa === khoa) continue;
    const c = n.conCay.find((x) => x.khoa === khoa);
    if (!c) { r.add(n.khoa); continue; }
    for (const x of n.conCay) if (x.khoa !== khoa) r.add(x.khoa);
    // Bản không có kiểu con trong cùng loại (hiếm) vẫn hiện - chấp nhận.
  }
  return r;
};

export interface ViTriBan { id: string; x: number; z: number }
/** Vị trí từng bản của một khóa loại (tâm), theo thứ tự trong danh sách. THUẦN. */
export const viTriTheoLoai = (ds: readonly ThaoTac[], khoa: string): ViTriBan[] => {
  const r: ViTriBan[] = [];
  for (const t of ds) {
    if (!laTao(t) || !khopKhoa(t, khoa)) continue;
    const v = viTriOp(t);
    if (v) r.push({ id: t.id, x: Math.round(v[0] * 10) / 10, z: Math.round(v[1] * 10) / 10 });
  }
  return r;
};
/** Mã mọi bản của một khóa loại (chọn tất cả cùng loại). THUẦN. */
export const idTheoLoai = (ds: readonly ThaoTac[], khoa: string): string[] => ds.filter((t) => laTao(t) && khopKhoa(t, khoa)).map((t) => t.id);

export type CheDoKhung = 'thay' | 'them' | 'bot';
/** Chế độ chọn khung theo phím giữ: Ctrl / Cmd = bỏ, Shift = thêm, không phím = thay. */
export const cheDoKhung = (p: { shift?: boolean; ctrl?: boolean }): CheDoKhung => (p.ctrl ? 'bot' : p.shift ? 'them' : 'thay');
/** Gộp phần chọn cũ với kết quả khung theo chế độ, giữ thứ tự cũ trước, không trùng. THUẦN. */
export const gopChon = (cu: readonly string[], moi: readonly string[], cd: CheDoKhung): string[] => {
  if (cd === 'thay') return [...new Set(moi)];
  if (cd === 'them') return [...new Set([...cu, ...moi])];
  const bo = new Set(moi);
  return cu.filter((x) => !bo.has(x));
};
/** Chọn khung chỉ bắt đầu khi rê quá ngưỡng (px) - bấm thường vẫn là bấm. */
export const NGUONG_KHUNG_PX = 6;
export const laKhung = (dx: number, dy: number): boolean => Math.abs(dx) + Math.abs(dy) >= NGUONG_KHUNG_PX;

/** Bỏ / thêm MỘT nút đường vào phần chọn đỉnh: Ctrl = bỏ, Shift = đảo, không phím = chỉ nút đó. THUẦN. */
export const chonNut = (cu: readonly number[], i: number, p: { shift?: boolean; ctrl?: boolean }): number[] => {
  if (p.ctrl) return cu.filter((x) => x !== i);
  if (!p.shift) return [i];
  const s = new Set(cu);
  if (s.has(i)) s.delete(i); else s.add(i);
  return [...s].sort((a, b) => a - b);
};
/** Ctrl+A: mọi nút của hình đang sửa. */
export const tatCaNut = (n: number): number[] => Array.from({ length: Math.max(0, n) }, (_, i) => i);

/** Đường khép: >= 3 điểm và điểm cuối trùng điểm đầu (sai số `sai` m). */
export const laKhep = (v: readonly D[], sai = 1): boolean => v.length >= 4 && Math.hypot(v[0][0] - v[v.length - 1][0], v[0][1] - v[v.length - 1][1]) <= sai;
/** Đa giác CHỨA của một thao tác (vùng, nhà vẽ mới, sân nền, rải theo vùng, hạ tầng khép như hàng rào bao); không chứa -> null. */
export const vongChua = (t: ThaoTac): D[] | null => {
  switch (t.loai) {
    case 'vung': case 'them-nha': case 'san-nen': return t.vong.length >= 3 ? t.vong : null;
    case 'rai': return t.vong && t.vong.length >= 3 ? t.vong : null;
    case 'ha-tang': return laKhep(t.diem) ? t.diem : null;
    default: return null;
  }
};
/** Khung chữ nhật khuôn viên (khớp `trongKhuonVien` của `cong-trinh.ts`): tâm, hướng, rộng (ngang), sâu (trước-sau). */
export const vongKhuonVien = (c: { x: number; z: number; huong: number }, rong: number, sau: number): D[] => {
  const [s, k] = [Math.sin(c.huong), Math.cos(c.huong)];
  // Trục ngang (k, -s), trục trước (-s, -k) - nghịch đảo phép chiếu trong `trongKhuonVien`.
  const diem = (ng: number, tr: number): D => [c.x + ng * k - tr * s, c.z - ng * s - tr * k];
  const [a, b] = [rong / 2, sau / 2];
  return [diem(-a, -b), diem(a, -b), diem(a, b), diem(-a, b)];
};
/** Các thao tác tạo có TÂM nằm trong đa giác `vong` (bỏ chính vật chứa `boId`). THUẦN. */
export const trongVung = (ds: readonly ThaoTac[], vong: readonly D[], boId?: string): ThaoTac[] => {
  if (vong.length < 3) return [];
  return ds.filter((t) => {
    if (!laTao(t) || t.id === boId) return false;
    const v = viTriOp(t);
    return Boolean(v && trongDaGiac(v[0], v[1], vong));
  });
};
