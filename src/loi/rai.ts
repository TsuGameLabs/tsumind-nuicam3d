/**
 * CÔNG CỤ RẢI (đợt 9 Q17 - W4.3 "Scatter"): rải cây / đá theo NÉT CỌ hoặc trong VÙNG - mật độ (bản / ha), xoay + cỡ ngẫu nhiên, nhiều
 * biến thể (mẫu), dốc tối đa, khoảng cách tối thiểu, tránh đường + nhà. TẤT ĐỊNH theo `hat` (gói thế giới chỉ lưu tham số, trò chơi
 * sinh lại đúng các vị trí). Trò chơi vẽ bằng InstancedMesh (một lượt vẽ mỗi lưới của mỗi mẫu). THUẦN.
 */
import { lonNhat, nhoNhat } from './mang';
export interface ThamSoRai {
  mau: string[]; vong?: Array<[number, number]>; diem?: Array<[number, number]>; banKinh?: number;
  matDo: number; hat: number; coMin: number; coMax: number; docToiDa: number; cachToiThieu: number; tranhDuong: boolean; tranhNha: boolean;
}
export interface BanRai { x: number; z: number; xoay: number; co: number; mau: number }
export const TOI_DA_RAI = 5000;
const ngauNhien = (hat: number) => { let s = (hat >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; }; };
const trong = (v: ReadonlyArray<readonly [number, number]>, x: number, z: number) => { let t = false; for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) if ((v[i][1] > z) !== (v[j][1] > z) && x < ((v[j][0] - v[i][0]) * (z - v[i][1])) / (v[j][1] - v[i][1]) + v[i][0]) t = !t; return t; };
const kcNet = (d: ReadonlyArray<readonly [number, number]>, x: number, z: number) => {
  if (d.length === 1) return Math.hypot(x - d[0][0], z - d[0][1]);
  let m = Infinity;
  for (let i = 1; i < d.length; i += 1) { const [a, b] = [d[i - 1], d[i]]; const [dx, dz] = [b[0] - a[0], b[1] - a[1]]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); }
  return m;
};
/** Các bản rải: thử điểm ngẫu nhiên trong hộp bao, nhận nếu trong vùng / nét, đủ cách, dốc vừa, không đè đường / nhà. THUẦN. */
export const raiDiem = (t: ThamSoRai, ng: { docTai: (x: number, z: number) => number; trenDuong?: (x: number, z: number) => boolean; ganNha?: (x: number, z: number) => boolean }): BanRai[] => {
  const pts = t.vong ?? t.diem ?? [];
  if (!pts.length || !t.mau.length) return [];
  const r = t.vong ? 0 : t.banKinh ?? 10;
  const xs = pts.map((p) => p[0]); const zs = pts.map((p) => p[1]);
  const [x0, x1, z0, z1] = [nhoNhat(xs) - r, lonNhat(xs) + r, nhoNhat(zs) - r, lonNhat(zs) + r];
  let dienTich = 0;
  if (t.vong) { let s = 0; for (let i = 0, j = t.vong.length - 1; i < t.vong.length; j = i, i += 1) s += (t.vong[j][0] + t.vong[i][0]) * (t.vong[j][1] - t.vong[i][1]); dienTich = Math.abs(s) / 2; }
  else { let L = 0; for (let i = 1; i < pts.length; i += 1) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); dienTich = L * 2 * r + Math.PI * r * r; }
  const muc = Math.min(TOI_DA_RAI, Math.round((dienTich / 10000) * t.matDo));
  const rnd = ngauNhien(t.hat);
  const o = Math.max(0.5, t.cachToiThieu);
  const luoi = new Map<string, Array<[number, number]>>();
  const ra: BanRai[] = [];
  for (let thu = 0; thu < muc * 8 && ra.length < muc; thu += 1) {
    const x = x0 + rnd() * (x1 - x0); const z = z0 + rnd() * (z1 - z0);
    const a = rnd(); const c = rnd(); const m = rnd();
    if (t.vong ? !trong(t.vong, x, z) : kcNet(pts, x, z) > r) continue;
    if (t.docToiDa < 90 && ng.docTai(x, z) > t.docToiDa) continue;
    if (t.tranhDuong && ng.trenDuong?.(x, z)) continue;
    if (t.tranhNha && ng.ganNha?.(x, z)) continue;
    const [cx, cz] = [Math.floor(x / o), Math.floor(z / o)];
    let gan = false;
    for (let i = cx - 1; i <= cx + 1 && !gan; i += 1) for (let j = cz - 1; j <= cz + 1 && !gan; j += 1) for (const q of luoi.get(`${i}|${j}`) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < t.cachToiThieu) { gan = true; break; }
    if (gan) continue;
    (luoi.get(`${cx}|${cz}`) ?? luoi.set(`${cx}|${cz}`, []).get(`${cx}|${cz}`)!).push([x, z]);
    ra.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, xoay: a * Math.PI * 2, co: t.coMin + (t.coMax - t.coMin) * c, mau: Math.floor(m * t.mau.length) % t.mau.length });
  }
  return ra;
};
