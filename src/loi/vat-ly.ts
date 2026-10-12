/**
 * VẬT LÝ (Rapier, WASM) - địa hình là heightfield, nhân vật là viên nang do `KinematicCharacterController` điều khiển.
 * Không three.js, không DOM: chạy được trong Node để test "thả nhân vật xuống là đứng đúng mặt đất".
 *
 * Luật di chuyển (mục 7.2 của kế hoạch): leo được dốc tới 45 độ, dốc từ 50 độ thì trượt xuống; tự bước qua gờ thấp;
 * bám mặt đất khi xuống dốc. BƠI (người dùng chốt 12/10/2026): trong hồ mà nước sâu hơn `SAU_BOI` thì nhân vật nổi, đầu
 * trên mặt nước, đi chậm hơn và không nhảy được; vào chỗ nông thì tự đứng lại xuống đáy.
 *
 * Rapier (WASM, ~1,5 MB) được nạp ĐỘNG ở `taoVatLy` để tách khỏi gói tải đầu của trang.
 */
import { caoTai, maTranRapier, type DiaHinh } from './dia-hinh';
import { SAU_BOI, type LopNuoc } from './nuoc';

export const CAO_NHAN_VAT = 1.7;
export const BAN_KINH = 0.3;
const NUA_THAN = CAO_NHAN_VAT / 2 - BAN_KINH;
const TRONG_LUC = -22;
export const TOC_DO_DI = 4.2;
export const TOC_DO_CHAY = 9;
export const TOC_DO_BOI = 2.2;
/** Khi bơi, bàn chân nằm dưới mặt nước ngần này (đầu nhô lên ~0,35 m). */
const CHAN_DUOI_NUOC = CAO_NHAN_VAT - 0.35;
const LUC_NHAY = 7.5;

export interface TheGioiVatLy {
  /** `heSoToc`: hệ số nhân tốc độ trên cạn (phương tiện) - mặc định 1. */
  buoc: (dt: number, huong: { x: number; z: number }, chay: boolean, nhay: boolean, heSoToc?: number) => void;
  viTri: () => { x: number; y: number; z: number };
  /** Chân nhân vật (đáy viên nang). */
  chan: () => number;
  dangDungDat: () => boolean;
  dangBoi: () => boolean;
  dichChuyen: (x: number, y: number, z: number) => void;
}

let daKhoiDong = false;

export const taoVatLy = async (d: DiaHinh, batDau: { x: number; z: number; cao: number }, nuoc?: LopNuoc): Promise<TheGioiVatLy> => {
  const RAPIER = (await import('@dimforge/rapier3d-compat')).default;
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
  let boi = false;
  // Dựng bộ dò va chạm NGAY: thiếu bước này thì lượt di chuyển đầu tiên của bộ điều khiển không thấy địa hình.
  world.timestep = 1 / 60;
  world.step();

  /** Lưới an toàn: vì lý do gì đó nhân vật lọt xuống dưới mặt đất hơn 1,5 m thì đưa trở lại lên trên. */
  const cuuNeuLot = () => {
    const p = than.translation();
    const dat = caoTai(d, p.x, p.z);
    if (p.y - CAO_NHAN_VAT / 2 < dat - 1.5) {
      than.setTranslation({ x: p.x, y: dat + CAO_NHAN_VAT / 2 + 0.3, z: p.z }, true);
      vY = 0;
    }
  };

  return {
    buoc(dt, huong, chay, nhay, heSoToc = 1) {
      // Bước thời gian ÂM hoặc không hữu hạn (đồng hồ trình duyệt nhảy lùi) thì coi như 0 - xem chú thích ở `main.ts`.
      const t = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 1 / 20) : 0;
      if (t === 0) return;
      const p0 = than.translation();
      const muc = nuoc?.mucTai(p0.x, p0.z) ?? null;
      boi = muc !== null && muc - caoTai(d, p0.x, p0.z) > SAU_BOI;
      if (boi && muc !== null) {
        // Nổi: kéo bàn chân về độ sâu bơi, không trọng lực, không nhảy. Vẫn đi qua bộ điều khiển để không xuyên bờ.
        const dai0 = Math.hypot(huong.x, huong.z);
        const bx = dai0 > 1 ? huong.x / dai0 : huong.x;
        const bz = dai0 > 1 ? huong.z / dai0 : huong.z;
        const chanHienTai = p0.y - CAO_NHAN_VAT / 2;
        const dy = (muc - CHAN_DUOI_NUOC - chanHienTai) * Math.min(1, 6 * t);
        dk.computeColliderMovement(nang, { x: bx * TOC_DO_BOI * t, y: dy, z: bz * TOC_DO_BOI * t });
        const mb = dk.computedMovement();
        than.setNextKinematicTranslation({ x: p0.x + mb.x, y: p0.y + mb.y, z: p0.z + mb.z });
        vY = 0;
        dungDat = false;
        world.timestep = t;
        world.step();
        return;
      }
      const toc = (chay ? TOC_DO_CHAY : TOC_DO_DI) * Math.min(4, Math.max(0.2, heSoToc));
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
      cuuNeuLot();
    },
    viTri: () => than.translation(),
    chan: () => than.translation().y - CAO_NHAN_VAT / 2,
    dangDungDat: () => dungDat,
    dangBoi: () => boi,
    dichChuyen(x, y, z) {
      than.setTranslation({ x, y: y + CAO_NHAN_VAT / 2 + 0.5, z }, true);
      vY = 0;
    },
  };
};
