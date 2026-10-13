/**
 * MÔ HÌNH THẬT (.glb) dựng bằng Blender chạy ngầm (`tools/blender/*.py`, `npm run mo-hinh`) - ĐỢT THỬ 13/10/2026, bật bằng
 * `?mau-moi=1`. Ba thứ: cây thốt nốt (thay hình khối trong lớp cây), nhà phố (một dãy mẫu gần điểm xuất phát), nhân vật có
 * khung xương từ MPFB2 với ba hoạt ảnh `dung` / `di` / `chay`. Nạp hỏng thứ nào thì bản đồ dùng lại hình khối của thứ đó.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

const nap = (duong: string): Promise<GLTF | null> => new GLTFLoader().loadAsync(duong).catch(() => null);

/** Lưới đầu tiên của tệp, đã áp phép biến đổi của nút vào hình (để dùng cho InstancedMesh). */
export const napHinh = async (duong: string): Promise<THREE.BufferGeometry | null> => {
  const g = await nap(duong);
  let ra: THREE.BufferGeometry | null = null;
  g?.scene.updateMatrixWorld(true);
  g?.scene.traverse((o) => {
    if (!ra && (o as THREE.Mesh).isMesh) ra = (o as THREE.Mesh).geometry.clone().applyMatrix4(o.matrixWorld);
  });
  return ra;
};

export interface NhanVatThat {
  nhom: THREE.Group;
  /** Chiều cao gốc của mô hình (mét) - để co giãn theo chiều cao người chơi chọn. */
  cao: number;
  capNhat: (dt: number, trangThai: 'dung' | 'di' | 'chay') => void;
}

export const napNhanVat = async (duong: string): Promise<NhanVatThat | null> => {
  const g = await nap(duong);
  if (!g) return null;
  const nhom = new THREE.Group();
  nhom.name = 'nhan-vat-that';
  // Blender: mặt trước hướng -Y -> glTF +Z; nhân vật của bản đồ nhìn về -Z nên quay nửa vòng.
  g.scene.rotation.y = Math.PI;
  nhom.add(g.scene);
  g.scene.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh) return;
    // Hộp bao của lưới có xương tính ở tư thế nghỉ -> bị loại nhầm khi nhân vật ở rìa khung hình.
    m.frustumCulled = false;
    const vl = m.material as THREE.MeshStandardMaterial;
    // Tóc và lông mi dùng kênh alpha để cắt hình.
    if (vl.transparent) { vl.transparent = false; vl.alphaTest = 0.4; vl.depthWrite = true; }
  });
  const cao = new THREE.Box3().setFromObject(nhom).getSize(new THREE.Vector3()).y || 1.6;
  const tron = new THREE.AnimationMixer(g.scene);
  const hd = new Map(g.animations.map((a) => [a.name, tron.clipAction(a)]));
  let dang: string | null = null;
  return {
    nhom,
    cao,
    capNhat(dt, trangThai) {
      if (trangThai !== dang && hd.has(trangThai)) {
        const moi = hd.get(trangThai)!;
        moi.reset().fadeIn(0.2).play();
        if (dang) hd.get(dang)?.fadeOut(0.2);
        dang = trangThai;
      }
      tron.update(dt);
    },
  };
};
