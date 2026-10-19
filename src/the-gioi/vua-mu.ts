/**
 * MŨ / NÓN ÔM ĐẦU + ÉP TÓC (đợt 4, Phase B4).
 *
 * Blender dựng mọi mũ theo cỡ `MU_* = max(đầu, MỌI kiểu tóc) + 0,012` (tools/blender/nhan-vat.py) - một cỡ chung để mũ nào cũng
 * trùm được kiểu tóc lớn nhất, nên tóc ngắn / tóc tết đội mũ trông rộng thùng thình, mũ nổi trên đầu. Ở đây, lúc dựng nhân vật:
 *  1. Đo lại đầu + tóc trong KHÔNG GIAN MÔ HÌNH LÚC NGHỈ (mét, trục Y lên) theo ĐÚNG công thức Blender -> biết cỡ mũ đã dựng.
 *  2. Cỡ đích = theo kiểu tóc ĐANG CHỌN, nhưng tóc chỉ được "phồng" tối đa `PHONG` so với đầu - phần dư bị ÉP vào trong mũ.
 *  3. Mũ: co ngang + hạ xuống bằng shader (không đụng hình học dùng chung giữa các nhân vật).
 *     Tóc: đỉnh nằm trên vành mũ mà lòi ra ngoài lòng mũ thì kéo vào trong (shader, chỉ bật khi đang đội mũ - kể cả mũ bảo hiểm động).
 *
 * ⚠️ Bẫy không gian tọa độ (đo 16/10/2026): lưới đã lượng tử hóa (KHR_mesh_quantization) có thuộc tính đỉnh trong không gian [-1, 1]
 * RIÊNG từng lưới, `bindMatrix` là đơn vị, phép giải lượng tử nằm TRONG `skeleton.boneInverses`. Vì vậy phép đổi đỉnh -> mô hình lúc nghỉ
 * là `Q = (xương đầu lúc nghỉ, so với gốc cảnh) x boneInverses[đầu]` của CHÍNH lưới đó - dùng chung một Q cho hai lưới là tọa độ rác.
 */
import * as THREE from 'three';

/** Tóc được phồng tối đa bao nhiêu mét quanh đầu khi đội mũ (phần dư bị ép vào lòng mũ). */
export const PHONG = 0.018;
/** Hạ mũ tối đa (m) - quá mức này vành mũ chạm lông mày. */
export const HA_TOI_DA = 0.045;

export interface SoDoDau {
  /** Nửa bề ngang đầu, nửa bề trước-sau, đỉnh đầu, tâm trước-sau (trục z của mô hình). */
  x: number; nuaTs: number; dinh: number; cz: number;
}
export interface CoMu { rx: number; rz: number; dinh: number }

/** Cỡ lòng mũ theo một tập đỉnh tóc - công thức của Blender (`_toc_tren` = phần tóc trên `dinh đầu - 0,09`). */
export const coMuTheoToc = (dau: SoDoDau, toc: Iterable<THREE.Vector3>): CoMu => {
  let rx = dau.x; let rz = dau.nuaTs; let dinh = dau.dinh;
  for (const v of toc) {
    if (v.y > dinh) dinh = v.y;
    if (v.y <= dau.dinh - 0.09) continue;
    rx = Math.max(rx, Math.abs(v.x));
    rz = Math.max(rz, Math.abs(v.z - dau.cz));
  }
  return { rx: rx + 0.012, rz: rz + 0.012, dinh: dinh + 0.012 };
};

/** Cỡ ĐÍCH: theo kiểu tóc đang chọn nhưng kẹp trong `đầu + 0,012 + PHONG`. */
export const coDich = (dau: SoDoDau, tocChon: CoMu): CoMu => ({
  rx: Math.min(tocChon.rx, dau.x + 0.012 + PHONG),
  rz: Math.min(tocChon.rz, dau.nuaTs + 0.012 + PHONG),
  dinh: Math.min(tocChon.dinh, dau.dinh + 0.012 + PHONG),
});

export interface VuaMu { sx: number; sz: number; dy: number; cz: number; dich: CoMu; vanh: number }

/** Phép co mũ: từ cỡ đã dựng (`dung`) về cỡ đích. `dy` <= 0 (chỉ hạ, không nâng), kẹp `HA_TOI_DA`. */
export const tinhVuaMu = (dau: SoDoDau, dung: CoMu, dich: CoMu): VuaMu => {
  const dy = Math.max(-HA_TOI_DA, Math.min(0, dich.dinh - dung.dinh));
  return { sx: Math.min(1, dich.rx / dung.rx), sz: Math.min(1, dich.rz / dung.rz), dy, cz: dau.cz, dich: { ...dich, dinh: dung.dinh + dy }, vanh: dau.dinh - 0.09 + dy };
};

/** Q (đỉnh -> mô hình lúc nghỉ) của một lưới có xương. Gọi lúc dựng, khi xương còn ở tư thế nghỉ. */
export const maTranNghi = (m: THREE.SkinnedMesh, dau: THREE.Bone, goc: THREE.Object3D): THREE.Matrix4 | null => {
  const i = m.skeleton?.bones.indexOf(dau) ?? -1;
  if (i < 0) return null;
  goc.updateMatrixWorld(true);
  return new THREE.Matrix4().copy(goc.matrixWorld).invert().multiply(dau.matrixWorld).multiply(m.skeleton.boneInverses[i]);
};

