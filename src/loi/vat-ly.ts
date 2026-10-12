/**
 * VẬT LÝ (Rapier, WASM) - địa hình là heightfield, nhân vật là viên nang do `KinematicCharacterController` điều khiển.
 * Không three.js, không DOM: chạy được trong Node để test "thả nhân vật xuống là đứng đúng mặt đất".
 *
 * Luật di chuyển (mục 7.2 của kế hoạch): leo được dốc tới 45 độ, dốc từ 50 độ thì trượt xuống; tự bước qua gờ thấp;
 * bám mặt đất khi xuống dốc. Bơi (người dùng chốt 12/10/2026 "bơi được") chờ lớp mặt nước của Giai đoạn 1.
 */
import RAPIER from '@dimforge/rapier3d-compat';
import { maTranRapier, type DiaHinh } from './dia-hinh';

export const CAO_NHAN_VAT = 1.7;
export const BAN_KINH = 0.3;
const NUA_THAN = CAO_NHAN_VAT / 2 - BAN_KINH;
const TRONG_LUC = -22;
export const TOC_DO_DI = 4.2;
export const TOC_DO_CHAY = 9;
const LUC_NHAY = 7.5;

export interface TheGioiVatLy {
  buoc: (dt: number, huong: { x: number; z: number }, chay: boolean, nhay: boolean) => void;
  viTri: () => { x: number; y: number; z: number };
  /** Chân nhân vật (đáy viên nang). */
  chan: () => number;
  dangDungDat: () => boolean;
  dichChuyen: (x: number, y: number, z: number) => void;
}

let daKhoiDong = false;

export const taoVatLy = async (d: DiaHinh, batDau: { x: number; z: number; cao: number }): Promise<TheGioiVatLy> => {
  if (!daKhoiDong) { await RAPIER.init(); daKhoiDong = true; }
  const world = new RAPIER.World({ x: 0, y: TRONG_LUC, z: 0 });

  // Heightfield của Rapier tự căn giữa tại gốc collider; lưới của ta cũng căn giữa tại gốc cảnh (xem `dung-dia-hinh.mjs`).
  const dat = RAPIER.ColliderDesc.heightfield(d.hang - 1, d.cot - 1, maTranRapier(d), { x: d.rong, y: 1, z: d.dai });
  world.createCollider(dat);

  const than = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(batDau.x, batDau.cao + CAO_NHAN_VAT / 2 + 0.5, batDau.z)
  );
  const nang = world.createCollider(RAPIER.ColliderDesc.capsule(NUA_THAN, BAN_KINH), than);

  const dk = world.createCharacterController(0.02);
  dk.setUp({ x: 0, y: 1, z: 0 });
  dk.setMaxSlopeClimbAngle((45 * Math.PI) / 180);
  dk.setMinSlopeSlideAngle((50 * Math.PI) / 180);
  dk.enableAutostep(0.45, 0.2, true);
  dk.enableSnapToGround(0.5);
  dk.setApplyImpulsesToDynamicBodies(false);

  let vY = 0;
  let dungDat = false;

  return {
    buoc(dt, huong, chay, nhay) {
      const t = Math.min(dt, 1 / 20);
      const toc = chay ? TOC_DO_CHAY : TOC_DO_DI;
      const dai = Math.hypot(huong.x, huong.z);
      const hx = dai > 1 ? huong.x / dai : huong.x;
      const hz = dai > 1 ? huong.z / dai : huong.z;
      if (dungDat && nhay) vY = LUC_NHAY;
      vY += TRONG_LUC * t;
      dk.computeColliderMovement(nang, { x: hx * toc * t, y: vY * t, z: hz * toc * t });
      const m = dk.computedMovement();
      dungDat = dk.computedGrounded();
      if (dungDat && vY < 0) vY = 0;
      const p = than.translation();
      than.setNextKinematicTranslation({ x: p.x + m.x, y: p.y + m.y, z: p.z + m.z });
      world.timestep = t;
      world.step();
    },
    viTri: () => than.translation(),
    chan: () => than.translation().y - CAO_NHAN_VAT / 2,
    dangDungDat: () => dungDat,
    dichChuyen(x, y, z) {
      than.setTranslation({ x, y: y + CAO_NHAN_VAT / 2 + 0.5, z }, true);
      vY = 0;
    },
  };
};
