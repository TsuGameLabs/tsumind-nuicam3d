/** BẢN ĐỒ NHỎ + THƯỚC + LA BÀN của World Editor (canvas 2D). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { hoi } from './dom';
import { doDaiDep, metMoiDiemAnh } from '../ban-do/khung-nhin';
import type { NguCanh } from './ngu-canh';

export const khoiBanDoNho = (nc: NguCanh) => {
  // ================================================================ bản đồ nhỏ + thước + la bàn
  const bdn = hoi<HTMLCanvasElement>('#ban-do-nho');
  const g2 = bdn.getContext('2d')!;
  const X0 = nc.mt.x0; const Z0 = nc.mt.z0; const RX = (nc.mt.cot - 1) * nc.mt.buoc; const RZ = (nc.mt.hang - 1) * nc.mt.buoc;
  const anhBdn = nc.anh?.image as CanvasImageSource | undefined;
  const veBdn = () => {
    g2.clearRect(0, 0, bdn.width, bdn.height);
    if (anhBdn) g2.drawImage(anhBdn, 0, 0, bdn.width, bdn.height); else { g2.fillStyle = '#1e293b'; g2.fillRect(0, 0, bdn.width, bdn.height); }
    const sx = (x: number) => ((x - X0) / RX) * bdn.width; const sz = (z: number) => ((z - Z0) / RZ) * bdn.height;
    if (nc.ranh) { g2.strokeStyle = '#fde047'; g2.lineWidth = 1; for (const v of nc.ranh.vong) { g2.beginPath(); v.forEach(([x, z], i) => (i ? g2.lineTo(sx(x), sz(z)) : g2.moveTo(sx(x), sz(z)))); g2.closePath(); g2.stroke(); } }
    const kc = nc.may.position.distanceTo(nc.dk.target);
    const r = Math.max(3, ((kc * Math.tan(THREE.MathUtils.degToRad(nc.may.fov / 2))) / RZ) * bdn.height);
    g2.strokeStyle = '#38bdf8'; g2.fillStyle = '#38bdf8'; g2.lineWidth = 2;
    g2.save(); g2.translate(sx(nc.dk.target.x), sz(nc.dk.target.z)); g2.rotate(-nc.kn.phuongVi());
    g2.strokeRect(-r * nc.may.aspect, -r, 2 * r * nc.may.aspect, 2 * r);
    g2.beginPath(); g2.moveTo(0, -r - 6); g2.lineTo(-4, -r); g2.lineTo(4, -r); g2.closePath(); g2.fill();
    g2.restore();
  };
  bdn.addEventListener('click', (e) => { const r = bdn.getBoundingClientRect(); nc.kn.bayToi(X0 + ((e.clientX - r.left) / r.width) * RX, Z0 + ((e.clientY - r.top) / r.height) * RZ); });
  const veThuoc = () => {
    const mpp = metMoiDiemAnh(nc.may, nc.dk.target, nc.khung.clientHeight);
    const len = doDaiDep(mpp * 110);
    hoi('#thuoc-vach').style.width = `${Math.max(1, Math.round(len / mpp))}px`;
    hoi('#thuoc-chu').textContent = len >= 1000 ? `${len / 1000} km` : `${len} m`;
    hoi('#kim').style.transform = `rotate(${nc.kn.phuongVi()}rad)`;
  };
  return { veBdn, veThuoc };
};
