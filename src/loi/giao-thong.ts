/**
 * GIAO THÔNG TỰ ĐỘNG (đợt 13/10/2026, Phase 5) - phần THUẦN: xe trên đường nhường người và xe khác. Không có vật lý: mỗi xe chạy
 * dọc tuyến của nó, mỗi khung hình hỏi "có vật cản trong vùng phanh phía trước không" rồi tăng / giảm tốc cho êm.
 * Việt Nam đi bên PHẢI: xe lệch sang phải tim đường theo chiều chạy nên hai chiều không đối đầu.
 */
import type { LoaiXe, LoaiXeTD } from './phuong-tien';

/** Một vật cản hình tròn trên mặt đất (người, xe khác, người chơi). `ma` để một xe không tự coi mình là vật cản. */
export interface VatCan {
  x: number; z: number; r: number; ma?: number; la?: 'nguoi' | 'xe' | 'nguoi-choi';
  /** U4: vận tốc (m/giây) của vật đang chạy (xe NPC) - IDM bám xe đi trước thay vì coi nó đứng yên. */
  vx?: number; vz?: number;
}

export interface XeDangChay { x: number; z: number; /** Hướng chạy (đơn vị). */ fx: number; fz: number; rong: number; dai: number; toc: number; ma?: number }

/** Tốc độ chạy đều của từng loại (m/giây) - đường quê, không ai chạy nhanh. */
export const TOC_XE: Record<LoaiXeTD, number> = { 'xe-dap': 3.6, 'xe-dap-dien': 5.5, 'xe-may': 8.5, 'xe-may-dien': 7.5, 'o-to': 10, 'xe-dien': 6, 'xe-khach': 8.5,
  // Đợt 9 Q7: xe chở hàng chậm hơn ô tô; máy công trình bò dưới 20 km/h.
  'xe-tai': 8, 'xe-ben': 7, 'can-cau': 6, 'may-cay': 3.2, 'may-ui': 2.2, 'may-xuc': 2.2 };

/** Quãng nhìn trước để phanh (mét): chỗ trống tối thiểu + quãng đi được trong ~0,9 giây ở tốc độ hiện tại. */
export const quangPhanh = (toc: number): number => 2.5 + toc * 0.9;

/**
 * Vật cản GẦN NHẤT nằm trong vùng phanh trước mũi xe (hình chữ nhật: rộng bằng thân xe + lề, dài `quangPhanh`), hoặc `null`.
 * Vật ở sau lưng / ngang hông không tính - xe không dừng vì người đứng bên lề.
 */
export const vatChan = (xe: XeDangChay, ds: readonly VatCan[], boQua?: (v: VatCan) => boolean, them = 0): VatCan | null => {
  // `them` (U4): nới vùng phanh thêm (m) - vùng trễ thôi chặn, tầm dò của IDM.
  const tam = xe.dai / 2 + quangPhanh(xe.toc) + them;
  let gan: VatCan | null = null;
  let min = Infinity;
  for (const v of ds) {
    if (v.ma !== undefined && v.ma === xe.ma) continue;
    if (boQua?.(v)) continue;
    const dx = v.x - xe.x;
    const dz = v.z - xe.z;
    const truoc = dx * xe.fx + dz * xe.fz;
    if (truoc <= 0.2 || truoc > tam + v.r) continue;
    const ngang = Math.abs(-dx * xe.fz + dz * xe.fx);
    if (ngang > xe.rong / 2 + v.r + 0.35) continue;
    if (truoc < min) { min = truoc; gan = v; }
  }
  return gan;
};

/** Tốc độ khung hình kế: phanh gấp hơn tăng tốc (6 so với 2,5 m/giây bình phương). */
export const tocKe = (toc: number, tocDeu: number, biChan: boolean, dt: number): number => {
  const dich = biChan ? 0 : tocDeu;
  return toc + Math.max(-6 * dt, Math.min(2.5 * dt, dich - toc));
};

/** Độ lệch sang PHẢI tim đường (mét): xe lớn chạy giữa làn của mình, xe hai bánh nép sát lề hơn. Đường hẹp thì gần tim. */
export const lechLan = (rongDuong: number, haiBanh: boolean): number => {
  const nua = Math.max(1.2, rongDuong / 2);
  return haiBanh ? Math.max(0.5, nua - 0.8) : Math.max(0.4, nua * 0.5);
};

// Đợt 8 P3: bỏ pha "lướt" (bỏ qua va chạm sau 5 / 9 giây bị chặn - gốc rễ R1). Chống kẹt nay ở `ne-vat-can.ts`: chờ, còi, lùi, lách.
