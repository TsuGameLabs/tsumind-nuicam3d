/**
 * CÔNG CỤ ĐO (đợt 9 Q17 - W4.2): khoảng cách từng đoạn + tổng, diện tích + chu vi khi khép (>= 3 điểm), GÓC tại mỗi đỉnh, cao độ, TIẾT
 * DIỆN địa hình dọc tuyến; đơn vị m / km / m2 / ha. THUẦN.
 */
import { lonNhat, nhoNhat } from './mang';
type D = [number, number];
export const dinhDai = (m: number): string => (m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${m.toFixed(m < 10 ? 2 : 1)} m`);
export const dinhDienTich = (m2: number): string => (m2 >= 10000 ? `${(m2 / 10000).toFixed(2)} ha` : `${m2.toFixed(1)} m²`);
export interface KetQuaDo { doan: number[]; tong: number; dienTich: number | null; chuVi: number | null; goc: number[]; cao: number[]; chenh: number }
export const doDiem = (p: readonly D[], caoTai: (x: number, z: number) => number, khep: boolean): KetQuaDo => {
  const doan = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
  const tong = doan.reduce((a, b) => a + b, 0);
  let dienTich: number | null = null; let chuVi: number | null = null;
  if (khep && p.length >= 3) {
    let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i, i += 1) s += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]);
    dienTich = Math.abs(s) / 2; chuVi = tong + Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]);
  }
  // Góc trong tại mỗi đỉnh giữa (độ, 0-180).
  const goc = p.map((q, i) => {
    const a = khep ? p[(i - 1 + p.length) % p.length] : p[i - 1]; const b = khep ? p[(i + 1) % p.length] : p[i + 1];
    if (!a || !b) return NaN;
    const [ux, uz, vx, vz] = [a[0] - q[0], a[1] - q[1], b[0] - q[0], b[1] - q[1]];
    return (Math.acos(Math.max(-1, Math.min(1, (ux * vx + uz * vz) / ((Math.hypot(ux, uz) * Math.hypot(vx, vz)) || 1)))) * 180) / Math.PI;
  });
  const cao = p.map(([x, z]) => caoTai(x, z));
  return { doan, tong, dienTich, chuVi, goc, cao, chenh: cao.length ? lonNhat(cao) - nhoNhat(cao) : 0 };
};
/** Tiết diện: `n` mẫu cách đều dọc tuyến -> [quãng s, cao y]. THUẦN. */
export const tietDien = (p: readonly D[], caoTai: (x: number, z: number) => number, n = 120): Array<[number, number]> => {
  const dai = [0]; for (let i = 1; i < p.length; i += 1) dai.push(dai[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = dai[dai.length - 1]; if (!(L > 0)) return [];
  const ra: Array<[number, number]> = [];
  for (let k = 0; k <= n; k += 1) {
    const s = (L * k) / n; let i = 0; while (i < dai.length - 2 && dai[i + 1] < s) i += 1;
    const f = (s - dai[i]) / ((dai[i + 1] - dai[i]) || 1);
    ra.push([s, caoTai(p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f)]);
  }
  return ra;
};
