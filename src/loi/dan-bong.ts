/**
 * DÁN CHUẨN HOÁ (kế hoạch 26/10, phase E2c) - phần THUẦN: ĐIỂM GỐC của bản sao (điểm con trỏ lúc Ctrl+C nếu nó nằm TRÊN phần chọn,
 * không thì tâm nhóm), phép đặt (dời gốc tới con trỏ rồi xoay bội 90 độ quanh đó) và HÌNH BÓNG MỜ vẽ theo con trỏ. Bóng và bản dán
 * đi qua CÙNG một phép `datOp` nên chỗ bóng hiện = chỗ đối tượng đặt xuống. Test: `src/loi/__tests__/dan-bong.test.ts`.
 */
import type { ThaoTac } from './the-gioi-patch';
import { dichOp, viTriOp, xoayOp } from './chon-nhieu';

type D = [number, number];

/** Tâm nhóm (trung bình tâm từng thao tác có vị trí); không có -> null. */
export const tamNhom = (mau: readonly ThaoTac[]): D | null => {
  const v = mau.map(viTriOp).filter((p): p is D => Boolean(p));
  return v.length ? [v.reduce((a, p) => a + p[0], 0) / v.length, v.reduce((a, p) => a + p[1], 0) / v.length] : null;
};

const trongDaGiac = (v: readonly D[], [x, z]: D): boolean => {
  let trong = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    const [xi, zi] = v[i]; const [xj, zj] = v[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) trong = !trong;
  }
  return trong;
};
const kcDoan = ([x, z]: D, [ax, az]: D, [bx, bz]: D): number => {
  const dx = bx - ax; const dz = bz - az; const l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
};
const kcTuyen = (p: D, v: readonly D[], khep: boolean): number => {
  let m = v.length === 1 ? Math.hypot(p[0] - v[0][0], p[1] - v[0][1]) : Infinity;
  for (let i = 1; i < v.length; i++) m = Math.min(m, kcDoan(p, v[i - 1], v[i]));
  if (khep && v.length > 2) m = Math.min(m, kcDoan(p, v[v.length - 1], v[0]));
  return m;
};

/** Hình phẳng của thao tác: vòng KÍN (nhà, vùng, sân nền, rải theo vùng), tuyến HỞ (đường, hạ tầng, nét) hoặc null = vật điểm. */
export const hinhOp = (t: ThaoTac): { diem: D[]; khep: boolean } | null => {
  const o = t as { vong?: unknown; diem?: unknown };
  if (Array.isArray(o.vong) && o.vong.length > 2) return { diem: o.vong as D[], khep: true };
  if (Array.isArray(o.diem) && o.diem.length && Array.isArray(o.diem[0])) return { diem: o.diem as D[], khep: false };
  return null;
};

/** Bán kính "trúng" quanh vật điểm (mô hình, biển, ghim...) và quanh tuyến hẹp, m. */
export const BAN_KINH_TRUNG = 6;
/** Con trỏ `p` có nằm TRÊN thao tác không: trong vòng kín / sát tuyến (nửa bề rộng, tối thiểu 3 m) / gần vật điểm. */
export const trenOp = (t: ThaoTac, p: D): boolean => {
  const h = hinhOp(t);
  if (h?.khep) return trongDaGiac(h.diem, p) || kcTuyen(p, h.diem, true) <= 3;
  if (h) return kcTuyen(p, h.diem, false) <= Math.max(3, ((t as { rong?: number }).rong ?? 0) / 2);
  const c = viTriOp(t);
  return Boolean(c && Math.hypot(p[0] - c[0], p[1] - c[1]) <= BAN_KINH_TRUNG);
};

/** ĐIỂM GỐC của bản sao: con trỏ lúc Ctrl+C nếu nó nằm trên một mục của phần chọn, không thì tâm nhóm. */
export const gocBanSao = (mau: readonly ThaoTac[], tro: D | null): D | null =>
  (tro && mau.some((t) => trenOp(t, tro)) ? [tro[0], tro[1]] : tamNhom(mau));

/** Góc (rad) của `quay` bước 90 độ, quy ước `rotation.y` (dương = ngược chiều kim đồng hồ nhìn từ trên, bắc ở trên). */
export const gocQuay = (quay: number): number => ((((quay % 4) + 4) % 4) * Math.PI) / 2;

/** ĐẶT một thao tác: dời gốc -> `tai`, rồi xoay `quay` x 90 độ quanh `tai`. Không đổi mã (bản sao mới do nơi gọi cấp). */
export const datOp = (t: ThaoTac, goc: D, tai: D, quay = 0): ThaoTac => {
  const b = dichOp(t, tai[0] - goc[0], tai[1] - goc[1]);
  const a = gocQuay(quay);
  return a ? xoayOp(b, tai[0], tai[1], a) : b;
};

/** Cạnh ô vuông thay cho vật điểm trong bóng mờ, m. */
export const CANH_BONG_DIEM = 6;
/**
 * HÌNH BÓNG MỜ của cả nhóm tại `tai`: mỗi mục một nét (vòng kín / tuyến hở; vật điểm = ô vuông `CANH_BONG_DIEM` xoay theo `quay`).
 * Dùng chung `datOp` với bản dán thật.
 */
export const hinhBong = (mau: readonly ThaoTac[], goc: D, tai: D, quay = 0): Array<{ diem: D[]; khep: boolean }> => {
  const ra: Array<{ diem: D[]; khep: boolean }> = [];
  const a = gocQuay(quay); const c = Math.cos(a); const s = Math.sin(a); const r = CANH_BONG_DIEM / 2;
  for (const t of mau) {
    const b = datOp(t, goc, tai, quay);
    const h = hinhOp(b);
    if (h) { ra.push(h); continue; }
    const p = viTriOp(b);
    if (p) ra.push({ diem: ([[-r, -r], [r, -r], [r, r], [-r, r]] as D[]).map(([x, z]) => [p[0] + x * c + z * s, p[1] - x * s + z * c] as D), khep: true });
  }
  return ra;
};
