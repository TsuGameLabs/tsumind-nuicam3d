/**
 * SƯƠNG NGOÀI XÃ theo KHOẢNG CÁCH TỚI RANH XÃ - THUẦN (kế hoạch U, 22/10/2026 - người dùng: "từ ranh giới xã Núi Cấm ra càng xa thì sương
 * càng dày, làm nổi bật xã"). Không theo khoảng cách camera: trong xã luôn nét 100%, ngoài ranh mờ dần theo mét cách ranh. Kết quả là lưới
 * hệ số 0..255 phủ một hộp (vành đai) - GPU đọc như ảnh, nội suy song tuyến (`src/ban-do/suong-xa.ts`).
 */
type D = readonly [number, number];
export interface HopXa { x0: number; z0: number; x1: number; z1: number }

/** Hệ số sương ở `d` mét ngoài ranh (0 = trong / trên ranh): ~60% ở 1,5 km, ~88% ở 4 km, tiệm cận 95%. */
export const heSoSuong = (d: number): number => (d <= 0 ? 0 : 0.95 * (1 - Math.exp(-d / 1500)));

const trong = (x: number, z: number, v: readonly D[]): boolean => {
  let t = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [xi, zi] = v[i]; const [xj, zj] = v[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) t = !t;
  }
  return t;
};
/** Khoảng cách (m) từ (x, z) tới ranh `v` - 0 nếu trong đa giác. */
export const khoangCachRanh = (x: number, z: number, v: readonly D[]): number => {
  if (trong(x, z, v)) return 0;
  let m = Infinity;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [ax, az] = v[j]; const [bx, bz] = v[i];
    const dx = bx - ax; const dz = bz - az; const l = dx * dx + dz * dz;
    const k = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
    const h = (x - ax - k * dx) ** 2 + (z - az - k * dz) ** 2;
    if (h < m) m = h;
  }
  return Math.sqrt(m);
};

/**
 * Lưới `cot` x `hang` hệ số sương (0..255, hàng BẮC -> NAM, cột TÂY -> ĐÔNG, giá trị tại TÂM ô) trên hộp `hop`. Ranh `v` tọa độ cảnh.
 */
export const luoiSuongXa = (v: readonly D[], hop: HopXa, cot: number, hang: number, ham: (d: number) => number = heSoSuong): Uint8Array => {
  const ra = new Uint8Array(cot * hang);
  const bx = (hop.x1 - hop.x0) / cot; const bz = (hop.z1 - hop.z0) / hang;
  for (let r = 0; r < hang; r += 1) {
    const z = hop.z0 + (r + 0.5) * bz;
    for (let c = 0; c < cot; c += 1) ra[r * cot + c] = Math.round(Math.max(0, Math.min(1, ham(khoangCachRanh(hop.x0 + (c + 0.5) * bx, z, v)))) * 255);
  }
  return ra;
};
