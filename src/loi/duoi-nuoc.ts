/**
 * DƯỚI NƯỚC + RÁC (đợt 3 ngày 14/10/2026, Phase 8) - phần THUẦN.
 *  - Cá: các LOÀI cá nước ngọt quen ở An Giang. Mỗi hồ một đàn hỗn hợp; Hồ Thủy Liêm (đỉnh núi) chủ yếu CÁ CHÉP to nhỏ khác nhau.
 *    Cá lóc đi thành ĐÀN: một con mẹ dẫn, đàn cá con bơi bám sau.
 *  - Đá đáy: rải trong đa giác hồ, cỡ 0,3-1,8 m.
 *  - Rác: giấy, bọc ni lông, lon rải thưa trên đất; thùng rác đặt dọc mép ngoài vỉa hè mỗi `CACH_THUNG` mét.
 * Tất định theo tọa độ / chỉ số.
 */
export type LoaiCa = 'chep' | 'ro-phi' | 'loc' | 'loc-con' | 'tra' | 'me';
export const CA: Record<LoaiCa, { ten: string; dai: [number, number]; mau: string; soc?: string; toc: number }> = {
  chep: { ten: 'Cá chép', dai: [0.25, 0.7], mau: '#d7902f', soc: '#b5651d', toc: 0.6 },
  'ro-phi': { ten: 'Cá rô phi', dai: [0.18, 0.32], mau: '#6f7a80', soc: '#3f474c', toc: 0.8 },
  loc: { ten: 'Cá lóc', dai: [0.5, 0.75], mau: '#3a4030', soc: '#20251b', toc: 0.7 },
  'loc-con': { ten: 'Cá lóc con', dai: [0.05, 0.08], mau: '#c2462d', toc: 1.1 },
  tra: { ten: 'Cá tra', dai: [0.45, 0.8], mau: '#9aa3a8', toc: 0.65 },
  me: { ten: 'Cá mè', dai: [0.3, 0.55], mau: '#b9c0c4', toc: 0.7 },
};

const bam = (a: number, b: number): number => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export const trongDaGiac = (x: number, z: number, vong: ReadonlyArray<readonly [number, number]>): boolean => {
  let c = false;
  for (let i = 0, j = vong.length - 1; i < vong.length; j = i, i += 1) {
    const [xi, zi] = vong[i];
    const [xj, zj] = vong[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};
export const dienTich = (vong: ReadonlyArray<readonly [number, number]>): number => {
  let s = 0;
  for (let i = 0, j = vong.length - 1; i < vong.length; j = i, i += 1) s += vong[j][0] * vong[i][1] - vong[i][0] * vong[j][1];
  return Math.abs(s) / 2;
};

export interface Ca { loai: LoaiCa; dai: number; /** Chỉ số con đầu đàn (cá lóc con bám theo mẹ) hoặc -1. */ theo: number; pha: number }
/**
 * Đàn cá của một hồ: số cá theo diện tích (tối đa `toiDa`). `thuyLiem` = Hồ Thủy Liêm: 85% cá chép, cỡ trải rộng. THUẦN.
 */
export const dungDanCa = (ma: number, dienTichHo: number, thuyLiem: boolean, toiDa = 70): Ca[] => {
  const so = Math.min(toiDa, Math.max(6, Math.round(Math.sqrt(dienTichHo) * (thuyLiem ? 0.9 : 0.35))));
  const ds: Ca[] = [];
  let k = 0;
  while (ds.length < so) {
    const r = bam(ma, k);
    const loai: LoaiCa = thuyLiem ? (r < 0.85 ? 'chep' : r < 0.95 ? 'ro-phi' : 'me') : (r < 0.3 ? 'ro-phi' : r < 0.5 ? 'chep' : r < 0.62 ? 'loc' : r < 0.8 ? 'tra' : 'me');
    const [a, b] = CA[loai].dai;
    ds.push({ loai, dai: a + (b - a) * bam(k, ma + 9), theo: -1, pha: bam(ma + 3, k) * Math.PI * 2 });
    // Cá lóc mẹ dẫn một đàn 8-14 con.
    if (loai === 'loc') {
      const me = ds.length - 1;
      const con = 8 + Math.floor(bam(ma, k + 77) * 7);
      for (let c = 0; c < con && ds.length < toiDa; c += 1) ds.push({ loai: 'loc-con', dai: 0.05 + 0.03 * bam(c, k), theo: me, pha: bam(c, ma) * Math.PI * 2 });
    }
    k += 1;
  }
  return ds;
};

/**
 * Vị trí con cá thứ `i` lúc `t`: cá đầu đàn bơi theo một đường cong kín (Lissajous) quanh tâm hồ, bán kính co theo cỡ hồ; cá con bám
 * sau mẹ một quãng nhỏ, lượn quanh. Trả (x, z) + hướng. THUẦN.
 */
export const viTriCa = (c: Ca, me: { x: number; z: number } | null, tam: { x: number; z: number }, banKinh: number, t: number, i: number): { x: number; z: number; huong: number } => {
  if (me) {
    const g = t * 1.4 + c.pha;
    return { x: me.x + Math.cos(g) * 0.5 + Math.cos(i) * 0.3, z: me.z + Math.sin(g * 1.3) * 0.5 + Math.sin(i) * 0.3, huong: g };
  }
  const tl = CA[c.loai].toc * 0.05;
  const g = t * tl + c.pha;
  const r = banKinh * (0.25 + 0.55 * ((i * 0.618) % 1));
  const x = tam.x + Math.cos(g) * r;
  const z = tam.z + Math.sin(g * 1.7 + i) * r * 0.8;
  // Hướng = đạo hàm của quỹ đạo.
  const dx = -Math.sin(g) * r * tl;
  const dz = Math.cos(g * 1.7 + i) * 1.7 * r * 0.8 * tl;
  return { x, z, huong: Math.atan2(-dx, -dz) };
};

/** Đá đáy hồ: các điểm trong đa giác, mật độ theo diện tích (tối đa `toiDa`), cỡ 0,3-1,8 m (ít đá to, nhiều đá nhỏ). THUẦN. */
export const rDaDay = (ma: number, vong: ReadonlyArray<readonly [number, number]>, toiDa = 140): Array<{ x: number; z: number; co: number; xoay: number }> => {
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, z] of vong) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const so = Math.min(toiDa, Math.round(dienTich(vong) / 60));
  const ra: Array<{ x: number; z: number; co: number; xoay: number }> = [];
  for (let k = 0; ra.length < so && k < so * 6; k += 1) {
    const x = x0 + (x1 - x0) * bam(ma, k);
    const z = z0 + (z1 - z0) * bam(k, ma);
    if (!trongDaGiac(x, z, vong)) continue;
    const r = bam(ma + k, 5);
    ra.push({ x, z, co: 0.3 + 1.5 * r * r * r, xoay: r * 6.28 });
  }
  return ra;
};

