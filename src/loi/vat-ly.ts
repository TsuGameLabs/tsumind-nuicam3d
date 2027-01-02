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
import { caoTai, datChamCau, maTranRapier, type DiaHinh } from './dia-hinh';
import { chiaMatDi, type OMatDi } from './o-mat-di';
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
  /** `lan` (m, đợt 3 Phase 8) = đang bơi thì lặn sâu thêm ngần này dưới độ sâu bơi thường (0 = bơi mặt nước). */
  buoc: (dt: number, huong: { x: number; z: number }, chay: boolean, nhay: boolean, heSoToc?: number, lan?: number) => void;
  viTri: () => { x: number; y: number; z: number };
  /** Chân nhân vật (đáy viên nang). */
  chan: () => number;
  dangDungDat: () => boolean;
  dangBoi: () => boolean;
  dichChuyen: (x: number, y: number, z: number) => void;
  /** Một bước với VẬN TỐC ngang cho sẵn (m/giây) - xe có tốc độ riêng (`loi/lai-xe.ts`). Không nhảy. */
  buocVanToc: (dt: number, vx: number, vz: number) => void;
  /** VẬT CẢN TĨNH (đợt 2 ngày 13/10/2026, Phase 3): hộp đã quay quanh trục Y. `(x, y, z)` là TÂM hộp. */
  themHop: (v: { x: number; y: number; z: number; nuaX: number; nuaY: number; nuaZ: number; huong: number }) => void;
  /** VL1: TRỤ đứng TĨNH (cột, thân cây của mô hình gộp) - `(x, y, z)` là CHÂN trụ. */
  themTruTinh: (v: { x: number; y: number; z: number; r: number; cao: number }) => void;
  /** Lưới tam giác tĩnh (công trình có sân, cổng, tường rào): đỉnh ở tọa độ riêng của mô hình, đặt tại `dat`. */
  themLuoi: (dinh: Float32Array, chiSo: Uint32Array, dat?: { x: number; y: number; z: number; huong: number } | null, phang?: boolean) => void;
  /**
   * VL1 (11/11/2026) - VẬT ĐỘNG (thùng rác, nón giao thông): hộp động có CCD nên người / xe / tường / vật động khác đều đẩy được
   * và không xuyên qua nhau dù va nhanh. Trả mã để `doVatDong` đọc tư thế về dựng hình. Thân người chơi là `kinematicPositionBased`
   * nên đi tới là đẩy vật ra - đứng yên thì vật CHẶN người (Rapier lo cả hai chiều).
   */
  themVatDong: (v: { x: number; y: number; z: number; nuaX: number; nuaY: number; nuaZ: number; huong: number; khoiLuong?: number }) => number;
  /** Tư thế vật động (ghi vào `ra`, không cấp phát mỗi khung). `false` = không có vật đó. */
  doVatDong: (ma: number, ra: { x: number; y: number; z: number; qx: number; qy: number; qz: number; qw: number }) => boolean;
  /** Hất một vật động (xe tông, người đạp): xung lực m/giây tại tâm + mômen quay quanh trục Y. */
  hatVatDong: (ma: number, vx: number, vy: number, vz: number, quay?: number) => void;
  /** Đặt lại vật động về đúng chỗ, đứng thẳng, hết đà (công nhân dựng thùng lại). */
  datVatDong: (ma: number, x: number, y: number, z: number, huong: number) => void;
  /** Số vật động đang có (bài thử đọc). */
  soVatDong: () => number;
  /** Số bước mô phỏng ĐỦ đã chạy (bài thử và bài đo đọc): đi chỗ vắng thì số này đứng yên. */
  soBuocDu: () => number;
  /** Bể trụ đứng (thân cây, cột) quanh người chơi: thay TOÀN BỘ danh sách. Trụ thừa bị cất đi. */
  /** `ven` (đợt 9 Q6): trụ của vật VEN ĐƯỜNG (cột, thùng rác) - tia mũi xe bỏ qua (xe tông được, xử lý ở `main.ts`). */
  datTru: (ds: ReadonlyArray<{ x: number; y: number; z: number; r: number; cao: number; ven?: boolean }>) => void;
  /** Bán kính thân va chạm: đi bộ 0,3 m; ngồi xe thì to theo bề ngang xe (không quá 0,8 m). */
  datBanKinh: (r: number) => void;
  /**
   * Mặt đi RỘNG (đường cả xã, tam giác liền x, y, z tọa độ thế giới): chia ô, chỉ dựng ô quanh người chơi hoặc ô có phép dò tới
   * (LO-0130). Kết quả dò và va chạm như `themLuoi(..., null, true)` dựng hết một lượt.
   */
  themMatDi: (dinh: ArrayLike<number>) => void;
  /** Số mảnh mặt đi đã dựng / tổng số (bài thử, công cụ đo). */
  soMatDi: () => { dung: number; tong: number };
  soVatCan: () => number;
  /**
   * Thả tia từ `o` theo hướng ĐƠN VỊ `h`, tối đa `xa` mét, bỏ qua thân người chơi: khoảng cách tới vật đầu tiên (địa hình, nhà,
   * công trình, thân cây) hoặc null. Camera dùng để không nhìn xuyên tường (đợt 3 ngày 14/10/2026, Phase 2).
   */
  tia: (o: { x: number; y: number; z: number }, h: { x: number; y: number; z: number }, xa: number) => number | null;
  /** Như `tia` nhưng CHỈ tính mặt DỐC ĐỨNG (tường, kè, thân cây: pháp tuyến lệch phương đứng quá 60 độ) - mũi xe dò tường. */
  tiaTuong: (o: { x: number; y: number; z: number }, h: { x: number; y: number; z: number }, xa: number, boVen?: boolean) => number | null;
  /** Như `tiaTuong` nhưng chỉ vật cản TĨNH (bỏ bể trụ thân cây quanh người chơi) - giống nhau trên mọi máy. */
  tiaTuongTinh: (o: { x: number; y: number; z: number }, h: { x: number; y: number; z: number }, xa: number) => number | null;
  /** Độ cao mặt trên cùng ở (x, z) NGAY DƯỚI độ cao `y` (mái nhà, sân, địa hình). Dù hạ xuống chạm mặt này. */
  matDuoi: (x: number, z: number, y: number) => number;
  /**
   * Ô CẤM cho bấm để đi (H3): tại (x, z) mặt đi được (mặt trên cùng dưới `yRef + 1,5`) có vật cản ngang thân (quả cầu bán kính
   * `BAN_KINH_DO` ở tầm hông - nhà, hàng rào, gờ cao hơn bậc tự bước, thân cây) hoặc nước sâu phải bơi. Bỏ qua thân người chơi.
   */
  camTai: (x: number, z: number, yRef: number) => boolean;
}

