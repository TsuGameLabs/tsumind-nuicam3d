/**
 * NHÂN VẬT TẠM (placeholder, CC0 - dựng bằng khối cơ bản ngay trong mã, không tệp ngoài). Người dùng chốt 12/10/2026
 * phong cách CHÂN THỰC; mô hình thật (glTF, khung xương humanoid chung - mục 5.5) do đội dựng mô hình giao ở Giai đoạn 2-3
 * và thay vào ĐÚNG hàm này. Cao 1,7 m, gốc toạ độ ở BÀN CHÂN.
 */
import * as THREE from 'three';
import { CAO_NHAN_VAT } from '../loi/vat-ly';

export const dungNhanVatTam = (): THREE.Group => {
  const nv = new THREE.Group();
  nv.name = 'nhan-vat-tam';
  const ao = new THREE.MeshLambertMaterial({ color: 0x2f6fb7 });
  const quan = new THREE.MeshLambertMaterial({ color: 0x2b2f3a });
  const da = new THREE.MeshLambertMaterial({ color: 0xe0b48f });
  const them = (hinh: THREE.BufferGeometry, vl: THREE.Material, y: number, x = 0) => {
    const m = new THREE.Mesh(hinh, vl);
    m.position.set(x, y, 0);
    nv.add(m);
    return m;
  };
  them(new THREE.CapsuleGeometry(0.11, 0.6, 4, 8), quan, 0.42, -0.12);
  them(new THREE.CapsuleGeometry(0.11, 0.6, 4, 8), quan, 0.42, 0.12);
  them(new THREE.CapsuleGeometry(0.24, 0.42, 4, 10), ao, 1.12);
  them(new THREE.CapsuleGeometry(0.07, 0.5, 4, 8), ao, 1.1, -0.34);
  them(new THREE.CapsuleGeometry(0.07, 0.5, 4, 8), ao, 1.1, 0.34);
  them(new THREE.SphereGeometry(0.15, 14, 12), da, CAO_NHAN_VAT - 0.15);
  // Mũi nhỏ ở mặt trước (-Z) để nhìn ra hướng nhân vật đang quay.
  const mui = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 6), da);
  mui.rotation.x = -Math.PI / 2;
  mui.position.set(0, CAO_NHAN_VAT - 0.16, -0.16);
  nv.add(mui);
  return nv;
};
