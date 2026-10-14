/**
 * DÙ (đợt 3 ngày 14/10/2026, Phase 2): tán dù hình vòm dẹt, sọc cam - trắng (vân vẽ bằng canvas, không tệp ngoài), tám dây nối
 * mép tán xuống vai. Gốc ở bàn chân người treo; tán ở trên đầu ~4,2 m. Lắc nhẹ theo thời gian và theo hướng đang lái.
 */
import * as THREE from 'three';

export interface Du3d { nhom: THREE.Group; dat: (hien: boolean, t: number, lechX: number, lechZ: number) => void }

export const dungDu = (): Du3d => {
  const nhom = new THREE.Group();
  nhom.name = 'du';
  const c = document.createElement('canvas');
  c.width = 256; c.height = 8;
  const b = c.getContext('2d') as CanvasRenderingContext2D;
  for (let i = 0; i < 8; i += 1) { b.fillStyle = i % 2 ? '#f8fafc' : '#ea580c'; b.fillRect(i * 32, 0, 32, 8); }
  const van = new THREE.CanvasTexture(c);
  van.colorSpace = THREE.SRGBColorSpace;
  // Vòm: một phần mặt cầu bán kính 4,4 m, góc mở 62 độ, ép dẹt theo chiều cao; hai mặt (nhìn từ dưới lên vẫn thấy).
  const tan = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 32, 10, 0, Math.PI * 2, 0, (62 * Math.PI) / 180),
    new THREE.MeshStandardMaterial({ map: van, side: THREE.DoubleSide, roughness: 0.75 }),
  );
  tan.scale.set(1, 0.55, 0.8);
  const vom = new THREE.Group();
  vom.add(tan);
  // Mép tán ở độ cao 4,4 * cos(62°) * 0,55 so với tâm cầu; đặt tâm cầu sao cho mép ở 3,4 m trên bàn chân.
  const mepY = 4.4 * Math.cos((62 * Math.PI) / 180) * 0.55;
  const banKinhMep = 4.4 * Math.sin((62 * Math.PI) / 180);
  vom.position.y = 3.4 - mepY;
  const dinh: number[] = [];
  for (let i = 0; i < 8; i += 1) {
    const g = (i / 8) * Math.PI * 2;
    dinh.push(Math.cos(g) * banKinhMep, 3.4, Math.sin(g) * banKinhMep * 0.8, (i % 2 ? 0.18 : -0.18), 1.45, 0);
  }
  const day = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(dinh, 3)),
    new THREE.LineBasicMaterial({ color: '#1f2937' }),
  );
  nhom.add(vom, day);
  nhom.visible = false;
  return {
    nhom,
    dat(hien, t, lechX, lechZ) {
      nhom.visible = hien;
      if (!hien) return;
      nhom.rotation.z = Math.sin(t * 1.3) * 0.05 - lechX * 0.12;
      nhom.rotation.x = Math.sin(t * 0.9) * 0.04 + lechZ * 0.12;
    },
  };
};
