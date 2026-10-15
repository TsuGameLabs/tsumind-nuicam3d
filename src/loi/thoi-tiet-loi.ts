/**
 * THỜI TIẾT - phần THUẦN (đợt 4, Phase A7): loại bề mặt hạt mưa chạm, chỗ trũng đọng vũng nước, độ ướt, nắng gắt + mệt.
 */
import type { DiaHinh } from './dia-hinh';

export type BeMat = 'duong' | 'dat' | 'nuoc' | 'mai' | 'nguoi';
/** Màu tia nước theo bề mặt (sRGB): đường nhựa / bê tông tia trắng, đất tia đục, mái / người tia xanh nhạt. */
export const MAU_TIA: Record<BeMat, string> = { duong: '#e5edf5', dat: '#b8ab98', nuoc: '#cfe3f2', mai: '#dbeafe', nguoi: '#c7dcf2' };
/** Cỡ tia (m) và số tia theo bề mặt: mái / người văng TUNG TOÉ nhiều tia; đất ít tia, thấp. */
export const KIEU_TIA: Record<BeMat, { cao: number; xa: number; so: number }> = {
  duong: { cao: 0.12, xa: 0.16, so: 4 }, dat: { cao: 0.06, xa: 0.1, so: 3 }, nuoc: { cao: 0.08, xa: 0.06, so: 2 },
  mai: { cao: 0.18, xa: 0.24, so: 5 }, nguoi: { cao: 0.16, xa: 0.22, so: 5 },
};

/** Độ ướt mặt đất 0..1: mưa thì ướt dần trong 60 giây, tạnh thì khô dần trong 120 giây. */
export const buocUot = (uot: number, mua: boolean, dt: number): number =>
  Math.max(0, Math.min(1, uot + (mua ? dt / 60 : -dt / 120)));

export interface VungNuoc { x: number; z: number; r: number }

/**
 * Chỗ TRŨNG đọng nước khi mưa, tìm trên lưới DEM: ô thấp hơn cả 8 ô quanh nó ít nhất `sau` mét. Thêm vũng trên mặt đường (lề đường
 * hay đọng nước) đặt tất định theo quãng đi. `trong(x, z)` lọc vùng chơi. Kết quả tất định, tối đa `toiDa` vũng.
 */
export const timVungNuoc = (
  d: DiaHinh, trong: (x: number, z: number) => boolean,
  duong: Array<{ rong: number; diem: Array<[number, number]> }>, toiDa = 700, sau = 0.25,
): VungNuoc[] => {
  const ra: VungNuoc[] = [];
  const { cot, hang, buoc, x0, z0, cao } = d;
  for (let r = 1; r < hang - 1 && ra.length < toiDa / 2; r += 1) {
    for (let c = 1; c < cot - 1; c += 1) {
      const h = cao[r * cot + c];
      let thap = true;
      for (let dr = -1; dr <= 1 && thap; dr += 1) for (let dc = -1; dc <= 1; dc += 1) if ((dr || dc) && cao[(r + dr) * cot + c + dc] - h < sau) { thap = false; break; }
      if (!thap) continue;
      const [x, z] = [x0 + c * buoc, z0 + r * buoc];
      if (trong(x, z)) ra.push({ x, z, r: 1.6 + ((c * 7 + r * 13) % 10) * 0.12 });
    }
  }
  // Vũng trên đường: mỗi ~70 m một vũng ở 35% bề rộng tính từ tim, bên trái / phải xen kẽ.
  let quang = 0;
  let k = 0;
  for (const dg of duong) {
    for (let i = 1; i < dg.diem.length && ra.length < toiDa; i += 1) {
      const [a, b] = [dg.diem[i - 1], dg.diem[i]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-6) continue;
      for (let s = (70 - quang % 70) % 70; s < l; s += 70) {
        const t = s / l;
        const ben = k % 2 ? 1 : -1;
        k += 1;
        const [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
        const x = a[0] + (b[0] - a[0]) * t + nx * dg.rong * 0.35 * ben;
        const z = a[1] + (b[1] - a[1]) * t + nz * dg.rong * 0.35 * ben;
        if (trong(x, z)) ra.push({ x, z, r: 0.7 + (k % 5) * 0.18 });
      }
      quang += l;
    }
  }
  return ra.slice(0, toiDa);
};

// ---- Nắng gắt: phơi nắng lâu thì đổ mồ hôi, đứng yên thì có cử chỉ mệt; vào bóng mát thì hồi.
export const NGUONG_MO_HOI = 20;
export const NGUONG_MET = 40;
export const CU_CHI_MET = ['lau-mo-hoi', 'tho-doc', 'nhin-quanh'] as const;
export type CuChiMet = (typeof CU_CHI_MET)[number];
/** Giây phơi nắng tích luỹ: tăng khi ngoài nắng gắt, giảm gấp ba khi trong bóng mát / không nắng gắt; trần 120. */
export const buocPhoiNang = (giay: number, nangGat: boolean, trongBong: boolean, dt: number): number =>
  Math.max(0, Math.min(120, giay + (nangGat && !trongBong ? dt : -3 * dt)));
/** Cử chỉ mệt kế tiếp (luân phiên tất định) khi đứng yên đủ lâu dưới nắng. */
export const cuChiMet = (lan: number): CuChiMet => CU_CHI_MET[lan % CU_CHI_MET.length];
