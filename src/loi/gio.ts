/**
 * GIÓ (U1, 11/11/2026) - LÕI THUẦN, không three.js / DOM.
 *
 * Một NGUỒN duy nhất cho mọi thứ bị gió đẩy: ô GIÓ trên HUD (phase này), mây trôi + cây lắc + dù trôi (TT1 dùng lại). Gió = nền
 * theo thời tiết + nhiễu CHẬM (tổng ba sóng sin lệch pha - tất định theo đồng hồ trò chơi, không cần bộ sinh số ngẫu nhiên, không
 * cấp phát khi gọi mỗi khung).
 *
 * Quy ước HƯỚNG giống phần còn lại của trò chơi: `huong` (rad quanh trục Y) là hướng gió THỔI TỚI, vectơ (-sin, -cos) - cùng quy ước
 * với hướng xe ở `lai-xe.ts`. Tên hướng theo cách gọi khí tượng (gió ĐẾN TỪ đâu): gió thổi tới hướng Nam là "gió Bắc".
 */

/** Chỉ bốn kiểu thời tiết của trò chơi (`the-gioi/thoi-tiet.ts`) - khai lại ở đây để lõi không phụ thuộc lớp three.js. */
export type ThoiTietGio = 'quang' | 'nang-gat' | 'suong-mu' | 'mua';

export interface Gio {
  /** Hướng gió THỔI TỚI (rad): vectơ (-sin, -cos). */
  huong: number;
  /** Tốc độ (m/giây). */
  toc: number;
}

/** Gió nền từng kiểu thời tiết: `tb` tốc độ trung bình (m/s), `giat` biên độ giật, `lech` lệch hướng tối đa (rad). */
export const GIO_THOI_TIET: Record<ThoiTietGio, { tb: number; giat: number; lech: number }> = {
  quang: { tb: 2.6, giat: 1.3, lech: 0.7 },
  'nang-gat': { tb: 1.3, giat: 0.7, lech: 0.45 },
  'suong-mu': { tb: 0.7, giat: 0.4, lech: 0.3 },
  mua: { tb: 7.2, giat: 3.4, lech: 1.1 },
};

/** Hướng gió nền của vùng Núi Cấm (rad): gió mùa đông bắc -> thổi tới hướng tây nam. */
export const HUONG_NEN = Math.PI * 0.75;

/**
 * Nhiễu chậm tất định trong [-1, 1]: ba sóng sin chu kỳ ~17 / ~57 / ~121 giây (số vô tỉ hóa để không trùng pha). `pha` tách hai
 * mạch nhiễu độc lập (tốc độ / hướng).
 */
const nhieuCham = (t: number, pha: number): number =>
  (Math.sin(t * 0.37 + pha) + Math.sin(t * 0.11 + pha * 2.3) * 0.62 + Math.sin(t * 0.052 + pha * 4.1) * 0.38) / 2;

/**
 * Gió tại thời điểm `tGiay` (đồng hồ trò chơi, giây). Ghi vào `ra` nếu có - nơi gọi giữ MỘT đối tượng, vòng lặp khung không cấp phát.
 * Tốc độ không bao giờ âm.
 */
export const tinhGio = (tGiay: number, tt: ThoiTietGio, ra: Gio = { huong: 0, toc: 0 }): Gio => {
  const n = GIO_THOI_TIET[tt];
  ra.toc = Math.max(0, n.tb + nhieuCham(tGiay, 0) * n.giat);
  ra.huong = HUONG_NEN + nhieuCham(tGiay, 1.7) * n.lech;
  return ra;
};

export const kmhGio = (toc: number): number => Math.round(toc * 3.6);

/**
 * Tám hướng la bàn, bắt đầu từ Bắc rồi theo chiều kim đồng hồ. Có tiền tố "hướng " để khóa từ điển không trùng nghĩa khác ("Nam" đã
 * là giới tính nam, "Đông" là đông người) - từ điển tiếng Anh đối chiếu đúng chuỗi này.
 */
export const TEN_HUONG = ['hướng Bắc', 'hướng Đông Bắc', 'hướng Đông', 'hướng Đông Nam', 'hướng Nam', 'hướng Tây Nam', 'hướng Tây', 'hướng Tây Bắc'] as const;
export type TenHuong = (typeof TEN_HUONG)[number];

/**
 * Tên hướng gió ĐẾN TỪ (cách gọi khí tượng) từ `huong` thổi tới. Vectơ thổi tới là (-sin, -cos), nên hướng đến từ là (sin, cos):
 * góc la bàn = atan2(sin, cos) = chính `huong` (đo từ Bắc, chiều kim đồng hồ).
 */
export const tenHuongGio = (huong: number): TenHuong => {
  const vong = ((huong / (Math.PI * 2)) % 1 + 1) % 1;
  return TEN_HUONG[Math.round(vong * 8) % 8];
};

/** Cấp gió Beaufort 0-12 từ tốc độ (m/s) - dùng cho chú thích ô GIÓ và (TT1) mức lắc của cây. */
export const capGio = (toc: number): number => {
  const nguong = [0.3, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7];
  let c = 0;
  while (c < nguong.length && toc >= nguong[c]) c += 1;
  return c;
};