/** Bán kính quả cầu dò ô cấm: thân 0,3 m + nới 0,15 m (tâm ô lưới 1 m; đường đã làm mượt còn nới thêm ở `loi/tim-duong.ts`). */
export const BAN_KINH_DO = 0.45;

/** Số trụ tối đa trong bể (thân cây quanh người chơi). */
export const SO_TRU = 48;

/** Người chơi cách tâm một vật động dưới ngần này (m, cộng quãng đi trong khung) thì mới chạy bước mô phỏng đủ. */
const GAN_VAT_DONG = 2.5;

/** Mặt đi (m, nửa cạnh hình vuông quanh người chơi): phần phải có ngay, phần dựng dần, và quãng đầu của tia dò. */
const GAN_MAT_DI = 15;
const DON_MAT_DI = 120;
const TIA_MAT_DI = 60;

let daKhoiDong = false;

export const taoVatLy = async (d: DiaHinh, batDau: { x: number; z: number; cao: number }, nuoc?: LopNuoc): Promise<TheGioiVatLy> => {
  const RAPIER = (await import('@dimforge/rapier3d-compat')).default;
  if (!daKhoiDong) { await RAPIER.init(); daKhoiDong = true; }
  const world = new RAPIER.World({ x: 0, y: TRONG_LUC, z: 0 });

  // Heightfield của Rapier tự căn giữa tại gốc collider; lưới của ta cũng căn giữa tại gốc cảnh (xem `dung-dia-hinh.mjs`).
  // FIX_INTERNAL_EDGES (đợt 3 ngày 15/10/2026): viên nang trượt trên mặt phẳng ghép từ nhiều tam giác bị "vấp" ở cạnh chung giữa hai tam
  // giác (pháp tuyến tiếp xúc nghiêng) - nhân vật / xe nảy vài cm. Cờ này tính tiếp xúc theo các tam giác kề nên hết vấp.
  const dat = RAPIER.ColliderDesc.heightfield(d.hang - 1, d.cot - 1, maTranRapier(d), { x: d.rong, y: 1, z: d.dai }, RAPIER.HeightFieldFlags.FIX_INTERNAL_EDGES);
  const maDat = world.createCollider(dat).handle;
  /** Phép dò quả cầu của `camTai` bỏ qua tấm địa hình (dò hình với nó rất đắt - xem `datChamCau`). */
  const khongPhaiDat = (c: { handle: number }) => c.handle !== maDat;

  const than= world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(batDau.x, batDau.cao + CAO_NHAN_VAT / 2 + 0.5, batDau.z)
  );
  const nang = world.createCollider(RAPIER.ColliderDesc.capsule(NUA_THAN, BAN_KINH), than);
  /** Nửa chiều cao của thân va chạm hiện tại (đổi theo `datBanKinh`). */
  let nuaCao = CAO_NHAN_VAT / 2;
  let soVatCan = 0;
  const quay = (huong: number) => ({ x: 0, y: Math.sin(huong / 2), z: 0, w: Math.cos(huong / 2) });
  const beTru: Array<{ c: import('@dimforge/rapier3d-compat').Collider; r: number; cao: number }> = [];
  /** VL1: vật ĐỘNG (thùng rác, nón) - mã là chỉ số trong mảng này. */
  const vatDong: Array<import('@dimforge/rapier3d-compat').RigidBody> = [];
  const XA = -9000;
  /** Vật cản ĐỘNG theo chỗ người chơi (bể trụ thân cây) - phép dò TĨNH bỏ qua (đợt 9 Q5: lịch người tự động phải giống nhau mọi máy). */
  const laTru = new Set<number>();
  const laVen = new Set<number>();

  const cauDo = new RAPIER.Ball(BAN_KINH_DO);
  const viDo = { x: 0, y: 0, z: 0 };
  const quayDo = { x: 0, y: 0, z: 0, w: 1 };
  const tiaDo = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  /** Tia dùng lại cho các phép dò mỗi khung (Rapier chép số vào WASM ngay trong lời gọi). */
  const tiaChung = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  const datTia = (o: { x: number; y: number; z: number }, h: { x: number; y: number; z: number }) => { tiaChung.origin = o; tiaChung.dir = h; return tiaChung; };
  let canBuocDu = true;
  const matDi: OMatDi[] = [];
  const dungManh = (dinh: Float32Array) => {
    const chiSo = new Uint32Array(dinh.length / 3);
    for (let i = 0; i < chiSo.length; i += 1) chiSo[i] = i;
    world.createCollider(RAPIER.ColliderDesc.trimesh(dinh, chiSo, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES));
  };
  /** Bảo đảm mọi mặt đi trong hình chữ nhật đã có vật cản TRƯỚC khi dò / đi vào đó. */
  const canMatDi = (x0: number, z0: number, x1: number, z1: number, toiDa?: number): number => {
    let so = 0;
    for (let i = 0; i < matDi.length; i += 1) so += matDi[i].dungTrong(x0, z0, x1, z1, dungManh, toiDa);
    // Bộ dò chỉ thấy vật cản mới sau khi cập nhật.
    if (so) { world.updateSceneQueries(); canBuocDu = true; }
    return so;
  };
  /** Quanh người chơi: `GAN_MAT_DI` phải có ngay; `DON_MAT_DI` dựng dần mỗi khung một mảnh để không dồn lúc qua ranh ô. */
  const matDiQuanh = (x: number, z: number) => {
    if (!matDi.length) return;
    if (!canMatDi(x - GAN_MAT_DI, z - GAN_MAT_DI, x + GAN_MAT_DI, z + GAN_MAT_DI)) canMatDi(x - DON_MAT_DI, z - DON_MAT_DI, x + DON_MAT_DI, z + DON_MAT_DI, 1);
  };
  /** Theo tia: tia dài (ngắm xa) chỉ cần đoạn đầu - xa hơn thì mặt đất ngay dưới đường đã chặn tia. */
  const matDiTheoTia = (o: { x: number; z: number }, h: { x: number; z: number }, xa: number) => {
    if (!matDi.length) return;
    const k = Math.min(xa, TIA_MAT_DI);
    const [x, z] = [o.x + h.x * k, o.z + h.z * k];
    canMatDi(Math.min(o.x, x), Math.min(o.z, z), Math.max(o.x, x), Math.max(o.z, z));
  };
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

  /**
   * BƯỚC YÊN (LO-0130): đo trên điện thoại, `world.step()` tốn khoảng 9 ms dù mọi vật động đều ngủ (1.237 vật cản, 339 thùng rác). Khi
   * không vật động nào thức, không có vật nào sát người chơi và không vật cản nào vừa đổi thì chỉ cần dời chính người chơi: các phép
   * dò (tia, quả cầu) đều bỏ qua thân người chơi nên không cần dựng lại bộ dò. Ngược lại thì chạy bước đủ như cũ.
   */
  let soBuocDu = 0;
  /** Chỗ của vật động (x, y, z) lúc nó còn thức lần cuối; `maVatDong` đổi từ thân Rapier sang mã. */
  const choVatDong: number[] = [];
  const maVatDong = new Map<number, number>();
  const ganVatDong = (p: { x: number; y: number; z: number }, kc: number): boolean => {
    for (let i = 0; i < choVatDong.length; i += 3) {
      if (Math.abs(choVatDong[i] - p.x) < kc && Math.abs(choVatDong[i + 2] - p.z) < kc && Math.abs(choVatDong[i + 1] - p.y) < kc + 1) return true;
    }
    return false;
  };
  const diToi = (x: number, y: number, z: number, t: number) => {
    const p = than.translation();
    if (!canBuocDu && !ganVatDong(p, GAN_VAT_DONG + Math.hypot(x - p.x, z - p.z))) {
      than.setTranslation({ x, y, z }, true);
      world.propagateModifiedBodyPositionsToColliders();
      return;
    }
    than.setNextKinematicTranslation({ x, y, z });
    world.timestep = t;
    world.step();
    soBuocDu += 1;
    canBuocDu = false;
    world.forEachActiveRigidBody((b) => {
      const ma = maVatDong.get(b.handle);
      if (ma === undefined) return;
      canBuocDu = true;
      const q = b.translation();
      choVatDong[ma * 3] = q.x; choVatDong[ma * 3 + 1] = q.y; choVatDong[ma * 3 + 2] = q.z;
    });
  };

  /** Lưới an toàn: vì lý do gì đó nhân vật lọt xuống dưới mặt đất hơn 1,5 m thì đưa trở lại lên trên. */
  const cuuNeuLot = () => {
    const p = than.translation();
    const dat = caoTai(d, p.x, p.z);
    if (p.y - nuaCao < dat - 1.5) {
      than.setTranslation({ x: p.x, y: dat + nuaCao + 0.3, z: p.z }, true);
      canBuocDu = true;
      vY = 0;
    }
  };

  return {
    buoc(dt, huong, chay, nhay, heSoToc = 1, lan = 0) {
      // Bước thời gian ÂM hoặc không hữu hạn (đồng hồ trình duyệt nhảy lùi) thì coi như 0 - xem chú thích ở `main.ts`.
      const t = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 1 / 20) : 0;
      if (t === 0) return;
      const p0 = than.translation();
      matDiQuanh(p0.x, p0.z);
      const muc = nuoc?.mucTai(p0.x, p0.z) ?? null;
      boi = muc !== null && muc - caoTai(d, p0.x, p0.z) > SAU_BOI;
      if (boi && muc !== null) {
        // Nổi: kéo bàn chân về độ sâu bơi, không trọng lực, không nhảy. Vẫn đi qua bộ điều khiển để không xuyên bờ.
        const dai0 = Math.hypot(huong.x, huong.z);
        const bx = dai0 > 1 ? huong.x / dai0 : huong.x;
        const bz = dai0 > 1 ? huong.z / dai0 : huong.z;
        const chanHienTai = p0.y - nuaCao;
        // Lặn: hạ đích của bàn chân thêm `lan` mét, không xuống quá đáy (bộ điều khiển va chạm với đáy hồ).
        const dy = (muc - CHAN_DUOI_NUOC - Math.max(0, lan) - chanHienTai) * Math.min(1, (lan > 0 ? 2.5 : 6) * t);
        dk.computeColliderMovement(nang, { x: bx * TOC_DO_BOI * t, y: dy, z: bz * TOC_DO_BOI * t });
        const mb = dk.computedMovement();
        vY = 0;
        dungDat = false;
        diToi(p0.x + mb.x, p0.y + mb.y, p0.z + mb.z, t);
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
      diToi(p.x + m.x, p.y + m.y, p.z + m.z, t);
      cuuNeuLot();
    },
    viTri: () => than.translation(),
    chan: () => than.translation().y - nuaCao,
    dangDungDat: () => dungDat,
    dangBoi: () => boi,
    dichChuyen(x, y, z) {
      // Có vật cản tĩnh (sân công trình cao hơn mặt đất, mái nhà): thả tia từ trên xuống để đặt chân lên MẶT TRÊN CÙNG - đặt theo
      // độ cao địa hình thì nhân vật kẹt trong móng nhà.
      let dinh = y;
      canMatDi(x - GAN_MAT_DI, z - GAN_MAT_DI, x + GAN_MAT_DI, z + GAN_MAT_DI);
      if (soVatCan > 0) {
        const tia = world.castRay(new RAPIER.Ray({ x, y: y + 80, z }, { x: 0, y: -1, z: 0 }), 200, true, undefined, undefined, nang);
        if (tia) dinh = Math.max(y, y + 80 - tia.timeOfImpact);
      }
      than.setTranslation({ x, y: dinh + nuaCao + 0.5, z }, true);
      canBuocDu = true;
      vY = 0;
    },
    buocVanToc(dt, vx, vz) {
      const t = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 1 / 20) : 0;
      if (t === 0) return;
      const p0 = than.translation();
      matDiQuanh(p0.x, p0.z);
      vY += TRONG_LUC * t;
      dk.computeColliderMovement(nang, { x: vx * t, y: vY * t, z: vz * t });
      const m = dk.computedMovement();
      dungDat = dk.computedGrounded();
      if (dungDat && vY < 0) vY = 0;
      const p = than.translation();
      diToi(p.x + m.x, p.y + m.y, p.z + m.z, t);
      cuuNeuLot();
      const p1 = than.translation();
      const muc = nuoc?.mucTai(p1.x, p1.z) ?? null;
      boi = muc !== null && muc - caoTai(d, p1.x, p1.z) > SAU_BOI;
    },
    themHop(v) {
      world.createCollider(RAPIER.ColliderDesc.cuboid(v.nuaX, v.nuaY, v.nuaZ).setTranslation(v.x, v.y, v.z).setRotation(quay(v.huong)));
      soVatCan += 1;
      canBuocDu = true;
    },
    themVatDong(v) {
      const than0 = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic().setTranslation(v.x, v.y, v.z).setRotation(quay(v.huong))
          // CCD: thùng bị xe tông bay nhanh, không có CCD thì xuyên qua tường / thùng khác giữa hai bước.
          .setCcdEnabled(true)
          .setLinearDamping(0.6).setAngularDamping(0.8)
      );
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(v.nuaX, v.nuaY, v.nuaZ).setMass(v.khoiLuong ?? 12).setRestitution(0.28).setFriction(0.8),
        than0,
      );
      maVatDong.set(than0.handle, vatDong.length);
      choVatDong.push(v.x, v.y, v.z);
      vatDong.push(than0);
      soVatCan += 1;
      canBuocDu = true;
      return vatDong.length - 1;
    },
    doVatDong(ma, ra) {
      const b = vatDong[ma];
      if (!b) return false;
      const p = b.translation();
      const q = b.rotation();
      ra.x = p.x; ra.y = p.y; ra.z = p.z;
      ra.qx = q.x; ra.qy = q.y; ra.qz = q.z; ra.qw = q.w;
      return true;
    },
    hatVatDong(ma, vx, vy, vz, xoay = 0) {
      const b = vatDong[ma];
      if (!b) return;
      b.wakeUp();
      canBuocDu = true;
      b.setLinvel({ x: vx, y: vy, z: vz }, true);
      if (xoay) b.setAngvel({ x: 0, y: xoay, z: 0 }, true);
    },
    datVatDong(ma, x, y, z, huong) {
      const b = vatDong[ma];
      if (!b) return;
      b.setLinvel({ x: 0, y: 0, z: 0 }, false);
      b.setAngvel({ x: 0, y: 0, z: 0 }, false);
      b.setTranslation({ x, y, z }, true);
      b.setRotation(quay(huong), true);
      canBuocDu = true;
    },
    soVatDong: () => vatDong.length,
    soBuocDu: () => soBuocDu,
    themTruTinh(v) {
      world.createCollider(RAPIER.ColliderDesc.cylinder(v.cao / 2, v.r).setTranslation(v.x, v.y + v.cao / 2, v.z));
      soVatCan += 1;
      canBuocDu = true;
    },
    themLuoi(dinh, chiSo, dat, phang) {
      // `phang` = mặt đi được ghép từ nhiều tam giác (đường, hè): gộp đỉnh trùng + sửa cạnh trong (xem heightfield ở trên).
      const mt = phang ? RAPIER.ColliderDesc.trimesh(dinh, chiSo, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES) : RAPIER.ColliderDesc.trimesh(dinh, chiSo);
      if (dat) mt.setTranslation(dat.x, dat.y, dat.z).setRotation(quay(dat.huong));
      world.createCollider(mt);
      soVatCan += 1;
      canBuocDu = true;
    },
    themMatDi(dinh) {
      matDi.push(chiaMatDi(dinh));
      soVatCan += 1;
    },
    soMatDi() {
      const tong = matDi.reduce((a, m) => a + m.soManh, 0);
      return { dung: tong - matDi.reduce((a, m) => a + m.soCho(), 0), tong };
    },
    datTru(ds) {
      canBuocDu = true;
      for (let i = 0; i < SO_TRU; i += 1) {
        const v = ds[i];
        let t = beTru[i];
        if (!v) { if (t) t.c.setTranslation({ x: 0, y: XA, z: 0 }); continue; }
        // Trụ đổi cỡ (loài cây khác): thay HÌNH của chính nó, không xóa rồi tạo lại (LO-0130 - khựng mỗi 6 m trong rừng).
        if (t && (Math.abs(t.r - v.r) > 0.02 || Math.abs(t.cao - v.cao) > 0.1)) { t.c.setShape(new RAPIER.Cylinder(v.cao / 2, v.r)); t.r = v.r; t.cao = v.cao; }
        if (!t) { t = { c: world.createCollider(RAPIER.ColliderDesc.cylinder(v.cao / 2, v.r)), r: v.r, cao: v.cao }; beTru[i] = t; laTru.add(t.c.handle); soVatCan += 1; }
        t.c.setTranslation({ x: v.x, y: v.y + v.cao / 2, z: v.z });
        if (v.ven) laVen.add(t.c.handle); else laVen.delete(t.c.handle);
      }
    },
    datBanKinh(r) {
      const bk = Math.min(0.8, Math.max(BAN_KINH, r));
      const nua = Math.max(0.02, CAO_NHAN_VAT / 2 - bk);
      const moi = nua + bk;
      if (Math.abs(moi - nuaCao) < 1e-4 && Math.abs((nang.shape as import('@dimforge/rapier3d-compat').Capsule).radius - bk) < 1e-4) return;
      // Giữ nguyên BÀN CHÂN khi đổi cỡ thân.
      const p = than.translation();
      than.setTranslation({ x: p.x, y: p.y - nuaCao + moi, z: p.z }, true);
      nang.setShape(new RAPIER.Capsule(nua, bk));
      canBuocDu = true;
      nuaCao = moi;
    },
    soVatCan: () => soVatCan,
    tia(o, h, xa) {
      matDiTheoTia(o, h, xa);
      const t = world.castRay(datTia(o, h), xa, true, undefined, undefined, nang);
      return t ? t.timeOfImpact : null;
    },
    tiaTuong(o, h, xa, boVen = false) {
      matDiTheoTia(o, h, xa);
      const t = world.castRayAndGetNormal(datTia(o, h), xa, true, undefined, undefined, nang, undefined, boVen ? (c) => !laVen.has(c.handle) : undefined);
      return t && Math.abs(t.normal.y) < 0.5 ? t.timeOfImpact : null;
    },
    tiaTuongTinh(o, h, xa) {
      matDiTheoTia(o, h, xa);
      const t = world.castRayAndGetNormal(datTia(o, h), xa, true, undefined, undefined, nang, undefined, (c) => !laTru.has(c.handle));
      return t && Math.abs(t.normal.y) < 0.5 ? t.timeOfImpact : null;
    },
    matDuoi(x, z, y) {
      const dat = caoTai(d, x, z);
      if (y <= dat) return dat;
      canMatDi(x, z, x, z);
      tiaDo.origin.x = x; tiaDo.origin.y = y; tiaDo.origin.z = z;
      const t = world.castRay(tiaDo, y - dat + 1, true, undefined, undefined, nang);
      return t ? y - t.timeOfImpact : dat;
    },
    camTai(x, z, yRef) {
      const dat = caoTai(d, x, z);
      const muc = nuoc?.mucTai(x, z) ?? null;
      if (muc !== null && muc - dat > SAU_BOI) return true;
      canMatDi(x - BAN_KINH_DO, z - BAN_KINH_DO, x + BAN_KINH_DO, z + BAN_KINH_DO);
      const tren = yRef + 1.5;
      let mat = dat;
      if (tren > dat) {
        tiaDo.origin.x = x; tiaDo.origin.y = tren; tiaDo.origin.z = z;
        const t = world.castRay(tiaDo, tren - dat + 0.5, true, undefined, undefined, nang);
        if (t) mat = Math.max(dat, tren - t.timeOfImpact);
      }
      // Tâm cầu cao hơn mặt 0,95 m: đáy cầu 0,5 m - gờ / bậc thấp hơn (tự bước 0,45 m) không tính là cấm.
      viDo.x = x; viDo.y = mat + 0.95; viDo.z = z;
      return datChamCau(d, x, viDo.y, z, BAN_KINH_DO)
        || world.intersectionWithShape(viDo, quayDo, cauDo, undefined, undefined, nang, undefined, khongPhaiDat) !== null;
    },
  };
};
