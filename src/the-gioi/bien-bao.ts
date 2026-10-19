/**
 * BIỂN BÁO ven đường - lớp three.js (đợt 9 Q10, Z11), NẠP TRỄ. Mỗi biển: cột thép 2,2 m + tấm biển (tròn cấm viền đỏ / tròn hiệu lệnh
 * nền xanh / tam giác cảnh báo nền vàng viền đỏ) vẽ bằng canvas, hai mặt (mặt sau xám như biển thật). Ký hiệu đơn giản bằng chữ.
 */
import * as THREE from 'three';
import { HINH_BIEN, kyHieuBien, type KieuBien } from '../loi/bien-bao';

export interface DatBien { x: number; y: number; z: number; huong: number; kieu: KieuBien; so?: number }

const veMat = (k: KieuBien, so?: number): THREE.CanvasTexture => {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const hinh = HINH_BIEN[k];
  if (hinh === 'tam-giac') {
    g.beginPath(); g.moveTo(64, 6); g.lineTo(122, 116); g.lineTo(6, 116); g.closePath();
    g.fillStyle = '#dc2626'; g.fill();
    g.beginPath(); g.moveTo(64, 26); g.lineTo(106, 106); g.lineTo(22, 106); g.closePath();
    g.fillStyle = '#facc15'; g.fill();
  } else {
    g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2);
    g.fillStyle = hinh === 'tron-xanh' ? '#1d4ed8' : '#dc2626'; g.fill();
    g.beginPath(); g.arc(64, 64, hinh === 'tron-xanh' ? 54 : 46, 0, Math.PI * 2);
    g.fillStyle = hinh === 'tron-xanh' ? '#1d4ed8' : k === 'cam-di-nguoc' || k === 'cam-dung' || k === 'cam-do' ? '#1d4ed8' : '#ffffff'; g.fill();
    if (k === 'cam-di-nguoc') { g.fillStyle = '#dc2626'; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.fillRect(22, 54, 84, 20); }
  }
  const ky = kyHieuBien(k, so);
  if (ky) {
    g.fillStyle = hinh === 'tam-giac' ? '#111827' : hinh === 'tron-xanh' || k === 'cam-dung' || k === 'cam-do' ? '#ffffff' : '#111827';
    g.font = `800 ${ky.length > 2 ? 38 : 50}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ky, 64, hinh === 'tam-giac' ? 80 : 66);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export const dungBienBao = (ds: readonly DatBien[]) => {
  const nhom = new THREE.Group();
  nhom.name = 'bien-bao';
  const thep = new THREE.MeshLambertMaterial({ color: '#9aa3a8' });
  const hCot = new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8).translate(0, 1.1, 0);
  const hMat = new THREE.PlaneGeometry(0.7, 0.7);
  const sau = new THREE.MeshLambertMaterial({ color: '#6b7280' });
  const kho = new Map<string, THREE.Material>();
  for (const b of ds) {
    const g = new THREE.Group();
    g.position.set(b.x, b.y, b.z);
    g.rotation.y = b.huong;
    g.add(new THREE.Mesh(hCot, thep));
    const khoa = `${b.kieu}:${b.so ?? ''}`;
    if (!kho.has(khoa)) kho.set(khoa, new THREE.MeshLambertMaterial({ map: veMat(b.kieu, b.so), transparent: true, alphaTest: 0.4 }));
    const truoc = new THREE.Mesh(hMat, kho.get(khoa)!);
    truoc.position.set(0, 2.05, 0.03);
    const lung = new THREE.Mesh(hMat, sau);
    lung.position.set(0, 2.05, 0.02); lung.rotation.y = Math.PI;
    g.add(truoc, lung);
    nhom.add(g);
  }
  return { nhom, so: ds.length };
};
