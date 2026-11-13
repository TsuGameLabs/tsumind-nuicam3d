/**
 * ST5 (13/11/2026): KHỐI HỘP / LĂNG TRỤ cho lưới tam giác rời (x y z) + màu đỉnh - dùng chung cầu thang, nền móng (studio xem trước
 * và trò chơi ST5g). THUẦN. Mỗi mặt quay ra NGOÀI (tự lật theo tâm khối), nên dựng một mặt (FrontSide) vẫn đúng.
 */

export type Mau3 = readonly [number, number, number];

/** Hộp va chạm / đặt khối: tâm (x, y, z), nửa kích thước theo trục dọc (hx), đứng (hy), ngang (hz), xoay quanh trục đứng `goc` rad. */
export interface Hop { x: number; y: number; z: number; hx: number; hy: number; hz: number; goc: number }

/** Thêm một tam giác, lật nếu pháp tuyến hướng VÀO tâm `c`. */
const tg = (vt: number[], mau: number[], a: readonly number[], b: readonly number[], d: readonly number[], c: readonly number[], m: Mau3): void => {
  const ux = b[0] - a[0]; const uy = b[1] - a[1]; const uz = b[2] - a[2];
  const vx = d[0] - a[0]; const vy = d[1] - a[1]; const vz = d[2] - a[2];
  const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx;
  const gx = (a[0] + b[0] + d[0]) / 3 - c[0]; const gy = (a[1] + b[1] + d[1]) / 3 - c[1]; const gz = (a[2] + b[2] + d[2]) / 3 - c[2];
  const [p, q] = nx * gx + ny * gy + nz * gz < 0 ? [d, b] : [b, d];
  vt.push(a[0], a[1], a[2], p[0], p[1], p[2], q[0], q[1], q[2]);
  for (let i = 0; i < 3; i += 1) mau.push(m[0], m[1], m[2]);
};

/** Khối 8 đỉnh tổng quát: `d` = 4 đỉnh đáy + 4 đỉnh đỉnh (cùng thứ tự vòng). `boDay` = không vẽ mặt đáy (khuất dưới đất). */
export const khoi8 = (vt: number[], mau: number[], d: ReadonlyArray<readonly number[]>, m: Mau3, boDay = false): void => {
  const c = [0, 0, 0];
  for (const p of d) { c[0] += p[0] / 8; c[1] += p[1] / 8; c[2] += p[2] / 8; }
  const quad = (i: number, j: number, k: number, l: number) => { tg(vt, mau, d[i], d[j], d[k], c, m); tg(vt, mau, d[i], d[k], d[l], c, m); };
  quad(4, 5, 6, 7);
  if (!boDay) quad(0, 1, 2, 3);
  for (let i = 0; i < 4; i += 1) { const j = (i + 1) % 4; quad(i, j, j + 4, i + 4); }
};

/** Đỉnh của hộp (4 đáy + 4 đỉnh). */
export const dinhHop = (h: Hop): number[][] => {
  const c = Math.cos(h.goc); const s = Math.sin(h.goc);
  const ra: number[][] = [];
  for (const y of [h.y - h.hy, h.y + h.hy]) {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const lx = a * h.hx; const lz = b * h.hz;
      ra.push([h.x + lx * c - lz * s, y, h.z + lx * s + lz * c]);
    }
  }
  return ra;
};

export const veHop = (vt: number[], mau: number[], h: Hop, m: Mau3, boDay = false): void => khoi8(vt, mau, dinhHop(h), m, boDay);

/** Thanh tiết diện vuông cạnh `r` nối hai điểm 3D (tay vịn, dầm). */
export const veThanh = (vt: number[], mau: number[], a: readonly number[], b: readonly number[], r: number, m: Mau3): void => {
  const dx = b[0] - a[0]; const dy = b[1] - a[1]; const dz = b[2] - a[2];
  const l = Math.hypot(dx, dy, dz);
  if (l < 1e-4) return;
  // Hai trục vuông góc với thanh: ngang (trong mặt x / z) và trục còn lại.
  const lh = Math.hypot(dx, dz);
  const ux = lh > 1e-6 ? -dz / lh : 1; const uz = lh > 1e-6 ? dx / lh : 0;
  const vx = (dy * uz) / l; const vy = (dz * ux - dx * uz) / l; const vz = (-dy * ux) / l;
  const h = r / 2;
  const goc = (p: readonly number[], sa: number, sb: number) => [p[0] + (ux * sa + vx * sb) * h, p[1] + vy * sb * h, p[2] + (uz * sa + vz * sb) * h];
  const vong = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  khoi8(vt, mau, [...vong.map(([sa, sb]) => goc(a, sa, sb)), ...vong.map(([sa, sb]) => goc(b, sa, sb))], m);
};

/** Trụ tròn gần đúng `canh` cạnh, bán kính `r`, từ y0 lên y1 (cột gỗ / thân cây), `meo` = độ méo bán kính (0..0.3). */
export const veTru = (vt: number[], mau: number[], x: number, z: number, y0: number, y1: number, r: number, canh: number, m: Mau3, meo = 0): void => {
  const c = [x, (y0 + y1) / 2, z];
  const bk = (i: number) => r * (1 + meo * Math.sin(i * 2.3 + x * 0.7 + z * 1.3));
  for (let i = 0; i < canh; i += 1) {
    const a0 = (i / canh) * Math.PI * 2; const a1 = ((i + 1) / canh) * Math.PI * 2;
    const p0 = [x + Math.cos(a0) * bk(i), z + Math.sin(a0) * bk(i)]; const p1 = [x + Math.cos(a1) * bk(i + 1), z + Math.sin(a1) * bk(i + 1)];
    tg(vt, mau, [p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], c, m);
    tg(vt, mau, [p0[0], y0, p0[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], c, m);
    tg(vt, mau, [x, y1, z], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]], [x, y0, z], m);
  }
};

/** Băm tất định (0..1) theo tọa độ / chỉ số - nhiễu màu gạch, đá, ván. */
export const bam01 = (a: number, b: number, c = 0): number => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
export const nhan = (m: Mau3, k: number): Mau3 => [m[0] * k, m[1] * k, m[2] * k];
