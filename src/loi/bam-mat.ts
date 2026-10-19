/**
 * BÁM MẶT TRÊN CÙNG cho người tự động (đợt 9 Q3, Z13 - "NPC chìm dưới đất / công trình"). Trước đây NPC đặt chân ở `caoMat` (mặt đường
 * hoặc địa hình) nên lên bậc cổng / sân công trình / mô hình studio thì chìm tới đầu gối, có khi tới ngực. Nay thả tia từ trên chỗ
 * đang đứng xuống (`matDuoi` của Rapier - cùng mặt người chơi đứng): bước lên tối đa `BUOC_LEN` mỗi lần (bậc, bó vỉa) - mái nhà / tán
 * cây cao hơn không bị coi là chỗ đứng; mất mặt dưới chân (bước khỏi mép) thì rơi xuống mượt, không tụt cả mét trong một khung.
 */
export const BUOC_LEN = 0.45;
/** Tốc độ rơi tối đa (m/giây) khi bước khỏi mép bục. */
export const TOC_ROI = 6;

/**
 * Độ cao chân mới. `yTruoc` = độ cao khung trước (`undefined` = vừa sinh: bám thẳng mặt tìm được), `mat` = mặt đường / địa hình,
 * `matDuoi(y)` = mặt trên cùng ở dưới độ cao `y`. THUẦN.
 */
export const yBamMat = (yTruoc: number | undefined, mat: number, matDuoi: (y: number) => number, dt: number): number => {
  const tu = Math.max(mat, yTruoc ?? mat) + BUOC_LEN;
  const dich = Math.max(mat, matDuoi(tu));
  if (yTruoc === undefined || dich >= yTruoc) return dich;
  return Math.max(dich, yTruoc - TOC_ROI * Math.max(0, dt));
};
