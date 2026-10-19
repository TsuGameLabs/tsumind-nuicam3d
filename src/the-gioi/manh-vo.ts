/**
 * MẢNH VỠ khi xe va chạm (đợt 8 P3, Y6): bể 64 mảnh dựng sẵn (một InstancedMesh), mỗi lần va bắn ra vài chục mảnh theo hướng xe
 * + tỏa ngang, rơi theo trọng lực, nảy một lần trên mặt đất rồi nằm yên 4 giây và biến mất. Không cấp phát trong vòng lặp.
 * Nạp trễ (`import()`) ở lần va đầu tiên.
 */
import * as THREE from 'three';
import { buocManh, taoManh, type Manh } from '../loi/manh-vo';

export interface LopManhVo {
  nhom: THREE.Group;
  phat: (x: number, y: number, z: number, hx: number, hz: number, so: number, toc: number) => void;
  capNhat: (dt: number, caoMat: (x: number, z: number) => number) => void;
  dangBay: () => number;
}

const SO = 64;

export const dungManhVo = (): LopManhVo => {
  const nhom = new THREE.Group();
  nhom.name = 'manh-vo';
  const hinh = new THREE.BoxGeometry(0.09, 0.03, 0.07);
  const vl = new THREE.MeshLambertMaterial({ vertexColors: false });
  const im = new THREE.InstancedMesh(hinh, vl, SO);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.frustumCulled = false;
  const mau = [new THREE.Color('#d9e2ea'), new THREE.Color('#9aa3a8'), new THREE.Color('#202428'), new THREE.Color('#c62828'), new THREE.Color('#f59e0b')];
  for (let i = 0; i < SO; i += 1) im.setColorAt(i, mau[i % mau.length]);
  nhom.add(im);
  const ds: Manh[] = Array.from({ length: SO }, () => taoManh());
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const vt = new THREE.Vector3();
  const tl = new THREE.Vector3(1, 1, 1);
  const an = new THREE.Matrix4().makeScale(0, 0, 0);
  let tro = 0;
  let seed = 1;
  const ngau = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < SO; i += 1) im.setMatrixAt(i, an);
  return {
    nhom,
    phat(x, y, z, hx, hz, so, toc) {
      for (let k = 0; k < so; k += 1) {
        const a = ds[tro];
        tro = (tro + 1) % SO;
        const g = (ngau() - 0.5) * 2.6;
        const v = 1.5 + ngau() * (1.2 + toc * 0.35);
        a.x = x + (ngau() - 0.5) * 0.6; a.y = y + ngau() * 0.4; a.z = z + (ngau() - 0.5) * 0.6;
        a.vx = (hx * Math.cos(g) - hz * Math.sin(g)) * v; a.vz = (hz * Math.cos(g) + hx * Math.sin(g)) * v; a.vy = 1.5 + ngau() * 3;
        a.quay = (ngau() - 0.5) * 18; a.goc = ngau() * 6; a.song = 4.5 + ngau() * 1.5; a.nay = 0;
      }
    },
    capNhat(dt, caoMat) {
      let doi = false;
      for (let i = 0; i < SO; i += 1) {
        const a = ds[i];
        if (a.song <= 0) continue;
        buocManh(a, dt, caoMat(a.x, a.z));
        doi = true;
        if (a.song <= 0) { im.setMatrixAt(i, an); continue; }
        q.setFromEuler(e.set(a.goc, a.goc * 0.7, 0));
        im.setMatrixAt(i, m.compose(vt.set(a.x, a.y, a.z), q, tl));
      }
      if (doi) im.instanceMatrix.needsUpdate = true;
    },
    dangBay: () => ds.filter((a) => a.song > 0).length,
  };
};
