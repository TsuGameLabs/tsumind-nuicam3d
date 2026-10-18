/**
 * HÌNH HỌC + KIỂM LỖI cho World Editor (đợt 6, P2) - THUẦN, không three.js / DOM. Studio gọi lúc vẽ (bám, vuông góc), lúc chọn (đo)
 * và trước khi xuất bản (bộ kiểm "Vấn đề" kiểu iD: lỗi CHẶN xuất bản, cảnh báo chỉ hỏi lại).
 * Toạ độ cảnh: mét, (x, z) - cùng hệ với dữ liệu nhà / đường.
 */
import type { ThaoTac } from './the-gioi-patch';

export type Diem = [number, number];

export const chieuDai = (ds: readonly Diem[]): number => {
  let l = 0;
  for (let i = 1; i < ds.length; i += 1) l += Math.hypot(ds[i][0] - ds[i - 1][0], ds[i][1] - ds[i - 1][1]);
  return l;
};
/** Diện tích đa giác (công thức dây giày, luôn dương). */
export const dienTich = (v: readonly Diem[]): number => {
  let s = 0;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) s += v[j][0] * v[i][1] - v[i][0] * v[j][1];
  return Math.abs(s) / 2;
};
export const chuVi = (v: readonly Diem[]): number => chieuDai([...v, v[0]]);
export const tamDaGiac = (v: readonly Diem[]): Diem => [v.reduce((a, p) => a + p[0], 0) / v.length, v.reduce((a, p) => a + p[1], 0) / v.length];

export const trongDaGiac = (x: number, z: number, v: readonly Diem[]): boolean => {
  let trong = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [xi, zi] = v[i]; const [xj, zj] = v[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) trong = !trong;
  }
  return trong;
};

const cat = (a: Diem, b: Diem, c: Diem, d: Diem): boolean => {
  const h = (p: Diem, q: Diem, r: Diem) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = h(c, d, a); const d2 = h(c, d, b); const d3 = h(a, b, c); const d4 = h(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
};
/** Đa giác (khép) tự cắt: hai cạnh KHÔNG kề nhau cắt nhau. */
export const tuCat = (v: readonly Diem[]): boolean => {
  const n = v.length;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      if (cat(v[i], v[(i + 1) % n], v[j], v[(j + 1) % n])) return true;
    }
  }
  return false;
};

/** Khoảng cách từ điểm tới đoạn thẳng + điểm chiếu. */
export const chieuLenDoan = (p: Diem, a: Diem, b: Diem): { kc: number; diem: Diem; t: number } => {
  const vx = b[0] - a[0]; const vz = b[1] - a[1]; const l2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / l2));
  const diem: Diem = [a[0] + vx * t, a[1] + vz * t];
  return { kc: Math.hypot(p[0] - diem[0], p[1] - diem[1]), diem, t };
};

/**
 * BÁM (snap) kiểu iD: ưu tiên ĐỈNH gần nhất trong `banKinh`, không có thì điểm chiếu lên CẠNH gần nhất. Trả `null` nếu không có gì đủ gần.
 */
export const bamDiem = (p: Diem, duong: ReadonlyArray<readonly Diem[]>, banKinh = 4): { diem: Diem; kieu: 'dinh' | 'canh' } | null => {
  let tot: { diem: Diem; kieu: 'dinh' | 'canh'; kc: number } | null = null;
  for (const d of duong) for (const q of d) {
    const kc = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (kc <= banKinh && (!tot || tot.kieu === 'canh' || kc < tot.kc)) tot = { diem: [q[0], q[1]], kieu: 'dinh', kc };
  }
  if (tot) return { diem: tot.diem, kieu: 'dinh' };
  for (const d of duong) for (let i = 1; i < d.length; i += 1) {
    const c = chieuLenDoan(p, d[i - 1], d[i]);
    if (c.kc <= banKinh && (!tot || c.kc < tot.kc)) tot = { diem: c.diem, kieu: 'canh', kc: c.kc };
  }
  return tot ? { diem: tot.diem, kieu: tot.kieu } : null;
};

