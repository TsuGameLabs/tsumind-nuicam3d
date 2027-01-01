/** RANH GIỚI xã trong tọa độ cảnh - phần THUẦN. Vòng đầu là vòng ngoài; các vòng sau (nếu có) là lỗ. */
export interface RanhGioi {
  trangThai: string;
  nguon: string;
  giayPhep: string;
  vong: Array<Array<[number, number]>>;
}

/**
 * Chỉ mục DẢI NGANG của một vòng (01/01/2027, phiếu LO-0130): chia chiều z thành các dải, mỗi dải chỉ giữ cạnh cắt qua nó. Lúc dựng
 * thế giới có khoảng 190 nghìn ô hỏi "trong xã không"; dò hết mọi cạnh mỗi lần là khối chiếm luồng chính lâu nhất khi tải.
 * Cùng công thức với cách dò hết nên kết quả trùng từng điểm. Vòng coi như BẤT BIẾN sau lần hỏi đầu.
 */
interface ChiMucVong { z0: number; z1: number; buoc: number; dau: Int32Array; canh: Float64Array }
const SO_DAI = 256;
const chiMuc = new WeakMap<Array<[number, number]>, ChiMucVong>();

const lapChiMuc = (v: Array<[number, number]>): ChiMucVong => {
  let z0 = Infinity; let z1 = -Infinity;
  for (const p of v) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  const buoc = (z1 - z0) / SO_DAI || 1;
  const dai: number[][] = Array.from({ length: SO_DAI }, () => []);
  const daiCua = (z: number) => Math.max(0, Math.min(SO_DAI - 1, Math.floor((z - z0) / buoc)));
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [xi, zi] = v[i];
    const [xj, zj] = v[j];
    if (zi === zj) continue; // cạnh nằm ngang không bao giờ cắt tia
    const cuoi = daiCua(Math.max(zi, zj));
    for (let k = daiCua(Math.min(zi, zj)); k <= cuoi; k += 1) dai[k].push(xi, zi, xj, zj);
  }
  const dau = new Int32Array(SO_DAI + 1);
  dai.forEach((d, k) => { dau[k + 1] = dau[k] + d.length; });
  const canh = new Float64Array(dau[SO_DAI]);
  dai.forEach((d, k) => canh.set(d, dau[k]));
  return { z0, z1, buoc, dau, canh };
};

const trongVong = (v: Array<[number, number]>, x: number, z: number): boolean => {
  let m = chiMuc.get(v);
  if (!m) { m = lapChiMuc(v); chiMuc.set(v, m); }
  if (!(z >= m.z0 && z <= m.z1)) return false;
  const k = Math.min(SO_DAI - 1, Math.floor((z - m.z0) / m.buoc));
  const { canh } = m;
  const cuoi = m.dau[k + 1];
  let trong = false;
  for (let i = m.dau[k]; i < cuoi; i += 4) {
    const xi = canh[i]; const zi = canh[i + 1]; const xj = canh[i + 2]; const zj = canh[i + 3];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) trong = !trong;
  }
  return trong;
};

/** Điểm (x, z) có nằm TRONG xã không (trong vòng ngoài và không nằm trong lỗ nào). */
export const trongXa = (r: RanhGioi, x: number, z: number): boolean => {
  if (r.vong.length === 0 || !trongVong(r.vong[0], x, z)) return false;
  for (let i = 1; i < r.vong.length; i += 1) if (trongVong(r.vong[i], x, z)) return false;
  return true;
};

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
