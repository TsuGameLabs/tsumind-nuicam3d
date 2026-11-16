/**
 * DỰNG NHÂN VẬT từ cấu hình (Giai đoạn 2) - hình TẠM bằng khối cơ bản, dựng ngay trong mã (CC0, không tệp ngoài).
 * Mô hình glTF thật theo phong cách chân thực (khung xương humanoid chung - mục 5.5) do đội dựng mô hình giao sau và thay vào
 * ĐÚNG hàm `dungNhanVat`; cấu hình (`loi/nhan-vat.ts`) và hoạt ảnh gọi từ `main.ts` giữ nguyên chữ ký.
 *
 * Gốc tọa độ ở BÀN CHÂN, mặt hướng -Z. Bốn chi là các `Group` có trục xoay ở khớp (hông / vai) để `hoatAnh` vung được.
 */
import * as THREE from 'three';
import { MAU_AO, MAU_DA, MAU_TOC, type CauHinhNhanVat } from '../loi/nhan-vat';
import { MAU_AO_KHMER, mauXaRong } from '../loi/nhan-vat-that';
import { MAU_NOI_Y } from '../loi/noi-y';
import type { HoSoV2 } from '../loi/nhan-vat-v2';

export interface NhanVat {
  nhom: THREE.Group;
  /** Vung tay chân theo pha bước; `boi` = tư thế bơi. Gọi mỗi khung hình. */
  hoatAnh: (pha: number, bienDo: number, boi: boolean) => void;
  /** Tư thế NGỒI XE (chân co, tay đưa ra ghi-đông); `false` trả về đứng. */
  ngoiXe: (co: boolean) => void;
  /** Giải phóng hình học + vật liệu khi đổi nhân vật. */
  huy: () => void;
}

const vl = (mau: string | number) => new THREE.MeshLambertMaterial({ color: mau });

