/**
 * BẦU TRỜI THEO THỜI TIẾT (đợt 8 P5, Y19) - phần THUẦN: pha trăng theo NGÀY THẬT, lượng mây / độ tối mây / độ chói nắng / cầu vồng
 * theo thời tiết + độ cao mặt trời. Vòm trời (shader) ở `the-gioi/vom-troi.ts` chỉ vẽ theo các số này.
 */
export type ThoiTietTroi = 'quang' | 'nang-gat' | 'suong-mu' | 'mua';

/** Chu kỳ giao hội (ngày) và một lần trăng mới đã biết: 06/01/2000 18:14 UTC. */
export const CHU_KY_TRANG = 29.530588853;
const TRANG_MOI_GOC = Date.UTC(2000, 0, 6, 18, 14);

/** Pha trăng 0..1: 0 = trăng mới (không thấy), 0,5 = trăng tròn (rằm), 0,25 / 0,75 = bán nguyệt. */
export const phaTrang = (ms: number): number => {
  const ngay = (ms - TRANG_MOI_GOC) / 86_400_000;
  const k = (ngay / CHU_KY_TRANG) % 1;
  return k < 0 ? k + 1 : k;
};

/** Phần đĩa trăng được chiếu sáng (0..1) theo pha. */
export const phanSangTrang = (pha: number): number => (1 - Math.cos(pha * 2 * Math.PI)) / 2;

export interface TrangThaiTroi {
  /** Độ phủ mây 0..1 - CHỈ làm mờ mặt trời / sao / trăng (trời càng phủ càng tối), không phải lớp mây vẽ ra. */ may: number;
  /** TT1 (a): độ đậm LỚP MÂY vẽ bằng nhiễu fbm trên vòm 0..1 - sương mù / mưa = 0 (xem `duc`). */ lopMay: number;
  /** Mây tối (mưa) 0..1. */ mayToi: number;
  /** Chói quanh mặt trời (nắng gắt) 0..1. */ choi: number;
  /** TT1 (a): độ ĐỤC 0..1 - vòm trời phẳng dần về màu chân trời (màu sương), để núi xa và trời cùng một màu. */ duc: number;
  /** Độ đậm cầu vồng 0..1. */ cauVong: number;
}

/**
 * Bảng đích theo thời tiết: trời quang có nhiều mây tầng trôi (người dùng 18/10), nắng gắt ít mây + chói, mưa u ám.
 * TT1 (a): sương mù / mưa KHÔNG còn lớp mây fbm (`lopMay` = 0) mà dùng `duc` - lớp mây vẽ trên nền trời ĐÃ pha màu sương làm
 * màu cộng dồn, nhìn ra vệt mây đen trong khi núi xa đã trắng mờ (lỗi "màu núi / trời" người dùng báo 11/11).
 */
export const DICH_TROI: Record<ThoiTietTroi, Omit<TrangThaiTroi, 'cauVong'>> = {
  quang: { may: 0.5, lopMay: 0.5, mayToi: 0.05, choi: 0.08, duc: 0 },
  'nang-gat': { may: 0.16, lopMay: 0.16, mayToi: 0, choi: 0.75, duc: 0.05 },
  'suong-mu': { may: 0.85, lopMay: 0, mayToi: 0.35, choi: 0, duc: 0.94 },
  mua: { may: 1, lopMay: 0, mayToi: 0.85, choi: 0, duc: 0.72 },
};

/** Cầu vồng kéo dài bao lâu sau khi tạnh (giây). */
export const GIAY_CAU_VONG = 150;

/**
 * Cầu vồng: chỉ khi VỪA TẠNH mưa (`giayTanh` giây trước, < GIAY_CAU_VONG), trời không còn mưa / sương, và mặt trời ở trên chân trời
 * nhưng không quá cao (cầu vồng nằm đối diện mặt trời, góc 42 độ - mặt trời cao hơn ~42 độ thì cung chìm dưới chân trời).
 */
export const doCauVong = (giayTanh: number | null, tt: ThoiTietTroi, yMatTroi: number): number => {
  if (giayTanh === null || giayTanh < 0 || giayTanh > GIAY_CAU_VONG || tt === 'mua' || tt === 'suong-mu') return 0;
  if (yMatTroi < 0.03 || yMatTroi > 0.66) return 0;
  const len = Math.min(1, giayTanh / 12);
  const tan = 1 - Math.max(0, (giayTanh - GIAY_CAU_VONG * 0.6) / (GIAY_CAU_VONG * 0.4));
  return len * tan;
};

/** Một bước làm mượt trạng thái trời tới đích (đổi thời tiết không giật) - SỬA TẠI CHỖ `s` (gọi mỗi khung, không cấp phát). */
export const buocTroi = (s: TrangThaiTroi, tt: ThoiTietTroi, cauVong: number, dt: number, k = 0.35): void => {
  const d = DICH_TROI[tt];
  const a = Math.min(1, dt * k);
  s.may += (d.may - s.may) * a;
  s.lopMay += (d.lopMay - s.lopMay) * a;
  s.mayToi += (d.mayToi - s.mayToi) * a;
  s.duc += (d.duc - s.duc) * a;
  s.choi += (d.choi - s.choi) * a;
  s.cauVong += (cauVong - s.cauVong) * Math.min(1, dt * 0.5);
};

/** Độ sáng ban ngày 0..1 theo độ cao mặt trời (vẽ mây sáng / tối). */
export const doSangNgay = (yMatTroi: number): number => Math.max(0, Math.min(1, yMatTroi * 4 + 0.3));

/**
 * Hướng MẶT TRỜI THẬT (đơn vị) theo giờ - khác `anhSangLuc().huong` (hướng NGUỒN SÁNG: ban đêm là mặt trăng, luôn ở trên trời; dùng
 * nó cho sao thì sao không bao giờ hiện - lỗi tìm ra ở đợt 8 P5). Mọc đông 6 giờ, đỉnh 12 giờ, lặn tây 18 giờ, nửa đêm sâu dưới đất.
 * Ghi vào `ra` (không cấp phát).
 */
export const huongMatTroiThat = (gio: number, ra: { x: number; y: number; z: number }): void => {
  const goc = ((((gio % 24) + 24) % 24 - 6) / 12) * Math.PI;
  const [x, y, z] = [Math.cos(goc), Math.sin(goc), 0.25];
  const l = Math.hypot(x, y, z);
  ra.x = x / l; ra.y = y / l; ra.z = z / l;
};