export const CACH_THUNG = 60;
export type LoaiRac = 'giay' | 'bao-ni-lon' | 'lon';
/** Rác rải thưa quanh (tx, tz) trong bán kính r: ~1 mẩu / 180 m2 ngoài đường, tránh chỗ cấm. THUẦN. */
export const raiRac = (tx: number, tz: number, r: number, cam: (x: number, z: number) => boolean, toiDa = 160): Array<{ x: number; z: number; loai: LoaiRac; xoay: number }> => {
  const b = 13;
  const ra: Array<{ x: number; z: number; loai: LoaiRac; xoay: number }> = [];
  for (let i = Math.floor((tx - r) / b); i <= Math.ceil((tx + r) / b) && ra.length < toiDa; i += 1) {
    for (let j = Math.floor((tz - r) / b); j <= Math.ceil((tz + r) / b) && ra.length < toiDa; j += 1) {
      if (bam(i, j) > 0.55) continue;
      const x = (i + bam(j, i)) * b;
      const z = (j + bam(i + 1, j)) * b;
      if ((x - tx) ** 2 + (z - tz) ** 2 > r * r || cam(x, z)) continue;
      const q = bam(i + 2, j + 2);
      ra.push({ x, z, loai: q < 0.5 ? 'giay' : q < 0.85 ? 'bao-ni-lon' : 'lon', xoay: q * 6.28 });
    }
  }
  return ra;
};

/** Thùng rác dọc mép NGOÀI vỉa hè của các đường có hè, mỗi `CACH_THUNG` mét, hai bên so le. THUẦN. */
export const datThungRac = (ds: ReadonlyArray<{ rong: number; viaHe?: number; diem: Array<[number, number]> }>): Array<{ x: number; z: number; huong: number }> => {
  const ra: Array<{ x: number; z: number; huong: number }> = [];
  for (const d of ds) {
    const via = d.viaHe ?? 0;
    if (!via) continue;
    let du = CACH_THUNG / 2;
    let ben = 1;
    for (let i = 0; i < d.diem.length - 1; i += 1) {
      const [x0, z0] = d.diem[i];
      const [x1, z1] = d.diem[i + 1];
      const L = Math.hypot(x1 - x0, z1 - z0);
      if (L < 1e-6) continue;
      const [tx, tz] = [(x1 - x0) / L, (z1 - z0) / L];
      const [nx, nz] = [-tz, tx];
      const o = d.rong / 2 + via - 0.45;
      // `du` = quãng còn phải đi (tính từ đầu đoạn này) tới thùng kế tiếp.
      let s = du;
      for (; s < L; s += CACH_THUNG) {
        ra.push({ x: x0 + tx * s + nx * o * ben, z: z0 + tz * s + nz * o * ben, huong: Math.atan2(nx * ben, nz * ben) });
        ben = -ben;
      }
      du = s - L;
    }
  }
  return ra;
};
