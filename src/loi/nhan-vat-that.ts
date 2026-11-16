/**
 * NHÂN VẬT THẬT - phần THUẦN: từ cấu hình của màn tạo nhân vật suy ra lưới nào của tệp .glb được hiện và màu quần.
 * Tên lưới là hợp đồng với `tools/blender/nhan-vat.py`.
 */
import type { Ao, Giay, HoSoV2, Quan } from './nhan-vat-v2';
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
/** Đợt 8 P4 (Y7): bò (tay chân đối), nằm sấp nghỉ, lặn kiểu ếch. HỢP ĐỒNG với `tools/blender/nhan-vat.py`. */
export const HOAT_ANH_DOT_8 = ['bo', 'nam', 'lan'] as const;
/** Đợt 9 Q2 (Z29): chuyển tiếp nằm ngửa / ngồi thiền - phát bằng cách TUA theo pha (`loi/dong-tac.ts` `CLIP_VAO`). HỢP ĐỒNG với Blender. */
export const HOAT_ANH_DOT_9 = ['ngam-sao-vao', 'thien-vao'] as const;
export type TrangThaiNv = 'dung' | 'di' | 'chay' | 'boi' | 'ngoi' | 'voi' | CuChi | (typeof HOAT_ANH_MOI)[number] | (typeof HOAT_ANH_DOT_3)[number] | (typeof HOAT_ANH_DOT_4)[number] | (typeof HOAT_ANH_DOT_8)[number] | (typeof HOAT_ANH_DOT_9)[number];
/** Thời lượng một lượt (giây) của các hoạt ảnh phát MỘT lượt - khớp số khung ở `tools/blender/nhan-vat.py` (24 khung/giây). */
export const DAI_MOT_LUOT = { 'chup-anh': 3, chao: 2.5, 'leo-rao': 1.25, nhay: 22 / 24, vuot: 1.25, 'bat-ngo': 1.5 } as const;
/** Thời lượng một lượt của từng cử chỉ (giây) - khớp số khung ở `tools/blender/nhan-vat.py` (24 khung/giây). */
export const DAI_CU_CHI: Record<CuChi, number> = { 'gai-dau': 2, 'giat-minh': 1.25, 'vay-tay': 2, 'nhin-quanh': 3, 'noi-chuyen': 3 };

