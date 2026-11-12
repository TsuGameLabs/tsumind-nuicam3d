/**
 * VA CHẠM CỦA MÔ HÌNH ĐẶT TỪ STUDIO (VL1, 11/11/2026 - kế hoạch 11/11 mục 4 "Va chạm") - phần THUẦN.
 *
 * Lỗi người dùng báo: "mô hình đặt ở studio thì đi xuyên qua". Gốc: mẫu có >= 40 bản được gộp thành MỘT `InstancedMesh` cho nhẹ
 * (đợt 9 Q15) và nhánh đó KHÔNG thêm vật cản nào - chỉ nhánh "từng bản" mới gọi `vaCham`. Nay suy hình va chạm từ BAO của mẫu
 * (tính MỘT lần cho mỗi mẫu) rồi đặt một hộp / trụ cho từng bản: rẻ hơn lưới tam giác rất nhiều mà người / xe không đi xuyên nữa.
 *
 * `userData.vaCham` trong mô hình (`.glb`) cho người dựng chọn: `luoi` (lưới tam giác thật), `hop`, `tru`, `khong` (vật trang trí
 * như cỏ, hoa - đi xuyên được).
 */
export type KieuVaCham = 'luoi' | 'hop' | 'tru' | 'khong';
const CAC_KIEU: readonly KieuVaCham[] = ['luoi', 'hop', 'tru', 'khong'];

/** Số bản tối thiểu để gộp thành `InstancedMesh` (phải khớp `dung-the-gioi.ts`). */
export const BAN_GOP = 40;

/**
 * Kiểu va chạm của một mẫu. Người dựng ghi rõ thì theo; không thì mẫu GỘP (>= 40 bản) dùng `hop` - lưới tam giác của 40+ bản làm
 * nặng thế giới vật lý - còn mẫu ít bản giữ `luoi` như trước. THUẦN.
 */
export const docKieuVaCham = (v: unknown, soBan: number): KieuVaCham =>
  (CAC_KIEU.includes(v as KieuVaCham) ? (v as KieuVaCham) : soBan >= BAN_GOP ? 'hop' : 'luoi');

export interface Bao { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number }
export interface DatBan { x: number; y: number; z: number; xoay: number; co: number }

/**
 * Hộp va chạm (đã quay quanh trục Y) cho MỘT bản của mẫu: bao của mẫu ở hệ riêng, nhân tỉ lệ `co`, dời tới `(x, y, z)`.
 * `(x, y, z)` của bản là CHÂN mô hình (`dung-the-gioi.ts` đặt `position` ở mặt đất) nên tâm hộp phải nhích lên theo bao. THUẦN.
 */
export const hopTuBao = (bao: Bao, dat: DatBan): { x: number; y: number; z: number; nuaX: number; nuaY: number; nuaZ: number; huong: number } => {
  const k = dat.co;
  const nuaX = Math.max(0.03, ((bao.maxX - bao.minX) / 2) * k);
  const nuaY = Math.max(0.03, ((bao.maxY - bao.minY) / 2) * k);
  const nuaZ = Math.max(0.03, ((bao.maxZ - bao.minZ) / 2) * k);
  // Tâm bao trong hệ mẫu, quay theo `xoay` rồi cộng vào chỗ đặt.
  const cx = ((bao.minX + bao.maxX) / 2) * k;
  const cz = ((bao.minZ + bao.maxZ) / 2) * k;
  const s = Math.sin(dat.xoay);
  const c = Math.cos(dat.xoay);
  return {
    x: dat.x + cx * c + cz * s,
    y: dat.y + ((bao.minY + bao.maxY) / 2) * k,
    z: dat.z - cx * s + cz * c,
    nuaX, nuaY, nuaZ, huong: dat.xoay,
  };
};

/** Trụ đứng cho một bản: bán kính = nửa cạnh ngang LỚN hơn, cao theo bao. `(x, y, z)` là CHÂN trụ. THUẦN. */
export const truTuBao = (bao: Bao, dat: DatBan): { x: number; y: number; z: number; r: number; cao: number } => {
  const h = hopTuBao(bao, dat);
  return { x: h.x, y: h.y - h.nuaY, z: h.z, r: Math.max(0.05, Math.max(h.nuaX, h.nuaZ)), cao: Math.max(0.06, h.nuaY * 2) };
};

/**
 * Bao có đáng làm vật cản không: mẫu mỏng / thấp (thảm cỏ, vũng nước, vệt sơn) thì KHÔNG - để người chơi đi qua tự nhiên.
 * Ngưỡng 0,25 m: thấp hơn bậc tự bước của nhân vật. THUẦN.
 */
export const dangLamVatCan = (bao: Bao, co: number): boolean => (bao.maxY - bao.minY) * co >= 0.25;
