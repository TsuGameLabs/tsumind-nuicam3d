/**
 * MÂY THẤP TRÔI XUYÊN SƯỜN NÚI (TT1 (b), 12/11/2026) - LÕI THUẦN, không three.js / DOM.
 *
 * Trời quang thỉnh thoảng có 2-5 CỤM mây thấp bay ngang sườn Núi Cấm: cụm trôi theo ĐÚNG hướng gió của `loi/gio.ts` (một nguồn
 * gió duy nhất, dùng chung với ô GIÓ trên HUD và cây lắc), cụm nào chạm sườn núi thì MỜ DẦN rồi tan - nhìn như mây tràn qua núi
 * chứ không phải tấm ảnh cắm xuyên đất.
 *
 * Tất định theo đồng hồ trò chơi + chỉ số cụm (không bộ sinh ngẫu nhiên): hai máy cùng giờ thấy mây như nhau, bài thử lặp lại
 * được. Mọi hàm bước SỬA TẠI CHỖ - vòng lặp khung hình không cấp phát.
 */
import type { Gio } from './gio';

/** Số cụm tối đa dựng sẵn (cụm thừa chỉ nằm im với độ mờ 0 - không cấp phát / hủy giữa chừng). */
export const SO_CUM = 5;
/** Số cụm ít nhất khi trời quang. */
export const CUM_IT_NHAT = 2;
/** Bán kính vùng sống của mây quanh người chơi (m): ra ngoài thì gieo lại ở ĐẦU GIÓ. */
export const BAN_KINH_MAY = 1500;
/** Dải độ cao của mây thấp (m trên mực nước biển) - thấp hơn đỉnh Núi Cấm (~705 m) để mây cắt ngang sườn. */
export const CAO_MIN = 150;
export const CAO_MAX = 430;
/** Trên cao gió mạnh hơn dưới tán cây nên cụm mây đi nhanh hơn số gió của HUD; lặng gió vẫn trôi (mây không bao giờ đứng im). */
export const HE_SO_TROI = 1.6;
export const TOC_TOI_THIEU = 4;

export interface CumMay {
  /** Tâm cụm trong cảnh (m). */ x: number; y: number; z: number;
  /** Bán kính cụm (m). */ r: number;
  /** Độ mờ đang vẽ 0..1 (0 = không vẽ). */ mo: number;
  /** Hạt giống tất định của lần gieo này - lớp three.js dùng để xếp các mảng sprite trong cụm. */ hat: number;
}

/** Băm số nguyên -> [0, 1) tất định (không dùng Math.random để hai máy thấy mây giống nhau). */
export const bam01 = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Số cụm mây đang bay lúc `tGiay`: 2-5, đổi chậm (mỗi ~90 giây một lần) nên mây lúc thưa lúc dày. */
export const soCumMay = (tGiay: number): number => {
  const o = Math.floor(tGiay / 90);
  return CUM_IT_NHAT + Math.floor(bam01(o * 7 + 3) * (SO_CUM - CUM_IT_NHAT + 1));
};

/** Dàn cụm ban đầu: tất cả tắt (độ mờ 0), sẽ được gieo ở lượt bước đầu tiên. */
export const taoDanCum = (): CumMay[] =>
  Array.from({ length: SO_CUM }, (_, i) => ({ x: 0, y: 0, z: 0, r: 0, mo: 0, hat: i }));

/**
 * Gieo lại cụm `c` ở ĐẦU GIÓ của tâm (x, z): lùi ngược hướng gió gần hết bán kính vùng sống rồi lệch ngang một quãng tất định,
 * để cụm bay ngang qua trước mặt người chơi chứ không hiện ra giữa màn hình.
 */
export const gieoCum = (c: CumMay, lan: number, gio: Gio, tamX: number, tamZ: number): void => {
  const [ux, uz] = [-Math.sin(gio.huong), -Math.cos(gio.huong)];
  const ngang = (bam01(lan * 3.7 + 1.3) * 2 - 1) * BAN_KINH_MAY * 0.55;
  c.hat = lan;
  // Lùi ngược gió 0,68 lần bán kính + lệch ngang tối đa 0,55 lần: chỗ gieo LUÔN còn trong vùng sống (nếu không, bước kế tiếp
  // lại thấy "ra ngoài" và gieo lại - mây gieo mãi không bao giờ hiện).
  c.x = tamX - ux * BAN_KINH_MAY * 0.68 - uz * ngang;
  c.z = tamZ - uz * BAN_KINH_MAY * 0.68 + ux * ngang;
  c.y = CAO_MIN + bam01(lan * 5.1 + 2.9) * (CAO_MAX - CAO_MIN);
  c.r = 70 + bam01(lan * 9.3 + 0.7) * 110;
};

/**
 * Độ mờ theo địa hình: cụm còn trên cao thì đậm, ĐÁY cụm chạm đất thì nhạt dần, đất ngập quá ĐỈNH cụm thì tắt hẳn - mây tràn
 * vào sườn núi loãng ra chứ không bị cắt một nhát.
 */
export const moTheoDat = (y: number, r: number, caoDat: number): number => {
  const chim = caoDat - (y - r);
  if (chim <= 0) return 1;
  return Math.max(0, 1 - chim / (r * 2));
};

/**
 * Một bước mây thấp: trôi theo gió, ra ngoài vùng sống thì gieo lại ở đầu gió, độ mờ tiến dần tới đích (cụm thứ `i` chỉ sống
 * khi `i < soCumMay(t)`; đích còn nhân thêm `moTheoDat`). `caoDat(x, z)` = độ cao địa hình. SỬA TẠI CHỖ, không cấp phát.
 */
export const buocMayThap = (
  ds: CumMay[], gio: Gio, dt: number, tGiay: number, tamX: number, tamZ: number, caoDat: (x: number, z: number) => number,
): void => {
  const song = soCumMay(tGiay);
  const toc = Math.max(TOC_TOI_THIEU, gio.toc * HE_SO_TROI);
  const [ux, uz] = [-Math.sin(gio.huong), -Math.cos(gio.huong)];
  for (let i = 0; i < ds.length; i += 1) {
    const c = ds[i];
    c.x += ux * toc * dt;
    c.z += uz * toc * dt;
    const xa = Math.hypot(c.x - tamX, c.z - tamZ);
    if (c.r === 0 || xa > BAN_KINH_MAY) { gieoCum(c, Math.round(tGiay) + i * 31, gio, tamX, tamZ); c.mo = 0; continue; }
    const dich = i < song ? moTheoDat(c.y, c.r, caoDat(c.x, c.z)) : 0;
    c.mo += (dich - c.mo) * Math.min(1, dt * 0.9);
  }
};
