/**
 * ST5 (13/11/2026): NỀN MÓNG + SÀN - đa giác nền đặt trên địa hình dốc, phần THUẦN dùng chung studio và trò chơi (ST5g).
 *
 * Mặt sàn PHẲNG ở cao độ `muc` (vắng = điểm địa hình CAO NHẤT trong đa giác + `nang`) - chiều cao móng tự theo dốc: chỗ đất thấp móng
 * cao hơn. Kiểu móng: tường gạch / đá hộc lớn / bê tông bao quanh chạy xuống dưới đất; hoặc CỘT CHỐNG (bê tông / gỗ / thép / thân cây)
 * dưới sàn + dầm viền. Số cột: `soCot` (ô nhập) nếu có, không thì theo khoảng cách `cachCot` (thanh độ thưa). Sàn: gạch men, xi măng,
 * bê tông, gỗ ván (ván 0,15 m có KHE `khe` thấy được lớp đỡ tối bên dưới), cát, đất.
 * Va chạm (ST5g): tam giác sàn đầu tiên `soTgSan` (mặt đỡ liền, không theo khe ván) + hộp cột `hop`.
 */
import { catTheoO, dienTichDaGiac, latMatLen, tamGiacHoa } from './tam-giac';
import { bam01, khoi8, nhan, veHop, veTru, type Hop, type Mau3 } from './khoi-hop';

type Diem = [number, number];

export const KIEU_NM = ['gach', 'da-hoc', 'be-tong', 'cot'] as const;
export type KieuNm = (typeof KIEU_NM)[number];
export const NHAN_KIEU_NM: Record<KieuNm, string> = { gach: 'Tường gạch', 'da-hoc': 'Đá hộc lớn', 'be-tong': 'Bê tông', cot: 'Cột chống' };
export const VL_COT = ['be-tong', 'go', 'thep', 'than-cay'] as const;
export type VlCot = (typeof VL_COT)[number];
export const NHAN_VL_COT: Record<VlCot, string> = { 'be-tong': 'Bê tông', go: 'Gỗ', thep: 'Thép', 'than-cay': 'Thân cây' };
export const SAN_NM = ['gach-men', 'xi-mang', 'be-tong', 'go-van', 'cat', 'dat'] as const;
export type SanNm = (typeof SAN_NM)[number];
export const NHAN_SAN_NM: Record<SanNm, string> = { 'gach-men': 'Gạch men', 'xi-mang': 'Xi măng', 'be-tong': 'Bê tông', 'go-van': 'Gỗ ván', cat: 'Cát', dat: 'Đất' };

export const MAU_KIEU_NM: Record<Exclude<KieuNm, 'cot'>, Mau3> = { gach: [0.62, 0.33, 0.24], 'da-hoc': [0.5, 0.49, 0.46], 'be-tong': [0.64, 0.63, 0.6] };
export const MAU_VL_COT: Record<VlCot, Mau3> = { 'be-tong': [0.64, 0.63, 0.6], go: [0.46, 0.31, 0.18], thep: [0.36, 0.38, 0.4], 'than-cay': [0.38, 0.29, 0.2] };
export const MAU_SAN_NM: Record<SanNm, Mau3> = { 'gach-men': [0.86, 0.84, 0.8], 'xi-mang': [0.6, 0.6, 0.58], 'be-tong': [0.68, 0.67, 0.64], 'go-van': [0.62, 0.44, 0.27], cat: [0.84, 0.76, 0.58], dat: [0.52, 0.41, 0.29] };

export interface NenMong {
  vong: Diem[];
  kieu: KieuNm;
  san: SanNm;
  /** Vật liệu cột (kiểu `cot`). */
  vlCot?: VlCot;
  /** Số cột mong muốn (kiểu `cot`); vắng = theo `cachCot`. */
  soCot?: number;
  /** Khoảng cách cột (m) - thanh độ thưa. */
  cachCot?: number;
  /** Khe giữa các ván (m, sàn gỗ ván). */
  khe?: number;
  /** Cao hơn điểm đất cao nhất (m). */
  nang?: number;
  /** Cao độ mặt sàn tuyệt đối (m). */
  muc?: number;
}

