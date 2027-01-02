/**
 * ĐƯỜNG và NHÀ trong cảnh (Giai đoạn 1-2, mục 8.5) - khối đơn giản từ dữ liệu OpenStreetMap (`npm run duong`).
 * Đường: `loi/hinh-duong.ts` (mặt cắt phẳng, ta luy, vỉa hè, nút giao, vạch sơn - đợt 3 ngày 14/10/2026). Nhà: hộp đùn từ điểm móng thấp
 * nhất, mái phẳng; cơ sở tín ngưỡng tô màu ngói. Mỗi lớp gộp thành MỘT hình (một lượt vẽ).
 */
import * as THREE from 'three';
import { KIEU_GACH, MAU_GACH } from '../loi/vach-gach';
import { caoTai, type DiaHinh } from '../loi/dia-hinh';
import { dungHinhDuong } from '../loi/hinh-duong';
import { lonNhat, nhoNhat } from '../loi/mang';

export interface Duong { cap: string; rong: number; ten: string | null; diem: Array<[number, number]>; viaHe?: number; nui?: boolean }
export interface Nha { cao: number; loai: 'nha' | 'chua'; vong: Array<[number, number]> }

/**
 * Dựng ba lưới từ `loi/hinh-duong.ts` (đợt 3 ngày 14/10/2026, Phase 3): mặt đi (đường + bó vỉa + hè + rãnh + ta luy + mặt nút
 * giao) là lưới CHA - `geometry` của nó là nguồn của `taoMatDi` (chân người, bánh xe chạm đúng mặt đã vẽ); vạch sơn và miệng cống là
 * hai lưới CON, đẩy độ sâu mạnh hơn cho khỏi nhấp nháy với mặt đường.
 */
/**
 * GẠCH VỈA HÈ (đợt 4 Phase A8): mặt vỉa hè vẽ hoa văn gạch con sâu / gạch hoa màu CAM phổ biến ở Việt Nam bằng shader theo tọa độ
 * thế giới - lưới đường chỉ có màu đỉnh, không có UV. Nhận ra mặt vỉa hè nhờ màu đỉnh đúng bằng màu KHOÁ. Viên 40 cm, mạch
 * vữa xám, xen hai tông, hình thoi + chấm giữa viên. Đợt 9 Q10 (P11): 5 kiểu gạch (`loi/vach-gach.ts`), mỗi kiểu một màu khóa:
 * 0 gạch hoa cam, 1 gạch vuông xám 50 cm, 2 gạch thẻ đỏ 20 x 10 cm xếp so le, 3 đá mài terrazzo (hạt), 4 bê tông trơn (khe mỗi 1 m).
 */
