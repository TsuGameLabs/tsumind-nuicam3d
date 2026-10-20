/**
 * HIỆU ỨNG VÙNG trong trò chơi (đợt 4, Phase D4): vùng khoanh trong studio (`WorldPatch` thao tác `vung`) thành cảnh. Mọi vị trí sinh
 * TẤT ĐỊNH từ đa giác + mã vùng (`src/loi/vung-the-gioi.ts`). Nạp TRỄ (chỉ khi gói thế giới có vùng).
 *   ruộng lúa: mặt lúa xanh bám đất (ô 3 m, màu lệch nhẹ từng ô) · bãi đỗ: mặt bê tông · vườn cây: xoài / dừa rải đều
 *   khu dân cư: nhà mẫu theo lưới, tránh đường / nhà có sẵn · hàng rào: cọc + thanh ngang dọc viền · khu cấm: cọc đỏ dọc viền
 *   (tường vô hình của khu cấm do `main.ts` dựng trong Rapier).
 * Ngân sách: mỗi vùng tối đa 6.000 ô mặt, 40 cây, 25 nhà, 600 cọc.
 */
import * as THREE from 'three';
import type { ThaoTac } from '../loi/the-gioi-patch';
import { diemDocVien, diemTrongVung, dienTich, sinhTheoMa, trongDaGiac } from '../loi/vung-the-gioi';
import { lay } from '../tai-nguyen/quan-ly';

type Vung = Extract<ThaoTac, { loai: 'vung' }>;
export interface NguCanhVung {
  caoMat: (x: number, z: number) => number;
  trenDuong: (x: number, z: number, le: number) => boolean;
  nha: ReadonlyArray<{ vong: Array<[number, number]> }>;
}

// Đợt 9 Q11 (Z10): ruộng lúa = MẶT NƯỚC RUỘNG (xanh rêu, hơi bóng) ở độ sâu studio đặt - khóm lúa (`ruong-lua.ts`) mọc lên từ nước.
const MAT: Partial<Record<Vung['kieu'], { mau: string; lech: number; nuoc?: boolean }>> = { 'ruong-lua': { mau: '#4f6b45', lech: 0.06, nuoc: true }, 'bai-do': { mau: '#9ca3af', lech: 0.03 } };

/** Mặt phủ bám đất: các ô vuông nhỏ đặt theo độ cao từng góc (đất lưới 30 m - mặt lớn một tấm sẽ chìm / nổi). */
const matPhu = (v: Vung, ng: NguCanhVung, mau: string, lech: number, nuoc = false): THREE.Mesh => {
  const buoc = Math.max(3, Math.sqrt(dienTich(v.vong) / 6000));
  // Đợt 9 Q17: bỏ các ô nằm trong LỖ của vùng.
  const diem = diemTrongVung(v.vong, buoc, v.id, 0, 6000).filter(([x, z]) => !v.lo?.some((l) => trongDaGiac(x, z, l)));
  const vt = new Float32Array(diem.length * 18);
  const mauDinh = new Float32Array(diem.length * 18);
  const goc = new THREE.Color(mau);
  const c = new THREE.Color();
  const r = sinhTheoMa(`${v.id}:mau`);
  const h = buoc / 2;
  diem.forEach(([x, z], i) => {
    const nang = nuoc ? Math.max(0.02, v.mucNuoc ?? 0.06) : 0.12;
    const y = (px: number, pz: number) => ng.caoMat(px, pz) + nang;
    const p = [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z - h], [x + h, z + h], [x - h, z + h]];
    c.copy(goc).offsetHSL(0, 0, (r() * 2 - 1) * lech);
    p.forEach(([px, pz], k) => { vt.set([px, y(px, pz), pz], i * 18 + k * 3); mauDinh.set([c.r, c.g, c.b], i * 18 + k * 3); });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(vt, 3));
  g.setAttribute('color', new THREE.BufferAttribute(mauDinh, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, nuoc
    ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.05, transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -2 })
    : new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.receiveShadow = true;
  m.name = `vung:${v.id}`;
  return m;
};

