/**
 * CÔNG TRÌNH THAM SỐ trong trò chơi (đợt 9 Q13), NẠP TRỄ: mỗi thao tác `cong-trinh-ts` -> lưới màu theo đỉnh (hệ thế giới) + lưới vật
 * cản (sàn, tường có cửa, cầu thang, lan can, mái) + mặt bằng thế giới (để cây / nhà mẫu không mọc đè). Cao độ đặt theo góc CAO nhất
 * của mặt bằng (móng che phía thấp).
 */
import * as THREE from 'three';
import { dungCongTrinhTs, raTheGioi, type CongTrinhTs, type Diem2 } from '../loi/dung-cong-trinh';
import { datHuongLen } from '../loi/hinh-duong';

export const yDatCongTrinh = (ct: { x: number; z: number; huong: number; ts: CongTrinhTs }, caoTai: (x: number, z: number) => number): number => {
  const v = raTheGioi(ct.ts.vien.flatMap(([x, z]) => [x, 0, z]), ct.x, 0, ct.z, ct.huong);
  let y = -Infinity;
  for (let i = 0; i < v.length; i += 3) y = Math.max(y, caoTai(v[i], v[i + 2]));
  return y;
};

export const dungLopCongTrinhTs = (ds: ReadonlyArray<{ id: string; x: number; z: number; huong: number; ts: CongTrinhTs }>, caoTai: (x: number, z: number) => number, denTang?: (id: string) => number | undefined) => {
  const nhom = new THREE.Group();
  nhom.name = 'cong-trinh-ts';
  const vc: number[] = [];
  const vien: Diem2[][] = [];
  const cl = new THREE.Color();
  const canhBao = new Map<string, string[]>();
  for (const c of ds) {
    const y = yDatCongTrinh(c, caoTai);
    const h = dungCongTrinhTs(c.ts, denTang?.(c.id));
    canhBao.set(c.id, h.canhBao);
    const vt = raTheGioi(h.vt, c.x, y, c.z, c.huong);
    for (let i = 0; i < h.mau.length; i += 3) { cl.setRGB(h.mau[i], h.mau[i + 1], h.mau[i + 2], THREE.SRGBColorSpace); h.mau[i] = cl.r; h.mau[i + 1] = cl.g; h.mau[i + 2] = cl.b; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(h.mau, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.name = `ctts:${c.id}`;
    m.userData.idThem = c.id;
    m.castShadow = true; m.receiveShadow = true;
    nhom.add(m);
    for (const v of raTheGioi(h.vc, c.x, y, c.z, c.huong)) vc.push(v);
    const w = raTheGioi(c.ts.vien.flatMap(([x, z]) => [x, 0, z]), c.x, 0, c.z, c.huong);
    vien.push(Array.from({ length: w.length / 3 }, (_, i): Diem2 => [w[i * 3], w[i * 3 + 2]]));
  }
  let hvc: THREE.BufferGeometry | null = null;
  if (vc.length) {
    datHuongLen(vc);
    hvc = new THREE.BufferGeometry();
    hvc.setAttribute('position', new THREE.Float32BufferAttribute(vc, 3));
  }
  return { nhom, vc: hvc, vien, canhBao };
};
