/**
 * NGƯỜI QUA LẠI (NPC, Giai đoạn 3, mục 8.6): vài nhân vật tạm đi lại quanh các địa danh để cảnh có người. Không vật lý: họ đi
 * theo độ cao địa hình trong bán kính 25 m quanh "nhà" của mình, đổi hướng ngẫu nhiên vài giây một lần. Chỉ vẽ và cập nhật
 * những người trong tầm 300 m quanh người chơi.
 */
import * as THREE from 'three';
import { bam } from '../loi/cay';
import { SO_TONG_DA_TU_DONG, chuanHoa, type CauHinhNhanVat } from '../loi/nhan-vat';
import type { Poi } from '../loi/poi';
import { dungNhanVat, type NhanVat } from './nhan-vat';

interface Nguoi { nv: NhanVat | null; that: HinhThat | null; nhom: THREE.Object3D; nhaX: number; nhaZ: number; huong: number; doi: number; pha: number }

/** Nhân vật thật (có khung xương) nếu bản đồ nạp được; không thì hình khối. */
export interface HinhThat { nhom: THREE.Group; capNhat: (dt: number, trangThai: 'dung' | 'di') => void }

export interface LopNguoi {
  nhom: THREE.Group;
  soNguoi: number;
  capNhat: (dt: number, tam: THREE.Vector3, caoTai: (x: number, z: number) => number, trongNuoc: (x: number, z: number) => boolean) => void;
}

const TRANG_PHUC = ['du-khach', 'trekking', 'ao-ba-ba', 'ao-dai'] as const;

export const dungNguoiQuaLai = (poi: Poi[], moiDiem = 2, toiDa = 24, taoThat?: (c: CauHinhNhanVat) => HinhThat | null): LopNguoi => {
  const nhom = new THREE.Group();
  nhom.name = 'nguoi-qua-lai';
  const ds: Nguoi[] = [];
  poi.slice(0, Math.ceil(toiDa / moiDiem)).forEach((p, i) => {
    for (let k = 0; k < moiDiem; k += 1) {
      const h = (n: number) => bam(i, k, n);
      const cauHinh = chuanHoa({
        gioiTinh: h(1) < 0.5 ? 'nam' : 'nu', dang: h(2) < 0.3 ? 'gay' : h(2) < 0.8 ? 'vua' : 'dam', cao: 1.52 + h(3) * 0.3,
        da: Math.floor(h(4) * SO_TONG_DA_TU_DONG), toc: ['ngan', 'dai', 'bui', 'duoi-ngua'][Math.floor(h(5) * 4)], mauToc: Math.floor(h(6) * 3),
        trangPhuc: TRANG_PHUC[Math.floor(h(7) * 4)], mauAo: Math.floor(h(8) * 8),
      });
      const that = taoThat?.(cauHinh) ?? null;
      const nv = that ? null : dungNhanVat(cauHinh);
      const hinh: THREE.Object3D = that ? that.nhom : nv!.nhom;
      hinh.position.set(p.x + (h(9) - 0.5) * 30, p.cao, p.z + (h(10) - 0.5) * 30);
      nhom.add(hinh);
      ds.push({ nv, that, nhom: hinh, nhaX: p.x, nhaZ: p.z, huong: h(11) * Math.PI * 2, doi: 1 + h(12) * 4, pha: h(13) * 6 });
    }
  });
  return {
    nhom,
    soNguoi: ds.length,
    capNhat(dt, tam, caoTai, trongNuoc) {
      for (const n of ds) {
        const p = n.nhom.position;
        // Nhân vật thật nặng hơn hình khối nhiều lần (khoảng 10 nghìn tam giác, có xương): chỉ vẽ trong 110 m.
        const gan = Math.hypot(p.x - tam.x, p.z - tam.z) < (n.that ? 110 : 300);
        n.nhom.visible = gan;
        if (!gan) continue;
        n.doi -= dt;
        // Ra quá xa nhà thì quay về; hết giờ thì đổi hướng (một phần ba thời gian đứng nghỉ).
        const xaNha = Math.hypot(p.x - n.nhaX, p.z - n.nhaZ);
        if (xaNha > 25) { n.huong = Math.atan2(n.nhaX - p.x, n.nhaZ - p.z); n.doi = 3; } else if (n.doi <= 0) { n.huong += (Math.random() - 0.5) * 2.4; n.doi = 2 + Math.random() * 5; }
        const dangDi = n.doi > 1.4;
        if (dangDi) {
          const nx = p.x + Math.sin(n.huong) * 1.3 * dt;
          const nz = p.z + Math.cos(n.huong) * 1.3 * dt;
          if (trongNuoc(nx, nz)) { n.huong += Math.PI; n.doi = 2; } else { p.x = nx; p.z = nz; }
          n.pha += dt * 7;
        }
        p.y = caoTai(p.x, p.z);
        // Mặt hướng -Z của mô hình: hướng đi (sin, cos) ứng với góc quay y = huong + PI.
        n.nhom.rotation.y = n.huong + Math.PI;
        if (n.that) n.that.capNhat(dt, dangDi ? 'di' : 'dung'); else n.nv?.hoatAnh(n.pha, dangDi ? 0.5 : 0, false);
      }
    },
  };
};
