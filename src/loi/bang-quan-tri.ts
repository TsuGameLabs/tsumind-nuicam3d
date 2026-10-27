/**
 * X2 (27/10/2026) - BẢNG CHUẨN của trang quản trị: tìm (không dấu), sắp xếp theo cột, phân trang - lõi thuần trên chữ của từng ô.
 * Phần DOM ở `src/studio/bang.ts`. Bảng Người chơi phân trang ở máy chủ (`loi/nguoi-choi.ts`) - không dùng tệp này.
 */
import { boDau } from './dinh-tuyen-studio';

export interface TrangThaiBang { q: string; cot: number; tang: boolean; trang: number; co: number }
export interface KetQuaBang { chiSo: number[]; tong: number; soTrang: number; trang: number }

const SO = /^-?\d+(?:[.,]\d+)?$/;
/** Hai ô cùng là số -> so số; còn lại so chữ tiếng Việt (ô rỗng xuống cuối khi tăng dần). */
export const soSanhO = (a: string, b: string): number => {
  const x = a.trim(), y = b.trim();
  if (!x || !y) return x === y ? 0 : x ? -1 : 1;
  if (SO.test(x) && SO.test(y)) return Number(x.replace(',', '.')) - Number(y.replace(',', '.'));
  return x.localeCompare(y, 'vi', { numeric: true, sensitivity: 'base' });
};

/** Lọc -> sắp xếp (ổn định) -> cắt trang. `cot < 0` = giữ thứ tự gốc. Trang ngoài khoảng tự kẹp. */
export const xepTrang = (chu: readonly (readonly string[])[], t: TrangThaiBang): KetQuaBang => {
  const k = boDau(t.q.trim());
  let ds = chu.map((_, i) => i);
  if (k) ds = ds.filter((i) => boDau(chu[i].join(' ')).includes(k));
  if (t.cot >= 0) ds.sort((i, j) => (t.tang ? 1 : -1) * soSanhO(chu[i][t.cot] ?? '', chu[j][t.cot] ?? '') || i - j);
  const co = Math.max(1, t.co);
  const soTrang = Math.max(1, Math.ceil(ds.length / co));
  const trang = Math.min(Math.max(1, t.trang), soTrang);
  return { chiSo: ds.slice((trang - 1) * co, trang * co), tong: ds.length, soTrang, trang };
};
