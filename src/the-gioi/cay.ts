/**
 * CÂY CỐI trong cảnh (Giai đoạn 2): hình TẠM rất ít tam giác dựng bằng mã (thân + tán), vẽ bằng `InstancedMesh` theo từng Ô
 * địa hình và từng loài; ô nào xa hơn tầm cây của mức đồ họa thì ẩn cả ô. Mô hình cây thật (mục 6.3) thay vào `HINH` sau.
 */
import * as THREE from 'three';
import { hienCoTre } from '../loi/quan-ly-o';
import { dungYen } from './luoi-o';
import { ganGio } from './gio-nuoc';
import { CAC_LOAI, sinhCay, soCayTheoMatDo, xepThua, type Cay, type DauVaoCay, type LoaiCay } from '../loi/cay';
import { cayDaSua, type BanTheGoi } from '../loi/ban-the-goi';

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
  readonly tongCay: number;
  /** Số cây của các ô đã dựng. Vòng lặp khung hình chỉ được đọc số này: `tongCay` sinh nốt cả xã. */
  soDaDung: () => number;
  /**
   * Ẩn/hiện từng ô theo khoảng cách tới camera (`tam` = 0 thì ẩn hết) và đổi các cây trong bán kính `gan` mét sang MÔ HÌNH THẬT.
   * Đo 13/10/2026: vẽ mô hình thật (500-800 tam giác) cho mọi cây trong tầm cho 818 nghìn tam giác mỗi khung hình ở mức Vừa
   * (ngân sách ~100 nghìn) - nên cây xa vẫn là hình khối ~40 tam giác, chỉ vài chục cây quanh người chơi là mô hình thật.
   */
  capNhat: (may: THREE.Vector3, tam: number, gan?: number, quanh?: THREE.Vector3) => void;
  dangVeThat: () => number;
  /** O2: phần cây được vẽ (0..1, bảng 2.8: Thấp 35 % - Vừa 70 % - Cao 100 %). Gọi mỗi khung được - không đổi thì thoát ngay. */
  datMatDo: (matDo: number) => void;
  /** Các cây trong bán kính `r` mét quanh (x, z), gần trước - cho bể trụ va chạm thân cây. */
  quanh: (x: number, z: number, r: number, toiDa: number) => Cay[];
}

const TOI_DA_GAN = 90;

/**
 * `that`: hình .glb của từng loài (phải có màu theo đỉnh) - dùng cho cây ở GẦN.
 * `bt` (ST10g): bản thể cây studio đã ẩn / dời / xoay / co - áp ngay sau `sinhCay` của từng ô, trước khi xếp thưa / dựng hình, nên
 * cây bị ẩn không chiếm chỗ trong `InstancedMesh` và cây dời có cả trụ va chạm (`quanh`) ở chỗ mới.
 */
