/**
 * MẢNH VỠ khi xe va chạm (đợt 8 P3, Y6): bể 64 mảnh dựng sẵn (một InstancedMesh), mỗi lần va bắn ra vài chục mảnh theo hướng xe
 * + tỏa ngang, rơi theo trọng lực, nảy một lần trên mặt đất rồi nằm yên 4 giây và biến mất. Không cấp phát trong vòng lặp.
 * Nạp trễ (`import()`) ở lần va đầu tiên.
 */
import * as THREE from 'three';
import { MANH, SONG_MANH, TRAN_MANH, buocManh, manhTheoXe, taoManh, type LoaiManh, type Manh } from '../loi/manh-vo';

export interface LopManhVo {
  nhom: THREE.Group;
  /** VL1: `haiBanh` + `khoiLuong` (kg) + `toc` (m/giây lúc va) quyết định BỘ mảnh, số mảnh và tốc độ bung (`loi/manh-vo.ts`). */
  phat: (x: number, y: number, z: number, hx: number, hz: number, haiBanh: boolean, khoiLuong: number, toc: number) => void;
  capNhat: (dt: number, caoMat: (x: number, z: number) => number) => void;
  dangBay: () => number;
}

/** VL1 (d): trần 60 mảnh cùng lúc theo kế hoạch. */
const SO = TRAN_MANH;

export const dungManhVo = (): LopManhVo => {
  const nhom = new THREE.Group();
  nhom.name = 'manh-vo';
  const hinh = new THREE.BoxGeometry(0.09, 0.03, 0.07);
  const vl = new THREE.MeshLambertMaterial({ vertexColors: false });
  const im = new THREE.InstancedMesh(hinh, vl, SO);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.frustumCulled = false;
  // VL1: màu + cỡ đặt THEO TỪNG MẢNH lúc phát (mảnh của xe máy khác ô tô) nên bật `instanceColor` sẵn.
  const mauTam = new THREE.Color('#9aa3a8');
  for (let i = 0; i < SO; i += 1) im.setColorAt(i, mauTam);
  const coManh = new Float32Array(SO).fill(1);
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
    phat(x, y, z, hx, hz, haiBanh, khoiLuong, toc) {
      const ts = manhTheoXe(haiBanh, khoiLuong, toc);
      for (let k = 0; k < ts.so; k += 1) {
        const a = ds[tro];
        const loai: LoaiManh = ts.bo[k % ts.bo.length];
        const g = (ngau() - 0.5) * 2.6;
        const v = ts.toc * (0.55 + ngau() * 0.6);
        // Bung TẠI điểm va (tỏa trong 0,35 m), không rải quanh cả thân xe như trước.
        a.x = x + (ngau() - 0.5) * 0.35; a.y = y + ngau() * 0.3; a.z = z + (ngau() - 0.5) * 0.35;
        a.vx = (hx * Math.cos(g) - hz * Math.sin(g)) * v; a.vz = (hz * Math.cos(g) + hx * Math.sin(g)) * v; a.vy = 1.4 + ngau() * (1.5 + ts.toc * 0.3);
        a.quay = (ngau() - 0.5) * 18; a.goc = ngau() * 6; a.song = SONG_MANH; a.nay = 0;
        im.setColorAt(tro, mauTam.set(MANH[loai].mau));
        coManh[tro] = MANH[loai].co;
        tro = (tro + 1) % SO;
      }
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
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
        im.setMatrixAt(i, m.compose(vt.set(a.x, a.y, a.z), q, tl.setScalar(coManh[i])));
      }
      if (doi) im.instanceMatrix.needsUpdate = true;
    },
    dangBay: () => ds.filter((a) => a.song > 0).length,
  };
};
