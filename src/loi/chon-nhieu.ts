/**
 * THAO TÁC TRÊN NHIỀU ĐỐI TƯỢNG của studio (đợt 9 Q16 - W4.3 gizmo / chọn) - phần THUẦN: vị trí, DỜI, XOAY quanh một tâm, NHÂN BẢN
 * (Ctrl+D), MẢNG thẳng / vòng, CĂN và PHÂN BỐ ĐỀU, CHỌN KHUNG (kéo chữ nhật trên màn hình), NHÓM (thư mục) - chung cho mọi loại
 * thao tác TẠO (mô hình, đường, nhà, vùng, hạ tầng, biển, hư hỏng, công trình tham số, nét địa hình...).
 * Quy ước xoay như `rotation.y` của three.js (x' = x cos a + z sin a, z' = -x sin a + z cos a) - khớp `xoay` / `huong` đã lưu.
 */
import type { ThaoTac } from './the-gioi-patch';
import { lonNhat, nhoNhat } from './mang';

type D = [number, number];
const dsDiem = (t: ThaoTac): D[] | null => {
  switch (t.loai) {
    case 'them-duong': case 'ha-tang': case 'net-co': case 'son-dat': case 'vach-ke': case 'cau-thang': case 'co-rai': return t.diem;
    case 'them-nha': case 'vung': case 'san-nen': case 'mat-bang': case 'nen-mong': return t.vong;
    case 'rai': return t.vong ?? t.diem ?? null;
    default: return null;
  }
};
/** Vị trí đại diện (tâm) của một thao tác; không có vị trí (an, sua-...) -> null. THUẦN. */
export const viTriOp = (t: ThaoTac): D | null => {
  if ('x' in t && 'z' in t && typeof t.x === 'number' && typeof t.z === 'number') return [t.x, t.z];
  if (t.loai === 'luoi-cao') return [t.x0 + ((t.cot - 1) * t.buoc) / 2, t.z0 + ((t.hang - 1) * t.buoc) / 2];
  if (t.loai === 'chen-dinh') return t.diem;
  const v = dsDiem(t);
  if (!v || !v.length) return null;
  return [v.reduce((a, p) => a + p[0], 0) / v.length, v.reduce((a, p) => a + p[1], 0) / v.length];
};
const r2 = (v: number) => Math.round(v * 100) / 100;
/**
 * Áp phép biến đổi điểm `f` lên MỌI tọa độ của thao tác (x/z, x0/z0, diem, vong, tuyen, lo). `goc` đổi góc xoay / hướng (mô hình,
 * biển, công trình tham số); `daoVong` đảo thứ tự đỉnh của vòng kín (vong, lo) - dùng khi LẬT để giữ chiều vòng. THUẦN.
 */
export const bienDoiOp = (t: ThaoTac, f: (p: D) => D, goc?: (a: number) => number, daoVong = false): ThaoTac => {
  const o = { ...t } as Record<string, unknown> & ThaoTac;
  if (typeof (o as { x?: number }).x === 'number' && typeof (o as { z?: number }).z === 'number') { const [x, z] = f([(o as { x: number }).x, (o as { z: number }).z]); Object.assign(o, { x: r2(x), z: r2(z) }); }
  if (o.loai === 'luoi-cao') { const [x, z] = f([o.x0, o.z0]); Object.assign(o, { x0: r2(x), z0: r2(z) }); }
  if (o.loai === 'chen-dinh') o.diem = f(o.diem).map(r2) as D;
  for (const k of ['diem', 'vong', 'tuyen'] as const) {
    const v = (o as Record<string, unknown>)[k];
    if (Array.isArray(v) && v.length && Array.isArray(v[0])) {
      const m = (v as D[]).map((p) => f(p).map(r2) as D);
      (o as Record<string, unknown>)[k] = daoVong && k === 'vong' ? m.reverse() : m;
    }
  }
  // E0: lỗ của vùng (mảng vòng) dời / xoay cùng viền.
  if (o.loai === 'vung' && o.lo) o.lo = o.lo.map((v) => { const m = v.map((p) => f(p).map(r2) as D); return daoVong ? m.reverse() : m; });
  if (goc) {
    if (o.loai === 'them') o.xoay = Math.round(goc(o.xoay) * 1000) / 1000;
    if (o.loai === 'bien-bao' || o.loai === 'cong-trinh-ts') { const a = goc(o.huong); o.huong = Math.round(Math.atan2(Math.sin(a), Math.cos(a)) * 1000) / 1000; }
  }
  return o;
};
export const dichOp = (t: ThaoTac, dx: number, dz: number): ThaoTac => bienDoiOp(t, ([x, z]) => [x + dx, z + dz]);
export const xoayOp = (t: ThaoTac, cx: number, cz: number, a: number): ThaoTac => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return bienDoiOp(t, ([x, z]) => [cx + (x - cx) * c + (z - cz) * s, cz - (x - cx) * s + (z - cz) * c], a ? (g) => g + a : undefined);
};

