/**
 * HOẠT CẢNH LẮP CHONG CHÓNG TRE khi bật Bay tự do (kế hoạch U5, 23/10/2026) - LÕI THUẦN, dựng bằng mã (dáng khung + IK hai tay, không
 * thêm .glb). Dòng thời gian (giây, bản đầy đủ `DAI_LAP`):
 *   0 - 0,8    tay phải thò vào túi quần phải, lấy chong chóng (tiếng sột soạt)
 *   0,8 - 1,4  đưa ra trước ngực, tay trái đón lấy mũ + trục
 *   1,4 - 2,6  lắp cánh vào trục trước mặt: cánh xoay vào khớp, "cạch" ở 2,2
 *   2,6 - 3,3  hai tay giơ lên, gắn lên đỉnh đầu
 *   3,3 - 4,2  tay buông, cánh quay nhanh dần (tiếng vù), người bay lên 1 m
 * H2 (26/10/2026): BỎ camera bay vòng. Góc thứ ba: camera đứng yên (người chơi tự kéo xoay). Góc thứ nhất: ở NGUYÊN trong mắt - cúi
 * nhìn hai tay lấy / lắp chong chóng trước ngực rồi ngước theo lúc đưa lên đầu (`matNgang` trộn theo `matTron` với góc dọc lúc bấm),
 * không chuyển sang thứ ba. Giảm chuyển động: cả dòng thời gian nén còn `DAI_LAP_GIAM`.
 * Hệ tọa độ THÂN (gốc ở chân, x sang PHẢI, y lên, z ra TRƯỚC mặt; mét cho người cao 1,7 m - nhân theo `cao / 1,7`).
 */

export const DAI_LAP = 4.2;
export const DAI_LAP_GIAM = 1.5;
/** Mốc (giây trên dòng thời gian đầy đủ). */
export const MOC = { lay: 0.3, layXong: 0.8, ngucXong: 1.4, cach: 2.2, lapXong: 2.6, gan: 3.3, het: DAI_LAP } as const;

export type V3 = [number, number, number];
export type AmLap = 'lay' | 'cach' | 'vu';

export interface KhungLap {
  /** Giây trên dòng thời gian ĐẦY ĐỦ (đã giãn khi giảm chuyển động). */
  t: number;
  xong: boolean;
  tayPhai: V3; tayTrai: V3;
  /** Độ bám IK 0..1 của từng tay (0 = để hoạt ảnh đứng tự nhiên). */
  bamPhai: number; bamTrai: number;
  /** Mũ + trục (hệ thân) và đã gắn lên đầu chưa (gắn rồi thì nơi gọi đặt theo xương đầu như khi bay). */
  mu: V3; muGan: boolean; hienMu: boolean;
  /** Cánh (hệ thân), góc xoay quanh trục đứng (rad), đã lắp vào trục chưa. */
  canh: V3; gocCanh: number; canhLap: boolean;
  /** Tốc độ quay cánh (rad/giây) - 34 là tốc độ bay. */
  tocQuay: number;
  /** Độ nâng người (m). */
  nang: number;
  /**
   * Góc thứ nhất: góc dọc mắt nên nhìn (rad, dương = cúi xuống, theo `huongNhin`) và độ trộn 0..1 với góc dọc lúc bấm (0 = trả lại
   * người chơi). Góc ngang giữ đúng hướng lúc bấm.
   */
  matNgang: number; matTron: number;
}

const kep01 = (x: number): number => Math.max(0, Math.min(1, x));
const em = (x: number): number => { const k = kep01(x); return k * k * (3 - 2 * k); };
const tron = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const doan = (t: number, a: number, b: number): number => em((t - a) / (b - a));

