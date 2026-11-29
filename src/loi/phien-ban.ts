/**
 * PHIÊN BẢN + QUYỀN THEO KHU VỰC (đợt 9 Q18 - W4.5) - phần THUẦN, dùng chung studio + Worker.
 *   - `soSanhPhienBan`: hai gói thế giới -> danh sách đối tượng THÊM / XÓA / SỬA kèm nội dung TRƯỚC / SAU (chuẩn hóa thứ tự khóa) - để
 *     so sánh phiên bản ở studio và ghi NHẬT KÝ TỪNG ĐỐI TƯỢNG lúc xuất bản.
 *   - `demDoi` / `truongDoi` (E5): đếm theo kiểu đổi + tách TỪNG TRƯỜNG trước / sau của một đối tượng đã đổi.
 *   - `ngoaiPhamVi`: các thay đổi nằm NGOÀI khu vực biên tập viên được giao (đa giác hệ cảnh) - Worker chặn gửi duyệt / xuất bản.
 */
import { chuoiChuan } from './trang-thai-op';
import { viTriOp } from './chon-nhieu';
import type { ThaoTac, WorldPatch } from './the-gioi-patch';

export interface DoiTuongDoi { ma: string; kieu: 'them' | 'xoa' | 'sua'; loai: string; truoc: string | null; sau: string | null }
export const dsThaoTac = (p: WorldPatch | null | undefined): ThaoTac[] => (p ? Object.values(p.o).flat() : []);
export const soSanhPhienBan = (cu: readonly ThaoTac[], moi: readonly ThaoTac[]): DoiTuongDoi[] => {
  const gom = (ds: readonly ThaoTac[]) => { const m = new Map<string, ThaoTac[]>(); for (const t of ds) (m.get(t.id) ?? m.set(t.id, []).get(t.id)!).push(t); return m; };
  const [a, b] = [gom(cu), gom(moi)];
  const chuoi = (ds: ThaoTac[]) => (ds.length === 1 ? chuoiChuan(ds[0]) : chuoiChuan(ds));
  const ra: DoiTuongDoi[] = [];
  for (const [ma, v] of b) {
    const c = a.get(ma);
    if (!c) ra.push({ ma, kieu: 'them', loai: v[0].loai, truoc: null, sau: chuoi(v) });
    else if (chuoi(c) !== chuoi(v)) ra.push({ ma, kieu: 'sua', loai: v[0].loai, truoc: chuoi(c), sau: chuoi(v) });
  }
  for (const [ma, c] of a) if (!b.has(ma)) ra.push({ ma, kieu: 'xoa', loai: c[0].loai, truoc: chuoi(c), sau: null });
  return ra;
};
/** Đếm theo kiểu đổi - cho tiêu đề bảng so sánh ("N đối tượng: x thêm, y sửa, z xóa"). THUẦN. */
export const demDoi = (ds: readonly DoiTuongDoi[]): { them: number; sua: number; xoa: number } => ({
  them: ds.filter((d) => d.kieu === 'them').length,
  sua: ds.filter((d) => d.kieu === 'sua').length,
  xoa: ds.filter((d) => d.kieu === 'xoa').length,
});

export interface TruongDoi { khoa: string; truoc: string | null; sau: string | null }
/**
 * E5 (W4.5 "nhật ký chi tiết từng thay đổi: trước / sau"): các TRƯỜNG khác nhau giữa `truoc` và `sau` của MỘT đối tượng đã đổi.
 * `truoc` / `sau` là JSON chuẩn của `chuoiChuan` (khóa đã sắp) nên đọc lại được; giá trị dài hơn `dai` ký tự thì cắt bớt.
 * Đối tượng có NHIỀU thao tác cùng `id` (chuỗi là mảng) thì không tách trường được -> trả mảng rỗng, bảng hiện nguyên chuỗi.
 * THUẦN.
 */
export const truongDoi = (d: DoiTuongDoi, dai = 120): TruongDoi[] => {
  const doc = (x: string | null): Record<string, unknown> | null => {
    if (x === null) return null;
    try { const v: unknown = JSON.parse(x); return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null; } catch { return null; }
  };
  const [a, b] = [doc(d.truoc), doc(d.sau)];
  if (!a && !b) return [];
  const cat = (v: unknown): string | null => { if (v === undefined) return null; const x = chuoiChuan(v); return x.length > dai ? `${x.slice(0, dai)}...` : x; };
  const ra: TruongDoi[] = [];
  for (const k of [...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])].sort()) {
    if (a && b && chuoiChuan(a[k]) === chuoiChuan(b[k])) continue;
    ra.push({ khoa: k, truoc: cat(a?.[k]), sau: cat(b?.[k]) });
  }
  return ra;
};

const trong = (v: ReadonlyArray<readonly [number, number]>, x: number, z: number) => { let t = false; for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) if ((v[i][1] > z) !== (v[j][1] > z) && x < ((v[j][0] - v[i][0]) * (z - v[i][1])) / (v[j][1] - v[i][1]) + v[i][0]) t = !t; return t; };
/**
 * Mã các thay đổi (so với gói đang dùng) có vị trí NGOÀI đa giác phạm vi. Thay đổi không có vị trí (ẩn / sửa đối tượng sinh) chỉ xét
 * được khi biết vị trí đối tượng -> coi là ngoài (người có phạm vi không sửa được đối tượng không định vị). THUẦN.
 */
export const ngoaiPhamVi = (cu: readonly ThaoTac[], moi: readonly ThaoTac[], vong: ReadonlyArray<readonly [number, number]>): string[] => {
  const ra: string[] = [];
  const theoMa = new Map<string, ThaoTac>([...cu, ...moi].map((t) => [t.id, t]));
  for (const d of soSanhPhienBan(cu, moi)) {
    const t = theoMa.get(d.ma)!;
    const v = viTriOp(t);
    if (!v || !trong(vong, v[0], v[1])) ra.push(d.ma);
  }
  return ra;
};
export const laVongPhamVi = (x: unknown): x is Array<[number, number]> => Array.isArray(x) && x.length >= 3 && x.length <= 500 && x.every((p) => Array.isArray(p) && p.length === 2 && p.every((q) => typeof q === 'number' && Number.isFinite(q) && Math.abs(q) < 50000));
