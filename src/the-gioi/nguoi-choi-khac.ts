/**
 * NGƯỜI CHƠI KHÁC trong cảnh (đợt 3 ngày 14/10/2026, Phase 16; làm lại đợt 5 P4): BẢNG TÊN nổi trên đầu, BONG BÓNG câu mẫu 4 giây.
 *
 * Đợt 5 P4 - người chơi gặp nhau thấy ĐÚNG nhân vật đối phương đã tạo: mỗi người hai mức chi tiết như người qua lại -
 *  - MÔ HÌNH THẬT (khung xương, áo / quần / giày / tóc / khuôn mặt theo mã nhân vật v2 họ gửi qua phòng) cho `nganSach().so` người
 *    GẦN NHẤT trong `nganSach().tam` mét (Cao: 12 người / 150 m, Vừa: 6 / 90 m, Thấp: 0);
 *  - hình khối (rẻ) cho phần còn lại / máy chưa nạp mô hình.
 * Đang lái xe thì ngồi trên chính loại xe đó (mô hình xe thật nếu có), tay chân bám mốc yên / tay lái.
 * MP1 (16/11/2026): xe người khác có ĐÈN (tắt / cos / pha, đèn hậu khi phanh) theo gói đồng bộ; họ bóp còi trong `TAM_COI` m thì máy
 * này nghe tiếng còi đúng loại xe (`khiCoi`).
 * Tên vẽ bằng canvas (đã lọc ở máy chủ, đặt bằng `fillText`, không HTML). Đợt 9 Q2 (Z21): bảng tên bám XƯƠNG ĐẦU (nằm, ngồi, bò,
 * lái đều đúng trên đầu) và to dần theo khoảng cách tới camera (`loi/nhan-ten.ts`).
 */
import * as THREE from 'three';
import { chuanHoa, type CauHinhNhanVat } from '../loi/nhan-vat';
import { docMaChiaSe } from '../loi/nhan-vat-v2';
import { CAC_LOAI_XE, coBanDap, laHaiBanh, mauXeNguoiChoi, type LoaiXe } from '../loi/phuong-tien';
import { ganDenXe, type DenXe } from './den-xe';
import type { TrangThaiNv } from '../loi/nhan-vat-that';
import { dungNhanVat, type NhanVat } from './nhan-vat';
import type { NhanVatThat, TuTheNgoi } from './mo-hinh';
import type { BoXe } from './mo-hinh-xe';
import type { NguoiKhac } from '../giao-dien/nhieu-nguoi';
import { giaiGiayBong, giaiMaBong, hinhBong, thoiGianBong } from '../loi/bong-bong';
import { boBongBong, datHinhBong, veBongBong } from './bong-bong';
import { caoTen, coTen } from '../loi/nhan-ten';
import { laXe, maChuXe, viTriGhe } from '../loi/di-cung';

const nhanChu = (chu: string, nen: string, co = 34): THREE.Sprite => {
  const c = document.createElement('canvas');
  const b = c.getContext('2d') as CanvasRenderingContext2D;
  b.font = `600 ${co}px system-ui, sans-serif`;
  const w = Math.min(1024, Math.ceil(b.measureText(chu).width) + 32);
  c.width = w; c.height = co + 22;
  b.font = `600 ${co}px system-ui, sans-serif`;
  // Đợt 5 P6: nhãn có VIỀN sáng + bóng đổ (đọc được trên nền trời sáng lẫn nền tối).
  c.width = w + 8; c.height = co + 30;
  b.font = `600 ${co}px system-ui, sans-serif`;
  b.shadowColor = 'rgba(0,0,0,0.45)'; b.shadowBlur = 6; b.shadowOffsetY = 2;
  b.fillStyle = nen;
  b.beginPath(); b.roundRect(4, 3, w, co + 22, 12); b.fill();
  b.shadowColor = 'transparent';
  b.lineWidth = 2.5; b.strokeStyle = 'rgba(255,255,255,0.85)'; b.stroke();
  b.fillStyle = '#fff'; b.textBaseline = 'middle'; b.textAlign = 'center';
  b.fillText(chu, w / 2 + 4, 3 + (co + 22) / 2 + 1);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true }));
  s.scale.set((w / c.height) * 0.32, 0.32, 1);
  s.renderOrder = 5;
  return s;
};
const boSprite = (s: THREE.Sprite) => { s.material.map?.dispose(); s.material.dispose(); };