export const GIOI_HAN_NM = { nang: [0, 6], muc: [-50, 2000], soCot: [1, 400], cachCot: [1, 12], khe: [0, 0.05] } as const;
export const NANG_NM = 0.45;
export const CACH_COT = 3;
export const KHE_VAN = 0.012;
export const DAY_SAN = 0.15;
const RONG_VAN = 0.15;
const LUI_COT = 0.3;

const hopBao = (v: readonly Diem[]) => {
  let x0 = Infinity; let x1 = -Infinity; let z0 = Infinity; let z1 = -Infinity;
  for (const [x, z] of v) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return { x0, x1, z0, z1 };
};
const trong = (x: number, z: number, v: readonly Diem[]) => {
  let t = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) if ((v[i][1] > z) !== (v[j][1] > z) && x < ((v[j][0] - v[i][0]) * (z - v[i][1])) / (v[j][1] - v[i][1]) + v[i][0]) t = !t;
  return t;
};
const kcBien = (x: number, z: number, v: readonly Diem[]) => {
  let m = Infinity;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [a, b] = [v[j], v[i]]; const dx = b[0] - a[0]; const dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return m;
};

/** Hướng chính = hướng cạnh dài nhất (ván chạy dọc, lưới cột thẳng hàng với tường). */
export const huongChinh = (v: readonly Diem[]): number => {
  let l = -1; let g = 0;
  for (let i = 0; i < v.length; i += 1) { const a = v[i]; const b = v[(i + 1) % v.length]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > l) { l = d; g = Math.atan2(b[1] - a[1], b[0] - a[0]); } }
  return g;
};

/** Cao độ mặt sàn: `muc`, hoặc đất cao nhất (đỉnh + lưới mẫu <= ~400 điểm trong đa giác) + `nang`. */
export const mucSan = (nm: NenMong, cao: (x: number, z: number) => number): number => {
  if (nm.muc !== undefined) return nm.muc;
  let hi = -Infinity;
  for (const [x, z] of nm.vong) hi = Math.max(hi, cao(x, z));
  const b = hopBao(nm.vong);
  const buoc = Math.max(1, Math.sqrt(((b.x1 - b.x0) * (b.z1 - b.z0)) / 400));
  for (let x = b.x0 + buoc / 2; x < b.x1; x += buoc) for (let z = b.z0 + buoc / 2; z < b.z1; z += buoc) if (trong(x, z, nm.vong)) hi = Math.max(hi, cao(x, z));
  return hi + (nm.nang ?? NANG_NM);
};

/** Lưới cột trong đa giác (lùi vào 0,3 m), thẳng hàng hướng chính, cách đều `cach`. */
const luoiCot = (v: readonly Diem[], cach: number): Diem[] => {
  const g = huongChinh(v); const c = Math.cos(g); const s = Math.sin(g);
  const cuc = v.map(([x, z]): Diem => [x * c + z * s, -x * s + z * c]);
  const b = hopBao(cuc);
  const nx = Math.max(1, Math.round((b.x1 - b.x0 - 2 * LUI_COT) / cach)); const nz = Math.max(1, Math.round((b.z1 - b.z0 - 2 * LUI_COT) / cach));
  const ra: Diem[] = [];
  for (let i = 0; i <= nx; i += 1) {
    for (let j = 0; j <= nz; j += 1) {
      const u = b.x0 + LUI_COT + ((b.x1 - b.x0 - 2 * LUI_COT) * i) / nx; const w = b.z0 + LUI_COT + ((b.z1 - b.z0 - 2 * LUI_COT) * j) / nz;
      if (!trong(u, w, cuc) || kcBien(u, w, cuc) < LUI_COT - 1e-6) continue;
      ra.push([u * c - w * s, u * s + w * c]);
    }
  }
  return ra;
};

