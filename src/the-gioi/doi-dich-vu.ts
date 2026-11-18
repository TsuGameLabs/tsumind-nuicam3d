/**
 * ĐỘI NPC DỊCH VỤ (NPC2, 18/11/2026) - lớp three.js, NẠP TRỄ ở sự cố đầu tiên (gói khởi động sát trần). Mọi luật ở
 * `loi/dieu-phoi-su-co.ts` + `loi/duong-do-thi.ts`; chỗ này CHỈ dựng hình theo trạng thái đưa vào.
 *
 * Mỗi đội = một xe (xe tải nhỏ cho thợ / công nhân, xe tuần tra trắng - xanh cho CSGT / Công an xã) + MỘT người mặc áo phản
 * quang + HAI biển cảnh báo tam giác có đèn vàng nhấp. Đèn xoay trên nóc xe nhấp theo `denXoay` của lõi.
 */
import * as THREE from 'three';
import { chuanHoa } from '../loi/nhan-vat';
import { bienCanhBao, denXoay, laTuanTra, type PhaDoi } from '../loi/dieu-phoi-su-co';
import { dungNhanVat, type NhanVat } from './nhan-vat';

export interface PhuDoiDichVu {
  canh: THREE.Scene;
  caoMat: (x: number, z: number) => number;
}

/** Trạng thái vẽ của MỘT đội (do `tro-choi/su-co.ts` tính từ lõi + tuyến đường). */
export interface VeDoi {
  ma: string; nghe: string; pha: PhaDoi;
  /** Chỗ + hướng xe (hướng: mũi xe -Z). */ x: number; z: number; huong: number;
  /** Chỗ sự cố + hướng đường tại đó (để đặt biển hai đầu + người làm việc); `null` khi đang rảnh / về. */
  viec: { x: number; z: number; fx: number; fz: number; rong: number } | null;
  /** Tiến độ pha 0..1 (dùng cho hoạt cảnh xuống xe / lên xe). */ k: number;
}

const MAU_AO = { xe: '#f97316', canh: '#f8fafc', xanh: '#1d4ed8', xam: '#374151', kinh: '#93c5fd' };

/** Xe tải nhỏ của thợ / công nhân (cam) hoặc xe tuần tra (trắng, sọc xanh). Mũi xe -Z. */
const dungXe = (tuan: boolean): THREE.Group => {
  const g = new THREE.Group();
  const than = new THREE.MeshLambertMaterial({ color: tuan ? MAU_AO.canh : MAU_AO.xe });
  const xam = new THREE.MeshLambertMaterial({ color: MAU_AO.xam });
  const kinh = new THREE.MeshLambertMaterial({ color: MAU_AO.kinh });
  const hop = (w: number, h: number, dd: number, x: number, y: number, z: number, m: THREE.Material) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), m);
    o.position.set(x, y, z); o.castShadow = true; g.add(o);
    return o;
  };
  if (tuan) {
    hop(1.75, 0.7, 4.2, 0, 0.75, 0, than);
    hop(1.6, 0.55, 1.9, 0, 1.35, 0.1, than);
    hop(1.5, 0.45, 0.06, 0, 1.38, -0.86, kinh);
    hop(1.78, 0.22, 1.2, 0, 0.8, 0, new THREE.MeshLambertMaterial({ color: MAU_AO.xanh }));
  } else {
    hop(1.7, 1.3, 1.5, 0, 1.15, -1.4, than);
    hop(1.5, 0.5, 0.05, 0, 1.45, -2.16, kinh);
    hop(1.8, 0.35, 3, 0, 0.75, 0.6, xam);
    hop(1.8, 0.5, 0.06, 0, 1.15, 2.08, than);
  }
  for (const [x, z] of [[-0.82, -1.3], [0.82, -1.3], [-0.82, 1.2], [0.82, 1.2]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12).rotateZ(Math.PI / 2), xam);
    b.position.set(x, 0.36, z); g.add(b);
  }
  g.visible = false;
  return g;
};

/** Đèn xoay trên nóc: hai nửa (vàng cho xe công trình, đỏ - xanh cho xe tuần tra) - đổi độ sáng qua `material.color`. */
const dungDenXoay = (tuan: boolean): THREE.Mesh => {
  const m = new THREE.MeshBasicMaterial({ color: tuan ? '#ef4444' : '#facc15' });
  const o = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.22), m);
  o.position.set(0, tuan ? 1.68 : 1.92, tuan ? 0.1 : -1.4);
  return o;
};

/** Biển cảnh báo tam giác + đèn vàng nhấp trên đỉnh. */
const dungBien = (): THREE.Group => {
  const g = new THREE.Group();
  const vang = new THREE.MeshLambertMaterial({ color: '#facc15' });
  const tam = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.86, 3), vang);
  tam.position.set(0, 0.62, 0);
  tam.rotation.y = Math.PI;
  g.add(tam);
  const chan = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.06), new THREE.MeshLambertMaterial({ color: '#4b5563' }));
  chan.position.set(0, 0.09, 0);
  g.add(chan);
  const den = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#fde047' }));
  den.position.set(0, 1.12, 0);
  den.name = 'den';
  g.add(den);
  g.visible = false;
  return g;
};

