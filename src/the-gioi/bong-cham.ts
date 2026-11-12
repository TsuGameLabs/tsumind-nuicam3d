/**
 * BÓNG TIẾP XÚC (AS1, 11/11/2026): một vệt tối mềm ngay dưới chân người chơi / gầm xe. Ở mức đồ họa THẤP bản đồ bóng tắt hẳn nên
 * vật trông như trôi trên mặt đất - vệt này cho con mắt điểm tựa "vật đang ĐỨNG trên đất". Mức Vừa / Cao vẫn bật (rất rẻ: một
 * sprite) để bóng luôn CHẠM chân kể cả khi bản đồ bóng chưa phủ tới.
 * Luật cỡ / độ đậm ở `loi/anh-sang.ts` (thuần). Không cấp phát trong vòng lặp khung.
 */
import * as THREE from 'three';
import { coBongCham } from '../loi/anh-sang';

const anh = (): THREE.Texture => {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(0,0,0,0.95)');
  r.addColorStop(0.55, 'rgba(0,0,0,0.45)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export interface BongCham {
  nhom: THREE.Group;
  /** Đặt vệt bóng dưới một vật: `(x, z)` tâm, `datY` cao độ mặt đất, `cao` độ cao vật so với mặt đất, `bk` bán kính vật (m). */
  dat: (x: number, datY: number, z: number, cao: number, bk: number) => void;
  an: () => void;
}

export const dungBongCham = (): BongCham => {
  const nhom = new THREE.Group();
  nhom.name = 'bong-cham';
  const s = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: anh(), transparent: true, depthWrite: false, opacity: 0, toneMapped: false }),
  );
  s.renderOrder = 2;
  s.visible = false;
  nhom.add(s);
  const vl = s.material as THREE.MeshBasicMaterial;
  return {
    nhom,
    dat(x, datY, z, cao, bk) {
      const k = coBongCham(cao);
      if (k.mo <= 0.001) { s.visible = false; return; }
      s.visible = true;
      // Nhích 2 cm trên mặt đất cho khỏi chập mặt (z-fighting) với mặt đường.
      s.position.set(x, datY + 0.02, z);
      s.scale.set(bk * 2 * k.co, 1, bk * 2 * k.co);
      vl.opacity = k.mo;
    },
    an() { s.visible = false; },
  };
};