/** Hồ sơ dựng hình: mã nhân vật v2 nếu có và hợp lệ, không thì cấu hình v1 đã lọc ở máy chủ. THUẦN. */
export const hoSoNguoiKhac = (k: Pick<NguoiKhac, 'hinh' | 'maNv'>): CauHinhNhanVat => (k.maNv ? docMaChiaSe(k.maNv) : null) ?? chuanHoa(k.hinh);

/** Trạng thái hoạt ảnh từ tin vị trí (`tt`, `pt`). THUẦN. */
export const trangThaiNguoiKhac = (tt: string, pt: string): TrangThaiNv =>
  ((CAC_LOAI_XE as string[]).includes(pt) || maChuXe(pt) !== null ? 'ngoi' : tt === 'chay' || tt === 'chay-bo' ? 'chay' : tt === 'di' ? 'di' : tt === 'boi' ? 'boi' : 'dung');

export interface TuyChonNguoiKhac {
  taoThat?: (c: CauHinhNhanVat) => NhanVatThat | null;
  boXe?: BoXe | null;
  /** Ngân sách mô hình thật theo mức đồ họa (đọc mỗi khung - đổi mức là có hiệu lực ngay). */
  nganSach: () => { so: number; tam: number };
  /** Sau khi dựng mô hình thật / xe (đánh dấu đổ bóng...). */
  khiDung?: (o: THREE.Object3D) => void;
  /** MP1: người gần đang bóp còi (gọi mỗi khung khi còn bóp) - loại tiếng còi theo xe. */
  khiCoi?: (loai: 'chuong' | 'xe-may' | 'o-to') => void;
}
/** MP1: tầm nghe còi của người chơi khác (m). */
export const TAM_COI = 60;
/** Loại tiếng còi theo xe (cùng luật với còi của chính mình ở vòng lặp). THUẦN. */
export const loaiCoi = (loai: LoaiXe): 'chuong' | 'xe-may' | 'o-to' => (coBanDap(loai) ? 'chuong' : laHaiBanh(loai) ? 'xe-may' : 'o-to');

interface Ve {
  g: THREE.Group; khoi: NhanVat; that: NhanVatThat | null; hoSo: CauHinhNhanVat; doiHinh: number;
  xe: THREE.Group | null; xeLoai: LoaiXe | null; den: DenXe | null; ngoi: TuTheNgoi;
  ten: THREE.Sprite; tenChu: string; tenRong: number; cau: THREE.Sprite | null; cauLuc: number; cauSong: number; cauDau: number; pha: number; kc: number;
}

