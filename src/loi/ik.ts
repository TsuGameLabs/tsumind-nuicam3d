/**
 * IK HAI XƯƠNG (đợt 13/10/2026, Phase 4): đặt bàn tay lên tay lái, bàn chân lên chỗ để chân của TỪNG loại xe. Mỗi xe khai vị trí
 * hai tay nắm + chỗ để chân (`tools/blender/xe.py`); thay vì một hoạt ảnh ngồi riêng cho từng xe, bản đồ giải chuỗi vai - khuỷu - cổ tay
 * (hông - gối - cổ chân) mỗi khung hình. Giải tích, không lặp: định lý cô-sin cho góc ở khớp gốc, `cuc` chọn phía khuỷu / gối chĩa ra.
 */
import { Quaternion, Vector3, type Object3D } from 'three';

const q = new Quaternion();
const qCha = new Quaternion();
const qXuong = new Quaternion();

/** Quay một xương sao cho hướng `tu` (thế giới) trùng hướng `den` (thế giới), giữ nguyên các xương cha. */
export const xoayTheGioi = (xuong: Object3D, tu: Vector3, den: Vector3): void => {
  q.setFromUnitVectors(tu, den);
  xuong.getWorldQuaternion(qXuong);
  if (xuong.parent) xuong.parent.getWorldQuaternion(qCha); else qCha.identity();
  xuong.quaternion.copy(qCha.invert().multiply(q.multiply(qXuong)));
  xuong.updateWorldMatrix(false, true);
};

/** Vị trí khớp giữa (khuỷu / gối) để đầu chuỗi chạm `dich`: gốc `goc`, hai đoạn dài `a`, `b`; khớp lệch về phía `cuc`. THUẦN. */
export const viTriKhopGiua = (goc: Vector3, dich: Vector3, a: number, b: number, cuc: Vector3): { khop: Vector3; dau: Vector3 } => {
  const toi = dich.clone().sub(goc);
  const xa = toi.length();
  const huong = xa > 1e-6 ? toi.clone().divideScalar(xa) : new Vector3(0, -1, 0);
  // Ngoài tầm với thì duỗi gần thẳng; quá gần thì giữ khoảng tối thiểu hai đoạn cho phép.
  const d = Math.min(a + b - 1e-4, Math.max(Math.abs(a - b) + 1e-4, xa));
  const cosA = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d)));
  const vuong = cuc.clone().addScaledVector(huong, -cuc.dot(huong));
  if (vuong.lengthSq() < 1e-8) vuong.set(huong.y, -huong.x, 0).addScaledVector(huong, -huong.dot(new Vector3(huong.y, -huong.x, 0)));
  if (vuong.lengthSq() < 1e-8) vuong.set(1, 0, 0);
  vuong.normalize();
  const khop = goc.clone().addScaledVector(huong, a * cosA).addScaledVector(vuong, a * Math.sqrt(Math.max(0, 1 - cosA * cosA)));
  return { khop, dau: goc.clone().addScaledVector(huong, d) };
};

const vGoc = new Vector3();
const vKhop = new Vector3();
const vDau = new Vector3();

/** Đặt chuỗi `tren` -> `duoi` -> `dau` (ba xương nối tiếp của một khung xương đã cập nhật ma trận) cho `dau` chạm `dich`. */
export const ikHaiXuong = (tren: Object3D, duoi: Object3D, dau: Object3D, dich: Vector3, cuc: Vector3): void => {
  tren.getWorldPosition(vGoc);
  duoi.getWorldPosition(vKhop);
  dau.getWorldPosition(vDau);
  const a = vGoc.distanceTo(vKhop);
  const b = vKhop.distanceTo(vDau);
  if (a < 1e-5 || b < 1e-5) return;
  const kq = viTriKhopGiua(vGoc, dich, a, b, cuc);
  xoayTheGioi(tren, vKhop.clone().sub(vGoc).normalize(), kq.khop.clone().sub(vGoc).normalize());
  duoi.getWorldPosition(vKhop);
  dau.getWorldPosition(vDau);
  xoayTheGioi(duoi, vDau.clone().sub(vKhop).normalize(), kq.dau.clone().sub(vKhop).normalize());
};

/** Quay một xương quanh một trục THẾ GIỚI (đơn vị) một góc `goc` radian, giữ nguyên các xương cha. */
export const xoayQuanhTruc = (xuong: Object3D, truc: Vector3, goc: number): void => {
  q.setFromAxisAngle(truc, goc);
  xuong.getWorldQuaternion(qXuong);
  if (xuong.parent) xuong.parent.getWorldQuaternion(qCha); else qCha.identity();
  xuong.quaternion.copy(qCha.invert().multiply(q.multiply(qXuong)));
  xuong.updateWorldMatrix(false, true);
};
