/**
 * XE CHẠY TRÊN ĐƯỜNG (mục 2.2): vài chiếc xe tạm chạy qua lại trên các tuyến đường rộng nhất lấy từ OpenStreetMap. Không va
 * chạm, không vật lý: bám độ cao địa hình, tới cuối tuyến thì quay đầu. Chỉ hiện xe trong tầm 700 m quanh người chơi.
 */
import * as THREE from 'three';
import { bam } from '../loi/cay';
import { daiTuyen, diemTrenTuyen, quangQuaLai } from '../loi/tuyen-duong';
import type { Duong } from './duong-nha';
import { dungOTo, dungXe } from './nhan-vat';

export interface LopXe { nhom: THREE.Group; soXe: number; capNhat: (dt: number, tam: THREE.Vector3, caoTai: (x: number, z: number) => number) => void }

export const dungXeCo = (duong: Duong[], toiDa = 12): LopXe => {
  const nhom = new THREE.Group();
  nhom.name = 'xe-co';
  // Tuyến đủ rộng cho xe và đủ dài để thấy xe chạy; lấy các tuyến dài nhất.
  const tuyen = duong.filter((d) => d.rong >= 4 && d.diem.length >= 2).map((d) => ({ diem: d.diem, dai: daiTuyen(d.diem) }))
    .filter((t) => t.dai > 250).sort((a, b) => b.dai - a.dai).slice(0, toiDa);
  const xe = tuyen.map((t, i) => {
    const laOTo = bam(i, 5, 31) < 0.4;
    const hinh = laOTo ? dungOTo() : dungXe(true);
    nhom.add(hinh);
    return { ...t, hinh, toc: laOTo ? 9 : 7 + bam(i, 5, 32) * 4, quang: bam(i, 5, 33) * t.dai * 2 };
  });
  return {
    nhom,
    soXe: xe.length,
    capNhat(dt, tam, caoTai) {
      for (const x of xe) {
        x.quang += x.toc * dt;
        const { s, chieu } = quangQuaLai(x.quang, x.dai);
        const p = diemTrenTuyen(x.diem, s);
        const gan = Math.hypot(p.x - tam.x, p.z - tam.z) < 700;
        x.hinh.visible = gan;
        if (!gan) continue;
        x.hinh.position.set(p.x, caoTai(p.x, p.z) + 0.35, p.z);
        x.hinh.rotation.y = p.huong + (chieu === 1 ? 0 : Math.PI);
      }
    },
  };
};
