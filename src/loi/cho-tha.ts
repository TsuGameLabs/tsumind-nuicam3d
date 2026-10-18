/**
 * CHỖ THẢ NHÂN VẬT (đợt 8 P2, Y15 + Y18) - phần THUẦN.
 * - Ra ngoài ranh giới chỉ bằng TỰ ĐI: mọi lượt dịch chuyển (bản đồ, địa danh, vị trí đã lưu) tới điểm ngoài xã được KẸP về điểm
 *   ranh giới gần nhất, lùi vào trong vài mét.
 * - Không thả vào trong nhà: điểm có mặt trên cùng cao hơn đất quá ngưỡng (mái, sàn tầng) thì dò vòng xoắn ra ngoài tới chỗ trống.
 * - Viền cảnh báo 4 mức theo khoảng cách RA NGOÀI ranh giới: <= 50 m im; 51-100 m xanh dương; 101-150 m vàng; >= 151 m đỏ.
 */
import { kcToiRanh, trongXa, type RanhGioi } from './ranh-gioi';

export type MucVien = 0 | 1 | 2 | 3;
export const MOC_VIEN = [50, 100, 150] as const;

/** Mức viền theo khoảng cách ra ngoài ranh giới (m); trong xã truyền 0. */
export const mucVien = (kcNgoai: number): MucVien => (kcNgoai <= MOC_VIEN[0] ? 0 : kcNgoai <= MOC_VIEN[1] ? 1 : kcNgoai <= MOC_VIEN[2] ? 2 : 3);

/** Chữ cảnh báo nhấp nháy chỉ từ mức vàng (>= 101 m). */
export const coChuCanhBao = (m: MucVien): boolean => m >= 2;

/** Mức viền tại (x, z). */
export const mucVienTai = (r: RanhGioi, x: number, z: number): MucVien => (trongXa(r, x, z) ? 0 : mucVien(kcToiRanh(r, x, z)));

/** Điểm gần nhất trên đường ranh giới (mọi vòng) tới (x, z). */
export const diemRanhGanNhat = (r: RanhGioi, x: number, z: number): [number, number] => {
  let best: [number, number] = [x, z];
  let m = Infinity;
  for (const v of r.vong) {
    for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
      const [ax, az] = v[j];
      const [dx, dz] = [v[i][0] - ax, v[i][1] - az];
      const l = dx * dx + dz * dz;
      const t = l > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
      const [px, pz] = [ax + t * dx, az + t * dz];
      const k = Math.hypot(x - px, z - pz);
      if (k < m) { m = k; best = [px, pz]; }
    }
  }
  return best;
};

/**
 * Kẹp (x, z) vào trong xã: điểm trong xã giữ nguyên; ngoài xã -> điểm ranh giới gần nhất, lùi vào trong `vao` mét (theo hướng
 * từ điểm gốc tới ranh, rồi thử thêm các hướng quanh nếu chỗ đó vẫn rơi ra ngoài vì ranh giới gãy khúc).
 */
export const kepVaoXa = (r: RanhGioi, x: number, z: number, vao = 4): [number, number] => {
  if (r.vong.length === 0 || trongXa(r, x, z)) return [x, z];
  const [px, pz] = diemRanhGanNhat(r, x, z);
  const l = Math.hypot(px - x, pz - z) || 1;
  const [hx, hz] = [(px - x) / l, (pz - z) / l];
  for (const k of [vao, vao / 2, vao * 2, 1]) {
    if (trongXa(r, px + hx * k, pz + hz * k)) return [px + hx * k, pz + hz * k];
  }
  for (let a = 0; a < 16; a += 1) {
    const g = (a / 16) * Math.PI * 2;
    const q: [number, number] = [px + Math.cos(g) * vao, pz + Math.sin(g) * vao];
    if (trongXa(r, q[0], q[1])) return q;
  }
  return [px, pz];
};

/**
 * Dò vòng xoắn quanh (x, z) tìm chỗ KHÔNG bị chặn (`biChan` = trong nhà / trên mái). Bước `buoc` m, tối đa `toiDa` m; mỗi vòng thử
 * 8 + vòng * 4 hướng. Không thấy thì trả điểm gốc.
 */
export const timChoTrong = (x: number, z: number, biChan: (x: number, z: number) => boolean, hopLe: (x: number, z: number) => boolean = () => true, buoc = 2, toiDa = 60): [number, number] => {
  if (!biChan(x, z) && hopLe(x, z)) return [x, z];
  for (let rk = buoc; rk <= toiDa; rk += buoc) {
    const n = 8 + Math.round(rk / buoc) * 4;
    for (let i = 0; i < n; i += 1) {
      const g = (i / n) * Math.PI * 2;
      const [qx, qz] = [x + Math.cos(g) * rk, z + Math.sin(g) * rk];
      if (hopLe(qx, qz) && !biChan(qx, qz)) return [qx, qz];
    }
  }
  return [x, z];
};

/** Ngưỡng: mặt trên cùng cao hơn đất bao nhiêu mét thì coi là mái / sàn nhà (sân công trình, bậc, bó vỉa thấp hơn). */
export const NGUONG_TRONG_NHA = 1.4;
/** Khoảng trống tối thiểu quanh chỗ thả (m). */
export const KHOANG_TRONG = 1;

/** Chỗ thả hoàn chỉnh: kẹp vào xã rồi né nhà. */
export const choTha = (r: RanhGioi, x: number, z: number, matTren: (x: number, z: number) => number, dat: (x: number, z: number) => number): [number, number] => {
  const [kx, kz] = kepVaoXa(r, x, z);
  // Dò tâm + 4 điểm quanh cách `KHOANG_TRONG` m: thân người có bề ngang - chỉ dò tâm thì có thể đứng sát mép, vai lọt vào tường.
  const vuong = (a: number, b: number) => matTren(a, b) - dat(a, b) > NGUONG_TRONG_NHA;
  const biChan = (a: number, b: number) => vuong(a, b) || vuong(a + KHOANG_TRONG, b) || vuong(a - KHOANG_TRONG, b) || vuong(a, b + KHOANG_TRONG) || vuong(a, b - KHOANG_TRONG);
  return timChoTrong(kx, kz, biChan, (a, b) => r.vong.length === 0 || trongXa(r, a, b));
};
