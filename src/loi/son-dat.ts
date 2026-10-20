/**
 * SƠN MẶT ĐẤT (đợt 9 Q14 - TER-06): 8 lớp vật liệu sơn bằng cọ lên địa hình (cỏ, đá, đất, nhựa, cát, sỏi, lá khô, nước nông). Ảnh vệ
 * tinh vẫn là nền; nét sơn thành các Ô PHỦ bám đất (cạnh 1,5-4 m tùy diện tích), màu lớp + nhiễu tất định, mờ dần ở mép cọ. "Tự động
 * theo dốc": ô dốc hơn ~24 độ thành Đá, còn lại Cỏ (trộn theo độ dốc). Nét sau đè nét trước. THUẦN (không three.js).
 */
import type { LopDat } from './the-gioi-patch';
import { lonNhat, nhoNhat, noiVao } from './mang';

export const NHAN_LOP_DAT: Record<LopDat, string> = { co: 'Cỏ', da: 'Đá', dat: 'Đất', nhua: 'Nhựa đường', cat: 'Cát', soi: 'Sỏi', 'la-kho': 'Lá khô', 'nuoc-nong': 'Nước nông / bùn' };
export const MAU_LOP_DAT: Record<LopDat, readonly [number, number, number]> = {
  co: [0.33, 0.5, 0.22], da: [0.52, 0.5, 0.47], dat: [0.5, 0.38, 0.25], nhua: [0.24, 0.25, 0.27], cat: [0.82, 0.74, 0.55], soi: [0.6, 0.57, 0.52], 'la-kho': [0.55, 0.42, 0.2], 'nuoc-nong': [0.25, 0.33, 0.3],
};
const bam = (a: number, b: number) => { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const kcDoan = (x: number, z: number, a: readonly number[], b: readonly number[]) => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz));
};

/** Ô phủ của mọi nét sơn: tam giác liền (x, y, z) + màu RGBA. Tối đa ~40.000 ô (tự tăng cỡ ô). THUẦN. */
export const dungSonDat = (ds: ReadonlyArray<{ lop: LopDat; diem: Array<[number, number]>; banKinh: number; tuDong?: boolean }>, caoTai: (x: number, z: number) => number): { vt: number[]; mau: number[]; so: number } => {
  let dienTich = 0;
  for (const n of ds) { let L = 0; for (let i = 1; i < n.diem.length; i += 1) L += Math.hypot(n.diem[i][0] - n.diem[i - 1][0], n.diem[i][1] - n.diem[i - 1][1]); dienTich += (L + 2 * n.banKinh) * 2 * n.banKinh; }
  const o = Math.max(1.5, Math.min(8, Math.sqrt(dienTich / 40000)));
  const o2 = new Map<string, { lop: LopDat; a: number; tuDong: boolean }>();
  for (const n of ds) {
    const xs = n.diem.map((p) => p[0]); const zs = n.diem.map((p) => p[1]);
    for (let i = Math.floor((nhoNhat(xs) - n.banKinh) / o); i <= Math.ceil((lonNhat(xs) + n.banKinh) / o); i += 1) {
      for (let j = Math.floor((nhoNhat(zs) - n.banKinh) / o); j <= Math.ceil((lonNhat(zs) + n.banKinh) / o); j += 1) {
        const [x, z] = [(i + 0.5) * o, (j + 0.5) * o];
        let kc = Infinity;
        if (n.diem.length === 1) kc = Math.hypot(x - n.diem[0][0], z - n.diem[0][1]);
        for (let k = 1; k < n.diem.length; k += 1) kc = Math.min(kc, kcDoan(x, z, n.diem[k - 1], n.diem[k]));
        if (kc > n.banKinh) continue;
        const a = Math.min(1, (1 - kc / n.banKinh) / 0.35);
        const cu = o2.get(`${i}|${j}`);
        o2.set(`${i}|${j}`, { lop: n.lop, a: cu && cu.lop === n.lop ? Math.max(cu.a, a) : a, tuDong: Boolean(n.tuDong) });
      }
    }
  }
  const vt: number[] = []; const mau: number[] = [];
  for (const [k, c] of o2) {
    const [i, j] = k.split('|').map(Number);
    const [x0, z0, x1, z1] = [i * o, j * o, (i + 1) * o, (j + 1) * o];
    const y = (x: number, z: number) => caoTai(x, z) + 0.06;
    let m = MAU_LOP_DAT[c.lop];
    if (c.tuDong) {
      const doc = Math.hypot(caoTai(x1, (z0 + z1) / 2) - caoTai(x0, (z0 + z1) / 2), caoTai((x0 + x1) / 2, z1) - caoTai((x0 + x1) / 2, z0)) / o;
      const t = Math.max(0, Math.min(1, (doc - 0.35) / 0.2));
      m = [0, 1, 2].map((q) => MAU_LOP_DAT.co[q] * (1 - t) + MAU_LOP_DAT.da[q] * t) as unknown as readonly [number, number, number];
    }
    const s = 0.9 + 0.2 * bam(i, j);
    const r = [m[0] * s, m[1] * s, m[2] * s, c.a * 0.92];
    const P: Array<[number, number]> = [[x0, z0], [x1, z0], [x1, z1], [x0, z0], [x1, z1], [x0, z1]];
    for (const [px, pz] of P) { vt.push(px, y(px, pz), pz); noiVao(mau, r); }
  }
  return { vt, mau, so: o2.size };
};
