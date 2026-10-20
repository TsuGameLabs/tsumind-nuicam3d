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
 */
import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';

export type CheDoNhin = '2d' | '3d' | 'mat-dat';

export interface KhungNhin {
  ve: THREE.WebGLRenderer;
  may: THREE.PerspectiveCamera;
  dk: MapControls;
  cheDo: () => CheDoNhin;
  datCheDo: (m: CheDoNhin) => void;
  bayToi: (x: number, z: number, kc?: number) => void;
  dich: (phai: number, toi: number) => void;
  phong: (heSo: number) => void;
  xoay: (rad: number) => void;
  veBac: () => void;
  /** Góc phương vị (rad): 0 = trên màn hình là hướng Bắc (-z). */
  phuongVi: () => number;
  coGian: () => void;
  /** Gọi mỗi khung: hoạt ảnh bay + đi bộ chế độ mặt đất. */
  buoc: (dt: number) => void;
  /** Cử chỉ hợp tác: đang nhận con lăn / chạm chưa. Không bật `hopTac` thì luôn true. */
  kichHoat: () => boolean;
  datKichHoat: (b: boolean) => void;
}

export interface TuyChonKhungNhin {
  hopTac?: boolean;
  /** Lời nhắc khi cử chỉ bị nhường cho trang chủ (cuộn không Ctrl, chạm khi chưa bật). */
  nhac?: (chu: string) => void;
  /** Báo khi trạng thái kích hoạt đổi (hiện / ẩn nút "thôi điều khiển"). */
  doiKichHoat?: (b: boolean) => void;
}

const ELM_MAT = 1.7;

export const taoKhungNhin = (khung: HTMLElement, cao: (x: number, z: number) => number, batDau: { x: number; z: number }, tc: TuyChonKhungNhin = {}): KhungNhin => {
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
    else if (cheDo === '3d') { dk.minPolarAngle = 0; dk.maxPolarAngle = Math.PI * 0.47; }
    else { dk.minPolarAngle = Math.PI * 0.15; dk.maxPolarAngle = Math.PI * 0.85; }
    dk.minDistance = cheDo === 'mat-dat' ? 0.5 : 8;
    dk.maxDistance = cheDo === 'mat-dat' ? 0.5 : 16000;
    // Mặt đất: kéo trái = nhìn quanh (xoay), không dời.
    dk.mouseButtons = cheDo === 'mat-dat'
      ? { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }
      : { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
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
  const bayToi = (x: number, z: number, kc?: number) => {
    if (cheDo === 'mat-dat') datCheDo(truocMatDat?.cd ?? '3d');
    const lech = new THREE.Vector3().subVectors(may.position, dk.target);
    if (kc) lech.setLength(kc);
    const tg1 = new THREE.Vector3(x, cao(x, z), z);
    bay = { t: 0, tg0: dk.target.clone(), tg1, p0: may.position.clone(), p1: tg1.clone().add(lech) };
  };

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
    dk.target.x += tx; dk.target.z += tz; dk.target.y = cao(dk.target.x, dk.target.z);
    may.position.x += tx; may.position.z += tz;
  };
  const phong = (heSo: number) => {
    if (cheDo === 'mat-dat') return;
    const lech = new THREE.Vector3().subVectors(may.position, dk.target);
    const l = THREE.MathUtils.clamp(lech.length() * heSo, dk.minDistance, dk.maxDistance);
    may.position.copy(dk.target).add(lech.setLength(l));
  };
  const xoay = (rad: number) => {
    const lech = new THREE.Vector3().subVectors(may.position, dk.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), rad);
    may.position.copy(dk.target).add(lech);
  };
  const veBac = () => xoay(-dk.getAzimuthalAngle());

  const coGian = () => {
    const w = khung.clientWidth; const h = khung.clientHeight;
    ve.setSize(w, h, false);
    may.aspect = w / Math.max(1, h);
    may.updateProjectionMatrix();
  };

  const buoc = (dt: number) => {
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
      if (Math.abs(y - dk.target.y) > 0.5) { const d = y - dk.target.y; dk.target.y += d * 0.2; may.position.y += d * 0.2; }
      const toiThieu = cao(may.position.x, may.position.z) + 3;
      if (may.position.y < toiThieu) may.position.y = toiThieu;
    }
  };

  // ---- Cử chỉ hợp tác (bản nhúng). Nghe ở pha BẮT trên khung cha: chặn trước khi tới canvas của MapControls; KHÔNG preventDefault
  // nên trình duyệt cuộn trang chủ như thường.
  let kich = !tc.hopTac;
  const datKichHoat = (b: boolean) => {
    if (!tc.hopTac || b === kich) return;
    kich = b;
    ve.domElement.style.touchAction = b ? 'none' : 'pan-x pan-y';
    tc.doiKichHoat?.(b);
  };
  if (tc.hopTac) {
    ve.domElement.style.touchAction = 'pan-x pan-y';
    khung.addEventListener('wheel', (e) => {
      if (kich || e.ctrlKey || e.metaKey) return;
      e.stopPropagation();
      tc.nhac?.('Giữ Ctrl (⌘ trên Mac) khi cuộn, hoặc bấm vào bản đồ trước, để phóng to / thu nhỏ.');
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
      if (go) datKichHoat(true); else tc.nhac?.('Chạm một lần vào bản đồ để bật điều khiển (một ngón dời, hai ngón phóng / xoay).');
    }, { capture: true });
    khung.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' && !kich) e.stopPropagation(); }, { capture: true });
    khung.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') datKichHoat(false); });
    // Rời khung theo cách khác: bấm ra trang chủ (cửa sổ khung mất tiêu điểm) hoặc chuột ra khỏi tài liệu.
    addEventListener('blur', () => datKichHoat(false));
    document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) datKichHoat(false); });
  }

  apGioiHan();
  return { ve, may, dk, cheDo: () => cheDo, datCheDo, bayToi, dich, phong, xoay, veBac, phuongVi: () => dk.getAzimuthalAngle(), coGian, buoc, kichHoat: () => kich, datKichHoat };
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
