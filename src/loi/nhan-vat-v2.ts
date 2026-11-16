/**
 * HỒ SƠ NHÂN VẬT v2 (đợt 4, Phase B1 - kế hoạch tạo hình nhân vật người Việt, đã chỉnh cho hệ thống này) - phần THUẦN.
 *
 * Mở rộng `CauHinhNhanVat` (v1) mà KHÔNG làm vỡ thứ đang chạy: các trường cũ giữ nguyên, `trangPhuc` vẫn là "bộ" mặc định; các
 * SLOT mới (áo / quần / giày dép) có giá trị `theo-bo` = vẽ như bộ cũ cho tới khi Phase B3 dựng lưới mới. Đồ TOÀN THÂN (áo dài,
 * Khmer, đồng phục) khóa áo + quần. Kiểu tóc theo GIỚI. Biểu cảm + thanh trượt khuôn mặt (Phase B2 dựng shape key tương ứng).
 * Lưu trên thiết bị; mã chia sẻ `NC2.<base64url>.<kiểm>` để gửi nhân vật cho người khác.
 */
import { KHOANG_CHAN_MAC_DINH } from './noi-y';
import { KHOA_NHAN_VAT, MAC_DINH, chuanHoa, type CauHinhNhanVat, type GioiTinh, type KieuToc, type TrangPhuc } from './nhan-vat';

export const PHIEN_BAN_HO_SO = 2;

export type Ao = 'theo-bo' | 'khong' | 'thun-co-tron' | 'polo' | 'so-mi' | 'so-mi-cach-dieu' | 'coc-tay' | 'dai-tay' | 'croptop' | 'ba-ba' | 'khoac';
export type Quan = 'theo-bo' | 'khong' | 'dai' | 'tay' | 'the-thao' | 'ong-loe' | 'lung' | 'dui' | 'boi' | 'vay' | 'chan-vay';
export type Giay = 'theo-bo' | 'the-thao' | 'dep-to-ong' | 'dep-lao' | 'sandal' | 'giay-da' | 'guoc';
export type HoaVan = 'tron' | 'soc' | 'caro' | 'ke-o' | 'cham-bi' | 'hoa' | 'ran';
export type BieuCam = 'binh-thuong' | 'vui-ve' | 'tuc-gian' | 'ham-huc' | 'buon' | 'ngac-nhien' | 'cuon-hut' | 'xinh-dep' | 'thong-minh' | 'tri-tue' | 'cao-quy';
/** Thanh trượt khuôn mặt, mỗi kênh -1..1 (0 = mặt gốc). Giới hạn chống méo lưới đặt ở `KEP_MAT`. */
export const KENH_MAT = ['matTo', 'matXech', 'miMat', 'songMui', 'canhMui', 'moiDay', 'moiRong', 'cam', 'goMa', 'ham', 'matDai'] as const;
export type KenhMat = (typeof KENH_MAT)[number];
export type KhuonMat = Record<KenhMat, number>;

export const NHAN_AO: Record<Ao, string> = {
  'theo-bo': 'Áo theo bộ', khong: 'Không áo ngoài', 'thun-co-tron': 'Áo thun cổ tròn', polo: 'Áo thun polo', 'so-mi': 'Áo sơ mi', 'so-mi-cach-dieu': 'Áo sơ mi cách điệu',
  'coc-tay': 'Áo cộc tay', 'dai-tay': 'Áo dài tay', croptop: 'Áo croptop', 'ba-ba': 'Áo bà ba', khoac: 'Áo khoác',
};
export const NHAN_QUAN: Record<Quan, string> = {
  'theo-bo': 'Quần theo bộ', khong: 'Không quần ngoài', dai: 'Quần dài', tay: 'Quần tây', 'the-thao': 'Quần thể thao', 'ong-loe': 'Quần ống loe', lung: 'Quần lửng',
  dui: 'Quần đùi', boi: 'Quần bơi', vay: 'Váy liền', 'chan-vay': 'Chân váy',
};
export const NHAN_GIAY: Record<Giay, string> = {
  'theo-bo': 'Giày theo bộ', 'the-thao': 'Giày thể thao', 'dep-to-ong': 'Dép tổ ong', 'dep-lao': 'Dép lào', sandal: 'Sandal', 'giay-da': 'Giày da', guoc: 'Guốc',
};
export const NHAN_HOA_VAN: Record<HoaVan, string> = { tron: 'Trơn', soc: 'Sọc', caro: 'Caro', 'ke-o': 'Kẻ ô', 'cham-bi': 'Chấm bi', hoa: 'Hoa', ran: 'Rằn' };
export const NHAN_BIEU_CAM: Record<BieuCam, string> = {
  'binh-thuong': 'Bình thường', 'vui-ve': 'Vui vẻ', 'tuc-gian': 'Tức giận', 'ham-huc': 'Hậm hực', buon: 'Buồn', 'ngac-nhien': 'Ngạc nhiên',
  'cuon-hut': 'Cuốn hút', 'xinh-dep': 'Xinh đẹp', 'thong-minh': 'Thông minh', 'tri-tue': 'Trí tuệ', 'cao-quy': 'Cao quý',
};
export const NHAN_KENH_MAT: Record<KenhMat, string> = {
  matTo: 'Cỡ mắt', matXech: 'Độ xếch mắt', miMat: 'Mí mắt', songMui: 'Sống mũi', canhMui: 'Cánh mũi', moiDay: 'Độ dày môi', moiRong: 'Bề rộng miệng',
  cam: 'Cằm', goMa: 'Gò má', ham: 'Quai hàm', matDai: 'Mặt dài / tròn',
};

