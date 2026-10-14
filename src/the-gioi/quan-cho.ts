/**
 * QUÁN NƯỚC + CHỢ trong cảnh (đợt 3 ngày 14/10/2026, Phase 11).
 *  - Đồ vật (một lượt vẽ mỗi loại, `InstancedMesh`): bàn nhựa, ghế nhựa (đỏ / xanh), ly trên bàn, sạp hàng có mái bạt, trái cây chất
 *    đống trên sạp (xoài, cam, dưa hấu, chuối...).
 *  - Người (chỉ quanh người chơi trong `TAM_NGUOI` mét): người BÁN đứng sau sạp mời chào (quay về người đi tới gần), KHÁCH ngồi uống
 *    ở quán, người PHỤC VỤ bưng khay ra bàn, khách LỰA HÀNG trước sạp; KHÁCH ĐẾN từ xe máy ghé quán (`ghe`): đi bộ tới ghế, ngồi, về xe.
 *  Người dựng bằng mô hình thật (`taoThat`) cho vài người gần nhất, còn lại hình khối.
 */
import * as THREE from 'three';
import { banGheQuan, lichKhach, lichPhucVu, sapCho, type Ghe } from '../loi/quan-cho';
import { chuanHoa, muTuDong, trangPhucTuDong, type CauHinhNhanVat } from '../loi/nhan-vat';
import { dungNhanVat, type NhanVat } from './nhan-vat';
import type { TuTheNgoi } from './mo-hinh';
import type { TrangThaiNv } from '../loi/nhan-vat-that';

export const TAM_NGUOI = 70;
interface Hinh { nhom: THREE.Group; capNhat: (dt: number, tt: TrangThaiNv, ngoi?: TuTheNgoi | null) => void; huy: () => void }
type Vai = 'ban' | 'khach' | 'phuc-vu' | 'lua' | 'den';
interface Nguoi { vai: Vai; c: CauHinhNhanVat; goc: THREE.Group; khoi: NhanVat | null; that: Hinh | null; ghe?: Ghe; ban?: { x: number; z: number }; cua?: { x: number; z: number }; sap?: Ghe; den?: { xe: { x: number; z: number }; t: number }; kc: number }

