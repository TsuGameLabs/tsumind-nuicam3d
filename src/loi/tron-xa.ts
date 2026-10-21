/**
 * KHUNG CHỨA TRÒN XÃ - THUẦN (kế hoạch T1, 22/10/2026 - người dùng: "bấm nút xoay thì bản đồ tự thu nhỏ để xoay góc nào ranh xã Núi Cấm
 * cũng không mất góc"). Đường tròn ngoại tiếp ranh xã (tâm = tâm hộp bao, bán kính = đỉnh xa nhất) lọt khung ở MỌI góc xoay -> xoay bao
 * nhiêu ranh cũng không ra khỏi khung.
 */
import { vetNhin, type ThongSoMay, type VetNhin } from './gioi-han-nhin';

export interface Tron { x: number; z: number; r: number }

/** Đường tròn chứa trọn vòng ranh (tọa độ phẳng bất kỳ, cùng đơn vị). Vòng rỗng -> null. */
export const tronBao = (vong: ReadonlyArray<readonly [number, number]>): Tron | null => {
  if (!vong.length) return null;
  let x0 = Infinity; let z0 = Infinity; let x1 = -Infinity; let z1 = -Infinity;
  for (const [x, z] of vong) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const x = (x0 + x1) / 2; const z = (z0 + z1) / 2;
  let r = 0;
  for (const [a, b] of vong) r = Math.max(r, Math.hypot(a - x, b - z));
  return { x, z, r };
};

/** Chu vi xích đạo (mét) - như `src/loi/nhung.ts`. */
const CHU_VI = 40075016.686;
/**
 * Mức phóng web map (ô 512 px) để đường tròn bán kính `rMet` lọt khung `rong` x `cao` px với lề `le` (tỉ lệ, 0,06 = 6% mỗi phía).
 */
export const zoomChuaTron = (rMet: number, viDo: number, rong: number, cao: number, le = 0.06): number => {
  const px = Math.max(1, Math.min(rong, cao) * (1 - 2 * le));
  return Math.log2((CHU_VI * Math.cos((viDo * Math.PI) / 180) * px) / (512 * 2 * Math.max(1, rMet)));
};

const v: VetNhin = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
/**
 * Khoảng cách camera (3D) để đường tròn bán kính `r` quanh tâm nhìn lọt vết nhìn ở độ nghiêng `phi` (mọi phương vị: vết nhìn quay theo
 * camera nhưng đường tròn thì không) - vết nhìn tỉ lệ thuận khoảng cách nên là một phép chia. Lề `le` như trên.
 */
export const kcChuaTron = (r: number, ts: ThongSoMay, phi: number, le = 0.06): number => {
  vetNhin(1, phi, 0, ts, v);
  const nho = Math.min(-v.minX, v.maxX, -v.minZ, v.maxZ);
  return (r / Math.max(1e-6, nho)) / (1 - 2 * le);
};
