/** MẢNH VỠ (đợt 8 P3) - vật lý thuần của một mảnh: trọng lực, nảy một lần (mất 65% vận tốc), trượt ma sát, hết tuổi thì tắt. */
export interface Manh { x: number; y: number; z: number; vx: number; vy: number; vz: number; quay: number; goc: number; song: number; nay: number }
export const taoManh = (): Manh => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, quay: 0, goc: 0, song: 0, nay: 0 });

export const buocManh = (a: Manh, dt: number, dat: number): void => {
  a.song -= dt;
  a.vy -= 9.8 * dt;
  a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
  a.goc += a.quay * dt;
  if (a.y <= dat + 0.015) {
    a.y = dat + 0.015;
    if (a.nay < 1 && a.vy < -1.5) { a.vy = -a.vy * 0.35; a.vx *= 0.5; a.vz *= 0.5; a.quay *= 0.5; a.nay += 1; }
    else { a.vy = 0; const ms = Math.max(0, 1 - dt * 6); a.vx *= ms; a.vz *= ms; a.quay *= ms; }
  }
};

/*
 * ---- VL1 (11/11/2026) MẢNH VỠ THEO LOẠI XE. Người dùng: mọi cú va đều bung ra cùng một nắm mảnh xám. Nay mỗi loại xe có bộ
 * mảnh riêng (xe hai bánh: gương, ốp nhựa, kính đèn; ô tô / xe khách: cản, kính, đèn, mảng tôn), SỐ mảnh và tốc độ bung theo
 * KHỐI LƯỢNG xe và xung lực cú va, trần `TRAN_MANH` mảnh, tự dọn sau `SONG_MANH` giây.
 */
export type LoaiManh = 'guong' | 'op-nhua' | 'kinh-den' | 'can' | 'kinh' | 'ton';
/** Màu + cỡ (hệ số so với mảnh gốc 9 x 3 x 7 cm) của từng loại mảnh. */
export const MANH: Record<LoaiManh, { mau: string; co: number }> = {
  guong: { mau: '#dfe8ee', co: 0.8 },
  'op-nhua': { mau: '#2b3034', co: 1.15 },
  'kinh-den': { mau: '#fff3c4', co: 0.7 },
  can: { mau: '#9aa3a8', co: 1.5 },
  kinh: { mau: '#cfe6f2', co: 1 },
  ton: { mau: '#b0392f', co: 1.3 },
};
/** Bộ mảnh của từng nhóm xe. */
export const MANH_HAI_BANH: readonly LoaiManh[] = ['guong', 'op-nhua', 'kinh-den'];
export const MANH_BON_BANH: readonly LoaiManh[] = ['can', 'kinh', 'kinh-den', 'ton'];
/** Trần số mảnh cùng lúc và tuổi thọ một mảnh (giây) - kế hoạch VL1 (d). */
export const TRAN_MANH = 60;
export const SONG_MANH = 30;

/** Khối lượng gần đúng từng nhóm xe (kg) - chỉ dùng cho xung lực mảnh vỡ. */
export const KHOI_LUONG_XE: Record<string, number> = {
  'di-bo': 80, 'xe-dap': 18, 'xe-dap-dien': 30, 'xe-may': 120, 'xe-may-dien': 110, 'o-to': 1600, 'xe-dien': 900, 'xe-khach': 3500,
};
export const khoiLuongXe = (pt: string): number => KHOI_LUONG_XE[pt] ?? 1200;

/**
 * Bộ mảnh + số mảnh + tốc độ bung của một cú va. `khoiLuong` kg (xe máy ~120, ô tô ~1500), `toc` m/giây lúc va.
 * Xe nặng + va nhanh = nhiều mảnh, bung xa hơn; nhưng không bao giờ quá `TRAN_MANH`. THUẦN.
 */
export const manhTheoXe = (haiBanh: boolean, khoiLuong: number, toc: number): { bo: readonly LoaiManh[]; so: number; toc: number } => {
  const xung = Math.max(0, khoiLuong * Math.abs(toc));
  const so = Math.max(4, Math.min(TRAN_MANH, Math.round(xung / 220)));
  return { bo: haiBanh ? MANH_HAI_BANH : MANH_BON_BANH, so, toc: Math.min(9, 1.4 + Math.abs(toc) * 0.45) };
};
