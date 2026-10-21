/**
 * KHUNG NHÌN của World Editor (đợt 6, P3). GỐC RỄ lỗi "không kéo được bản đồ" (17/10/2026): bản cũ dùng `OrbitControls` - kéo chuột
 * TRÁI là XOAY quanh một tâm, chỉ chuột PHẢI mới dời. Ở đây dùng `MapControls` như mọi trình biên tập bản đồ (iD, JOSM, Google Maps):
 *   kéo trái = dời · kéo phải (hoặc Ctrl + kéo trái) = xoay / nghiêng · cuộn = phóng THEO CON TRỎ · hai ngón = dời + phóng.
 * Ba chế độ: 2D (nhìn thẳng xuống như ảnh vệ tinh), 3D (nghiêng), Mặt đất (đứng ở độ cao mắt người, kéo để nhìn quanh, W/A/S/D đi -
 * thay cho ảnh đường phố kiểu Mapillary trong video tham khảo: xã chưa có ảnh 360 độ, nhưng có chính mô hình 3D).
 *
 * Kế hoạch M (20/10/2026): chuyển từ `src/studio/` sang `src/ban-do/` - DÙNG CHUNG cho World Editor, trang Ranh giới ấp và trang NHÚNG
 * (`/nhung`), để kéo / chạm ở web nhúng giống hệt studio. Thêm "cử chỉ hợp tác" (`hopTac`) cho bản nhúng: trang chủ cuộn được qua bản
 * đồ - con lăn chỉ phóng khi giữ Ctrl / ⌘ hoặc sau khi bấm vào bản đồ (tới khi chuột rời khung); trên màn cảm ứng chạm một lần để bật
 * điều khiển (rồi một ngón dời, hai ngón phóng / xoay như studio), `datKichHoat(false)` trả lại cuộn trang.
 *
 * Kế hoạch P1.0 (21/10/2026, người dùng chốt): bản nhúng MẶC ĐỊNH `cuChi: 'nhung'` - con lăn LUÔN phóng mượt theo con trỏ (không cần
 * Ctrl; Ctrl + lăn / chụm bàn di chuột cũng phóng bản đồ, trình duyệt không phóng), hai ngón phóng / dời NGAY (không phải chạm kích hoạt
 * trước), chạm đúp phóng vào, chạm hai ngón thu ra; một ngón chưa kích hoạt vẫn cuộn trang chủ (`touch-action: pan-y`).
 *
 * Kế hoạch R1 (21/10/2026, người dùng chốt): bản nhúng có `gioiHan` (hộp vùng có địa hình) -> 3D không thu nhỏ tới mất bản đồ, không kéo
 * bản đồ ra khỏi khung (`src/loi/gioi-han-nhin.ts`): kéo / phóng quá biên thì cản (x 0,3), buông tay lò xo kéo về; xa thì bớt nghiêng; bay
 * tới / đổi 2D -> 3D kẹp đích. Hai ngón KHÓA THEO Ý ĐỊNH (`src/loi/y-dinh-cu-chi.ts`): vặn = chỉ xoay, chụm = chỉ phóng, kéo = chỉ dời,
 * kéo dọc song song = nghiêng. Về Bắc (bấm la bàn) = quay về Bắc + bỏ nghiêng.
 */
import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { taoBoPhanLoaiLan } from '../loi/lan-chuot';
import { giaoTiaDiaHinh } from '../loi/tia-dia-hinh';
import { doiCoCan, heSoLoXo, kcCoCan, kepTam, nghiengToiDa, xaToiDa, type Hop, type ThongSoMay } from '../loi/gioi-han-nhin';
import { gocLech, nhanYDinh, type HaiNgon, type YDinh } from '../loi/y-dinh-cu-chi';
import { log2Lan, vanTocPhim } from '../loi/chuyen-dong-muot';

export type CheDoNhin = '2d' | '3d' | 'mat-dat';

export interface KhungNhin {
  ve: THREE.WebGLRenderer;
  may: THREE.PerspectiveCamera;
  dk: MapControls;
  cheDo: () => CheDoNhin;
  datCheDo: (m: CheDoNhin) => void;
  /** Bay tới (x, z); `kc` = khoảng cách camera, `phi` = độ nghiêng đích (rad, chỉ 3D), `xoayThem` = xoay thêm phương vị (rad) trong lúc bay. */
  bayToi: (x: number, z: number, kc?: number, phi?: number, xoayThem?: number) => void;
  /**
   * T1 (nút xoay tự thu về toàn xã): cho phép xa hơn giới hạn vết nhìn tới `kc` - TẠM, tới khi người dùng tự kéo / lăn / chụm / bấm phím.
   */
  moRongXa: (kc: number) => void;
  dich: (phai: number, toi: number) => void;
  phong: (heSo: number) => void;
  xoay: (rad: number) => void;
  /** Nghiêng thêm `rad` (dương = nhìn xiên hơn). Chỉ chế độ 3D của bản nhúng. */
  nghieng: (rad: number) => void;
  veBac: () => void;
  /** Góc phương vị (rad): 0 = trên màn hình là hướng Bắc (-z). */
  phuongVi: () => number;
  coGian: () => void;
  /** Gọi mỗi khung: hoạt ảnh bay + đi bộ chế độ mặt đất + dời / phóng / xoay mượt. */
  buoc: (dt: number) => void;
  /**
   * Phím điều hướng (T1): mũi tên GIỮ = trôi liên tục có tăng / hãm tốc (Shift: xoay / nghiêng); `xuong` = keydown, false = keyup.
   * Trả true nếu đã nhận (người gọi `preventDefault`). Chế độ mặt đất: không nhận (người gọi tự đi bộ).
   */
  nhanPhim: (e: KeyboardEvent, xuong: boolean) => boolean;
  /** Bản nhúng: một ngón chạm đã được dời bản đồ chưa (`hop-tac`: cả con lăn). `cuChi: 'tu-do'` thì luôn true. */
  kichHoat: () => boolean;
  datKichHoat: (b: boolean) => void;
}

export interface TuyChonKhungNhin {
  /** Cử chỉ bản nhúng (`CuChi` của `src/loi/nhung.ts`); không nêu = 'tu-do' (studio, trang Ranh giới). */
  cuChi?: 'nhung' | 'hop-tac' | 'tu-do';
  /** Lời nhắc khi cử chỉ bị nhường cho trang chủ (cuộn không Ctrl, chạm khi chưa bật). */
  nhac?: (chu: string) => void;
  /** Báo khi trạng thái kích hoạt đổi (hiện / ẩn nút "thôi điều khiển"). */
  doiKichHoat?: (b: boolean) => void;
  /** Kế hoạch R1: hộp vùng có địa hình (tọa độ cảnh) - 3D bản nhúng không nhìn / kéo ra ngoài (chỉ `cuChi: 'nhung'`). */
  gioiHan?: Hop;
}

