/**
 * GỠ KẸT XE (VL1, 11/11/2026 - kế hoạch 11/11 mục 4 "Va chạm") - phần THUẦN.
 *
 * Người dùng: xe chui vào góc tường / kẹt giữa hai vật rồi đạp ga mãi không ra, phải Thoát kẹt (dịch chuyển) - mất mạch chơi.
 * Dấu hiệu KẸT: đang đạp ga mà tốc độ gần bằng 0 VÀ mũi xe đang chạm vật cản, liên tục quá `GIAY_KET` giây. Gỡ bằng cách đẩy xe
 * ra theo PHÁP TUYẾN tiếp xúc một quãng ngắn rồi cho LÙI tự do `GIAY_CHO_LUI` giây (người chơi kịp quay đầu).
 */
export interface TrangThaiKet {
  /** Số giây đã liên tục có dấu hiệu kẹt. */
  giay: number;
  /** Số giây còn lại của lượt gỡ (đang đẩy ra + cho lùi). */
  conGo: number;
}
export const taoTrangThaiKet = (): TrangThaiKet => ({ giay: 0, conGo: 0 });

/** Phải kẹt liên tục quá ngần này giây mới gỡ (tránh gỡ oan lúc vừa phanh trước vật cản). */
export const GIAY_KET = 1;
/** Tốc độ dưới mức này coi như xe không nhích (m/giây). */
export const TOC_KET = 0.3;
/** Quãng đẩy xe ra khỏi vật cản (m). */
export const DAY_RA = 0.45;
/** Sau khi đẩy ra, cho lùi / xoay tại chỗ tự do ngần này giây. */
export const GIAY_CHO_LUI = 1.6;

export interface DauHieuKet {
  /** Chân ga (dương = tiến). */
  ga: number;
  /** Tốc độ xe (m/giây, âm = lùi). */
  toc: number;
  /** Mũi xe đang chạm vật cản trong tầm rất gần. */
  cham: boolean;
}

/**
 * Một bước của bộ gỡ kẹt. Trả `day` = quãng phải đẩy xe ra theo pháp tuyến tiếp xúc (0 = không đẩy) và `choLui` = đang trong lượt
 * cho lùi tự do (nơi gọi bỏ giới hạn "phải chạy mới rẽ được"). Ghi TẠI CHỖ vào `tt`. THUẦN.
 */
export const buocGoKet = (tt: TrangThaiKet, v: DauHieuKet, dt: number): { day: number; choLui: boolean } => {
  if (tt.conGo > 0) {
    // Dư số dấu phẩy động: 1,6 - 0,2 x 8 còn ~2e-16 > 0 nên lượt gỡ dài thêm một khung (đo 11/11 bằng vitest).
    const con = tt.conGo - dt;
    tt.conGo = con <= 1e-6 ? 0 : con;
    tt.giay = 0;
    return { day: 0, choLui: true };
  }
  const ket = v.cham && Math.abs(v.toc) < TOC_KET && v.ga > 0.1;
  tt.giay = ket ? tt.giay + dt : 0;
  if (tt.giay < GIAY_KET) return { day: 0, choLui: false };
  tt.giay = 0;
  tt.conGo = GIAY_CHO_LUI;
  return { day: DAY_RA, choLui: true };
};
