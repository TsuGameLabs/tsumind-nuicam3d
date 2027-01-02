/**
 * KHU DÂN CƯ trong cảnh: nhà mẫu (.glb dựng bằng Blender) vẽ bằng `InstancedMesh` theo ô 480 m và theo mẫu; ô xa hơn tầm thì ẩn.
 * Mỗi căn một màu sơn (nhân vào màu đỉnh - tường sáng nên ăn màu rõ, mái và cửa tối nên gần như giữ nguyên).
 */
import * as THREE from 'three';
import { hienCoTre } from '../loi/quan-ly-o';
import { dungYen } from './luoi-o';
import type { MauNha, NhaMau } from '../loi/khu-dan-cu';

export interface LopNha { nhom: THREE.Group; soNha: number; capNhat: (may: THREE.Vector3, tam: number) => void }

const CANH_O = 480;
const SON = ['#ffffff', '#fff1c9', '#cfe8dc', '#f6cfc2', '#d5e3f5', '#f3e2b0', '#e3d5ee', '#dfeacb'];

export const dungKhuDanCu = (ds: NhaMau[], hinh: Partial<Record<MauNha, THREE.BufferGeometry>>, caoTai: (x: number, z: number) => number): LopNha => {
  const nhom = new THREE.Group();
  nhom.name = 'khu-dan-cu';
  const vl = new THREE.MeshLambertMaterial({ vertexColors: true });
  const theoO = new Map<string, NhaMau[]>();
  for (const n of ds) {
    if (!hinh[n.mau]) continue;
    const k = `${Math.floor(n.x / CANH_O)}|${Math.floor(n.z / CANH_O)}|${n.mau}`;
    (theoO.get(k) ?? theoO.set(k, []).get(k)!).push(n);
  }
  const o: Array<{ luoi: THREE.InstancedMesh; x: number; z: number }> = [];
  const mt = new THREE.Matrix4();
  const mau = new THREE.Color();
  let tong = 0;
  for (const [k, nha] of theoO) {
    const [cx, cz, ten] = k.split('|');
    const luoi = new THREE.InstancedMesh(hinh[ten as MauNha]!, vl, nha.length);
    nha.forEach((n, i) => {
      mt.makeRotationY(n.huong).setPosition(n.x, caoTai(n.x, n.z) - 0.15, n.z);
      luoi.setMatrixAt(i, mt);
      luoi.setColorAt(i, mau.set(SON[n.son % SON.length]));
    });
    luoi.computeBoundingSphere(); // theo từng bản -> cắt đúng theo khung nhìn (LO-0130)
    nhom.add(luoi);
    o.push({ luoi, x: (Number(cx) + 0.5) * CANH_O, z: (Number(cz) + 0.5) * CANH_O });
    tong += nha.length;
  }
  dungYen(nhom);
  return {
    nhom,
    soNha: tong,
    capNhat(may, tam) { for (const x of o) x.luoi.visible = hienCoTre(x.luoi.visible, Math.hypot(x.x - may.x, x.z - may.z), tam + CANH_O * 0.7); },
  };
};
