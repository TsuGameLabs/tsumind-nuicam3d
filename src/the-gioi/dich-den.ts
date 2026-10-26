/**
 * ĐIỂM ĐẾN của bấm để đi (H3, 26/10/2026): ghim mờ (~45%) màu hổ phách nhấp nhô trên điểm đến + đường chấm mờ tùy chọn (tắt mặc
 * định). Vòng lan trên mặt đất là chế độ "đích" của `chieu-ra-da.ts`. Hình dựng một lần; mỗi khung chỉ đổi vị trí / độ mờ.
 */
import * as THREE from 'three';

export const DO_MO_DICH = 0.45;
const SO_CHAM = 160;

export interface DichDen {
  nhom: THREE.Group;
  /** Ghim tại (x, y, z) = mặt điểm đến; `mo` 0..1 nhân với `DO_MO_DICH`. */
  dat: (x: number, y: number, z: number, mo: number, tg: number) => void;
  /** Đường chấm: `diem` cặp (x, z) từ (x0, z0); `san(x, z)` = độ cao mặt. `so = 0` thì ẩn. */
  datDuong: (x0: number, z0: number, diem: ArrayLike<number>, so: number, san: (x: number, z: number) => number) => void;
}

export const dungDichDen = (): DichDen => {
  const nhom = new THREE.Group();
  nhom.name = 'dich-den';
  const vl = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: DO_MO_DICH, depthWrite: false });
  const dau = new THREE.ConeGeometry(0.28, 0.6, 16);
  dau.rotateX(Math.PI);
  dau.translate(0, 0.3, 0);
  const bi = new THREE.SphereGeometry(0.3, 16, 10);
  bi.translate(0, 0.72, 0);
  const ghim = new THREE.Group();
  for (const g of [dau, bi]) { const m = new THREE.Mesh(g, vl); m.renderOrder = 996; ghim.add(m); }
  nhom.add(ghim);
  ghim.visible = false;

  const viTri = new Float32Array(SO_CHAM * 3);
  const hh = new THREE.BufferGeometry();
  hh.setAttribute('position', new THREE.BufferAttribute(viTri, 3));
  hh.setDrawRange(0, 0);
  const vlCham = new THREE.PointsMaterial({ color: 0xfbbf24, size: 0.22, transparent: true, opacity: DO_MO_DICH, depthWrite: false });
  const cham = new THREE.Points(hh, vlCham);
  cham.frustumCulled = false;
  cham.visible = false;
  nhom.add(cham);

  return {
    nhom,
    dat(x, y, z, mo, tg) {
      ghim.visible = mo > 0.01;
      if (!ghim.visible) return;
      vl.opacity = DO_MO_DICH * mo;
      ghim.position.set(x, y + 0.25 + Math.sin(tg * 3) * 0.12, z);
      ghim.rotation.y = tg * 1.5;
    },
    datDuong(x0, z0, diem, so, san) {
      let n = 0;
      let ax = x0;
      let az = z0;
      for (let i = 0; i < so && n < SO_CHAM; i += 1) {
        const bx = diem[i * 2];
        const bz = diem[i * 2 + 1];
        const dai = Math.hypot(bx - ax, bz - az);
        // Một chấm mỗi 0,8 m.
        for (let s = 0.8; s < dai && n < SO_CHAM; s += 0.8) {
          const x = ax + ((bx - ax) * s) / dai;
          const z = az + ((bz - az) * s) / dai;
          viTri[n * 3] = x; viTri[n * 3 + 1] = san(x, z) + 0.12; viTri[n * 3 + 2] = z;
          n += 1;
        }
        ax = bx; az = bz;
      }
      hh.setDrawRange(0, n);
      hh.attributes.position.needsUpdate = true;
      cham.visible = n > 0;
    },
  };
};
