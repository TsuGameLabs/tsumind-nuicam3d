/**
 * MẶT TRỜI, MẶT TRĂNG, SAO + BÓNG ĐỔ (đợt 3 ngày 14/10/2026, Phase 7).
 *
 * Trước đây mặt trời chỉ là một nguồn sáng vô hình (`DirectionalLight` đổi hướng theo giờ) và cảnh KHÔNG có bóng đổ. Nay:
 *  - đĩa mặt trời + quầng sáng vẽ trên trời ĐÚNG hướng ánh sáng (`anhSangLuc(gio).huong`) - người chơi thấy mặt trời đi theo giờ;
 *  - ban đêm: trăng ở phía đối diện, sao hiện dần lúc chạng vạng;
 *  - BÓNG ĐỔ: nguồn sáng mặt trời đổ bóng trong một khung vuông quanh người chơi (Vừa 70 m, Cao 110 m; Thấp tắt), khung được KHỚP
 *    THEO Ô ĐIỂM ẢNH của bản đồ bóng để bóng không "rung" khi người chơi đi.
 * Mọi thứ vẽ ở xa camera `XA` mét, không chịu sương mù, không ghi độ sâu.
 */
import * as THREE from 'three';
import type { MucDoHoa } from '../loi/chat-luong';

const XA = 9000;

const anhTron = (trong: string, ngoai: string, co = 128): THREE.Texture => {
  const c = document.createElement('canvas');
  c.width = c.height = co;
  const b = c.getContext('2d') as CanvasRenderingContext2D;
  const g = b.createRadialGradient(co / 2, co / 2, 0, co / 2, co / 2, co / 2);
  g.addColorStop(0, trong);
  g.addColorStop(0.18, trong);
  g.addColorStop(0.24, ngoai);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  b.fillStyle = g;
  b.fillRect(0, 0, co, co);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** Mức sáng của sao theo độ cao mặt trời (thành phần y của hướng): đủ tối mới hiện. THUẦN. */
export const doSaoHien = (yMatTroi: number): number => Math.max(0, Math.min(1, (-yMatTroi - 0.02) / 0.15));
/** Khung bóng (nửa cạnh, mét) và cỡ bản đồ bóng theo mức đồ họa; null = không bóng. THUẦN. */
export const KHUNG_BONG: Record<MucDoHoa, { nua: number; co: number } | null> = { thap: null, vua: { nua: 70, co: 1024 }, cao: { nua: 110, co: 2048 } };
/** Khớp một tọa độ vào lưới ô điểm ảnh của bản đồ bóng (bóng không rung khi di chuyển). THUẦN. */
export const khopO = (v: number, o: number): number => Math.round(v / o) * o;

export interface BauTroiSao {
  nhom: THREE.Group;
  /** `huong` = hướng TỚI mặt trời (đơn vị); `tam` = camera. */
  capNhat: (huong: THREE.Vector3, tam: THREE.Vector3) => void;
}

export const dungMatTroi = (): BauTroiSao => {
  const nhom = new THREE.Group();
  nhom.name = 'mat-troi-sao';
  const sp = (t: THREE.Texture, co: number, mau: string) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: mau, fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false }));
    s.scale.setScalar(co);
    s.renderOrder = -10;
    s.frustumCulled = false;
    nhom.add(s);
    return s;
  };
  const matTroi = sp(anhTron('rgba(255,252,235,1)', 'rgba(255,214,120,0.45)'), 1600, '#ffffff');
  const trang = sp(anhTron('rgba(235,240,255,1)', 'rgba(170,190,255,0.25)'), 700, '#dfe7ff');
  // Sao: 1.400 điểm cố định trên mặt cầu (tất định - mỗi lần mở giống nhau), chỉ nửa trên trời.
  const so = 1400;
  const vt = new Float32Array(so * 3);
  let h = 12345;
  const ngau = () => { h = (h * 1103515245 + 12345) & 0x7fffffff; return h / 0x7fffffff; };
  for (let i = 0; i < so; i += 1) {
    const u = ngau() * 2 * Math.PI;
    const y = 0.05 + ngau() * 0.95;
    const r = Math.sqrt(1 - y * y);
    vt.set([Math.cos(u) * r * XA, y * XA, Math.sin(u) * r * XA], i * 3);
  }
  const vlSao = new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, fog: false, depthWrite: false, transparent: true, opacity: 0 });
  const sao = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(vt, 3)), vlSao);
  sao.frustumCulled = false;
  sao.renderOrder = -11;
  nhom.add(sao);
  return {
    nhom,
    capNhat(huong, tam) {
      matTroi.position.copy(tam).addScaledVector(huong, XA * 0.95);
      matTroi.visible = huong.y > -0.08;
      trang.position.copy(tam).addScaledVector(huong, -XA * 0.95);
      trang.visible = huong.y < 0.12;
      sao.position.copy(tam);
      vlSao.opacity = doSaoHien(huong.y);
      sao.visible = vlSao.opacity > 0.01;
    },
  };
};

