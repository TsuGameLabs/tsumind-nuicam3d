/**
 * RUỘNG LÚA (đợt 3 ngày 14/10/2026, Phase 7) - phần THUẦN. OpenStreetMap không vẽ từng thửa ruộng của xã; ảnh vệ tinh đã cho thấy
 * màu ruộng từ xa. Lại gần thì ruộng được SINH tại chỗ trên đất trũng, phẳng của vùng đồng bằng: chia thửa theo ô `O_THUA` mét, mỗi
 * thửa có bờ ruộng rộng `BO` mét không cấy; một phần thửa bỏ trống (đất cày / nước). Tránh đường, nhà, công trình, mặt nước.
 * Tất định theo tọa độ - đi ra rồi quay lại vẫn đúng các thửa ấy.
 */
import { lonNhat, nhoNhat } from './mang';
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
  /** Đợt 9 Q11 (Z10): trong vùng RUỘNG LÚA studio khoanh - luôn cấy (bỏ luật độ cao / dốc / thửa bỏ trống), vẫn chừa bờ. */
  vung?: (x: number, z: number) => boolean;
}

/**
 * Đợt 9 Q11: hàm "điểm nằm trong một trong các đa giác" có hộp bao lọc trước - cho vùng ruộng studio (cây, nhà mẫu không mọc trong
 * ruộng; lúa luôn cấy). Không cấp phát khi tra. THUẦN.
 */
export const taoTrongVung = (ds: ReadonlyArray<ReadonlyArray<readonly [number, number]>>): ((x: number, z: number) => boolean) => {
  const hop = ds.map((v) => [nhoNhat(v.map((p) => p[0])), nhoNhat(v.map((p) => p[1])), lonNhat(v.map((p) => p[0])), lonNhat(v.map((p) => p[1]))]);
  return (x, z) => {
    for (let k = 0; k < ds.length; k += 1) {
      const b = hop[k];
      if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) continue;
      const v = ds[k];
      let t = false;
      for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) if ((v[i][1] > z) !== (v[j][1] > z) && x < ((v[j][0] - v[i][0]) * (z - v[i][1])) / (v[j][1] - v[i][1]) + v[i][0]) t = !t;
      if (t) return true;
    }
    return false;
  };
};

/** Điểm (x, z) có lúa không. THUẦN. */
export const laRuong = (x: number, z: number, v: DauVaoRuong): boolean => {
  const cx = Math.floor(x / O_THUA);
  const cz = Math.floor(z / O_THUA);
  // Bờ ruộng giữa các thửa.
  const lx = x - cx * O_THUA;
  const lz = z - cz * O_THUA;
  if (lx < BO || lz < BO) return false;
  if (v.vung?.(x, z)) return !v.cam(x, z);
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
