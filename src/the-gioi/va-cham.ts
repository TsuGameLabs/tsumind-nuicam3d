/**
 * LƯỚI VA CHẠM TỪ MÔ HÌNH (đợt 9 Q3, Z13): gom mọi lưới đang hiện của một mô hình (đã đặt vị trí / hướng / cỡ trong cảnh) thành MỘT
 * lưới tam giác tọa độ thế giới cho Rapier (`TheGioiVatLy.themLuoi`). Dùng cho mô hình thêm từ studio - tường, bậc, bục của chính
 * hình vẽ chặn / đỡ người và xe, không phải hộp bao thô (mái hiên, cổng có lối đi vẫn đi qua được). Gọi một lần lúc nạp.
 */
import * as THREE from 'three';

export const luoiTuMoHinh = (o: THREE.Object3D): [Float32Array, Uint32Array] => {
  o.updateMatrixWorld(true);
  const dinh: number[] = [];
  const chiSo: number[] = [];
  const v = new THREE.Vector3();
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    // Đợt 9 Q12: bỏ các mức LOD phụ (`khongVaCham`) - chỉ mức chi tiết nhất làm vật cản.
    if (!m.isMesh || !m.visible || m.userData.khongVaCham) return;
    const vt = m.geometry.getAttribute('position');
    if (!vt) return;
    const goc = dinh.length / 3;
    for (let i = 0; i < vt.count; i += 1) { v.fromBufferAttribute(vt, i).applyMatrix4(m.matrixWorld); dinh.push(v.x, v.y, v.z); }
    const ix = m.geometry.index;
    if (ix) for (let i = 0; i < ix.count; i += 1) chiSo.push(goc + ix.getX(i));
    else for (let i = 0; i < vt.count; i += 1) chiSo.push(goc + i);
  });
  return [Float32Array.from(dinh), Uint32Array.from(chiSo)];
};