/** Vị trí cột: theo `soCot` (tìm khoảng cách cho số cột gần nhất) hoặc `cachCot`. Tối đa 400. */
export const viTriCot = (nm: NenMong): Diem[] => {
  if (nm.kieu !== 'cot') return [];
  if (nm.soCot === undefined) return luoiCot(nm.vong, nm.cachCot ?? CACH_COT).slice(0, GIOI_HAN_NM.soCot[1]);
  let lo = 0.5; let hi = 60; let tot: Diem[] = luoiCot(nm.vong, hi);
  for (let k = 0; k < 24; k += 1) {
    const m = (lo + hi) / 2; const r = luoiCot(nm.vong, m);
    if (Math.abs(r.length - nm.soCot) < Math.abs(tot.length - nm.soCot) || (r.length === tot.length && r.length === nm.soCot)) tot = r;
    if (r.length > nm.soCot) lo = m; else hi = m;
  }
  return tot.slice(0, GIOI_HAN_NM.soCot[1]);
};

export interface LuoiNm { vt: number[]; mau: number[]; /** Số tam giác đầu là MẶT SÀN liền (va chạm). */ soTgSan: number; hop: Hop[]; muc: number }

/** Tam giác hóa đa giác ở độ cao `y`, cắt theo ô `o` m (gạch men từng viên lệch màu). */
const phuMat = (vt: number[], mau: number[], v: readonly Diem[], y: number, m: Mau3, o: number, nhieu: number): void => {
  const b = hopBao(v);
  const them = (p: readonly Diem[], k: number) => {
    const t = tamGiacHoa(p);
    for (let i = 0; i < t.length; i += 3) for (const j of [t[i], t[i + 1], t[i + 2]]) { vt.push(p[j][0], y, p[j][1]); mau.push(m[0] * k, m[1] * k, m[2] * k); }
  };
  if (!(o > 0) || ((b.x1 - b.x0) * (b.z1 - b.z0)) / (o * o) > 6000) { them(v, 1); return; }
  for (let gx = Math.floor(b.x0 / o) * o; gx < b.x1; gx += o) {
    for (let gz = Math.floor(b.z0 / o) * o; gz < b.z1; gz += o) {
      const c = catTheoO(v, gx, gz, gx + o, gz + o);
      if (c.length >= 3 && dienTichDaGiac(c) > 1e-4) them(c, 1 - nhieu / 2 + bam01(gx, gz) * nhieu);
    }
  }
};

