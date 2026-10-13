/**
 * NHÂN VẬT THẬT - phần THUẦN: từ cấu hình của màn tạo nhân vật suy ra lưới nào của tệp .glb được hiện và màu quần.
 * Tên lưới là hợp đồng với `tools/blender/nhan-vat.py`.
 */
import type { CauHinhNhanVat, KieuToc, TrangPhuc } from './nhan-vat';

export type TrangThaiNv = 'dung' | 'di' | 'chay' | 'boi' | 'ngoi';

const TOC: Record<KieuToc, string> = { ngan: 'toc-ngan', dai: 'toc-dai', bui: 'toc-bui', 'duoi-ngua': 'toc-duoi-ngua' };
const AO: Record<TrangPhuc, string[]> = {
  'du-khach': ['ao-ngan-tay'], trekking: ['ao-dai-tay'], 'ao-ba-ba': ['ao-dai-tay'], 'ao-dai': ['ao-dai-tay', 'ta-ao-dai'],
};
/** Mọi lưới CÓ điều kiện (tóc, áo). Lưới ngoài danh sách này (thân, mắt, giày, quần) luôn hiện. */
const CO_DIEU_KIEN = [...Object.values(TOC), 'ao-ngan-tay', 'ao-dai-tay', 'ta-ao-dai'];

export const luoiHien = (c: Pick<CauHinhNhanVat, 'toc' | 'trangPhuc'>): { bat: Set<string>; tatCa: Set<string> } => ({
  bat: new Set([TOC[c.toc], ...AO[c.trangPhuc], 'than', 'mat', 'giay', 'quan']),
  tatCa: new Set([...CO_DIEU_KIEN, 'than', 'mat', 'giay', 'quan']),
});

/** Quần: jean xanh đậm (du khách), kaki (trekking), đen (bà ba), trắng (áo dài). */
export const mauQuan = (t: TrangPhuc): string => ({ 'du-khach': '#2b3a55', trekking: '#6b5b3e', 'ao-ba-ba': '#16161a', 'ao-dai': '#f4f4f5' }[t]);

/** Trạng thái hoạt ảnh từ trạng thái chơi. Bơi thắng ngồi xe (xuống nước là xuống xe). */
export const trangThaiNv = (v: { boi: boolean; ngoiXe: boolean; dangDi: boolean; chay: boolean }): TrangThaiNv =>
  (v.boi ? 'boi' : v.ngoiXe ? 'ngoi' : v.dangDi ? (v.chay ? 'chay' : 'di') : 'dung');
