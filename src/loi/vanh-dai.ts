/**
 * VÀNH ĐAI 5 KM + XÃ LÂN CẬN - phần THUẦN (kế hoạch R3, 22/10/2026). Dữ liệu dựng bởi `tools/geo/dung-vanh-dai.mjs` (R2):
 *   - lưới vành CÙNG MẠNG với lõi `dia-hinh.bin` (cùng bước, dời đúng N ô) -> lớp vành chỉ cần KHOÉT ô lõi: bốn dải quanh lõi (`daiVanh`),
 *     mép dải trùng mép lõi (độ cao ô lõi trong vành = nguyên lõi), khác mức chi tiết thì váy che;
 *   - `lan-can.json`: tên + ranh 7 xã giáp ranh (TẠM theo OpenStreetMap) đã cắt theo vành + điểm đặt nhãn.
 * Vành CHỈ ĐỂ XEM (người dùng chốt): không vật lý, không đặt công trình.
 */
import type { MoTaDiaHinh } from './dia-hinh';

export interface MoTaVanh extends MoTaDiaHinh {
  /** Vị trí lưới lõi trong lưới vành (ô). */
  loi: { c0: number; r0: number; cot: number; hang: number };
}
export interface XaLanCan {
  osm: number;
  ten: string;
  /** Đa giác (nhiều mảnh) đã cắt theo vành, tọa độ cảnh: mảnh -> vòng -> [x, z]. */
  vong: Array<Array<Array<[number, number]>>>;
  nhan: [number, number];
}
export interface DuLieuLanCan { trangThai: string; nguon: string; giayPhep: string; ngayLay: string; xa: XaLanCan[] }

const laSo = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const laDiem = (p: unknown): p is [number, number] => Array.isArray(p) && p.length === 2 && laSo(p[0]) && laSo(p[1]);

/** Đọc + kiểm `lan-can.json` (hỏng -> null: bản đồ vẫn chạy, chỉ thiếu tên xã lân cận). Bỏ mảnh / vòng sai dạng. */
export const docLanCan = (o: unknown): DuLieuLanCan | null => {
  if (!o || typeof o !== 'object') return null;
  const x = o as Record<string, unknown>;
  if (!Array.isArray(x.xa)) return null;
  const xa: XaLanCan[] = [];
  for (const m of x.xa as unknown[]) {
    const t = m as Record<string, unknown>;
    if (!t || typeof t.ten !== 'string' || !t.ten.trim() || !laDiem(t.nhan) || !Array.isArray(t.vong)) continue;
    const vong = (t.vong as unknown[]).filter(Array.isArray).map((da) => (da as unknown[]).filter((v): v is Array<[number, number]> => Array.isArray(v) && v.length >= 4 && v.every(laDiem))).filter((da) => da.length);
    xa.push({ osm: laSo(t.osm) ? t.osm : 0, ten: t.ten.trim().slice(0, 60), vong, nhan: t.nhan });
  }
  if (!xa.length) return null;
  const s = (k: string) => (typeof x[k] === 'string' ? (x[k] as string) : '');
  return { trangThai: s('trangThai') || 'TAM', nguon: s('nguon'), giayPhep: s('giayPhep'), ngayLay: s('ngayLay'), xa };
};

/** Hợp lệ: lưới vành bao trọn lưới lõi, cùng bước, cùng mạng (gốc lệch đúng số ô). */
export const vanhKhopLoi = (v: MoTaVanh, loi: MoTaDiaHinh): boolean => v.buoc === loi.buoc && v.loi.cot === loi.cot && v.loi.hang === loi.hang
  && v.loi.c0 >= 1 && v.loi.r0 >= 1 && v.loi.c0 + loi.cot < v.cot && v.loi.r0 + loi.hang < v.hang
  && Math.abs(v.x0 + v.loi.c0 * v.buoc - loi.x0) < 1e-6 && Math.abs(v.z0 + v.loi.r0 * v.buoc - loi.z0) < 1e-6;

/**
 * Bốn dải [c0, r0, c1, r1] (chỉ số đỉnh, gồm cả hai mép) phủ vành TRỪ lõi: bắc + nam trọn bề ngang, tây + đông chỉ cao bằng lõi. Mép dải
 * nằm ĐÚNG trên mép lõi (đỉnh chung) -> không chồng lưới, không nhấp nháy độ sâu.
 */
export const daiVanh = (v: MoTaVanh): Array<[number, number, number, number]> => {
  const { c0, r0, cot, hang } = v.loi;
  const c1 = c0 + cot - 1; const r1 = r0 + hang - 1;
  const C = v.cot - 1; const R = v.hang - 1;
  return [[0, 0, C, r0], [0, r1, C, R], [0, r0, c0, r1], [c1, r0, C, r1]];
};

/** Hộp (x0, z0, x1, z1) của một lưới mô tả. */
export const hopLuoi = (d: Pick<MoTaDiaHinh, 'x0' | 'z0' | 'cot' | 'hang' | 'buoc'>): { x0: number; z0: number; x1: number; z1: number } => ({
  x0: d.x0, z0: d.z0, x1: d.x0 + (d.cot - 1) * d.buoc, z1: d.z0 + (d.hang - 1) * d.buoc,
});

/** Độ cao ghép: trong hộp lõi -> lõi (có sửa của studio), ngoài -> vành. */
export const caoGhep = (loi: { x0: number; z0: number; x1: number; z1: number }, caoLoi: (x: number, z: number) => number, caoVanh: (x: number, z: number) => number) =>
  (x: number, z: number): number => (x >= loi.x0 && x <= loi.x1 && z >= loi.z0 && z <= loi.z1 ? caoLoi(x, z) : caoVanh(x, z));

/**
 * Đoạn ranh để vẽ (cặp điểm liền nhau, mỗi đoạn <= `buoc` mét để bám địa hình) -> mảng phẳng [x0, z0, x1, z1, ...]. BỎ các cạnh nằm trên
 * mép hộp vành (cạnh sinh ra do cắt đa giác - không phải ranh thật) và cạnh trùng ranh xã chính (`boQua` trả true - ranh đỏ đã vẽ).
 */
export const doanRanh = (vong: Array<[number, number]>, hop: { x0: number; z0: number; x1: number; z1: number }, buoc: number, boQua: (x: number, z: number) => boolean = () => false): number[] => {
  const ra: number[] = [];
  const tren = (a: number, b: number) => Math.abs(a - b) < 1.5;
  const mepHop = (ax: number, az: number, bx: number, bz: number) => (tren(ax, hop.x0) && tren(bx, hop.x0)) || (tren(ax, hop.x1) && tren(bx, hop.x1))
    || (tren(az, hop.z0) && tren(bz, hop.z0)) || (tren(az, hop.z1) && tren(bz, hop.z1));
  for (let i = 0; i < vong.length - 1; i += 1) {
    const [ax, az] = vong[i]; const [bx, bz] = vong[i + 1];
    if (mepHop(ax, az, bx, bz)) continue;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / buoc));
    for (let k = 0; k < n; k += 1) {
      const x0 = ax + ((bx - ax) * k) / n; const z0 = az + ((bz - az) * k) / n;
      const x1 = ax + ((bx - ax) * (k + 1)) / n; const z1 = az + ((bz - az) * (k + 1)) / n;
      if (boQua((x0 + x1) / 2, (z0 + z1) / 2)) continue;
      ra.push(x0, z0, x1, z1);
    }
  }
  return ra;
};
