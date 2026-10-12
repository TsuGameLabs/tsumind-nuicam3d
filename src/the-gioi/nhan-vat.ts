/**
 * DỰNG NHÂN VẬT từ cấu hình (Giai đoạn 2) - hình TẠM bằng khối cơ bản, dựng ngay trong mã (CC0, không tệp ngoài).
 * Mô hình glTF thật theo phong cách chân thực (khung xương humanoid chung - mục 5.5) do đội dựng mô hình giao sau và thay vào
 * ĐÚNG hàm `dungNhanVat`; cấu hình (`loi/nhan-vat.ts`) và hoạt ảnh gọi từ `main.ts` giữ nguyên chữ ký.
 *
 * Gốc toạ độ ở BÀN CHÂN, mặt hướng -Z. Bốn chi là các `Group` có trục xoay ở khớp (hông / vai) để `hoatAnh` vung được.
 */
import * as THREE from 'three';
import { MAU_AO, MAU_DA, MAU_TOC, type CauHinhNhanVat } from '../loi/nhan-vat';

export interface NhanVat {
  nhom: THREE.Group;
  /** Vung tay chân theo pha bước; `boi` = tư thế bơi. Gọi mỗi khung hình. */
  hoatAnh: (pha: number, bienDo: number, boi: boolean) => void;
  /** Giải phóng hình học + vật liệu khi đổi nhân vật. */
  huy: () => void;
}

const vl = (mau: string | number) => new THREE.MeshLambertMaterial({ color: mau });