export const dungNguoiChoiKhac = (cauMau: () => string[], tc: TuyChonNguoiKhac = { nganSach: () => ({ so: 0, tam: 0 }) }) => {
  const nhom = new THREE.Group();
  nhom.name = 'nguoi-choi-khac';
  const ds = new Map<number, Ve>();
  const qXe = new THREE.Quaternion();
  const boThat = (v: Ve) => { if (!v.that) return; v.g.remove(v.that.nhom); v.that.huy(); v.that = null; };
  const boXe = (v: Ve) => {
    if (!v.xe) return;
    // Quầng đèn (SpriteMaterial riêng từng xe) - giải phóng cùng xe.
    v.xe.getObjectByName('den-xe')?.traverse((o) => { if (o instanceof THREE.Sprite) o.material.dispose(); });
    v.g.remove(v.xe); v.xe = null; v.xeLoai = null; v.den = null;
  };
  const huy = (v: Ve) => { boThat(v); boXe(v); v.khoi.huy(); boSprite(v.ten); if (v.cau) boBongBong(v.cau); nhom.remove(v.g); };
  const mocTg = (xe: THREE.Group, m: THREE.Vector3) => xe.localToWorld(m.clone());
  const vDau = new THREE.Vector3();
  return {
    nhom,
    /** `cam` = vị trí camera (đợt 9 Q2): bảng tên to dần theo khoảng cách tới camera. */
    /** `chuXe` (đợt 9 Q5, Z20): tìm chủ xe theo mã - người đang đi cùng (`pt = cung-<mã>`) ngồi ở ghế khách xe đó. */
    capNhat(dt: number, khac: Map<number, NguoiKhac>, caoMat: (x: number, z: number) => number, toi?: { x: number; z: number }, cam?: THREE.Vector3,
      chuXe?: (id: number) => { x: number; z: number; h: number; pt: string } | null) {
      for (const [id, v] of ds) if (!khac.has(id)) { huy(v); ds.delete(id); }
      for (const k of khac.values()) {
        if (Number.isNaN(k.x)) continue;
        let v = ds.get(k.id);
        // Người đó vừa đổi nhân vật: dựng lại từ đầu.
        if (v && (k.doiHinh ?? 0) !== v.doiHinh) { huy(v); ds.delete(k.id); v = undefined; }
        if (!v) {
          const hoSo = hoSoNguoiKhac(k);
          const khoi = dungNhanVat(hoSo);
          const g = new THREE.Group();
          g.add(khoi.nhom);
          const ten = nhanChu(k.ten, 'rgba(15,23,42,0.75)');
          ten.position.y = 2.15;
          g.add(ten);
          nhom.add(g);
          v = {
            g, khoi, that: null, hoSo, doiHinh: k.doiHinh ?? 0, xe: null, xeLoai: null, den: null, ten, tenChu: k.ten, tenRong: ten.scale.x, cau: null, cauLuc: 0, cauSong: 0, cauDau: 0, pha: 0, kc: Infinity,
            ngoi: { yen: new THREE.Vector3(), truoc: new THREE.Vector3(), trai: new THREE.Vector3(), len: new THREE.Vector3() },
          };
          ds.set(k.id, v);
        }
        if (v.tenChu !== k.ten) { v.g.remove(v.ten); boSprite(v.ten); v.ten = nhanChu(k.ten, 'rgba(15,23,42,0.75)'); v.tenRong = v.ten.scale.x; v.g.add(v.ten); v.tenChu = k.ten; }
        if (k.cau && k.cau.luc !== v.cauLuc) {
          if (v.cau) { v.g.remove(v.cau); boBongBong(v.cau); }
          const chu = cauMau()[k.cau.i] ?? '...';
          // Đợt 8 P1: bong bóng đúng kiểu / màu người nói đã chọn (máy cũ không gửi `b` -> kiểu mặc định).
          v.cau = veBongBong(chu, giaiMaBong(k.cau.b));
          v.g.add(v.cau);
          v.cauLuc = k.cau.luc;
          v.cauSong = thoiGianBong(chu, giaiGiayBong(k.cau.b));
          v.cauDau = Date.now();
        }
        if (v.cau) {
          const [mo, to] = hinhBong((Date.now() - v.cauDau) / 1000, v.cauSong);
          if (mo <= 0) { v.g.remove(v.cau); boBongBong(v.cau); v.cau = null; } else datHinhBong(v.cau, mo, to);
        }
        const chu = maChuXe(k.pt) !== null ? chuXe?.(maChuXe(k.pt)!) : null;
        if (chu && laXe(chu.pt)) {
          const g = viTriGhe(chu, chu.pt);
          v.g.position.set(g.x, caoMat(g.x, g.z) + g.y - 0.53 * v.hoSo.cao, g.z);
        } else v.g.position.set(k.x, caoMat(k.x, k.z), k.z);
        v.kc = toi ? Math.hypot(k.x - toi.x, k.z - toi.z) : 0;
      }
      // Mô hình thật cho người GẦN NHẤT trong ngân sách; mỗi khung dựng tối đa MỘT cái (nhân bản khung xương tốn vài mili giây).
      const { so, tam } = tc.nganSach();
      const theoKc = [...ds.entries()].sort((a, b) => a[1].kc - b[1].kc);
      let daDung = false;
      theoKc.forEach(([id, v], hang) => {
        const k = khac.get(id);
        if (!k) return;
        const duocThat = Boolean(tc.taoThat) && hang < so && v.kc < tam;
        // Trễ 20% ở mép tầm: người đứng ngay ranh không nhấp nháy giữa hai mức.
        if (v.that && (hang >= so + 1 || v.kc > tam * 1.2)) boThat(v);
        if (!v.that && duocThat && !daDung && tc.taoThat) { v.that = tc.taoThat(v.hoSo); if (v.that) { v.g.add(v.that.nhom); tc.khiDung?.(v.that.nhom); daDung = true; } }
        // Xe: chỉ khi đang lái VÀ có mô hình xe thật.
        const loai = (CAC_LOAI_XE as string[]).includes(k.pt) ? (k.pt as LoaiXe) : null;
        if (v.xeLoai !== loai) {
          boXe(v);
          const mau = loai ? tc.boXe?.[loai] : undefined;
          if (loai && mau) { v.xe = mau.tao(mauXeNguoiChoi(loai)); v.xeLoai = loai; v.g.add(v.xe); tc.khiDung?.(v.xe); v.den = ganDenXe(v.xe, laHaiBanh(loai)); }
        }
        // MP1: đèn + phanh + còi theo gói đồng bộ (máy khách cũ không gửi -> tắt).
        if (v.den) { const bat = (k.den ?? 0) > 0; v.den.dat(bat, Boolean(k.phanh)); v.den.choi(bat ? 0.5 : 0, k.den === 2); }
        if (k.coi && loai && v.kc < TAM_COI) tc.khiCoi?.(loaiCoi(loai));
        const tt = trangThaiNguoiKhac(k.tt, k.pt);
        const di = tt === 'di' || tt === 'chay';
        v.pha += dt * (tt === 'chay' ? 13 : 8.5) * (di ? 1 : 0);
        if (v.xe) v.xe.rotation.set(0, k.h, 0);
        v.khoi.nhom.visible = !v.that;
        if (v.that) {
          v.that.nhom.rotation.set(0, k.h, 0);
          v.that.nhom.position.set(0, 0, 0);
          let ngoi: TuTheNgoi | null = null;
          const moc = v.xe && v.xeLoai ? tc.boXe?.[v.xeLoai]?.moc : undefined;
          if (v.xe && moc?.yen) {
            v.g.updateMatrixWorld(true);
            v.xe.getWorldQuaternion(qXe);
            ngoi = v.ngoi;
            ngoi.yen.copy(mocTg(v.xe, moc.yen));
            ngoi.truoc.set(0, 0, -1).applyQuaternion(qXe); ngoi.trai.set(-1, 0, 0).applyQuaternion(qXe); ngoi.len?.set(0, 1, 0).applyQuaternion(qXe);
            ngoi.tay = moc['tay-trai'] && moc['tay-phai'] ? { trai: mocTg(v.xe, moc['tay-trai']), phai: mocTg(v.xe, moc['tay-phai']) } : undefined;
            ngoi.chan = moc['chan-trai'] && moc['chan-phai'] ? { trai: mocTg(v.xe, moc['chan-trai']), phai: mocTg(v.xe, moc['chan-phai']) } : undefined;
          }
          v.that.capNhat(dt, tt, ngoi);
        } else {
          v.khoi.nhom.rotation.y = k.h;
          v.khoi.ngoiXe(k.pt !== 'di-bo');
          v.khoi.hoatAnh(v.pha, di ? 0.6 : 0, k.tt === 'boi');
        }
        // Bảng tên + bong bóng: SAU khi đã đặt tư thế khung này (xương đầu đúng chỗ). Đầu lệch ngang (nằm, bò) thì tên theo ngang.
        const coDau = Boolean(v.that && v.that.viTriDau(vDau));
        v.ten.position.set(coDau ? vDau.x - v.g.position.x : 0, caoTen(coDau ? vDau.y : null, v.g.position.y, v.hoSo.cao, Boolean(v.xe)), coDau ? vDau.z - v.g.position.z : 0);
        const co = coTen(cam ? cam.distanceTo(v.g.position) : 0);
        v.ten.scale.set(v.tenRong * co, 0.32 * co, 1);
        if (v.cau) v.cau.position.set(v.ten.position.x, v.ten.position.y + 0.22 * co, v.ten.position.z);
      });
    },
    so: () => ds.size,
    /** Số đo cho phép thử: bao nhiêu người đang là mô hình thật. */
    soThat: () => [...ds.values()].filter((v) => v.that).length,
  };
};
