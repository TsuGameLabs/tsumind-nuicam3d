/**
 * BẬC CỔNG + DỐC CHO XE (đợt 3 ngày 14/10/2026, Phase 9) - phần THUẦN. Công trình đặt ở độ cao CAO NHẤT của bốn góc khuôn viên
 * (`the-gioi/cong-trinh.ts`) nên trên đất dốc mặt sân có thể cao hơn mặt đường trước cổng cả mét - trước đây người chơi phải nhảy lên,
 * xe không lên được. Nay chênh trên `CHENH_TOI_THIEU` thì dựng ở chính giữa cổng:
 *  - BẬC THANG rộng 4,6 m, mỗi bậc cao <= 15 cm, sâu 32 cm, từ mép sân đi ra;
 *  - DỐC cho xe rộng 2,6 m ở bên phải cổng, độ dốc ~ 1:6 (9,5 độ).
 * Trả tam giác (x, y, z liền nhau) + màu theo đỉnh; mặt trên ngửa lên (dùng làm vật cản FIX_INTERNAL_EDGES được).
 */
export const CHENH_TOI_THIEU = 0.15;
export const CAO_BAC = 0.15;
export const SAU_BAC = 0.32;
export const DOC_XE = 6;

export interface DauVaoBac {
  x: number; z: number; huong: number; sau: number; rong: number;
  /** Độ cao MẶT SÂN (đỉnh bệ móng). */
  ySan: number;
}

const SAN: [number, number, number] = [0.72, 0.7, 0.64];
const BEN: [number, number, number] = [0.6, 0.58, 0.53];

export const dungBacCong = (c: DauVaoBac, caoTai: (x: number, z: number) => number): { vt: number[]; mau: number[]; soBac: number } => {
  const vt: number[] = [];
  const mau: number[] = [];
  // Hệ riêng: trước = (-sin, -cos) * h, phải = (cos, -sin) * h.
  const [fx, fz] = [-Math.sin(c.huong), -Math.cos(c.huong)];
  const [rx, rz] = [Math.cos(c.huong), -Math.sin(c.huong)];
  const diem = (t: number, p: number, y: number): [number, number, number] => [c.x + fx * (c.sau / 2 + t) + rx * p, y, c.z + fz * (c.sau / 2 + t) + rz * p];
  const tg = (a: number[], b: number[], d: number[], m: number[]) => { vt.push(...a, ...b, ...d); for (let k = 0; k < 3; k += 1) mau.push(...m); };
  // Mặt ngang ngửa lên: thứ tự (a, b, d) với a -> b đi ra ngoài, a -> d sang phải cho pháp tuyến +y.
  const ngang = (t0: number, t1: number, p0: number, p1: number, y: number, m: number[]) => {
    const [a, b, d, e] = [diem(t0, p0, y), diem(t1, p0, y), diem(t0, p1, y), diem(t1, p1, y)];
    tg(a, d, b, m); tg(b, d, e, m);
  };
  const dung = (t: number, p0: number, p1: number, y0: number, y1: number, m: number[]) => {
    const [a, b, d, e] = [diem(t, p0, y0), diem(t, p1, y0), diem(t, p0, y1), diem(t, p1, y1)];
    tg(a, b, d, m); tg(b, e, d, m);
  };
  const dat = caoTai(diem(1.5, 0, 0)[0], diem(1.5, 0, 0)[2]);
  const chenh = c.ySan - dat;
  if (chenh < CHENH_TOI_THIEU) return { vt, mau, soBac: 0 };
  const so = Math.ceil(chenh / CAO_BAC);
  const h = chenh / so;
  for (let k = 0; k < so; k += 1) {
    const y = c.ySan - h * (k + 1);
    ngang(k * SAU_BAC, (k + 1) * SAU_BAC + (k === so - 1 ? 0.3 : 0), -2.3, 2.3, y, SAN);
    dung((k + 1) * SAU_BAC, -2.3, 2.3, y - h, y, BEN);
  }
  // Dốc xe: mặt nghiêng từ mép sân xuống đất (chân dốc chôn 5 cm).
  const dai = Math.max(1.5, chenh * DOC_XE);
  const [p0, p1] = [2.6, 5.2];
  const [a, b, d, e] = [diem(0, p0, c.ySan), diem(dai, p0, dat - 0.05), diem(0, p1, c.ySan), diem(dai, p1, dat - 0.05)];
  tg(a, d, b, SAN); tg(b, d, e, SAN);
  // Thành dốc hai bên (tam giác đứng).
  for (const p of [p0, p1]) tg(diem(0, p, c.ySan), diem(0, p, dat - 0.3), diem(dai, p, dat - 0.05), BEN);
  return { vt, mau, soBac: so };
};
