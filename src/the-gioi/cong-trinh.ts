/**
 * CÔNG TRÌNH CÔNG CỘNG trong cảnh (Phase 6): mỗi vị trí một `Mesh` dùng CHUNG hình học của mẫu (cả xã chỉ vài chục công trình nên
 * không cần `InstancedMesh`). Nền móng của mô hình chìm 3 m nên đặt trên sườn dốc không hở chân. Ẩn khi xa hơn tầm vẽ.
 */
import * as THREE from 'three';
import { hienCoTre } from '../loi/quan-ly-o';
import { banKinh, type MauCongTrinh, type ViTriCongTrinh } from '../loi/cong-trinh';

export interface LopCongTrinh {
  nhom: THREE.Group; soCongTrinh: number; capNhat: (may: THREE.Vector3, tam: number) => void;
  /** Vị trí THẬT của từng công trình đã dựng (độ cao sàn đã tính) - cho vật cản va chạm. */
  dat: Array<{ mau: MauCongTrinh; x: number; y: number; z: number; huong: number; /** Hình THẬT đã dựng (đã sửa ở studio nếu có) - cho va chạm. */ hinh: THREE.BufferGeometry }>;
}

export const dungCongTrinh = (
  ds: ViTriCongTrinh[], hinh: Partial<Record<MauCongTrinh, THREE.BufferGeometry>>, caoTai: (x: number, z: number) => number,
  /** Đợt 7: hình riêng của khuôn viên đã sửa ở studio (theo mã công trình). */
  hinhRieng: ReadonlyMap<string, THREE.BufferGeometry> = new Map(),
): LopCongTrinh => {
  const nhom = new THREE.Group();
  nhom.name = 'cong-trinh';
  const vl = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const luoi: THREE.Mesh[] = [];
  for (const c of ds) {
    const h = hinhRieng.get(c.ma) ?? hinh[c.mau];
    if (!h) continue;
    const m = new THREE.Mesh(h, vl);
    // Sàn khuôn viên ngang bằng điểm CAO nhất dưới bốn góc + tâm: thà chìm móng ở phía thấp còn hơn để đất trồi lên giữa sân.
    const r = banKinh(c.mau) * 0.6;
    const cao = Math.max(caoTai(c.x, c.z), caoTai(c.x + r, c.z + r), caoTai(c.x + r, c.z - r), caoTai(c.x - r, c.z + r), caoTai(c.x - r, c.z - r));
    m.position.set(c.x, cao + 0.05, c.z);
    m.rotation.y = c.huong;
    m.name = `${c.mau}:${c.ma}`;
    nhom.add(m);
    luoi.push(m);
  }
  return {
    nhom,
    soCongTrinh: luoi.length,
    dat: luoi.map((m) => ({ mau: m.name.split(':')[0] as MauCongTrinh, x: m.position.x, y: m.position.y, z: m.position.z, huong: m.rotation.y, hinh: m.geometry })),
    capNhat(may, tam) { for (const m of luoi) m.visible = hienCoTre(m.visible, Math.hypot(m.position.x - may.x, m.position.z - may.z), tam); },
  };
};
