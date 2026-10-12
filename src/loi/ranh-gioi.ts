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