const soLonNhat = (ds: readonly ThaoTac[], tien: string) => ds.reduce((n, t) => { const m = new RegExp(`^${tien}-(\\d+)$`).exec(t.id); return m ? Math.max(n, Number(m[1])) : n; }, 0);
/** Tiền tố mã của thao tác tạo (`them-12` -> `them`; mã không theo mẫu -> loại thao tác). */
const tienTo = (t: ThaoTac) => /^(.*)-\d+$/.exec(t.id)?.[1] ?? t.loai;
/** Bản sao mang mã mới (cùng tiền tố), không trùng mã nào trong `ds`. THUẦN. */
export const banSaoOp = (ds: readonly ThaoTac[], t: ThaoTac): ThaoTac => ({ ...structuredCloneSafe(t), id: `${tienTo(t)}-${soLonNhat(ds, tienTo(t)) + 1}` } as ThaoTac);
const structuredCloneSafe = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** NHÂN BẢN (Ctrl+D) các thao tác đã chọn, dời (dx, dz). Trả danh sách mới + mã các bản mới. THUẦN. */
export const nhanBan = (ds: readonly ThaoTac[], ids: readonly string[], dx = 5, dz = 5): { ds: ThaoTac[]; moi: string[] } => {
  let r = [...ds]; const moi: string[] = [];
  for (const id of ids) { const t = r.find((x) => x.id === id); if (!t) continue; const b = dichOp(banSaoOp(r, t), dx, dz); r = [...r, b]; moi.push(b.id); }
  return { ds: r, moi };
};
/** MẢNG THẲNG: n bản (kể cả gốc) cách đều (dx, dz). THUẦN. */
export const mangThang = (ds: readonly ThaoTac[], id: string, n: number, dx: number, dz: number): ThaoTac[] => {
  let r = [...ds]; const t = r.find((x) => x.id === id); if (!t) return r;
  for (let k = 1; k < n; k += 1) r = [...r, dichOp(banSaoOp(r, t), dx * k, dz * k)];
  return r;
};
/** MẢNG VÒNG: n bản (kể cả gốc) quay đều quanh (cx, cz). THUẦN. */
export const mangVong = (ds: readonly ThaoTac[], id: string, n: number, cx: number, cz: number): ThaoTac[] => {
  let r = [...ds]; const t = r.find((x) => x.id === id); if (!t) return r;
  for (let k = 1; k < n; k += 1) r = [...r, xoayOp(banSaoOp(r, t), cx, cz, (k / n) * Math.PI * 2)];
  return r;
};
export type KieuCan = 'trai' | 'phai' | 'bac' | 'nam' | 'giua-x' | 'giua-z';
/** CĂN các đối tượng theo mép / giữa (tọa độ tâm). THUẦN. */
export const canChinh = (ds: readonly ThaoTac[], ids: readonly string[], kieu: KieuCan): ThaoTac[] => {
  const p = ids.map((id) => ds.find((t) => t.id === id)).filter((t): t is ThaoTac => Boolean(t)).map((t) => ({ t, v: viTriOp(t) })).filter((x): x is { t: ThaoTac; v: D } => Boolean(x.v));
  if (p.length < 2) return [...ds];
  const xs = p.map((q) => q.v[0]); const zs = p.map((q) => q.v[1]);
  const dich = new Map<string, D>();
  for (const q of p) {
    const [x, z] = q.v;
    const muc: D = kieu === 'trai' ? [nhoNhat(xs), z] : kieu === 'phai' ? [lonNhat(xs), z] : kieu === 'bac' ? [x, nhoNhat(zs)] : kieu === 'nam' ? [x, lonNhat(zs)]
      : kieu === 'giua-x' ? [(nhoNhat(xs) + lonNhat(xs)) / 2, z] : [x, (nhoNhat(zs) + lonNhat(zs)) / 2];
    dich.set(q.t.id, [muc[0] - x, muc[1] - z]);
  }
  return ds.map((t) => (dich.has(t.id) ? dichOp(t, ...dich.get(t.id)!) : t));
};
/** PHÂN BỐ ĐỀU theo trục x hoặc z giữa hai đối tượng ngoài cùng. THUẦN. */
export const phanBoDeu = (ds: readonly ThaoTac[], ids: readonly string[], truc: 'x' | 'z'): ThaoTac[] => {
  const k = truc === 'x' ? 0 : 1;
  const p = ids.map((id) => ds.find((t) => t.id === id)).filter((t): t is ThaoTac => Boolean(t)).map((t) => ({ t, v: viTriOp(t)! })).filter((x) => x.v).sort((a, b) => a.v[k] - b.v[k]);
  if (p.length < 3) return [...ds];
  const [a, b] = [p[0].v[k], p[p.length - 1].v[k]];
  const dich = new Map<string, number>(p.map((q, i) => [q.t.id, a + ((b - a) * i) / (p.length - 1) - q.v[k]]));
  return ds.map((t) => (dich.has(t.id) ? dichOp(t, k === 0 ? dich.get(t.id)! : 0, k === 1 ? dich.get(t.id)! : 0) : t));
};
/** CHỌN KHUNG: mã các thao tác có tâm chiếu lên màn hình nằm trong chữ nhật (x0, y0) - (x1, y1). THUẦN. */
export const chonKhung = (ds: readonly ThaoTac[], chieu: (x: number, z: number) => [number, number] | null, k: [number, number, number, number], loc?: (t: ThaoTac) => boolean): string[] => {
  const [x0, y0, x1, y1] = [Math.min(k[0], k[2]), Math.min(k[1], k[3]), Math.max(k[0], k[2]), Math.max(k[1], k[3])];
  return ds.filter((t) => (!loc || loc(t))).filter((t) => { const v = viTriOp(t); const s = v ? chieu(v[0], v[1]) : null; return Boolean(s && s[0] >= x0 && s[0] <= x1 && s[1] >= y0 && s[1] <= y1); }).map((t) => t.id);
};
/** Gán / bỏ NHÓM (thư mục của Outliner) cho các thao tác. THUẦN. */
export const datNhom = (ds: readonly ThaoTac[], ids: readonly string[], nhom: string | null): ThaoTac[] => {
  const s = new Set(ids);
  return ds.map((t) => { if (!s.has(t.id)) return t; const o = { ...t } as ThaoTac & { nhom?: string }; if (nhom) o.nhom = nhom.slice(0, 60); else delete o.nhom; return o; });
};
/** Thao tác TẠO có thể chọn / dời / nhân bản (không gồm sửa đối tượng sinh và ẩn). */
export const laOpTao = (t: ThaoTac): boolean => !['an', 'sua-sinh', 'sua-nha', 'sua-duong', 'sua-ho', 'cong-trinh'].includes(t.loai);
