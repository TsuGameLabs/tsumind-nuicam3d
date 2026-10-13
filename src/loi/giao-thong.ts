/**
 * GIAO THÔNG TỰ ĐỘNG (đợt 13/10/2026, Phase 5) - phần THUẦN: xe trên đường nhường người và xe khác. Không có vật lý: mỗi xe chạy
 * dọc tuyến của nó, mỗi khung hình hỏi "có vật cản trong vùng phanh phía trước không" rồi tăng / giảm tốc cho êm.
 * Việt Nam đi bên PHẢI: xe lệch sang phải tim đường theo chiều chạy nên hai chiều không đối đầu.
 */
import type { LoaiXe } from './phuong-tien';

/** Một vật cản hình tròn trên mặt đất (người, xe khác, người chơi). `ma` để một xe không tự coi mình là vật cản. */
export interface VatCan { x: number; z: number; r: number; ma?: number; la?: 'nguoi' | 'xe' | 'nguoi-choi' }

export interface XeDangChay { x: number; z: number; /** Hướng chạy (đơn vị). */ fx: number; fz: number; rong: number; dai: number; toc: number; ma?: number }

/** Tốc độ chạy đều của từng loại (m/giây) - đường quê, không ai chạy nhanh. */
export const TOC_XE: Record<LoaiXe, number> = { 'xe-dap': 3.6, 'xe-dap-dien': 5.5, 'xe-may': 8.5, 'xe-may-dien': 7.5, 'o-to': 10, 'xe-dien': 6, 'xe-khach': 8.5 };

/** Quãng nhìn trước để phanh (mét): chỗ trống tối thiểu + quãng đi được trong ~0,9 giây ở tốc độ hiện tại. */
export const quangPhanh = (toc: number): number => 2.5 + toc * 0.9;

/**
 * Vật cản GẦN NHẤT nằm trong vùng phanh trước mũi xe (hình chữ nhật: rộng bằng thân xe + lề, dài `quangPhanh`), hoặc `null`.
 * Vật ở sau lưng / ngang hông không tính - xe không dừng vì người đứng bên lề.
 */
export const vatChan = (xe: XeDangChay, ds: readonly VatCan[], boQua?: (v: VatCan) => boolean): VatCan | null => {
  const tam = xe.dai / 2 + quangPhanh(xe.toc);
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

/**
 * Chống kẹt: hai xe khoá nhau (ngã ba, đường quá hẹp) sẽ đứng mãi. Bị một XE chặn liền `GIAY_KET` giây thì bỏ qua xe trong
 * `GIAY_LUOT` giây kế (lách qua); bị NGƯỜI CHƠI chặn thì chờ lâu hơn rồi cũng lách. Người đi bộ tự động không bao giờ bị lách qua.
 */
export const GIAY_KET = 5;
export const GIAY_KET_NGUOI_CHOI = 9;
export const GIAY_LUOT = 3.5;
export interface TrangThaiKet { ket: number; luot: number }
export const capNhatKet = (t: TrangThaiKet, chan: VatCan | null, dt: number): void => {
  if (t.luot > 0) { t.luot -= dt; t.ket = 0; return; }
  if (!chan || chan.la === 'nguoi') { t.ket = 0; return; }
  t.ket += dt;
  if (t.ket >= (chan.la === 'nguoi-choi' ? GIAY_KET_NGUOI_CHOI : GIAY_KET)) { t.luot = GIAY_LUOT; t.ket = 0; }
};
/** Đang trong pha lách thì bỏ qua xe và người chơi (người đi bộ tự động vẫn được nhường). */
export const boQuaKhiLuot = (t: TrangThaiKet) => (v: VatCan): boolean => t.luot > 0 && v.la !== 'nguoi';
