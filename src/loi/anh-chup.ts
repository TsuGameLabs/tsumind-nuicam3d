/**
 * DẢI CHỮ TRÊN ẢNH CHỤP (đợt 3 ngày 14/10/2026, Phase 1). Ảnh chụp có dải tối ở đáy: tên "Núi Cấm - An Giang" bên trái, dòng
 * "Vị trí địa lý đang được xây dựng và phát triển" bên phải. Trước đây cỡ chữ chỉ theo CHIỀU CAO ảnh nên ở ảnh hẹp (điện thoại)
 * hai dòng đè lên nhau. Ở đây ĐO bề rộng chữ: vừa một hàng thì một hàng, không vừa thì xếp hai hàng và co chữ cho vừa bề ngang.
 * THUẦN - `do(co, dam)` trả hàm đo bề rộng chữ ở cỡ `co` (canvas thật hoặc hàm giả trong phép thử).
 */
export interface DaiChu { cao: number; coTen: number; coPhu: number; le: number; yTen: number; yPhu: number; haiDong: boolean }

export const datDaiChuAnh = (
  w: number, h: number, doChu: (co: number, dam: boolean) => (s: string) => number, ten: string, phu: string,
): DaiChu => {
  const dai = Math.max(34, Math.round(h * 0.07));
  const le = Math.round(dai * 0.5);
  let coTen = Math.round(dai * 0.5);
  let coPhu = Math.round(dai * 0.34);
  const rongTen = doChu(coTen, true)(ten);
  const rongPhu = doChu(coPhu, false)(phu);
  if (le + rongTen + dai + rongPhu + le <= w) return { cao: dai, coTen, coPhu, le, yTen: h - dai / 2, yPhu: h - dai / 2, haiDong: false };
  // Hai hàng: mỗi hàng không được rộng hơn ảnh trừ hai lề. Bề rộng chữ tỉ lệ thuận với cỡ chữ nên co theo đúng tỉ lệ.
  const cho = Math.max(1, w - 2 * le);
  if (rongTen > cho) coTen = Math.max(8, Math.floor((coTen * cho) / rongTen));
  if (rongPhu > cho) coPhu = Math.max(7, Math.floor((coPhu * cho) / rongPhu));
  const dem = Math.round(le * 0.5);
  const cao = Math.round(dem * 2 + coTen * 1.25 + coPhu * 1.35);
  const yTen = h - cao + dem + coTen * 0.625;
  return { cao, coTen, coPhu, le, yTen, yPhu: yTen + coTen * 0.625 + coPhu * 0.7, haiDong: true };
};
