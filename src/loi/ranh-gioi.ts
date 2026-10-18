/** RANH GIỚI xã trong toạ độ cảnh - phần THUẦN. Vòng đầu là vòng ngoài; các vòng sau (nếu có) là lỗ. */
export interface RanhGioi {
  trangThai: string;
  nguon: string;
  giayPhep: string;
  vong: Array<Array<[number, number]>>;
}

const trongVong = (v: Array<[number, number]>, x: number, z: number): boolean => {
  let trong = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [xi, zi] = v[i];
    const [xj, zj] = v[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) trong = !trong;
  }
  return trong;
};

/** Điểm (x, z) có nằm TRONG xã không (trong vòng ngoài và không nằm trong lỗ nào). */
export const trongXa = (r: RanhGioi, x: number, z: number): boolean =>
  r.vong.length > 0 && trongVong(r.vong[0], x, z) && !r.vong.slice(1).some((v) => trongVong(v, x, z));

/** Tâm hình học thô của vòng ngoài - điểm xuất phát dự phòng khi chưa có điểm tham quan nào. */
export const tamXa = (r: RanhGioi): [number, number] => {
  const v = r.vong[0] ?? [];
  const n = Math.max(1, v.length);
  return [v.reduce((a, p) => a + p[0], 0) / n, v.reduce((a, p) => a + p[1], 0) / n];
};

// ---- Đợt 4, Phase A6: cho TỰ ĐI ra ngoài ranh giới; đợt 8 P2 nới dải từ 100 m lên 200 m để có đủ 4 mức viền (50 / 100 / 150).
export const VUOT_RANH = 200;
export const SAT_RANH = 6;
export type VungRanh = 'trong' | 'cham' | 'ngoai' | 'vuot';

const kcDoan = (x: number, z: number, ax: number, az: number, bx: number, bz: number): number => {
  const [dx, dz] = [bx - ax, bz - az];
  const l = dx * dx + dz * dz;
  const t = l > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
  return Math.hypot(x - (ax + t * dx), z - (az + t * dz));
};

/** Khoảng cách (m) tới đường ranh giới gần nhất - không dấu. */
export const kcToiRanh = (r: RanhGioi, x: number, z: number): number => {
  let m = Infinity;
  for (const v of r.vong) {
    for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) m = Math.min(m, kcDoan(x, z, v[j][0], v[j][1], v[i][0], v[i][1]));
  }
  return m;
};

/** Trong xã / sát ranh (trong, cách mép <= SAT_RANH m) / ngoài xã trong dải 100 m / vượt quá dải cho phép. */
export const vungRanh = (r: RanhGioi, x: number, z: number): VungRanh => {
  const kc = kcToiRanh(r, x, z);
  if (trongXa(r, x, z)) return kc <= SAT_RANH ? 'cham' : 'trong';
  return kc <= VUOT_RANH ? 'ngoai' : 'vuot';
};

/** Điểm nằm trong VÙNG CHƠI (trong xã hoặc ngoài xã không quá 100 m). */
export const trongVungChoi = (r: RanhGioi, x: number, z: number): boolean => trongXa(r, x, z) || kcToiRanh(r, x, z) <= VUOT_RANH;
