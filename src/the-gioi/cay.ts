/**
 * CÂY CỐI trong cảnh (Giai đoạn 2): hình TẠM rất ít tam giác dựng bằng mã (thân + tán), vẽ bằng `InstancedMesh` theo từng Ô
 * địa hình và từng loài; ô nào xa hơn tầm cây của mức đồ hoạ thì ẩn cả ô. Mô hình cây thật (mục 6.3) thay vào `HINH` sau.
 */
import * as THREE from 'three';
import { CAC_LOAI, sinhCay, type Cay, type DauVaoCay, type LoaiCay } from '../loi/cay';

/** Ô cây NHỎ hơn ô địa hình (16 ô lưới = 480 m): ẩn theo khoảng cách chỉ hiệu quả khi ô nhỏ so với tầm vẽ. */
const CANH_O = 16;

/** Ghép thân + tán thành MỘT hình có màu theo đỉnh (một lượt vẽ cho mỗi loài mỗi ô). */
const ghep = (phan: Array<{ hinh: THREE.BufferGeometry; mau: string }>): THREE.BufferGeometry => {
  const vt: number[] = [];
  const phap: number[] = [];
  const mau: number[] = [];
  const m = new THREE.Color();
  for (const p of phan) {
    const g = p.hinh.index ? p.hinh.toNonIndexed() : p.hinh;
    g.computeVertexNormals();
    const a = g.attributes.position as THREE.BufferAttribute;
    const n = g.attributes.normal as THREE.BufferAttribute;
    m.set(p.mau);
    for (let i = 0; i < a.count; i += 1) {
      vt.push(a.getX(i), a.getY(i), a.getZ(i));
      phap.push(n.getX(i), n.getY(i), n.getZ(i));
      mau.push(m.r, m.g, m.b);
    }
  }
  const ra = new THREE.BufferGeometry();
  ra.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  ra.setAttribute('normal', new THREE.Float32BufferAttribute(phap, 3));
  ra.setAttribute('color', new THREE.Float32BufferAttribute(mau, 3));
  return ra;
};
const than = (bk: number, cao: number) => new THREE.CylinderGeometry(bk * 0.7, bk, cao, 5, 1, true).translate(0, cao / 2, 0);

const HINH: Record<LoaiCay, () => THREE.BufferGeometry> = {
  'cay-rung': () => ghep([
    { hinh: than(0.35, 7), mau: '#5b4632' },
    { hinh: new THREE.IcosahedronGeometry(4.2, 0).scale(1, 0.85, 1).translate(0, 9.5, 0), mau: '#2f5d34' },
  ]),
  xoai: () => ghep([
    { hinh: than(0.3, 3.5), mau: '#5b4632' },
    { hinh: new THREE.IcosahedronGeometry(3.4, 0).scale(1.15, 0.8, 1.15).translate(0, 5.6, 0), mau: '#3c6e2f' },
  ]),
  'thot-not': () => ghep([
    { hinh: than(0.28, 14), mau: '#4a4038' },
    { hinh: new THREE.OctahedronGeometry(2.6, 0).scale(1, 0.75, 1).translate(0, 15, 0), mau: '#3f6b33' },
  ]),
  dua: () => ghep([
    { hinh: than(0.22, 9), mau: '#6b5b45' },
    { hinh: new THREE.OctahedronGeometry(3, 0).scale(1, 0.45, 1).translate(0, 9.6, 0), mau: '#4c8a3a' },
  ]),
  tre: () => ghep([
    { hinh: new THREE.ConeGeometry(1.5, 9, 5).translate(0, 4.5, 0), mau: '#6f9a45' },
  ]),
};

export interface LopCay {
  nhom: THREE.Group;
  tongCay: number;
  /** Ẩn/hiện từng ô theo khoảng cách tới camera. `tam` = 0 thì ẩn hết. */
  capNhat: (may: THREE.Vector3, tam: number) => void;
}

/** `thay`: hình .glb thay cho hình khối của từng loài (đợt thử mô hình thật) - phải có màu theo đỉnh. */
export const dungCay = (v: DauVaoCay, thay: Partial<Record<LoaiCay, THREE.BufferGeometry>> = {}): LopCay => {
  const { d } = v;
  const nhom = new THREE.Group();
  nhom.name = 'cay';
  // Lá của mô hình thật là mặt phẳng một lớp -> vẽ hai mặt khi có hình thay.
  const vl = new THREE.MeshLambertMaterial({ vertexColors: true, side: Object.keys(thay).length ? THREE.DoubleSide : THREE.FrontSide });
  const hinh = Object.fromEntries(CAC_LOAI.map((l) => [l, thay[l] ?? HINH[l]()])) as Record<LoaiCay, THREE.BufferGeometry>;
  const o: Array<{ g: THREE.Group; x: number; z: number }> = [];
  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const truc = new THREE.Vector3(0, 1, 0);
  const vtr = new THREE.Vector3();
  const tl = new THREE.Vector3();
  let tong = 0;
  for (let r0 = 0; r0 < d.hang - 1; r0 += CANH_O) {
    for (let c0 = 0; c0 < d.cot - 1; c0 += CANH_O) {
      const c1 = Math.min(d.cot - 1, c0 + CANH_O);
      const r1 = Math.min(d.hang - 1, r0 + CANH_O);
      const cay = sinhCay(v, c0, r0, c1, r1);
      if (!cay.length) continue;
      const g = new THREE.Group();
      for (const loai of CAC_LOAI) {
        const ds: Cay[] = cay.filter((c) => c.loai === loai);
        if (!ds.length) continue;
        const luoi = new THREE.InstancedMesh(hinh[loai], vl, ds.length);
        ds.forEach((c, i) => {
          q.setFromAxisAngle(truc, c.xoay);
          mt.compose(vtr.set(c.x, c.y - 0.2, c.z), q, tl.setScalar(c.tiLe));
          luoi.setMatrixAt(i, mt);
        });
        luoi.instanceMatrix.needsUpdate = true;
        // Hộp bao của InstancedMesh tính theo hình gốc ở gốc toạ độ -> bị loại nhầm khỏi tầm nhìn; ẩn/hiện do ta tự quản.
        luoi.frustumCulled = false;
        g.add(luoi);
      }
      tong += cay.length;
      nhom.add(g);
      o.push({ g, x: d.x0 + ((c0 + c1) / 2) * d.buoc, z: d.z0 + ((r0 + r1) / 2) * d.buoc });
    }
  }
  const nuaO = (CANH_O * d.buoc) / 2;
  return {
    nhom,
    tongCay: tong,
    capNhat(may, tam) {
      for (const x of o) x.g.visible = tam > 0 && Math.hypot(x.x - may.x, x.z - may.z) < tam + nuaO;
    },
  };
};
