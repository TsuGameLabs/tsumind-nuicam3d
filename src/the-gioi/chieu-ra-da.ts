/**
 * CHIẾU VÒNG RA-ĐA lên bề mặt (H2, 26/10/2026): vá vật liệu địa hình / mặt nước / đường / nhà / công trình bằng `onBeforeCompile` - một
 * đoạn mã tô màu theo khoảng cách NGANG (XZ) tới tâm, công thức ở `loi/vong-ra-da.ts`. Đồng phục DÙNG CHUNG (một đối tượng cho mọi
 * vật liệu): đổi tâm / bán kính / thời gian mỗi khung không biên dịch lại. Chỉ tô mặt NGỬA (pháp tuyến từ đạo hàm vị trí - tường đứng
 * không bị kẻ sọc) và mặt KHÔNG cao hơn chân người bay (mái trên đầu không bị tô). Không thêm lượt vẽ; tắt (`bat = 0`) thì bỏ qua sớm.
 * H3: bộ đồng phục THỨ HAI (`uDich*`, màu hổ phách) = vòng lan ở ĐIỂM ĐẾN của bấm để đi - cùng công thức, chạy song song vòng điểm đáp.
 */
import * as THREE from 'three';
import { DO_DAM, GLSL_RA_DA } from '../loi/vong-ra-da';

export interface ChieuRaDa {
  /** Vá mọi vật liệu (chưa vá) của các lưới trong `goc` thuộc nhóm có tên trong `NHOM_RA_DA`. Gọi lại được (lớp nạp trễ). */
  va: (goc: THREE.Object3D) => number;
  dat: (x: number, y: number, z: number, r: number, hien: boolean, t: number, giam: boolean) => void;
  /** Vòng ĐIỂM ĐẾN (bấm để đi): `y` = mặt tại điểm đến. */
  datDich: (x: number, y: number, z: number, r: number, hien: boolean, t: number, giam: boolean) => void;
}

const MAU_DICH = 0xfbbf24;

/** Tên nhóm / lưới (xem `.name` ở `the-gioi/*`) mà vòng được chiếu lên. */
export const NHOM_RA_DA = new Set(['dia-hinh', 'vanh-dai', 'mat-nuoc', 'duong', 'nha', 'khu-dan-cu', 'cong-trinh', 'cong-trinh-ts', 'son-dat', 'ruong-lua', 'vung-studio']);
const DA_VA = 'raDa';

export const taoChieuRaDa = (): ChieuRaDa => {
  const u = {
    uRaDaTam: { value: new THREE.Vector3() },
    uRaDaR: { value: 1 },
    uRaDaT: { value: 0 },
    uRaDaBat: { value: 0 },
    uRaDaGiam: { value: 0 },
    uRaDaMau: { value: new THREE.Color(0x38bdf8) },
    uDichTam: { value: new THREE.Vector3() },
    uDichR: { value: 1 },
    uDichT: { value: 0 },
    uDichBat: { value: 0 },
    uDichGiam: { value: 0 },
    uDichMau: { value: new THREE.Color(MAU_DICH) },
  };
  const vaVatLieu = (vl: THREE.Material): boolean => {
    if (vl.userData[DA_VA] || !('isMeshLambertMaterial' in vl || 'isMeshStandardMaterial' in vl || 'isMeshPhongMaterial' in vl)) return false;
    vl.userData[DA_VA] = true;
    const cu = vl.onBeforeCompile;
    const khoaCu = vl.customProgramCacheKey;
    vl.onBeforeCompile = (sh, r) => {
      cu.call(vl, sh, r);
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRaDa;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 raDaP = vec4(transformed, 1.0);
          #ifdef USE_BATCHING
          raDaP = batchingMatrix * raDaP;
          #endif
          #ifdef USE_INSTANCING
          raDaP = instanceMatrix * raDaP;
          #endif
          vRaDa = (modelMatrix * raDaP).xyz;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vRaDa;
          uniform vec3 uRaDaTam; uniform float uRaDaR; uniform float uRaDaT; uniform float uRaDaBat; uniform float uRaDaGiam; uniform vec3 uRaDaMau;
          uniform vec3 uDichTam; uniform float uDichR; uniform float uDichT; uniform float uDichBat; uniform float uDichGiam; uniform vec3 uDichMau;
          ${GLSL_RA_DA}`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          if (uRaDaBat > 0.5) {
            vec2 raDaD = vRaDa.xz - uRaDaTam.xz;
            if (dot(raDaD, raDaD) < uRaDaR * uRaDaR && vRaDa.y < uRaDaTam.y) {
              vec3 raDaN = normalize(cross(dFdx(vRaDa), dFdy(vRaDa)));
              float raDaK = raDaCuongDo(raDaD, uRaDaR, uRaDaT, uRaDaGiam) * smoothstep(0.45, 0.75, abs(raDaN.y)) * ${DO_DAM.toFixed(2)};
              gl_FragColor.rgb = mix(gl_FragColor.rgb, uRaDaMau, raDaK);
            }
          }
          if (uDichBat > 0.5) {
            vec2 dichD = vRaDa.xz - uDichTam.xz;
            if (dot(dichD, dichD) < uDichR * uDichR && vRaDa.y < uDichTam.y) {
              vec3 dichN = normalize(cross(dFdx(vRaDa), dFdy(vRaDa)));
              float dichK = raDaCuongDo(dichD, uDichR, uDichT, uDichGiam) * smoothstep(0.45, 0.75, abs(dichN.y)) * ${DO_DAM.toFixed(2)};
              gl_FragColor.rgb = mix(gl_FragColor.rgb, uDichMau, dichK);
            }
          }`);
    };
    vl.customProgramCacheKey = () => `${khoaCu.call(vl)}|ra-da`;
    vl.needsUpdate = true;
    return true;
  };
  return {
    va(goc) {
      let so = 0;
      const duyet = (o: THREE.Object3D, trong: boolean): void => {
        const vao = trong || NHOM_RA_DA.has(o.name);
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (vao && (o as THREE.Mesh).isMesh && m) for (const v of Array.isArray(m) ? m : [m]) if (vaVatLieu(v)) so += 1;
        for (const c of o.children) duyet(c, vao);
      };
      duyet(goc, false);
      return so;
    },
    dat(x, y, z, r, hien, t, giam) {
      u.uRaDaBat.value = hien ? 1 : 0;
      if (!hien) return;
      // Tâm cao = chân người bay + 0,3 m: mặt cao hơn chân (mái trên đầu khi bay thấp dưới hiên) không bị tô.
      u.uRaDaTam.value.set(x, y + 0.3, z);
      u.uRaDaR.value = r;
      u.uRaDaT.value = t;
      u.uRaDaGiam.value = giam ? 1 : 0;
    },
    datDich(x, y, z, r, hien, t, giam) {
      u.uDichBat.value = hien ? 1 : 0;
      if (!hien) return;
      // Mặt tại điểm đến + 0,6 m: bậc / hè thấp quanh đó vẫn được tô, mái trên đầu thì không.
      u.uDichTam.value.set(x, y + 0.6, z);
      u.uDichR.value = r;
      u.uDichT.value = t;
      u.uDichGiam.value = giam ? 1 : 0;
    },
  };
};
