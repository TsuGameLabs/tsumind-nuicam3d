/**
 * LƯỚI ĐỘ CAO của xã (sinh bởi `tools/geo/dung-dia-hinh.mjs`) - phần THUẦN, không three.js, không DOM: dùng chung cho
 * dựng lưới hiển thị, vật lý và test.
 *
 * Toạ độ CẢNH: 1 đơn vị = 1 mét, gốc tại tâm xã, X = đông, Z = NAM, Y = độ cao. Hàng 0 của lưới là mép BẮC (z nhỏ nhất).
 */
export interface MoTaDiaHinh {
  cot: number;
  hang: number;
  /** Bước lưới (mét). */
  buoc: number;
  /** Góc TÂY-BẮC của lưới trong cảnh. */
  x0: number;
  z0: number;
  caoMin: number;
  caoMax: number;
  nguon: string;
  /** Gốc cảnh (0, 0) trong UTM 48N - để đổi kinh/vĩ độ từ máy chủ về toạ độ cảnh. */
  gocUtm: { e: number; n: number; epsg: number };
}

export interface DiaHinh extends MoTaDiaHinh {
  /** Độ cao (mét), theo hàng từ bắc xuống nam. */
  cao: Float32Array;
  rong: number;
  dai: number;
}

export const taoDiaHinh = (mt: MoTaDiaHinh, tho: Int16Array): DiaHinh => {
  if (tho.length !== mt.cot * mt.hang) throw new Error(`Lưới độ cao lệch kích thước: ${tho.length} != ${mt.cot}x${mt.hang}`);
  const cao = new Float32Array(tho.length);
  for (let i = 0; i < tho.length; i += 1) cao[i] = tho[i] / 10;
  return { ...mt, cao, rong: (mt.cot - 1) * mt.buoc, dai: (mt.hang - 1) * mt.buoc };
};

/** Độ cao tại (x, z) của cảnh, nội suy song tuyến tính; ngoài lưới thì kẹp vào mép. */
export const caoTai = (d: DiaHinh, x: number, z: number): number => {
  const fx = Math.min(d.cot - 1, Math.max(0, (x - d.x0) / d.buoc));
  const fz = Math.min(d.hang - 1, Math.max(0, (z - d.z0) / d.buoc));
  const ix = Math.min(d.cot - 2, Math.floor(fx));
  const iz = Math.min(d.hang - 2, Math.floor(fz));
  const tx = fx - ix;
  const tz = fz - iz;
  const g = (c: number, r: number) => d.cao[r * d.cot + c];
  return (g(ix, iz) * (1 - tx) + g(ix + 1, iz) * tx) * (1 - tz) + (g(ix, iz + 1) * (1 - tx) + g(ix + 1, iz + 1) * tx) * tz;
};

/** Độ dốc (độ) tại một điểm - từ chênh cao trên một bước lưới. */
export const docTai = (d: DiaHinh, x: number, z: number): number => {
  const b = d.buoc;
  const dx = (caoTai(d, x + b, z) - caoTai(d, x - b, z)) / (2 * b);
  const dz = (caoTai(d, x, z + b) - caoTai(d, x, z - b)) / (2 * b);
  return (Math.atan(Math.hypot(dx, dz)) * 180) / Math.PI;
};

/**
 * Ma trận độ cao theo đúng hình dạng Rapier đòi cho `ColliderDesc.heightfield(nrows, ncols, heights, scale)`:
 * (nrows+1) x (ncols+1), lưu THEO CỘT, hàng = trục Z, cột = trục X. `nrows = hang - 1`, `ncols = cot - 1`.
 */
export const maTranRapier = (d: DiaHinh): Float32Array => {
  const ra = new Float32Array(d.cot * d.hang);
  for (let c = 0; c < d.cot; c += 1) for (let r = 0; r < d.hang; r += 1) ra[r + c * d.hang] = d.cao[r * d.cot + c];
  return ra;
};
