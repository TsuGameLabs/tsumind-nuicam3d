/**
 * CAMERA MƯỢT (đợt 5 Phase P2) - phần THUẦN: lò xo tắt dần tới hạn + chuyển cảnh có dễ vào / dễ ra.
 *
 * Vì sao lò xo tới hạn thay cho `x += (đích - x) * min(1, dt * k)`: cách cũ phụ thuộc tốc độ khung (máy 20 khung/giây và 120
 * khung/giây cho hai đường cong khác nhau) và đổi hướng GẬP góc khi đích đổi đột ngột (bẻ lái) - camera đứng khựng một khung rồi
 * vọt. Lò xo tới hạn có VẬN TỐC: đích đổi thì camera tăng tốc mượt theo, không vượt quá đích, và nghiệm đóng (không tích phân từng
 * bước) nên cùng một kết quả ở mọi tốc độ khung.
 */

export interface LoXo { x: number; v: number }

/** Một bước của lò xo tắt dần tới hạn về `dich`, tần số riêng `omega` (rad/giây; thời gian ổn định ~ 4 / omega). */
export const buocLoXo = (s: LoXo, dich: number, omega: number, dt: number): LoXo => {
  if (dt <= 0) return s;
  const lech = s.x - dich;
  const tam = (s.v + omega * lech) * dt;
  const e = Math.exp(-omega * dt);
  return { x: dich + (lech + tam) * e, v: (s.v - omega * tam) * e };
};

/** Góc về (-pi, pi]. */
export const quyGoc = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Lò xo cho GÓC: đi đường ngắn nhất tới `dich` (không quay vòng 350 độ khi đích qua mốc +-pi). */
export const buocLoXoGoc = (s: LoXo, dich: number, omega: number, dt: number): LoXo => {
  const gan = s.x + quyGoc(dich - s.x);
  return buocLoXo(s, gan, omega, dt);
};

/** Dễ vào - dễ ra (bậc ba). */
export const deMem = (t: number): number => {
  const k = Math.max(0, Math.min(1, t));
  return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
};

/**
 * Thời lượng một lượt chuyển cảnh (giây) theo quãng camera phải đi (m) và góc phải quay (rad): 0,55 - 1,6 giây. Người dùng bật
 * "giảm chuyển động" thì 0 (nhảy thẳng tới đích).
 */
export const thoiGianChuyen = (quang: number, goc: number, giamChuyenDong: boolean): number =>
  (giamChuyenDong ? 0 : Math.max(0.55, Math.min(1.6, 0.45 + quang * 0.03 + Math.abs(goc) * 0.22)));

/** Độ nâng của đường bay camera ở pha `e` (0..1): cung lên giữa đường để không chui qua đầu nhân vật / nóc xe. */
export const nangCung = (e: number, quang: number): number => Math.min(2.5, quang * 0.12) * Math.sin(Math.PI * Math.max(0, Math.min(1, e)));

/**
 * Giá camera GÓC NHÌN THỨ NHẤT trên xe: mắt người lái trong HỆ XE (đơn vị mét, mũi xe là -Z). Ngồi: mắt cao ~0,44 chiều cao người
 * trên mặt yên, lùi 0,2 m (vô lăng / tay lái và hai tay nằm nửa dưới khung). Xe hai bánh: người ngả về trước nên mắt nhích lên trước.
 */
export const matNguoiLai = (yen: { x: number; y: number; z: number }, caoNguoi: number, haiBanh: boolean): { x: number; y: number; z: number } => ({
  x: yen.x,
  y: yen.y + caoNguoi * (haiBanh ? 0.42 : 0.44),
  z: yen.z + (haiBanh ? -0.02 : 0.2),
});

/** Tỉ lệ góc nghiêng cua của xe hai bánh truyền sang camera (người lái thật giữ đầu gần thẳng; 100% gây chóng mặt). */
export const TI_LE_NGHIENG_CAMERA = 0.35;
