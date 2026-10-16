/**
 * CẤU HÌNH NHÂN VẬT (Giai đoạn 2, mục 5) - phần THUẦN: các lựa chọn, giá trị mặc định, kiểm hợp lệ, lưu/đọc.
 *
 * Nhân vật chỉ lưu TRÊN THIẾT BỊ (nguyên tắc N5 - không thu thập dữ liệu cá nhân). Người dùng chốt 12/10/2026: phong cách chân
 * thực + 4 bộ trang phục làm trước (du khách, trekking, áo bà ba, áo dài); trang phục dân tộc chờ người am hiểu tư vấn.
 * Hình dựng hiện là TẠM bằng khối cơ bản (`the-gioi/nhan-vat.ts`); mô hình glTF thật thay vào sau mà cấu hình này giữ nguyên.
 */
export type GioiTinh = 'nam' | 'nu';
export type Dang = 'gay' | 'vua' | 'dam';
export type KieuToc = 'ngan' | 'dai' | 'bui' | 'duoi-ngua' | 'tet' | 'bob-dai' | 'cat-cao' | 'ngan-2' | 'xoan' | 'troc';
/** Trang phục người chơi CHỌN được. */
export type TrangPhucChon = 'du-khach' | 'trekking' | 'ao-ba-ba' | 'ao-dai' | 'khmer';
/** `cskv` = đồng phục Cảnh sát khu vực: CHỈ nhân vật tự động mặc, người chơi không chọn được (`chuanHoa` không nhận). */
export type TrangPhuc = TrangPhucChon | 'cskv';
/** Phụ kiện (đợt 2 ngày 13/10/2026, Phase 4). Lên xe máy / xe đạp điện thì nhân vật TỰ đội mũ bảo hiểm. */
export type Mu = 'khong' | 'non-la' | 'non-coi' | 'luoi-trai' | 'tai-beo' | 'bao-hiem';
export type CheMat = 'khong' | 'khau-trang' | 'khan';

export interface CauHinhNhanVat {
  gioiTinh: GioiTinh;
  dang: Dang;
  /** Chiều cao (mét), 1,50 - 1,85. */
  cao: number;
  /** Chỉ số trong `MAU_DA`. */
  da: number;
  toc: KieuToc;
  /** Chỉ số trong `MAU_TOC`. */
  mauToc: number;
  trangPhuc: TrangPhuc;
  /** Chỉ số trong `MAU_AO` - màu chính của bộ trang phục. */
  mauAo: number;
  mu: Mu;
  che: CheMat;
}

/**
 * Tông da, sáng -> sẫm. Chỉnh 13/10/2026 cho hợp người Việt: ba tông đầu (sáng, tự nhiên, bánh mật) là dải thường gặp - người
 * TỰ ĐỘNG chỉ dùng ba tông này (`SO_TONG_DA_TU_DONG`); hai tông sẫm (rám nắng, nâu) vẫn để người chơi tự chọn.
 * ⚠️ Tông thứ hai là màu GỐC của ảnh chất liệu nhân vật thật (`the-gioi/mo-hinh.ts` nhân các tông khác theo tỉ lệ với nó).
 */
export const MAU_DA = ['#f2d3b6', '#e8b98f', '#dba77a', '#c48d5f', '#a06f48'];
export const SO_TONG_DA_TU_DONG = 3;
export const MAU_TOC = ['#1b1b1f', '#3a2a1e', '#6b4a2e', '#8d8d93', '#e6e6ea'];
export const MAU_AO = ['#2f6fb7', '#c2410c', '#15803d', '#7c3aed', '#be185d', '#f8fafc', '#7a4a2a', '#111827'];

