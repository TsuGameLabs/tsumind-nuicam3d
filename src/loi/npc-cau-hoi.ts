/**
 * NPC CÂU HỎI (NPC1, kế hoạch 11/11 mục 5) - phần THUẦN, không three.js / DOM.
 *
 * Trước NPC1 đứng gần NPC là hiện ngay nút "Trò chuyện với ..." - người chơi đi ngang qua cũng bị nút nhảy ra, và không biết NPC
 * nào có câu hỏi trước khi tới sát. Nay:
 *  (a) NPC có câu hỏi mang DẤU "?" vàng nhún nhẹ trên đầu, thấy được trong `TAM_DAU` m; "!" dành cho NPC có nhiệm vụ (ST10).
 *  (b) Tới gần (`TAM_GOI_Y` m) chỉ hiện GỢI Ý; muốn mở hộp hội thoại phải BẤM / CHẠM vào chính NPC (tia chọn `tiaTrungNpc`, trong
 *      `TAM_BAM` m) hoặc bấm E (NPC gần nhất trong tầm gợi ý).
 */
import type { Npc } from './noi-dung';

/** Tầm thấy dấu trên đầu (m, mặt phẳng ngang). */
export const TAM_DAU = 40;
/** Tầm hiện gợi ý "Chạm / bấm E để trò chuyện" và tầm của phím E (m) - giữ đúng tầm 3,5 m cũ của nút trò chuyện. */
export const TAM_GOI_Y = 3.5;
/** Tầm bấm / chạm trúng NPC còn mở hội thoại (m) - xa hơn thì cú bấm rơi xuống đất (bấm-để-đi như thường). */
export const TAM_BAM = 8;
/** Thân NPC cho tia chọn: trụ đứng bán kính / chiều cao (m) - rộng hơn thân thật một chút cho dễ chạm trên điện thoại. */
export const BAN_KINH_CHON = 0.55;
export const CAO_CHON = 1.9;
/** Dấu đặt cao hơn chân NPC (m) và biên độ / tần số nhún. */
export const CAO_DAU = 2.25;
export const BIEN_NHUN = 0.08;
const TAN_NHUN = 2.4;

export type DauNpc = '?' | '!';

/** NPC có câu hỏi (một nút thoại bất kỳ có `cauHoiIds`). */
export const coCauHoi = (npc: Pick<Npc, 'thoai'>): boolean => npc.thoai.some((n) => Boolean(n.cauHoiIds?.length));

/** Dấu trên đầu: nhiệm vụ ("!") ưu tiên hơn câu hỏi ("?"); NPC chỉ trò chuyện thì không có dấu. */
export const dauCuaNpc = (npc: Pick<Npc, 'thoai'>, coNhiemVu = false): DauNpc | null => (coNhiemVu ? '!' : coCauHoi(npc) ? '?' : null);

/** Độ nhún của dấu ở thời điểm `t` giây; `pha` lệch theo NPC để cả đám không nhún cùng nhịp. */
export const nhunDau = (t: number, pha: number): number => Math.sin(t * TAN_NHUN + pha) * BIEN_NHUN;

/** Pha nhún tất định từ mã NPC. */
export const phaTuMa = (ma: string): number => {
  let h = 0;
  for (let i = 0; i < ma.length; i += 1) h = (Math.imul(h, 31) + ma.charCodeAt(i)) | 0;
  return ((h >>> 0) % 628) / 100;
};

export interface ViTriNpc { readonly x: number; readonly y: number; readonly z: number }

/**
 * Tia (gốc `o`, hướng `d` đã chuẩn hóa) cắt trụ đứng của NPC nào gần nhất trong `toiDa` m: trả chỉ số trong `ds`, -1 = không trúng.
 * Trụ: tâm (x, z), từ chân y tới y + `cao`, kèm nắp trên (camera nhìn từ trên xuống trúng đầu). THUẦN, không cấp phát.
 */
export const tiaTrungNpc = (
  ox: number, oy: number, oz: number, dx: number, dy: number, dz: number,
  ds: readonly ViTriNpc[], toiDa: number, r = BAN_KINH_CHON, cao = CAO_CHON,
): number => {
  let chon = -1;
  let gan = toiDa;
  const a = dx * dx + dz * dz;
  for (let i = 0; i < ds.length; i += 1) {
    const n = ds[i];
    const px = ox - n.x;
    const pz = oz - n.z;
    const c = px * px + pz * pz - r * r;
    // Thân: nghiệm vào của phương trình bậc hai trên mặt phẳng ngang (gốc nằm trong trụ: nghiệm ra).
    if (a > 1e-12) {
      const b = px * dx + pz * dz;
      const delta = b * b - a * c;
      if (delta >= 0) {
        const can = Math.sqrt(delta);
        let tt = (-b - can) / a;
        if (tt < 0) tt = (-b + can) / a;
        if (tt >= 0 && tt < gan) {
          const y = oy + dy * tt;
          if (y >= n.y && y <= n.y + cao) { gan = tt; chon = i; continue; }
        }
      }
    }
    // Nắp trên.
    if (dy < -1e-9) {
      const tt = (n.y + cao - oy) / dy;
      if (tt >= 0 && tt < gan) {
        const qx = px + dx * tt;
        const qz = pz + dz * tt;
        if (qx * qx + qz * qz <= r * r) { gan = tt; chon = i; }
      }
    }
  }
  return chon;
};

/** NPC gần (x, z) nhất trong `banKinh` m (mặt phẳng ngang): chỉ số, -1 = không có. */
export const npcGanNhat = (ds: readonly { readonly x: number; readonly z: number }[], x: number, z: number, banKinh: number): number => {
  let chon = -1;
  let gan = banKinh;
  for (let i = 0; i < ds.length; i += 1) {
    const d = Math.hypot(ds[i].x - x, ds[i].z - z);
    if (d < gan) { gan = d; chon = i; }
  }
  return chon;
};

/** Gợi ý khi đứng gần: màn cảm ứng chỉ chạm; có bàn phím thì cả hai cách. Chuỗi gốc (tiếng Việt) để `t()` dịch. */
export const goiYTroChuyen = (camUng: boolean): string => (camUng ? 'Chạm vào NPC để trò chuyện' : 'Bấm E hoặc bấm vào NPC để trò chuyện');
