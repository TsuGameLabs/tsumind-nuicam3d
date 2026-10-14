/**
 * ĐƯỜNG và NHÀ trong cảnh (Giai đoạn 1-2, mục 8.5) - khối đơn giản từ dữ liệu OpenStreetMap (`npm run duong`).
 * Đường: `loi/hinh-duong.ts` (mặt cắt phẳng, ta luy, vỉa hè, nút giao, vạch sơn - đợt 3 ngày 14/10/2026). Nhà: hộp đùn từ điểm móng thấp
 * nhất, mái phẳng; cơ sở tín ngưỡng tô màu ngói. Mỗi lớp gộp thành MỘT hình (một lượt vẽ).
 */
import * as THREE from 'three';
import { caoTai, type DiaHinh } from '../loi/dia-hinh';
import { dungHinhDuong } from '../loi/hinh-duong';

export interface Duong { cap: string; rong: number; ten: string | null; diem: Array<[number, number]>; viaHe?: number; nui?: boolean }
export interface Nha { cao: number; loai: 'nha' | 'chua'; vong: Array<[number, number]> }

/**
 * Dựng ba lưới từ `loi/hinh-duong.ts` (đợt 3 ngày 14/10/2026, Phase 3): mặt đi (đường + bó vỉa + hè + rãnh + ta luy + mặt nút
 * giao) là lưới CHA - `geometry` của nó là nguồn của `taoMatDi` (chân người, bánh xe chạm đúng mặt đã vẽ); vạch sơn và miệng cống là
 * hai lưới CON, đẩy độ sâu mạnh hơn cho khỏi nhấp nháy với mặt đường.
 */
export const dungDuong = (ds: Duong[], d: DiaHinh): THREE.Mesh => {
  const h = dungHinhDuong(ds, (x, z) => caoTai(d, x, z));
  // Màu trong `MAU` là sRGB; thuộc tính màu đỉnh của three.js là màu TUYẾN TÍNH.
  const c = new THREE.Color();
  const tuyenTinh = (m: number[]) => { const ra = new Float32Array(m.length); for (let k = 0; k < m.length; k += 3) { c.setRGB(m[k], m[k + 1], m[k + 2], THREE.SRGBColorSpace); ra[k] = c.r; ra[k + 1] = c.g; ra[k + 2] = c.b; } return ra; };
  const luoi = (kho: { vt: number[]; mau: number[] }, ten: string, lech: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(kho.vt, 3));
    g.setAttribute('color', new THREE.BufferAttribute(tuyenTinh(kho.mau), 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: lech, polygonOffsetUnits: lech * 2 }));
    m.name = ten;
    return m;
  };
  const luoiDuong = luoi(h.mat, 'duong', -4);
  luoiDuong.add(luoi(h.vach, 'vach-son', -8), luoi(h.cong, 'mieng-cong', -8));
  luoiDuong.userData.soDo = h.soDo;
  return luoiDuong;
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
