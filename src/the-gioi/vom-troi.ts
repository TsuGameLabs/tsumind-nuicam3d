/**
 * VÒM TRỜI (đợt 8 P5, Y19): một mặt cầu quanh camera vẽ bằng shader - chuyển màu thiên đỉnh -> chân trời (chân trời = màu sương mù
 * để địa hình xa hòa vào trời), MÂY trôi (fbm, độ phủ / độ tối theo thời tiết), mặt trời + quầng + CHÓI khi nắng gắt, đêm: SAO lấp
 * lánh + dải NGÂN HÀ + TRĂNG có pha theo ngày thật, CẦU VỒNG sau mưa (đối diện mặt trời, 40-42 độ). Số liệu: `loi/bau-troi.ts`.
 * Nạp TRỄ (`import()`); chưa nạp xong thì trời vẫn là màu nền + đĩa mặt trời / sao cũ (`mat-troi.ts`).
 */
import * as THREE from 'three';

const DINH = /* glsl */ `
varying vec3 vHuong;
void main() {
  vHuong = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const MANH = /* glsl */ `
uniform vec3 uThienDinh;
uniform vec3 uChanTroi;
uniform vec3 uMatTroi;
uniform vec3 uTrang;
uniform float uTg;
uniform float uMay;
uniform float uLopMay;
uniform float uMayToi;
uniform float uDuc;
uniform float uChoi;
uniform float uSao;
uniform float uSang;
uniform float uPhaTrang;
uniform float uCauVong;
varying vec3 vHuong;

