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
