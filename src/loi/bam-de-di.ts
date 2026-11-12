/**
 * BẤM / CHẠM ĐỂ ĐI (H3, 26/10/2026) - LÕI THUẦN. CAM1 (11/11/2026) ĐẢO: chỉ ở Góc nhìn thứ BA (trước là thứ nhất):
 *   - `laBam`: phân biệt BẤM với KÉO xoay camera - một ngón / chuột trái, dời < `DOI_TOI_DA` px CSS và giữ < `GIU_TOI_DA` ms;
 *   - `buocTheoDuong`: đi theo các điểm của `loi/tim-duong.ts` bằng CHÍNH bộ điều khiển đi bộ (trả hướng thế giới như phím đi);
 *     tới gần điểm cuối thì chậm dần; không nhích lại gần điểm kế quá `GIAY_KET` giây -> kẹt (dừng, báo nhẹ);
 *   - `buocBayToi`: đang bay -> bay THẲNG tới trên điểm bấm, giữ độ cao, rồi lơ lửng;
 *   - `nenHuy`: phím / cần điều khiển / nhảy chạm vào là HỦY ngay.
 * Không cấp phát: trạng thái và đầu ra là đối tượng tạo một lần.
 */
export const DOI_TOI_DA = 6;
export const GIU_TOI_DA = 350;
export const TOI_GIUA = 0.6;
export const TOI_CUOI = 0.35;
export const GIAY_KET = 2.5;
/** Còn xa hơn ngần này mét thì chạy (Shift), gần thì đi. */
export const XA_THI_CHAY = 20;

export const laBam = (dx: number, dy: number, ms: number, soNgon: number): boolean =>
  soNgon === 1 && Math.hypot(dx, dy) < DOI_TOI_DA && ms < GIU_TOI_DA;

export const nenHuy = (ngang: number, doc: number, nhay: boolean): boolean => nhay || Math.abs(ngang) > 0.15 || Math.abs(doc) > 0.15;

export interface TheoDuong {
  chiSo: number;
  /** Khoảng cách nhỏ nhất tới điểm kế đã đạt và thời gian không tiến bộ (giây). */
  gan: number;
  dung: number;
  /** Đầu ra: hướng thế giới (độ dài <= 1), chạy, xong, kẹt. */
  hx: number;
  hz: number;
  chay: boolean;
  xong: boolean;
  ket: boolean;
}

export const taoTheoDuong = (): TheoDuong => ({ chiSo: 0, gan: Infinity, dung: 0, hx: 0, hz: 0, chay: false, xong: false, ket: false });

export const datLaiTheoDuong = (s: TheoDuong): void => {
  s.chiSo = 0; s.gan = Infinity; s.dung = 0; s.hx = 0; s.hz = 0; s.chay = false; s.xong = false; s.ket = false;
};

/** Một bước theo đường `diem` (cặp x, z; `so` điểm) từ vị trí (x, z). Ghi kết quả vào `s`. THUẦN. */
export const buocTheoDuong = (s: TheoDuong, diem: ArrayLike<number>, so: number, x: number, z: number, dt: number): void => {
  s.hx = 0; s.hz = 0; s.chay = false;
  if (s.xong || s.ket) return;
  // Bỏ qua điểm giữa đã tới (có thể tới nhiều điểm trong một khung khi khung dài).
  for (;;) {
    if (s.chiSo >= so) { s.xong = true; return; }
    const cuoi = s.chiSo === so - 1;
    const d = Math.hypot(diem[s.chiSo * 2] - x, diem[s.chiSo * 2 + 1] - z);
    if (d > (cuoi ? TOI_CUOI : TOI_GIUA)) break;
    s.chiSo += 1; s.gan = Infinity; s.dung = 0;
  }
  const tx = diem[s.chiSo * 2] - x;
  const tz = diem[s.chiSo * 2 + 1] - z;
  const d = Math.hypot(tx, tz);
  if (d < s.gan - 0.25) { s.gan = d; s.dung = 0; } else { s.dung += dt; if (s.dung > GIAY_KET) { s.ket = true; return; } }
  // Quãng còn lại (tới điểm kế + các đoạn sau) quyết định đi / chạy và chậm dần ở cuối.
  let con = d;
  for (let i = s.chiSo + 1; i < so; i += 1) con += Math.hypot(diem[i * 2] - diem[i * 2 - 2], diem[i * 2 + 1] - diem[i * 2 - 1]);
  const doLon = Math.min(1, Math.max(0.35, con / 1.2));
  s.hx = (tx / d) * doLon; s.hz = (tz / d) * doLon;
  s.chay = con > XA_THI_CHAY;
};

/**
 * Bay tới (dx, dz) giữ độ cao: dời (x, z) tối đa `toc * dt`, giảm tốc trong 6 m cuối. Ghi vào `ra`, trả `true` khi đã tới. THUẦN.
 */
export const buocBayToi = (x: number, z: number, dx: number, dz: number, toc: number, dt: number, ra: { x: number; z: number }): boolean => {
  const tx = dx - x;
  const tz = dz - z;
  const d = Math.hypot(tx, tz);
  if (d < 0.2) { ra.x = dx; ra.z = dz; return true; }
  const b = Math.min(d, toc * dt * Math.min(1, Math.max(0.25, d / 6)));
  ra.x = x + (tx / d) * b; ra.z = z + (tz / d) * b;
  return false;
};

/** Góc `xoay` của camera (quy ước `dk.xoay`: tiến = (-sin, -cos)) nhìn theo hướng thế giới (hx, hz). */
export const xoayTheoHuong = (hx: number, hz: number): number => Math.atan2(-hx, -hz);