// Điểm mốc (người 1,7 m). Mảnh luôn BÁM tay đang cầm (trao tay qua một đoạn trộn) nên mọi đường đi liên tục.
const TAY_XUOI_P: V3 = [0.24, 0.86, 0.02];
const TAY_XUOI_T: V3 = [-0.24, 0.86, 0.02];
const TUI_P: V3 = [0.19, 0.93, 0.05];
const NGUC_P: V3 = [0.07, 1.22, 0.3];
const NGUC_T: V3 = [-0.06, 1.22, 0.3];
/** Tay trái giữ mũ + trục trước mặt; mũ nằm trên nắm tay. */
const GIU_T: V3 = [-0.04, 1.24, 0.31];
const MU_GIU: V3 = [0, 1.28, 0.31];
const DINH: V3 = [0, 1.72, 0.02];
/** Cánh cách mũ 0,22 m (trục); tay phải nắm cánh, cánh cao hơn nắm tay 0,05. */
const CANH_TREN_MU = 0.22;
const CANH_TREN_TAY = 0.05;
const cong = (v: V3, x: number, y: number, z: number): V3 => [v[0] + x, v[1] + y, v[2] + z];

/** Khung hình tại giây thực `tt` kể từ lúc bấm. `cao` = chiều cao nhân vật (m). */
export const khungLap = (tt: number, o: { cao: number; giam: boolean }): KhungLap => {
  const dai = o.giam ? DAI_LAP_GIAM : DAI_LAP;
  const t = Math.max(0, Math.min(DAI_LAP, (tt / dai) * DAI_LAP));
  const s = o.cao / 1.7;
  // Mọi điểm tính cho người 1,7 m rồi nhân `s` ở cuối.
  const muGiu = MU_GIU;
  const tayLap: V3 = cong(muGiu, 0, CANH_TREN_MU - CANH_TREN_TAY, 0);
  // Mũ lúc nâng lên đầu (2,6 -> 3,3) và hai tay bám theo nó.
  const muNang = tron(muGiu, DINH, doan(t, MOC.lapXong, MOC.gan));
  const phaiNang = cong(muNang, 0, CANH_TREN_MU - CANH_TREN_TAY, 0);
  const traiNang = cong(muNang, GIU_T[0] - muGiu[0], GIU_T[1] - muGiu[1], GIU_T[2] - muGiu[2]);
  let tayPhai: V3; let tayTrai: V3;
  if (t < MOC.layXong) tayPhai = tron(TAY_XUOI_P, TUI_P, doan(t, 0, 0.45));
  else if (t < MOC.ngucXong) tayPhai = tron(TUI_P, NGUC_P, doan(t, MOC.layXong, MOC.ngucXong));
  else if (t < MOC.cach) tayPhai = tron(NGUC_P, tayLap, doan(t, MOC.ngucXong, MOC.cach));
  else if (t < MOC.lapXong) tayPhai = tayLap;
  else if (t < MOC.gan) tayPhai = phaiNang;
  else tayPhai = tron(phaiNang, TAY_XUOI_P, doan(t, MOC.gan, MOC.gan + 0.6));
  if (t < MOC.ngucXong) tayTrai = tron(TAY_XUOI_T, NGUC_T, doan(t, MOC.layXong + 0.15, MOC.ngucXong));
  else if (t < MOC.lapXong) tayTrai = tron(NGUC_T, GIU_T, doan(t, MOC.ngucXong, MOC.ngucXong + 0.3));
  else if (t < MOC.gan) tayTrai = traiNang;
  else tayTrai = tron(traiNang, TAY_XUOI_T, doan(t, MOC.gan, MOC.gan + 0.6));
  // Mũ: trong tay phải -> trao sang tay trái (1,4 -> 1,7) -> nâng lên đầu -> trên đầu.
  const muTayPhai = cong(tayPhai, 0, 0.03, 0.02);
  const mu: V3 = t < MOC.ngucXong ? muTayPhai : t < MOC.lapXong ? tron(muTayPhai, muGiu, doan(t, MOC.ngucXong, MOC.ngucXong + 0.3)) : muNang;
  // Cánh: trong tay phải tới lúc "cạch" (khi đó tay phải vừa đúng trên trục), sau đó gắn trên trục.
  const canhLap = t >= MOC.cach;
  const canh: V3 = canhLap ? cong(mu, 0, CANH_TREN_MU, 0) : cong(tayPhai, 0, CANH_TREN_TAY, 0);
  const hienMu = t >= MOC.lay;
  // Cánh xoay vào khớp trong lúc lắp (một phần tư vòng), "cạch" thì đứng; sau khi gắn lên đầu quay nhanh dần tới tốc độ bay.
  const gocCanh = Math.PI * 0.5 * doan(t, MOC.ngucXong, MOC.cach);
  const tocQuay = t < MOC.gan ? 0 : 34 * em((t - MOC.gan) / (DAI_LAP - MOC.gan));
  const nang = t < MOC.gan + 0.3 ? 0 : em((t - MOC.gan - 0.3) / (DAI_LAP - MOC.gan - 0.3));
  const bamPhai = t < MOC.gan + 0.3 ? doan(t, 0, 0.25) : 1 - doan(t, MOC.gan + 0.3, MOC.gan + 0.6);
  const bamTrai = t < MOC.gan + 0.3 ? doan(t, MOC.layXong, MOC.layXong + 0.3) : 1 - doan(t, MOC.gan + 0.3, MOC.gan + 0.6);
  // Mắt (~0,93 chiều cao, nhích trước 12 cm): cúi 0,7 rad thấy túi + ngực, 0,6 rad lúc lắp, ngước -0,35 rad theo tay đưa lên đầu,
  // rồi trả dần về góc của người chơi khi cánh quay.
  const matNgang = 0.7 - 0.1 * doan(t, 1, 1.6) - 0.95 * doan(t, MOC.lapXong, MOC.gan);
  const matTron = doan(t, 0, 0.5) * (1 - doan(t, MOC.gan, DAI_LAP));
  const c = (v: V3): V3 => [v[0] * s, v[1] * s, v[2] * s];
  return {
    t, xong: t >= DAI_LAP, tayPhai: c(tayPhai), tayTrai: c(tayTrai), bamPhai: kep01(bamPhai), bamTrai: kep01(bamTrai),
    mu: c(mu), muGan: t >= MOC.gan, hienMu, canh: c(canh), gocCanh, canhLap, tocQuay, nang, matNgang, matTron,
  };
};

