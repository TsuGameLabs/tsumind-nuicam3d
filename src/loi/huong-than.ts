/**
 * HƯỚNG THÂN - MỘT NGUỒN SỰ THẬT (kế hoạch U3, 23/10/2026). LÕI THUẦN.
 * Lỗi cũ (tái hiện bằng `tools/thu/dot-u3.mjs`): góc Thứ nhất / Bay chỉ quay HÌNH người theo camera (`nvThat.nhom`) còn hướng thân
 * `nv.rotation.y` giữ hướng cũ -> về Thứ ba hình bật lại hướng cũ (quay mặt vào camera), lưu vị trí / phòng / gọi xe thấy hướng cũ.
 * Nay: thân có MỘT hướng, đích theo chế độ; hình người đọc hướng thân. Đổi góc nhìn / bật bay: camera GIỮ `dk.xoay`, thân xoay MƯỢT
 * (lò xo góc tới hạn, mỗi khung bẻ <= `BUOC_TOI_DA`) về hướng camera đang nhìn.
 *  - Bay / Thứ nhất đi bộ: thân theo hướng camera (`xoay`) - hai tay luôn ở trước mặt.
 *  - Thứ ba đang đi: thân theo hướng đi, TỨC THỜI như trước (cảm giác điều khiển cũ, test cũ).
 *  - Thứ ba đứng yên: giữ.
 */
import { buocLoXoGoc, quyGoc, type LoXo } from './chuyen-canh';

export const OMEGA_THAN = 12;
/** Trần bẻ mỗi khung (rad) - máy 1-3 khung/giây vẫn không giật nửa vòng trong một khung. */
export const BUOC_TOI_DA = 0.3;

export interface TrangThaiThan {
  bay: boolean;
  /** Thứ nhất + đi bộ thường (không bơi / trườn / động tác / dù). */
  thuNhat: boolean;
  dangDi: boolean;
  /** Hướng đi (rad, cùng quy ước `nv.rotation.y`) khi `dangDi`. */
  huongDi: number;
  /** `dk.xoay` - hướng camera đang nhìn. */
  xoay: number;
  than: number;
}

export const theoCamera = (s: Pick<TrangThaiThan, 'bay' | 'thuNhat'>): boolean => s.bay || s.thuNhat;

export const huongThanDich = (s: TrangThaiThan): number => (theoCamera(s) ? s.xoay : s.dangDi ? s.huongDi : s.than);

/** Lò xo góc tới hạn tới `dich` (đường ngắn nhất), mỗi khung bẻ <= `tran` rad. Dùng chung thân người chơi, người đi bộ NPC, xe NPC. */
export const xoayMuot = (lx: LoXo, dich: number, omega: number, dt: number, tran = BUOC_TOI_DA): LoXo => {
  const n = buocLoXoGoc(lx, dich, omega, dt);
  const d = n.x - lx.x;
  if (Math.abs(d) <= tran) return { x: quyGoc(n.x), v: n.v };
  return { x: quyGoc(lx.x + Math.sign(d) * tran), v: Math.sign(d) * Math.min(Math.abs(n.v), tran / Math.max(dt, 1e-3)) };
};

/** Một bước hướng thân. Thứ ba đang đi -> tức thời; theo camera -> lò xo có trần; còn lại giữ. Kết quả trong (-pi, pi]. */
export const buocThan = (lx: LoXo, s: TrangThaiThan, dt: number): LoXo => {
  const dich = huongThanDich(s);
  if (!theoCamera(s)) return s.dangDi ? { x: quyGoc(dich), v: 0 } : { x: quyGoc(lx.x), v: 0 };
  return xoayMuot(lx, dich, OMEGA_THAN, dt);
};
