/** Ảnh xem trước cho thư viện tài nguyên (đợt 9 Q12) - một renderer tạm riêng, trả lại ngữ cảnh WebGL ngay sau khi chụp. */
import * as THREE from 'three';

/** Ảnh xem trước 160 px (WebP) của một vật thể: góc 3/4 từ trên, nền trong suốt. Dùng cả cho mô hình dựng sẵn ở thư viện. */
export const anhXemTruoc = async (o: THREE.Object3D, co = 160): Promise<Blob | null> => {
  const ve = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  try {
    ve.setSize(co, co, false);
    ve.outputColorSpace = THREE.SRGBColorSpace;
    const canh = new THREE.Scene();
    canh.add(new THREE.HemisphereLight('#ffffff', '#6b7280', 2.2));
    const mt = new THREE.DirectionalLight('#ffffff', 2); mt.position.set(3, 5, 4); canh.add(mt);
    const ban = o.clone(true);
    canh.add(ban);
    const hop = new THREE.Box3().setFromObject(ban);
    const tam = hop.getCenter(new THREE.Vector3()); const r = Math.max(0.01, hop.getSize(new THREE.Vector3()).length() / 2);
    const may = new THREE.PerspectiveCamera(35, 1, r / 100, r * 100);
    may.position.copy(tam).add(new THREE.Vector3(1, 0.75, 1.2).normalize().multiplyScalar(r / Math.sin((35 * Math.PI) / 360)));
    may.lookAt(tam);
    ve.render(canh, may);
    return await new Promise<Blob | null>((ok) => ve.domElement.toBlob(ok, 'image/webp', 0.85));
  } finally { ve.dispose(); ve.forceContextLoss(); }
};
