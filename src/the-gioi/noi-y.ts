/**
 * NV1 (16/11/2026) - lớp three.js của NỘI Y + đo MẮT CÁ trên lưới thân thật. Luật chọn mặt / bán kính / khoảng cách: `loi/noi-y.ts`.
 *
 * Lưới nội y sinh MỘT lần cho mỗi lưới thân nguồn (mỗi tệp giới tính) rồi dùng chung hình học cho mọi nhân vật nhân bản (SkeletonUtils
 * giữ chung hình học); mỗi nhân vật chỉ có SkinnedMesh + vật liệu riêng, gắn vào CHÍNH khung xương của thân.
 */
import * as THREE from 'three';
import { DAY_NOI_Y, MAU_NOI_Y, banKinhMatCa, chonMatNoiY, type ManhNoiY, type MocThan } from '../loi/noi-y';
import type { GioiTinh } from '../loi/nhan-vat';

/** Tên xương trội (trọng số lớn nhất) của từng đỉnh. */
const xuongTroi = (h: THREE.BufferGeometry, xs: readonly THREE.Bone[]): string[] | null => {
  const ci = h.getAttribute('skinIndex');
  const cw = h.getAttribute('skinWeight');
  if (!ci || !cw) return null;
  const ra = new Array<string>(ci.count);
  for (let i = 0; i < ci.count; i += 1) {
    let tot = 0;
    for (let j = 1; j < 4; j += 1) if (cw.getComponent(i, j) > cw.getComponent(i, tot)) tot = j;
    ra[i] = xs[ci.getComponent(i, tot)]?.name ?? '';
  }
  return ra;
};

/** Vị trí một xương ở TƯ THẾ NGHỈ, trong hệ của lưới (cùng hệ với thuộc tính `position`). */
export const viTriNghi = (m: THREE.SkinnedMesh, ten: string): THREE.Vector3 | null => {
  const i = m.skeleton.bones.findIndex((b) => b.name === ten);
  if (i < 0) return null;
  const mt = m.skeleton.boneInverses[i].clone().invert().premultiply(m.bindMatrixInverse);
  return new THREE.Vector3().setFromMatrixPosition(mt);
};

const boNhoHinh = new WeakMap<THREE.BufferGeometry, Map<ManhNoiY, THREE.BufferGeometry | null>>();

/** Hình học một mảnh nội y (bộ nhớ đệm theo hình học thân nguồn). `null` = lưới không có xương / mốc cần thiết. */
const hinhManh = (than: THREE.SkinnedMesh, manh: ManhNoiY, gioi: GioiTinh): THREE.BufferGeometry | null => {
  const h = than.geometry;
  let bo = boNhoHinh.get(h);
  if (!bo) { bo = new Map(); boNhoHinh.set(h, bo); }
  if (bo.has(manh)) return bo.get(manh)!;
  const dui = viTriNghi(than, 'thigh_l');
  const co = viTriNghi(than, 'neck_01');
  const xuong = xuongTroi(h, than.skeleton.bones);
  const vt = h.getAttribute('position');
  const pt = h.getAttribute('normal');
  let ra: THREE.BufferGeometry | null = null;
  if (dui && co && xuong && vt && pt) {
    const moc: MocThan = { hang: dui.y - 0.075, co: co.y + 0.015 };
    const y = new Float32Array(vt.count);
    for (let i = 0; i < vt.count; i += 1) y[i] = vt.getY(i);
    const giu = chonMatNoiY(manh, gioi, y, xuong, h.index ? h.index.array : null, moc);
    if (giu.length) {
      // Chỉ chép các đỉnh được dùng (đánh lại chỉ số) - lưới thân ~10-20 nghìn đỉnh, mảnh nội y vài trăm.
      const moi = new Map<number, number>();
      const cu: number[] = [];
      const chiSo = giu.map((i) => { let j = moi.get(i); if (j === undefined) { j = cu.length; moi.set(i, j); cu.push(i); } return j; });
      const ci = h.getAttribute('skinIndex');
      const cw = h.getAttribute('skinWeight');
      const p = new Float32Array(cu.length * 3);
      const n = new Float32Array(cu.length * 3);
      const si = new (ci.array.constructor as Uint16ArrayConstructor)(cu.length * 4);
      const sw = new Float32Array(cu.length * 4);
      cu.forEach((i, j) => {
        const nx = pt.getX(i); const ny = pt.getY(i); const nz = pt.getZ(i);
        p[j * 3] = vt.getX(i) + nx * DAY_NOI_Y; p[j * 3 + 1] = vt.getY(i) + ny * DAY_NOI_Y; p[j * 3 + 2] = vt.getZ(i) + nz * DAY_NOI_Y;
        n[j * 3] = nx; n[j * 3 + 1] = ny; n[j * 3 + 2] = nz;
        for (let k = 0; k < 4; k += 1) { si[j * 4 + k] = ci.getComponent(i, k); sw[j * 4 + k] = cw.getComponent(i, k); }
      });
      ra = new THREE.BufferGeometry();
      ra.setAttribute('position', new THREE.BufferAttribute(p, 3));
      ra.setAttribute('normal', new THREE.BufferAttribute(n, 3));
      ra.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
      ra.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      ra.setIndex(chiSo);
      ra.computeBoundingSphere();
    }
  }
  bo.set(manh, ra);
  return ra;
};

