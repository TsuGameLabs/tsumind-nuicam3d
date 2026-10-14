/**
 * QUÁN NƯỚC + CHỢ (đợt 3 ngày 14/10/2026, Phase 11) - phần THUẦN: vị trí bàn ghế / sạp hàng trong hệ của từng quán, chợ, và lịch đi
 * của "khách đến" (người lái xe ghé quán): đi bộ từ chỗ đậu xe tới ghế (4 giây), ngồi uống, đi về xe (4 giây).
 * Hướng quy ước như nhà mẫu: mặt tiền hướng (-sin h, -cos h); bên phải (cos h, -sin h).
 */
export interface Diem { x: number; z: number }
export interface Ghe extends Diem { huong: number }

/** Hai bàn + tám ghế trước một quán sâu `sau` mét (cách mặt tiền 2,2 m). */
export const banGheQuan = (q: { x: number; z: number; huong: number; sau: number }): { ban: Diem[]; ghe: Ghe[]; cua: Diem } => {
  const [fx, fz] = [-Math.sin(q.huong), -Math.cos(q.huong)];
  const [rx, rz] = [Math.cos(q.huong), -Math.sin(q.huong)];
  const diem = (truoc: number, phai: number): Diem => ({ x: q.x + fx * (q.sau / 2 + truoc) + rx * phai, z: q.z + fz * (q.sau / 2 + truoc) + rz * phai });
  const ban = [diem(2.2, -1.3), diem(2.2, 1.3)];
  const ghe: Ghe[] = [];
  for (const b of ban) {
    for (const [dt, dp] of [[0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]] as const) {
      const g = { x: b.x + fx * dt + rx * dp, z: b.z + fz * dt + rz * dp };
      // Ghế quay mặt vào bàn.
      ghe.push({ ...g, huong: Math.atan2(b.x - g.x, b.z - g.z) });
    }
  }
  return { ban, ghe, cua: diem(0.4, 0) };
};

/** Sáu sạp hàng của một chợ, hai dãy quay mặt vào lối đi giữa. */
export const sapCho = (c: Diem, huong = 0): Ghe[] => {
  const [fx, fz] = [-Math.sin(huong), -Math.cos(huong)];
  const [rx, rz] = [Math.cos(huong), -Math.sin(huong)];
  const ra: Ghe[] = [];
  for (const ben of [-1, 1]) {
    for (let k = -1; k <= 1; k += 1) {
      const x = c.x + rx * ben * 3.2 + fx * k * 3.4;
      const z = c.z + rz * ben * 3.2 + fz * k * 3.4;
      // Mặt sạp hướng vào lối đi giữa (người bán đứng phía ngoài).
      ra.push({ x, z, huong: Math.atan2(-rx * ben, -rz * ben) });
    }
  }
  return ra;
};

export const DI_VAO = 4;
export const THOI_GIAN_GHE = 30;
/**
 * Khách đến từ xe: lúc `t` (giây kể từ khi xe đậu) đứng ở đâu, đang làm gì. 0-4 giây đi xe -> ghế, tới 26 giây ngồi, 26-30 về xe.
 * THUẦN.
 */
export const lichKhach = (t: number, xe: Diem, ghe: Ghe): { x: number; z: number; huong: number; tt: 'di' | 'ngoi' | 'het' } => {
  if (t >= THOI_GIAN_GHE) return { ...xe, huong: 0, tt: 'het' };
  const toi = Math.atan2(ghe.x - xe.x, ghe.z - xe.z);
  if (t < DI_VAO) { const f = t / DI_VAO; return { x: xe.x + (ghe.x - xe.x) * f, z: xe.z + (ghe.z - xe.z) * f, huong: toi, tt: 'di' }; }
  const ve = THOI_GIAN_GHE - DI_VAO;
  if (t < ve) return { x: ghe.x, z: ghe.z, huong: ghe.huong, tt: 'ngoi' };
  const f = (t - ve) / DI_VAO;
  return { x: ghe.x + (xe.x - ghe.x) * f, z: ghe.z + (xe.z - ghe.z) * f, huong: toi + Math.PI, tt: 'di' };
};

/** Người phục vụ: đi qua lại cửa quán <-> bàn trong chu kỳ 14 giây (dừng ở bàn 3 giây đặt ly). THUẦN. */
export const lichPhucVu = (t: number, cua: Diem, ban: Diem): { x: number; z: number; huong: number; tt: 'di' | 'dung' } => {
  const c = ((t % 14) + 14) % 14;
  const di = Math.atan2(ban.x - cua.x, ban.z - cua.z);
  if (c < 4) { const f = c / 4; return { x: cua.x + (ban.x - cua.x) * f * 0.8, z: cua.z + (ban.z - cua.z) * f * 0.8, huong: di, tt: 'di' }; }
  if (c < 7) return { x: cua.x + (ban.x - cua.x) * 0.8, z: cua.z + (ban.z - cua.z) * 0.8, huong: di, tt: 'dung' };
  if (c < 11) { const f = 1 - (c - 7) / 4; return { x: cua.x + (ban.x - cua.x) * f * 0.8, z: cua.z + (ban.z - cua.z) * f * 0.8, huong: di + Math.PI, tt: 'di' }; }
  return { x: cua.x, z: cua.z, huong: di, tt: 'dung' };
};
