/**
 * VẬT BỊ TÔNG + TỔ CÔNG NHÂN (đợt 9 Q6, Z24) - lớp three.js, NẠP TRỄ ở cú tông đầu tiên (gói khởi động sát trần). Logic ở
 * `loi/pha-huy.ts`: mỗi vật là (mã, lúc bị tông, vận tốc va) -> tư thế tại mọi thời điểm; máy nhận tin `do-vat` vẽ y như máy tông.
 * Tổ công nhân: xe tải nhỏ màu cam (khối hộp) chạy tới đỗ cạnh vật, một người mặc áo phản quang bước xuống tới chỗ vật, cúi làm
 * việc, vật đứng lại như cũ, người lên xe, xe đi. Bể 3 tổ dựng sẵn (không cấp phát mỗi khung).
 */
import * as THREE from 'three';
import { chuanHoa } from '../loi/nhan-vat';
import { daDungLai, gocCong, lichDungLai, loaiCuaMa, xeCongNhan, type VatDo } from '../loi/pha-huy';
import { dungNhanVat, type NhanVat } from './nhan-vat';

export interface PhuThuocPhaHuy {
  canh: THREE.Scene;
  caoMat: (x: number, z: number) => number;
  thung: ReadonlyArray<{ x: number; z: number; huong: number }>;
  /**
   * VL1 (11/11/2026): thùng rác nay là VẬT ĐỘNG trong thế giới vật lý. `hatThung` hất nó bằng xung lực (cú tông), `dungThung` đặt
   * lại đứng thẳng đúng chỗ (công nhân dựng lại), `voThung` ẩn / hiện hình. Quỹ đạo gõ tay `datThung` của đợt 9 Q6 đã bỏ: xung lực
   * suy từ cùng một tin `do-vat` nên mọi máy hất giống nhau ở cùng thời điểm trò chơi; tư thế nằm cuối có thể lệch vài centimet
   * giữa các máy - thùng rác là vật trang trí, chấp nhận được, mà bù lại thùng dội thật vào tường / xe / thùng khác.
   */
  hatThung: (i: number, vx: number, vy: number, vz: number, quay: number) => void;
  dungThung: (i: number) => void;
  voThung: (i: number, vo: boolean) => void;
  datCong: (loai: 'den' | 'cot', i: number, goc: number, ux: number, uz: number) => void;
  /** Vị trí chân + hướng của cột. */
  cot: (loai: 'den' | 'cot', i: number) => { x: number; z: number; huong: number } | null;
  tatVatCan: (ma: string, co: boolean) => void;
  manhVo: (x: number, y: number, z: number, hx: number, hz: number, toc: number) => void;
}

const dungXeTai = (): THREE.Group => {
  const g = new THREE.Group();
  const cam = new THREE.MeshLambertMaterial({ color: '#f97316' });
  const xam = new THREE.MeshLambertMaterial({ color: '#374151' });
  const kinh = new THREE.MeshLambertMaterial({ color: '#93c5fd' });
  const hop = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); };
  hop(1.7, 1.3, 1.5, 0, 1.15, -1.4, cam); // cabin (mũi xe -Z)
  hop(1.5, 0.5, 0.05, 0, 1.45, -2.16, kinh);
  hop(1.8, 0.35, 3, 0, 0.75, 0.6, xam); // thùng
  hop(1.8, 0.5, 0.06, 0, 1.15, 2.08, cam);
  for (const [x, z] of [[-0.85, -1.4], [0.85, -1.4], [-0.85, 1.2], [0.85, 1.2]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 12).rotateZ(Math.PI / 2), xam);
    b.position.set(x, 0.38, z); g.add(b);
  }
  // Đèn xoay trên nóc (vàng) - dấu hiệu xe công trình.
  hop(0.3, 0.15, 0.3, 0, 1.88, -1.4, new THREE.MeshBasicMaterial({ color: '#facc15' }));
  g.visible = false;
  return g;
};

