/**
 * RUỘNG LÚA (đợt 3 ngày 14/10/2026, Phase 7) - phần THUẦN. OpenStreetMap không vẽ từng thửa ruộng của xã; ảnh vệ tinh đã cho thấy
 * màu ruộng từ xa. Lại gần thì ruộng được SINH tại chỗ trên đất trũng, phẳng của vùng đồng bằng: chia thửa theo ô `O_THUA` mét, mỗi
 * thửa có bờ ruộng rộng `BO` mét không cấy; một phần thửa bỏ trống (đất cày / nước). Tránh đường, nhà, công trình, mặt nước.
 * Tất định theo tọa độ - đi ra rồi quay lại vẫn đúng các thửa ấy.
 */
export const O_THUA = 32;
export const BO = 0.8;
export const CAO_TOI_DA = 22;
export const DOC_TOI_DA = 2.5;

const bam = (a: number, b: number): number => {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export interface DauVaoRuong {
  caoTai: (x: number, z: number) => number;
  /** Độ dốc (độ). */
  docTai: (x: number, z: number) => number;
  /** Chỗ cấm cấy (đường + hè, nhà, công trình, nước). */
  cam: (x: number, z: number) => boolean;
}

/** Điểm (x, z) có lúa không. THUẦN. */
export const laRuong = (x: number, z: number, v: DauVaoRuong): boolean => {
  const cx = Math.floor(x / O_THUA);
  const cz = Math.floor(z / O_THUA);
  // Bờ ruộng giữa các thửa.
  const lx = x - cx * O_THUA;
  const lz = z - cz * O_THUA;
  if (lx < BO || lz < BO) return false;
  // 78% số thửa đang có lúa.
  if (bam(cx, cz) > 0.78) return false;
  const h = v.caoTai(x, z);
  if (h > CAO_TOI_DA || h < 0.3) return false;
  if (v.docTai(x, z) > DOC_TOI_DA) return false;
  return !v.cam(x, z);
};

/** Lúa của một thửa: 0 = xanh non, 1 = chín vàng (mỗi thửa một độ chín - ruộng lốm đốm như thật). THUẦN. */
export const doChin = (x: number, z: number): number => bam(Math.floor(x / O_THUA) + 7, Math.floor(z / O_THUA) - 3);
/** Các khóm trong bán kính `r` quanh (tx, tz), xếp theo lưới thế giới bước `b` (ổn định khi đi), mỗi khóm lệch một chút. THUẦN. */
export const sinhKhom = (tx: number, tz: number, r: number, b: number, v: DauVaoRuong, toiDa: number): Array<{ x: number; z: number; xoay: number; co: number; chin: number }> => {
  const ra: Array<{ x: number; z: number; xoay: number; co: number; chin: number }> = [];
  const [i0, i1, j0, j1] = [Math.floor((tx - r) / b), Math.ceil((tx + r) / b), Math.floor((tz - r) / b), Math.ceil((tz + r) / b)];
  for (let i = i0; i <= i1 && ra.length < toiDa; i += 1) {
    for (let j = j0; j <= j1 && ra.length < toiDa; j += 1) {
      const x = i * b + (bam(i, j) - 0.5) * b * 0.25;
      const z = j * b + (bam(j, i) - 0.5) * b * 0.25;
      if ((x - tx) ** 2 + (z - tz) ** 2 > r * r || !laRuong(x, z, v)) continue;
      ra.push({ x, z, xoay: bam(i + 3, j) * Math.PI * 2, co: 0.85 + bam(i, j + 5) * 0.3, chin: doChin(x, z) });
    }
  }
  return ra;
};