export const dungNhanVat = (c: CauHinhNhanVat): NhanVat => {
  const nhom = new THREE.Group();
  nhom.name = 'nhan-vat';
  const tiLe = c.cao / 1.7;
  const rong = (c.dang === 'gay' ? 0.86 : c.dang === 'dam' ? 1.2 : 1) * (c.gioiTinh === 'nu' ? 0.92 : 1);
  const da = vl(MAU_DA[c.da]);
  const toc = vl(MAU_TOC[c.mauToc]);
  const mauChinh = MAU_AO[c.mauAo];
  const B: Record<string, { ao: string; quan: string; tayDai: boolean }> = {
    'du-khach': { ao: mauChinh, quan: '#2b3a55', tayDai: false },
    trekking: { ao: mauChinh, quan: '#6b5b3e', tayDai: true },
    'ao-ba-ba': { ao: mauChinh, quan: '#16161a', tayDai: true },
    'ao-dai': { ao: mauChinh, quan: '#f4f4f5', tayDai: true },
  };
  const bo = B[c.trangPhuc];
  const ao = vl(bo.ao);
  const quan = vl(bo.quan);
  const tatCa: THREE.Mesh[] = [];
  const khoi = (hinh: THREE.BufferGeometry, m: THREE.Material, cha: THREE.Object3D, x: number, y: number, z = 0): THREE.Mesh => {
    const l = new THREE.Mesh(hinh, m);
    l.position.set(x, y, z);
    cha.add(l);
    tatCa.push(l);
    return l;
  };
  const than = new THREE.Group();
  than.scale.setScalar(tiLe);
  nhom.add(than);

  // Chân: khớp ở hông (y = 0,86). Áo bà ba / áo dài: ống quần rộng hơn.
  const ongRong = c.trangPhuc === 'ao-ba-ba' || c.trangPhuc === 'ao-dai' ? 0.13 : 0.105;
  const chan = [-1, 1].map((ben) => {
    const g = new THREE.Group();
    g.position.set(ben * 0.115 * rong, 0.86, 0);
    khoi(new THREE.CapsuleGeometry(ongRong * rong, 0.6, 4, 8), quan, g, 0, -0.43);
    khoi(new THREE.BoxGeometry(0.12, 0.07, 0.26), vl('#2a2a2e'), g, 0, -0.83, -0.05);
    than.add(g);
    return g;
  });

  // Thân: nữ eo thon hơn, hông rộng hơn một chút.
  const vai = 0.24 * rong * (c.gioiTinh === 'nu' ? 0.92 : 1.04);
  khoi(new THREE.CapsuleGeometry(vai, 0.4, 4, 10), ao, than, 0, 1.13);
  if (c.gioiTinh === 'nu') khoi(new THREE.SphereGeometry(vai * 0.98, 10, 8), ao, than, 0, 0.93).scale.set(1.08, 0.6, 0.95);

  // Tà áo dài: hai vạt trước / sau dài tới bắp chân, xẻ hai bên.
  if (c.trangPhuc === 'ao-dai') {
    for (const z of [-1, 1]) {
      const ta = khoi(new THREE.BoxGeometry(vai * 1.7, 0.72, 0.025), ao, than, 0, 0.56, z * vai * 0.72);
      ta.rotation.x = z * 0.06;
    }
    khoi(new THREE.CylinderGeometry(0.075, 0.085, 0.07, 10), ao, than, 0, 1.44);
  }
  // Áo bà ba: thân áo dài quá hông, khăn rằn vắt vai.
  if (c.trangPhuc === 'ao-ba-ba') {
    khoi(new THREE.CylinderGeometry(vai * 1.02, vai * 1.1, 0.26, 10), ao, than, 0, 0.84);
    const khan = khoi(new THREE.TorusGeometry(0.13, 0.03, 6, 14), vl('#e5e7eb'), than, 0, 1.42);
    khan.rotation.x = Math.PI / 2;
  }

  // Tay: khớp ở vai. Áo ngắn tay thì cẳng tay lộ màu da.
  const tay = [-1, 1].map((ben) => {
    const g = new THREE.Group();
    g.position.set(ben * (vai + 0.085), 1.36, 0);
    khoi(new THREE.CapsuleGeometry(0.062 * rong, 0.24, 4, 8), ao, g, 0, -0.16);
    khoi(new THREE.CapsuleGeometry(0.052 * rong, 0.24, 4, 8), bo.tayDai ? ao : da, g, 0, -0.44);
    khoi(new THREE.SphereGeometry(0.055, 8, 6), da, g, 0, -0.62);
    than.add(g);
    return g;
  });

  // Đầu + cổ + mũi (mũi cho thấy hướng mặt).
  khoi(new THREE.CylinderGeometry(0.06, 0.07, 0.09, 8), da, than, 0, 1.46);
  khoi(new THREE.SphereGeometry(0.145, 16, 12), da, than, 0, 1.6).scale.set(0.95, 1.08, 1);
  const mui = khoi(new THREE.ConeGeometry(0.028, 0.06, 6), da, than, 0, 1.59, -0.15);
  mui.rotation.x = -Math.PI / 2;

  // Tóc.
  const chom = khoi(new THREE.SphereGeometry(0.155, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), toc, than, 0, 1.62);
  chom.scale.set(0.98, 1.08, 1.04);
  if (c.toc === 'dai') khoi(new THREE.CapsuleGeometry(0.115, 0.3, 4, 8), toc, than, 0, 1.38, 0.1);
  if (c.toc === 'bui') khoi(new THREE.SphereGeometry(0.075, 10, 8), toc, than, 0, 1.7, 0.13);
  if (c.toc === 'duoi-ngua') { const d = khoi(new THREE.CapsuleGeometry(0.045, 0.26, 4, 6), toc, than, 0, 1.5, 0.17); d.rotation.x = 0.5; }

  // Phụ kiện theo bộ.
  if (c.trangPhuc === 'du-khach' || c.trangPhuc === 'trekking') {
    const lon = c.trangPhuc === 'trekking';
    khoi(new THREE.BoxGeometry(lon ? 0.34 : 0.28, lon ? 0.5 : 0.36, lon ? 0.2 : 0.15), vl(lon ? '#3f4d2e' : '#374151'), than, 0, lon ? 1.16 : 1.18, vai + (lon ? 0.11 : 0.08));
  }
  if (c.trangPhuc === 'trekking') {
    // Mũ tai bèo.
    khoi(new THREE.CylinderGeometry(0.15, 0.16, 0.1, 12), vl('#6b5b3e'), than, 0, 1.74);
    khoi(new THREE.CylinderGeometry(0.25, 0.26, 0.02, 14), vl('#6b5b3e'), than, 0, 1.7);
  }
  if (c.trangPhuc === 'ao-ba-ba' || c.trangPhuc === 'ao-dai') {
    // Nón lá.
    khoi(new THREE.ConeGeometry(0.34, 0.2, 18), vl('#e9dcb4'), than, 0, 1.8);
  }

  return {
    nhom,
    hoatAnh(pha, bienDo, boi) {
      if (boi) {
        // Bơi sải: hai tay quay lệch pha, chân đập nhẹ.
        tay[0].rotation.x = Math.PI + Math.sin(pha) * 1.1;
        tay[1].rotation.x = Math.PI + Math.sin(pha + Math.PI) * 1.1;
        chan[0].rotation.x = Math.sin(pha * 2) * 0.3;
        chan[1].rotation.x = -Math.sin(pha * 2) * 0.3;
        return;
      }
      const v = Math.sin(pha) * bienDo;
      chan[0].rotation.x = v;
      chan[1].rotation.x = -v;
      tay[0].rotation.x = -v * 0.8;
      tay[1].rotation.x = v * 0.8;
    },
    huy() {
      for (const l of tatCa) {
        l.geometry.dispose();
        (l.material as THREE.Material).dispose();
      }
    },
  };
};