/**
 * VUÔNG GÓC HOÁ nhà (phím Q của iD): xoay về trục của cạnh DÀI NHẤT, xếp mỗi cạnh vào "ngang" hoặc "dọc", gộp đỉnh giữa hai cạnh
 * cùng hướng, rồi mỗi đỉnh lấy x từ cạnh dọc kề + z từ cạnh ngang kề (trung bình hai đầu). Không xếp xen kẽ được (hình quá méo,
 * cạnh chéo 45 độ) -> `null`, studio báo "không vuông góc được" thay vì bóp méo nhà.
 */
export const vuongGoc = (vong: readonly Diem[], nguongDo = 25): Diem[] | null => {
  if (vong.length < 4) return null;
  let dai = 0; let goc = 0;
  for (let i = 0; i < vong.length; i += 1) {
    const a = vong[i]; const b = vong[(i + 1) % vong.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > dai) { dai = l; goc = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  }
  const c = Math.cos(-goc); const s = Math.sin(-goc);
  const [cx, cz] = tamDaGiac(vong);
  let p = vong.map(([x, z]): Diem => [(x - cx) * c - (z - cz) * s, (x - cx) * s + (z - cz) * c]);
  const huong = (a: Diem, b: Diem): 'n' | 'd' | null => {
    const g = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI) % 180;
    if (g <= nguongDo || g >= 180 - nguongDo) return 'n';
    if (Math.abs(g - 90) <= nguongDo) return 'd';
    return null;
  };
  // Gộp đỉnh nằm giữa hai cạnh cùng hướng (lặp tới khi ổn định).
  for (let lap = 0; lap < vong.length; lap += 1) {
    const n = p.length;
    const k = p.findIndex((_, i) => huong(p[(i - 1 + n) % n], p[i]) !== null && huong(p[(i - 1 + n) % n], p[i]) === huong(p[i], p[(i + 1) % n]));
    if (k < 0) break;
    p = p.filter((_, i) => i !== k);
  }
  const n = p.length;
  if (n < 4 || n % 2) return null;
  const h = p.map((_, i) => huong(p[i], p[(i + 1) % n]));
  if (h.some((x, i) => x === null || x === h[(i + 1) % n])) return null;
  const ra = p.map((_, i): Diem => {
    const truoc = (i - 1 + n) % n; // cạnh (truoc -> i) và (i -> i+1)
    const canhDoc = h[truoc] === 'd' ? [p[truoc], p[i]] : [p[i], p[(i + 1) % n]];
    const canhNgang = h[truoc] === 'n' ? [p[truoc], p[i]] : [p[i], p[(i + 1) % n]];
    return [(canhDoc[0][0] + canhDoc[1][0]) / 2, (canhNgang[0][1] + canhNgang[1][1]) / 2];
  });
  // Vòng thứ hai để các đỉnh dùng chung cạnh khớp nhau tuyệt đối (lần một mỗi đỉnh tính từ toạ độ CŨ của hàng xóm).
  const kq = ra.map((_, i): Diem => {
    const truoc = (i - 1 + n) % n;
    const doc = h[truoc] === 'd' ? [ra[truoc], ra[i]] : [ra[i], ra[(i + 1) % n]];
    const ngang = h[truoc] === 'n' ? [ra[truoc], ra[i]] : [ra[i], ra[(i + 1) % n]];
    return [(doc[0][0] + doc[1][0]) / 2, (ngang[0][1] + ngang[1][1]) / 2];
  });
  const c2 = Math.cos(goc); const s2 = Math.sin(goc);
  const tron = (v: number) => Math.round(v * 100) / 100;
  return kq.map(([x, z]): Diem => [tron(x * c2 - z * s2 + cx), tron(x * s2 + z * c2 + cz)]);
};

// ---- Bộ kiểm "Vấn đề".

export interface VanDe { muc: 'loi' | 'canh-bao'; ma: string; id: string; x: number; z: number; tb: string }
export interface NguCanhKiem {
  /** Đường SAU khi áp gói (sinh + vẽ mới), kèm mã để không tự so với chính nó. */
  duong: ReadonlyArray<{ id: string; diem: readonly Diem[] }>;
  /** Nhà SAU khi áp gói. */
  nha: ReadonlyArray<{ id: string; vong: readonly Diem[] }>;
  /** Điểm nằm trên lòng đường (chỉ mục mặt đường của trò chơi). */
  trenDuong?: (x: number, z: number, le: number) => boolean;
  /** Điểm còn trong vùng chơi (xã + 200 m) - `loi/ranh-gioi.ts`. */
  trongVungChoi?: (x: number, z: number) => boolean;
  /** Mã thao tác trỏ vào đối tượng sinh không còn tồn tại (`apPatch().boQua`). */
  boQua?: readonly string[];
}

