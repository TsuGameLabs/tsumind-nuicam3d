/**
 * RUỘNG LÚA trong cảnh (đợt 3 ngày 14/10/2026, Phase 7): một `InstancedMesh` (một lượt vẽ) các KHÓM lúa quanh người chơi trên các
 * thửa do `loi/ruong-lua.ts` sinh. Mỗi khóm: 10 lá cong ra ngoài (xanh đậm ở gốc, nhạt dần lên ngọn) + 5 bông lúa trĩu xuống (vàng);
 * màu theo độ chín của thửa. Gió và mưa làm rạp do `ganGio(..., lua = true)` (đỉnh lắc theo độ cao, mưa lớn ngả hẳn một phía).
 */
import * as THREE from 'three';
import { sinhKhom, type DauVaoRuong } from '../loi/ruong-lua';
import { ganGio } from './gio-nuoc';

const CAO = 0.95;
export const TOI_DA_KHOM = 2600;

/** Hình một khóm lúa (~40 tam giác), gốc ở mặt ruộng. */
export const hinhKhomLua = (): THREE.BufferGeometry => {
  const vt: number[] = [];
  const mau: number[] = [];
  const goc = new THREE.Color('#2f5a22');
  const ngon = new THREE.Color('#7fae46');
  const bong = new THREE.Color('#d8b54a');
  const c = new THREE.Color();
  const dinh = (x: number, y: number, z: number, m: THREE.Color) => { vt.push(x, y, z); mau.push(m.r, m.g, m.b); };
  for (let k = 0; k < 10; k += 1) {
    const a = (k / 10) * Math.PI * 2 + (k % 2) * 0.2;
    const [ux, uz] = [Math.cos(a), Math.sin(a)];
    const [px, pz] = [-uz, ux];
    const h = CAO * (0.78 + 0.22 * ((k * 7) % 5) / 4);
    // Lá: ba đốt, rộng 3 cm ở gốc, nhọn ở ngọn, cong ra ngoài dần.
    const doan: Array<[number, number, number]> = [[0, 0, 0.016], [h * 0.5, 0.05, 0.012], [h, 0.17, 0]];
    for (let s = 0; s < 2; s += 1) {
      const [y0, r0, w0] = doan[s];
      const [y1, r1, w1] = doan[s + 1];
      const m0 = c.copy(goc).lerp(ngon, y0 / h).clone();
      const m1 = c.copy(goc).lerp(ngon, y1 / h).clone();
      const A = [ux * r0 - px * w0, y0, uz * r0 - pz * w0];
      const B = [ux * r0 + px * w0, y0, uz * r0 + pz * w0];
      const C = [ux * r1 - px * w1, y1, uz * r1 - pz * w1];
      const D = [ux * r1 + px * w1, y1, uz * r1 + pz * w1];
      dinh(A[0], A[1], A[2], m0); dinh(B[0], B[1], B[2], m0); dinh(C[0], C[1], C[2], m1);
      if (w1 > 0) { dinh(B[0], B[1], B[2], m0); dinh(D[0], D[1], D[2], m1); dinh(C[0], C[1], C[2], m1); }
    }
  }
  // Bông lúa: từ ngọn thân cong xuống ngoài (hạt chắc nặng nên trĩu).
  for (let k = 0; k < 5; k += 1) {
    const a = (k / 5) * Math.PI * 2 + 0.4;
    const [ux, uz] = [Math.cos(a), Math.sin(a)];
    const [px, pz] = [-uz * 0.025, ux * 0.025];
    // Ba điểm (bán kính ra ngoài, độ cao) dọc bông.
    const P = [[0.05, CAO * 0.92], [0.15, CAO * 0.97], [0.24, CAO * 0.84]] as const;
    for (let s = 0; s < 2; s += 1) {
      const [r0, y0] = P[s];
      const [r1, y1] = P[s + 1];
      dinh(ux * r0 - px, y0, uz * r0 - pz, bong); dinh(ux * r0 + px, y0, uz * r0 + pz, bong); dinh(ux * r1, y1, uz * r1, bong);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(mau, 3));
  g.computeVertexNormals();
  return g;
};

export interface LopLua { nhom: THREE.Group; capNhat: (tam: THREE.Vector3, banKinh: number, caoMat: (x: number, z: number) => number) => void; soKhom: () => number }

export const dungRuongLua = (v: DauVaoRuong): LopLua => {
  const nhom = new THREE.Group();
  nhom.name = 'ruong-lua';
  const vl = ganGio(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), CAO, 1, true);
  const luoi = new THREE.InstancedMesh(hinhKhomLua(), vl, TOI_DA_KHOM);
  luoi.frustumCulled = false;
  luoi.count = 0;
  luoi.castShadow = false;
  luoi.receiveShadow = true;
  nhom.add(luoi);
  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  const non = new THREE.Color(0.85, 1.05, 0.8);
  const chin = new THREE.Color(1.2, 1.0, 0.55);
  let [tx, tz, rCu] = [Number.NaN, Number.NaN, -1];
  return {
    nhom,
    soKhom: () => luoi.count,
    capNhat(tam, banKinh, caoMat) {
      nhom.visible = banKinh > 0;
      if (banKinh <= 0) return;
      if (Math.hypot(tam.x - tx, tam.z - tz) < 6 && banKinh === rCu) return;
      [tx, tz, rCu] = [tam.x, tam.z, banKinh];
      const ds = sinhKhom(tam.x, tam.z, banKinh, 1.35, v, TOI_DA_KHOM);
      ds.forEach((k, i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), k.xoay);
        s.setScalar(k.co);
        p.set(k.x, caoMat(k.x, k.z) - 0.05, k.z);
        luoi.setMatrixAt(i, mt.compose(p, q, s));
        luoi.setColorAt(i, c.copy(non).lerp(chin, k.chin));
      });
      luoi.count = ds.length;
      luoi.instanceMatrix.needsUpdate = true;
      if (luoi.instanceColor) luoi.instanceColor.needsUpdate = true;
    },
  };
};