export const dungCay = (v: DauVaoCay, that: Partial<Record<LoaiCay, THREE.BufferGeometry>> = {}, bt?: BanTheGoi | null): LopCay => {
  const { d } = v;
  const nhom = new THREE.Group();
  nhom.name = 'cay';
  const vl = new THREE.MeshLambertMaterial({ vertexColors: true });
  // Lá của mô hình thật là mặt phẳng một lớp -> vẽ hai mặt.
  // Tán cây đung đưa nhẹ theo gió (đợt 3 Phase 7) - độ dẻo thấp, gốc + thân gần như đứng yên (biên độ theo bình phương độ cao).
  const vlThat = ganGio(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 9, 0.22);
  const hinh = Object.fromEntries(CAC_LOAI.map((l) => [l, HINH[l]()])) as Record<LoaiCay, THREE.BufferGeometry>;
  interface Lo { luoi: THREE.InstancedMesh; ds: Cay[]; loai: LoaiCay }
  const o: Array<{ g: THREE.Group; x: number; z: number; lo: Lo[] }> = [];
  const nuaO = (CANH_O * d.buoc) / 2;
  let ganCu = -1;
  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const truc = new THREE.Vector3(0, 1, 0);
  const vtr = new THREE.Vector3();
  const tl = new THREE.Vector3();
  const KHONG = new THREE.Matrix4().makeScale(0, 0, 0);
  const maTran = (c: Cay) => { q.setFromAxisAngle(truc, c.xoay); return mt.compose(vtr.set(c.x, c.y - 0.2, c.z), q, tl.setScalar(c.tiLe)); };
  // LO-0130: ô cây chỉ SINH khi lọt vào tầm vẽ. Ô ngoài tầm vốn luôn ẩn mà sinh đủ cả xã lúc vào cảnh thì điện thoại đứng hình nhiều
  // giây. Vị trí cây tính bằng số băm theo ô lưới nên sinh lúc nào cũng ra đúng cây đó.
  interface OCho { x: number; z: number; c0: number; r0: number; c1: number; r1: number; cay: readonly Cay[] | null }
  const cho: OCho[] = [];
  for (let r0 = 0; r0 < d.hang - 1; r0 += CANH_O) {
    for (let c0 = 0; c0 < d.cot - 1; c0 += CANH_O) {
      const c1 = Math.min(d.cot - 1, c0 + CANH_O);
      const r1 = Math.min(d.hang - 1, r0 + CANH_O);
      cho.push({ x: d.x0 + ((c0 + c1) / 2) * d.buoc, z: d.z0 + ((r0 + r1) / 2) * d.buoc, c0, r0, c1, r1, cay: null });
    }
  }
  const sinh = ({ c0, r0, c1, r1 }: OCho): readonly Cay[] => cayDaSua(sinhCay(v, c0, r0, c1, r1), d, bt);
  let soDaDung = 0;
  let matDoCu = 1;
  const dungO = (k: OCho) => {
    const cay = k.cay ?? sinh(k);
    if (!cay.length) return;
    const g = new THREE.Group();
    const lo: Lo[] = [];
    for (const loai of CAC_LOAI) {
      const ds: Cay[] = xepThua(cay.filter((c) => c.loai === loai));
      if (!ds.length) continue;
      const luoi = new THREE.InstancedMesh(hinh[loai], vl, ds.length);
      ds.forEach((c, i) => luoi.setMatrixAt(i, maTran(c)));
      luoi.instanceMatrix.needsUpdate = true;
      // Hình cầu bao tính MỘT lần theo đủ mọi bản (trước khi thưa / thu về 0) -> ô sau lưng không vẽ (LO-0130).
      luoi.computeBoundingSphere();
      luoi.count = soCayTheoMatDo(ds.length, matDoCu);
      luoi.castShadow = true;
      g.add(luoi);
      lo.push({ luoi, ds, loai });
    }
    soDaDung += cay.length;
    nhom.add(g);
    dungYen(g);
    o.push({ g, x: k.x, z: k.z, lo });
    // Ô mới có thể chứa cây ở gần thì bể cây gần xét lại (chưa có bể: tamX là NaN nên phép so sai).
    if (Math.hypot(k.x - tamX, k.z - tamZ) < nuaO * 1.5 + 200) ganCu = -1;
  };
  /** Dựng các ô vừa vào tầm `r`: lượt đầu, ô sát camera và ô sát người chơi (cây là vật cản) thì dựng ngay, còn lại mỗi khung một ô. */
  let daDungDau = false;
  const dungTrongTam = (x: number, z: number, r: number, nguoi: { x: number; z: number }) => {
    let soXa = 0;
    // Duyệt ngược để rút ô ngay trong mảng: hàm chạy mỗi khung, không cấp phát.
    for (let i = cho.length - 1; i >= 0; i -= 1) {
      const k = cho[i];
      const xa = Math.hypot(k.x - x, k.z - z);
      const sat = Math.min(xa, Math.hypot(k.x - nguoi.x, k.z - nguoi.z)) < nuaO * 1.5 + 45;
      if (!sat && (xa >= r || (daDungDau && soXa > 0))) continue;
      if (!sat) soXa += 1;
      cho.splice(i, 1);
      dungO(k);
    }
    daDungDau = true;
  };
  // Bể cây GẦN: mỗi loài có mô hình thật một InstancedMesh; cây đang ở trong bể thì bản hình khối của nó bị thu về 0.
  const be = new Map<LoaiCay, THREE.InstancedMesh>();
  for (const loai of CAC_LOAI) {
    const h = that[loai];
    if (!h) continue;
    const luoi = new THREE.InstancedMesh(h, vlThat, TOI_DA_GAN);
    luoi.count = 0;
    luoi.frustumCulled = false;
    nhom.add(luoi);
    be.set(loai, luoi);
  }
  let dangThay: Array<{ lo: Lo; i: number }> = [];
  let tamX = Number.NaN;
  let tamZ = Number.NaN;
  const doiBe = (x: number, z: number, gan: number) => {
    for (const t of dangThay) { t.lo.luoi.setMatrixAt(t.i, maTran(t.lo.ds[t.i])); t.lo.luoi.instanceMatrix.needsUpdate = true; }
    dangThay = [];
    for (const b of be.values()) b.count = 0;
    if (gan <= 0) return;
    for (const x_ of o) {
      if (Math.hypot(x_.x - x, x_.z - z) > gan + nuaO * 1.5) continue;
      for (const lo of x_.lo) {
        const b = be.get(lo.loai);
        if (!b) continue;
        lo.ds.forEach((c, i) => {
          if (i >= lo.luoi.count || b.count >= TOI_DA_GAN || Math.hypot(c.x - x, c.z - z) > gan) return;
          b.setMatrixAt(b.count, maTran(c));
          b.count += 1;
          lo.luoi.setMatrixAt(i, KHONG);
          lo.luoi.instanceMatrix.needsUpdate = true;
          dangThay.push({ lo, i });
        });
      }
    }
    for (const b of be.values()) b.instanceMatrix.needsUpdate = true;
  };
  dungYen(nhom);
  return {
    nhom,
    // Chỉ công cụ đo và studio hỏi: sinh nốt danh sách các ô chưa dựng.
    soDaDung: () => soDaDung,
    get tongCay() { return soDaDung + cho.reduce((t, k) => t + (k.cay ??= sinh(k)).length, 0); },
    dangVeThat: () => dangThay.length,
    quanh(x, z, r, toiDa) {
      const ra: Array<{ c: Cay; kc: number }> = [];
      for (const x_ of o) {
        if (Math.hypot(x_.x - x, x_.z - z) > r + nuaO * 1.5) continue;
        // Cây đang bị thưa (ngoài `count`) không vẽ -> cũng không có thân va chạm.
        for (const lo of x_.lo) for (let i = 0; i < lo.luoi.count; i += 1) { const c = lo.ds[i]; const kc = Math.hypot(c.x - x, c.z - z); if (kc <= r) ra.push({ c, kc }); }
      }
      return ra.sort((a, b) => a.kc - b.kc).slice(0, toiDa).map((t) => t.c);
    },
    datMatDo(m) {
      if (m === matDoCu) return;
      matDoCu = m;
      for (const x_ of o) for (const lo of x_.lo) lo.luoi.count = soCayTheoMatDo(lo.ds.length, m);
      ganCu = -1; // bể cây gần dựng lại theo số cây mới
    },
    capNhat(may, tam, gan = 0, quanh = may) {
      if (tam > 0 && cho.length) dungTrongTam(may.x, may.z, tam + nuaO, quanh);
      // Trễ chống nhấp nháy ở mép tầm (đợt 4 Phase R4).
      for (const x of o) x.g.visible = tam > 0 && hienCoTre(x.g.visible, Math.hypot(x.x - may.x, x.z - may.z), tam + nuaO);
      const g = tam > 0 ? gan : 0;
      // Đổi bể khi đi quá 12 m hoặc mức đồ họa đổi.
      if (be.size && (g !== ganCu || Math.hypot(quanh.x - tamX, quanh.z - tamZ) > 12)) { tamX = quanh.x; tamZ = quanh.z; ganCu = g; doiBe(quanh.x, quanh.z, g); }
    },
  };
};