/**
 * Bật bóng cho nguồn sáng mặt trời theo mức đồ họa và đặt khung bóng quanh `tam` mỗi khung hình. Đối tượng muốn đổ bóng tự đặt
 * `castShadow`, mặt nhận bóng (đất, đường) đặt `receiveShadow` - xem `danhDauBong`.
 */
export const taoBong = (ve: THREE.WebGLRenderer, matTroi: THREE.DirectionalLight) => {
  let mucCu: MucDoHoa | null = null;
  return {
    datMuc(muc: MucDoHoa) {
      if (muc === mucCu) return;
      mucCu = muc;
      const k = KHUNG_BONG[muc];
      ve.shadowMap.enabled = Boolean(k);
      // O2 bảng 2.8: Vừa = bóng đơn giản (PCF), Cao = bóng mềm (PCFSoft).
      ve.shadowMap.type = muc === 'cao' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
      matTroi.castShadow = Boolean(k);
      if (!k) return;
      const cam = matTroi.shadow.camera as THREE.OrthographicCamera;
      cam.left = -k.nua; cam.right = k.nua; cam.top = k.nua; cam.bottom = -k.nua;
      cam.near = 4600; cam.far = 5600;
      cam.updateProjectionMatrix();
      matTroi.shadow.mapSize.set(k.co, k.co);
      matTroi.shadow.map?.dispose();
      matTroi.shadow.map = null as never;
      // Đợt 5 P5 - GỐC RỄ "trưa không thấy bóng": normalBias 0,6 m (4-5 điểm ảnh bóng) đẩy điểm dò bóng lên 0,6 m dọc pháp tuyến - mặt
      // trời gần đỉnh đầu thì bóng của người / xe (thấp) gần như mất. Nay theo cỡ điểm ảnh và độ cao mặt trời (đặt trong `datTam`).
      matTroi.shadow.bias = -0.0004;
      matTroi.shadow.normalBias = (2 * k.nua) / k.co;
    },
    /** Dời khung bóng theo người chơi, khớp ô điểm ảnh. Gọi SAU khi `bauTroi.dat` đã đặt vị trí nguồn sáng. */
    datTam(tam: THREE.Vector3) {
      if (!mucCu || !KHUNG_BONG[mucCu]) return;
      const k = KHUNG_BONG[mucCu] as { nua: number; co: number };
      const o = (2 * k.nua) / k.co;
      const lech = matTroi.position.clone().sub(matTroi.target.position);
      // Mặt trời thấp (sáng sớm, chiều tà) cần đệm lớn hơn chống sọc bóng trên sườn đồi; trưa chỉ ~1 điểm ảnh - bóng ngắn mà đậm, đúng hướng.
      const sinCao = Math.max(0, lech.y / (lech.length() || 1));
      matTroi.shadow.normalBias = o * (1 + 2.5 * (1 - sinCao));
      matTroi.target.position.set(khopO(tam.x, o), khopO(tam.y, o), khopO(tam.z, o));
      matTroi.position.copy(matTroi.target.position).add(lech);
      matTroi.target.updateMatrixWorld();
    },
  };
};

/** Đánh dấu đổ / nhận bóng cho cả một cây đối tượng. */
export const danhDauBong = (o: THREE.Object3D, doBong: boolean, nhanBong: boolean): void => {
  o.traverse((x) => { if ((x as THREE.Mesh).isMesh || (x as THREE.InstancedMesh).isInstancedMesh) { x.castShadow = doBong; x.receiveShadow = nhanBong; } });
};
