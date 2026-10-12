/** BẦU TRỜI + ÁNH SÁNG theo giờ (Giai đoạn 2): áp `loi/thoi-gian.ts` vào cảnh three.js. */
import * as THREE from 'three';
import { anhSangLuc } from '../loi/thoi-gian';

export interface BauTroi {
  /** Đặt giờ trong ngày (0-24) và tâm chiếu sáng (vị trí người chơi). */
  dat: (gio: number, tam: THREE.Vector3) => void;
}

export const taoBauTroi = (canh: THREE.Scene, matTroi: THREE.DirectionalLight, moiTruong: THREE.HemisphereLight): BauTroi => {
  const mau = new THREE.Color();
  return {
    dat(gio, tam) {
      const a = anhSangLuc(gio);
      mau.setRGB(a.troi[0], a.troi[1], a.troi[2]);
      if (canh.background instanceof THREE.Color) canh.background.copy(mau);
      if (canh.fog instanceof THREE.Fog) canh.fog.color.copy(mau);
      matTroi.color.setRGB(a.matTroi[0], a.matTroi[1], a.matTroi[2]);
      matTroi.intensity = a.cuongDoMatTroi;
      matTroi.position.set(tam.x + a.huong[0] * 5000, tam.y + a.huong[1] * 5000, tam.z + a.huong[2] * 5000);
      matTroi.target.position.copy(tam);
      matTroi.target.updateMatrixWorld();
      moiTruong.intensity = a.cuongDoMoiTruong;
    },
  };
};