/** Nghiêng tối đa của 3D (như studio). */
const NGHIENG_3D = Math.PI * 0.47;

const ELM_MAT = 1.7;

export const taoKhungNhin = (khung: HTMLElement, cao: (x: number, z: number) => number, batDau: { x: number; z: number }, tc: TuyChonKhungNhin = {}): KhungNhin => {
  const cuChi = tc.cuChi ?? 'tu-do';
  const ve = new THREE.WebGLRenderer({ antialias: true });
  ve.setPixelRatio(Math.min(2, devicePixelRatio));
  ve.domElement.className = 've';
  khung.prepend(ve.domElement);
  const may = new THREE.PerspectiveCamera(50, 1, 0.3, 40000);
  const dk = new MapControls(may, ve.domElement);
  dk.zoomToCursor = true;
  dk.screenSpacePanning = false;
  dk.enableDamping = true;
  dk.dampingFactor = 0.15;
  dk.minDistance = 8;
  dk.maxDistance = 16000;
  dk.keys = { LEFT: '', UP: '', RIGHT: '', BOTTOM: '' }; // phím do main.ts xử lý (tránh trùng với phím tắt công cụ)

  const y0 = cao(batDau.x, batDau.z);
  dk.target.set(batDau.x, y0, batDau.z);
  may.position.set(batDau.x, y0 + 700, batDau.z + 500);
  let cheDo: CheDoNhin = '3d';
  let truocMatDat: { pos: THREE.Vector3; tg: THREE.Vector3; cd: CheDoNhin } | null = null;

  const apGioiHan = () => {
    dk.enablePan = cheDo !== 'mat-dat';
    dk.enableZoom = cheDo !== 'mat-dat';
    dk.enableRotate = true;
    if (cheDo === '2d') { dk.minPolarAngle = 0; dk.maxPolarAngle = 0.0001; }
    else if (cheDo === '3d') { dk.minPolarAngle = 0; dk.maxPolarAngle = NGHIENG_3D; }
    else { dk.minPolarAngle = Math.PI * 0.15; dk.maxPolarAngle = Math.PI * 0.85; }
    dk.minDistance = cheDo === 'mat-dat' ? 0.5 : 8;
    dk.maxDistance = cheDo === 'mat-dat' ? 0.5 : 16000;
    // Mặt đất: kéo trái = nhìn quanh (xoay), không dời.
    dk.mouseButtons = cheDo === 'mat-dat'
      ? { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }
      : { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    // Bản nhúng (`nhung`): hai ngón do cử chỉ riêng "nắm mặt đất" bên dưới xử lý - MapControls chỉ nhận một ngón.
    dk.touches = cheDo === 'mat-dat' ? { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE } : { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
    dk.update();
  };

  const datCheDo = (m: CheDoNhin) => {
    if (m === cheDo) return;
    if (m === 'mat-dat') {
      truocMatDat = { pos: may.position.clone(), tg: dk.target.clone(), cd: cheDo };
      const t = dk.target;
      const huong = new THREE.Vector3().subVectors(t, may.position).setY(0);
      if (huong.lengthSq() < 1e-6) huong.set(0, 0, -1);
      huong.normalize();
      const y = cao(t.x, t.z) + ELM_MAT;
      may.position.set(t.x, y, t.z);
      dk.target.set(t.x + huong.x * 0.5, y, t.z + huong.z * 0.5);
      cheDo = m; apGioiHan(); return;
    }
    if (cheDo === 'mat-dat' && truocMatDat) {
      // Ra khỏi mặt đất: đứng đâu thì bản đồ lấy tâm ở đó.
      const t = may.position.clone(); t.y = cao(t.x, t.z);
      const kc = truocMatDat.pos.distanceTo(truocMatDat.tg);
      dk.target.copy(t);
      may.position.set(t.x, t.y + kc * 0.8, t.z + kc * 0.6);
      truocMatDat = null;
    }
    cheDo = m;
    if (m === '2d') {
      const kc = may.position.distanceTo(dk.target);
      const az = dk.getAzimuthalAngle();
      may.position.set(dk.target.x + Math.sin(az) * 0.01, dk.target.y + kc, dk.target.z + Math.cos(az) * 0.01);
    } else if (m === '3d') {
      const kc = may.position.distanceTo(dk.target);
      const az = dk.getAzimuthalAngle();
      const nghieng = 0.85;
      may.position.set(dk.target.x + Math.sin(az) * Math.sin(nghieng) * kc, dk.target.y + Math.cos(nghieng) * kc, dk.target.z + Math.cos(az) * Math.sin(nghieng) * kc);
    }
    apGioiHan();
  };

  // ---- Bay tới (hoạt ảnh 0,6 giây, giữ hướng nhìn).
  let bay: { t: number; tg0: THREE.Vector3; tg1: THREE.Vector3; p0: THREE.Vector3; p1: THREE.Vector3 } | null = null;
  /** Bản nhúng có giới hạn (R1): kẹp đích bay (tâm + độ lệch camera) vào vùng được phép. */
  let kepDich: (tg: THREE.Vector3, lech: THREE.Vector3) => void = () => {};
  const bayToi = (x: number, z: number, kc?: number, phi?: number, xoayThem?: number) => {
    if (cheDo === 'mat-dat') datCheDo(truocMatDat?.cd ?? '3d');
    const lech = new THREE.Vector3().subVectors(may.position, dk.target);
    if (kc) lech.setLength(kc);
    if ((phi !== undefined && cheDo === '3d') || xoayThem) {
      const c = new THREE.Spherical().setFromVector3(lech);
      if (phi !== undefined && cheDo === '3d') c.phi = THREE.MathUtils.clamp(phi, 0.02, NGHIENG_3D);
      if (xoayThem) c.theta += xoayThem;
      lech.setFromSpherical(c);
    }
    const tg1 = new THREE.Vector3(x, cao(x, z), z);
    kepDich(tg1, lech);
    bay = { t: 0, tg0: dk.target.clone(), tg1, p0: may.position.clone(), p1: tg1.clone().add(lech) };
  };

  /** Dời chờ (mét, thế giới) - `dich` từng bước được tiêu MƯỢT trong `buoc` (T1: không nhảy 12% tức thì). */
  const dichCho = { x: 0, z: 0 };
  const dich = (phai: number, toi: number) => {
    const kc = may.position.distanceTo(dk.target);
    const az = dk.getAzimuthalAngle();
    const buocM = kc * 0.12;
    // Trục màn hình chiếu xuống mặt đất: "tới" = hướng nhìn, "phải" = vuông góc.
    const tx = -Math.sin(az) * toi * buocM + Math.cos(az) * phai * buocM;
    const tz = -Math.cos(az) * toi * buocM - Math.sin(az) * phai * buocM;
    if (cheDo === 'mat-dat') {
      const b = 2;
      const dx = (-Math.sin(az) * toi + Math.cos(az) * phai) * b; const dz = (-Math.cos(az) * toi - Math.sin(az) * phai) * b;
      const nx = may.position.x + dx; const nz = may.position.z + dz; const ny = cao(nx, nz) + ELM_MAT;
      dk.target.x += dx; dk.target.z += dz; dk.target.y += ny - may.position.y;
      may.position.set(nx, ny, nz);
      return;
    }
    dichCho.x += tx; dichCho.z += tz;
  };
  /** Khoảng cách xa nhất lúc này (bản nhúng có giới hạn: theo vết nhìn; còn lại: `dk.maxDistance`). */
  let xaNhat = () => dk.maxDistance;
  /** Nới tạm giới hạn xa nhất (T1 - xoay toàn xã); 0 = không nới. Người dùng tự thao tác là bỏ. */
  let xaMoRong = 0;
  // Nút / phím phóng: mượt quanh tâm nhìn (T1) - cùng đường tiêu với con lăn.
  const phong = (heSo: number) => phongTai(Math.log2(heSo));
  const xoay = (rad: number) => {
    const lech = new THREE.Vector3().subVectors(may.position, dk.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), rad);
    may.position.copy(dk.target).add(lech);
  };
  const veBac = () => {
    // Bản nhúng 3D (R1): bấm la bàn = về Bắc + bỏ nghiêng, có hoạt ảnh.
    if (cuChi === 'nhung' && cheDo === '3d') {
      const kc = may.position.distanceTo(dk.target);
      bay = { t: 0, tg0: dk.target.clone(), tg1: dk.target.clone(), p0: may.position.clone(), p1: dk.target.clone().add(new THREE.Vector3().setFromSphericalCoords(kc, 0.02, 0)) };
      return;
    }
    xoay(-dk.getAzimuthalAngle());
  };

  const coGian = () => {
    const w = khung.clientWidth; const h = khung.clientHeight;
    ve.setSize(w, h, false);
    may.aspect = w / Math.max(1, h);
    may.updateProjectionMatrix();
  };

  // ---- Phóng mượt theo một điểm mặt đất (bản nhúng): cộng dồn log2 tỉ lệ, mỗi khung tiêu một phần (quán tính, không giật trên máy yếu).
  let phongCho = 0;
  const diemPhong = new THREE.Vector3();
  const ndc = new THREE.Vector2(); const tia = new THREE.Raycaster(); const raP = { x: 0, y: 0, z: 0 };
  /** `log2` > 0 = thu ra. Không có tọa độ màn hình -> phóng quanh tâm. */
  const phongTai = (log2: number, cx?: number, cy?: number) => {
    if (cheDo === 'mat-dat') return;
    xaMoRong = 0;
    if (cx === undefined || cy === undefined) diemPhong.copy(dk.target);
    else {
      const r = ve.domElement.getBoundingClientRect();
      ndc.set(((cx - r.left) / Math.max(1, r.width)) * 2 - 1, -((cy - r.top) / Math.max(1, r.height)) * 2 + 1);
      tia.setFromCamera(ndc, may);
      const o = tia.ray.origin; const h = tia.ray.direction;
      if (giaoTiaDiaHinh(o.x, o.y, o.z, h.x, h.y, h.z, cao, raP)) diemPhong.set(raP.x, raP.y, raP.z); else diemPhong.copy(dk.target);
    }
    phongCho = THREE.MathUtils.clamp(phongCho + log2, -6, 6);
  };
  const buocPhong = (dt: number) => {
    if (!phongCho || bay) return;
    // T1: hằng thời gian ~0,11 giây - một nấc lăn đi qua nhiều khung (trước 0,07 giây + nấc 41% = cảm giác "nhảy").
    const k = 1 - Math.exp(-dt * 9);
    let b = phongCho * k;
    if (Math.abs(phongCho - b) < 1e-3) b = phongCho;
    phongCho -= b;
    const kc = may.position.distanceTo(dk.target);
    const f = THREE.MathUtils.clamp(kc * 2 ** b, dk.minDistance, Math.min(dk.maxDistance, xaNhat())) / Math.max(1e-6, kc);
    dk.target.sub(diemPhong).multiplyScalar(f).add(diemPhong);
    may.position.sub(diemPhong).multiplyScalar(f).add(diemPhong);
    if (f === 1) phongCho = 0;
  };

  const huongNhin = new THREE.Vector3();
  /** Bản nhúng gắn vào: quán tính sau khi buông tay, nghiêng, đang nắm kéo. */
  let buocThem: (dt: number) => void = () => {};
  let nghiengNhung: (rad: number) => void = () => {};
  let dangNam = () => false;
  /** Bản nhúng có giới hạn (R1): lò xo kéo về vùng được phép + giới hạn nghiêng / xa cho MapControls. */
  let buocGioiHan: (dt: number) => void = () => {};
  // ---- Phím giữ (T1): mỗi phím nhớ vai trò lúc nhấn (dời / quay) để nhả Shift giữa chừng không kẹt.
  const phim = new Map<string, { vt: 'dich' | 'quay'; t: number }>();
  /** Bước CHẠM (nhấn rồi nhả nhanh): dời ~12% khung / xoay 15 độ / nghiêng 5 độ - tiêu mượt; giữ quá `GIU_MS` thì thành trôi liên tục. */
  const GIU_MS = 220;
  const quayCho = { xoay: 0, nghieng: 0 };
  const tocPhim = { phai: 0, toi: 0, xoay: 0, nghieng: 0 };
  const PHIM_HUONG: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  const nhanPhim = (e: KeyboardEvent, xuong: boolean): boolean => {
    if (!(e.key in PHIM_HUONG)) return false;
    if (!xuong) { phim.delete(e.key); return true; }
    if (cheDo === 'mat-dat' || e.ctrlKey || e.metaKey || e.altKey) return false;
    if (!phim.has(e.key)) {
      phim.set(e.key, { vt: e.shiftKey ? 'quay' : 'dich', t: performance.now() });
      const [p, t] = PHIM_HUONG[e.key];
      if (e.shiftKey) { quayCho.xoay += (-p * 15 * Math.PI) / 180; quayCho.nghieng += (t * 5 * Math.PI) / 180; } else dich(p, t);
    }
    if (!e.shiftKey) xaMoRong = 0;
    return true;
  };
  addEventListener('blur', () => phim.clear());
  /** Dời theo phím (bản nhúng có giới hạn: thay bằng dời có cản). */
  let doiTheoPhim = (dx: number, dz: number) => { dk.target.x += dx; dk.target.z += dz; may.position.x += dx; may.position.z += dz; };
  const nghiengChung = (rad: number) => {
    if (cheDo !== '3d') return;
    const l = new THREE.Vector3().subVectors(may.position, dk.target); const c = new THREE.Spherical().setFromVector3(l);
    c.phi = THREE.MathUtils.clamp(c.phi + rad, 0.02, dk.maxPolarAngle); l.setFromSpherical(c); may.position.copy(dk.target).add(l);
  };
  const buocPhim = (dt: number) => {
    let aP = 0; let aT = 0; let aX = 0; let aN = 0;
    const bay0 = performance.now();
    for (const [k, x] of phim) {
      if (bay0 - x.t < GIU_MS) continue; // còn là CHẠM - bước chạm đang tiêu
      const [p, t] = PHIM_HUONG[k]; if (x.vt === 'dich') { aP += p; aT += t; } else { aX -= p; aN += t; }
    }
    // Bước chạm xoay / nghiêng: tiêu dần (hằng thời gian ~0,1 giây).
    if (quayCho.xoay || quayCho.nghieng) {
      const k = 1 - Math.exp(-dt * 10);
      let x = quayCho.xoay * k; let n = quayCho.nghieng * k;
      if (Math.abs(quayCho.xoay - x) < 1e-4) x = quayCho.xoay; if (Math.abs(quayCho.nghieng - n) < 1e-4) n = quayCho.nghieng;
      quayCho.xoay -= x; quayCho.nghieng -= n;
      if (cheDo !== 'mat-dat' && !bay) { if (x) xoay(x); if (n) (cuChi === 'nhung' ? nghiengNhung : nghiengChung)(n); }
    }
    tocPhim.phai = vanTocPhim(tocPhim.phai, Math.sign(aP), 1, dt); tocPhim.toi = vanTocPhim(tocPhim.toi, Math.sign(aT), 1, dt);
    tocPhim.xoay = vanTocPhim(tocPhim.xoay, Math.sign(aX), 1, dt); tocPhim.nghieng = vanTocPhim(tocPhim.nghieng, Math.sign(aN), 1, dt);
    if (cheDo === 'mat-dat' || bay) return;
    const kc = may.position.distanceTo(dk.target);
    if (tocPhim.phai || tocPhim.toi) {
      // ~45% bề ngang khung mỗi giây ở tốc độ đủ.
      const rong = 2 * kc * Math.tan(THREE.MathUtils.degToRad(may.fov / 2)) * may.aspect * 0.45 * dt;
      const az = Math.atan2(may.position.x - dk.target.x, may.position.z - dk.target.z);
      doiTheoPhim((-Math.sin(az) * tocPhim.toi + Math.cos(az) * tocPhim.phai) * rong, (-Math.cos(az) * tocPhim.toi - Math.sin(az) * tocPhim.phai) * rong);
    }
    if (tocPhim.xoay) xoay(tocPhim.xoay * 1.2 * dt);
    if (tocPhim.nghieng) (cuChi === 'nhung' ? nghiengNhung : nghiengChung)(tocPhim.nghieng * 0.7 * dt);
  };
  const buocDich = (dt: number) => {
    if (!dichCho.x && !dichCho.z) return;
    if (cheDo === 'mat-dat' || bay) { dichCho.x = 0; dichCho.z = 0; return; }
    const k = 1 - Math.exp(-dt * 10);
    let dx = dichCho.x * k; let dz = dichCho.z * k;
    if (Math.hypot(dichCho.x - dx, dichCho.z - dz) < 0.05) { dx = dichCho.x; dz = dichCho.z; }
    dichCho.x -= dx; dichCho.z -= dz;
    doiTheoPhim(dx, dz);
  };

  const buoc = (dt0: number) => {
    // Mốc rAF của khung đầu có thể SỚM hơn `performance.now()` lúc tạo (dựng nặng giữa chừng) -> dt âm làm bay / lò xo ngoại suy ra xa.
    const dt = Math.max(0, dt0);
    buocPhim(dt);
    buocDich(dt);
    buocPhong(dt);
    buocThem(dt);
    buocGioiHan(dt);
    if (bay) {
      bay.t = Math.min(1, bay.t + dt / 0.6);
      const k = bay.t < 0.5 ? 2 * bay.t * bay.t : 1 - (-2 * bay.t + 2) ** 2 / 2;
      dk.target.lerpVectors(bay.tg0, bay.tg1, k);
      may.position.lerpVectors(bay.p0, bay.p1, k);
      if (bay.t >= 1) bay = null;
    }
    dk.update();
    // Bám mặt đất: tâm xoay luôn ở mặt đất (dời trên vùng núi không chui xuống đất).
    if (cheDo !== 'mat-dat' && !bay) {
      const y = cao(dk.target.x, dk.target.z);
      if (Math.abs(y - dk.target.y) > 0.5) {
        const d = y - dk.target.y;
        // Bản nhúng: trượt tâm xoay DỌC TIA NHÌN (camera đứng yên) -> hình trên màn không trôi khỏi ngón tay / con trỏ vừa kéo.
        huongNhin.subVectors(dk.target, may.position).normalize();
        if (cuChi === 'nhung' && huongNhin.y < -0.2) dk.target.addScaledVector(huongNhin, (d * 0.2) / huongNhin.y);
        else { dk.target.y += d * 0.2; may.position.y += d * 0.2; }
      }
      const toiThieu = cao(may.position.x, may.position.z) + 3;
      if (may.position.y < toiThieu) may.position.y = toiThieu;
    }
  };

  // ---- Cử chỉ hợp tác (bản nhúng). Nghe ở pha BẮT trên khung cha: chặn trước khi tới canvas của MapControls; KHÔNG preventDefault
  // nên trình duyệt cuộn trang chủ như thường.
  let kich = cuChi === 'tu-do';
  const datKichHoat = (b: boolean) => {
    if (cuChi === 'tu-do' || b === kich) return;
    kich = b;
    ve.domElement.style.touchAction = b ? 'none' : cuChi === 'nhung' ? 'pan-y' : 'pan-x pan-y';
    tc.doiKichHoat?.(b);
  };
  if (cuChi === 'nhung') {
    ve.domElement.style.touchAction = 'pan-y';
    // ==== THAO TÁC THỐNG NHẤT MỌI THIẾT BỊ (bổ sung 21/10/2026). Một lõi "NẮM MẶT ĐẤT" chung cho chuột trái, một ngón, hai ngón, vuốt
    // bàn di chuột: điểm đất dưới tay / con trỏ luôn đi theo tay (dời đúng như kéo bản đồ 2D), buông tay có quán tính.
    //   Chuột:        kéo trái = dời · kéo phải / Ctrl + kéo = xoay + nghiêng (MapControls) · lăn = phóng
    //   Bàn di chuột: vuốt hai ngón = dời · chụm = phóng · Alt + vuốt = xoay (ngang) / nghiêng (dọc) · Safari: xoay hai ngón = xoay
    //   Cảm ứng:      một ngón (sau khi chạm) = dời · hai ngón = dời + phóng + xoay · ba ngón vuốt dọc = nghiêng · chạm đúp = phóng
    // MapControls chỉ còn nhận nút phải / giữa / Ctrl + trái của chuột.
    const raMat = { x: 0, y: 0, z: 0 };
    /** Ma trận camera chỉ được cập nhật khi vẽ; nhiều sự kiện trong MỘT khung (máy chậm, bàn di chuột dày) phải chiếu tia từ vị trí MỚI. */
    const dongBoMay = () => { may.lookAt(dk.target); may.updateMatrixWorld(); };
    /** Tia qua điểm màn hình cắt mặt phẳng ngang y = `y` -> `raMat`; tia không đi xuống thì false. */
    const quaMatPhang = (cx: number, cy: number, y: number) => {
      dongBoMay();
      const r = ve.domElement.getBoundingClientRect();
      ndc.set(((cx - r.left) / Math.max(1, r.width)) * 2 - 1, -((cy - r.top) / Math.max(1, r.height)) * 2 + 1);
      tia.setFromCamera(ndc, may);
      const o = tia.ray.origin; const h = tia.ray.direction;
      if (h.y > -1e-4) return false;
      const t = (y - o.y) / h.y;
      if (t <= 0) return false;
      raMat.x = o.x + h.x * t; raMat.y = y; raMat.z = o.z + h.z * t;
      return true;
    };
    /** Điểm mặt đất dưới điểm màn hình (địa hình; trượt khỏi địa hình thì mặt phẳng qua tâm) -> `ra`. */
    const diemDat = (cx: number, cy: number, ra: THREE.Vector3) => {
      dongBoMay();
      const r = ve.domElement.getBoundingClientRect();
      ndc.set(((cx - r.left) / Math.max(1, r.width)) * 2 - 1, -((cy - r.top) / Math.max(1, r.height)) * 2 + 1);
      tia.setFromCamera(ndc, may);
      const o = tia.ray.origin; const h = tia.ray.direction;
      if (giaoTiaDiaHinh(o.x, o.y, o.z, h.x, h.y, h.z, cao, raP)) ra.set(raP.x, raP.y, raP.z);
      else if (quaMatPhang(cx, cy, dk.target.y)) ra.set(raMat.x, raMat.y, raMat.z);
      else ra.copy(dk.target);
    };
    const nam = new THREE.Vector3();
    const TRUC_Y = new THREE.Vector3(0, 1, 0);
    const lech = new THREE.Vector3(); const cau = new THREE.Spherical();
    const doiNgang = (dx: number, dz: number) => { dk.target.x += dx; dk.target.z += dz; may.position.x += dx; may.position.z += dz; };

    // ==== GIỚI HẠN KHUNG NHÌN (R1). Trạng thái camera đọc thẳng từ vị trí (không đợi MapControls cập nhật số).
    const hop = tc.gioiHan;
    const ts: ThongSoMay = { fovDoc: 0, tiLe: 1 };
    const docMay = () => { ts.fovDoc = THREE.MathUtils.degToRad(may.fov); ts.tiLe = may.aspect; lech.subVectors(may.position, dk.target); cau.setFromVector3(lech); };
    // Khung ẩn / chưa có cỡ (tỉ lệ khung vô nghĩa -> giới hạn sai): tạm không áp.
    const coGioiHan = () => !!hop && cheDo === '3d' && ve.domElement.clientWidth >= 16 && ve.domElement.clientHeight >= 16;
    const bien0 = { x: 0, z: 0 }; const bien1 = { x: 0, z: 0 };
    if (hop) {
      xaNhat = () => { if (!coGioiHan()) return dk.maxDistance; docMay(); return Math.max(xaMoRong, xaToiDa(hop, ts, cau.theta)); };
      kepDich = (tg, l) => {
        if (!coGioiHan()) return;
        ts.fovDoc = THREE.MathUtils.degToRad(may.fov); ts.tiLe = may.aspect;
        const c = new THREE.Spherical().setFromVector3(l);
        // Đích giữ độ nghiêng, chỉ lùi khoảng cách cho vết nhìn lọt vùng; rồi kẹp tâm.
        c.radius = THREE.MathUtils.clamp(c.radius, dk.minDistance, Math.min(dk.maxDistance, Math.max(xaMoRong, xaToiDa(hop, ts, c.theta, c.phi))));
        l.setFromSpherical(c);
        kepTam(hop, ts, c.radius, c.phi, c.theta, tg.x, tg.z, bien0);
        tg.set(bien0.x, cao(bien0.x, bien0.z), bien0.z);
      };
    }
    /** Dời ngang có CẢN khi đang kéo ra ngoài vùng; trả về phần dời thật (để điểm nắm trượt theo phần bị cản). */
    const daDoi = { x: 0, z: 0 };
    const doiCan = (dx: number, dz: number) => {
      if (!hop || !coGioiHan()) { doiNgang(dx, dz); daDoi.x = dx; daDoi.z = dz; return daDoi; }
      docMay();
      const x = dk.target.x; const z = dk.target.z;
      kepTam(hop, ts, cau.radius, cau.phi, cau.theta, x, z, bien0);
      kepTam(hop, ts, cau.radius, cau.phi, cau.theta, x + dx, z + dz, bien1);
      daDoi.x = doiCoCan(x, dx, bien0.x, bien1.x) - x; daDoi.z = doiCoCan(z, dz, bien0.z, bien1.z) - z;
      doiNgang(daDoi.x, daDoi.z);
      return daDoi;
    };
    // Phím / nút dời (T1) cũng có cản khi ra ngoài vùng; lò xo kéo về khi thôi.
    doiTheoPhim = (dx, dz) => { doiCan(dx, dz); };
    // Quán tính khi buông (đơn vị thế giới / giây), tắt dần.
    let vx = 0; let vz = 0; let tKeo = 0;
    const dungQuanTinh = () => { vx = 0; vz = 0; };
    /** Kéo điểm nắm về đúng dưới (cx, cy). Quá biên: bản đồ chỉ đi một phần, điểm nắm trượt theo (lần kéo sau không bù lại phần bị cản). */
    const keoNamToi = (cx: number, cy: number) => {
      if (!quaMatPhang(cx, cy, nam.y)) return;
      const dx = nam.x - raMat.x; const dz = nam.z - raMat.z;
      const d = doiCan(dx, dz);
      nam.x -= dx - d.x; nam.z -= dz - d.z;
      const t = performance.now(); const dt = Math.max(8, t - tKeo) / 1000; tKeo = t;
      vx = vx * 0.4 + (d.x / dt) * 0.6; vz = vz * 0.4 + (d.z / dt) * 0.6;
    };
    /** Buông tay: còn đang lướt (lần kéo cuối < 60 ms) thì giữ quán tính. */
    const buong = () => { if (performance.now() - tKeo > 60) dungQuanTinh(); };
    /** Xả quán tính MapControls (vừa xoay / dời bằng nó) - không thì nó tiếp tục trôi khi tay đang nắm bản đồ. */
    const xaMc = () => { dk.enableDamping = false; dk.update(); dk.enableDamping = true; };
    const batDauNam = (cx: number, cy: number) => { xaMoRong = 0; xaMc(); bay = null; phongCho = 0; dungQuanTinh(); tKeo = performance.now(); diemDat(cx, cy, nam); };
    /** Xoay quanh trục đứng qua `p` (rad, dương = ngược chiều kim đồng hồ nhìn từ trên). */
    const tamQuay = new THREE.Vector3();
    const xoayQuanh = (rad: number, p: THREE.Vector3) => {
      tamQuay.copy(p); // p có thể chính là dk.target
      dk.target.sub(tamQuay).applyAxisAngle(TRUC_Y, rad).add(tamQuay);
      may.position.sub(tamQuay).applyAxisAngle(TRUC_Y, rad).add(tamQuay);
    };
    /** Phóng tức thì quanh `p`: khoảng cách camera nhân `f` (giữ trong giới hạn). */
    const phongQuanh = (f: number, p: THREE.Vector3) => {
      const kc = may.position.distanceTo(dk.target);
      // Có giới hạn: chụm thu quá xa nhất thì cản (buông tay lò xo kéo về).
      const muon = hop && coGioiHan() ? kcCoCan(kc * f, xaNhat()) : kc * f;
      const k = THREE.MathUtils.clamp(muon, dk.minDistance, dk.maxDistance) / Math.max(1e-6, kc);
      tamQuay.copy(p);
      dk.target.sub(tamQuay).multiplyScalar(k).add(tamQuay);
      may.position.sub(tamQuay).multiplyScalar(k).add(tamQuay);
    };
    nghiengNhung = (rad: number) => {
      if (cheDo !== '3d') return;
      lech.subVectors(may.position, dk.target); cau.setFromVector3(lech);
      cau.phi = THREE.MathUtils.clamp(cau.phi + rad, 0.02, dk.maxPolarAngle);
      lech.setFromSpherical(cau); may.position.copy(dk.target).add(lech);
    };
    buocThem = (dt: number) => {
      if (!vx && !vz) return;
      if (dangNam()) return;
      const d = doiCan(vx * dt, vz * dt);
      // Quán tính đâm vào biên: bị cản thì hãm mạnh (lò xo ở `buocGioiHan` kéo về).
      const bi = Math.abs(d.x - vx * dt) + Math.abs(d.z - vz * dt) > 1e-6;
      const k = Math.exp(-dt * (bi ? 14 : 4)); vx *= k; vz *= k;
      if (Math.hypot(vx, vz) < may.position.distanceTo(dk.target) * 0.01) dungQuanTinh();
    };
    if (hop) {
      buocGioiHan = (dt: number) => {
        if (!coGioiHan()) return;
        docMay();
        const xa = Math.max(xaMoRong, xaToiDa(hop, ts, cau.theta));
        // Xa thì bớt nghiêng: MapControls kẹp độ nghiêng ngay ở `dk.update()` (thu xa dần -> nghiêng giảm dần, mượt theo phóng); dolly
        // chuột giữa được vượt một chút rồi lò xo kéo về.
        dk.maxPolarAngle = Math.max(0.02, nghiengToiDa(hop, ts, Math.min(cau.radius, xa), cau.theta, NGHIENG_3D));
        dk.maxDistance = xa * 1.3;
        if (bay || dangNam()) return;
        const k = heSoLoXo(dt);
        if (cau.radius > xa * 1.0005) { cau.radius += (xa - cau.radius) * k; lech.setFromSpherical(cau); may.position.copy(dk.target).add(lech); }
        kepTam(hop, ts, cau.radius, cau.phi, cau.theta, dk.target.x, dk.target.z, bien0);
        const ex = bien0.x - dk.target.x; const ez = bien0.z - dk.target.z;
        if (Math.abs(ex) > 0.05 || Math.abs(ez) > 0.05) {
          // Lò xo chỉ kéo VỀ: quán tính còn đi ra ngoài thì bỏ phần đó.
          if (ex * vx < 0) vx = 0; if (ez * vz < 0) vz = 0;
          doiNgang(ex * k, ez * k);
        }
      };
    }

    // ---- Lăn: con lăn chuột / chụm = phóng; vuốt hai ngón bàn di chuột = DỜI (Alt: xoay / nghiêng). Pha BẮT trên khung (cả trên nhãn).
    const phanLoai = taoBoPhanLoaiLan();
    let tVuot = -1e9; let vuotX = 0; let vuotY = 0;
    // Chuỗi vuốt bàn di chuột đang diễn ra cũng là "đang nắm": lò xo giới hạn chờ tới khi vuốt dừng.
    const dangVuot = () => performance.now() - tVuot < 200;
    khung.addEventListener('wheel', (e) => {
      e.preventDefault(); e.stopPropagation();
      dungQuanTinh();
      const loai = phanLoai({ deltaX: e.deltaX, deltaY: e.deltaY, deltaMode: e.deltaMode, ctrlKey: e.ctrlKey, wheelDeltaY: (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY, t: e.timeStamp });
      if (loai !== 'ban-di' || e.altKey) tVuot = -1e9; // chuỗi vuốt-dời bị ngắt: lần vuốt sau nắm lại từ đầu
      if (loai === 'ban-di' && cheDo !== 'mat-dat') {
        if (e.altKey) { xoayQuanh(-e.deltaX * 0.005, dk.target); nghiengNhung(e.deltaY * 0.004); return; }
        // Như kéo bằng tay: đầu chuỗi vuốt NẮM điểm địa hình dưới con trỏ, rồi đưa nó tới (con trỏ - tổng delta của chuỗi) - ở góc nghiêng
        // phối cảnh làm các điểm trên màn đi không đều, nắm một điểm cố định mới khớp đúng tay.
        if (e.timeStamp - tVuot > 180) { xaMc(); bay = null; diemDat(e.clientX, e.clientY, nam); vuotX = 0; vuotY = 0; }
        tVuot = e.timeStamp;
        vuotX += e.deltaX; vuotY += e.deltaY;
        if (quaMatPhang(e.clientX - vuotX, e.clientY - vuotY, nam.y)) { const dx = nam.x - raMat.x; const dz = nam.z - raMat.z; const d = doiCan(dx, dz); nam.x -= dx - d.x; nam.z -= dz - d.z; }
        return;
      }
      // T1: một nấc con lăn = x1,2 (trước ~x1,41 - quá nhanh, khó dừng đúng chỗ); chụm bàn di chuột theo delta thật (`log2Lan`).
      phongTai(log2Lan(e.deltaY, e.deltaMode, khung.clientHeight, loai === 'chum'), e.clientX, e.clientY);
    }, { capture: true, passive: false });

    // ---- Safari macOS: chụm / xoay hai ngón trên bàn di chuột là `gesture*` (không phải wheel). iOS cũng gửi kèm sự kiện chạm - lúc có
    // ngón chạm thì bỏ qua (đã xử lý bằng touch bên dưới).
    type CuChiSafari = Event & { scale: number; rotation: number; clientX: number; clientY: number };
    let gs = { s: 1, r: 0 };
    khung.addEventListener('gesturestart', (e) => {
      e.preventDefault();
      if (soCham) return;
      const g = e as CuChiSafari;
      gs = { s: 1, r: 0 };
      batDauNam(g.clientX, g.clientY);
    }, { passive: false });
    khung.addEventListener('gesturechange', (e) => {
      e.preventDefault();
      const g = e as CuChiSafari;
      if (soCham || cheDo === 'mat-dat' || !g.scale) return;
      phongQuanh(gs.s / g.scale, nam);
      xoayQuanh(((g.rotation - gs.r) * Math.PI) / 180, nam);
      gs = { s: g.scale, r: g.rotation };
    }, { passive: false });
    khung.addEventListener('gestureend', (e) => e.preventDefault(), { passive: false });

    // ---- Chuột trái (không phím bổ trợ) trên mặt bản đồ = nắm kéo; nút / nhãn đi qua; nút phải / Ctrl + trái để MapControls xoay.
    let chuot: number | null = null;
    let soCham = 0;
    dangNam = () => chuot !== null || soCham > 0 || dangVuot() || phim.size > 0;
    khung.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      dungQuanTinh();
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.target !== ve.domElement || cheDo === 'mat-dat') return;
      e.stopPropagation();
      batDauNam(e.clientX, e.clientY);
      chuot = e.pointerId;
      ve.domElement.setPointerCapture(e.pointerId);
    }, { capture: true });
    khung.addEventListener('pointermove', (e) => { if (e.pointerId === chuot) { e.stopPropagation(); keoNamToi(e.clientX, e.clientY); } }, { capture: true });
    const thaChuot = (e: PointerEvent) => {
      if (e.pointerId !== chuot) return;
      e.stopPropagation();
      chuot = null;
      if (ve.domElement.hasPointerCapture(e.pointerId)) ve.domElement.releasePointerCapture(e.pointerId);
      buong();
    };
    khung.addEventListener('pointerup', thaChuot, { capture: true });
    khung.addEventListener('pointercancel', thaChuot, { capture: true });

    // ---- Chạm. Con trỏ (pointer) chỉ để nhận chạm / chạm đúp / lời nhắc; dời / phóng / xoay theo sự kiện TOUCH (vẫn tới đủ khi trình duyệt
    // đã hủy pointer vì ngón đầu nhích). MapControls KHÔNG nhận ngón nào. Chưa kích hoạt: một ngón nhường cuộn trang chủ.
    interface Ngon { x0: number; y0: number; x: number; y: number }
    const ngon = new Map<number, Ngon>();
    let hai = false; let diChuyen = false; let tDau = 0; let daNhac = false;
    let chamTruoc = { t: -1e9, x: 0, y: 0 };
    khung.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      e.stopPropagation();
      if (!ngon.size && !soCham) { hai = false; diChuyen = false; daNhac = false; tDau = performance.now(); }
      ngon.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
    }, { capture: true });
    khung.addEventListener('pointermove', (e) => {
      const n = ngon.get(e.pointerId); if (!n) return;
      e.stopPropagation();
      n.x = e.clientX; n.y = e.clientY;
      if (Math.hypot(n.x - n.x0, n.y - n.y0) > 12) diChuyen = true;
      if (!kich && !hai && diChuyen && !daNhac && ngon.size === 1) { daNhac = true; tc.nhac?.('Dùng hai ngón để phóng / dời bản đồ'); }
    }, { capture: true });
    const len = (e: PointerEvent) => {
      const n = ngon.get(e.pointerId); if (!n) return;
      e.stopPropagation();
      ngon.delete(e.pointerId);
      if (ngon.size || hai) return;
      const t = performance.now();
      if (e.type !== 'pointerup' || diChuyen || t - tDau >= 400) return;
      if (t - chamTruoc.t < 350 && Math.hypot(n.x - chamTruoc.x, n.y - chamTruoc.y) < 30) { phongTai(-1, n.x, n.y); chamTruoc = { t: -1e9, x: 0, y: 0 }; }
      else chamTruoc = { t, x: n.x, y: n.y };
      datKichHoat(true);
    };
    khung.addEventListener('pointerup', len, { capture: true });
    khung.addEventListener('pointercancel', len, { capture: true });

    const timCham = (ds: TouchList, id: number): Touch | null => { for (let i = 0; i < ds.length; i += 1) if (ds[i].identifier === id) return ds[i]; return null; };
    // Một ngón (đã kích hoạt).
    let motNgon = -1;
    // Hai ngón (R1): cặp ngón, vị trí / khoảng cách / góc lúc đặt; ý định nhận trong vài điểm ảnh đầu rồi KHÓA tới khi đổi số ngón.
    let cap: [number, number] = [-1, -1];
    let kcGoc = 1; let dGoc = 1; let gocTruoc = 0; let yTruoc = 0;
    let yDinh: YDinh = 'cho';
    const dau: HaiNgon = { ax: 0, ay: 0, bx: 0, by: 0 }; const nay: HaiNgon = { ax: 0, ay: 0, bx: 0, by: 0 };
    let tHai = 0; let mHai0x = 0; let mHai0y = 0; let dHai0 = 0; let haiDi = false;
    // Ba ngón: nghiêng theo độ dời dọc trung bình.
    let yBa = 0;
    const tbY = (ds: TouchList) => { let y = 0; for (let i = 0; i < ds.length; i += 1) y += ds[i].clientY; return y / ds.length; };
    const batDauHai = (ds: TouchList) => {
      const a = ds[0]; const b = ds[1];
      cap = [a.identifier, b.identifier];
      batDauNam((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      dGoc = Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
      kcGoc = may.position.distanceTo(dk.target);
      gocTruoc = Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX);
      yTruoc = (a.clientY + b.clientY) / 2;
      dau.ax = a.clientX; dau.ay = a.clientY; dau.bx = b.clientX; dau.by = b.clientY;
      yDinh = 'cho';
      yBa = tbY(ds);
    };
    const buocHai = (ds: TouchList) => {
      const a = timCham(ds, cap[0]); const b = timCham(ds, cap[1]);
      if (!a || !b) { batDauHai(ds); return; }
      const mx = (a.clientX + b.clientX) / 2; const my = (a.clientY + b.clientY) / 2;
      const d = Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
      if (Math.hypot(mx - mHai0x, my - mHai0y) > 12 || Math.abs(d - dHai0) > 12) haiDi = true;
      const goc = Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX);
      if (yDinh === 'cho') {
        nay.ax = a.clientX; nay.ay = a.clientY; nay.bx = b.clientX; nay.by = b.clientY;
        yDinh = nhanYDinh(dau, nay);
        if (yDinh === 'cho') return;
        haiDi = true;
        khung.dataset.yDinh = yDinh; // bài thử đọc
      }
      // Đã khóa: áp CẢ phần đã đi từ lúc đặt ngón (bản đồ bắt kịp ngón ngay, không tụt lại một ngưỡng).
      if (yDinh === 'phong') phongQuanh((kcGoc * dGoc) / d / Math.max(1e-6, may.position.distanceTo(dk.target)), nam); // quanh điểm dưới trung điểm
      // Vặn: ngón quay theo chiều kim đồng hồ trên màn -> bản đồ quay theo; quanh TÂM nhìn (tâm + tầm nhìn không đổi).
      else if (yDinh === 'xoay') { xoayQuanh(gocLech(goc, gocTruoc), dk.target); gocTruoc = goc; }
      // Hai ngón kéo dọc: lên = nghiêng thêm (nhìn về chân trời), xuống = nhìn thẳng xuống - cùng chiều kéo dọc camera trò chơi.
      else if (yDinh === 'nghieng') { nghiengNhung((yTruoc - my) * 0.005); yTruoc = my; }
      // Kéo: điểm nắm trở lại đúng dưới trung điểm hai ngón.
      else keoNamToi(mx, my);
    };
    khung.addEventListener('touchstart', (e) => {
      soCham = e.touches.length;
      dungQuanTinh();
      if (cheDo === 'mat-dat') return;
      if (soCham === 1) {
        motNgon = -1;
        if (kich) { const t = e.touches[0]; motNgon = t.identifier; batDauNam(t.clientX, t.clientY); }
        return;
      }
      if (e.cancelable) e.preventDefault();
      motNgon = -1; hai = true;
      if (!tHai) { tHai = performance.now(); haiDi = false; const a = e.touches[0]; const b = e.touches[1]; mHai0x = (a.clientX + b.clientX) / 2; mHai0y = (a.clientY + b.clientY) / 2; dHai0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
      batDauHai(e.touches);
    }, { passive: false });
    khung.addEventListener('touchmove', (e) => {
      if (e.touches.length >= 3 && tHai) {
        if (e.cancelable) e.preventDefault();
        const y = tbY(e.touches);
        nghiengNhung((yBa - y) * 0.006); yBa = y; haiDi = true;
        return;
      }
      if (e.touches.length >= 2 && tHai) { if (e.cancelable) e.preventDefault(); buocHai(e.touches); return; }
      if (motNgon >= 0) { const t = timCham(e.touches, motNgon); if (t) { if (e.cancelable) e.preventDefault(); keoNamToi(t.clientX, t.clientY); } }
    }, { passive: false });
    const hetCham = (e: TouchEvent) => {
      soCham = e.touches.length;
      if (motNgon >= 0 && !timCham(e.touches, motNgon)) { motNgon = -1; buong(); }
      if (!tHai) return;
      if (soCham >= 2) { batDauHai(e.touches); return; }
      if (soCham) return; // còn một ngón: giữ chặn tới khi nhấc hết
      buong();
      // Chạm hai ngón (không kéo / chụm / vặn, nhanh) = thu ra; xong cử chỉ nhiều ngón thì bật luôn dời một ngón.
      if (!haiDi && performance.now() - tHai < 400) { dungQuanTinh(); phongTai(1); }
      tHai = 0;
      datKichHoat(true);
    };
    khung.addEventListener('touchend', hetCham);
    khung.addEventListener('touchcancel', hetCham);
    addEventListener('blur', () => datKichHoat(false));
  }
  if (cuChi === 'hop-tac') {
    ve.domElement.style.touchAction = 'pan-x pan-y';
    khung.addEventListener('wheel', (e) => {
      if (kich || e.ctrlKey || e.metaKey) return;
      e.stopPropagation();
      tc.nhac?.('Ctrl + cuộn để phóng bản đồ');
    }, { capture: true });
    let cham: { x: number; y: number; t: number } | null = null;
    khung.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') { datKichHoat(true); return; }
      if (kich) return;
      e.stopPropagation();
      cham = { x: e.clientX, y: e.clientY, t: performance.now() };
    }, { capture: true });
    khung.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'mouse' || kich || !cham) return;
      const go = Math.hypot(e.clientX - cham.x, e.clientY - cham.y) < 12 && performance.now() - cham.t < 500;
      cham = null;
      if (go) datKichHoat(true); else tc.nhac?.('Chạm để điều khiển bản đồ');
    }, { capture: true });
    khung.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' && !kich) e.stopPropagation(); }, { capture: true });
    khung.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') datKichHoat(false); });
    // Rời khung theo cách khác: bấm ra trang chủ (cửa sổ khung mất tiêu điểm) hoặc chuột ra khỏi tài liệu.
    addEventListener('blur', () => datKichHoat(false));
    document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) datKichHoat(false); });
  }

  apGioiHan();
  return { ve, may, dk, cheDo: () => cheDo, datCheDo, bayToi, moRongXa: (kc) => { xaMoRong = kc; }, dich, phong, xoay, nhanPhim, nghieng: (rad) => nghiengNhung(rad), veBac, phuongVi: () => dk.getAzimuthalAngle(), coGian, buoc, kichHoat: () => kich, datKichHoat };
};

/** Mét trên mỗi điểm ảnh ở tâm màn hình (cho thước tỉ lệ). */
export const metMoiDiemAnh = (may: THREE.PerspectiveCamera, tg: THREE.Vector3, caoManHinh: number): number => {
  const kc = may.position.distanceTo(tg);
  return (2 * kc * Math.tan(THREE.MathUtils.degToRad(may.fov / 2))) / Math.max(1, caoManHinh);
};

/** Độ dài "tròn" đẹp cho thước (1, 2, 5 x 10^n) không vượt `toiDa` mét. */
export const doDaiDep = (toiDa: number): number => {
  const mu = 10 ** Math.floor(Math.log10(Math.max(toiDa, 1e-6)));
  for (const k of [5, 2, 1]) if (k * mu <= toiDa) return k * mu;
  return mu;
};
