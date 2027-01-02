/**
 * CHIA LƯỚI THEO Ô (LO-0130, đo máy thật 01/01/2027) - phần THUẦN. Lưới gộp cả xã thành một lượt vẽ thì GPU di động phải xử lý mọi
 * đỉnh ở mỗi khung dù chúng ở sau lưng hay cách 3 km. Ở đây chỉ tính THỨ TỰ mới cho các tam giác: gom theo ô vuông trên mặt bằng,
 * trong mỗi ô thì mảng lớn đứng trước, chi tiết nhỏ (chân cột, thanh lan can) đứng sau. Mỗi ô là một đoạn liền trong cùng bộ đệm,
 * nên ở xa chỉ cần vẽ phần đầu của đoạn.
 */
export interface OLuoi {
  /** Tam giác đầu của ô trong thứ tự mới, tổng số tam giác, số tam giác mảng lớn (đứng đầu đoạn). */
  dau: number; so: number; soTo: number;
  /** Hình cầu bao ô (m). */
  x: number; y: number; z: number; r: number;
}

/** Khóa SỐ của ô chứa (x, z) - không tạo chuỗi cho từng tam giác. Đủ cho 2^20 ô về mỗi phía. */
const khoaO = (x: number, z: number, canh: number): number => Math.floor(x / canh) * 2097152 + Math.floor(z / canh);

/** Diện tích tam giác thứ `t` của mảng đỉnh liền (9 số mỗi tam giác). */
const dienTich = (a: ArrayLike<number>, t: number): number => {
  const i = t * 9;
  const ux = a[i + 3] - a[i]; const uy = a[i + 4] - a[i + 1]; const uz = a[i + 5] - a[i + 2];
  const vx = a[i + 6] - a[i]; const vy = a[i + 7] - a[i + 1]; const vz = a[i + 8] - a[i + 2];
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
};

/** `vt`: tam giác liền (x, y, z); `canh`: cạnh ô (m); `nho`: tam giác có diện tích dưới mức này (m2) là chi tiết nhỏ. THUẦN. */
export const chiaTamGiac = (vt: ArrayLike<number>, canh: number, nho = 0): { thuTu: Uint32Array; o: OLuoi[] } => {
  const n = Math.floor(vt.length / 9);
  const theoO = new Map<number, { to: number[]; nho: number[] }>();
  for (let t = 0; t < n; t += 1) {
    const i = t * 9;
    const k = khoaO((vt[i] + vt[i + 3] + vt[i + 6]) / 3, (vt[i + 2] + vt[i + 5] + vt[i + 8]) / 3, canh);
    let o = theoO.get(k);
    if (!o) { o = { to: [], nho: [] }; theoO.set(k, o); }
    (nho > 0 && dienTich(vt, t) < nho ? o.nho : o.to).push(t);
  }
  const thuTu = new Uint32Array(n);
  const o: OLuoi[] = [];
  let dau = 0;
  for (const g of theoO.values()) {
    const so = g.to.length + g.nho.length;
    thuTu.set(g.to, dau);
    thuTu.set(g.nho, dau + g.to.length);
    let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let k = dau; k < dau + so; k += 1) for (let i = thuTu[k] * 9, e = i + 9; i < e; i += 3) {
      x0 = Math.min(x0, vt[i]); x1 = Math.max(x1, vt[i]);
      y0 = Math.min(y0, vt[i + 1]); y1 = Math.max(y1, vt[i + 1]);
      z0 = Math.min(z0, vt[i + 2]); z1 = Math.max(z1, vt[i + 2]);
    }
    o.push({ dau, so, soTo: g.to.length, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 });
    dau += so;
  }
  return { thuTu, o };
};

/** Chép mảng 9 số mỗi tam giác (vị trí, màu, pháp tuyến) sang thứ tự mới. THUẦN. */
export const xepTheo = (a: ArrayLike<number>, thuTu: Uint32Array): Float32Array => {
  const ra = new Float32Array(thuTu.length * 9);
  for (let k = 0; k < thuTu.length; k += 1) for (let j = 0, i = thuTu[k] * 9; j < 9; j += 1) ra[k * 9 + j] = a[i + j];
  return ra;
};

/** Gom các điểm (x, z) theo ô vuông `canh` mét, giữ thứ tự trong ô. THUẦN. */
export const gomTheoO = <T extends { x: number; z: number }>(ds: readonly T[], canh: number): T[][] => {
  const o = new Map<number, T[]>();
  for (const p of ds) {
    const k = khoaO(p.x, p.z, canh);
    const g = o.get(k);
    if (g) g.push(p); else o.set(k, [p]);
  }
  return Array.from(o.values());
};