/** TÊN từng màu (đợt 2 ngày 13/10/2026): ô chọn hiện tên thay cho "Tông da 1, 2, 3". Cùng thứ tự với ba bảng màu ở trên. */
export const TEN_MAU_DA = ['Tông da trắng', 'Tông da vàng', 'Tông da bánh mật', 'Tông da rám nắng', 'Tông da sạm'];
export const TEN_MAU_TOC = ['Tóc đen', 'Tóc nâu đen', 'Tóc nâu hạt dẻ', 'Tóc muối tiêu', 'Tóc bạc'];
export const TEN_MAU_AO = ['Màu áo xanh dương', 'Màu áo cam đất', 'Màu áo xanh lá', 'Màu áo tím', 'Màu áo hồng đậm', 'Màu áo trắng', 'Màu áo nâu', 'Màu áo đen'];

export const NHAN_GIOI_TINH: Record<GioiTinh, string> = { nam: 'Nam', nu: 'Nữ' };
export const NHAN_DANG: Record<Dang, string> = { gay: 'Gầy', vua: 'Vừa', dam: 'Ú' };
export const NHAN_TOC: Record<KieuToc, string> = {
  ngan: 'Tóc ngắn', dai: 'Tóc dài', bui: 'Tóc bob ngắn', 'duoi-ngua': 'Đuôi ngựa', tet: 'Tóc tết', 'bob-dai': 'Tóc bob dài', 'cat-cao': 'Tóc cắt cao',
  // Đợt 4 Phase B4: thêm để mỗi giới có 6-8 kiểu (kho tóc CC0 của MPFB chỉ có 10 kiểu - `troc` không có lưới, không tốn dung lượng).
  'ngan-2': 'Tóc ngắn rẽ ngôi', xoan: 'Tóc xoăn', troc: 'Đầu cạo',
};
export const NHAN_MU: Record<Mu, string> = { khong: 'Không đội mũ', 'non-la': 'Nón lá', 'non-coi': 'Nón cối', 'luoi-trai': 'Mũ lưỡi trai', 'tai-beo': 'Mũ tai bèo', 'bao-hiem': 'Mũ bảo hiểm' };
export const NHAN_CHE_MAT: Record<CheMat, string> = { khong: 'Không che mặt', 'khau-trang': 'Khẩu trang', khan: 'Khăn che nắng' };
export const NHAN_TRANG_PHUC: Record<TrangPhucChon, string> = {
  'du-khach': 'Du khách hiện đại', trekking: 'Trekking / leo núi', 'ao-ba-ba': 'Áo bà ba', 'ao-dai': 'Áo dài',
  // Bản GIẢN LƯỢC (người dùng chốt 13/10/2026): xà rông + áo + khăn krama rằn, màu trầm, không hoa văn tôn giáo. Là minh hoạ -
  // sửa khi có người am hiểu văn hoá Khmer góp ý.
  khmer: 'Trang phục Khmer (minh hoạ)',
};

/** Tỉ lệ người TỰ ĐỘNG mặc từng bộ (cộng lại = 1). Núi Cấm có đông đồng bào Khmer nên khoảng một phần năm mặc xà rông. */
export const TI_LE_TRANG_PHUC: Array<[TrangPhucChon, number]> = [['du-khach', 0.3], ['trekking', 0.15], ['ao-ba-ba', 0.25], ['ao-dai', 0.1], ['khmer', 0.2]];
/** Chọn trang phục cho người tự động từ một số ngẫu nhiên tất định trong [0, 1). */
export const trangPhucTuDong = (r: number): TrangPhucChon => {
  let tong = 0;
  for (const [ten, tl] of TI_LE_TRANG_PHUC) { tong += tl; if (r < tong) return ten; }
  return 'du-khach';
};

/**
 * Mũ, nón cho người TỰ ĐỘNG (đợt 3 ngày 14/10/2026). Trước đây hình khối ở XA tự đội nón theo trang phục (áo bà ba / áo dài -> nón
 * lá, trekking -> tai bèo) còn mô hình thật ở GẦN đọc trường `mu` - mà cấu hình người tự động không bao giờ đặt `mu`, nên đi lại gần
 * là nón biến mất (lỗi người dùng báo 14/10). Nay `mu` được chọn MỘT lần ở đây và cả hai mức chi tiết cùng đọc nó. THUẦN.
 */
