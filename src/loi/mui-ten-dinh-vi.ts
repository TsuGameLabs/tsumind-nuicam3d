/**
 * MŨI TÊN ĐỊNH VỊ trên đầu nhân vật khi PHÓNG XA (đợt 8 P2, Y14) - phần THUẦN: hiện khi camera cách nhân vật > `KC_HIEN` m (mờ
 * dần vào trong 8 m), nảy lên / xuống theo sóng sin, giữ cỡ gần như không đổi trên màn hình (tỉ lệ theo khoảng cách).
 */
export const KC_HIEN = 24;
const DAI_MO = 8;
/** Chu kỳ nảy (giây). */
export const CHU_KY_NAY = 0.9;

export interface TrangThaiMuiTen { mo: number; nay: number; tiLe: number }

export const muiTenDinhVi = (kcCamera: number, tg: number, giamCd = false): TrangThaiMuiTen => {
  const mo = Math.max(0, Math.min(1, (kcCamera - KC_HIEN) / DAI_MO));
  const tiLe = Math.max(1, kcCamera * 0.045);
  // |sin| cho nhịp nảy "chạm rồi bật" - đỉnh nảy 0,6 lần cỡ mũi tên.
  const nay = giamCd ? 0 : Math.abs(Math.sin((tg * Math.PI) / CHU_KY_NAY)) * 0.6 * tiLe;
  return { mo, nay, tiLe };
};
