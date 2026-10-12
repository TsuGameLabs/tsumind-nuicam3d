/**
 * THỜI TIẾT (Giai đoạn 2-3, mục 7.5): trời quang / sương mù / mưa. Sương mù kéo tầm nhìn về gần và làm nhạt trời; mưa thêm một
 * đám vệt mưa rơi quanh camera (1.500 vệt, cập nhật trên CPU - đủ nhẹ) và làm tối ánh sáng. Áp SAU bầu trời theo giờ mỗi khung hình.
 */
import * as THREE from 'three';

export type ThoiTiet = 'quang' | 'suong-mu' | 'mua';
export const NHAN_THOI_TIET: Record<ThoiTiet, string> = { quang: 'Trời quang', 'suong-mu': 'Sương mù', mua: 'Mưa' };

export interface LopThoiTiet {
  dat: (t: ThoiTiet) => void;
  /** Gọi mỗi khung hình SAU `bauTroi.dat`. `tamNhin` = tầm nhìn của mức đồ hoạ. */
  capNhat: (dt: number, may: THREE.Vector3, tamNhin: number) => void;
  dang: () => ThoiTiet;
}

const SO_HAT = 1500;
const BAN_KINH = 60;
const CAO = 45;
const DAI_VET = 0.9;

export const taoThoiTiet = (canh: THREE.Scene, matTroi: THREE.DirectionalLight, moiTruong: THREE.HemisphereLight): LopThoiTiet => {
  let tt: ThoiTiet = 'quang';
  // Mỗi hạt là MỘT VỆT (đoạn thẳng dài 0,9 m, hơi xiên theo gió) - chấm điểm thì hạt gần camera phình thành ô vuông.
  const vt = new Float32Array(SO_HAT * 6);
  for (let i = 0; i < SO_HAT; i += 1) {
    const x = (Math.random() * 2 - 1) * BAN_KINH;
    const y = Math.random() * CAO;
    const z = (Math.random() * 2 - 1) * BAN_KINH;
    vt.set([x, y, z, x + 0.12, y + DAI_VET, z], i * 6);
  }
  const hinh = new THREE.BufferGeometry();
  hinh.setAttribute('position', new THREE.BufferAttribute(vt, 3));
  const mua = new THREE.LineSegments(hinh, new THREE.LineBasicMaterial({ color: 0xc8d6e5, transparent: true, opacity: 0.45, depthWrite: false, fog: false }));
  mua.frustumCulled = false;
  mua.visible = false;
  canh.add(mua);
  const xam = new THREE.Color('#9aa5ad');
  return {
    dang: () => tt,
    dat(t) { tt = t; mua.visible = t === 'mua'; },
    capNhat(dt, may, tamNhin) {
      if (!(canh.fog instanceof THREE.Fog) || tt === 'quang') return;
      const dam = tt === 'suong-mu' ? 0.75 : 0.45;
      canh.fog.near = 8;
      canh.fog.far = Math.min(tamNhin, tt === 'suong-mu' ? 420 : 1600);
      canh.fog.color.lerp(xam, dam);
      if (canh.background instanceof THREE.Color) canh.background.lerp(xam, dam);
      matTroi.intensity *= tt === 'mua' ? 0.45 : 0.6;
      moiTruong.intensity *= tt === 'mua' ? 0.75 : 0.85;
      if (tt !== 'mua') return;
      const a = hinh.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < SO_HAT; i += 1) {
        let y = a.getY(i * 2) - 28 * dt;
        if (y < 0) y += CAO;
        a.setY(i * 2, y);
        a.setY(i * 2 + 1, y + DAI_VET);
      }
      a.needsUpdate = true;
      mua.position.set(may.x, may.y - CAO * 0.5, may.z);
    },
  };
};