/** Trạng thái cuối (bỏ qua: phím di chuyển / B / Esc / chạm cần điều khiển). */
export const boQua = (o: { cao: number; giam: boolean }): KhungLap => khungLap(o.giam ? DAI_LAP_GIAM : DAI_LAP, o);

/** Sự kiện âm thanh vừa đi qua giữa hai giây thực `truoc` -> `nay`. */
export const amGiua = (truoc: number, nay: number, giam: boolean): AmLap[] => {
  const k = DAI_LAP / (giam ? DAI_LAP_GIAM : DAI_LAP);
  const [a, b] = [truoc * k, nay * k];
  const ra: AmLap[] = [];
  if (a < MOC.lay && b >= MOC.lay) ra.push('lay');
  if (a < MOC.cach && b >= MOC.cach) ra.push('cach');
  if (a < MOC.gan && b >= MOC.gan) ra.push('vu');
  return ra;
};

/** Hệ thân -> thế giới: chân ở (x0, y0, z0), hướng thân `huong` (góc quay y; mặt trước = (-sin, -cos)). Ghi vào `ra`. */
export const thanRaTheGioi = (v: V3, x0: number, y0: number, z0: number, huong: number, ra: { x: number; y: number; z: number }): void => {
  const [fx, fz] = [-Math.sin(huong), -Math.cos(huong)];
  // Bên phải của hướng (fx, fz) là (-fz, fx).
  ra.x = x0 + v[2] * fx - v[0] * fz;
  ra.y = y0 + v[1];
  ra.z = z0 + v[2] * fz + v[0] * fx;
};
