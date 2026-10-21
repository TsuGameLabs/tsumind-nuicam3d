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
 */
import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { giaoTiaDiaHinh } from '../loi/tia-dia-hinh';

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
}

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
    else if (cheDo === '3d') { dk.minPolarAngle = 0; dk.maxPolarAngle = Math.PI * 0.47; }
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

  // ---- Phóng mượt theo một điểm mặt đất (bản nhúng): cộng dồn log2 tỉ lệ, mỗi khung tiêu một phần (quán tính, không giật trên máy yếu).
  let phongCho = 0;
  const diemPhong = new THREE.Vector3();
  const ndc = new THREE.Vector2(); const tia = new THREE.Raycaster(); const raP = { x: 0, y: 0, z: 0 };
  /** `log2` > 0 = thu ra. Không có tọa độ màn hình -> phóng quanh tâm. */
  const phongTai = (log2: number, cx?: number, cy?: number) => {
    if (cheDo === 'mat-dat') return;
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
    const k = 1 - Math.exp(-dt * 14);
    let b = phongCho * k;
    if (Math.abs(phongCho - b) < 1e-3) b = phongCho;
    phongCho -= b;
    const kc = may.position.distanceTo(dk.target);
    const f = THREE.MathUtils.clamp(kc * 2 ** b, dk.minDistance, dk.maxDistance) / Math.max(1e-6, kc);
    dk.target.sub(diemPhong).multiplyScalar(f).add(diemPhong);
    may.position.sub(diemPhong).multiplyScalar(f).add(diemPhong);
    if (f === 1) phongCho = 0;
  };

  const huongNhin = new THREE.Vector3();
  const buoc = (dt: number) => {
    buocPhong(dt);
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
    // Con lăn: luôn của bản đồ. Nghe ở pha BẮT trên khung (cả khi con trỏ trên nhãn / nút), chặn MapControls (tự phóng mượt).
    khung.addEventListener('wheel', (e) => {
      e.preventDefault(); e.stopPropagation();
      const px = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * khung.clientHeight : e.deltaY;
      // Chụm bàn di chuột (Ctrl + lăn tự sinh) gửi delta nhỏ và dày -> hệ số nhạy riêng. 100 px con lăn ~ nửa mức phóng.
      phongTai(e.ctrlKey ? THREE.MathUtils.clamp(px, -50, 50) * 0.012 : THREE.MathUtils.clamp(px, -300, 300) * 0.005, e.clientX, e.clientY);
    }, { capture: true, passive: false });
    // Chạm. MỘT ngón: chưa kích hoạt thì giữ lại (trang chủ cuộn được), đã kích hoạt thì MapControls dời. HAI ngón trở lên (bổ sung
    // 21/10/2026): cử chỉ RIÊNG theo sự kiện TOUCH - vẫn tới đủ khi trình duyệt đã hủy pointer của ngón đầu (ngón đầu nhích trước khi ngón
    // hai chạm) - kiểu "nắm mặt đất": điểm đất dưới trung điểm hai ngón luôn nằm dưới tay (kéo = dời đúng theo ngón như kéo chuột trái,
    // chụm = phóng quanh điểm đó, làm cùng lúc được). Trong lúc có từ hai ngón, MapControls không thấy ngón nào.
    interface Ngon { x0: number; y0: number; x: number; y: number; giao: boolean }
    const ngon = new Map<number, Ngon>();
    const tuPhat = new WeakSet<Event>();
    let soCham = 0; let hai = false;
    let diChuyen = false; let tDau = 0; let daNhac = false;
    let chamTruoc = { t: -1e9, x: 0, y: 0 };
    /** Rút một ngón đang đưa cho MapControls (nó đang dời một ngón) - phát pointercancel giả. */
    const rutKhoiMc = (id: number) => { const g = new PointerEvent('pointercancel', { bubbles: true, pointerId: id, pointerType: 'touch' }); tuPhat.add(g); ve.domElement.dispatchEvent(g); };
    khung.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      if (!ngon.size && !soCham) { hai = false; diChuyen = false; daNhac = false; tDau = performance.now(); }
      const nhieu = hai || soCham >= 1 || ngon.size >= 1;
      ngon.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, giao: kich && !nhieu });
      if (nhieu) {
        e.stopPropagation();
        if (!hai) { hai = true; for (const [id, n] of ngon) if (n.giao) { n.giao = false; rutKhoiMc(id); } }
        return;
      }
      if (!kich) e.stopPropagation();
    }, { capture: true });
    khung.addEventListener('pointermove', (e) => {
      const n = ngon.get(e.pointerId); if (!n) return;
      n.x = e.clientX; n.y = e.clientY;
      if (Math.hypot(n.x - n.x0, n.y - n.y0) > 12) diChuyen = true;
      if (n.giao && !hai) return;
      e.stopPropagation();
      if (!hai && diChuyen && !daNhac && ngon.size === 1) { daNhac = true; tc.nhac?.('Dùng hai ngón để phóng / dời bản đồ'); }
    }, { capture: true });
    const len = (e: PointerEvent) => {
      if (tuPhat.has(e)) return;
      const n = ngon.get(e.pointerId); if (!n) return;
      ngon.delete(e.pointerId);
      if (!n.giao || hai) e.stopPropagation();
      if (ngon.size || hai) return;
      const t = performance.now();
      if (e.type !== 'pointerup' || diChuyen || t - tDau >= 400) return;
      if (t - chamTruoc.t < 350 && Math.hypot(n.x - chamTruoc.x, n.y - chamTruoc.y) < 30) { phongTai(-1, n.x, n.y); chamTruoc = { t: -1e9, x: 0, y: 0 }; }
      else chamTruoc = { t, x: n.x, y: n.y };
      datKichHoat(true);
    };
    khung.addEventListener('pointerup', len, { capture: true });
    khung.addEventListener('pointercancel', len, { capture: true });

    // ---- Cử chỉ hai ngón (touch).
    const nam = new THREE.Vector3(); // điểm đất được "nắm"
    let kcGoc = 1; let dGoc = 1; let cap: [number, number] = [-1, -1];
    let tHai = 0; let mHai0x = 0; let mHai0y = 0; let dHai0 = 0; let haiDi = false;
    const raMat = { x: 0, y: 0, z: 0 };
    /** Tia qua điểm màn hình cắt mặt phẳng ngang y = `y` -> `raMat`; tia không đi xuống thì false. */
    const quaMatPhang = (cx: number, cy: number, y: number) => {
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
    const timCham = (ds: TouchList, id: number): Touch | null => { for (let i = 0; i < ds.length; i += 1) if (ds[i].identifier === id) return ds[i]; return null; };
    const batDauHai = (ds: TouchList) => {
      const a = ds[0]; const b = ds[1];
      cap = [a.identifier, b.identifier];
      const mx = (a.clientX + b.clientX) / 2; const my = (a.clientY + b.clientY) / 2;
      dGoc = Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
      // Xả quán tính MapControls (vừa dời một ngón) - không thì nó tiếp tục trôi khi tay đang nắm bản đồ.
      dk.enableDamping = false; dk.update(); dk.enableDamping = true;
      kcGoc = may.position.distanceTo(dk.target);
      phongCho = 0; bay = null;
      const r = ve.domElement.getBoundingClientRect();
      ndc.set(((mx - r.left) / Math.max(1, r.width)) * 2 - 1, -((my - r.top) / Math.max(1, r.height)) * 2 + 1);
      tia.setFromCamera(ndc, may);
      const o = tia.ray.origin; const h = tia.ray.direction;
      if (giaoTiaDiaHinh(o.x, o.y, o.z, h.x, h.y, h.z, cao, raP)) nam.set(raP.x, raP.y, raP.z);
      else if (quaMatPhang(mx, my, dk.target.y)) nam.set(raMat.x, raMat.y, raMat.z);
      else nam.copy(dk.target);
    };
    const buocHai = (ds: TouchList) => {
      const a = timCham(ds, cap[0]); const b = timCham(ds, cap[1]);
      if (!a || !b) { batDauHai(ds); return; }
      const mx = (a.clientX + b.clientX) / 2; const my = (a.clientY + b.clientY) / 2;
      const d = Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
      if (Math.hypot(mx - mHai0x, my - mHai0y) > 12 || Math.abs(d - dHai0) > 12) haiDi = true;
      // Chụm: khoảng cách camera theo tỉ lệ hai ngón, phóng quanh điểm nắm.
      const kc = may.position.distanceTo(dk.target);
      const f = THREE.MathUtils.clamp((kcGoc * dGoc) / d, dk.minDistance, dk.maxDistance) / Math.max(1e-6, kc);
      dk.target.sub(nam).multiplyScalar(f).add(nam);
      may.position.sub(nam).multiplyScalar(f).add(nam);
      // Kéo: dời để điểm nắm trở lại đúng dưới trung điểm hai ngón.
      if (quaMatPhang(mx, my, nam.y)) {
        const dx = nam.x - raMat.x; const dz = nam.z - raMat.z;
        dk.target.x += dx; dk.target.z += dz; may.position.x += dx; may.position.z += dz;
      }
    };
    khung.addEventListener('touchstart', (e) => {
      soCham = e.touches.length;
      if (soCham < 2 || cheDo === 'mat-dat') return;
      if (e.cancelable) e.preventDefault();
      if (!hai) hai = true;
      if (!tHai) { tHai = performance.now(); haiDi = false; const a = e.touches[0]; const b = e.touches[1]; mHai0x = (a.clientX + b.clientX) / 2; mHai0y = (a.clientY + b.clientY) / 2; dHai0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
      batDauHai(e.touches);
    }, { passive: false });
    khung.addEventListener('touchmove', (e) => {
      if (e.touches.length < 2 || !tHai) return;
      if (e.cancelable) e.preventDefault();
      buocHai(e.touches);
    }, { passive: false });
    const hetCham = (e: TouchEvent) => {
      soCham = e.touches.length;
      if (!tHai) return;
      if (soCham >= 2) { batDauHai(e.touches); return; }
      if (soCham) return; // còn một ngón: giữ chặn tới khi nhấc hết
      // Chạm hai ngón (không kéo / chụm, nhanh) = thu ra; xong cử chỉ hai ngón thì bật luôn dời một ngón.
      if (!haiDi && performance.now() - tHai < 400) phongTai(1);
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