const NOI = 3; // m - đầu mút cách đường khác <= 3 m coi là đã nối

export const kiemTheGioi = (ds: readonly ThaoTac[], nc: NguCanhKiem): VanDe[] => {
  const ra: VanDe[] = [];
  const them = (muc: VanDe['muc'], ma: string, id: string, [x, z]: Diem, tb: string) => ra.push({ muc, ma, id, x, z, tb });
  const ngoai = (id: string, p: Diem, ten: string) => { if (nc.trongVungChoi && !nc.trongVungChoi(p[0], p[1])) them('canh-bao', 'ngoai-vung', id, p, `${ten} nằm ngoài vùng chơi (xã + 200 m).`); };
  for (const t of ds) {
    if (t.loai === 'them-duong') {
      const l = chieuDai(t.diem);
      if (l < 5) them('loi', 'duong-ngan', t.id, t.diem[0], `Đường mới quá ngắn (${l.toFixed(1)} m).`);
      for (const dau of [t.diem[0], t.diem[t.diem.length - 1]]) {
        const noi = nc.duong.some((d) => d.id !== t.id && d.diem.some((q, i) => (i > 0 && chieuLenDoan(dau, d.diem[i - 1], q).kc <= NOI)));
        if (!noi) them('canh-bao', 'duong-cut', t.id, dau, 'Đầu đường chưa nối với đường nào (xe sẽ đi vào ngõ cụt).');
      }
      if (!t.ten && ['primary', 'secondary', 'tertiary'].includes(t.cap)) them('canh-bao', 'thieu-ten', t.id, t.diem[0], 'Đường cấp tỉnh / huyện / xã chưa có tên.');
      ngoai(t.id, t.diem[0], 'Đường mới');
    } else if (t.loai === 'them-nha' || t.loai === 'vung') {
      const ten = t.loai === 'them-nha' ? 'Nhà' : 'Vùng';
      const tam = tamDaGiac(t.vong);
      if (tuCat(t.vong)) them('loi', 'tu-cat', t.id, tam, `${ten} có cạnh cắt nhau - vẽ lại hoặc kéo đỉnh cho khỏi chéo.`);
      const s = dienTich(t.vong);
      if (t.loai === 'them-nha' && s < 6) them('loi', 'nha-nho', t.id, tam, `Nhà quá nhỏ (${s.toFixed(1)} m²).`);
      if (t.loai === 'vung' && s < 20) them('loi', 'vung-nho', t.id, tam, `Vùng quá nhỏ (${s.toFixed(1)} m²).`);
      if (t.loai === 'them-nha') {
        if (nc.trenDuong && [tam, ...t.vong].some(([x, z]) => nc.trenDuong!(x, z, 0))) them('canh-bao', 'nha-tren-duong', t.id, tam, 'Nhà lấn lòng đường.');
        if (nc.nha.some((n) => n.id !== t.id && (trongDaGiac(tam[0], tam[1], n.vong) || trongDaGiac(...tamDaGiac(n.vong), t.vong)))) them('canh-bao', 'nha-chong', t.id, tam, 'Nhà chồng lên nhà khác.');
      }
      ngoai(t.id, tam, ten);
    } else if (t.loai === 'them') {
      if (nc.trenDuong?.(t.x, t.z, 0)) them('canh-bao', 'mo-hinh-tren-duong', t.id, [t.x, t.z], `Mô hình "${t.mo}" đặt trên lòng đường.`);
      ngoai(t.id, [t.x, t.z], `Mô hình "${t.mo}"`);
    }
  }
  for (const id of nc.boQua ?? []) {
    const t = ds.find((x) => x.id === id);
    them('canh-bao', 'tro-mat', id, t && 'x' in t ? [t.x, t.z] : [0, 0], 'Thao tác trỏ vào đối tượng không còn trong dữ liệu (dữ liệu bản đồ đã dựng lại) - nên xoá.');
  }
  return ra;
};
