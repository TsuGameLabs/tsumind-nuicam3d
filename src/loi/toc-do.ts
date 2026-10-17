/**
 * ĐIỀU TỐC (đợt 5 Phase P3) - THUẦN. Ba cơ chế cho người lái giữ tốc độ đúng luật thay vì nhấp nhả ga quanh mốc vi phạm:
 *
 *  - GIỚI HẠN THEO BIỂN (mặc định BẬT, tắt được trong Cài đặt): giữ ga thì xe tăng tới tốc độ tối đa của đoạn đường (biển trong gói
 *    thế giới, không có thì theo cấp đường - CÙNG nguồn với bộ phát hiện vượt tốc độ `vi-pham.ts`) rồi đứng ở đó.
 *  - GIỮ TỐC ĐỘ (cruise, phím C / chạm đồng hồ tốc độ): nhả ga xe vẫn giữ tốc độ đã đặt; `=` / `-` (nút + / -) đổi 5 km/h; phanh,
 *    lùi hoặc xuống xe là thôi giữ.
 *  - TĂNG TỐC (phím Shift / nút "Tăng tốc"): hệ số riêng theo loại xe - xe đạp chỉ nhanh hơn chút (sức người), ô tô nhiều nhất.
 *    Giới hạn theo biển vẫn áp dụng khi tăng tốc (tắt giới hạn thì mới vượt được - và bị nhắc vi phạm như cũ).
 */
import type { LoaiXe } from './phuong-tien';

/** Hệ số tăng tốc (nhân tốc độ tối đa thường) theo loại xe. */
export const HE_SO_TANG_TOC: Record<LoaiXe, number> = {
  'xe-dap': 1.25, 'xe-dap-dien': 1.2, 'xe-may': 1.6, 'xe-may-dien': 1.4, 'o-to': 1.7, 'xe-dien': 1.15, 'xe-khach': 1.5,
};

/** Bước đổi tốc độ giữ (km/h) mỗi lần bấm + / -. */
export const BUOC_GIU_KMH = 5;
/** Tốc độ giữ thấp nhất (km/h) - dưới mức này bật giữ tốc độ không có nghĩa. */
export const GIU_TOI_THIEU_KMH = 5;

export const kmh = (ms: number): number => ms * 3.6;
export const ms = (kmhV: number): number => kmhV / 3.6;

/**
 * Tốc độ giữ khi BẬT (m/s): tốc độ hiện tại, làm tròn tới bội 5 km/h gần nhất, kẹp trong [GIU_TOI_THIEU, trần]. Đứng yên / lùi thì
 * không bật được (null).
 */
export const batGiuToc = (tocHienTai: number, tran: number): number | null => {
  if (tocHienTai <= ms(GIU_TOI_THIEU_KMH) - 0.3) return null;
  const tron = Math.round(kmh(tocHienTai) / BUOC_GIU_KMH) * BUOC_GIU_KMH;
  return ms(Math.max(GIU_TOI_THIEU_KMH, Math.min(kmh(tran), tron)));
};

/** Đổi tốc độ giữ `buoc` nấc (+1 / -1), kẹp trong [GIU_TOI_THIEU, trần]. */
export const doiGiuToc = (giu: number, buoc: number, tran: number): number =>
  ms(Math.max(GIU_TOI_THIEU_KMH, Math.min(kmh(tran), Math.round(kmh(giu) / BUOC_GIU_KMH) * BUOC_GIU_KMH + buoc * BUOC_GIU_KMH)));

/** Hành động làm THÔI giữ tốc độ: phanh (phím cách / chân phanh), đạp số lùi, hoặc tốc độ thật tụt hẳn (đâm tường). */
export const thoiGiuToc = (v: { phanh: boolean; ga: number; toc: number; giu: number }): boolean =>
  v.phanh || v.ga < -0.1 || v.toc < v.giu * 0.4 - 0.5;

/**
 * Trần tốc độ đang áp dụng (m/s): `null` = không giới hạn theo biển. `gioiHanKmh` = biển của đoạn đường đang đi (null = ngoài đường).
 */
export const tranTheoBien = (batGioiHan: boolean, gioiHanKmh: number | null): number | null =>
  (batGioiHan && gioiHanKmh !== null ? ms(gioiHanKmh) : null);
