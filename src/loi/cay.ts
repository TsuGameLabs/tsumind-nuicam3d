/**
 * CÂY CỐI TỰ SINH (Giai đoạn 2, mục 8.2) - phần THUẦN: chỗ nào có cây, loại gì, to nhỏ ra sao.
 *
 * Không có bản đồ thực vật mở cho xã, nên vị trí cây SUY RA từ ảnh vệ tinh: điểm ảnh xanh đậm (rừng) thì có cây; ruộng lúa
 * (xanh sáng) thì không, trừ thốt nốt rải rác - hình ảnh quen của vùng Bảy Núi. Danh sách loài theo quyết định 12/10/2026:
 * xoài, thốt nốt, tre, dừa, cây rừng núi (cây bụi và cỏ để giai đoạn sau).
 *
 * TẤT ĐỊNH: cùng dữ liệu vào thì cùng cây ra (băm theo ô lưới, không dùng Math.random) - người chơi quay lại thấy đúng cái
 * cây cũ, và phép thử lặp lại được.
 */
import { caoTai, docTai, type DiaHinh } from './dia-hinh';

export type LoaiCay = 'cay-rung' | 'thot-not' | 'dua' | 'xoai' | 'tre';
export const CAC_LOAI: LoaiCay[] = ['cay-rung', 'thot-not', 'dua', 'xoai', 'tre'];

export interface Cay { loai: LoaiCay; x: number; y: number; z: number; tiLe: number; xoay: number }

/** Băm tất định 2 số nguyên -> [0, 1). */
export const bam = (a: number, b: number, hat = 0): number => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(hat | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * O2 (mật độ cây theo mức): xếp cây theo thứ tự băm TẤT ĐỊNH của vị trí - vẽ `n` cây đầu (`InstancedMesh.count`) là thưa ĐỀU khắp ô
 * (thứ tự sinh theo hàng lưới thì cắt đuôi = mất nửa ô). Trả mảng mới. THUẦN.
 */
export const xepThua = <T extends { x: number; z: number }>(ds: readonly T[]): T[] =>
  ds.map((c) => ({ c, k: bam(Math.round(c.x * 10), Math.round(c.z * 10), 7) })).sort((a, b) => a.k - b.k).map((t) => t.c);

/** Số cây vẽ theo mật độ 0..1 (ô có cây thì vẫn còn ít nhất 1 khi mật độ > 0). THUẦN. */
export const soCayTheoMatDo = (tong: number, matDo: number): number =>
  matDo <= 0 || tong <= 0 ? 0 : Math.min(tong, Math.max(1, Math.round(tong * Math.min(1, matDo))));

/**
 * "Độ rừng" 0..1 của một điểm ảnh vệ tinh (r, g, b trong 0..255): xanh lá trội + TỐI = tán rừng; xanh sáng = ruộng lúa (0);
 * xám/trắng/nâu = nhà, đường, đất trống, mây (0).
 */
export const doRung = (r: number, g: number, b: number): number => {
  const sang = (r + g + b) / 765;
  if (g <= r || g <= b || sang > 0.5) return 0;
  const troi = (g - Math.max(r, b)) / 255;
  return Math.min(1, Math.max(0, (0.5 - sang) * 2.2 + troi * 2));
};

export interface DauVaoCay {
  d: DiaHinh;
  /** Điểm (x, z) có trong xã không. */
  trongXa: (x: number, z: number) => boolean;
  /** Điểm có nằm trong hồ không. */
  trongNuoc: (x: number, z: number) => boolean;
  /** Độ rừng 0..1 tại (x, z) - lấy từ ảnh vệ tinh. */
  rung: (x: number, z: number) => number;
  /** Chỗ KHÔNG được mọc cây: mặt đường, nền nhà, khuôn viên công trình (đợt 2 ngày 13/10/2026 - cây mọc giữa đường / xuyên mái nhà). */
  cam?: (x: number, z: number) => boolean;
}

/** Bán kính + chiều cao THÂN của từng loài (mét, ở tỉ lệ 1) - trụ va chạm. Tre là bụi: trụ to, thấp. */
export const THAN_CAY: Record<LoaiCay, { r: number; cao: number }> = {
  'cay-rung': { r: 0.4, cao: 6 }, xoai: { r: 0.35, cao: 3.5 }, 'thot-not': { r: 0.32, cao: 12 }, dua: { r: 0.26, cao: 8 }, tre: { r: 0.9, cao: 4 },
};

/**
 * Sinh cây cho các ô lưới [c0, c1) x [r0, r1). Mỗi ô lưới 30 m có tối đa MỘT cây: đo 12/10/2026 với hai cây mỗi ô ra 143 nghìn
 * cây và 335-405 nghìn tam giác mỗi khung hình ở mức Vừa - vượt xa ngân sách ~80 nghìn của nguyên tắc N4.
 */
export const sinhCay = (v: DauVaoCay, c0: number, r0: number, c1: number, r1: number): Cay[] => {
  const { d } = v;
  const MOI_O = 1;
  const ra: Cay[] = [];
  for (let r = r0; r < r1; r += 1) {
    for (let c = c0; c < c1; c += 1) {
      for (let k = 0; k < MOI_O; k += 1) {
        const x = d.x0 + (c + bam(c, r, k * 7 + 1)) * d.buoc;
        const z = d.z0 + (r + bam(c, r, k * 7 + 2)) * d.buoc;
        // Lọc RẺ trước: đa số ô không mọc cây theo số băm, khỏi hỏi ranh giới / hồ / mặt đường (01/01/2027, LO-0130). Kết quả không đổi.
        const rung = v.rung(x, z);
        const xs = bam(c, r, k * 7 + 3);
        if (xs >= 0.012 && !(rung > 0 && xs < rung)) continue;
        if (!v.trongXa(x, z) || v.trongNuoc(x, z) || v.cam?.(x, z)) continue;
        if (docTai(d, x, z) > 40) continue;
        const cao = caoTai(d, x, z);
        let loai: LoaiCay | null = null;
        if (rung > 0 && xs < rung) {
          const t = bam(c, r, k * 7 + 4);
          loai = cao > 45 ? (t < 0.86 ? 'cay-rung' : 'tre') : t < 0.4 ? 'xoai' : t < 0.6 ? 'dua' : t < 0.8 ? 'tre' : 'cay-rung';
        } else if (cao < 45 && xs < 0.012) {
          // Thốt nốt rải rác trên đồng (khoảng 1 cây mỗi 4-5 ha).
          loai = 'thot-not';
        }
        if (!loai) continue;
        ra.push({ loai, x, y: cao, z, tiLe: 0.75 + bam(c, r, k * 7 + 5) * 0.6, xoay: bam(c, r, k * 7 + 6) * Math.PI * 2 });
      }
    }
  }
  return ra;
};