/** Dựng các mảnh nội y cho một nhân vật, gắn cạnh lưới thân (cùng cha, cùng biến đổi, cùng khung xương). */
export const dungNoiY = (than: THREE.SkinnedMesh, manh: readonly ManhNoiY[], gioi: GioiTinh): THREE.SkinnedMesh[] => {
  const ra: THREE.SkinnedMesh[] = [];
  for (const m of manh) {
    const h = hinhManh(than, m, gioi);
    if (!h) continue;
    const vl = new THREE.MeshStandardMaterial({ color: MAU_NOI_Y[gioi], roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
    const l = new THREE.SkinnedMesh(h, vl);
    l.name = `noi-y-${m}`;
    l.bindMode = than.bindMode;
    l.position.copy(than.position); l.quaternion.copy(than.quaternion); l.scale.copy(than.scale);
    l.frustumCulled = false;
    l.castShadow = than.castShadow; l.receiveShadow = than.receiveShadow;
    than.parent?.add(l);
    l.bind(than.skeleton, than.bindMatrix);
    ra.push(l);
  }
  return ra;
};

const boNhoMatCa = new WeakMap<THREE.BufferGeometry, number>();
/**
 * Bán kính mắt cá TRÁI đo trên lưới (thân + giày nếu có): các đỉnh có xương trội là cẳng chân / bàn chân trái, nằm trong dải +-1,5 cm
 * quanh khớp cổ chân ở tư thế nghỉ; bề ngang theo trục X của lưới. Bộ nhớ đệm theo hình học thân.
 */
export const doBanKinhMatCa = (than: THREE.SkinnedMesh, them: readonly THREE.SkinnedMesh[] = []): number => {
  const daCo = boNhoMatCa.get(than.geometry);
  if (daCo !== undefined) return daCo;
  const coChan = viTriNghi(than, 'foot_l');
  const ngang: number[] = [];
  if (coChan) {
    for (const m of [than, ...them]) {
      const xs = xuongTroi(m.geometry, m.skeleton.bones);
      const vt = m.geometry.getAttribute('position');
      if (!xs || !vt) continue;
      for (let i = 0; i < vt.count; i += 1) if ((xs[i] === 'calf_l' || xs[i] === 'foot_l') && Math.abs(vt.getY(i) - coChan.y) < 0.015) ngang.push(vt.getX(i));
    }
  }
  const r = banKinhMatCa(ngang);
  boNhoMatCa.set(than.geometry, r);
  return r;
};
