/** Lớp SƠN MẶT ĐẤT (đợt 9 Q14, TER-06) - NẠP TRỄ, chỉ khi gói có thao tác `son-dat`. Ô phủ màu RGBA bám đất, không ghi chiều sâu. */
import * as THREE from 'three';
import { dungSonDat } from '../loi/son-dat';
import type { LopDat } from '../loi/the-gioi-patch';

export const dungLopSonDat = (ds: ReadonlyArray<{ lop: LopDat; diem: Array<[number, number]>; banKinh: number; tuDong?: boolean }>, caoTai: (x: number, z: number) => number): THREE.Mesh => {
  const h = dungSonDat(ds, caoTai);
  const cl = new THREE.Color();
  for (let i = 0; i < h.mau.length; i += 4) { cl.setRGB(h.mau[i], h.mau[i + 1], h.mau[i + 2], THREE.SRGBColorSpace); h.mau[i] = cl.r; h.mau[i + 1] = cl.g; h.mau[i + 2] = cl.b; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(h.vt, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(h.mau, 4));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
  m.name = 'son-dat';
  m.receiveShadow = true;
  m.userData.soO = h.so;
  return m;
};