const ganGachViaHe = (vl: THREE.MeshLambertMaterial, khoaVao: THREE.Color[]) => {
  // Sao chép NGAY: `onBeforeCompile` chạy lúc vẽ khung đầu, khi đó màu truyền vào (biến dùng chung) đã bị ghi đè.
  const khoa = khoaVao.map((c) => c.clone());
  vl.onBeforeCompile = (sh) => {
    sh.uniforms.uKhoaVia = { value: khoa };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vViTriTG;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvViTriTG = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vViTriTG;\nuniform vec3 uKhoaVia[${khoa.length}];`)
      .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef USE_COLOR
int kieu = -1;
vec3 k = vec3(0.0);
for (int i = 0; i < ${khoa.length}; i++) if (kieu < 0 && distance(vColor.rgb, uKhoaVia[i]) < 0.02) { kieu = i; k = uKhoaVia[i]; }
if (kieu >= 0) {
  vec3 vuaM = vec3(0.33, 0.32, 0.31);
  vec3 g = k;
  if (kieu == 0) {
    vec2 p = vViTriTG.xz / 0.4; vec2 f = fract(p); vec2 id = floor(p); vec2 c = f - 0.5;
    float vua = step(0.045, f.x) * step(0.045, f.y) * step(f.x, 0.955) * step(f.y, 0.955);
    float thoi = 1.0 - smoothstep(0.26, 0.29, abs(c.x) + abs(c.y));
    float cham = 1.0 - smoothstep(0.07, 0.09, length(c));
    g = k * mix(1.0, 0.86, mod(id.x + id.y, 2.0));
    g = mix(g, k * 1.15, thoi * 0.55);
    g = mix(g, k * 0.72, cham * 0.7);
    g = mix(vuaM, g, vua);
  } else if (kieu == 1) {
    vec2 p = vViTriTG.xz / 0.5; vec2 f = fract(p); vec2 id = floor(p);
    float vua = step(0.03, f.x) * step(0.03, f.y) * step(f.x, 0.97) * step(f.y, 0.97);
    g = mix(vuaM * 0.9, k * mix(1.0, 0.92, fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453)), vua);
  } else if (kieu == 2) {
    vec2 p = vViTriTG.xz / vec2(0.2, 0.1); p.x += mod(floor(p.y), 2.0) * 0.5; vec2 f = fract(p); vec2 id = floor(p);
    float vua = step(0.06, f.x) * step(0.1, f.y) * step(f.x, 0.94) * step(f.y, 0.9);
    g = mix(vuaM, k * mix(0.9, 1.1, fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453)), vua);
  } else if (kieu == 3) {
    vec2 q = floor(vViTriTG.xz / 0.03);
    float h = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453);
    g = k * (0.92 + 0.12 * h);
    g = mix(g, vec3(0.25, 0.25, 0.27), step(0.93, h));
    vec2 f = fract(vViTriTG.xz / 1.2);
    g = mix(vuaM * 1.3, g, step(0.01, f.x) * step(0.01, f.y));
  } else {
    vec2 f = fract(vViTriTG.xz);
    g = mix(k * 0.8, k, step(0.012, f.x) * step(0.012, f.y));
  }
  diffuseColor.rgb = g * diffuse;
}
#endif`);
  };
  vl.customProgramCacheKey = () => 'gach-via-he-5';
};

/** `phap` = false: không tính pháp tuyến (trò chơi chia lại theo ô rồi mới tính ở `dungLuoiO`). */
export const dungDuong = (ds: Duong[], d: DiaHinh, phap = true): THREE.Mesh => {
  const h = dungHinhDuong(ds, (x, z) => caoTai(d, x, z));
  // Màu trong `MAU` là sRGB; thuộc tính màu đỉnh của three.js là màu TUYẾN TÍNH. Đỉnh liền nhau gần như luôn cùng màu: chỉ đổi khi khác.
  const c = new THREE.Color();
  const tuyenTinh = (m: number[]) => {
    const ra = new Float32Array(m.length);
    let [r, g, b] = [NaN, NaN, NaN];
    for (let k = 0; k < m.length; k += 3) {
      if (m[k] !== r || m[k + 1] !== g || m[k + 2] !== b) { r = m[k]; g = m[k + 1]; b = m[k + 2]; c.setRGB(r, g, b, THREE.SRGBColorSpace); }
      ra[k] = c.r; ra[k + 1] = c.g; ra[k + 2] = c.b;
    }
    return ra;
  };
  const luoi = (kho: { vt: number[]; mau: number[] }, ten: string, lech: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(kho.vt, 3));
    g.setAttribute('color', new THREE.BufferAttribute(tuyenTinh(kho.mau), 3));
    if (phap) g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: lech, polygonOffsetUnits: lech * 2 }));
    m.name = ten;
    return m;
  };
  const luoiDuong = luoi(h.mat, 'duong', -4);
  ganGachViaHe(luoiDuong.material as THREE.MeshLambertMaterial, KIEU_GACH.map((k) => new THREE.Color().setRGB(MAU_GACH[k][0], MAU_GACH[k][1], MAU_GACH[k][2], THREE.SRGBColorSpace)));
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
    const mong = nhoNhat(v.map(([x, z]) => caoTai(d, x, z))) - 0.5;
    const dinh = lonNhat(v.map(([x, z]) => caoTai(d, x, z))) + n.cao;
    const mt = tuong[n.loai];
    for (let i = 0; i < v.length; i += 1) {
      const [x0, z0] = v[i];
      const [x1, z1] = v[(i + 1) % v.length];
      day(x0, mong, z0, mt); day(x1, mong, z1, mt); day(x0, dinh, z0, mt);
      day(x0, dinh, z0, mt); day(x1, mong, z1, mt); day(x1, dinh, z1, mt);
    }
    // Mái phẳng: tam giác hóa bằng ShapeUtils (chịu được đa giác lõm).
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