const cocDocVien = (v: Vung, ng: NguCanhVung, buoc: number, mau: string, cao: number): THREE.InstancedMesh => {
  const diem = diemDocVien(v.vong, buoc);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, cao, 0.12), new THREE.MeshLambertMaterial({ color: mau }), Math.max(1, diem.length));
  const mt = new THREE.Matrix4();
  diem.forEach(([x, z], i) => im.setMatrixAt(i, mt.makeTranslation(x, ng.caoMat(x, z) + cao / 2, z)));
  im.count = diem.length;
  im.castShadow = true;
  im.name = `vung:${v.id}:coc`;
  return im;
};

const thanhNgang = (v: Vung, ng: NguCanhVung): THREE.Mesh[] => v.vong.map(([ax, az], i) => {
  const [bx, bz] = v.vong[(i + 1) % v.vong.length];
  const l = Math.hypot(bx - ax, bz - az);
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, 0.08, 0.05), new THREE.MeshLambertMaterial({ color: '#8b5a2b' }));
  const mx = (ax + bx) / 2; const mz = (az + bz) / 2;
  m.position.set(mx, ng.caoMat(mx, mz) + 0.9, mz);
  m.rotation.y = Math.atan2(-(bz - az), bx - ax);
  return m;
});

const datMoHinh = async (nhom: THREE.Group, v: Vung, ng: NguCanhVung, ds: string[], buoc: number, toiDa: number, tranh: (x: number, z: number) => boolean) => {
  const r = sinhTheoMa(`${v.id}:mo`);
  let n = 0;
  for (const [x, z] of diemTrongVung(v.vong, buoc, v.id, 0.3, toiDa * 3)) {
    if (n >= toiDa) break;
    if (tranh(x, z) || v.lo?.some((l) => trongDaGiac(x, z, l))) continue;
    const g = await lay(ds[Math.floor(r() * ds.length)]);
    if (!g) continue;
    const o = g.scene.clone(true);
    o.position.set(x, ng.caoMat(x, z), z);
    o.rotation.y = r() * Math.PI * 2;
    o.scale.setScalar(0.85 + r() * 0.3);
    o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    nhom.add(o);
    n += 1;
  }
};

export const dungVung = (ds: readonly Vung[], ng: NguCanhVung): { nhom: THREE.Group; xong: Promise<void> } => {
  const nhom = new THREE.Group();
  nhom.name = 'vung-studio';
  const viec: Array<Promise<void>> = [];
  const dinhNha = (x: number, z: number, le: number) => ng.nha.some((n) => trongDaGiac(x, z, n.vong) || n.vong.some(([nx, nz]) => Math.hypot(nx - x, nz - z) < le));
  for (const v of ds) {
    const mat = MAT[v.kieu];
    if (mat) nhom.add(matPhu(v, ng, mat.mau, mat.lech, mat.nuoc));
    if (v.kieu === 'hang-rao') { nhom.add(cocDocVien(v, ng, 2.5, '#8b5a2b', 1.2)); nhom.add(...thanhNgang(v, ng)); }
    if (v.kieu === 'khu-cam') nhom.add(cocDocVien(v, ng, 6, '#dc2626', 1));
    if (v.kieu === 'vuon-cay') viec.push(datMoHinh(nhom, v, ng, ['xoai', 'dua', 'xoai'], 9, 40, (x, z) => ng.trenDuong(x, z, 2) || dinhNha(x, z, 3)));
    if (v.kieu === 'khu-dan-cu') viec.push(datMoHinh(nhom, v, ng, ['nha-cap-4', 'nha-ton', 'nha-cap-4'], 20, 25, (x, z) => ng.trenDuong(x, z, 6) || dinhNha(x, z, 12)));
  }
  return { nhom, xong: Promise.all(viec).then(() => undefined) };
};
