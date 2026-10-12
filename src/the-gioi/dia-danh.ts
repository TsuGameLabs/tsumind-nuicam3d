/**
 * CỘT MỐC ĐỊA DANH trong cảnh (Giai đoạn 1): mỗi điểm tham quan là một cột sáng mảnh + nhãn tên luôn quay về camera.
 * Nhãn vẽ bằng canvas 2D (chữ tiếng Việt rõ nét) rồi dán lên `Sprite`; chỉ hiện trong tầm `TAM_NHAN` để màn hình không
 * phủ kín chữ khi đứng trên đỉnh núi.
 */
import * as THREE from 'three';
import { MAU_LOAI, type Poi } from '../loi/poi';


const veNhan = (ten: string, mau: string): THREE.Sprite => {
  const o = document.createElement('canvas');
  const b = o.getContext('2d') as CanvasRenderingContext2D;
  const co = 44;
  b.font = `600 ${co}px system-ui, "Segoe UI", Roboto, sans-serif`;
  const rong = Math.ceil(b.measureText(ten).width) + 48;
  o.width = rong;
  o.height = 72;
  b.font = `600 ${co}px system-ui, "Segoe UI", Roboto, sans-serif`;
  b.fillStyle = 'rgba(15, 23, 42, 0.82)';
  b.beginPath();
  b.roundRect(0, 0, rong, 72, 14);
  b.fill();
  b.fillStyle = mau;
  b.fillRect(0, 0, 10, 72);
  b.fillStyle = '#f8fafc';
  b.textBaseline = 'middle';
  b.fillText(ten, 28, 38);
  const anh = new THREE.CanvasTexture(o);
  anh.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: anh, depthTest: false, fog: false }));
  // sizeAttenuation mặc định: kích thước theo mét của cảnh - 1 px canvas = 0,35 m ở đây.
  s.scale.set(rong * 0.35, 72 * 0.35, 1);
  s.renderOrder = 5;
  return s;
};

export interface LopDiaDanh {
  nhom: THREE.Group;
  /** Gọi mỗi khung hình: ẩn/hiện nhãn theo khoảng cách tới camera (`tam` mét - theo mức đồ hoạ). */
  capNhat: (may: THREE.Vector3, tam: number) => void;
}

export const dungDiaDanh = (ds: Poi[]): LopDiaDanh => {
  const nhom = new THREE.Group();
  nhom.name = 'dia-danh';
  const nhan: Array<{ s: THREE.Sprite; x: number; z: number }> = [];
  for (const p of ds) {
    const mau = MAU_LOAI[p.loai];
    const cot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.6, 60, 8),
      new THREE.MeshBasicMaterial({ color: mau, transparent: true, opacity: 0.55, fog: false })
    );
    cot.position.set(p.x, p.cao + 30, p.z);
    nhom.add(cot);
    const s = veNhan(p.ten, mau);
    s.position.set(p.x, p.cao + 70, p.z);
    nhom.add(s);
    nhan.push({ s, x: p.x, z: p.z });
  }
  return {
    nhom,
    capNhat(may, tam) {
      for (const n of nhan) n.s.visible = Math.hypot(n.x - may.x, n.z - may.z) < tam;
    },
  };
};
