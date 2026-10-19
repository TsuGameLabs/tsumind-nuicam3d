/**
 * GIÓ và NƯỚC (đợt 3 ngày 14/10/2026, Phase 7).
 *
 * NƯỚC GỢN SÓNG: mặt hồ / sông trước đây là một mặt phẳng một màu. Nay dùng vật liệu Phong có BẢN ĐỒ PHÁP TUYẾN sinh bằng canvas
 * (tổng nhiều sóng sin, lát liền mép) trôi theo hai hướng lệch nhau -> mặt nước lăn tăn, vệt nắng lấp lánh theo hướng mặt trời;
 * thêm độ trong suốt theo góc nhìn (nhìn xiên thấy trời phản chiếu, nhìn thẳng xuống thấy đáy tối hơn).
 *
 * GIÓ: một bộ chèn shader dùng chung (`ganGio`) cho cỏ, bụi, lúa, tán cây: đỉnh lắc theo hàm sin của thời gian + vị trí bản sao, biên
 * độ tăng theo độ cao của đỉnh trong hình (gốc đứng yên). `datGio(t, manh, rap)`: `manh` 0..1 (trời quang 0,25, mưa 0,6, bão 1);
 * `rap` 0..1 = độ RẠP của lúa khi mưa lớn (cây ngả hẳn một phía, không bật lại ngay).
 */
import * as THREE from 'three';

const dongHo = { value: 0 };
const gioManh = { value: 0.25 };
const gioRap = { value: 0 };
const huongGio = { value: new THREE.Vector2(0.8, 0.6) };

/** Đặt thời gian + sức gió mỗi khung hình. */
export const datGio = (t: number, manh: number, rap: number): void => {
  dongHo.value = t;
  gioManh.value = manh;
  gioRap.value += (rap - gioRap.value) * 0.01;
};

/** Sức gió + độ rạp theo thời tiết. THUẦN. */
/**
 * Gió MẠNH DẦN THEO ĐỘ CAO người chơi (đợt 4 Phase A8): trên mặt đất x1; bay cao 120 m trên mặt đất thêm tới 90%; đứng ở độ cao
 * tuyệt đối 600 m (đỉnh núi Cấm 703 m) thêm tới 50%. THUẦN.
 */
export const heSoGioCao = (caoTrenDat: number, caoTuyetDoi: number): number =>
  1 + Math.min(1, Math.max(0, caoTrenDat) / 120) * 0.9 + Math.min(1, Math.max(0, caoTuyetDoi) / 600) * 0.5;

export const gioTheoThoiTiet = (tt: string): { manh: number; rap: number } => {
  if (tt === 'mua') return { manh: 0.7, rap: 0.6 };
  if (tt === 'suong-mu') return { manh: 0.12, rap: 0 };
  return { manh: 0.28, rap: 0 };
};

/**
 * Chèn gió vào một vật liệu chuẩn của three.js (Lambert / Standard / Phong) dùng cho `InstancedMesh`. `caoHinh` = chiều cao hình
 * gốc (m) để chuẩn hóa biên độ; `deo` = độ dẻo (cỏ, lúa 1; tán cây 0,25). Lúa (`lua = true`) còn ngả theo `gioRap`.
 */