const bam = (a: number, b: number) => { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const cauHinh = (a: number, b: number): CauHinhNhanVat => {
  const h = (n: number) => bam(a * 31 + n, b);
  const tp = trangPhucTuDong(h(7));
  return chuanHoa({ gioiTinh: h(1) < 0.5 ? 'nam' : 'nu', dang: 'vua', cao: 1.52 + h(3) * 0.28, da: Math.floor(h(4) * 4), toc: ['ngan', 'dai', 'bui', 'duoi-ngua'][Math.floor(h(5) * 4)], mauToc: Math.floor(h(6) * 3), trangPhuc: tp, mauAo: Math.floor(h(8) * 8), mu: muTuDong(tp, h(9)) });
};

export const dungQuanCho = (
  quan: Array<{ x: number; z: number; huong: number; sau: number }>, cho: Array<{ x: number; z: number }>,
  caoMat: (x: number, z: number) => number, taoThat?: (c: CauHinhNhanVat) => Hinh | null,
) => {
  const nhom = new THREE.Group();
  nhom.name = 'quan-cho';
  const qs = quan.map(banGheQuan);
  const ss = cho.flatMap((c) => sapCho(c));
  const ban = qs.flatMap((q) => q.ban);
  const ghe = qs.flatMap((q) => q.ghe);
  const inst = (g: THREE.BufferGeometry, mau: string | null, so: number) => {
    const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(mau ? { color: mau } : {}), Math.max(1, so));
    m.count = so; m.castShadow = true; m.receiveShadow = true; nhom.add(m); return m;
  };
  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  const len = new THREE.Vector3(0, 1, 0);
  const dat = (m: THREE.InstancedMesh, i: number, x: number, z: number, h = 0, dy = 0, co = one) => { q.setFromAxisAngle(len, h); m.setMatrixAt(i, mt.compose(p.set(x, caoMat(x, z) + dy, z), q, co)); };
  // Bàn nhựa vuông 0,7 m cao 0,7 m (mặt + chân gộp); ghế đẩu nhựa cao 0,42 m.
  const hBan = new THREE.BoxGeometry(0.7, 0.04, 0.7).translate(0, 0.7, 0);
  const lBan = inst(hBan, '#e9e4d8', ban.length);
  const lChanBan = inst(new THREE.CylinderGeometry(0.06, 0.1, 0.68, 8).translate(0, 0.34, 0), '#d8d1c2', ban.length);
  const hGhe = new THREE.CylinderGeometry(0.17, 0.14, 0.42, 10).translate(0, 0.21, 0);
  const lGhe = inst(hGhe, null, ghe.length);
  ban.forEach((b, i) => { dat(lBan, i, b.x, b.z); dat(lChanBan, i, b.x, b.z); });
  const c = new THREE.Color();
  ghe.forEach((g, i) => { dat(lGhe, i, g.x, g.z, g.huong); lGhe.setColorAt(i, c.set(i % 3 ? '#c62828' : '#1565c0')); });
  // Ly cà phê / nước trên bàn (2 ly mỗi bàn).
  const lLy = inst(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 8).translate(0, 0.77, 0), '#d7c9a7', ban.length * 2);
  ban.forEach((b, i) => { dat(lLy, i * 2, b.x + 0.14, b.z + 0.1); dat(lLy, i * 2 + 1, b.x - 0.12, b.z - 0.15); });
  // Sạp: mặt sạp gỗ + bốn cột + mái bạt dốc; trái cây chất đống (khối cầu nhỏ, màu theo loại).
  const lSap = inst(new THREE.BoxGeometry(2.2, 0.08, 1.2).translate(0, 0.8, 0), '#8d6e4a', ss.length);
  const lCot = inst(new THREE.BoxGeometry(0.06, 2.2, 0.06).translate(0, 1.1, 0), '#4e4e4e', ss.length * 4);
  const lMai = inst(new THREE.BoxGeometry(2.5, 0.03, 1.6).rotateX(0.18).translate(0, 2.25, 0), null, ss.length);
  const traiCay = ['#f2c12e', '#f57c00', '#2e7d32', '#fdd835', '#c62828', '#8bc34a'];
  const SO_TRAI = 26;
  const lTrai = inst(new THREE.IcosahedronGeometry(0.075, 1), null, ss.length * SO_TRAI);
  ss.forEach((s, i) => {
    dat(lSap, i, s.x, s.z, s.huong);
    const [rx, rz] = [Math.cos(s.huong), -Math.sin(s.huong)];
    const [fx, fz] = [-Math.sin(s.huong), -Math.cos(s.huong)];
    [[-1.05, -0.55], [1.05, -0.55], [-1.05, 0.55], [1.05, 0.55]].forEach(([a, b], k) => dat(lCot, i * 4 + k, s.x + rx * a + fx * b, s.z + rz * a + fz * b, s.huong));
    dat(lMai, i, s.x, s.z, s.huong);
    lMai.setColorAt(i, c.set(i % 2 ? '#1e88e5' : '#e53935'));
    const mauTrai = traiCay[i % traiCay.length];
    for (let k = 0; k < SO_TRAI; k += 1) {
      // Đống hình chóp: lớp dưới rộng, lên trên hẹp dần.
      const tang = k < 14 ? 0 : k < 22 ? 1 : 2;
      const ox = (bam(i, k) - 0.5) * (0.9 - tang * 0.3) + (k % 2 ? -0.5 : 0.5);
      const oz = (bam(k, i) - 0.5) * (0.6 - tang * 0.2);
      dat(lTrai, i * SO_TRAI + k, s.x + rx * ox + fx * oz, s.z + rz * ox + fz * oz, 0, 0.9 + tang * 0.11);
      lTrai.setColorAt(i * SO_TRAI + k, c.set(mauTrai).offsetHSL(0, 0, (bam(k, i + 5) - 0.5) * 0.12));
    }
  });
  for (const m of [lGhe, lMai, lTrai]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  // Người: bán (mỗi sạp 1), khách (3/8 ghế mỗi quán), phục vụ (mỗi quán 1), lựa hàng (mỗi sạp chẵn 1).
  const nguoi: Nguoi[] = [];
  const them = (vai: Vai, a: number, b: number, them_: Partial<Nguoi>) => { const goc = new THREE.Group(); nhom.add(goc); nguoi.push({ vai, c: cauHinh(a, b), goc, khoi: null, that: null, kc: Infinity, ...them_ }); };
  ss.forEach((s, i) => {
    const [fx, fz] = [-Math.sin(s.huong), -Math.cos(s.huong)];
    them('ban', i, 1, { sap: { x: s.x - fx * 1.0, z: s.z - fz * 1.0, huong: s.huong } });
    if (i % 2 === 0) them('lua', i, 2, { sap: { x: s.x + fx * 1.1, z: s.z + fz * 1.1, huong: s.huong + Math.PI } });
  });
  qs.forEach((qq, i) => {
    qq.ghe.forEach((g, k) => { if (bam(i, k) < 0.38) them('khach', i * 10 + k, 3, { ghe: g }); });
    them('phuc-vu', i, 4, { cua: qq.cua, ban: qq.ban[0] });
  });
  const den: Nguoi[] = [];
  let soThat = 0;
  const tuThe: TuTheNgoi = { yen: new THREE.Vector3(), truoc: new THREE.Vector3(), trai: new THREE.Vector3(), len: new THREE.Vector3(0, 1, 0) };
  const datNguoi = (n: Nguoi, x: number, z: number, huong: number, tt: TrangThaiNv, dt: number, ngoi: boolean, maxThat: number, tam: THREE.Vector3) => {
    n.kc = Math.hypot(x - tam.x, z - tam.z);
    const hien = n.kc < TAM_NGUOI;
    n.goc.visible = hien;
    if (!hien) { if (n.that) { n.goc.remove(n.that.nhom); n.that.huy(); n.that = null; soThat -= 1; } return; }
    if (!n.that && taoThat && n.kc < 35 && soThat < maxThat) { n.that = taoThat(n.c); if (n.that) { n.goc.add(n.that.nhom); soThat += 1; } }
    if (!n.that && !n.khoi) { n.khoi = dungNhanVat(n.c); n.goc.add(n.khoi.nhom); }
    if (n.khoi) n.khoi.nhom.visible = !n.that;
    const y = caoMat(x, z);
    n.goc.position.set(x, y, z);
    n.goc.rotation.y = huong + Math.PI;
    if (n.that) {
      if (ngoi) {
        // Xương chậu đặt lên mặt ghế đẩu (0,42 m), quay mặt vào bàn.
        tuThe.yen.set(x, y + 0.47, z);
        tuThe.truoc.set(Math.sin(huong), 0, Math.cos(huong));
        tuThe.trai.set(Math.cos(huong), 0, -Math.sin(huong));
        n.that.capNhat(dt, 'ngoi', tuThe);
      } else n.that.capNhat(dt, tt);
    } else if (n.khoi) {
      n.khoi.ngoiXe(ngoi);
      if (ngoi) n.goc.position.y = y + 0.47 - 0.86 * (n.c.cao / 1.7);
      n.khoi.hoatAnh(performance.now() / 1000 * 7, tt === 'di' ? 0.5 : 0, false);
    }
  };
  return {
    nhom,
    soNguoi: () => nguoi.length + den.length,
    /** Xe máy tự động ghé quán gần (x, z): một khách đến đi từ xe vào ghế trống gần nhất. Trả true nếu nhận. */
    ghe(x: number, z: number): boolean {
      let tot: Ghe | null = null;
      let kc = 30;
      for (const g of ghe) { const d = Math.hypot(g.x - x, g.z - z); if (d < kc && !nguoi.some((n) => n.ghe === g) && !den.some((n) => n.ghe === g)) { kc = d; tot = g; } }
      if (!tot) return false;
      const goc = new THREE.Group();
      nhom.add(goc);
      den.push({ vai: 'den', c: cauHinh(Math.floor(x), Math.floor(z)), goc, khoi: null, that: null, ghe: tot, den: { xe: { x, z }, t: 0 }, kc: Infinity });
      return true;
    },
    capNhat(dt: number, t: number, tam: THREE.Vector3, maxThat: number) {
      nhom.visible = maxThat >= 0;
      for (const n of nguoi) {
        if (n.vai === 'khach' && n.ghe) datNguoi(n, n.ghe.x, n.ghe.z, n.ghe.huong, 'ngoi', dt, true, maxThat, tam);
        else if (n.vai === 'phuc-vu' && n.cua && n.ban) { const l = lichPhucVu(t + n.c.cao * 10, n.cua, n.ban); datNguoi(n, l.x, l.z, l.huong, l.tt === 'di' ? 'di' : 'dung', dt, false, maxThat, tam); }
        else if (n.sap) {
          // Người bán: quay về người chơi khi tới gần (mời chào), không thì nhìn ra lối đi; luân phiên kể chuyện / vẫy tay.
          const gan = Math.hypot(tam.x - n.sap.x, tam.z - n.sap.z) < 7;
          const huong = gan ? Math.atan2(tam.x - n.sap.x, tam.z - n.sap.z) : n.sap.huong;
          const nhip = Math.floor((t + n.c.cao * 7) / 4) % 3;
          const tt: TrangThaiNv = n.vai === 'ban' ? (gan ? (nhip === 0 ? 'vay-tay' : 'ke-chuyen') : nhip === 2 ? 'ke-chuyen' : 'dung') : (nhip === 1 ? 'nhin-quanh' : 'dung');
          datNguoi(n, n.sap.x, n.sap.z, huong, tt, dt, false, maxThat, tam);
        }
      }
      for (let i = den.length - 1; i >= 0; i -= 1) {
        const n = den[i];
        if (!n.den || !n.ghe) continue;
        n.den.t += dt;
        const l = lichKhach(n.den.t, n.den.xe, n.ghe);
        if (l.tt === 'het') { if (n.that) { n.that.huy(); soThat -= 1; } nhom.remove(n.goc); den.splice(i, 1); continue; }
        datNguoi(n, l.x, l.z, l.huong, l.tt === 'ngoi' ? 'ngoi' : 'di', dt, l.tt === 'ngoi', maxThat, tam);
      }
    },
  };
};