float bam(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float nhieu(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(bam(i), bam(i + vec3(1, 0, 0)), f.x), mix(bam(i + vec3(0, 1, 0)), bam(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(bam(i + vec3(0, 0, 1)), bam(i + vec3(1, 0, 1)), f.x), mix(bam(i + vec3(0, 1, 1)), bam(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float a = 0.5; float s = 0.0;
  for (int i = 0; i < SO_TANG; i++) { s += a * nhieu(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}

void main() {
  vec3 d = normalize(vHuong);
  float h = max(d.y, 0.0);
  vec3 mau = mix(uChanTroi, uThienDinh, pow(h, 0.5));
  float cs = dot(d, uMatTroi);
  float tren = smoothstep(-0.06, 0.02, uMatTroi.y);
  // Mặt trời: đĩa + quầng; nắng gắt thì chói lan rộng.
  float dia = smoothstep(0.99955, 0.9998, cs) * tren;
  mau += vec3(1.0, 0.94, 0.78) * pow(max(cs, 0.0), 90.0) * 0.55 * tren * (1.0 - uMay * 0.7);
  mau += vec3(1.0, 0.97, 0.88) * pow(max(cs, 0.0), 5.0) * uChoi * tren;

  // Đêm: sao lấp lánh + ngân hà (chỉ nửa trên trời, mờ dần sát chân trời).
  float trenChan = smoothstep(0.0, 0.18, d.y);
  if (uSao > 0.01) {
    vec3 q = d * 260.0;
    vec3 id = floor(q);
    float r = bam(id);
    float sao = step(0.9972, r) * smoothstep(0.42, 0.0, length(fract(q) - 0.5));
    float lap = 0.55 + 0.45 * sin(uTg * (1.5 + r * 6.0) + r * 60.0);
    vec3 n = normalize(vec3(0.32, 0.46, 0.83));
    float dai = exp(-pow(dot(d, n) * 5.0, 2.0));
    float nh = fbm(d * 7.0) * fbm(d * 23.0 + 4.0);
    vec3 nganHa = vec3(0.55, 0.6, 0.78) * dai * nh * 1.4;
    mau += (vec3(sao * lap) * mix(vec3(1.0), vec3(0.75, 0.85, 1.0), r) + nganHa) * uSao * (1.0 - uMay * 0.92) * trenChan;
  }
  // Trăng: đĩa có PHA (bán cầu được mặt trời chiếu), vân tối nhẹ; quầng mờ quanh.
  float cm = dot(d, uTrang);
  float sangTrang = (1.0 - cos(uPhaTrang * 6.2831853)) * 0.5;
  mau += vec3(0.6, 0.66, 0.8) * pow(max(cm, 0.0), 220.0) * 0.35 * uSao * sangTrang * (1.0 - uMay * 0.6);
  if (cm > 0.9986 && uSao > 0.01) {
    vec3 t1 = normalize(cross(uTrang, vec3(0.0, 1.0, 0.0) + vec3(0.0001)));
    vec3 t2 = cross(t1, uTrang);
    vec2 uv = vec2(dot(d, t1), dot(d, t2)) / 0.0529;
    float rr = length(uv);
    if (rr < 1.0) {
      float z = sqrt(1.0 - rr * rr);
      float ph = uPhaTrang * 6.2831853;
      vec3 L = vec3(sin(ph), 0.0, -cos(ph));
      float lit = smoothstep(-0.06, 0.1, dot(vec3(uv, z), L));
      float van = 0.82 + 0.18 * nhieu(vec3(uv * 5.0, 2.0));
      vec3 mt = vec3(0.96, 0.95, 0.88) * van * (0.05 + 0.95 * lit);
      mau = mix(mau, mt, smoothstep(1.0, 0.94, rr) * uSao * (1.0 - uMay * 0.85));
    }
  }
  // Mây: chiếu mặt phẳng mây lên vòm, trôi theo gió; viền sáng phía mặt trời. TT1 (a): sương mù / mưa KHÔNG vẽ lớp này.
  if (uLopMay > 0.01 && d.y > 0.0) {
    vec2 uvm = d.xz / (d.y + 0.12) * 1.2 + vec2(uTg * 0.0035, uTg * 0.0012);
    float n = fbm(vec3(uvm * 1.5, uTg * 0.006));
    float nguong = 1.02 - uLopMay * 0.72;
    float phu = smoothstep(nguong - 0.12, nguong + 0.1, n);
    vec3 mauMay = mix(vec3(1.0, 1.0, 1.0), vec3(0.4, 0.43, 0.48), uMayToi);
    mauMay *= mix(0.07, 1.0, uSang);
    mauMay += vec3(1.0, 0.86, 0.66) * pow(max(cs, 0.0), 6.0) * 0.45 * uSang * (1.0 - uMayToi);
    mau = mix(mau, mauMay, phu * smoothstep(0.0, 0.1, d.y) * (0.85 + 0.15 * uLopMay));
  }
  mau += vec3(1.0, 0.97, 0.9) * dia * (1.0 - uMay * 0.95) * 1.6;
  // Cầu vồng: cung quanh điểm đối nhật, bán kính 41 độ, bề rộng ~3 độ, đỏ ngoài - tím trong.
  if (uCauVong > 0.01) {
    float a = acos(clamp(dot(d, -uMatTroi), -1.0, 1.0));
    float t = (a - 0.716) / 0.028;
    if (abs(t) < 1.0) {
      vec3 cv = clamp(abs(fract(vec3(0.0, 0.333, 0.667) + 0.78 - (t * 0.5 + 0.5) * 0.78) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
      mau += cv * 0.5 * uCauVong * (1.0 - t * t) * trenChan;
    }
  }
  // TT1 (a): ĐỤC (sương mù / mưa) - cả vòm phẳng dần về màu chân trời = màu sương, để núi xa (đã hòa vào sương) và trời
  // cùng một màu; không còn cảnh trời loang lổ mây đen trên nền núi trắng mờ.
  mau = mix(mau, uChanTroi, uDuc);
  gl_FragColor = vec4(mau, 1.0);
  #include <colorspace_fragment>
}`;

/** Số liệu vòm trời một khung - nơi gọi giữ MỘT đối tượng và sửa tại chỗ (không cấp phát mỗi khung). */
export interface ThamSoVom {
  tam: THREE.Vector3; chanTroi: THREE.Color; nen: THREE.Color; matTroi: THREE.Vector3; trang: THREE.Vector3; tg: number;
  may: number; lopMay: number; mayToi: number; duc: number; choi: number; sao: number; sang: number; phaTrang: number; cauVong: number;
}
export interface VomTroi { luoi: THREE.Mesh; dat: (v: ThamSoVom) => void }

export const dungVomTroi = (chatLuongCao: boolean): VomTroi => {
  const u = {
    uThienDinh: { value: new THREE.Color() }, uChanTroi: { value: new THREE.Color() }, uMatTroi: { value: new THREE.Vector3(0, 1, 0) },
    uTrang: { value: new THREE.Vector3(0, -1, 0) }, uTg: { value: 0 }, uMay: { value: 0 }, uLopMay: { value: 0 }, uMayToi: { value: 0 },
    uDuc: { value: 0 }, uChoi: { value: 0 },
    uSao: { value: 0 }, uSang: { value: 1 }, uPhaTrang: { value: 0.5 }, uCauVong: { value: 0 },
  };
  const vl = new THREE.ShaderMaterial({
    uniforms: u, vertexShader: DINH, fragmentShader: MANH, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    defines: { SO_TANG: chatLuongCao ? 5 : 3 },
  });
  const luoi = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), vl);
  luoi.name = 'vom-troi';
  luoi.renderOrder = -100;
  luoi.frustumCulled = false;
  return {
    luoi,
    dat(v) {
      luoi.position.copy(v.tam);
      u.uChanTroi.value.copy(v.chanTroi);
      // Thiên đỉnh: sâu hơn chân trời (ban ngày xanh đậm hơn, đêm gần đen).
      u.uThienDinh.value.copy(v.nen).multiply(THREE_THIEN_DINH);
      u.uMatTroi.value.copy(v.matTroi);
      u.uTrang.value.copy(v.trang);
      u.uTg.value = v.tg; u.uMay.value = v.may; u.uLopMay.value = v.lopMay; u.uMayToi.value = v.mayToi; u.uDuc.value = v.duc;
      u.uChoi.value = v.choi; u.uSao.value = v.sao;
      u.uSang.value = v.sang; u.uPhaTrang.value = v.phaTrang; u.uCauVong.value = v.cauVong;
    },
  };
};

const THREE_THIEN_DINH = new THREE.Color(0.62, 0.78, 1.05);