export const muTuDong = (trangPhuc: TrangPhucChon, r: number): Mu => {
  if (trangPhuc === 'ao-ba-ba') return r < 0.75 ? 'non-la' : 'khong';
  if (trangPhuc === 'ao-dai') return r < 0.55 ? 'non-la' : 'khong';
  if (trangPhuc === 'trekking') return r < 0.7 ? 'tai-beo' : 'luoi-trai';
  if (trangPhuc === 'khmer') return r < 0.25 ? 'non-la' : 'khong';
  // Nón cối: một phần nhỏ người mặc đồ thường (đợt 3 ngày 14/10/2026 thêm vào ô "Mũ, nón").
  return r < 0.3 ? 'luoi-trai' : r < 0.4 ? 'tai-beo' : r < 0.48 ? 'non-coi' : 'khong';
};

export const MAC_DINH: CauHinhNhanVat = { gioiTinh: 'nam', dang: 'vua', cao: 1.68, da: 1, toc: 'ngan', mauToc: 0, trangPhuc: 'du-khach', mauAo: 0, mu: 'khong', che: 'khong' };

const trong = <T extends string>(x: unknown, ds: Record<T, string>, md: T): T => (typeof x === 'string' && x in ds ? (x as T) : md);
const chiSo = (x: unknown, dai: number, md: number): number => {
  const n = Math.trunc(Number(x));
  return Number.isInteger(n) && n >= 0 && n < dai ? n : md;
};

/** Chuẩn hoá một cấu hình bất kỳ (dữ liệu cũ trong localStorage, người dùng sửa tay) về cấu hình hợp lệ. */
export const chuanHoa = (tho: unknown): CauHinhNhanVat => {
  const t = (tho && typeof tho === 'object' ? tho : {}) as Record<string, unknown>;
  const cao = Number(t.cao);
  return {
    gioiTinh: trong(t.gioiTinh, NHAN_GIOI_TINH, MAC_DINH.gioiTinh),
    dang: trong(t.dang, NHAN_DANG, MAC_DINH.dang),
    cao: Number.isFinite(cao) ? Math.min(1.85, Math.max(1.5, Math.round(cao * 100) / 100)) : MAC_DINH.cao,
    da: chiSo(t.da, MAU_DA.length, MAC_DINH.da),
    toc: trong(t.toc, NHAN_TOC, MAC_DINH.toc),
    mauToc: chiSo(t.mauToc, MAU_TOC.length, MAC_DINH.mauToc),
    trangPhuc: trong(t.trangPhuc, NHAN_TRANG_PHUC, MAC_DINH.trangPhuc as TrangPhucChon),
    mauAo: chiSo(t.mauAo, MAU_AO.length, MAC_DINH.mauAo),
    mu: trong(t.mu, NHAN_MU, MAC_DINH.mu),
    che: trong(t.che, NHAN_CHE_MAT, MAC_DINH.che),
  };
};

export const KHOA_NHAN_VAT = 'ban-do-3d.nhan-vat';

/** Đọc nhân vật đã lưu. `null` = chưa từng tạo (lần đầu vào -> mở màn tạo nhân vật). */
export const docNhanVat = (kho: Pick<Storage, 'getItem'> | null): CauHinhNhanVat | null => {
  try {
    const tho = kho?.getItem(KHOA_NHAN_VAT);
    return tho ? chuanHoa(JSON.parse(tho)) : null;
  } catch {
    return null;
  }
};

export const luuNhanVat = (kho: Pick<Storage, 'setItem'> | null, c: CauHinhNhanVat): void => {
  try { kho?.setItem(KHOA_NHAN_VAT, JSON.stringify(chuanHoa(c))); } catch { /* chế độ riêng tư: bỏ qua */ }
};