export const luoiNenMong = (nm: NenMong, cao: (x: number, z: number) => number): LuoiNm => {
  const y = mucSan(nm, cao);
  const vt: number[] = []; const mau: number[] = []; const hop: Hop[] = [];
  const v = nm.vong; const n = v.length;
  const mSan = MAU_SAN_NM[nm.san];
  // 1) Mặt sàn liền (va chạm). Gỗ ván: lớp đỡ tối hơn, thấp hơn 2 cm - ván đặt lên trên, khe hở thấy lớp này.
  if (nm.san === 'go-van') phuMat(vt, mau, v, y - 0.02, nhan(mSan, 0.35), 0, 0);
  else phuMat(vt, mau, v, y, mSan, nm.san === 'gach-men' ? 0.6 : nm.san === 'be-tong' ? 3 : 0, nm.san === 'gach-men' ? 0.08 : nm.san === 'be-tong' ? 0.05 : 0);
  latMatLen(vt, mau);
  const soTgSan = vt.length / 9;
  // 2) Ván: dải RONG_VAN dọc hướng chính, cách nhau `khe`, cắt theo đa giác (xoay về khung hướng chính rồi xoay lại).
  if (nm.san === 'go-van') {
    const g = huongChinh(v); const c = Math.cos(g); const s = Math.sin(g);
    const cuc = v.map(([x, z]): Diem => [x * c + z * s, -x * s + z * c]);
    const b = hopBao(cuc); const khe = nm.khe ?? KHE_VAN; const buoc = RONG_VAN + khe;
    const tu = vt.length / 9;
    for (let w = b.z0; w < b.z1; w += buoc) {
      const k = 0.88 + bam01(w, 3.1) * 0.2;
      const d = catTheoO(cuc, b.x0 - 1, w, b.x1 + 1, w + RONG_VAN);
      if (d.length < 3) continue;
      for (const j of tamGiacHoa(d)) { const [u, ww] = d[j]; vt.push(u * c - ww * s, y, u * s + ww * c); mau.push(mSan[0] * k, mSan[1] * k, mSan[2] * k); }
    }
    latMatLen(vt, mau, tu);
  }
  // 3) Mép sàn dày DAY_SAN quanh viền; kiểu tường: tường bao chạy tới dưới đất 0,3 m, chia khối theo kiểu (vân gạch / đá).
  const mTuong: Mau3 = nm.kieu === 'cot' ? MAU_VL_COT[nm.vlCot ?? 'be-tong'] : MAU_KIEU_NM[nm.kieu];
  const [ngang, dung, nhieu] = nm.kieu === 'gach' ? [0.9, 0.3, 0.16] : nm.kieu === 'da-hoc' ? [0.7, 0.45, 0.3] : [2, 10, 0.04];
  for (let i = 0; i < n; i += 1) {
    const a = v[i]; const b = v[(i + 1) % n];
    const dx = b[0] - a[0]; const dz = b[1] - a[1]; const l = Math.hypot(dx, dz);
    if (l < 1e-3) continue;
    const so = Math.max(1, Math.ceil(l / ngang));
    for (let k = 0; k < so; k += 1) {
      const p0: Diem = [a[0] + (dx * k) / so, a[1] + (dz * k) / so]; const p1: Diem = [a[0] + (dx * (k + 1)) / so, a[1] + (dz * (k + 1)) / so];
      const day = nm.kieu === 'cot' ? y - DAY_SAN - 0.3 : Math.min(cao(p0[0], p0[1]), cao(p1[0], p1[1])) - 0.3;
      // Hàng khối từ trên xuống; hàng lẻ lệch nửa khối (gạch so le) bằng màu.
      for (let yt = y, h = 0; yt > day + 1e-3; yt -= dung, h += 1) {
        const yd = Math.max(day, yt - dung);
        const mk = nhan(mTuong, 1 - nhieu / 2 + bam01(k + (h % 2) * 0.5, h, i) * nhieu);
        // Mặt ngoài tường là MỘT tứ giác đứng; dựng như khối mỏng 0,02 m để có mặt quay ra ngoài đúng chiều.
        const ra = (p: Diem, yy: number) => [p[0], yy, p[1]];
        const [nx, nz] = [(-dz / l) * 0.02, (dx / l) * 0.02];
        khoi8(vt, mau, [ra(p0, yd), ra(p1, yd), ra([p1[0] + nx, p1[1] + nz], yd), ra([p0[0] + nx, p0[1] + nz], yd), ra(p0, yt), ra(p1, yt), ra([p1[0] + nx, p1[1] + nz], yt), ra([p0[0] + nx, p0[1] + nz], yt)], mk, true);
      }
    }
  }
  // 4) Cột chống: từ dưới đất 0,1 m tới đáy dầm.
  if (nm.kieu === 'cot') {
    const vl = nm.vlCot ?? 'be-tong'; const m = MAU_VL_COT[vl];
    const r = vl === 'thep' ? 0.1 : vl === 'go' ? 0.1 : vl === 'than-cay' ? 0.14 : 0.15;
    for (const [x, z] of viTriCot(nm)) {
      const y0 = cao(x, z) - 0.1; const y1 = y - DAY_SAN;
      if (y1 <= y0) continue;
      if (vl === 'than-cay') veTru(vt, mau, x, z, y0, y1, r, 7, nhan(m, 0.9 + bam01(x, z) * 0.2), 0.18);
      else if (vl === 'go') veTru(vt, mau, x, z, y0, y1, r, 8, m);
      else veHop(vt, mau, { x, y: (y0 + y1) / 2, z, hx: r, hy: (y1 - y0) / 2, hz: r, goc: huongChinh(v) }, m, true);
      hop.push({ x, y: (y0 + y1) / 2, z, hx: r, hy: (y1 - y0) / 2, hz: r, goc: 0 });
    }
    // Mặt dưới sàn (nhìn từ dưới gầm).
    const tu = vt.length;
    phuMat(vt, mau, v, y - DAY_SAN, nhan(m, 0.7), 0, 0);
    latMatLen(vt, mau, tu / 9);
    // Lật xuống: đổi đỉnh 2 <-> 3 của từng tam giác (màu cùng một màu nên không cần đổi).
    for (let i = tu; i < vt.length; i += 9) for (let k = 0; k < 3; k += 1) { const t = vt[i + 3 + k]; vt[i + 3 + k] = vt[i + 6 + k]; vt[i + 6 + k] = t; }
  }
  return { vt, mau, soTgSan, hop, muc: y };
};

