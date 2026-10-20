/**
 * HÌNH HỌC VÙNG (đợt 9 Q17 - W4.2 "Vùng"): diện tích / chu vi có LỖ, kiểm TỰ CẮT, CHỒNG LẤN giữa các vùng, phép HỢP / CẮT / TRỪ / XOR,
 * TÁCH theo một đường, ĐỆM (buffer) dương / âm - phần THUẦN (thư viện `polygon-clipping`, MIT, chỉ studio nạp). Đa giác là vòng
 * [x, z] KHÔNG lặp đỉnh đầu ở cuối; lỗ là các vòng nằm trong.
 */
import pc from 'polygon-clipping';

type D = [number, number];
export interface DaGiacLo { vong: D[]; lo: D[][] }

const dt = (v: readonly D[]): number => { let s = 0; for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) s += (v[j][0] + v[i][0]) * (v[j][1] - v[i][1]); return Math.abs(s) / 2; };
const cv = (v: readonly D[]): number => v.reduce((a, p, i) => a + Math.hypot(v[(i + 1) % v.length][0] - p[0], v[(i + 1) % v.length][1] - p[1]), 0);
export const dienTichCoLo = (g: DaGiacLo): number => dt(g.vong) - g.lo.reduce((a, l) => a + dt(l), 0);
export const chuViCoLo = (g: DaGiacLo): number => cv(g.vong) + g.lo.reduce((a, l) => a + cv(l), 0);

const catNhau = (a: D, b: D, c: D, d: D): D | null => {
  const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den;
  const u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den;
  return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9 ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : null;
};
/** Điểm TỰ CẮT của một vòng (cạnh không kề nhau cắt nhau). THUẦN. */
export const diemTuCat = (v: readonly D[]): D[] => {
  const ra: D[] = []; const n = v.length;
  for (let i = 0; i < n; i += 1) for (let j = i + 2; j < n; j += 1) {
    if (i === 0 && j === n - 1) continue;
    const p = catNhau(v[i], v[(i + 1) % n], v[j], v[(j + 1) % n]);
    if (p) ra.push(p);
  }
  return ra;
};
const sangPc = (g: DaGiacLo): pc.Polygon => [[...g.vong, g.vong[0]], ...g.lo.map((l) => [...l, l[0]])] as pc.Polygon;
const tuPc = (m: pc.MultiPolygon): DaGiacLo[] => m.map((poly) => ({ vong: (poly[0] as D[]).slice(0, -1).map(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100] as D), lo: poly.slice(1).map((r) => (r as D[]).slice(0, -1).map(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100] as D)) }));
/** Diện tích CHỒNG LẤN của hai vùng (0 = không chồng). THUẦN. */
export const dienTichChong = (a: DaGiacLo, b: DaGiacLo): number => tuPc(pc.intersection(sangPc(a), sangPc(b))).reduce((s, g) => s + dienTichCoLo(g), 0);
export type PhepVung = 'hop' | 'cat' | 'tru' | 'xor';
export const NHAN_PHEP: Record<PhepVung, string> = { hop: 'Hợp', cat: 'Giao (phần chung)', tru: 'Trừ (A bỏ phần B)', xor: 'Phần không chung' };
export const phepVung = (kieu: PhepVung, a: DaGiacLo, b: DaGiacLo): DaGiacLo[] => {
  const [p, q] = [sangPc(a), sangPc(b)];
  return tuPc(kieu === 'hop' ? pc.union(p, q) : kieu === 'cat' ? pc.intersection(p, q) : kieu === 'tru' ? pc.difference(p, q) : pc.xor(p, q));
};
/** TÁCH vùng theo một đường gấp khúc (trừ đi dải rộng 0,1 m dọc đường) -> các mảnh. THUẦN. */
export const tachVung = (g: DaGiacLo, duong: readonly D[]): DaGiacLo[] => {
  const dai: pc.Polygon[] = [];
  for (let i = 1; i < duong.length; i += 1) {
    const [a, b] = [duong[i - 1], duong[i]]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, nz] = [(-(b[1] - a[1]) / L) * 0.05, ((b[0] - a[0]) / L) * 0.05]; const [ex, ez] = [((b[0] - a[0]) / L) * 0.05, ((b[1] - a[1]) / L) * 0.05];
    dai.push([[[a[0] - ex + nx, a[1] - ez + nz], [b[0] + ex + nx, b[1] + ez + nz], [b[0] + ex - nx, b[1] + ez - nz], [a[0] - ex - nx, a[1] - ez - nz], [a[0] - ex + nx, a[1] - ez + nz]]]);
  }
  return dai.length ? tuPc(pc.difference(sangPc(g), ...dai)) : [g];
};
/**
 * ĐỆM (buffer) khoảng `d` m: dương = nới ra (hợp đa giác với dải chữ nhật mỗi cạnh + đa giác 12 cạnh ở mỗi đỉnh), âm = co vào (trừ
 * các dải đó). THUẦN.
 */
export const demVung = (g: DaGiacLo, d: number): DaGiacLo[] => {
  if (Math.abs(d) < 1e-6) return [g];
  const r = Math.abs(d);
  const manh: pc.Polygon[] = [];
  for (const v of [g.vong, ...g.lo]) for (let i = 0; i < v.length; i += 1) {
    const [a, b] = [v[i], v[(i + 1) % v.length]]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-9) continue;
    const [nx, nz] = [(-(b[1] - a[1]) / L) * r, ((b[0] - a[0]) / L) * r];
    manh.push([[[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz], [a[0] + nx, a[1] + nz]]]);
    // Xoay lệch 0,13 rad: đỉnh của đa giác tròn không trùng mép dải chữ nhật (thư viện dễ lỗi khi nhiều cạnh trùng / chạm nhau).
    const tron: D[] = Array.from({ length: 12 }, (_, k): D => [a[0] + Math.cos((k / 12) * Math.PI * 2 + 0.13) * r, a[1] + Math.sin((k / 12) * Math.PI * 2 + 0.13) * r]);
    manh.push([[...tron, tron[0]]]);
  }
  const lam = (m: pc.Polygon): pc.Polygon => m.map((v) => v.map(([x, z]) => [Math.round(x * 1e4) / 1e4, Math.round(z * 1e4) / 1e4] as D)) as pc.Polygon;
  const goc = lam(sangPc(g)); const ds = manh.map(lam);
  try { return tuPc(d > 0 ? pc.union(goc, ...ds) : pc.difference(goc, ...ds)); }
  catch {
    // Lùi: gộp dần từng mảnh, mảnh nào làm thư viện lỗi thì bỏ (sai số tối đa một mảnh nhỏ ở góc).
    let kq: pc.MultiPolygon = [goc];
    for (const m of ds) { try { kq = d > 0 ? pc.union(kq, m) : pc.difference(kq, m); } catch { /* bỏ mảnh lỗi */ } }
    return tuPc(kq);
  }
};
