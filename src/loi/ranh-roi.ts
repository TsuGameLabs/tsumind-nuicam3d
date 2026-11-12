/**
 * TIẾT KIỆM PIN KHI RẢNH (U4, 11/11/2026 - kế hoạch 11/11 mục 2 "Tiết kiệm pin") - phần THUẦN.
 *
 * Người dùng muốn "trình duyệt tự giảm độ sáng / khóa máy khi rảnh". Trình duyệt KHÔNG được phép đổi độ sáng phần cứng hay khóa
 * máy, nên làm đúng phần web làm được:
 *   - rảnh >= `GIAY_TOI` (15 phút): phủ tối DẦN lên cảnh + giảm trần khung hình (ít GPU, ít pin);
 *   - rảnh >= `GIAY_NGUNG` (30 phút): DỪNG vẽ hẳn + nhả Wake Lock -> hệ điều hành tự khóa màn theo cài đặt của máy.
 * Bất kỳ thao tác nào (chạm, phím, lăn chuột, cần điều khiển) đặt lại đồng hồ rảnh về 0.
 */
export type PhaRanh = 'thuc' | 'toi-dan' | 'ngung';

export const GIAY_TOI = 15 * 60;
export const GIAY_NGUNG = 30 * 60;
/** Trần khung hình khi đang phủ tối (khung/giây) - đủ để người chơi thấy cảnh vẫn sống mà tốn rất ít pin. */
export const FPS_TOI = 10;
/** Độ phủ tối TỐI ĐA (0 - 1) lúc sắp dừng vẽ: còn thấy mờ mờ cảnh, không đen hẳn. */
export const TOI_TOI_DA = 0.72;

export const phaRanh = (giayRoi: number): PhaRanh =>
  (giayRoi >= GIAY_NGUNG ? 'ngung' : giayRoi >= GIAY_TOI ? 'toi-dan' : 'thuc');

/** Độ phủ tối theo đồng hồ rảnh: 0 trước 15 phút, tăng dần tới `TOI_TOI_DA` ở 30 phút rồi giữ. THUẦN. */
export const doToi = (giayRoi: number): number => {
  if (giayRoi <= GIAY_TOI) return 0;
  const k = Math.min(1, (giayRoi - GIAY_TOI) / (GIAY_NGUNG - GIAY_TOI));
  return Number((k * TOI_TOI_DA).toFixed(4));
};

/** Trần khung hình theo pha (0 = không hạn chế). `ngung` vẫn trả `FPS_TOI` - nơi gọi dừng vẽ hẳn. THUẦN. */
export const tranFpsRanh = (pha: PhaRanh): number => (pha === 'thuc' ? 0 : FPS_TOI);

/** Có nên giữ Wake Lock không: thức / đang tối dần thì giữ, dừng vẽ thì NHẢ để máy tự khóa. THUẦN. */
export const giuWakeLock = (pha: PhaRanh): boolean => pha !== 'ngung';
