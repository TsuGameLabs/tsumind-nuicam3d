/**
 * XE CHẠY TRÊN ĐƯỜNG (mục 2.2; làm lại đợt 13/10/2026 Phase 5): xe tự động nhiều loại, màu ngẫu nhiên TẤT ĐỊNH, chạy qua lại trên
 * các tuyến đường lấy từ OpenStreetMap, đi bên PHẢI tim đường. Không vật lý, nhưng biết NHƯỜNG: gặp người đi bộ, xe khác hoặc
 * người chơi trong vùng phanh thì giảm tốc rồi dừng, hết vật cản thì chạy tiếp (`loi/giao-thong.ts`).
 * Mô hình thật từ `mo-hinh-xe.ts` (mọi bản sao chung hình học); không nạp được thì dùng hình khối tạm. Xe có người lái là hình khối
 * rẻ, chỉ hiện trong 90 m. Chỉ hiện xe trong tầm 700 m; chỉ xét nhường đường trong 350 m quanh người chơi.
 */
import * as THREE from 'three';
import { bam } from '../loi/cay';
import { TOC_XE, lechLan, type VatCan, type XeDangChay } from '../loi/giao-thong';
import { TOC_NGANG, taoTrangThaiNe } from '../loi/ne-vat-can';
import { OMEGA_HUONG_XE, buocTocNpc, buocXeNpc, giaTocIdm, huongDayCung, nhinTruoc, taoXeNpc, type DauVaoXeNpc, type XeNpc } from '../loi/lai-npc';
import { xoayMuot } from '../loi/huong-than';
import { SO_TONG_DA_TU_DONG, chuanHoa, muTuDong, trangPhucTuDong } from '../loi/nhan-vat';
import { KICH_XE_TD, laHaiBanh, laMayCongTrinh, loaiXeTheoDuong, mauXeTuDong, type LoaiXe, type LoaiXeTD } from '../loi/phuong-tien';
import { canMuBaoHiem } from '../loi/nhan-vat-that';
import { daiTuyen, diemTrenTuyen, quangQuaLai } from '../loi/tuyen-duong';
import type { Duong } from './duong-nha';
import { dongXe, type BoXe } from './mo-hinh-xe';
import { dungNhanVat, dungOTo, dungXe } from './nhan-vat';
import { ganDenXe, type DenXe } from './den-xe';

interface Xe {
  ma: number; diem: Array<[number, number]>; dai: number; rongDuong: number; loai: LoaiXeTD; hinh: THREE.Group; nguoiLai: THREE.Group | null;
  quang: number; toc: number; tocDeu: number; x: number; z: number; gan: boolean; dangDung: boolean;
  /** U4: trạng thái lái (né + tốc độ IDM + hướng lò xo), vật cản của chính xe (dùng lại), lệch làn đang trượt tới `lanGoc`. */
  npc: XeNpc; vatCan: VatCan; lanGoc: number; kLop: number;
  /** Đợt 9 Q7: giây còn đậu KIỂM TRA LỐP (người lái xuống ngồi xổm cạnh bánh trước) + lượt quãng đã xét. */
  dauLop: number; xetLop: number;
  /** Giây còn đậu GHÉ QUÁN (đợt 3 Phase 11) + quán vừa ghé (không ghé lại cho tới khi đi xa). */
  dauGhe: number; daGhe: number;
}

export interface LopXe {
  nhom: THREE.Group;
  soXe: number;
  /** `vatCanNgoai`: người đi bộ + người chơi. `nganSach`: số xe được chạy theo mức đồ họa. */
  capNhat: (dt: number, tam: THREE.Vector3, caoTai: (x: number, z: number) => number, vatCanNgoai: readonly VatCan[], nganSach: number) => void;
  /** Xe đang ở gần người chơi dưới dạng vật cản (cho xe của người chơi). */
  vatCan: () => VatCan[];
  /** Đợt 3 Phase 11: các điểm quán nước + hàm nhận khách (true = quán còn ghế, xe đậu lại 30 giây, người lái đi vào quán). */
  datGhe: (quan: Array<{ x: number; z: number }>, nhan: (x: number, z: number) => boolean) => void;
  /** Bật / tắt đèn của mọi xe (mọi xe tự động đều có người lái) - 18:00 tới 06:00. */
  datDen: (bat: boolean) => void;
  soDo: () => { hien: number; dangDung: number; loai: Record<string, number>; gan: Array<{ ma: number; x: number; z: number; fx: number; fz: number; h: number; toc: number; loai: string; pha: string }> };
  /** Đợt 8 P3: xe tự động vừa bấm còi (chờ vật cản lâu) - nơi gọi phát tiếng nếu ở gần. */
  khiCoi: (f: (x: number, z: number, loai: LoaiXeTD) => void) => void;
}

