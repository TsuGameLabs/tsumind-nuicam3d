/**
 * HẠ TẦNG THEO TUYẾN trong trò chơi (đợt 9 Q11 - Z1), NẠP TRỄ: cầu, cống, bờ đất, đường ruộng, rãnh, mương, dây điện, mốc ranh giới
 * (sông đã vào lớp nước). Lưới màu theo đỉnh CHIA Ô (LO-0130) + mặt nước mương + dây; phần đi được / vật cản trả về để `main.ts` nạp vào Rapier.
 */
import * as THREE from 'three';
import { gomTheoO } from '../loi/chia-o';
import { dungHaTang, khuonPin, THONG_SO_HT, viTriPin, type ChoPin, type KieuHt } from '../loi/ha-tang-tuyen';
import { hienCoTre } from '../loi/quan-ly-o';
import { datHuongLen } from '../loi/hinh-duong';
import { dungLuoiO, type LopTheoTam } from './luoi-o';

type TuyenHt = { kieu: KieuHt; diem: Array<[number, number]>; rong?: number; cao?: number };

const hinhMau = (vt: number[], mau: number[]): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry();
  const cl = new THREE.Color();
  const m = new Float32Array(mau.length);
  for (let i = 0; i < mau.length; i += 3) cl.setRGB(mau[i], mau[i + 1], mau[i + 2], THREE.SRGBColorSpace).toArray(m, i);
  g.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  g.setAttribute('color', new THREE.BufferAttribute(m, 3));
  g.computeVertexNormals();
  return g;
};

/**
 * Cánh đồng pin mặt trời (~31 nghìn tấm): MỘT khuôn + ma trận từng tấm, chia ô 80 m (LO-0130). Trải ra thành lưới liền thì mất 740
 * nghìn tam giác: hơn 100 MB bộ nhớ và phần lớn thời gian dựng hạ tầng lúc vào cảnh. Chân cột chỉ vẽ ở gần.
 */
const dungPin = (ds: readonly TuyenHt[], caoTai: (x: number, z: number) => number): LopTheoTam & { luoi: THREE.InstancedMesh[] } => {
  const theoCo = new Map<string, { rong: number; cao: number; cho: ChoPin[] }>();
  for (const t of ds) {
    const rong = t.rong ?? THONG_SO_HT[t.kieu].rong; const cao = t.cao ?? THONG_SO_HT[t.kieu].cao;
    const k = `${rong}|${cao}`;
    let c = theoCo.get(k);
    if (!c) { c = { rong, cao, cho: [] }; theoCo.set(k, c); }
    for (const q of viTriPin(t.diem, caoTai)) c.cho.push(q);
  }
  // Hai mặt tấm trùng chỗ: mỗi mặt chỉ vẽ một phía để không nhấp nháy.
  const vl = new THREE.MeshLambertMaterial({ vertexColors: true });
  const o: Array<{ tam: THREE.InstancedMesh; chan: THREE.InstancedMesh }> = [];
  const mt = new THREE.Matrix4();
  for (const c of theoCo.values()) {
    const k = khuonPin(c.rong, c.cao);
    const [hTam, hChan] = [hinhMau(k.tam.vt, k.tam.mau), hinhMau(k.chan.vt, k.chan.mau)];
    for (const cho of gomTheoO(c.cho, 80)) {
      const tam = new THREE.InstancedMesh(hTam, vl, cho.length);
      const chan = new THREE.InstancedMesh(hChan, vl, cho.length);
      cho.forEach((q, i) => tam.setMatrixAt(i, mt.makeRotationY(q.goc).setPosition(q.x, q.y, q.z)));
      chan.instanceMatrix = tam.instanceMatrix;
      tam.computeBoundingSphere();
      chan.computeBoundingSphere();
      tam.name = 'pin-mat-troi'; chan.name = 'pin-chan-cot';
      tam.matrixAutoUpdate = false; chan.matrixAutoUpdate = false;
      o.push({ tam, chan });
    }
  }
  return {
    luoi: o.flatMap((q) => [q.tam, q.chan]),
    capNhat(may, tamCay) {
      for (const { tam, chan } of o) {
        const b = tam.boundingSphere!;
        const kc = Math.hypot(b.center.x - may.x, b.center.z - may.z) - b.radius;
        tam.visible = hienCoTre(tam.visible, kc, 8 * tamCay);
        chan.visible = hienCoTre(chan.visible, kc, 0.4 * tamCay);
      }
    },
  };
};

export const dungLopHaTang = (ds: readonly TuyenHt[], caoTai: (x: number, z: number) => number) => {
  const nhom = new THREE.Group();
  nhom.name = 'ha-tang-tuyen';
  const vt: number[] = []; const mau: number[] = []; const vc: number[] = []; const vn: number[] = []; const day: number[] = [];
  for (const t of ds) {
    if (t.kieu === 'song' || t.kieu === 'pin-mat-troi') continue;
    const h = dungHaTang(t, caoTai);
    for (const v of h.vt) vt.push(v);
    for (const v of h.mau) mau.push(v);
    for (const v of h.vc) vc.push(v);
    for (const v of h.nuoc) vn.push(v);
    for (const v of h.day) day.push(v);
  }
  const cacLop: LopTheoTam[] = [];
  const dsPin = ds.filter((t) => t.kieu === 'pin-mat-troi');
  if (dsPin.length) {
    const p = dungPin(dsPin, caoTai);
    if (p.luoi.length) nhom.add(...p.luoi);
    cacLop.push(p);
  }
  if (vt.length) {
    // Màu trong lõi là sRGB; thuộc tính màu đỉnh của three.js là màu tuyến tính.
    const cl = new THREE.Color();
    for (let i = 0; i < mau.length; i += 3) { cl.setRGB(mau[i], mau[i + 1], mau[i + 2], THREE.SRGBColorSpace); mau[i] = cl.r; mau[i + 1] = cl.g; mau[i + 2] = cl.b; }
    // Thanh mảnh (lan can, cột) chỉ vẽ ở gần.
    const l = dungLuoiO(vt, mau, { ten: 'ha-tang-luoi', vl: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), canh: 80, nho: 0.1, gan: 0.4, xa: 8 });
    if (l.luoi.length) nhom.add(...l.luoi);
    cacLop.push(l);
  }
  if (vn.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vn, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#2b6f73', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    m.name = 'nuoc-muong';
    m.castShadow = false;
    nhom.add(m);
  }
  if (day.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(day, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#1f2937' }));
    l.name = 'day-dien';
    nhom.add(l);
  }
  let hvc: THREE.BufferGeometry | null = null;
  if (vc.length) {
    datHuongLen(vc);
    hvc = new THREE.BufferGeometry();
    hvc.setAttribute('position', new THREE.Float32BufferAttribute(vc, 3));
  }
  const theoTam: LopTheoTam | null = cacLop.length ? { capNhat: (may, tamCay) => { for (const l of cacLop) l.capNhat(may, tamCay); } } : null;
  return { nhom, vc: hvc, theoTam };
};
