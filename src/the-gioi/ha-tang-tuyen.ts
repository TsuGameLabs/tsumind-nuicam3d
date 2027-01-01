/**
 * HẠ TẦNG THEO TUYẾN trong trò chơi (đợt 9 Q11 - Z1), NẠP TRỄ: cầu, cống, bờ đất, đường ruộng, rãnh, mương, dây điện, mốc ranh giới
 * (sông đã vào lớp nước). Lưới màu theo đỉnh CHIA Ô (LO-0130) + mặt nước mương + dây; phần đi được / vật cản trả về để `main.ts` nạp vào Rapier.
 */
import * as THREE from 'three';
import { dungHaTang, type KieuHt } from '../loi/ha-tang-tuyen';
import { datHuongLen } from '../loi/hinh-duong';
import { dungLuoiO, type LopTheoTam } from './luoi-o';

export const dungLopHaTang = (ds: ReadonlyArray<{ kieu: KieuHt; diem: Array<[number, number]>; rong?: number; cao?: number }>, caoTai: (x: number, z: number) => number) => {
  const nhom = new THREE.Group();
  nhom.name = 'ha-tang-tuyen';
  const vt: number[] = []; const mau: number[] = []; const vc: number[] = []; const vn: number[] = []; const day: number[] = [];
  for (const t of ds) {
    if (t.kieu === 'song') continue;
    const h = dungHaTang(t, caoTai);
    for (const v of h.vt) vt.push(v);
    for (const v of h.mau) mau.push(v);
    for (const v of h.vc) vc.push(v);
    for (const v of h.nuoc) vn.push(v);
    for (const v of h.day) day.push(v);
  }
  let theoTam: LopTheoTam | null = null;
  if (vt.length) {
    // Màu trong lõi là sRGB; thuộc tính màu đỉnh của three.js là màu tuyến tính.
    const cl = new THREE.Color();
    for (let i = 0; i < mau.length; i += 3) { cl.setRGB(mau[i], mau[i + 1], mau[i + 2], THREE.SRGBColorSpace); mau[i] = cl.r; mau[i + 1] = cl.g; mau[i + 2] = cl.b; }
    // Cánh đồng pin mặt trời là ~30 nghìn tấm x 24 tam giác: chân cột và thanh mảnh chỉ vẽ ở gần.
    const l = dungLuoiO(vt, mau, { ten: 'ha-tang-luoi', vl: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), canh: 80, nho: 0.1, gan: 0.4, xa: 8 });
    if (l.luoi.length) nhom.add(...l.luoi);
    theoTam = l;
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
  return { nhom, vc: hvc, theoTam };
};
