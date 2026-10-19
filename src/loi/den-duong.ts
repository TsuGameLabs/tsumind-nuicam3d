/**
 * ĐÈN ĐƯỜNG (đợt 5 P5) - phần THUẦN: kích thước cột / cần / vùng sáng theo bề rộng đường, hướng cần ra lòng đường, chọn đèn gần nhất.
 *
 * Gốc rễ lỗi "cần đèn chữ L quay vào vỉa hè" (17/10/2026): `datDoc` trả `huong` sao cho (-sin, -cos) trùng PHÁP TUYẾN đi RA khỏi tim
 * đường (từ tim đường tới chân cột) - mà mô hình cột vẽ cần theo -Z của chính nó. Cần phải quay NGƯỢC pháp tuyến: `huong + PI`.
 */
export interface ThongSoDenDuong {
  /** Chiều cao cột (m). */ cao: number;
  /** Độ vươn của cần ra phía lòng đường (m). */ can: number;
  /** Bán kính vùng sáng trên mặt đường (m) - cột càng cao vùng sáng càng rộng. */ banKinh: number;
  /** Cường độ đèn chiếu thật (candela, three.js vật lý) - giữ độ rọi ở tâm vùng sáng gần như nhau giữa các cỡ cột. */ cuongDo: number;
  /** Hệ số phóng của mô hình cột chuẩn 8 m (cột, cần, chụp đèn to lên cùng cột). */ ti: number;
}

/** Đường hẹp 8 m, đường 6-9 m cột 10 m, đường rộng >= 9 m cột 12 m (cỡ cột đèn đường thật ở Việt Nam: 6-14 m). */
export const thongSoDenDuong = (rongDuong: number): ThongSoDenDuong => {
  const cao = rongDuong >= 9 ? 12 : rongDuong >= 6 ? 10 : 8;
  const ti = cao / 8;
  // Đợt 9 Q7 (Z28, G2): cường độ đèn thật 70 -> 24 (nhân ti^2) - đèn thật chỉ có ở 2-4 cột gần người chơi; mạnh gấp mấy lần vùng sáng
  // giả của các cột còn lại thì mặt đường bị "CHIA ĐÔI": một đoạn chói, đoạn kế tối hẳn với mép gần như thẳng.
  return { cao, ti, can: 1.55 * ti, banKinh: cao * 1.55, cuongDo: 24 * ti * ti };
};

/** Hướng mô hình cột sao cho cần vươn RA lòng đường (xem đầu tệp). */
export const huongCanRaDuong = (huongDatDoc: number): number => huongDatDoc + Math.PI;

/** Điểm dưới chụp đèn (tâm vùng sáng) của một cột có hướng mô hình `huong` (cần theo -Z của mô hình). */
export const tamVungSang = (x: number, z: number, huong: number, can: number): { x: number; z: number } => ({ x: x - Math.sin(huong) * can, z: z - Math.cos(huong) * can });

/** `n` chỉ số đèn gần (x, z) nhất trong bán kính `r` - cho đèn chiếu THẬT (đắt, chỉ vài cái). THUẦN. */
export const chonDenGan = (ds: ReadonlyArray<{ x: number; z: number }>, x: number, z: number, n: number, r: number): number[] =>
  ds.map((d, i) => ({ i, k: Math.hypot(d.x - x, d.z - z) })).filter((o) => o.k < r).sort((a, b) => a.k - b.k).slice(0, n).map((o) => o.i);

/** Số đèn chiếu thật theo mức đồ họa (Thấp 0 - chỉ quầng + vùng sáng giả). Bóng đổ chỉ đèn gần nhất ở mức Cao. */
export const DEN_THAT: Record<'thap' | 'vua' | 'cao', { so: number; bong: boolean }> = { thap: { so: 0, bong: false }, vua: { so: 2, bong: false }, cao: { so: 4, bong: true } };