/** `troc` (đầu cạo) không có lưới tóc. */
const TOC: Record<Exclude<KieuToc, 'troc'>, string> = {
  ngan: 'toc-ngan', dai: 'toc-dai', bui: 'toc-bui', 'duoi-ngua': 'toc-duoi-ngua', tet: 'toc-tet', 'bob-dai': 'toc-bob-dai', 'cat-cao': 'toc-cat-cao',
  'ngan-2': 'toc-ngan-2', xoan: 'toc-xoan',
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
  // Cảnh sát khu vực (chỉ nhân vật tự động): áo + quần đồng phục, cấp hiệu Đại úy + thắt lưng, bảng tên "CSKV", mũ kê-pi.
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

/**
 * SLOT v2 (đợt 4 Phase B3) -> lưới. Món trùng dáng với lưới đã có thì dùng lại (thun cổ tròn = áo ngắn tay, quần tây = quần dài,
 * chân váy = xà rông...). Tên lưới là HỢP ĐỒNG với `tools/blender/nhan-vat.py`.
 */
export const AO_LUOI: Record<Exclude<Ao, 'theo-bo' | 'khong'>, string> = {
  'thun-co-tron': 'ao-ngan-tay', 'coc-tay': 'ao-ngan-tay', polo: 'ao-polo', 'so-mi': 'ao-so-mi', 'so-mi-cach-dieu': 'ao-so-mi',
  'dai-tay': 'ao-dai-tay', croptop: 'ao-croptop', 'ba-ba': 'ao-ba-ba', khoac: 'ao-khoac',
};
export const QUAN_LUOI: Record<Exclude<Quan, 'theo-bo' | 'khong'>, string[]> = {
  dai: ['quan'], tay: ['quan'], 'the-thao': ['quan'], 'ong-loe': ['quan-rong'], lung: ['quan-lung'], dui: ['quan-dui'], boi: ['quan-boi'],
  'chan-vay': ['xa-rong'], vay: ['xa-rong'],
};
/** Dép / guốc: đế + quai riêng; giày MPFB vẫn hiện nhưng tô MÀU DA (bàn chân trần - mặt nạ giày đã xóa lưới bàn chân của thân). */
export const GIAY_LUOI: Record<Exclude<Giay, 'theo-bo'>, { de?: string; chanTran: boolean }> = {
  'the-thao': { chanTran: false }, 'giay-da': { chanTran: false }, 'dep-to-ong': { de: 'de-dep', chanTran: true },
  'dep-lao': { de: 'de-dep', chanTran: true }, sandal: { de: 'de-dep', chanTran: true }, guoc: { de: 'de-guoc', chanTran: true },
};
const LUOI_SLOT = [...new Set([...Object.values(AO_LUOI), ...Object.values(QUAN_LUOI).flat(), 'de-dep', 'de-guoc'])];
const laAo = (t: string) => t.startsWith('ao-');
const laQuan = (t: string) => t.startsWith('quan') || t === 'xa-rong';

export const luoiHien = (c: Pick<CauHinhNhanVat, 'toc' | 'trangPhuc'> & Partial<Pick<CauHinhNhanVat, 'mu' | 'che'>> & Partial<Pick<HoSoV2, 'ao' | 'quan' | 'giay'>>): { bat: Set<string>; tatCa: Set<string> } => {
  let bo = [...BO[c.trangPhuc]];
  // Slot v2 khác "theo bộ" thay phần áo / quần của bộ (đồ toàn thân đã bị `chuanHoaV2` ép về theo bộ).
  // NV1: "Không áo / quần ngoài" bỏ lớp ngoài - lớp nền nội y (`loi/noi-y.ts`) lộ ra.
  if (c.ao && c.ao !== 'theo-bo') bo = [...bo.filter((t) => !laAo(t)), ...(c.ao === 'khong' ? [] : [AO_LUOI[c.ao]])];
  if (c.quan && c.quan !== 'theo-bo') bo = [...bo.filter((t) => !laQuan(t)), ...(c.quan === 'khong' ? [] : QUAN_LUOI[c.quan])];
  if (c.quan === 'vay' && (!c.ao || c.ao === 'theo-bo')) bo = [...bo.filter((t) => !laAo(t)), 'ao-ngan-tay'];
  const de = c.giay && c.giay !== 'theo-bo' ? GIAY_LUOI[c.giay].de : undefined;
  if (de) bo.push(de);
  const bat = new Set([...bo, ...LUON]);
  if (c.toc !== 'troc') bat.add(TOC[c.toc]);
  // Đồng phục đã có mũ kê-pi: không đội thêm mũ khác.
  if (c.mu && c.mu !== 'khong' && c.trangPhuc !== 'cskv') bat.add(MU[c.mu]);
  if (c.che && c.che !== 'khong') bat.add(CHE[c.che]);
  return { bat, tatCa: new Set([...Object.values(TOC), ...Object.values(BO).flat(), ...Object.values(MU), ...Object.values(CHE), ...LUON, ...LUOI_DONG, ...LUOI_SLOT]) };
};

/** Quần: jean xanh đậm (du khách), kaki (trekking), đen (bà ba), trắng (áo dài). */
export const mauQuan = (t: TrangPhuc): string => ({ 'du-khach': '#2b3a55', trekking: '#6b5b3e', 'ao-ba-ba': '#16161a', 'ao-dai': '#f4f4f5', khmer: '#5b2a2a', cskv: '#5d6440' }[t]);
/** Áo đồng phục Cảnh sát khu vực (màu cỏ úa nhạt - minh họa). */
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
