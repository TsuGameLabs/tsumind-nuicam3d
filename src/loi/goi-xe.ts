/**
 * PHƯƠNG TIỆN (đợt 4, Phase A5) - phần THUẦN: đèn cos / pha, đèn phanh, gọi xe chạy tới rồi lên xe, chân chống.
 * Tọa độ cảnh: hướng `huong` (rad) là góc quay quanh trục Y; mũi xe / mặt người nhìn về (-sin huong, -cos huong).
 */
import { KICH_XE, laHaiBanh, type LoaiXe } from './phuong-tien';

// ---- Đèn: phím L (hoặc nút "Đèn" khi lái trên màn cảm ứng) đổi lần lượt TẮT -> cos -> pha -> tắt. Đợt 5 P3 bỏ "Đèn tự động":
// xe thật không tự bật đèn theo giờ - người lái bật, trò chơi nhắc một lần khi trời tối mà đèn còn tắt.
export type CheDoDen = 'tat' | 'cos' | 'pha';
export const THU_TU_DEN: CheDoDen[] = ['tat', 'cos', 'pha'];
export const NHAN_DEN: Record<CheDoDen, string> = { tat: 'Tắt đèn', cos: 'Đèn cos', pha: 'Đèn pha' };
export const denKeTiep = (c: CheDoDen): CheDoDen => THU_TU_DEN[(THU_TU_DEN.indexOf(c) + 1) % THU_TU_DEN.length];
/** Đọc chế độ đã lưu - giá trị cũ `tu-dong` (đợt 4) và mọi giá trị lạ thành `tat`. */
export const docCheDoDen = (v: unknown): CheDoDen => (THU_TU_DEN.includes(v as CheDoDen) ? (v as CheDoDen) : 'tat');
/** Đèn đang bật không và đang chiếu xa không (giữ phím L = nháy pha, sáng cả khi đèn đang tắt). */
export const trangThaiDen = (c: CheDoDen, nhayPha = false): { bat: boolean; pha: boolean } => {
  const bat = c !== 'tat' || nhayPha;
  return { bat, pha: bat && (c === 'pha' || nhayPha) };
};
/**
 * Thông số đèn chiếu (SpotLight) của xe người chơi: cos soi gần, chúc xuống; pha xa + (đợt 8 P4, Y4) chùm RỘNG hơn cos và vệt sáng
 * mặt đường sáng hơn (người dùng: pha cũ hẹp, mặt đường tối).
 */
export const THONG_SO_DEN = {
  cos: { cuongDo: 60, tam: 48, goc: 0.5, nhinXa: 16 },
  pha: { cuongDo: 320, tam: 150, goc: 0.62, nhinXa: 34 },
} as const;

/**
 * Đèn hậu SÁNG MẠNH (đợt 5 P3): phanh tay / chân phanh / phím cách (kể cả khi xe đã đứng), đạp ngược chiều đang chạy, và SUỐT lúc
 * LÙI (giữ phím lùi hoặc xe còn đang lùi). Sáng liên tục cho tới khi nhả - bản cũ chỉ sáng lúc đảo chiều nên lùi bình thường tối om.
 */
export const dangPhanh = (s: { phanhTay: boolean; ga: number; toc: number }): boolean =>
  s.phanhTay || s.ga < -0.1 || s.toc < -0.05 || (s.ga > 0.1 && s.toc < -0.4);
/** Đèn LÙI (trắng): đang lùi hoặc đang giữ phím lùi khi xe gần như đứng yên. */
export const dangLui = (s: { ga: number; toc: number }): boolean => s.toc < -0.05 || (s.ga < -0.1 && s.toc < 0.4);

// ---- Gọi xe: xe xuất hiện từ PHÍA SAU người chơi, chạy tới đỗ bên phải người, người đi bộ tới cửa (bên trái xe) rồi lên.
export const QUANG_GOI = 28; // xe xuất hiện cách điểm đỗ (m), phía sau người chơi
export const GIAY_CHAY = 2.6;
export interface GoiXe {
  loai: LoaiXe;
  pha: 'chay' | 'di';
  t: number;
  tu: [number, number];
  den: [number, number];
  /** Hướng của xe khi đỗ (song song hướng người đang nhìn). */
  huong: number;
  cua: [number, number];
}

export const batDauGoi = (loai: LoaiXe, x: number, z: number, huong: number): GoiXe => {
  const [fx, fz] = [-Math.sin(huong), -Math.cos(huong)];
  const [px, pz] = [-fz, fx]; // bên PHẢI người (nhìn theo hướng f)
  const k = KICH_XE[loai];
  const ngang = k.rong / 2 + (laHaiBanh(loai) ? 0.55 : 0.75);
  const den: [number, number] = [x + px * ngang + fx * 0.2, z + pz * ngang + fz * 0.2];
  const tu: [number, number] = [den[0] - fx * QUANG_GOI, den[1] - fz * QUANG_GOI];
  // Cửa ghế lái (bên TRÁI xe, hơi lùi về sau mũi): ô tô cách thân 0,5 m; xe hai bánh đứng sát bên trái yên.
  const cuaNgang = k.rong / 2 + (laHaiBanh(loai) ? 0.35 : 0.5);
  const cua: [number, number] = [den[0] - px * cuaNgang + fx * (laHaiBanh(loai) ? -0.1 : 0.35), den[1] - pz * cuaNgang + fz * (laHaiBanh(loai) ? -0.1 : 0.35)];
  return { loai, pha: 'chay', t: 0, tu, den, huong, cua };
};

/** Vị trí xe đang được gọi tới (chậm dần khi tới nơi), và đã tới chưa. */
export const viTriGoi = (g: GoiXe): { x: number; z: number; toi: boolean; toc: number } => {
  const k = Math.min(1, g.t / GIAY_CHAY);
  const e = 1 - (1 - k) ** 2;
  return { x: g.tu[0] + (g.den[0] - g.tu[0]) * e, z: g.tu[1] + (g.den[1] - g.tu[1]) * e, toi: k >= 1, toc: (QUANG_GOI * 2 * (1 - k)) / GIAY_CHAY };
};

/** Hướng đi (vectơ đơn vị thế giới) từ người chơi tới cửa xe; `null` = đã tới (<= 0,45 m). */
export const huongToiCua = (g: GoiXe, x: number, z: number): { x: number; z: number } | null => {
  const [dx, dz] = [g.cua[0] - x, g.cua[1] - z];
  const d = Math.hypot(dx, dz);
  return d <= 0.45 ? null : { x: dx / d, z: dz / d };
};

// ---- Xe hai bánh đứng yên: chân trái chống đất; lùi xe: hai chân chống, quay đầu nhìn ra sau.
export type TuTheChan = 'gac' | 'chong-trai' | 'chong-hai';
export const tuTheChan = (loai: LoaiXe, toc: number): TuTheChan => {
  if (!laHaiBanh(loai)) return 'gac';
  if (toc < -0.15) return 'chong-hai';
  if (Math.abs(toc) < 0.3) return 'chong-trai';
  return 'gac';
};
