/**
 * BIỂN CỔNG CƠ QUAN - lớp three.js (đợt 9 Q8, Y8), NẠP TRỄ sau khi cảnh đã chạy. Mỗi biển là MỘT tấm phẳng phủ đúng mặt biển trống
 * của mô hình công trình (`loi/bien-cong.ts`), ảnh vẽ bằng canvas: logo (ảnh tải ở studio, cùng nguồn `/api/tep/...`) bên trái +
 * tên viết hoa, nền / chữ theo kiểu biển. Chữ đặt bằng `fillText` (không HTML). Logo chưa tải xong thì vẽ trước phần chữ.
 */
import * as THREE from 'three';
import { MAU_BIEN, type KieuBien } from '../loi/bien-cong';

export interface BienCong { x: number; y: number; z: number; huong: number; rong: number; cao: number; kieu: Exclude<KieuBien, 'khong'>; chu: string; logo: string | null }

const veBien = (cv: HTMLCanvasElement, b: BienCong, logo: HTMLImageElement | null) => {
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  const m = MAU_BIEN[b.kieu];
  const [w, h] = [cv.width, cv.height];
  g.fillStyle = m.nen; g.fillRect(0, 0, w, h);
  g.strokeStyle = m.vien; g.lineWidth = Math.max(3, h * 0.05); g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth);
  let trai = h * 0.18;
  if (logo) {
    const c = h * 0.78;
    const k = Math.min(c / logo.naturalWidth, c / logo.naturalHeight);
    g.drawImage(logo, trai, (h - logo.naturalHeight * k) / 2, logo.naturalWidth * k, logo.naturalHeight * k);
    trai += c + h * 0.15;
  }
  g.fillStyle = m.chu; g.textAlign = 'center'; g.textBaseline = 'middle';
  const rongChu = w - trai - h * 0.2;
  let co = h * 0.5;
  do { g.font = `800 ${co}px system-ui, sans-serif`; co -= 2; } while (g.measureText(b.chu).width > rongChu && co > h * 0.2);
  g.fillText(b.chu, trai + rongChu / 2, h / 2 + h * 0.03, rongChu);
};

export const dungBienCong = (ds: readonly BienCong[]) => {
  const nhom = new THREE.Group();
  nhom.name = 'bien-cong';
  for (const b of ds) {
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = Math.max(48, Math.round((1024 * b.cao) / b.rong));
    veBien(cv, b, null);
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b.rong, b.cao), new THREE.MeshLambertMaterial({ map: tx }));
    m.position.set(b.x, b.y, b.z);
    // Tấm phẳng nhìn về +Z của nó; mặt trước công trình là (-sin, -cos) hướng -> quay thêm nửa vòng.
    m.rotation.y = b.huong + Math.PI;
    m.name = 'bien-cong';
    nhom.add(m);
    if (b.logo) {
      const anh = new Image();
      anh.decoding = 'async';
      anh.onload = () => { veBien(cv, b, anh); tx.needsUpdate = true; };
      anh.src = `/api/tep/${b.logo}`;
    }
  }
  return { nhom, so: ds.length };
};