/** Mọi đỉnh của lưới, đổi sang mô hình lúc nghỉ (đọc qua `getComponent` - thuộc tính chuẩn hóa Int16). */
export const dinhNghi = (m: THREE.Mesh, q: THREE.Matrix4): THREE.Vector3[] => {
  const a = m.geometry.attributes.position as THREE.BufferAttribute;
  const ra: THREE.Vector3[] = [];
  for (let i = 0; i < a.count; i += 1) ra.push(new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix4(q));
  return ra;
};

/** Sơ đồ đầu từ lưới thân: đỉnh có trọng số xương đầu > 0,6 (như Blender). */
export const soDoDau = (than: THREE.SkinnedMesh, dau: THREE.Bone, q: THREE.Matrix4): SoDoDau | null => {
  const iDau = than.skeleton.bones.indexOf(dau);
  const g = than.geometry;
  const si = g.attributes.skinIndex as THREE.BufferAttribute | undefined;
  const sw = g.attributes.skinWeight as THREE.BufferAttribute | undefined;
  const p = g.attributes.position as THREE.BufferAttribute;
  if (iDau < 0 || !si || !sw) return null;
  let x = 0; let zMin = Infinity; let zMax = -Infinity; let dinh = -Infinity; let n = 0;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    let w = 0;
    for (let k = 0; k < 4; k += 1) if (si.getComponent(i, k) === iDau) w += sw.getComponent(i, k);
    if (w <= 0.6) continue;
    v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(q);
    x = Math.max(x, Math.abs(v.x)); zMin = Math.min(zMin, v.z); zMax = Math.max(zMax, v.z); dinh = Math.max(dinh, v.y); n += 1;
  }
  return n ? { x, nuaTs: (zMax - zMin) / 2, dinh, cz: (zMin + zMax) / 2 } : null;
};

const KHAI_BAO = 'uniform mat4 uQ;\nuniform mat4 uQi;\n';

/** Shader co mũ: p = Q*pos; co ngang quanh trục đầu, hạ dy; pos = Q^-1*p. */
export const ganCoMu = (vl: THREE.Material, q: THREE.Matrix4, v: VuaMu): void => {
  const truoc = vl.onBeforeCompile;
  vl.userData.coMu = v;
  vl.onBeforeCompile = (sh, r) => {
    truoc.call(vl, sh, r);
    Object.assign(sh.uniforms, { uQ: { value: q }, uQi: { value: q.clone().invert() }, uCo: { value: new THREE.Vector4(v.sx, v.sz, v.dy, v.cz) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${KHAI_BAO}uniform vec4 uCo;`).replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec3 p = (uQ * vec4(transformed, 1.0)).xyz; p.x *= uCo.x; p.z = uCo.w + (p.z - uCo.w) * uCo.y; p.y += uCo.z; transformed = (uQi * vec4(p, 1.0)).xyz; }`);
  };
  vl.customProgramCacheKey = () => 'co-mu';
  vl.needsUpdate = true;
};

/** Shader ép tóc: đỉnh trên vành lòi khỏi elip lòng mũ thì kéo vào. Trả về đồng phục bật / tắt (`value` 0..1). */
export const ganEpToc = (vl: THREE.Material, q: THREE.Matrix4, v: VuaMu): { value: number } => {
  const bat = { value: 0 };
  const truoc = vl.onBeforeCompile;
  const cao = Math.max(0.03, v.dich.dinh - 0.006 - v.vanh);
  vl.onBeforeCompile = (sh, r) => {
    truoc.call(vl, sh, r);
    Object.assign(sh.uniforms, { uQ: { value: q }, uQi: { value: q.clone().invert() }, uEp: bat, uElip: { value: new THREE.Vector4(v.dich.rx - 0.006, cao, v.dich.rz - 0.006, v.cz) }, uVanh: { value: v.vanh } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${KHAI_BAO}uniform float uEp;\nuniform vec4 uElip;\nuniform float uVanh;`).replace('#include <begin_vertex>', `#include <begin_vertex>
if (uEp > 0.0) {
  vec3 p = (uQ * vec4(transformed, 1.0)).xyz;
  vec3 d = vec3(p.x / uElip.x, max(p.y - uVanh, 0.0) / uElip.y, (p.z - uElip.w) / uElip.z);
  float r = length(d);
  float w = uEp * smoothstep(uVanh - 0.025, uVanh + 0.01, p.y);
  if (r > 1.0 && w > 0.0) {
    vec3 c = vec3(0.0, uVanh, uElip.w);
    vec3 e = c + (p - c) / r;
    e.y = max(e.y, min(p.y, uVanh));
    p = mix(p, e, w);
    transformed = (uQi * vec4(p, 1.0)).xyz;
  }
}`);
  };
  vl.customProgramCacheKey = () => `ep-toc-${(vl.userData.hoaVan as string | undefined) ?? ''}`;
  vl.needsUpdate = true;
  return bat;
};
