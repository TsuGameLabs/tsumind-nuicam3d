/**
 * ĐƯỜNG và NHÀ trong cảnh (Giai đoạn 1-2, mục 8.5) - khối đơn giản từ dữ liệu OpenStreetMap (`npm run duong`).
 * Đường: dải phẳng bám địa hình, chia nhỏ ~20 m, nhô 0,35 m để không nhấp nháy với mặt đất. Nhà: hộp đùn từ điểm móng thấp
 * nhất, mái phẳng; cơ sở tín ngưỡng tô màu ngói. Mỗi lớp gộp thành MỘT hình (một lượt vẽ).
 */
import * as THREE from 'three';
import { caoTai, type DiaHinh } from '../loi/dia-hinh';

export interface Duong { cap: string; rong: number; ten: string | null; diem: Array<[number, number]> }
export interface Nha { cao: number; loai: 'nha' | 'chua'; vong: Array<[number, number]> }

export const dungDuong = (ds: Duong[], d: DiaHinh): THREE.Mesh => {
  const vt: number[] = [];
  const mau: number[] = [];
  const nhua = new THREE.Color('#5a5d63');
  const dat = new THREE.Color('#9a8566');
  for (const du of ds) {
    const m = du.rong >= 4 ? nhua : dat;
    // Chia nhỏ để bám địa hình.
    const p: Array<[number, number]> = [];
    for (let i = 0; i < du.diem.length - 1; i += 1) {
      const [x0, z0] = du.diem[i];
      const [x1, z1] = du.diem[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 20));
      for (let k = 0; k < n; k += 1) p.push([x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n]);
    }
    p.push(du.diem[du.diem.length - 1]);
    const nua = du.rong / 2;
    const mep: Array<[number, number, number, number, number, number]> = [];
    for (let i = 0; i < p.length; i += 1) {
      const a = p[Math.max(0, i - 1)];
      const b = p[Math.min(p.length - 1, i + 1)];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const dai = Math.hypot(dx, dz) || 1;
      const nx = (-dz / dai) * nua;
      const nz = (dx / dai) * nua;
      const y = caoTai(d, p[i][0], p[i][1]) + 0.35;
      mep.push([p[i][0] + nx, y, p[i][1] + nz, p[i][0] - nx, y, p[i][1] - nz]);
    }
    for (let i = 0; i < mep.length - 1; i += 1) {
      const a = mep[i];
      const b = mep[i + 1];
      vt.push(a[0], a[1], a[2], b[0], b[1], b[2], a[3], a[4], a[5], a[3], a[4], a[5], b[0], b[1], b[2], b[3], b[4], b[5]);
      for (let k = 0; k < 6; k += 1) mau.push(m.r, m.g, m.b);
    }
  }
  const hinh = new THREE.BufferGeometry();
  hinh.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  hinh.setAttribute('color', new THREE.Float32BufferAttribute(mau, 3));
  hinh.computeVertexNormals();
  const luoi = new THREE.Mesh(hinh, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  luoi.name = 'duong';
  return luoi;
};

export const dungNha = (ds: Nha[], d: DiaHinh): THREE.Mesh => {
  const vt: number[] = [];
  const mau: number[] = [];
  const tuong = { nha: new THREE.Color('#d9d2c3'), chua: new THREE.Color('#e7c873') };
  const mai = { nha: new THREE.Color('#8c5a44'), chua: new THREE.Color('#b0452f') };
  const day = (x: number, y: number, z: number, m: THREE.Color) => { vt.push(x, y, z); mau.push(m.r, m.g, m.b); };
  for (const n of ds) {
    const v = n.vong;
    const mong = Math.min(...v.map(([x, z]) => caoTai(d, x, z))) - 0.5;
    const dinh = Math.max(...v.map(([x, z]) => caoTai(d, x, z))) + n.cao;
    const mt = tuong[n.loai];
    for (let i = 0; i < v.length; i += 1) {
      const [x0, z0] = v[i];
      const [x1, z1] = v[(i + 1) % v.length];
      day(x0, mong, z0, mt); day(x1, mong, z1, mt); day(x0, dinh, z0, mt);
      day(x0, dinh, z0, mt); day(x1, mong, z1, mt); day(x1, dinh, z1, mt);
    }
    // Mái phẳng: tam giác hoá bằng ShapeUtils (chịu được đa giác lõm).
    const diem = v.map(([x, z]) => new THREE.Vector2(x, z));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(diem, [])) {
      for (const k of [a, b, c]) day(v[k][0], dinh, v[k][1], mai[n.loai]);
    }
  }
  const hinh = new THREE.BufferGeometry();
  hinh.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  hinh.setAttribute('color', new THREE.Float32BufferAttribute(mau, 3));
  hinh.computeVertexNormals();
  const luoi = new THREE.Mesh(hinh, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  luoi.name = 'nha';
  return luoi;
};
