/**
 * LỚP MÂY THẤP (TT1 (b), 12/11/2026): mỗi cụm của `loi/may-thap.ts` là vài tấm SPRITE mềm (ảnh tròn mờ rìa tan) xếp lệch nhau -
 * nhìn như một mảng mây bông. Sprite tự quay về phía camera nên không bao giờ lộ "tấm bìa"; `depthWrite` tắt + `depthTest` bật
 * nên phần mây nằm sau sườn núi bị núi che, phần nhô ra vẫn thấy = mây TRÀN QUA sườn núi.
 *
 * Độ mờ theo CỤM (mỗi cụm một chất liệu riêng - 5 chất liệu cho cả lớp), màu theo độ sáng ban ngày để mây không trắng lóa lúc
 * chạng vạng. Mức đồ họa Thấp: lớp này ẩn hẳn (`capNhat(..., bat = false)`).
 */
import * as THREE from 'three';
import { SO_CUM, bam01, buocMayThap, taoDanCum, type CumMay } from '../loi/may-thap';
import type { Gio } from '../loi/gio';

/** Số tấm sprite trong một cụm. */
const TAM_MOI_CUM = 5;

/** Ảnh mây: một đĩa mờ rìa tan dần (gradient tròn) - đủ mềm để xếp chồng ra hình mây, không cần ảnh ngoài. */
const anhMay = (): THREE.Texture => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const b = c.getContext('2d') as CanvasRenderingContext2D;
  const g = b.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.78, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  b.fillStyle = g;
  b.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

export interface LopMayThap {
  nhom: THREE.Group;
  /** Gọi mỗi khung: `bat` = false thì ẩn lớp (thời tiết khác trời quang, hoặc mức đồ họa Thấp). `sang` = độ sáng ban ngày 0..1. */
  capNhat: (dt: number, tGiay: number, tam: THREE.Vector3, gio: Gio, caoDat: (x: number, z: number) => number, bat: boolean, sang: number) => void;
  /** Số cụm ĐANG thấy (độ mờ > 0,02) - cho bài thử trình duyệt. */
  so: () => number;
  ds: () => readonly CumMay[];
}

export const taoMayThap = (): LopMayThap => {
  const nhom = new THREE.Group();
  nhom.name = 'may-thap';
  nhom.visible = false;
  const anh = anhMay();
  const cum = taoDanCum();
  const vatLieu: THREE.SpriteMaterial[] = [];
  const tam: THREE.Sprite[][] = [];
  for (let i = 0; i < SO_CUM; i += 1) {
    const vl = new THREE.SpriteMaterial({ map: anh, transparent: true, depthWrite: false, opacity: 0, fog: true });
    vatLieu.push(vl);
    const ds: THREE.Sprite[] = [];
    for (let j = 0; j < TAM_MOI_CUM; j += 1) {
      const s = new THREE.Sprite(vl);
      s.matrixAutoUpdate = true;
      ds.push(s);
      nhom.add(s);
    }
    tam.push(ds);
  }
  const mau = new THREE.Color();
  const DEM = new THREE.Color(0.1, 0.12, 0.17);
  const NGAY = new THREE.Color(0.95, 0.96, 0.99);
  return {
    nhom,
    ds: () => cum,
    so: () => cum.reduce((n, c) => n + (c.mo > 0.02 ? 1 : 0), 0),
    capNhat(dt, tGiay, viTri, gio, caoDat, bat, sang) {
      nhom.visible = bat;
      if (!bat) return;
      buocMayThap(cum, gio, dt, tGiay, viTri.x, viTri.z, caoDat);
      mau.copy(DEM).lerp(NGAY, Math.max(0, Math.min(1, sang)));
      for (let i = 0; i < SO_CUM; i += 1) {
        const c = cum[i];
        const vl = vatLieu[i];
        vl.opacity = c.mo * 0.62;
        vl.color.copy(mau);
        const hien = c.mo > 0.005;
        for (let j = 0; j < TAM_MOI_CUM; j += 1) {
          const s = tam[i][j];
          s.visible = hien;
          if (!hien) continue;
          // Các tấm xếp lệch tất định quanh tâm cụm: rộng ngang, mỏng đứng - dáng mây tầng thấp.
          const a = bam01(c.hat * 13 + j * 7.7) * Math.PI * 2;
          const xa = (0.25 + bam01(c.hat * 3.3 + j * 11.1) * 0.75) * c.r;
          const co = c.r * (0.9 + bam01(c.hat * 5.5 + j * 2.2) * 0.8);
          s.position.set(c.x + Math.cos(a) * xa, c.y + (bam01(c.hat * 17 + j * 1.9) - 0.5) * c.r * 0.45, c.z + Math.sin(a) * xa * 0.8);
          s.scale.set(co * 2, co * 1.05, 1);
        }
      }
    },
  };
};
