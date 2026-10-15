/**
 * NHÂN VẬT THẬT - phần THUẦN: từ cấu hình của màn tạo nhân vật suy ra lưới nào của tệp .glb được hiện và màu quần.
 * Tên lưới là hợp đồng với `tools/blender/nhan-vat.py`.
 */
import type { CauHinhNhanVat, CheMat, KieuToc, Mu, TrangPhuc } from './nhan-vat';

/** Cử chỉ (Phase 3 đợt 13/10): người tự động làm khi gặp nhau / bị bất ngờ; `voi` = bước vội. Tên là tên hoạt ảnh trong tệp .glb. */
export const CU_CHI = ['gai-dau', 'giat-minh', 'vay-tay', 'nhin-quanh', 'noi-chuyen'] as const;
export type CuChi = (typeof CU_CHI)[number];
/** Hoạt ảnh thêm ở đợt 2 ngày 13/10/2026 (Phase 4): chạy bộ, chụp ảnh, đứng nghiêm, chào, vượt lan can, thở dốc, bay. */
export const HOAT_ANH_MOI = ['chay-bo', 'chup-anh', 'nghiem', 'chao', 'leo-rao', 'tho-doc', 'bay'] as const;
/** Đợt 3 ngày 14/10/2026 (Phase 5): trườn, nhảy co chân, vượt chướng ngại, treo dù, bảy động tác tại chỗ, bốn cử chỉ trò chuyện. */
export const HOAT_ANH_DOT_3 = ['truon', 'nhay', 'vuot', 'treo-du', 'ngam-sao', 'vo', 'nhay-mua', 'nhay-day', 'the-duc', 'yoga', 'thien', 'ke-chuyen', 'bat-ngo', 'cuoi-lon', 'vay-xa'] as const;
/** Đợt 4 Phase A7 (Nắng gắt): lau mồ hôi trán. Tên là HỢP ĐỒNG với `tools/blender/nhan-vat.py`. */
export const HOAT_ANH_DOT_4 = ['lau-mo-hoi'] as const;
export type TrangThaiNv = 'dung' | 'di' | 'chay' | 'boi' | 'ngoi' | 'voi' | CuChi | (typeof HOAT_ANH_MOI)[number] | (typeof HOAT_ANH_DOT_3)[number] | (typeof HOAT_ANH_DOT_4)[number];
/** Thời lượng một lượt (giây) của các hoạt ảnh phát MỘT lượt - khớp số khung ở `tools/blender/nhan-vat.py` (24 khung/giây). */
export const DAI_MOT_LUOT = { 'chup-anh': 3, chao: 2.5, 'leo-rao': 1.25, nhay: 22 / 24, vuot: 1.25, 'bat-ngo': 1.5 } as const;
/** Thời lượng một lượt của từng cử chỉ (giây) - khớp số khung ở `tools/blender/nhan-vat.py` (24 khung/giây). */
export const DAI_CU_CHI: Record<CuChi, number> = { 'gai-dau': 2, 'giat-minh': 1.25, 'vay-tay': 2, 'nhin-quanh': 3, 'noi-chuyen': 3 };

const TOC: Record<KieuToc, string> = {
  ngan: 'toc-ngan', dai: 'toc-dai', bui: 'toc-bui', 'duoi-ngua': 'toc-duoi-ngua', tet: 'toc-tet', 'bob-dai': 'toc-bob-dai', 'cat-cao': 'toc-cat-cao',
};
/**
 * MỖI BỘ MỘT TẬP LƯỚI RIÊNG (đợt 2 ngày 13/10/2026, Phase 4). Trước đây trekking / áo bà ba / áo dài / Khmer dùng chung lưới
 * `ao-dai-tay` - chọn bộ nào trông cũng như nhau; tà áo dài là hai tấm phẳng rời (`ta-ao-dai`) không dính vào áo.
 */
