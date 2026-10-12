/**
 * DỰNG CẢNH (three.js): lưới địa hình từ lưới độ cao, bầu trời, sương mù, ánh sáng, viền ranh giới.
 *
 * Giai đoạn 0 dùng MỘT lưới cho cả xã (590 x 325 đỉnh, ~380 nghìn tam giác) và tô màu theo độ cao + độ dốc. LOD/streaming
 * theo ô và ảnh vệ tinh Sentinel-2 là việc của Giai đoạn 1 - con số đo ở README quyết định có cần sớm hơn không.
 */
import * as THREE from 'three';
import { caoTai, type DiaHinh } from '../loi/dia-hinh';
import type { RanhGioi } from '../loi/ranh-gioi';

/** Bảng màu theo độ cao (mét) - đồng ruộng, chân núi, rừng, đá. Màu TẠM cho tới khi có ảnh vệ tinh. */
const BAC_MAU: Array<[number, THREE.Color]> = [
  [0, new THREE.Color('#7fa35a')],
  [25, new THREE.Color('#8fae5e')],
  [120, new THREE.Color('#5f8f4a')],
  [350, new THREE.Color('#3f7340')],
  [600, new THREE.Color('#4f7a52')],
  [720, new THREE.Color('#8a8f7c')],
];
const DA = new THREE.Color('#857f72');

const mauTheoCao = (h: number, ra: THREE.Color): THREE.Color => {
  for (let i = 1; i < BAC_MAU.length; i += 1) {
    if (h <= BAC_MAU[i][0]) {
      const [h0, m0] = BAC_MAU[i - 1];
      const [h1, m1] = BAC_MAU[i];
      return ra.copy(m0).lerp(m1, (h - h0) / (h1 - h0));
    }
  }
  return ra.copy(BAC_MAU[BAC_MAU.length - 1][1]);
};

export const dungDiaHinh = (d: DiaHinh): THREE.Mesh => {
  const hinh = new THREE.PlaneGeometry(d.rong, d.dai, d.cot - 1, d.hang - 1);
  hinh.rotateX(-Math.PI / 2); // mặt phẳng XY -> XZ; hàng 0 (v = 1) nằm ở z âm = BẮC, khớp thứ tự của lưới độ cao
  const vt = hinh.attributes.position as THREE.BufferAttribute;
  const mau = new Float32Array(vt.count * 3);
  const m = new THREE.Color();
  for (let i = 0; i < vt.count; i += 1) vt.setY(i, d.cao[i]);
  hinh.computeVertexNormals();
  const phap = hinh.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < vt.count; i += 1) {
    mauTheoCao(d.cao[i], m);
    // Sườn dốc lộ đá: pháp tuyến càng nghiêng càng ngả về màu đá.
    const doc = 1 - phap.getY(i);
    m.lerp(DA, Math.min(1, Math.max(0, (doc - 0.12) * 3)));
    mau.set([m.r, m.g, m.b], i * 3);
  }
  hinh.setAttribute('color', new THREE.BufferAttribute(mau, 3));
  const luoi = new THREE.Mesh(hinh, new THREE.MeshLambertMaterial({ vertexColors: true }));
  luoi.name = 'dia-hinh';
  luoi.receiveShadow = true;
  return luoi;
};

/** Viền ranh giới: nét đứt đỏ bám địa hình, nâng 6 m để không chìm vào sườn núi (mục 3.1). */
export const dungRanhGioi = (r: RanhGioi, d: DiaHinh): THREE.Group => {
  const nhom = new THREE.Group();
  nhom.name = 'ranh-gioi';
  for (const v of r.vong) {
    const diem: THREE.Vector3[] = [];
    for (let i = 0; i < v.length; i += 1) {
      const [x0, z0] = v[i];
      const [x1, z1] = v[(i + 1) % v.length];
      // Chia nhỏ từng cạnh ~40 m để đường bám theo địa hình thay vì xuyên qua đồi.
      const doan = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 40));
      for (let k = 0; k < doan; k += 1) {
        const x = x0 + ((x1 - x0) * k) / doan;
        const z = z0 + ((z1 - z0) * k) / doan;
        diem.push(new THREE.Vector3(x, caoTai(d, x, z) + 6, z));
      }
    }
    if (diem.length) diem.push(diem[0].clone());
    const duong = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(diem),
      new THREE.LineDashedMaterial({ color: 0xff2a2a, dashSize: 30, gapSize: 18, fog: false })
    );
    duong.computeLineDistances();
    nhom.add(duong);
  }
  return nhom;
};

export const dungCanh = (): { canh: THREE.Scene; matTroi: THREE.DirectionalLight } => {
  const canh = new THREE.Scene();
  const troi = new THREE.Color('#9fc7e8');
  canh.background = troi;
  canh.fog = new THREE.Fog(troi, 900, 9000);
  canh.add(new THREE.HemisphereLight(0xdfeeff, 0x566b3f, 1.1));
  const matTroi = new THREE.DirectionalLight(0xfff2d6, 1.6);
  matTroi.position.set(-3000, 4000, 2000);
  canh.add(matTroi);
  return { canh, matTroi };
};