/** Góc (rad) xoay quanh X của tay / chân hình khối khi ngồi xe - DƯƠNG = ra trước (mặt trước là -Z). Phép thử khóa dấu. */
export const GOC_TAY_NGOI = 0.95;
export const GOC_CHAN_NGOI = 1.15;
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
    khmer: { ao: MAU_AO_KHMER, quan: mauXaRong(mauChinh), tayDai: true },
  };
  const bo = B[c.trangPhuc] ?? { ao: '#a7ad78', quan: '#5d6440', tayDai: true };
  // NV1: "Không áo / quần ngoài" ở hình khối (xa): nam cởi trần (thân màu da), nữ thân màu nội y; chân màu da, hông màu nội y.
  const v2 = c as Partial<HoSoV2>;
  const khongAo = v2.ao === 'khong' && !['ao-dai', 'khmer', 'cskv'].includes(c.trangPhuc);
  const khongQuan = v2.quan === 'khong' && !['ao-dai', 'khmer', 'cskv'].includes(c.trangPhuc);
  const ao = khongAo ? (c.gioiTinh === 'nu' ? vl(MAU_NOI_Y.nu) : da) : vl(bo.ao);
  const quan = khongQuan ? da : vl(bo.quan);
  if (khongAo) bo.tayDai = false;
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
  const ongRong = c.trangPhuc === 'khmer' ? 0.15 : c.trangPhuc === 'ao-ba-ba' || c.trangPhuc === 'ao-dai' ? 0.13 : 0.105;
  const chan = [-1, 1].map((ben) => {
    const g = new THREE.Group();
    g.position.set(ben * 0.115 * rong, 0.86, 0);
    khoi(new THREE.CapsuleGeometry(ongRong * rong, 0.6, 4, 8), quan, g, 0, -0.43);
    khoi(new THREE.BoxGeometry(0.12, 0.07, 0.26), vl('#2a2a2e'), g, 0, -0.83, -0.05);
    than.add(g);
    return g;
  });

  if (khongQuan) khoi(new THREE.SphereGeometry(0.2 * rong, 10, 8), vl(MAU_NOI_Y[c.gioiTinh]), than, 0, 0.84).scale.set(1, 0.55, 0.8);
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

  // Khmer giản lược: xà rông hình ống từ eo tới bắp chân, khăn krama quàng cổ.
  if (c.trangPhuc === 'khmer') {
    khoi(new THREE.CylinderGeometry(vai * 1.05, vai * 1.2, 0.62, 12), quan, than, 0, 0.6);
    const khan = khoi(new THREE.TorusGeometry(0.13, 0.035, 6, 14), vl('#9f1d1d'), than, 0, 1.42);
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
  // Mũ, nón theo `c.mu` - CÙNG trường mà mô hình thật ở gần đọc (đợt 3 ngày 14/10/2026: trước đây suy từ trang phục nên lại gần
  // là nón biến mất). Mũ bảo hiểm khi lên xe do mô hình thật tự đội.
  if (c.mu === 'tai-beo') {
    khoi(new THREE.CylinderGeometry(0.15, 0.16, 0.1, 12), vl('#6b5b3e'), than, 0, 1.74);
    khoi(new THREE.CylinderGeometry(0.25, 0.26, 0.02, 14), vl('#6b5b3e'), than, 0, 1.7);
  } else if (c.mu === 'non-coi') {
    khoi(new THREE.SphereGeometry(0.16, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), vl('#5f6b3a'), than, 0, 1.68);
    khoi(new THREE.CylinderGeometry(0.2, 0.235, 0.03, 16), vl('#4e5830'), than, 0, 1.67);
  } else if (c.mu === 'non-la') {
    khoi(new THREE.ConeGeometry(0.34, 0.2, 18), vl('#e9dcb4'), than, 0, 1.8);
  } else if (c.mu === 'luoi-trai') {
    khoi(new THREE.SphereGeometry(0.115, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), vl('#22324f'), than, 0, 1.69);
    khoi(new THREE.BoxGeometry(0.16, 0.015, 0.12), vl('#22324f'), than, 0, 1.7, -0.13);
  } else if (c.mu === 'bao-hiem') {
    khoi(new THREE.SphereGeometry(0.135, 14, 8, 0, Math.PI * 2, 0, Math.PI / 1.8), vl('#d1d5db'), than, 0, 1.66);
  }

  let dangNgoi = false;
  return {
    nhom,
    ngoiXe(co) { dangNgoi = co; },
    hoatAnh(pha, bienDo, boi) {
      if (dangNgoi && !boi) {
        // Ngồi xe: hai chân co RA TRƯỚC, đạp lệch pha nhỏ; hai tay vươn RA TRƯỚC nắm tay lái.
        // Đợt 3 ngày 14/10/2026 - GỐC RỄ "người lái tự động đặt tay ra sau lưng": mặt trước của hình khối là -Z, tay / chân buông theo
        // -Y; xoay quanh X một góc ÂM đưa đầu dưới sang +Z, tức RA SAU. Bản trước dùng -0,9 / -1,0 nên tay và chân của mọi người lái
        // tự động (luôn là hình khối) quặt ra sau. Góc DƯƠNG mới đưa ra trước.
        chan[0].rotation.x = GOC_CHAN_NGOI + Math.sin(pha) * 0.25 * Math.min(1, bienDo * 2);
        chan[1].rotation.x = GOC_CHAN_NGOI - Math.sin(pha) * 0.25 * Math.min(1, bienDo * 2);
        tay[0].rotation.x = GOC_TAY_NGOI;
        tay[1].rotation.x = GOC_TAY_NGOI;
        return;
      }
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

/** XE TẠM (Giai đoạn 3): hai bánh + khung, dựng bằng khối. `may` = xe máy (thân dày, có yên dài). Gốc ở mặt đất, đầu xe hướng -Z. */
export const dungXe = (may: boolean): THREE.Group => {
  const xe = new THREE.Group();
  xe.name = may ? 'xe-may' : 'xe-dap';
  const den = new THREE.MeshLambertMaterial({ color: 0x1f2937 });
  const khung = new THREE.MeshLambertMaterial({ color: may ? 0xb91c1c : 0x2563eb });
  const banh = (z: number) => {
    const b = new THREE.Mesh(new THREE.TorusGeometry(may ? 0.3 : 0.33, may ? 0.08 : 0.035, 6, 16), den);
    b.rotation.y = Math.PI / 2;
    b.position.set(0, may ? 0.38 : 0.37, z);
    xe.add(b);
  };
  banh(-0.6);
  banh(0.6);
  const than = new THREE.Mesh(new THREE.BoxGeometry(may ? 0.28 : 0.06, may ? 0.3 : 0.06, 1.15), khung);
  than.position.set(0, may ? 0.62 : 0.72, 0);
  xe.add(than);
  const yen = new THREE.Mesh(new THREE.BoxGeometry(may ? 0.3 : 0.16, 0.07, may ? 0.6 : 0.26), den);
  yen.position.set(0, 0.86, 0.22);
  xe.add(yen);
  const ghiDong = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 6), den);
  ghiDong.rotation.z = Math.PI / 2;
  ghiDong.position.set(0, 1.02, -0.5);
  xe.add(ghiDong);
  const co = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.66, 6), khung);
  co.rotation.x = 0.3;
  co.position.set(0, 0.7, -0.54);
  xe.add(co);
  return xe;
};

/** Ô TÔ DU LỊCH TẠM (xe điện chở khách kiểu khu du lịch): thân hộp, mui, bốn bánh. Gốc ở mặt đất, đầu xe hướng -Z. */
export const dungOTo = (): THREE.Group => {
  const xe = new THREE.Group();
  xe.name = 'o-to';
  const den = new THREE.MeshLambertMaterial({ color: 0x1f2937 });
  const son = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const vien = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const than = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 4.2), son);
  than.position.y = 0.75;
  xe.add(than);
  const dai = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 4.22), vien);
  dai.position.y = 0.62;
  xe.add(dai);
  const mui = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 4.0), vien);
  mui.position.y = 2.15;
  xe.add(mui);
  for (const [x, z] of [[-0.8, -1.9], [0.8, -1.9], [-0.8, 1.9], [0.8, 1.9]]) {
    const cot = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.05, 0.07), den);
    cot.position.set(x, 1.62, z);
    xe.add(cot);
  }
  for (const [x, z] of [[-0.86, -1.35], [0.86, -1.35], [-0.86, 1.35], [0.86, 1.35]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12), den);
    b.rotation.z = Math.PI / 2;
    b.position.set(x, 0.36, z);
    xe.add(b);
  }
  return xe;
};
