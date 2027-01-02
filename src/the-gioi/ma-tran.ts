/**
 * MA TRẬN CẢNH (LO-0130): three.js tính lại ma trận cho MỌI vật ở mỗi khung, kể cả vật nằm trong nhóm đang ẩn. Đo trên điện thoại:
 * 6.385 vật, chỉ khoảng 900 vật đang hiện, tốn 9 ms mỗi khung. Ở đây nhánh đang ẩn được bỏ qua và tính bù lúc hiện lại.
 */
import * as THREE from 'three';

const cachGoc = THREE.Object3D.prototype.updateMatrixWorld;

const di = (o: THREE.Object3D, ep: boolean): void => {
  // Cha vừa dời mà con đang ẩn: ghi nợ để lúc hiện lại cả nhánh được tính theo cha.
  if (!o.visible) { if (ep) o.matrixWorldNeedsUpdate = true; return; }
  // Lớp có cách tính riêng (lưới có xương, camera): giữ nguyên cách của nó.
  if (o.updateMatrixWorld !== cachGoc) { o.updateMatrixWorld(ep); return; }
  if (o.matrixAutoUpdate) o.updateMatrix();
  let epCon = ep;
  if (o.matrixWorldNeedsUpdate || ep) {
    if (o.matrixWorldAutoUpdate) {
      if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix);
    }
    o.matrixWorldNeedsUpdate = false;
    epCon = true;
  }
  for (const c of o.children) di(c, epCon);
};

/** Gắn vào cảnh: từ đây mọi lượt vẽ (`renderer.render`) chỉ tính ma trận cho vật đang hiện. */
export const boQuaVatAn = (canh: THREE.Scene): void => {
  // Cảnh đứng yên ở gốc toạ độ: không tính lại mỗi khung, nếu không mọi con đều bị ép tính theo.
  canh.updateMatrix();
  canh.matrixAutoUpdate = false;
  canh.updateMatrixWorld = (ep = false) => {
    const doi = canh.matrixWorldNeedsUpdate || ep;
    if (doi) { canh.matrixWorld.copy(canh.matrix); canh.matrixWorldNeedsUpdate = false; }
    for (const c of canh.children) di(c, doi);
  };
};