export const dungPhaHuy = (d: PhuThuocPhaHuy) => {
  const ds = new Map<string, VatDo & { i: number; gocCuoi: number; to: number; daDung: boolean }>();
  const to = Array.from({ length: 3 }, () => {
    const xe = dungXeTai();
    const nguoi: NhanVat = dungNhanVat(chuanHoa({ gioiTinh: 'nam', trangPhuc: 'trekking', mauAo: 4, mu: 'luoi-trai' }));
    nguoi.nhom.visible = false;
    d.canh.add(xe, nguoi.nhom);
    return { xe, nguoi, ma: '' as string, pha: 0 };
  });
  const viTriVat = (v: VatDo & { i: number }) => {
    if (v.loai === 'thung') { const t = d.thung[v.i]; return t ? { x: t.x, z: t.z, huong: t.huong } : null; }
    return d.cot(v.loai, v.i);
  };
  return {
    /** Thêm một vật bị tông (của mình hoặc tin từ phòng). Trùng mã đang đổ thì bỏ. Trả `true` nếu mới. */
    them(v: VatDo): boolean {
      if (ds.has(v.ma)) return false;
      const i = Number(v.ma.split(':')[1]);
      if (!Number.isInteger(i) || loaiCuaMa(v.ma) !== v.loai) return false;
      const k = to.findIndex((x) => !x.ma);
      ds.set(v.ma, { ...v, i, gocCuoi: -1, to: k, daDung: false });
      if (k >= 0) to[k].ma = v.ma;
      d.tatVatCan(v.ma, true);
      if (v.kieu === 'vo') d.manhVo(v.x0, d.caoMat(v.x0, v.z0) + 0.5, v.z0, v.vx, v.vz, Math.hypot(v.vx, v.vz));
      // VL1 (b): thùng rác - hất bằng xung lực, thế giới vật lý lo phần văng / dội / lăn. Vỡ thì ẩn hình luôn.
      if (v.loai === 'thung') {
        const toc0 = Math.hypot(v.vx, v.vz) || 1;
        d.hatThung(i, v.vx * 0.9, 1.6 + toc0 * 0.12, v.vz * 0.9, (v.vx - v.vz) * 0.35);
        if (v.kieu === 'vo') d.voThung(i, true);
      }
      return true;
    },
    dangDo: (ma: string) => ds.has(ma),
    so: () => ds.size,
    /** Mỗi khung: `t` = đồng hồ chung (giây). */
    capNhat(t: number, dt: number) {
      for (const [ma, v] of ds) {
        const s = t - v.t0;
        const dung = daDungLai(s);
        const toc = Math.hypot(v.vx, v.vz) || 1;
        if (v.loai === 'thung') { if (dung && !v.daDung) { v.daDung = true; d.dungThung(v.i); d.voThung(v.i, false); } }
        else {
          const g = dung ? 0 : gocCong(v, s);
          // Chỉ báo lớp cột khi góc đổi đáng kể (mỗi lần báo là dựng lại tập cột đang hiện).
          if (Math.abs(g - v.gocCuoi) > 0.01) { d.datCong(v.loai, v.i, g, v.vx / toc, v.vz / toc); v.gocCuoi = g; }
        }
        // Tổ công nhân.
        const nhom = v.to >= 0 ? to[v.to] : null;
        const vt = viTriVat(v);
        if (nhom && vt) {
          const huongDuong = vt.huong + Math.PI / 2;
          const xe = xeCongNhan(vt, huongDuong, s);
          nhom.xe.visible = xe.hien;
          if (xe.hien) { nhom.xe.position.set(xe.x, d.caoMat(xe.x, xe.z), xe.z); nhom.xe.rotation.y = huongDuong; }
          const { pha, k } = lichDungLai(s);
          const ra = pha === 'xuong' || pha === 'lam' || pha === 'len';
          nhom.nguoi.nhom.visible = ra;
          if (ra) {
            // Xuống xe -> đi tới vật (pha `xuong`), đứng làm việc cạnh vật, quay về xe (pha `len`).
            const f = pha === 'xuong' ? k : pha === 'len' ? 1 - k : 1;
            const [ax, az] = [xe.x, xe.z];
            const [bx, bz] = [vt.x + (xe.x - vt.x) * 0.25, vt.z + (xe.z - vt.z) * 0.25];
            const [x, z] = [ax + (bx - ax) * f, az + (bz - az) * f];
            nhom.nguoi.nhom.position.set(x, d.caoMat(x, z), z);
            nhom.nguoi.nhom.rotation.y = Math.atan2(-(pha === 'len' ? ax - bx : bx - ax), -(pha === 'len' ? az - bz : bz - az));
            nhom.pha += dt * 8;
            const di = pha !== 'lam';
            nhom.nguoi.hoatAnh(nhom.pha, di ? 0.6 : 0.25, false);
            // Đang làm: cúi người lên xuống (sửa / dựng vật).
            nhom.nguoi.nhom.rotation.x = di ? 0 : -0.35 - 0.15 * Math.sin(nhom.pha * 0.6);
          }
        }
        if (lichDungLai(s).pha === 'xong') {
          if (v.loai === 'thung') { d.dungThung(v.i); d.voThung(v.i, false); } else d.datCong(v.loai, v.i, 0, 0, 1);
          d.tatVatCan(ma, false);
          if (nhom) { nhom.ma = ''; nhom.xe.visible = false; nhom.nguoi.nhom.visible = false; }
          ds.delete(ma);
        }
      }
    },
  };
};
export type LopPhaHuy = ReturnType<typeof dungPhaHuy>;
