/**
 * NHÂN VẬT THẬT - phần THUẦN: từ cấu hình của màn tạo nhân vật suy ra lưới nào của tệp .glb được hiện và màu quần.
 * Tên lưới là hợp đồng với `tools/blender/nhan-vat.py`.
 */
import type { CauHinhNhanVat, KieuToc, TrangPhuc } from './nhan-vat';

/** Cử chỉ (Phase 3 đợt 13/10): người tự động làm khi gặp nhau / bị bất ngờ; `voi` = bước vội. Tên là tên hoạt ảnh trong tệp .glb. */
export const CU_CHI = ['gai-dau', 'giat-minh', 'vay-tay', 'nhin-quanh', 'noi-chuyen'] as const;
export type CuChi = (typeof CU_CHI)[number];
export type TrangThaiNv = 'dung' | 'di' | 'chay' | 'boi' | 'ngoi' | 'voi' | CuChi;
/** Thời lượng một lượt của từng cử chỉ (giây) - khớp số khung ở `tools/blender/nhan-vat.py` (24 khung/giây). */
export const DAI_CU_CHI: Record<CuChi, number> = { 'gai-dau': 2, 'giat-minh': 1.25, 'vay-tay': 2, 'nhin-quanh': 3, 'noi-chuyen': 3 };

const TOC: Record<KieuToc, string> = { ngan: 'toc-ngan', dai: 'toc-dai', bui: 'toc-bui', 'duoi-ngua': 'toc-duoi-ngua' };
const AO: Record<TrangPhuc, string[]> = {
  'du-khach': ['ao-ngan-tay'], trekking: ['ao-dai-tay'], 'ao-ba-ba': ['ao-dai-tay'], 'ao-dai': ['ao-dai-tay', 'ta-ao-dai'],
  // Khmer giản lược: áo tay dài + xà rông (thay quần) + khăn krama.
  khmer: ['ao-dai-tay', 'xa-rong', 'khan-krama'],
};
/** Mọi lưới CÓ điều kiện (tóc, áo, xà rông, khăn, quần). Lưới ngoài danh sách này (thân, mắt, giày) luôn hiện. */
const CO_DIEU_KIEN = [...Object.values(TOC), 'ao-ngan-tay', 'ao-dai-tay', 'ta-ao-dai', 'xa-rong', 'khan-krama', 'quan'];

export const luoiHien = (c: Pick<CauHinhNhanVat, 'toc' | 'trangPhuc'>): { bat: Set<string>; tatCa: Set<string> } => ({
  // Xà rông thay quần: để quần bên dưới thì ống quần thò ra ở bắp chân và thúc qua vải khi bước.
  bat: new Set([TOC[c.toc], ...AO[c.trangPhuc], 'than', 'mat', 'giay', ...(c.trangPhuc === 'khmer' ? [] : ['quan'])]),
  tatCa: new Set([...CO_DIEU_KIEN, 'than', 'mat', 'giay']),
});

/** Quần: jean xanh đậm (du khách), kaki (trekking), đen (bà ba), trắng (áo dài). */
export const mauQuan = (t: TrangPhuc): string => ({ 'du-khach': '#2b3a55', trekking: '#6b5b3e', 'ao-ba-ba': '#16161a', 'ao-dai': '#f4f4f5', khmer: '#5b2a2a' }[t]);

/** Áo của bộ Khmer: màu ngà cố định - màu người chơi chọn dành cho xà rông (`mauXaRong`). */
export const MAU_AO_KHMER = '#efe6d2';
/** Xà rông: màu người chơi chọn, hạ còn 55% độ sáng cho ra tông TRẦM (quyết định 13/10/2026). */
export const mauXaRong = (hex: string): string => {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  const k = (v: number) => Math.round(v * 0.55).toString(16).padStart(2, '0');
  return Number.isFinite(n) && /^#[0-9a-f]{6}$/i.test(hex) ? `#${k((n >> 16) & 255)}${k((n >> 8) & 255)}${k(n & 255)}` : '#5b2a2a';
};

/** Trạng thái hoạt ảnh từ trạng thái chơi. Bơi thắng ngồi xe (xuống nước là xuống xe). */
export const trangThaiNv = (v: { boi: boolean; ngoiXe: boolean; dangDi: boolean; chay: boolean }): TrangThaiNv =>
  (v.boi ? 'boi' : v.ngoiXe ? 'ngoi' : v.dangDi ? (v.chay ? 'chay' : 'di') : 'dung');