export const ganGio = (vl: THREE.Material, caoHinh: number, deo = 1, lua = false): THREE.Material => {
  vl.onBeforeCompile = (sh) => {
    sh.uniforms.uDongHo = dongHo;
    sh.uniforms.uGioManh = gioManh;
    sh.uniforms.uGioRap = gioRap;
    sh.uniforms.uHuongGio = huongGio;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uDongHo; uniform float uGioManh; uniform float uGioRap; uniform vec2 uHuongGio;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float h = clamp(position.y / ${caoHinh.toFixed(3)}, 0.0, 1.0);
  vec3 goc = vec3(0.0);
  #ifdef USE_INSTANCING
    goc = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  #endif
  float pha = uDongHo * (1.3 + uGioManh) + goc.x * 0.21 + goc.z * 0.17;
  // Hai tần số: lắc chậm cả khóm + rung nhanh ngọn; cơn gió (gust) trôi theo hướng gió.
  float con = 0.5 + 0.5 * sin(dot(goc.xz, uHuongGio) * 0.05 - uDongHo * 1.1);
  float lac = (sin(pha) * 0.6 + sin(pha * 2.7 + 1.3) * 0.25) * (0.35 + 0.65 * con);
  float bien = ${deo.toFixed(2)} * uGioManh * 0.22 * h * h;
  ${caoHinh > 2.5 ? `// Đợt 4 Phase A8: cây CAO lắc mạnh hơn cây thấp (chiều cao thật = cỡ bản sao x chiều cao hình), cây trên núi cao lắc mạnh hơn.
  #ifdef USE_INSTANCING
    float caoThat = length(instanceMatrix[1].xyz) * ${caoHinh.toFixed(3)};
  #else
    float caoThat = ${caoHinh.toFixed(3)};
  #endif
  bien *= mix(0.75, 1.8, clamp((caoThat - 4.0) / 14.0, 0.0, 1.0)) * (1.0 + clamp(goc.y / 450.0, 0.0, 1.0) * 0.7);` : ''}
  transformed.xz += uHuongGio * (lac * bien + bien * 0.6 * con);
  ${lua ? `// RẠP: mưa lớn làm ngọn lúa ngả hẳn theo hướng gió, thân hạ thấp xuống.
  float rap = uGioRap * h * h;
  transformed.xz += uHuongGio * rap * ${(caoHinh * 0.85).toFixed(3)};
  transformed.y -= rap * ${(caoHinh * 0.45).toFixed(3)};` : ''}
}`);
  };
  vl.customProgramCacheKey = () => `gio-${caoHinh}-${deo}-${lua}`;
  return vl;
};

/** Bản đồ pháp tuyến lát liền mép cho nước: tổng các sóng sin có số chu kỳ NGUYÊN trên cạnh ảnh. */
const anhPhapTuyenNuoc = (co = 256): THREE.Texture => {
  const c = document.createElement('canvas');
  c.width = c.height = co;
  const b = c.getContext('2d') as CanvasRenderingContext2D;
  const anh = b.createImageData(co, co);
  const song: Array<[number, number, number, number]> = [[3, 1, 1, 0], [-2, 5, 0.7, 1.3], [7, -4, 0.45, 2.1], [11, 9, 0.3, 0.7], [-13, 6, 0.22, 4.2], [17, 19, 0.15, 3.3]];
  for (let y = 0; y < co; y += 1) {
    for (let x = 0; x < co; x += 1) {
      let dx = 0;
      let dy = 0;
      for (const [kx, ky, a, p] of song) {
        const g = ((kx * x + ky * y) / co) * 2 * Math.PI + p;
        dx += a * kx * Math.cos(g);
        dy += a * ky * Math.cos(g);
      }
      const n = new THREE.Vector3(-dx * 0.03, -dy * 0.03, 1).normalize();
      const i = (y * co + x) * 4;
      anh.data[i] = (n.x * 0.5 + 0.5) * 255;
      anh.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
      anh.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
      anh.data[i + 3] = 255;
    }
  }
  b.putImageData(anh, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
};

/** `datTroi`: màu trời hiện tại (đợt 8 P5) - nước phản chiếu đúng trời (đêm tối, mưa xám) thay cho một màu xanh cố định. */
export interface VatLieuNuoc { vl: THREE.MeshPhongMaterial; capNhat: (t: number) => void; datTroi: (c: THREE.Color) => void }
const TRANG_SANG = new THREE.Color(0xffffff);
export const taoVatLieuNuoc = (): VatLieuNuoc => {
  const pt = anhPhapTuyenNuoc();
  pt.repeat.set(1 / 9, 1 / 9);
  const vl = new THREE.MeshPhongMaterial({
    color: 0x2c6f8f, specular: 0xffffff, shininess: 90, normalMap: pt, normalScale: new THREE.Vector2(0.9, 0.9),
    transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false,
  });
  const uTroi = { value: new THREE.Color(0x9cc7e6) };
  // UV của mặt nước: lấy thẳng từ tọa độ thế giới (mặt hồ là ShapeGeometry không có UV hợp lý) - lát 9 m.
  const truocDich = vl.onBeforeCompile;
  vl.onBeforeCompile = (sh, r) => {
    truocDich?.call(vl, sh, r);
    sh.uniforms.uTroi = uTroi;
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_NORMALMAP\n vNormalMapUv = (normalMapTransform * vec3((modelMatrix * vec4(position, 1.0)).xz, 1.0)).xy;\n#endif');
    // Trộn màu trời theo góc nhìn (Fresnel Schlick): nhìn xiên -> sáng như gương.
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTroi;')
      .replace('#include <opaque_fragment>', `float fr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 4.0);
outgoingLight = mix(outgoingLight, uTroi, clamp(0.08 + 0.75 * fr, 0.0, 0.85));
// Đợt 8 P5 (Y19): nhìn thẳng xuống thì TRONG (thấy đáy hồ mờ mờ), nhìn xiên thì như gương.\ndiffuseColor.a = mix(diffuseColor.a, 0.97, fr);
#include <opaque_fragment>`);
  };
  return {
    vl,
    datTroi(c) { uTroi.value.copy(c).lerp(TRANG_SANG, 0.15); },
    capNhat(t) {
      pt.offset.set(t * 0.012, t * 0.007);
      vl.normalScale.set(0.9 + 0.15 * Math.sin(t * 0.7), 0.9 + 0.15 * Math.cos(t * 0.5));
    },
  };
};
