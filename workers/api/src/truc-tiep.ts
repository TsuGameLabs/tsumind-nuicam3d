/**
 * Phase SEC2: KÊNH ĐẨY SỰ KIỆN AN NINH TỚI TRẠM (`TramAnNinh` trong Worker phòng). Dùng chung Worker api (`index.ts` đặt kênh = Service
 * Binding `PHONG.dayAnNinh`) và Worker phòng (gọi thẳng Durable Object của chính nó). Lõi gom: `taoBoGom` (`src/loi/an-ninh-tong-hop.ts`).
 *
 *  - Gom 2 s / isolate rồi gửi MỘT lô (không một lượt RPC mỗi sự kiện).
 *  - Trạm trả số người đang xem; 0 -> isolate NGHỈ ĐẨY 10 s (không ai mở thẻ An ninh thì gần như không tốn lượt Durable Object). Studio
 *    mới nối bù phần lỡ bằng một lượt hỏi REST sau 12 s (`src/studio/an-ninh-truc-tiep.ts`).
 *  - Kênh vắng (chưa deploy Worker phòng mới, phép thử) -> bỏ qua im lặng.
 */
import { taoBoGom, type BoGom, type DongTrucTiep } from '../../../src/loi/an-ninh-tong-hop';

export type KenhTrucTiep = (ds: DongTrucTiep[]) => Promise<number>;
export const NGHI_KHI_VANG = 10_000;

let kenh: KenhTrucTiep | null = null;
let nghiDen = 0;
// MỘT bộ gom / isolate; gửi qua kênh HIỆN TẠI (binding có thể là đối tượng mới mỗi yêu cầu - không tạo lại bộ gom, không mất lô dở).
const bo: BoGom<DongTrucTiep> = taoBoGom<DongTrucTiep>(async (ds) => {
  if (!kenh) return;
  const n = await kenh(ds);
  if (n === 0) nghiDen = Date.now() + NGHI_KHI_VANG;
});

/** Đặt kênh cho isolate (gọi đầu mỗi yêu cầu - rẻ). */
export const datKenhTrucTiep = (k: KenhTrucTiep | null): void => { kenh = k; };

/** Phép thử: bắt đầu sạch. */
export const datLaiTrucTiep = (): void => { kenh = null; nghiDen = 0; };

/** Đẩy một dòng (Promise cho `waitUntil`); không kênh / đang nghỉ -> xong ngay. */
export const dayTrucTiep = (d: DongTrucTiep, bayGio = Date.now()): Promise<void> => {
  if (!kenh || bayGio < nghiDen) return Promise.resolve();
  return bo.them(d);
};