const so = (x: unknown, [a, b]: readonly [number, number]): number | undefined => (typeof x === 'number' && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : undefined);
const thuoc = <T extends string>(ds: readonly T[], x: unknown): x is T => typeof x === 'string' && (ds as readonly string[]).includes(x);
export const laKieuNm = (x: unknown): x is KieuNm => thuoc(KIEU_NM, x);

/** Chuẩn hóa phần riêng của thao tác `nen-mong`. */
export const chuanHoaNenMong = (t: Record<string, unknown>, vong: Diem[] | null): NenMong | null => {
  if (!vong || vong.length < 3 || vong.length > 400 || !laKieuNm(t.kieu) || !thuoc(SAN_NM, t.san)) return null;
  const ra: NenMong = { vong, kieu: t.kieu, san: t.san };
  if (t.kieu === 'cot') {
    if (thuoc(VL_COT, t.vlCot)) ra.vlCot = t.vlCot;
    const sc = so(t.soCot, GIOI_HAN_NM.soCot); if (sc !== undefined) ra.soCot = Math.round(sc);
    const cc = so(t.cachCot, GIOI_HAN_NM.cachCot); if (cc !== undefined) ra.cachCot = Math.round(cc * 10) / 10;
  }
  if (t.san === 'go-van') { const k = so(t.khe, GIOI_HAN_NM.khe); if (k !== undefined) ra.khe = Math.round(k * 1000) / 1000; }
  const nang = so(t.nang, GIOI_HAN_NM.nang); if (nang !== undefined) ra.nang = Math.round(nang * 100) / 100;
  const muc = so(t.muc, GIOI_HAN_NM.muc); if (muc !== undefined) ra.muc = Math.round(muc * 100) / 100;
  return ra;
};

/** Cao độ có tính nền móng: trong đa giác nền (cái vẽ SAU thắng) -> mặt sàn; ngoài -> `cao` (cầu thang / vạch đặt lên nền). */
export const caoCoNenMong = (ds: readonly NenMong[], cao: (x: number, z: number) => number): ((x: number, z: number) => number) => {
  if (!ds.length) return cao;
  const h = ds.map((m) => ({ v: m.vong, b: hopBao(m.vong), y: mucSan(m, cao) })).reverse();
  return (x, z) => {
    for (const q of h) if (x >= q.b.x0 && x <= q.b.x1 && z >= q.b.z0 && z <= q.b.z1 && trong(x, z, q.v)) return q.y;
    return cao(x, z);
  };
};
