/**
 * BẬC CỔNG + DỐC CHO XE (đợt 3 ngày 14/10/2026, Phase 9) - phần THUẦN. Công trình đặt ở độ cao CAO NHẤT của bốn góc khuôn viên
 * (`the-gioi/cong-trinh.ts`) nên trên đất dốc mặt sân có thể cao hơn mặt đường trước cổng cả mét - trước đây người chơi phải nhảy lên,
 * xe không lên được. Nay chênh trên `CHENH_TOI_THIEU` thì dựng ở chính giữa cổng:
 *  - BẬC THANG rộng 4,6 m, mỗi bậc cao <= 15 cm, sâu 32 cm, từ mép sân đi ra;
 *  - DỐC cho xe rộng 2,6 m ở bên phải cổng, độ dốc ~ 1:6 (9,5 độ).
 * Trả tam giác (x, y, z liền nhau) + màu theo đỉnh; mặt trên ngửa lên (dùng làm vật cản FIX_INTERNAL_EDGES được).
 */
import { noiVao } from './mang';
export const CHENH_TOI_THIEU = 0.15;
export const CAO_BAC = 0.15;
export const SAU_BAC = 0.32;
export const DOC_XE = 6;
/** Đợt 9 Q3: cầu thang dài nhất (bậc) và chênh lớn nhất còn dựng dốc xe (m). */
export const SO_BAC_TOI_DA = 160;
export const CAO_BAC_DOC = 0.19;
export const DOC_XE_TOI_DA = 2.5;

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
  const tg = (a: number[], b: number[], d: number[], m: number[]) => { vt.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]); for (let k = 0; k < 3; k += 1) noiVao(mau, m); };
  // Mặt ngang ngửa lên: thứ tự (a, b, d) với a -> b đi ra ngoài, a -> d sang phải cho pháp tuyến +y.
  const ngang = (t0: number, t1: number, p0: number, p1: number, y: number, m: number[]) => {
    const [a, b, d, e] = [diem(t0, p0, y), diem(t1, p0, y), diem(t0, p1, y), diem(t1, p1, y)];
    tg(a, d, b, m); tg(b, d, e, m);
  };
  const dung = (t: number, p0: number, p1: number, y0: number, y1: number, m: number[]) => {
    const [a, b, d, e] = [diem(t, p0, y0), diem(t, p1, y0), diem(t, p0, y1), diem(t, p1, y1)];
    // Đợt 9 Q3 (Z13): pháp tuyến quay RA NGOÀI (về phía người đi lên). Bản cũ (a, b, d) quay vào công trình - `FIX_INTERNAL_EDGES`
    // coi lưới là CÓ HƯỚNG nên người đi bộ chạm mặt sau của mặt đứng, viên nang kẹt lơ lửng trên mép bậc thứ 3-4 (chỉ chạy mới lên).
    tg(a, d, b, m); tg(b, d, e, m);
  };
  const dat = caoTai(diem(1.5, 0, 0)[0], diem(1.5, 0, 0)[2]);
  const chenh = c.ySan - dat;
  if (chenh < CHENH_TOI_THIEU) return { vt, mau, soBac: 0 };
  // Cao mỗi bậc: chia đều chênh lệch đo ở chân cổng (đất bằng: đúng như trước). Đợt 9 Q3 (Z13): bậc chạy RA cho tới khi CHẠM ĐẤT THẬT
  // dọc lối đi (sườn núi đổ xuống xa hơn chân cổng - chùa trên núi sân cao 14 m: bản cũ dừng sau số bậc tính theo một điểm nên cầu thang
  // LƠ LỬNG, người đi bên dưới gầm), và có THÀNH hai bên xuống tới đất (không chui gầm được, không thấy bậc rỗng).
  const h = chenh / Math.ceil(chenh / CAO_BAC);
  const datTai = (t: number, p: number) => { const q = diem(t, p, 0); return caoTai(q[0], q[2]); };
  let so = 0;
  let yTruoc = c.ySan;
  for (let k = 0; k < SO_BAC_TOI_DA; k += 1) {
    const [t0, t1] = [k * SAU_BAC, (k + 1) * SAU_BAC];
    // Đất đổ xuống NHANH hơn cầu thang (dốc dưới bậc > 80% độ cao bậc) mà bậc còn cao hơn đất: bậc dốc hơn (tối đa `CAO_BAC_DOC`) để
    // cầu thang đuổi kịp mặt đất - không thì cầu thang càng xa càng lơ lửng.
    const [g0, g1] = [datTai(t0, 0), datTai(t1, 0)];
    const hk = yTruoc - h > g1 + 0.02 && g0 - g1 > h * 0.8 ? Math.min(CAO_BAC_DOC, Math.max(h, yTruoc - g1)) : h;
    const y = yTruoc - hk;
    yTruoc = y;
    const chamDat = y <= Math.max(datTai((t0 + t1) / 2, 0), datTai(t1, 0)) + 0.02;
    ngang(t0, t1 + (chamDat ? 0.3 : 0), -2.3, 2.3, y, SAN);
    // Bậc cuối không chạm đất (hết `SO_BAC_TOI_DA`): mặt đứng xuống tới đất.
    dung(t1, -2.3, 2.3, chamDat || k < SO_BAC_TOI_DA - 1 ? y - hk : Math.min(datTai(t1, 0), y - hk) - 0.3, y, BEN);
    for (const p of [-2.3, 2.3]) {
      const y0 = Math.min(datTai(t0, p), datTai(t1, p)) - 0.3;
      if (y - y0 < 0.05) continue;
      // Thành bên quay ra ngoài cầu thang (phải: +r, trái: -r).
      const [a, b, e, g] = [diem(t0, p, y0), diem(t1, p, y0), diem(t0, p, y), diem(t1, p, y)];
      if (p > 0) { tg(a, b, e, BEN); tg(b, g, e, BEN); } else { tg(a, e, b, BEN); tg(b, e, g, BEN); }
    }
    so = k + 1;
    if (chamDat) break;
  }
  // Dốc xe: mặt nghiêng từ mép sân xuống đất (chân dốc chôn 5 cm). Chênh lớn (sân trên sườn núi) thì không dựng - dốc 1:6 dài hàng
  // chục mét treo trên không.
  if (chenh > DOC_XE_TOI_DA) return { vt, mau, soBac: so };
  const dai = Math.max(1.5, chenh * DOC_XE);
  const [p0, p1] = [2.6, 5.2];
  const [a, b, d, e] = [diem(0, p0, c.ySan), diem(dai, p0, dat - 0.05), diem(0, p1, c.ySan), diem(dai, p1, dat - 0.05)];
  tg(a, d, b, SAN); tg(b, d, e, SAN);
  // Thành dốc hai bên (tam giác đứng).
  for (const p of [p0, p1]) tg(diem(0, p, c.ySan), diem(0, p, dat - 0.3), diem(dai, p, dat - 0.05), BEN);
  return { vt, mau, soBac: so };
};
