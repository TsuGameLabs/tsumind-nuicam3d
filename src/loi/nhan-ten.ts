/**
 * BẢNG TÊN NGƯỜI CHƠI KHÁC (đợt 9 Q2, Z21) - phần THUẦN. Trước đây bảng tên ở độ cao CỐ ĐỊNH 2,15 m (2,6 m khi lái) so với chân:
 * người thấp / nằm ngắm sao / ngồi thiền / bò thì tên lơ lửng xa đầu, người cao thì tên đè lên đầu; ở xa thì chữ nhỏ không đọc được.
 * Nay: bám XƯƠNG ĐẦU thật (mô hình thật) hoặc theo chiều cao người (hình khối), và phóng to dần theo khoảng cách.
 */
/** Khe giữa đỉnh đầu (xương `head` ở giữa đầu) và mép dưới bảng tên (m). */
export const KHE_TEN = 0.34;

/** Độ cao bảng tên so với chân (m): có xương đầu thì trên đầu `KHE_TEN`; không thì theo chiều cao người (xe: cao thêm yên). */
export const caoTen = (dauY: number | null, chanY: number, caoNguoi: number, lai: boolean): number =>
  dauY !== null && Number.isFinite(dauY) ? dauY - chanY + KHE_TEN : caoNguoi * 1.12 + 0.25 + (lai ? 0.45 : 0);

/** Hệ số phóng bảng tên theo khoảng cách tới camera: giữ cỡ thật tới 16 m, xa hơn to dần (tối đa 3 lần) - chữ vẫn đọc được. */
export const coTen = (kc: number): number => Math.max(1, Math.min(3, kc / 16));
