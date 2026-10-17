/**
 * SỬA KHUÔN VIÊN (đợt 7): áp `SuaPhan` lên các bộ phận của một mẫu công trình rồi gộp lại MỘT hình - trò chơi và studio dùng CHUNG
 * hàm này nên thứ biên tập viên thấy ở studio đúng là thứ người chơi thấy. Toạ độ RIÊNG của công trình (sau khi quay nửa vòng cho mặt
 * trước nhìn -Z, như `main.ts` vẫn làm): mỗi bộ phận xoay / co quanh TÂM ĐÁY của nó, rồi dời (dx, dy, dz).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { SuaPhan } from '../loi/the-gioi-patch';

export interface PhanHinh { ten: string; hinh: THREE.BufferGeometry }

/** Tâm đáy (x, z giữa hộp bao; y thấp nhất) - trục xoay / co giãn của bộ phận. */
export const tamDay = (h: THREE.BufferGeometry): THREE.Vector3 => {
  h.computeBoundingBox();
  const b = h.boundingBox!;
  return new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2);
};

const mauCua = new THREE.Color();
/** Màu (hex sRGB) của từng đỉnh - cùng cách đổi ở mọi nơi nên khoá màu khớp nhau. */
export const hexDinh = (a: THREE.BufferAttribute, i: number): string => `#${mauCua.setRGB(a.getX(i), a.getY(i), a.getZ(i), THREE.LinearSRGBColorSpace).getHexString()}`;

/** Các mảng màu của một bộ phận (hex, số đỉnh) - studio liệt kê để đổi từng mảng. */
export const bangMau = (h: THREE.BufferGeometry): Array<{ mau: string; so: number }> => {
  const a = h.getAttribute('color') as THREE.BufferAttribute | undefined;
  if (!a) return [];
  const dem = new Map<string, number>();
  for (let i = 0; i < a.count; i += 1) { const k = hexDinh(a, i); dem.set(k, (dem.get(k) ?? 0) + 1); }
  return [...dem].map(([mau, so]) => ({ mau, so })).sort((x, y) => y.so - x.so);
};

/** Ma trận của một bộ phận theo `SuaPhan` (đơn vị: hệ riêng của công trình). */
export const maTranPhan = (tam: THREE.Vector3, s: SuaPhan | undefined): THREE.Matrix4 => {
  const m = new THREE.Matrix4();
  if (!s) return m;
  const co = s.co ?? 1;
  m.makeTranslation(-tam.x, -tam.y, -tam.z)
    .premultiply(new THREE.Matrix4().makeScale(co, co, co))
    .premultiply(new THREE.Matrix4().makeRotationY(s.xoay ?? 0))
    .premultiply(new THREE.Matrix4().makeTranslation(tam.x + (s.dx ?? 0), tam.y + (s.dy ?? 0), tam.z + (s.dz ?? 0)));
  return m;
};

/** Đổi màu các đỉnh theo cặp [cũ, mới] (hex sRGB). Trả hình MỚI nếu có đổi. */
export const doiMauHinh = (h: THREE.BufferGeometry, cap: ReadonlyArray<[string, string]> | undefined): THREE.BufferGeometry => {
  const a = h.getAttribute('color') as THREE.BufferAttribute | undefined;
  if (!a || !cap?.length) return h;
  const bang = new Map(cap.map(([cu, moi]) => [cu.toLowerCase(), new THREE.Color().setStyle(moi, THREE.SRGBColorSpace)]));
  const g = h.clone();
  const b = g.getAttribute('color') as THREE.BufferAttribute;
  for (let i = 0; i < b.count; i += 1) {
    const moi = bang.get(hexDinh(a, i));
    if (moi) { b.setX(i, moi.r); b.setY(i, moi.g); b.setZ(i, moi.b); }
  }
  b.needsUpdate = true;
  return g;
};

/** Hình đã sửa của MỘT bộ phận (null = ẩn). */
export const hinhPhanSua = (p: PhanHinh, s: SuaPhan | undefined): THREE.BufferGeometry | null => {
  if (s?.an) return null;
  if (!s) return p.hinh;
  return doiMauHinh(p.hinh, s.mau).clone().applyMatrix4(maTranPhan(tamDay(p.hinh), s));
};

/** Gộp các bộ phận đã sửa thành MỘT hình (một lượt vẽ). */
export const dungHinhSua = (ds: readonly PhanHinh[], sua: Readonly<Record<string, SuaPhan>>): THREE.BufferGeometry | null => {
  const hinh = ds.map((p) => hinhPhanSua(p, sua[p.ten])).filter((h): h is THREE.BufferGeometry => Boolean(h));
  return !hinh.length ? null : hinh.length === 1 ? hinh[0] : mergeGeometries(hinh, false);
};
