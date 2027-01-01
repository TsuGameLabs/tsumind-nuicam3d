/**
 * Lớp RẢI CÂY / ĐÁ (đợt 9 Q17 - W4.3 scatter), NẠP TRỄ: sinh lại vị trí tất định từ tham số (`loi/rai.ts`), mỗi lưới của mỗi mẫu là
 * một `InstancedMesh` cho mỗi ô 160 m (LO-0130: ô sau lưng hoặc quá xa thì không vẽ). Mẫu nhập từ thư viện có LOD thì chỉ lấy mức `lod0`.
 */
import * as THREE from 'three';
import { gomTheoO } from '../loi/chia-o';
import { hienCoTre } from '../loi/quan-ly-o';
import { dungYen, type LopTheoTam } from './luoi-o';
import { raiDiem, type BanRai, type ThamSoRai } from '../loi/rai';

export interface NguCanhRai { caoMat: (x: number, z: number) => number; docTai: (x: number, z: number) => number; trenDuong?: (x: number, z: number) => boolean; ganNha?: (x: number, z: number) => boolean }

const CANH_O = 160;

export const dungLopRai = async (ds: readonly ThamSoRai[], ng: NguCanhRai, lay: (ma: string) => Promise<{ scene: THREE.Object3D } | null>): Promise<{ nhom: THREE.Group; so: number } & LopTheoTam> => {
  const nhom = new THREE.Group();
  nhom.name = 'rai';
  const theoMau = new Map<string, BanRai[]>();
  for (const t of ds) for (const b of raiDiem(t, ng)) { const m = t.mau[b.mau]; (theoMau.get(m) ?? theoMau.set(m, []).get(m)!).push(b); }
  let so = 0;
  const dsO: THREE.InstancedMesh[] = [];
  const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const S = new THREE.Vector3(); const P = new THREE.Vector3(); const Y = new THREE.Vector3(0, 1, 0);
  for (const [ma, ban] of theoMau) {
    const g = await lay(ma).catch(() => null);
    if (!g) continue;
    const goc = g.scene.getObjectByName('lod0') ?? g.scene;
    goc.updateMatrixWorld(true);
    goc.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const cum of gomTheoO(ban, CANH_O)) {
        const im = new THREE.InstancedMesh(m.geometry, m.material, cum.length);
        cum.forEach((b, i) => {
          M.compose(P.set(b.x, ng.caoMat(b.x, b.z), b.z), Q.setFromAxisAngle(Y, b.xoay), S.set(b.co, b.co, b.co)).multiply(m.matrixWorld);
          im.setMatrixAt(i, M);
        });
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        im.castShadow = true; im.receiveShadow = true;
        nhom.add(im); dsO.push(im);
      }
    });
    so += ban.length;
  }
  dungYen(nhom);
  return {
    nhom, so,
    capNhat(may, tamCay) { for (const im of dsO) { const c = im.boundingSphere!; im.visible = hienCoTre(im.visible, Math.hypot(c.center.x - may.x, c.center.z - may.z) - c.radius, tamCay); } },
  };
};