/** Đợt 9 Q7 (Z27): `ganRuong` = tuyến chạy qua ruộng (máy cày); mặt đường "Đang thi công" (`mat` bắt đầu bằng `thi-cong`) = máy công trình. */
export const dungXeCo = (duong: Duong[], boXe: BoXe = {}, toiDa = 30, ganRuong?: (x: number, z: number) => boolean): LopXe => {
  const nhom = new THREE.Group();
  nhom.name = 'xe-co';
  const denXe: DenXe[] = [];
  // Tuyến đủ rộng cho xe và đủ dài để thấy xe chạy; tuyến dài chở nhiều xe hơn (một xe mỗi ~700 m, tối đa ba).
  // Đường NGOÀI xã (`ngoaiXa`, đợt 4 Phase A6) chỉ là cảnh nền: không cho xe tự động chạy - không thì các tuyến dài dọc ranh giới
  // giành hết xe, trung tâm xã vắng xe (hồi quy đo bằng tools/thu/phase-5.mjs, sửa ở Phase R4).
  const tuyen = duong.filter((d) => d.rong >= 3 && d.diem.length >= 2 && !(d as { ngoaiXa?: boolean }).ngoaiXa).map((d) => ({ diem: d.diem, dai: daiTuyen(d.diem), rong: d.rong, cap: d.cap, mat: (d as { mat?: string }).mat }))
    .filter((t) => t.dai > 200).sort((a, b) => b.dai - a.dai);
  const xe: Xe[] = [];
  for (let luot = 0; luot < 3 && xe.length < toiDa; luot += 1) {
    for (let i = 0; i < tuyen.length && xe.length < toiDa; i += 1) {
      const t = tuyen[i];
      if (luot > 0 && t.dai < 700 * (luot + 1)) continue;
      const ma = xe.length;
      // Qua ruộng: 2 trong 3 điểm (1/4, giữa, 3/4 tuyến) cách tim đường 12 m có ruộng ở một bên.
      const quaRuong = Boolean(ganRuong) && [0.25, 0.5, 0.75].filter((f) => {
        const p = diemTrenTuyen(t.diem, t.dai * f);
        const [px, pz] = [-Math.cos(p.huong), Math.sin(p.huong)];
        return ganRuong!(p.x + px * 12, p.z + pz * 12) || ganRuong!(p.x - px * 12, p.z - pz * 12);
      }).length >= 2;
      const loai = loaiXeTheoDuong(bam(i, luot, 31), { rong: t.rong, cap: t.cap, ganRuong: quaRuong, thiCong: Boolean(t.mat?.startsWith('thi-cong')) });
      const mau = boXe[loai];
      const haiBanh = laHaiBanh(loai as LoaiXe);
      // Máy công trình sơn vàng cam công nghiệp; xe tải / xe ben / xe cẩu theo bảng màu xe tải.
      const mauSon = laMayCongTrinh(loai) || loai === 'can-cau' ? '#e0a21a' : loai === 'xe-tai' || loai === 'xe-ben' ? ['#1f4f8f', '#f1f1ee', '#2e7d32', '#b3261e'][Math.floor(bam(i, luot, 34) * 4) % 4] : mauXeTuDong(loai as LoaiXe, bam(i, luot, 34));
      const hinh = mau ? mau.tao(mauSon) : haiBanh ? dungXe(loai.startsWith('xe-may')) : dungOTo();
      hinh.visible = false;
      denXe.push(ganDenXe(hinh, haiBanh));
      // Người lái: hình khối ngồi sẵn (đặt tư thế MỘT lần), xương hông vào đúng mốc yên của xe.
      let nguoiLai: THREE.Group | null = null;
      const yen = mau?.moc.yen;
      if (yen) {
        const h = (n: number) => bam(ma, 77, n);
        const c = chuanHoa({
          gioiTinh: h(1) < 0.6 ? 'nam' : 'nu', dang: 'vua', cao: 1.56 + h(3) * 0.2, da: Math.floor(h(4) * SO_TONG_DA_TU_DONG),
          toc: h(5) < 0.6 ? 'ngan' : 'duoi-ngua', mauToc: 0, trangPhuc: trangPhucTuDong(h(7)), mauAo: Math.floor(h(8) * 8),
          // Người lái xe máy / xe đạp điện đội MŨ BẢO HIỂM (như người chơi tự đội khi lên xe); xe đạp, ô tô đội theo trang phục.
          mu: canMuBaoHiem(loai) ? 'bao-hiem' : muTuDong(trangPhucTuDong(h(7)), h(15)),
        });
        const nv = dungNhanVat(c);
        nv.ngoiXe(true);
        nv.hoatAnh(0, 0, false);
        nguoiLai = nv.nhom;
        nguoiLai.position.set(yen.x, yen.y - 0.84 * (c.cao / 1.7), yen.z + 0.04);
        hinh.add(nguoiLai);
      }
      nhom.add(hinh);
      xe.push({
        ma, diem: t.diem, dai: t.dai, rongDuong: t.rong, loai, hinh, nguoiLai, quang: bam(i, luot, 33) * t.dai * 2,
        tocDeu: TOC_XE[loai] * (0.85 + bam(i, luot, 32) * 0.3), toc: 0, npc: taoXeNpc(taoTrangThaiNe()), vatCan: { x: 0, z: 0, r: 1, ma, la: 'xe', vx: 0, vz: 0 },
        lanGoc: Number.NaN, kLop: 0, x: 0, z: 0, gan: false, dangDung: false, dauGhe: 0, daGhe: -1, dauLop: 0, xetLop: -1,
      });
    }
  }
  const dangGan: VatCan[] = [];
  const vatCanKhung: VatCan[] = [];
  const qTam = { s: 0, chieu: 1 as 1 | -1 };
  const pTam = { x: 0, z: 0, huong: 0 };
  const pNhin = { x: 0, z: 0, huong: 0 };
  const NE_GOC = taoTrangThaiNe();
  const veTam: XeDangChay = { x: 0, z: 0, fx: 0, fz: -1, rong: 1, dai: 1, toc: 0, ma: -1 };
  const dvTam: DauVaoXeNpc = { ve: veTam, vatCan: vatCanKhung, nua: 0, lech: 0, tocDeu: 0, huongCung: 0, dau: false };
  /** U4 - PURE PURSUIT: hướng dây cung từ xe tới điểm nhìn trước `nhinTruoc(toc)` mét trên tuyến (cùng độ lệch ngang). */
  const huongCung = (x: Xe, s: number, chieu: 1 | -1, fx: number, fz: number, lech: number): number => {
    const sK = Math.min(x.dai, Math.max(0, s + chieu * nhinTruoc(x.toc)));
    if (Math.abs(sK - s) < 0.5) return Math.atan2(-fx, -fz);
    const q = diemTrenTuyen(x.diem, sK, pNhin);
    const [gx, gz] = [-Math.sin(q.huong) * chieu, -Math.cos(q.huong) * chieu];
    return huongDayCung(x.x, x.z, q.x - gz * lech, q.z + gx * lech);
  };
  let quanGhe: Array<{ x: number; z: number }> = [];
  let nhanKhach: ((x: number, z: number) => boolean) | null = null;
  let khiCoi: ((x: number, z: number, loai: LoaiXeTD) => void) | null = null;
  return {
    nhom,
    soXe: xe.length,
    datGhe(q, nhan) { quanGhe = q; nhanKhach = nhan; },
    khiCoi(f) { khiCoi = f; },
    datDen(bat) { for (const d of denXe) d.dat(bat); },
    capNhat(dt, tam, caoTai, vatCanNgoai, nganSach) {
      // Vật cản của lượt này: người + người chơi + các xe đang ở gần (vị trí của khung hình trước - lệch một nhịp không đáng kể).
      // U4: mảng + đối tượng DÙNG LẠI (không cấp phát trong vòng lặp khung hình).
      vatCanKhung.length = 0;
      for (const v of vatCanNgoai) vatCanKhung.push(v);
      for (const v of dangGan) vatCanKhung.push(v);
      dangGan.length = 0;
      for (const x of xe) {
        if (x.ma >= nganSach) { x.hinh.visible = false; x.gan = false; x.npc.huong.x = Number.NaN; continue; }
        const { s, chieu } = quangQuaLai(x.quang, x.dai, qTam);
        const p = diemTrenTuyen(x.diem, s, pTam);
        // Hướng CHẠY (đơn vị) và bên phải của nó; xe lệch sang phải tim đường.
        const fx = -Math.sin(p.huong) * chieu;
        const fz = -Math.cos(p.huong) * chieu;
        // GHÉ QUÁN: xe máy (không phải xe đạp) đi ngang trước một quán, chưa ghé quán đó: 35% tấp vào lề đậu 30 giây, người lái đi
        // bộ vào quán ngồi uống (lớp `quan-cho.ts` lo người đi bộ), xong quay ra đi tiếp.
        if (x.gan && x.dauGhe <= 0 && nhanKhach && x.loai.startsWith('xe-may')) {
          const qi = quanGhe.findIndex((q) => Math.hypot(q.x - x.x, q.z - x.z) < 9);
          if (qi >= 0 && qi !== x.daGhe) {
            x.daGhe = qi;
            if (bam(x.ma, qi, 61) < 0.35 && nhanKhach(x.x, x.z)) x.dauGhe = 30;
          }
        }
        // ĐẬU KIỂM TRA LỐP (Z27): ô tô / xe tải chạy hết mỗi 400 m có 10% tấp lề 18 giây, người lái xuống ngồi xem bánh trước.
        const luotLop = Math.floor(x.quang / 400);
        if (x.gan && x.dauLop <= 0 && x.dauGhe <= 0 && luotLop !== x.xetLop && !laHaiBanh(x.loai as LoaiXe) && !laMayCongTrinh(x.loai)) {
          x.xetLop = luotLop;
          if (bam(x.ma, luotLop, 71) < 0.1) x.dauLop = 18;
        }
        const dauLe = x.dauGhe > 0 || x.dauLop > 0 || x.kLop > 0;
        const lanGoc = dauLe ? x.rongDuong / 2 - 0.55 - KICH_XE_TD[x.loai].rong / 2 + 0.4 : lechLan(x.rongDuong, laHaiBanh(x.loai as LoaiXe));
        // U4: tấp lề / ra làn cũng qua lò xo (trước đây nhảy ngang `lanGoc` trong một khung).
        x.lanGoc = Number.isFinite(x.lanGoc) ? x.lanGoc + Math.max(-TOC_NGANG * dt, Math.min(TOC_NGANG * dt, lanGoc - x.lanGoc)) : lanGoc;
        const ne = x.npc.ne;
        const lech = x.lanGoc + ne.lech;
        x.x = p.x - fz * lech;
        x.z = p.z + fx * lech;
        const kc = Math.hypot(x.x - tam.x, x.z - tam.z);
        x.gan = kc < 350;
        const kich = KICH_XE_TD[x.loai];
        if (x.gan) {
          // Đợt 8 P3 (R1): KHÔNG còn pha "lướt" bỏ qua va chạm - chờ, còi, lùi, lách (`loi/ne-vat-can.ts`). U4: + vùng trễ, tốc độ IDM có
          // giới hạn giật, hướng lò xo (`loi/lai-npc.ts`).
          veTam.x = x.x; veTam.z = x.z; veTam.fx = fx; veTam.fz = fz; veTam.rong = kich.rong; veTam.dai = kich.dai; veTam.toc = x.toc; veTam.ma = x.ma;
          dvTam.nua = x.rongDuong / 2 + 1.2; dvTam.lech = lech; dvTam.tocDeu = x.tocDeu; dvTam.dau = dauLe;
          dvTam.huongCung = huongCung(x, s, chieu, fx, fz, lech);
          if (buocXeNpc(x.npc, dvTam, dt) && khiCoi && kc < 60) khiCoi(x.x, x.z, x.loai);
          const vc = x.vatCan;
          vc.x = x.x; vc.z = x.z; vc.r = kich.dai * 0.42; vc.vx = fx * x.npc.toc.v; vc.vz = fz * x.npc.toc.v;
          dangGan.push(vc);
        } else {
          // Xa người chơi: không né, chạy đều (đặt lại trạng thái né TẠI CHỖ - không tạo đối tượng mới mỗi khung).
          Object.assign(ne, NE_GOC);
          buocTocNpc(x.npc.toc, giaTocIdm(x.npc.toc.v, x.tocDeu, null), dt, null);
          if (x.hinh.visible) { const d = huongCung(x, s, chieu, fx, fz, lech); x.npc.huong = Number.isFinite(x.npc.huong.x) ? xoayMuot(x.npc.huong, d, OMEGA_HUONG_XE, dt) : { x: d, v: 0 }; }
        }
        x.toc = x.npc.toc.v;
        if (x.dauGhe > 0) x.dauGhe -= dt;
        if (x.dauLop > 0) x.dauLop -= dt;
        x.dangDung = x.gan && Math.abs(x.toc) < 0.3;
        x.quang = Math.max(0, x.quang + x.toc * dt);
        x.hinh.visible = kc < 700;
        if (!x.hinh.visible) { x.npc.huong.x = Number.NaN; continue; }
        // `caoTai` ở đây là độ cao MẶT ĐI (địa hình + độ nâng mặt đường) - không còn cộng 0,35 m gõ tay.
        // Bám mặt đường ở mũi và đuôi xe: ngóc / chúi theo dốc (đợt 3 ngày 14/10/2026) - trước đây xe nằm ngang trên dốc, nửa xe
        // hở trên không, nửa chìm vào đường.
        const L = (KICH_XE_TD[x.loai]?.dai ?? 2) * 0.4;
        const [hT, hS] = [caoTai(x.x + fx * L, x.z + fz * L), caoTai(x.x - fx * L, x.z - fz * L)];
        x.hinh.position.set(x.x, Math.max(caoTai(x.x, x.z), (hT + hS) / 2), x.z);
        x.hinh.rotation.order = 'YXZ';
        // U4: hướng thân = lò xo góc tới dây cung nhìn trước + góc trượt liên tục khi dạt ngang (thay bẻ cố định ±0,22 rad).
        x.hinh.rotation.set(Math.atan2(hT - hS, 2 * L), Number.isFinite(x.npc.huong.x) ? x.npc.huong.x : Math.atan2(-fx, -fz), 0);
        dongXe(x.hinh, x.quang, 0);
        // Đang đậu ghé quán: người lái đã xuống xe (đang ngồi trong quán) - ẩn hình người trên yên.
        if (x.nguoiLai) {
          x.nguoiLai.visible = kc < 90 && x.dauGhe <= 0;
          // Kiểm tra lốp: người lái đứng ngoài, cạnh bánh trước phía lề phải (đã dừng hẳn), ngồi xổm cúi nhìn bánh.
          const xemLop = x.dauLop > 0 && Math.abs(x.toc) < 0.2;
          const goc = x.nguoiLai.userData.goc as THREE.Vector3 | undefined;
          if (!goc) x.nguoiLai.userData.goc = x.nguoiLai.position.clone();
          const g0 = x.nguoiLai.userData.goc as THREE.Vector3;
          // U4: bước xuống / lên xe CHUYỂN DẦN (~0,7 giây, dễ vào - dễ ra) thay vì nhảy chỗ + quay ngoắt trong một khung.
          x.kLop = Math.max(0, Math.min(1, x.kLop + (xemLop ? dt : -dt) * 1.5));
          const k = x.kLop * x.kLop * (3 - 2 * x.kLop);
          const [lx, lz] = [KICH_XE_TD[x.loai].rong / 2 + 0.45, -KICH_XE_TD[x.loai].dai * 0.3];
          x.nguoiLai.position.set(g0.x + (lx - g0.x) * k, g0.y * (1 - k), g0.z + (lz - g0.z) * k);
          x.nguoiLai.rotation.set(0.5 * k, (-Math.PI / 2) * k, 0);
        }
      }
    },
    vatCan: () => dangGan,
    soDo: () => {
      const loai: Record<string, number> = {};
      for (const x of xe) loai[x.loai] = (loai[x.loai] ?? 0) + 1;
      const gan = xe.filter((x) => x.gan).map((x) => ({ ma: x.ma, x: x.x, z: x.z, fx: -Math.sin(x.hinh.rotation.y), fz: -Math.cos(x.hinh.rotation.y), h: x.hinh.rotation.y, toc: Math.round(x.toc * 100) / 100, loai: x.loai, pha: x.npc.ne.pha }));
      return { hien: xe.filter((x) => x.hinh.visible).length, dangDung: xe.filter((x) => x.dangDung).length, loai, gan };
    },
  };
};
