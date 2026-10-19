/**
 * BIỂN CỔNG CƠ QUAN (đợt 9 Q8 = đợt 8 P7, Y8) - phần THUẦN. Mô hình công trình (`tools/blender/cong-trinh.py`) có sẵn tấm biển
 * TRỐNG gác trên hai trụ cổng (`bien-cong`) hoặc gắn mặt tiền (`bien`); trò chơi in lên đó TÊN (chữ "tên trên cổng" của đơn vị,
 * hoặc tên địa danh) + LOGO tải ở studio. Kiểu biển theo loại công trình, studio đổi được (hoặc bỏ biển).
 */
import type { MauCongTrinh } from './cong-trinh';

/** Mặt biển trống trong hệ mô hình Blender: tâm ngang `x`, MẶT TRƯỚC ở `y` (âm = phía trước), tâm cao `z`, rộng / cao (m). */
export interface MatBien { x: number; y: number; z: number; rong: number; cao: number }
export const MAT_BIEN: Partial<Record<MauCongTrinh, MatBien>> = {
  'tru-so': { x: 0, y: -16.25, z: 3.55, rong: 7.4, cao: 0.8 },
  'truong-hoc': { x: 0, y: -20.25, z: 3.55, rong: 7.4, cao: 0.8 },
  'cong-an': { x: 0, y: 0.89, z: 3.9, rong: 9, cao: 0.7 },
  'van-phong-ap': { x: 0, y: -0.14, z: 3.3, rong: 3.4, cao: 0.5 },
};

export type KieuBien = 'co-quan' | 'truong-hoc' | 'cong-an' | 'y-te' | 'khong';
export const NHAN_KIEU_BIEN: Record<KieuBien | 'tu-dong', string> = {
  'tu-dong': 'Tự động theo loại công trình', 'co-quan': 'Cơ quan nhà nước (nền đỏ, chữ vàng)', 'truong-hoc': 'Trường học (nền xanh dương, chữ trắng)',
  'cong-an': 'Công an (nền xanh lá, chữ vàng)', 'y-te': 'Y tế (nền trắng, chữ đỏ)', khong: 'Không có biển',
};
/** Màu biển: nền, chữ, viền. */
export const MAU_BIEN: Record<Exclude<KieuBien, 'khong'>, { nen: string; chu: string; vien: string }> = {
  'co-quan': { nen: '#b91c1c', chu: '#fde047', vien: '#fde68a' },
  'truong-hoc': { nen: '#1d4ed8', chu: '#ffffff', vien: '#bfdbfe' },
  'cong-an': { nen: '#166534', chu: '#fde047', vien: '#fde68a' },
  'y-te': { nen: '#ffffff', chu: '#b91c1c', vien: '#b91c1c' },
};
const TU_DONG: Partial<Record<MauCongTrinh, KieuBien>> = { 'tru-so': 'co-quan', 'van-phong-ap': 'co-quan', 'truong-hoc': 'truong-hoc', 'cong-an': 'cong-an', 'tram-y-te': 'y-te' };

/** Kiểu biển thật dùng: lựa chọn của studio, không chọn thì theo mẫu công trình; mẫu không có mặt biển thì `khong`. THUẦN. */
export const kieuBien = (mau: MauCongTrinh, chon?: KieuBien | 'tu-dong'): KieuBien => {
  if (!MAT_BIEN[mau]) return 'khong';
  if (chon && chon !== 'tu-dong') return chon;
  return TU_DONG[mau] ?? 'co-quan';
};

/** Chữ trên biển: studio đặt riêng > "tên trên cổng" của đơn vị > tên địa danh. Viết HOA như biển thật, tối đa 120 ký tự. THUẦN. */
export const chuBien = (o: { studio?: string | null; donVi?: string | null; diaDanh: string }): string =>
  (o.studio?.trim() || o.donVi?.trim() || o.diaDanh).slice(0, 120).toLocaleUpperCase('vi');

/**
 * Tâm mặt biển trong THẾ GIỚI cho công trình ở (x, z, hướng `huong`, độ cao gốc `y`): trước = (-sin, -cos) hướng, phải = (cos, -sin).
 * Nhích ra trước 3 cm khỏi mặt tấm (không chập hình). `null` nếu mẫu không có biển. THUẦN.
 */
export const viTriBien = (c: { mau: MauCongTrinh; x: number; z: number; huong: number; y: number }): { x: number; y: number; z: number; huong: number; rong: number; cao: number } | null => {
  const m = MAT_BIEN[c.mau];
  if (!m) return null;
  const [fx, fz] = [-Math.sin(c.huong), -Math.cos(c.huong)];
  const [rx, rz] = [Math.cos(c.huong), -Math.sin(c.huong)];
  const truoc = -m.y + 0.03;
  return { x: c.x + fx * truoc + rx * m.x, y: c.y + m.z, z: c.z + fz * truoc + rz * m.x, huong: c.huong, rong: m.rong, cao: m.cao };
};

/** Khóa logo hợp lệ (cùng dạng máy chủ tạo - `workers/api/src/tep.ts`). THUẦN. */
export const logoHopLe = (v: unknown): v is string => typeof v === 'string' && /^logo\/[0-9a-f]{64}\.(png|jpg|webp)$/.test(v);