export const dungDoiDichVu = (p: PhuDoiDichVu) => {
  const nhom = new THREE.Group();
  p.canh.add(nhom);
  /** Bể dựng SẴN theo mã đội (tối đa 7 nghề) - không cấp phát trong vòng lặp khung. */
  const be = new Map<string, { xe: THREE.Group; den: THREE.Mesh; nguoi: NhanVat; bien: [THREE.Group, THREE.Group]; pha: number }>();
  const lay = (ma: string, nghe: string) => {
    const co = be.get(ma);
    if (co) return co;
    const tuan = laTuanTra(nghe);
    const xe = dungXe(tuan);
    const den = dungDenXoay(tuan);
    xe.add(den);
    const nguoi = dungNhanVat(chuanHoa({ gioiTinh: 'nam', trangPhuc: 'trekking', mauAo: 4, mu: 'luoi-trai' }));
    nguoi.nhom.visible = false;
    const bien: [THREE.Group, THREE.Group] = [dungBien(), dungBien()];
    nhom.add(xe, nguoi.nhom, bien[0], bien[1]);
    const o = { xe, den, nguoi, bien, pha: 0 };
    be.set(ma, o);
    return o;
  };
  const mauDen = new THREE.Color();
  return {
    nhom,
    /** Mỗi khung: `ds` = trạng thái vẽ của các đội ĐANG hiện; đội không có trong `ds` bị ẩn. `bay` = đồng hồ chung (giây). */
    capNhat(ds: readonly VeDoi[], bay: number, dt: number) {
      const con = new Set(ds.map((v) => v.ma));
      for (const [ma, o] of be) {
        if (con.has(ma)) continue;
        o.xe.visible = false; o.nguoi.nhom.visible = false; o.bien[0].visible = false; o.bien[1].visible = false;
      }
      for (const v of ds) {
        const o = lay(v.ma, v.nghe);
        o.xe.visible = v.pha !== 'ranh' || laTuanTra(v.nghe);
        if (o.xe.visible) { o.xe.position.set(v.x, p.caoMat(v.x, v.z), v.z); o.xe.rotation.y = v.huong; }
        // Đèn xoay: nhấp sáng / tối bằng màu (không thêm đèn thật - ngân sách lượt vẽ).
        const s = denXoay(v.pha, bay);
        const goc = laTuanTra(v.nghe) ? [0.94, 0.26, 0.26] : [0.98, 0.8, 0.08];
        mauDen.setRGB(goc[0] * (0.25 + s * 0.75), goc[1] * (0.25 + s * 0.75), goc[2] * (0.25 + s * 0.75));
        (o.den.material as THREE.MeshBasicMaterial).color.copy(mauDen);
        // Biển + đèn cảnh báo HAI ĐẦU đoạn (chỉ khi đã tới nơi).
        const hienBien = v.viec !== null && (v.pha === 'dat-bien' || v.pha === 'sua' || v.pha === 'don');
        if (hienBien && v.viec) {
          const bs = bienCanhBao(v.viec.x, v.viec.z, v.viec.fx, v.viec.fz, v.viec.rong);
          bs.forEach((b, i) => {
            const g = o.bien[i];
            g.visible = v.pha === 'dat-bien' ? v.k > i * 0.5 : true;
            g.position.set(b.x, p.caoMat(b.x, b.z), b.z);
            g.rotation.y = b.huong;
            const den = g.getObjectByName('den') as THREE.Mesh | undefined;
            if (den) (den.material as THREE.MeshBasicMaterial).color.setRGB(1, 0.85, 0.2 + 0.6 * (bay * 1.6 % 1 < 0.5 ? 1 : 0));
          });
        } else { o.bien[0].visible = false; o.bien[1].visible = false; }
        // Người: xuống xe đi tới chỗ sự cố, cúi làm việc, rồi về xe.
        const raNguoi = v.viec !== null && (v.pha === 'dat-bien' || v.pha === 'sua' || v.pha === 'don');
        o.nguoi.nhom.visible = raNguoi;
        if (raNguoi && v.viec) {
          const f = v.pha === 'dat-bien' ? v.k : v.pha === 'don' ? 1 - v.k : 1;
          const [bx, bz] = [v.viec.x + (v.x - v.viec.x) * 0.3, v.viec.z + (v.z - v.viec.z) * 0.3];
          const x = v.x + (bx - v.x) * f;
          const z = v.z + (bz - v.z) * f;
          o.nguoi.nhom.position.set(x, p.caoMat(x, z), z);
          o.nguoi.nhom.rotation.y = Math.atan2(-(bx - v.x), -(bz - v.z));
          o.pha += dt * 8;
          const di = v.pha !== 'sua';
          o.nguoi.hoatAnh(o.pha, di ? 0.6 : 0.25, false);
          o.nguoi.nhom.rotation.x = di ? 0 : -0.35 - 0.15 * Math.sin(o.pha * 0.6);
        }
      }
    },
    soDo: () => [...be.keys()],
  };
};
export type LopDoiDichVu = ReturnType<typeof dungDoiDichVu>;
