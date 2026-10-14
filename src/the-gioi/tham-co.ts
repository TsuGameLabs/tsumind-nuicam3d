/**
 * CỎ VÀ CÂY BỤI trong cảnh: hai `InstancedMesh` (hai lượt vẽ) chứa các bụi quanh người chơi; sinh lại khi người chơi đi quá
 * 15 m khỏi tâm lần sinh trước. Hình tạm bằng khối (bụi = khối đa diện dẹt, cỏ = chóp nhọn).
 */
import * as THREE from 'three';
import { sinhBui, type DauVaoCo } from '../loi/tham-co';
import { ganGio } from './gio-nuoc';

export interface LopCo {
  nhom: THREE.Group;
  /** `soLuong` = 0 thì ẩn (mức Thấp). */
  capNhat: (tam: THREE.Vector3, soLuong: number, caoTai: (x: number, z: number) => number) => void;
  dangVe: () => number;
}

const TOI_DA = 1600;
const BAN_KINH = 85;

export const dungThamCo = (v: DauVaoCo): LopCo => {
  const nhom = new THREE.Group();
  nhom.name = 'tham-co';
  // Gió lắc ngọn (đợt 3 Phase 7): cỏ dẻo, bụi cứng hơn.
  const bui = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.45, 1).scale(1, 0.7, 1).translate(0, 0.25, 0), ganGio(new THREE.MeshLambertMaterial({ color: 0x3d6b34 }), 0.6, 0.45), TOI_DA);
  const co = new THREE.InstancedMesh(new THREE.ConeGeometry(0.13, 0.5, 5).translate(0, 0.25, 0), ganGio(new THREE.MeshLambertMaterial({ color: 0x5c8440 }), 0.5, 1), TOI_DA);
  for (const m of [bui, co]) { m.frustumCulled = false; m.count = 0; nhom.add(m); }
  let tamX = Number.NaN;
  let tamZ = Number.NaN;
  let soCu = -1;
  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const truc = new THREE.Vector3(0, 1, 0);
  const vt = new THREE.Vector3();
  const tl = new THREE.Vector3();
  return {
    nhom,
    dangVe: () => bui.count + co.count,
    capNhat(tam, soLuong, caoTai) {
      nhom.visible = soLuong > 0;
      if (soLuong <= 0) return;
      if (soLuong === soCu && Math.hypot(tam.x - tamX, tam.z - tamZ) < 15) return;
      tamX = tam.x; tamZ = tam.z; soCu = soLuong;
      let nb = 0;
      let nc = 0;
      for (const b of sinhBui(v, tamX, tamZ, BAN_KINH, Math.min(TOI_DA, soLuong))) {
        q.setFromAxisAngle(truc, b.xoay);
        mt.compose(vt.set(b.x, caoTai(b.x, b.z) - 0.05, b.z), q, tl.setScalar(b.tiLe));
        if (b.loai === 'bui') { bui.setMatrixAt(nb, mt); nb += 1; } else { co.setMatrixAt(nc, mt); nc += 1; }
      }
      bui.count = nb; co.count = nc;
      bui.instanceMatrix.needsUpdate = true; co.instanceMatrix.needsUpdate = true;
    },
  };
};
