/**
 * ĐỘNG TÁC TẠI CHỖ (đợt 3 ngày 14/10/2026, Phase 5) - phần THUẦN. Người chơi chọn ở nút "Động tác"; nhân vật làm động tác đó cho tới
 * khi bấm phím đi / kéo cần điều khiển / nhảy / lên xe / bay. Tên `ma` là tên hoạt ảnh trong tệp nhân vật (`tools/blender/nhan-vat.py`).
 *
 * `tuThe` quyết định bản đồ đặt CẢ THÂN thế nào (hoạt ảnh chỉ xoay xương, gốc vẫn ở bàn chân):
 *  - `dung`: như thường.
 *  - `nam-ngua`: nằm ngửa trên đất (ngắm sao) - xoay thân +90 độ quanh trục ngang, mặt nhìn lên trời, nâng bằng độ dày lưng.
 *  - `ngoi-dat`: ngồi bệt (thiền) - hạ cả thân xuống cho mông chạm đất.
 *  - `nhay-day`: đứng, nhún nảy theo nhịp, có sợi dây quay quanh người.
 */
export type MaDongTac = 'ngam-sao' | 'vo' | 'nhay-mua' | 'nhay-day' | 'the-duc' | 'yoga' | 'thien' | 'nam' | 'bo';
export type TuThe = 'dung' | 'nam-ngua' | 'ngoi-dat' | 'nhay-day' | 'nam-sap' | 'bo';
export const DONG_TAC: Array<{ ma: MaDongTac; nhan: string; tuThe: TuThe }> = [
  { ma: 'ngam-sao', nhan: 'Ngắm sao', tuThe: 'nam-ngua' },
  { ma: 'vo', nhan: 'Múa võ', tuThe: 'dung' },
  { ma: 'nhay-mua', nhan: 'Nhảy hiện đại', tuThe: 'dung' },
  { ma: 'nhay-day', nhan: 'Nhảy dây', tuThe: 'nhay-day' },
  { ma: 'the-duc', nhan: 'Tập thể dục', tuThe: 'dung' },
  { ma: 'yoga', nhan: 'Yoga', tuThe: 'dung' },
  { ma: 'thien', nhan: 'Ngồi thiền', tuThe: 'ngoi-dat' },
  // Đợt 8 P4 (Y7): nằm sấp nghỉ; BÒ bằng tay và gối (tay chân đối) - bò là kiểu ĐI, không thôi khi bấm phím đi (phím Z bật / tắt).
  { ma: 'nam', nhan: 'Nằm nghỉ', tuThe: 'nam-sap' },
  { ma: 'bo', nhan: 'Bò', tuThe: 'bo' },
];
/** Động tác là một KIỂU ĐI (đi được trong lúc làm). */
export const laKieuDi = (ma: MaDongTac | 'khong' | null): boolean => ma === 'bo';
/** Hệ số tốc độ đi khi bò (so với đi bộ). */
export const HE_SO_BO = 0.28;
export const tuTheCua = (ma: MaDongTac | null): TuThe => DONG_TAC.find((d) => d.ma === ma)?.tuThe ?? 'dung';

/**
 * Đặt thân theo tư thế: góc xoay quanh trục ngang (rad, dương = ngửa ra sau) và độ dời đứng (m) theo chiều cao nhân vật `cao`.
 * `pha` = pha của hoạt ảnh (rad) cho nhịp nảy khi nhảy dây. THUẦN.
 */
export const datThan = (tt: TuThe, cao: number, pha: number): { xoayX: number; nangY: number } => {
  if (tt === 'nam-ngua') return { xoayX: Math.PI / 2, nangY: 0.12 * (cao / 1.7) };
  // Ngồi xếp bằng: xương chậu cách đất ~12 cm; lúc đứng xương chậu cao ~53% chiều cao.
  if (tt === 'ngoi-dat') return { xoayX: 0, nangY: -(0.53 * cao - 0.12) };
  if (tt === 'nhay-day') return { xoayX: 0, nangY: 0.11 * Math.abs(Math.sin(pha)) };
  // Nằm sấp: úp mặt xuống (xoay ÂM = chúi về trước), nâng bằng độ dày ngực.
  if (tt === 'nam-sap') return { xoayX: -Math.PI / 2, nangY: 0.13 * (cao / 1.7) };
  // Bò: thân gần nằm ngang (chúi 78 độ), hông cao bằng chiều dài đùi để gối chạm đất, bàn tay chống dưới vai.
  if (tt === 'bo') return { xoayX: -1.36, nangY: 0.47 * (cao / 1.7) };
  return { xoayX: 0, nangY: 0 };
};

/** Đang làm động tác mà người chơi đụng vào điều khiển (đi, nhảy, trườn) thì thôi. THUẦN. */
export const thoiDongTac = (v: { ngang: number; doc: number; nhay: boolean; truon: boolean; tuChay: boolean }, kieuDi = false): boolean =>
  (!kieuDi && Math.hypot(v.ngang, v.doc) > 0.05) || v.nhay || v.truon || v.tuChay;
