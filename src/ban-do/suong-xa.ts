/**
 * SƯƠNG NGOÀI XÃ trên GPU (kế hoạch U, 22/10/2026): hệ số sương theo khoảng cách tới ranh xã (`src/loi/khoang-cach-xa.ts`) nướng thành một
 * ảnh nhỏ một kênh phủ hộp vành đai; mỗi vật liệu được tiêm thêm vài dòng shader: lấy vị trí THẾ GIỚI của điểm ảnh -> đọc hệ số -> trộn
 * màu sương. Trong xã = 0 (nét 100%), càng xa ranh càng mờ - không phụ thuộc camera (khác `THREE.Fog`). Nối tiếp `onBeforeCompile` sẵn có
 * (vd chi tiết gần của địa hình), mỗi vật liệu tiêm MỘT lần; một bộ uniform dùng chung (đổi màu / độ mạnh không biên dịch lại).
 */
import * as THREE from 'three';
import { luoiSuongXa, type HopXa } from '../loi/khoang-cach-xa';

export interface SuongXa {
  /** Tiêm vào mọi vật liệu của cây đối tượng (bỏ qua vật liệu đã tiêm / không hỗ trợ). */
  ap: (o: THREE.Object3D) => void;
  datManh: (k: number) => void;
}

export const taoSuongXa = (vongXa: ReadonlyArray<readonly [number, number]>, hop: HopXa, mau: THREE.Color, cot = 256, hang = 180): SuongXa => {
  const du = luoiSuongXa(vongXa, hop, cot, hang);
  const anh = new THREE.DataTexture(du, cot, hang, THREE.RedFormat, THREE.UnsignedByteType);
  anh.magFilter = THREE.LinearFilter; anh.minFilter = THREE.LinearFilter;
  anh.wrapS = THREE.ClampToEdgeWrapping; anh.wrapT = THREE.ClampToEdgeWrapping;
  anh.flipY = false; anh.needsUpdate = true;
  const u = {
    uSuongXa: { value: anh },
    uHopXa: { value: new THREE.Vector4(hop.x0, hop.z0, 1 / (hop.x1 - hop.x0), 1 / (hop.z1 - hop.z0)) },
    uMauSuongXa: { value: mau.clone() },
    uManhSuongXa: { value: 1 },
  };
  const da = new WeakSet<THREE.Material>();
  const tiem = (m: THREE.Material) => {
    // Sprite / điểm không có `begin_vertex` -> bỏ qua (nhãn, cột sáng giữ nguyên).
    if (da.has(m) || (m as THREE.ShaderMaterial).isShaderMaterial || (m as THREE.SpriteMaterial).isSpriteMaterial || (m as THREE.PointsMaterial).isPointsMaterial) return;
    da.add(m);
    const truoc = m.onBeforeCompile;
    m.onBeforeCompile = (sh, ve) => {
      truoc?.call(m, sh, ve);
      if (!sh.fragmentShader.includes('#include <fog_fragment>')) return;
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSuongXaPos;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 sxw = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            sxw = instanceMatrix * sxw;
          #endif
          vSuongXaPos = (modelMatrix * sxw).xyz;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSuongXaPos;\nuniform sampler2D uSuongXa;\nuniform vec4 uHopXa;\nuniform vec3 uMauSuongXa;\nuniform float uManhSuongXa;')
        .replace('#include <fog_fragment>', `float hsx = texture2D(uSuongXa, (vSuongXaPos.xz - uHopXa.xy) * uHopXa.zw).r * uManhSuongXa;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uMauSuongXa, hsx);
          #include <fog_fragment>`);
    };
    // Khóa chương trình riêng: vật liệu đã tiêm không dùng chung chương trình đã biên dịch của bản chưa tiêm.
    const khoa = m.customProgramCacheKey.bind(m);
    m.customProgramCacheKey = () => `${khoa()}|suong-xa`;
    m.needsUpdate = true;
  };
  return {
    ap: (o) => o.traverse((x) => { const ms = (x as THREE.Mesh).material; if (!ms) return; for (const m of Array.isArray(ms) ? ms : [ms]) tiem(m); }),
    datManh: (k) => { u.uManhSuongXa.value = k; },
  };
};
