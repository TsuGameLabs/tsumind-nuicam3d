/**
 * LÁI XE (đợt 2 ngày 13/10/2026, Phase 3) - phần THUẦN. Trước đây xe đi theo hướng phím bấm so với camera và QUAY NGAY về hướng
 * đó: bẻ lái là xe xoay góc cạnh tại chỗ. Nay xe có hướng + tốc độ + góc lái riêng (mô hình xe đạp động học): ga / phanh / số
 * lùi, góc lái đổi từ từ, bán kính quay theo chiều dài cơ sở - muốn quay đầu phải tiến / lùi như xe thật.
 * Quy ước: hướng `huong` (rad quanh trục Y), mũi xe chỉ về (-sin, -cos); góc lái DƯƠNG = bẻ sang TRÁI.
 */
import { HE_SO_TOC, laHaiBanh, type LoaiXe } from './phuong-tien';

export interface ThamSoXe {
  /** Tốc độ tối đa khi tiến (m/giây); giữ phím Chạy thì nhân `HE_SO_NHANH` (xe thật: `HE_SO_TANG_TOC` suy từ `TRAN_KMH`). */
  tocToiDa: number;
  tocLui: number;
  giaToc: number;
  phanh: number;
  /** Tự chậm lại khi nhả ga. */
  thaGa: number;
  /** Chiều dài cơ sở (mét). */
  truc: number;
  laiToiDa: number;
  haiBanh: boolean;
}
export const HE_SO_NHANH = 1.5;
const TOC_DI_BO = 4.2;
const TRUC: Record<LoaiXe, number> = { 'xe-dap': 1.1, 'xe-dap-dien': 1.1, 'xe-may': 1.25, 'xe-may-dien': 1.2, 'o-to': 2.7, 'xe-dien': 2.6, 'xe-khach': 3.4 };
export const thamSoXe = (loai: LoaiXe): ThamSoXe => {
  const toiDa = TOC_DI_BO * HE_SO_TOC[loai];
  const hai = laHaiBanh(loai);
  return {
    tocToiDa: toiDa, tocLui: hai ? 1.6 : Math.min(4.5, toiDa * 0.3), giaToc: toiDa / (hai ? 2.6 : 3.6), phanh: hai ? 11 : 13, thaGa: hai ? 2.2 : 2.8,
    truc: TRUC[loai], laiToiDa: hai ? 0.7 : 0.6, haiBanh: hai,
  };
};

export interface TrangThaiXe { huong: number; toc: number; lai: number }
export interface VaoXe {
  /** -1 (lùi) .. 1 (tiến). */ ga: number; /** -1 (phải) .. 1 (trái). */ lai: number; nhanh: boolean; phanhTay: boolean;
  /** Đợt 5 P3: hệ số tăng tốc của loại xe (mặc định `HE_SO_NHANH`). */ heSoNhanh?: number;
  /** Đợt 5 P3: trần tốc độ khi tiến (m/s) - giới hạn theo biển. */ tran?: number | null;
  /** Đợt 5 P3: tốc độ GIỮ (cruise, m/s) - nhả ga thì xe về / đứng ở tốc độ này thay vì trôi chậm dần. */ giu?: number | null;
  /** VL1 (c): đang trong lượt GỠ KẸT - cho xoay tại chỗ chậm để quay đầu ra khỏi góc tường (`loi/go-ket.ts`). */ goKet?: boolean;
}

const tien = (tu: number, toi: number, buoc: number): number => (Math.abs(toi - tu) <= buoc ? toi : tu + Math.sign(toi - tu) * buoc);

export const buocXe = (tt: TrangThaiXe, vao: VaoXe, dt: number, ts: ThamSoXe): TrangThaiXe => {
  const ga = Math.max(-1, Math.min(1, vao.ga));
  const tran = vao.tran ?? Infinity;
  const dich = vao.phanhTay ? 0
    : ga > 0.05 ? Math.min(tran, Math.max(ts.tocToiDa * (vao.nhanh ? vao.heSoNhanh ?? HE_SO_NHANH : 1) * ga, vao.giu ?? 0))
      : ga < -0.05 ? ts.tocLui * ga
        : vao.giu ? Math.min(tran, vao.giu) : 0;
  // Đang chạy một chiều mà đòi chiều kia (hoặc phanh tay) = PHANH; nhả ga = trôi chậm dần; còn lại = tăng tốc.
  const nguoc = tt.toc !== 0 && dich !== 0 && Math.sign(dich) !== Math.sign(tt.toc);
  const nhip = vao.phanhTay || nguoc ? ts.phanh : dich === 0 ? ts.thaGa : Math.abs(dich) < Math.abs(tt.toc) ? ts.thaGa : ts.giaToc;
  // Đang phanh từ chiều ngược: dừng hẳn ở 0 trước rồi mới đổi chiều ở khung hình sau.
  const toc = nguoc ? tien(tt.toc, 0, nhip * dt) : tien(tt.toc, dich, nhip * dt);
  // Càng nhanh góc lái tối đa càng nhỏ (xe không lật, không quay gắt ở tốc độ cao).
  const laiDich = Math.max(-1, Math.min(1, vao.lai)) * ts.laiToiDa / (1 + Math.abs(toc) / 9);
  const lai = tien(tt.lai, laiDich, (laiDich === 0 ? 3.2 : 2.2) * dt);
  // VL1 (c): đang GỠ KẸT thì cho XOAY TẠI CHỖ chậm - xe thật đứng im không quay được, nhưng kẹt trong góc tường thì người chơi
  // phải có cách quay đầu ra (trước VL1 chỉ còn nút "Thoát kẹt" = dịch chuyển, mất mạch chơi).
  const xoayKet = vao.goKet && Math.abs(toc) < 0.5 ? lai * TOC_XOAY_KET * dt : 0;
  const huong = tt.huong + (toc / ts.truc) * Math.tan(lai) * dt + xoayKet;
  return { huong, toc, lai };
};

/** VL1 (c): tốc độ xoay tại chỗ khi đang gỡ kẹt (rad/giây). */
export const TOC_XOAY_KET = 0.6;

/** Góc nghiêng thân xe hai bánh khi vào cua (rad, dương = nghiêng trái), tối đa ~26 độ. */
export const nghiengXe = (tt: TrangThaiXe, ts: ThamSoXe): number =>
  // Đợt 5 P2: LÙI thì không nghiêng - người dắt / chống chân lùi xe giữ xe thẳng (bản cũ dùng toc² nên lùi cũng nghiêng, thân người
  // ngả hẳn sang một bên khi vừa lùi vừa bẻ lái).
  (ts.haiBanh && tt.toc > 0 ? Math.max(-0.45, Math.min(0.45, Math.atan((tt.toc * tt.toc * Math.tan(tt.lai)) / (ts.truc * 9.8)))) : 0);

/** Xoay góc `tu` về `toi` theo đường ngắn nhất, tỉ lệ `k` (0..1). */
export const tronGoc = (tu: number, toi: number, k: number): number => {
  const d = Math.atan2(Math.sin(toi - tu), Math.cos(toi - tu));
  return tu + d * Math.max(0, Math.min(1, k));
};
