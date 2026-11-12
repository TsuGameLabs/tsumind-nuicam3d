/**
 * ÁNH SÁNG + BÓNG (AS1, 11/11/2026 - kế hoạch 11/11 dòng AS1) - phần THUẦN.
 *
 * Ba việc người dùng báo:
 *  (a) "bóng đổ lệch xa chân vật": ở mức đồ họa THẤP thì bản đồ bóng TẮT hẳn nên vật như trôi trên mặt đất. Thêm BÓNG TIẾP XÚC -
 *      một vệt tối mềm ngay dưới chân người / gầm xe, cỡ và độ đậm theo độ cao so với mặt đất (nhảy lên thì nhạt và loe ra).
 *  (b) "đèn cos chói quá, pha thì mặt đường vẫn tối": chói (glare) nay theo GÓC NHÌN so với trục đèn - nhìn thẳng vào đèn mới
 *      chói, đứng chéo thì gần như không; cos dịu, pha lóa hơn. Đèn ô tô hạ thấp sát gầm (đèn thật nằm dưới nắp ca-pô).
 *  (c) "ngôi thứ nhất bật cos là lóa hết màn hình": đèn của CHÍNH xe mình không vẽ chói và không chiếu vào thân xe.
 */

/** Chiều cao đặt đèn pha theo tỉ lệ chiều cao xe. AS1: ô tô hạ từ 0,42 xuống 0,3 - đèn thật nằm thấp, sát gầm. */
export const TI_LE_DEN_PHA = { oTo: 0.3, haiBanh: 0.6 } as const;
export const TI_LE_DEN_HAU = { oTo: 0.45, haiBanh: 0.55 } as const;

/**
 * Độ CHÓI của một đèn khi nhìn từ hướng `cosGoc` (cosin góc giữa hướng NHÌN TỚI đèn và trục chiếu của đèn; 1 = nhìn thẳng vào
 * mặt đèn, 0 = nhìn từ ngang, âm = nhìn từ sau). `pha` = đang bật pha. Trả 0..1 - nơi gọi nhân vào cỡ / độ mờ của sprite chói.
 * Cos dịu (trần `CHOI_COS`), pha lóa hơn (`CHOI_PHA`) và loe rộng hơn. THUẦN.
 */
export const CHOI_COS = 0.45;
export const CHOI_PHA = 1;
/** Dưới ngưỡng này (nhìn chéo / từ sau) thì không chói chút nào. */
export const COS_TAT_CHOI = 0.25;
export const doChoi = (cosGoc: number, pha: boolean): number => {
  if (!Number.isFinite(cosGoc) || cosGoc <= COS_TAT_CHOI) return 0;
  const k = (cosGoc - COS_TAT_CHOI) / (1 - COS_TAT_CHOI);
  // Pha loe sớm (mũ 1,5), cos chỉ chói khi nhìn gần thẳng (mũ 3).
  return Number(((pha ? CHOI_PHA : CHOI_COS) * k ** (pha ? 1.5 : 3)).toFixed(4));
};

/**
 * BÓNG TIẾP XÚC: cỡ (hệ số nhân bán kính vật) và độ đậm theo độ cao `cao` (m) của vật so với mặt đất. Chạm đất thì đậm và đúng
 * cỡ vật; càng lên cao càng loe và nhạt, quá `CAO_HET_BONG` m thì tắt hẳn. THUẦN.
 */
export const CAO_HET_BONG = 4;
export const MO_BONG_CHAM = 0.5;
export const coBongCham = (cao: number): { co: number; mo: number } => {
  const h = Math.max(0, Number.isFinite(cao) ? cao : 0);
  // Kẹp ở ngưỡng (không trả cỡ 1 ngược lại) để hàm LIÊN TỤC: cỡ chỉ tăng, độ đậm chỉ giảm theo độ cao.
  const k = Math.min(1, h / CAO_HET_BONG);
  return { co: Number((1 + k * 1.6).toFixed(4)), mo: Number((MO_BONG_CHAM * (1 - k) ** 1.5).toFixed(4)) };
};

/**
 * Thông số đèn chiếu theo chế độ. AS1: cos CHÚC XUỐNG mặt đường (đích thấp hơn đèn `chuc` mét ở cuối tầm nhìn) và chùm hẹp;
 * pha xa hơn, rộng hơn, sáng mặt đường hơn. THUẦN (chỉ là bảng số).
 */
export const DEN_CHIEU = {
  cos: { cuongDo: 60, tam: 48, goc: 0.5, nhinXa: 16, chuc: 1.1 },
  pha: { cuongDo: 320, tam: 150, goc: 0.62, nhinXa: 34, chuc: 0.35 },
} as const;

/**
 * AS1 (c) LỚP RIÊNG CHO XE CỦA MÌNH. Đèn pha của chính xe không được chiếu vào THÂN xe đó (ngoài đời đèn nằm trên thân, không
 * tự soi mình) - ở ngôi thứ nhất thì nắp ca-pô sáng trắng xóa, lóa hết màn hình. three.js chọn vật theo LỚP: đặt thân xe người
 * chơi sang lớp `LOP_XE_MINH`, cho MỌI nguồn sáng khác (mặt trời, môi trường, đèn đường, đèn chớp) bật thêm lớp đó, riêng đèn
 * chiếu của xe thì KHÔNG - thế là đèn mình không soi mình nữa mà xe vẫn được mọi nguồn khác soi bình thường.
 * Camera cũng phải bật lớp này, không thì không thấy xe.
 */
export const LOP_XE_MINH = 1;
