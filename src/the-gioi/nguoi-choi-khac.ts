/**
 * NGƯỜI CHƠI KHÁC trong cảnh (đợt 3 ngày 14/10/2026, Phase 16): mỗi người một hình nhân vật theo cấu hình họ gửi (hình khối - nhẹ),
 * BẢNG TÊN nổi trên đầu, BONG BÓNG câu mẫu 4 giây khi họ nói. Tên vẽ bằng canvas (đã lọc ở máy chủ, đặt bằng `fillText`, không HTML).
 */
import * as THREE from 'three';
import { chuanHoa } from '../loi/nhan-vat';
import { dungNhanVat, type NhanVat } from './nhan-vat';
import type { NguoiKhac } from '../giao-dien/nhieu-nguoi';

const nhanChu = (chu: string, nen: string, co = 34): THREE.Sprite => {
  const c = document.createElement('canvas');
  const b = c.getContext('2d') as CanvasRenderingContext2D;
  b.font = `600 ${co}px system-ui, sans-serif`;
  const w = Math.min(1024, Math.ceil(b.measureText(chu).width) + 32);
  c.width = w; c.height = co + 22;
  b.font = `600 ${co}px system-ui, sans-serif`;
  b.fillStyle = nen;
  b.beginPath(); b.roundRect(0, 0, w, c.height, 12); b.fill();
  b.fillStyle = '#fff'; b.textBaseline = 'middle'; b.textAlign = 'center';
  b.fillText(chu, w / 2, c.height / 2 + 1);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true }));
  s.scale.set((w / c.height) * 0.32, 0.32, 1);
  s.renderOrder = 5;
  return s;
};

export const dungNguoiChoiKhac = (cauMau: () => string[]) => {
  const nhom = new THREE.Group();
  nhom.name = 'nguoi-choi-khac';
  const ds = new Map<number, { g: THREE.Group; nv: NhanVat; ten: THREE.Sprite; tenChu: string; cau: THREE.Sprite | null; cauLuc: number; pha: number }>();
  return {
    nhom,
    capNhat(dt: number, khac: Map<number, NguoiKhac>, caoMat: (x: number, z: number) => number) {
      for (const [id, v] of ds) if (!khac.has(id)) { nhom.remove(v.g); v.nv.huy(); ds.delete(id); }
      for (const k of khac.values()) {
        if (Number.isNaN(k.x)) continue;
        let v = ds.get(k.id);
        if (!v) {
          const nv = dungNhanVat(chuanHoa(k.hinh));
          const g = new THREE.Group();
          g.add(nv.nhom);
          const ten = nhanChu(k.ten, 'rgba(15,23,42,0.75)');
          ten.position.y = 2.15;
          g.add(ten);
          nhom.add(g);
          v = { g, nv, ten, tenChu: k.ten, cau: null, cauLuc: 0, pha: 0 };
          ds.set(k.id, v);
        }
        if (v.tenChu !== k.ten) { v.g.remove(v.ten); v.ten = nhanChu(k.ten, 'rgba(15,23,42,0.75)'); v.ten.position.y = 2.15; v.g.add(v.ten); v.tenChu = k.ten; }
        if (k.cau && k.cau.luc !== v.cauLuc) {
          if (v.cau) v.g.remove(v.cau);
          const chu = cauMau()[k.cau.i] ?? '...';
          v.cau = nhanChu(chu, 'rgba(29,78,216,0.92)', 30);
          v.cau.position.y = 2.6;
          v.g.add(v.cau);
          v.cauLuc = k.cau.luc;
        }
        if (v.cau && Date.now() - v.cauLuc > 4000) { v.g.remove(v.cau); v.cau = null; }
        v.g.position.set(k.x, caoMat(k.x, k.z), k.z);
        v.g.rotation.y = k.h;
        const di = k.tt === 'di' || k.tt === 'chay' || k.tt === 'chay-bo';
        v.pha += dt * (k.tt === 'chay' ? 13 : 8.5) * (di ? 1 : 0);
        v.nv.ngoiXe(k.pt !== 'di-bo');
        v.nv.hoatAnh(v.pha, di ? 0.6 : 0, k.tt === 'boi');
      }
    },
    so: () => ds.size,
  };
};