/** Món chỉ hợp một giới (người chơi vẫn tự do chọn - đây là MẶC ĐỊNH lọc danh sách, có nút "Hiện tất cả" ở B4). */
export const CHI_NU = { ao: ['croptop'] as Ao[], quan: ['vay', 'chan-vay'] as Quan[], giay: ['guoc'] as Giay[] };
/** Kiểu tóc theo giới (danh sách gợi ý; tóc vẫn chọn chéo được). */
export const TOC_THEO_GIOI: Record<GioiTinh, KieuToc[]> = {
  nam: ['ngan', 'cat-cao', 'ngan-2', 'bui', 'xoan', 'duoi-ngua', 'troc'],
  nu: ['dai', 'bui', 'duoi-ngua', 'tet', 'bob-dai', 'ngan', 'cat-cao', 'xoan'],
};
/** Bộ trang phục TOÀN THÂN: khóa slot áo + quần (giày vẫn đổi được). */
export const BO_TOAN_THAN: TrangPhuc[] = ['ao-dai', 'khmer', 'cskv'];

export interface HoSoV2 extends CauHinhNhanVat {
  v: 2;
  ao: Ao;
  quan: Quan;
  giay: Giay;
  hoaVanAo: HoaVan;
  hoaVanQuan: HoaVan;
  /** Chỉ số trong `MAU_AO` (dùng chung bảng màu). */
  mauQuan: number;
  mauGiay: number;
  bieuCam: BieuCam;
  mat: KhuonMat;
  /** NV1: khoảng cách hai chân 0..1 (0 = mắt cá chạm nhau) - `loi/noi-y.ts` `khoangChanDich`. Nằm trong mã chia sẻ (người khác thấy đúng dáng). */
  khoangChan: number;
}

export const MAT_GOC: KhuonMat = Object.fromEntries(KENH_MAT.map((k) => [k, 0])) as KhuonMat;
/** Giới hạn từng kênh (tránh mặt méo khi kéo cực đại): mắt xếch / gò má chỉ +-0,7. */
export const KEP_MAT: Record<KenhMat, number> = { matTo: 1, matXech: 0.7, miMat: 1, songMui: 1, canhMui: 1, moiDay: 1, moiRong: 0.8, cam: 1, goMa: 0.7, ham: 1, matDai: 0.8 };

const trong = <T extends string>(x: unknown, ds: Record<T, string>, md: T): T => (typeof x === 'string' && x in ds ? (x as T) : md);
const chiSo = (x: unknown, md: number, dai = 8): number => { const n = Math.trunc(Number(x)); return Number.isInteger(n) && n >= 0 && n < dai ? n : md; };

/** NV1: thanh khoảng cách hai chân (0..1, 2 chữ số). Hồ sơ cũ chưa có -> mặc định (hẹp hơn dáng cũ). */
export const soKhoangChan = (x: unknown): number => { const n = Number(x); return x !== undefined && x !== null && x !== '' && Number.isFinite(n) ? Math.round(Math.min(1, Math.max(0, n)) * 100) / 100 : KHOANG_CHAN_MAC_DINH; };

export const chuanHoaMat = (x: unknown): KhuonMat => {
  const t = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  return Object.fromEntries(KENH_MAT.map((k) => {
    const n = Number(t[k]);
    return [k, Number.isFinite(n) ? Math.round(Math.max(-KEP_MAT[k], Math.min(KEP_MAT[k], n)) * 100) / 100 : 0];
  })) as KhuonMat;
};

