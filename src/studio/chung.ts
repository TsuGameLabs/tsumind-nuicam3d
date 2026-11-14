/** Phần CHUNG của World Editor (phase T1, 27/10/2026): kho máy, gọi API studio, nhãn / màu, kiểu dùng ở main.ts và các module tách ra. */
import type { CapDuong, KieuVung, SuaDuong } from '../loi/the-gioi-patch';
import type { Duong, Nha } from '../the-gioi/duong-nha';
import type { PhanCach } from '../loi/dai-phan-cach';
import type { DoanGach, KieuGach, VachKe } from '../loi/vach-gach';
import { MAT_NEN_THI_CONG, NHAN_MAT_DUONG } from '../loi/loai-mat';
import { ghiStudio } from '../chung/studio-ghi';

export const kho = ((): Storage | null => { try { return window.localStorage; } catch { return null; } })();

export type CongCu = 'chon' | 'diem' | 'duong' | 'vung' | 'nha' | 'mo-hinh' | 'dia-hinh' | 'ha-tang' | 'hu-hong' | 'cong-trinh' | 'rai' | 'do' | 'mat-bang' | 'vach-ke' | 'cau-thang' | 'nen-mong' | 'co-rai';
export type Chon = { kieu: 'tao' | 'ban-the' | 'nha-sinh' | 'duong-sinh' | 'dia-danh' | 'don-vi' | 'cong-trinh' | 'ho' | 'npc'; id: string } | null;
export interface DiaDanhMay { ma: string; ten: string; loai: string; viDo: number; kinhDo: number; moTa: string | null; lienKet: string | null; hienThi: number; thuTu: number; anh?: string | null; nhan?: string[]; thuocTinh?: Record<string, string> }
export interface DonViMay { ma: string; ten: string; loai: string | null; kieu: string | null; diaChi: string | null; gioLamViec: string | null; viDo: number; kinhDo: number; moTa: string | null; sdt: string | null; hienThi: number; thuTu: number; nhanSu: unknown[] }

// Đợt 9 Q10 (Z7): + Cao tốc, Hương lộ; "Đường huyện / xã" -> "Đường xã"; "Đường đất" BỎ khỏi danh sách chọn (đường cũ tự chuyển).
export const NHAN_CAP: Record<CapDuong, string> = { motorway: 'Cao tốc', primary: 'Quốc lộ / đường chính', secondary: 'Đường tỉnh', 'huong-lo': 'Hương lộ', tertiary: 'Đường xã', unclassified: 'Đường liên ấp', residential: 'Đường trong khu dân cư', service: 'Đường nội bộ / hẻm', track: 'Đường đất (cũ)', path: 'Lối đi bộ' };
export const NHAN_CAP_CHON = Object.fromEntries(Object.entries(NHAN_CAP).filter(([k]) => k !== 'track')) as Record<CapDuong, string>;
export const NHAN_VUNG: Record<KieuVung, string> = { 'khu-cam': 'Khu cấm đi vào', 'ruong-lua': 'Ruộng lúa', 'hang-rao': 'Hàng rào', 'khu-dan-cu': 'Khu dân cư', 'vuon-cay': 'Vườn cây', 'bai-do': 'Bãi đỗ xe', 'mat-nuoc': 'Ao / hồ / mặt nước' };
export const MAU_VUNG: Record<KieuVung, string> = { 'khu-cam': '#ef4444', 'ruong-lua': '#84cc16', 'hang-rao': '#a16207', 'khu-dan-cu': '#f97316', 'vuon-cay': '#22c55e', 'bai-do': '#94a3b8', 'mat-nuoc': '#0ea5e9' };
export const NHAN_LOAI_DD: Record<string, string> = { 'tham-quan': 'Tham quan', 'tin-nguong': 'Tín ngưỡng', 'dinh-nui': 'Đỉnh núi', 'diem-ngam': 'Điểm ngắm', 'di-tich': 'Di tích', moc: 'Mốc', 'tram-kiem-soat': 'Trạm kiểm soát', 'vi-tri-camera': 'Vị trí camera (chỉ studio)' };
export const MAU_DD: Record<string, string> = { 'tham-quan': '#22c55e', 'tin-nguong': '#f59e0b', 'dinh-nui': '#a78bfa', 'diem-ngam': '#38bdf8', 'di-tich': '#f472b6', moc: '#94a3b8', 'tram-kiem-soat': '#ef4444', 'vi-tri-camera': '#e879f9' };
export const NHAN_MAT: Record<string, string> = { '': '(theo cấp đường)', ...NHAN_MAT_DUONG };
export const NHAN_MAT_NEN: Record<string, string> = Object.fromEntries(MAT_NEN_THI_CONG.map((m) => [m, NHAN_MAT_DUONG[m]]));

export interface KetQuaApi<T> { ok: boolean; status: number; data?: T; message?: string }
export const api = async <T>(duong: string, phuongThuc = 'GET', than?: unknown): Promise<KetQuaApi<T>> => {
  try {
    const tt = than === undefined ? undefined : JSON.stringify(than);
    const r = phuongThuc === 'GET' ? await fetch(duong, { credentials: 'same-origin' }) : await ghiStudio(duong, phuongThuc, tt);
    const b = await r.json().catch(() => null) as { data?: T; message?: string } | null;
    return { ok: r.ok, status: r.status, data: b?.data, message: b?.message };
  } catch { return { ok: false, status: 0, message: 'Không tới được máy chủ.' }; }
};

export type DongGuiDuyet = { id: number; nguoi: string; ghiChu: string; guiLuc: string; trangThai: string; xuLyBoi: string | null; lyDo: string | null; noiDung: string | null };
export type DuongHien = { id: string; moi: boolean; d: Duong & SuaDuong };
export type NhaHien = { id: string; moi: boolean; n: Nha };
export type MatCatGt = { viaHe?: number; ranh?: number; sauRanh?: number; cachCong?: number; phanCach?: PhanCach | null };
export type VachGachGt = { vachKe?: VachKe | null; gachHe?: KieuGach; gachHeDoan?: DoanGach[] };