const BO: Record<TrangPhuc, string[]> = {
  'du-khach': ['ao-ngan-tay', 'quan'], trekking: ['ao-dai-tay', 'quan', 'ba-lo'], 'ao-ba-ba': ['ao-ba-ba', 'quan-rong'],
  // Áo dài LIỀN tà (một lưới) + quần ống rộng trắng.
  'ao-dai': ['ao-dai', 'quan-rong'],
  // Khmer giản lược: áo tay dài + xà rông (thay quần - để quần bên dưới thì ống quần thò ra và thúc qua vải khi bước) + khăn krama.
  khmer: ['ao-dai-tay', 'xa-rong', 'khan-krama'],
  // Cảnh sát khu vực (chỉ nhân vật tự động): áo + quần đồng phục, cấp hiệu Đại uý + thắt lưng, bảng tên "CSKV", mũ kê-pi.
  cskv: ['ao-dai-tay', 'quan', 'cskv-phu-hieu', 'cskv-bang-ten', 'mu-kepi'],
};
const MU: Record<Exclude<Mu, 'khong'>, string> = { 'non-la': 'non-la', 'non-coi': 'non-coi', 'luoi-trai': 'mu-luoi-trai', 'tai-beo': 'mu-tai-beo', 'bao-hiem': 'mu-bao-hiem' };
const CHE: Record<Exclude<CheMat, 'khong'>, string> = { 'khau-trang': 'khau-trang', khan: 'khan-che-mat' };
/** Lưới LUÔN hiện. */
const LUON = ['than', 'mat', 'giay', 'long-may', 'long-mi'];
/** Lưới bản đồ bật / tắt LÚC CHẠY (không theo cấu hình): mũ bảo hiểm khi lên xe máy, máy ảnh khi Checkin. */
export const LUOI_DONG = ['mu-bao-hiem', 'may-anh', 'hoa'] as const;
/** Lưới gắn vào ĐẦU - ẩn hết ở góc nhìn thứ nhất (camera nằm trong đầu). */
export const laLuoiDau = (ten: string): boolean => ten.startsWith('toc-') || ten.startsWith('mu-') || ['non-la', 'non-coi', 'khau-trang', 'khan-che-mat', 'long-may', 'long-mi', 'mat', 'may-anh'].includes(ten);
/** Xe phải đội mũ bảo hiểm. */
export const canMuBaoHiem = (pt: string): boolean => pt === 'xe-may' || pt === 'xe-may-dien' || pt === 'xe-dap-dien';

export const luoiHien = (c: Pick<CauHinhNhanVat, 'toc' | 'trangPhuc'> & Partial<Pick<CauHinhNhanVat, 'mu' | 'che'>>): { bat: Set<string>; tatCa: Set<string> } => {
  const bat = new Set([TOC[c.toc], ...BO[c.trangPhuc], ...LUON]);
  // Đồng phục đã có mũ kê-pi: không đội thêm mũ khác.
  if (c.mu && c.mu !== 'khong' && c.trangPhuc !== 'cskv') bat.add(MU[c.mu]);
  if (c.che && c.che !== 'khong') bat.add(CHE[c.che]);
  return { bat, tatCa: new Set([...Object.values(TOC), ...Object.values(BO).flat(), ...Object.values(MU), ...Object.values(CHE), ...LUON, ...LUOI_DONG]) };
};

/** Quần: jean xanh đậm (du khách), kaki (trekking), đen (bà ba), trắng (áo dài). */
export const mauQuan = (t: TrangPhuc): string => ({ 'du-khach': '#2b3a55', trekking: '#6b5b3e', 'ao-ba-ba': '#16161a', 'ao-dai': '#f4f4f5', khmer: '#5b2a2a', cskv: '#5d6440' }[t]);
/** Áo đồng phục Cảnh sát khu vực (màu cỏ úa nhạt - minh hoạ). */
export const MAU_AO_CSKV = '#a7ad78';
/** Màu cố định của phụ kiện không theo màu trang phục. */
export const MAU_PHU_KIEN: Record<string, string> = { 'mu-luoi-trai': '#22324f', 'khau-trang': '#cfe6f2' };
/** Pha màu `hex` với trắng theo tỉ lệ `k` (0 = giữ nguyên, 1 = trắng) - khăn che nắng lấy màu trang phục pha nhạt. */
export const phaTrang = (hex: string, k: number): string => {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  if (!Number.isFinite(n) || !/^#[0-9a-f]{6}$/i.test(hex)) return '#e5e7eb';
  const p = (v: number) => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0');
  return `#${p((n >> 16) & 255)}${p((n >> 8) & 255)}${p(n & 255)}`;
};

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