/**
 * Chuẩn hóa hồ sơ bất kỳ (v1 đã lưu, v2, dữ liệu hỏng, mã chia sẻ) về v2 hợp lệ. Hồ sơ v1 DI TRÚ: mọi slot = `theo-bo` (vẽ y như cũ),
 * mặt gốc, biểu cảm bình thường. Bộ toàn thân thì áo + quần bị ép về `theo-bo`.
 */
export const chuanHoaV2 = (tho: unknown): HoSoV2 => {
  const goc = chuanHoa(tho);
  const t = (tho && typeof tho === 'object' ? tho : {}) as Record<string, unknown>;
  const toanThan = BO_TOAN_THAN.includes(goc.trangPhuc);
  return {
    ...goc,
    v: 2,
    ao: toanThan ? 'theo-bo' : trong(t.ao, NHAN_AO, 'theo-bo'),
    quan: toanThan ? 'theo-bo' : trong(t.quan, NHAN_QUAN, 'theo-bo'),
    giay: trong(t.giay, NHAN_GIAY, 'theo-bo'),
    hoaVanAo: trong(t.hoaVanAo, NHAN_HOA_VAN, 'tron'),
    hoaVanQuan: trong(t.hoaVanQuan, NHAN_HOA_VAN, 'tron'),
    mauQuan: chiSo(t.mauQuan, 7),
    mauGiay: chiSo(t.mauGiay, 7),
    bieuCam: trong(t.bieuCam, NHAN_BIEU_CAM, 'binh-thuong'),
    mat: chuanHoaMat(t.mat),
    khoangChan: soKhoangChan(t.khoangChan),
  };
};

export const MAC_DINH_V2: HoSoV2 = chuanHoaV2(MAC_DINH);

/** Slot nào đang khóa (đồ toàn thân) - giao diện làm mờ ô chọn tương ứng. */
export const slotKhoa = (h: Pick<HoSoV2, 'trangPhuc'>): { ao: boolean; quan: boolean } => {
  const k = BO_TOAN_THAN.includes(h.trangPhuc);
  return { ao: k, quan: k };
};

/** Danh sách món GỢI Ý theo giới (lọc món chỉ-nữ khỏi danh sách nam). KHÔNG gồm `khong` (NV1 "Không ... ngoài") - NPC / ngẫu nhiên không bao
 * giờ ra món đó; ô chọn của người chơi tự thêm vào (`tro-choi/nhan-vat-modal.ts`). */
export const monTheoGioi = <T extends string>(ds: Record<T, string>, chiNu: T[], gioi: GioiTinh): T[] =>
  (Object.keys(ds) as T[]).filter((m) => m !== 'khong' && (gioi === 'nu' || !chiNu.includes(m)));

// ---- Mã chia sẻ: NC2.<base64url(JSON gọn)>.<kiểm 4 ký tự>. Không chứa tên hiển thị (riêng tư - người nhận tự đặt tên).
const kiemTong = (s: string): string => { let h = 2166136261; for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).slice(-4).padStart(4, '0'); };
const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const tuB64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export const maChiaSe = (h: HoSoV2): string => {
  const { ten: _bo, ...gon } = h as HoSoV2 & { ten?: string };
  const than = b64(JSON.stringify(gon));
  return `NC2.${than}.${kiemTong(than)}`;
};

/** Đọc mã chia sẻ; sai định dạng / sai kiểm / quá dài thì `null`. Kết quả luôn qua `chuanHoaV2` (dữ liệu người khác gửi). */
export const docMaChiaSe = (ma: string): HoSoV2 | null => {
  const m = /^NC2\.([A-Za-z0-9_-]{8,2000})\.([0-9a-z]{4})$/.exec(ma.trim());
  if (!m || kiemTong(m[1]) !== m[2]) return null;
  try { return chuanHoaV2(JSON.parse(tuB64(m[1]))); } catch { return null; }
};

/** Đọc hồ sơ đã lưu (cùng khóa với v1 - hồ sơ v1 tự di trú). `null` = chưa từng tạo. */
export const docHoSo = (kho: Pick<Storage, 'getItem'> | null): HoSoV2 | null => {
  try { const tho = kho?.getItem(KHOA_NHAN_VAT); return tho ? chuanHoaV2(JSON.parse(tho)) : null; } catch { return null; }
};
export const luuHoSo = (kho: Pick<Storage, 'setItem'> | null, h: HoSoV2): void => {
  try { kho?.setItem(KHOA_NHAN_VAT, JSON.stringify(chuanHoaV2(h))); } catch { /* chế độ riêng tư: bỏ qua */ }
};
