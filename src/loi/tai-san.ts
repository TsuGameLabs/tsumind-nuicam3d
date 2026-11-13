/**
 * ST9 (13/11/2026) - TÀI SẢN & NHIỆM VỤ (lõi thuần - Worker api, studio, trò chơi, vitest dùng chung).
 *
 * Ba loại bản ghi (form theo LƯỢC ĐỒ ST7, trường tùy biến trong `thuoc_tinh`):
 * - VẬT PHẨM trong thế giới (bảng `vat_pham_the_gioi` - KHÁC bảng `vat_pham` của cửa hàng điểm): tên, mô tả, ảnh, mô hình, vị trí cố
 *   định HOẶC rơi ngẫu nhiên `soLuong` cái trong vòng `banKinh` m quanh tâm (vị trí theo ngày, tất định: mọi người chơi thấy cùng chỗ),
 *   ẩn / hiện, lịch bật / tắt.
 * - SẢN PHẨM / DỊCH VỤ ĐỊA PHƯƠNG (`san_pham_dia_phuong`): OCOP (số sao), đặc sản, thủ công, dịch vụ du lịch... GIÁ không nhập ở đây -
 *   liên kết MÃ mục Giá dịch vụ ST8 (`dichVu`), trò chơi tra giá đang hiệu lực qua `/api/gia-dich-vu` (`giaCua`).
 * - NHIỆM VỤ (`nhiem_vu`): chuỗi 1..12 bước (tới điểm, nói chuyện NPC, trả lời câu hỏi, nhặt vật phẩm, chụp ảnh); phần thưởng = điểm
 *   thưởng / XP của sổ cái + danh hiệu SẴN CÓ (bảng `vat_pham` loại 'danh-hieu'); lịch bật / tắt.
 *
 * XUẤT BẢN = ghi mục `taiSan` vào GÓI NỘI DUNG (`goi_noi_dung`, tuyến công khai `/api/noi-dung`), giữ nguyên phần NPC / câu hỏi / luật
 * của gói đang có. Câu hỏi trong nhiệm vụ chỉ mang `answerHash` (đáp án ở cột `dap_an`, chỉ máy chủ giữ - khóa `nv:<mã>:<bước>`).
 * Gói giữ CẢ bản ghi lịch tương lai: trò chơi tự bật / tắt theo ngày (`dangBat`) - không phải xuất bản lại mỗi ngày.
 */
import { bamDapAn } from './noi-dung';

export class LoiTaiSan extends Error {}

export const LOAI_TAI_SAN = ['vat-pham', 'san-pham', 'nhiem-vu'] as const;
export type LoaiTaiSan = (typeof LOAI_TAI_SAN)[number];
export const laLoaiTaiSan = (x: string): x is LoaiTaiSan => (LOAI_TAI_SAN as readonly string[]).includes(x);
export const NHAN_LOAI_TS: Record<LoaiTaiSan, string> = { 'vat-pham': 'Vật phẩm', 'san-pham': 'Sản phẩm địa phương', 'nhiem-vu': 'Nhiệm vụ' };
/** Tiền tố mã sinh mới. */
export const TIEN_TO_MA: Record<LoaiTaiSan, string> = { 'vat-pham': 'vp', 'san-pham': 'sp', 'nhiem-vu': 'nv' };
export const MA_TAI_SAN = /^[a-z0-9][a-z0-9-]{0,39}$/;
/** Tối đa bản ghi mỗi loại (gói nội dung phải nhỏ - tải trên điện thoại yếu). */
export const TOI_DA_MOI_LOAI = 200;

// ------------------------------------------------------------------------------------------------ vùng xã + ngày
/** Khung tọa độ chung với địa danh / đơn vị (`TRUONG_LOI`). */
export const KHUNG = { viDo: [10.2, 10.8], kinhDo: [104.7, 105.3] } as const;
export const trongKhung = (viDo: unknown, kinhDo: unknown): boolean =>
  typeof viDo === 'number' && typeof kinhDo === 'number' && viDo >= KHUNG.viDo[0] && viDo <= KHUNG.viDo[1] && kinhDo >= KHUNG.kinhDo[0] && kinhDo <= KHUNG.kinhDo[1];
const LA_NGAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Lịch bật / tắt (ngày giờ Việt Nam, gồm cả hai đầu). Trống = không giới hạn phía đó. */
export interface Lich { batTu: string | null; tatSau: string | null }
export const kiemLich = (l: Lich): void => {
  if (l.batTu !== null && !LA_NGAY.test(l.batTu)) throw new LoiTaiSan('Ngày bật không hợp lệ (YYYY-MM-DD).');
  if (l.tatSau !== null && !LA_NGAY.test(l.tatSau)) throw new LoiTaiSan('Ngày tắt không hợp lệ (YYYY-MM-DD).');
  if (l.batTu && l.tatSau && l.batTu > l.tatSau) throw new LoiTaiSan('Ngày bật phải trước hoặc bằng ngày tắt.');
};
/** Đang bật vào ngày `ngay` (YYYY-MM-DD giờ Việt Nam). */
export const dangBat = (l: Partial<Lich>, ngay: string): boolean => (!l.batTu || l.batTu <= ngay) && (!l.tatSau || ngay <= l.tatSau);
export type TrangThaiLich = 'an' | 'chua-bat' | 'dang-bat' | 'da-tat';
export const NHAN_TRANG_THAI_LICH: Record<TrangThaiLich, string> = { an: 'Ẩn', 'chua-bat': 'Chờ lịch', 'dang-bat': 'Đang bật', 'da-tat': 'Hết lịch' };
export const trangThaiLich = (m: Partial<Lich> & { hienThi: boolean }, ngay: string): TrangThaiLich =>
  !m.hienThi ? 'an' : m.batTu && ngay < m.batTu ? 'chua-bat' : m.tatSau && ngay > m.tatSau ? 'da-tat' : 'dang-bat';

// ------------------------------------------------------------------------------------------------ bản ghi
interface Chung extends Lich { ma: string; ten: string; moTa: string | null; thuTu: number; hienThi: boolean; thuocTinh: Record<string, unknown> }
export interface VatPhamTg extends Chung {
  anh: string | null;
  /** Mã mô hình thư viện (`tai_nguyen.ma`, vd 'tn-...') hoặc mẫu sẵn có; null = hộp quà mặc định của trò chơi. */
  moHinh: string | null;
  viDo: number; kinhDo: number;
  roiNgauNhien: boolean; banKinh: number; soLuong: number;
}
export interface SanPham extends Omit<Chung, keyof Lich> {
  loai: string; saoOcop: number | null; anh: string | null;
  /** Mã mục Giá dịch vụ ST8 (giá lấy từ đó); null = không niêm yết giá. */
  dichVu: string | null;
  noiBan: string | null; viDo: number | null; kinhDo: number | null;
}
export interface NhiemVu extends Chung { buoc: Buoc[]; thuongDiem: number; thuongXp: number; danhHieu: string | null }
export type BanGhiTaiSan = VatPhamTg | SanPham | NhiemVu;

export const LOAI_SAN_PHAM_GOC: Record<string, string> = {
  ocop: 'Sản phẩm OCOP', 'dac-san': 'Đặc sản', 'thu-cong': 'Thủ công mỹ nghệ', 'am-thuc': 'Ẩm thực', 'dich-vu': 'Dịch vụ du lịch', khac: 'Khác',
};
/** NV1: loại hình người chơi (hồ sơ nhân vật) - danh mục hệ thống ST9, trò chơi đọc nhãn qua gói công khai `danhMuc`. */
export const LOAI_HINH_NGUOI_CHOI_GOC: Record<string, string> = {
  'khach-du-lich': 'Khách du lịch', 'khach-hanh-huong': 'Khách hành hương', 'nguoi-dan': 'Người dân địa phương', 'hoc-sinh-sinh-vien': 'Học sinh - sinh viên', khac: 'Khác',
};
export const BAN_KINH = { min: 5, max: 2000 } as const;
export const SO_LUONG_ROI = { min: 1, max: 50 } as const;
export const THUONG = { diem: 500, xp: 1000 } as const;

// ------------------------------------------------------------------------------------------------ bước nhiệm vụ
export const LOAI_BUOC = ['toi-diem', 'noi-chuyen', 'tra-loi', 'nhat', 'chup-anh'] as const;
export type LoaiBuoc = (typeof LOAI_BUOC)[number];
export const NHAN_LOAI_BUOC: Record<LoaiBuoc, string> = { 'toi-diem': 'Tới điểm', 'noi-chuyen': 'Nói chuyện với NPC', 'tra-loi': 'Trả lời câu hỏi', nhat: 'Nhặt vật phẩm', 'chup-anh': 'Chụp ảnh tại điểm' };
export type Buoc =
  | { loai: 'toi-diem' | 'chup-anh'; moTa: string | null; viDo: number; kinhDo: number; banKinh: number }
  | { loai: 'noi-chuyen'; moTa: string | null; npc: string }
  | { loai: 'tra-loi'; moTa: string | null; cauHoi: string; luaChon: string[]; dapAn: number }
  | { loai: 'nhat'; moTa: string | null; vatPham: string };
export const BUOC_TOI_DA = 12;
export const BAN_KINH_BUOC = { min: 5, max: 500 } as const;
export const MA_NPC = /^[A-Za-z0-9][A-Za-z0-9_:-]{0,59}$/;

const chu = (x: unknown, tran: number): string => (typeof x === 'string' ? x.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, tran + 1) : '');
const so = (x: unknown): number => (typeof x === 'number' ? x : typeof x === 'string' && x.trim() ? Number(x.replace(',', '.')) : NaN);

/** Kiểm + chuẩn hóa chuỗi bước studio gửi. Lỗi nói rõ bước số mấy. */
export const kiemBuoc = (x: unknown): Buoc[] => {
  if (!Array.isArray(x) || !x.length) throw new LoiTaiSan('Nhiệm vụ cần ít nhất một bước.');
  if (x.length > BUOC_TOI_DA) throw new LoiTaiSan(`Nhiệm vụ tối đa ${BUOC_TOI_DA} bước.`);
  return x.map((b, i): Buoc => {
    const o = b && typeof b === 'object' && !Array.isArray(b) ? b as Record<string, unknown> : {};
    const ten = `Bước ${i + 1}`;
    const moTa = chu(o.moTa, 200);
    if (moTa.length > 200) throw new LoiTaiSan(`${ten}: lời dẫn tối đa 200 ký tự.`);
    const md = moTa || null;
    switch (o.loai) {
      case 'toi-diem': case 'chup-anh': {
        const viDo = so(o.viDo); const kinhDo = so(o.kinhDo); const banKinh = so(o.banKinh);
        if (!trongKhung(viDo, kinhDo)) throw new LoiTaiSan(`${ten}: tọa độ phải trong xã (vĩ độ ${KHUNG.viDo.join(' - ')}, kinh độ ${KHUNG.kinhDo.join(' - ')}).`);
        if (!Number.isInteger(banKinh) || banKinh < BAN_KINH_BUOC.min || banKinh > BAN_KINH_BUOC.max) throw new LoiTaiSan(`${ten}: bán kính là số nguyên ${BAN_KINH_BUOC.min} - ${BAN_KINH_BUOC.max} m.`);
        return { loai: o.loai, moTa: md, viDo, kinhDo, banKinh };
      }
      case 'noi-chuyen': {
        const npc = typeof o.npc === 'string' ? o.npc.trim() : '';
        if (!MA_NPC.test(npc)) throw new LoiTaiSan(`${ten}: mã NPC không hợp lệ.`);
        return { loai: 'noi-chuyen', moTa: md, npc };
      }
      case 'tra-loi': {
        const cauHoi = chu(o.cauHoi, 300);
        if (!cauHoi || cauHoi.length > 300) throw new LoiTaiSan(`${ten}: câu hỏi 1 - 300 ký tự.`);
        const ls = Array.isArray(o.luaChon) ? o.luaChon.map((c) => chu(c, 120)).filter(Boolean) : [];
        if (ls.length < 2 || ls.length > 4) throw new LoiTaiSan(`${ten}: cần 2 - 4 lựa chọn (không trống).`);
        if (ls.some((c) => c.length > 120)) throw new LoiTaiSan(`${ten}: mỗi lựa chọn tối đa 120 ký tự.`);
        if (new Set(ls.map((c) => c.toLowerCase())).size !== ls.length) throw new LoiTaiSan(`${ten}: lựa chọn bị trùng.`);
        const dapAn = so(o.dapAn);
        if (!Number.isInteger(dapAn) || dapAn < 0 || dapAn >= ls.length) throw new LoiTaiSan(`${ten}: chọn đáp án đúng.`);
        return { loai: 'tra-loi', moTa: md, cauHoi, luaChon: ls, dapAn };
      }
      case 'nhat': {
        const vatPham = typeof o.vatPham === 'string' ? o.vatPham.trim() : '';
        if (!MA_TAI_SAN.test(vatPham)) throw new LoiTaiSan(`${ten}: chọn vật phẩm cần nhặt.`);
        return { loai: 'nhat', moTa: md, vatPham };
      }
      default: throw new LoiTaiSan(`${ten}: loại bước không hợp lệ.`);
    }
  });
};

/** Lời dẫn hiện cho người chơi (trống thì sinh theo loại). `ten` tra tên vật phẩm. */
export const loiDanBuoc = (b: Buoc, ten: (vatPham: string) => string | undefined = () => undefined): string => {
  if (b.moTa) return b.moTa;
  switch (b.loai) {
    case 'toi-diem': return 'Đi tới điểm đánh dấu trên bản đồ.';
    case 'chup-anh': return 'Chụp một tấm ảnh tại điểm đánh dấu.';
    case 'noi-chuyen': return 'Tìm và trò chuyện với nhân vật được đánh dấu.';
    case 'tra-loi': return b.cauHoi;
    case 'nhat': return `Nhặt ${ten(b.vatPham) ?? 'vật phẩm'}.`;
  }
};

/** Mã vật phẩm các bước "nhặt" của một nhiệm vụ. */
export const vatPhamCuaNhiemVu = (nv: Pick<NhiemVu, 'buoc'>): string[] => [...new Set(nv.buoc.flatMap((b) => (b.loai === 'nhat' ? [b.vatPham] : [])))];

// ------------------------------------------------------------------------------------------------ rơi ngẫu nhiên (tất định theo ngày)
/** Băm FNV-1a 32 bit -> hạt giống. */
const bam32 = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/** mulberry32 - dãy số giả ngẫu nhiên [0, 1) từ hạt giống. */
const ngauNhien = (hat: number) => () => { hat = (hat + 0x6d2b79f5) >>> 0; let t = hat; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const M_MOI_DO = 111_320;
/**
 * Vị trí xuất hiện của một vật phẩm vào ngày `ngay`: cố định -> một điểm; rơi ngẫu nhiên -> `soLuong` điểm phân bố ĐỀU trong hình tròn
 * bán kính `banKinh` m. Cùng mã + cùng ngày -> cùng vị trí trên mọi máy (không cần máy chủ).
 */
export const viTriXuatHien = (vp: Pick<VatPhamTg, 'ma' | 'viDo' | 'kinhDo' | 'roiNgauNhien' | 'banKinh' | 'soLuong'>, ngay: string): Array<{ viDo: number; kinhDo: number }> => {
  if (!vp.roiNgauNhien) return [{ viDo: vp.viDo, kinhDo: vp.kinhDo }];
  const r = ngauNhien(bam32(`${vp.ma}|${ngay}`));
  const cos = Math.cos((vp.viDo * Math.PI) / 180);
  const ra: Array<{ viDo: number; kinhDo: number }> = [];
  for (let i = 0; i < vp.soLuong; i += 1) {
    const d = vp.banKinh * Math.sqrt(r()); const g = 2 * Math.PI * r();
    ra.push({ viDo: vp.viDo + (d * Math.cos(g)) / M_MOI_DO, kinhDo: vp.kinhDo + (d * Math.sin(g)) / (M_MOI_DO * cos) });
  }
  return ra;
};

// ------------------------------------------------------------------------------------------------ gói xuất bản
export interface VatPhamCk extends Lich { ma: string; ten: string; moTa: string | null; anh: string | null; moHinh: string | null; viDo: number; kinhDo: number; roiNgauNhien: boolean; banKinh: number; soLuong: number; thuocTinh?: Record<string, unknown> }
export interface SanPhamCk { ma: string; ten: string; loai: string; saoOcop: number | null; moTa: string | null; anh: string | null; dichVu: string | null; noiBan: string | null; viDo: number | null; kinhDo: number | null; thuocTinh?: Record<string, unknown> }
export type BuocCk = Exclude<Buoc, { loai: 'tra-loi' }> | { loai: 'tra-loi'; moTa: string | null; id: string; cauHoi: string; luaChon: string[]; answerHash: string };
export interface NhiemVuCk extends Lich { ma: string; ten: string; moTa: string | null; buoc: BuocCk[]; thuong: { diem: number; xp: number; danhHieu: string | null; tenDanhHieu: string | null }; thuocTinh?: Record<string, unknown> }
export interface GoiTaiSan { v: 1; phienBan: number; xuatBanLuc: string; vatPham: VatPhamCk[]; sanPham: SanPhamCk[]; nhiemVu: NhiemVuCk[] }
export interface NguonGoi { vatPham: readonly VatPhamTg[]; sanPham: readonly SanPham[]; nhiemVu: readonly NhiemVu[] }
export interface ThamChieu { dichVu: ReadonlySet<string>; danhHieu: ReadonlyMap<string, string> }
export interface KetQuaGoi { goi: GoiTaiSan; dapAn: Record<string, { dapAn: number; doKho: number }>; loi: string[]; canhBao: string[] }

/** Khóa đáp án của câu hỏi trong nhiệm vụ (cột `dap_an` của gói nội dung). */
export const maCauNhiemVu = (ma: string, i: number): string => `nv:${ma}:${i + 1}`;
const tt = (o: Record<string, unknown>) => (o && Object.keys(o).length ? { thuocTinh: o } : {});
const theoThuTu = <T extends { thuTu: number; ten: string }>(a: T, b: T) => a.thuTu - b.thuTu || (a.ten < b.ten ? -1 : a.ten > b.ten ? 1 : 0);

/**
 * Dựng phần `taiSan` của gói nội dung từ bản ghi hiện hành. Chỉ bản ghi ĐANG HIỆN và chưa hết lịch (tương lai giữ - trò chơi tự bật).
 * `loi` (chặn xuất bản): nhiệm vụ đang hiện mà bước "nhặt" trỏ vật phẩm không có / ẩn / hết lịch; danh hiệu không có.
 * `canhBao` (không chặn): lịch vật phẩm không phủ lịch nhiệm vụ, sản phẩm trỏ mục giá không có, nhiệm vụ không có phần thưởng.
 */
export const dungGoiTaiSan = (n: NguonGoi, tc: ThamChieu, homNay: string, muoi: string, phienBan: number, xuatBanLuc: string): KetQuaGoi => {
  const loi: string[] = []; const canhBao: string[] = [];
  const conHan = (l: Lich & { hienThi: boolean }) => l.hienThi && (!l.tatSau || l.tatSau >= homNay);
  const vp = n.vatPham.filter(conHan).slice().sort(theoThuTu);
  const vpTheoMa = new Map(vp.map((v) => [v.ma, v]));
  const tenVp = new Map(n.vatPham.map((v) => [v.ma, v.ten]));
  const dapAn: KetQuaGoi['dapAn'] = {};
  const nhiemVu: NhiemVuCk[] = [];
  for (const nv of n.nhiemVu.filter(conHan).slice().sort(theoThuTu)) {
    for (const ma of vatPhamCuaNhiemVu(nv)) {
      const v = vpTheoMa.get(ma);
      if (!v) { loi.push(`Nhiệm vụ "${nv.ten}": vật phẩm cần nhặt "${tenVp.get(ma) ?? ma}" không có, đang ẩn hoặc đã hết lịch.`); continue; }
      if ((v.batTu && (!nv.batTu || nv.batTu < v.batTu)) || (v.tatSau && (!nv.tatSau || nv.tatSau > v.tatSau))) canhBao.push(`Nhiệm vụ "${nv.ten}": lịch của vật phẩm "${v.ten}" không phủ hết lịch nhiệm vụ - có ngày người chơi không nhặt được.`);
    }
    if (nv.danhHieu && !tc.danhHieu.has(nv.danhHieu)) loi.push(`Nhiệm vụ "${nv.ten}": danh hiệu "${nv.danhHieu}" không có trong cửa hàng điểm.`);
    if (!nv.thuongDiem && !nv.thuongXp && !nv.danhHieu) canhBao.push(`Nhiệm vụ "${nv.ten}" không có phần thưởng.`);
    const buoc = nv.buoc.map((b, i): BuocCk => {
      if (b.loai !== 'tra-loi') return b;
      const id = maCauNhiemVu(nv.ma, i);
      dapAn[id] = { dapAn: b.dapAn, doKho: 1 };
      return { loai: 'tra-loi', moTa: b.moTa, id, cauHoi: b.cauHoi, luaChon: b.luaChon, answerHash: bamDapAn(muoi, id, b.dapAn) };
    });
    nhiemVu.push({
      ma: nv.ma, ten: nv.ten, moTa: nv.moTa, batTu: nv.batTu, tatSau: nv.tatSau, buoc,
      thuong: { diem: nv.thuongDiem, xp: nv.thuongXp, danhHieu: nv.danhHieu, tenDanhHieu: nv.danhHieu ? tc.danhHieu.get(nv.danhHieu) ?? null : null }, ...tt(nv.thuocTinh),
    });
  }
  const sanPham = n.sanPham.filter((s) => s.hienThi).slice().sort(theoThuTu).map((s): SanPhamCk => {
    if (s.dichVu && !tc.dichVu.has(s.dichVu)) canhBao.push(`Sản phẩm "${s.ten}": mục giá "${s.dichVu}" không có / đã xóa - trò chơi không hiện giá.`);
    return { ma: s.ma, ten: s.ten, loai: s.loai, saoOcop: s.saoOcop, moTa: s.moTa, anh: s.anh, dichVu: s.dichVu, noiBan: s.noiBan, viDo: s.viDo, kinhDo: s.kinhDo, ...tt(s.thuocTinh) };
  });
  return {
    goi: {
      v: 1, phienBan, xuatBanLuc,
      vatPham: vp.map((v): VatPhamCk => ({ ma: v.ma, ten: v.ten, moTa: v.moTa, anh: v.anh, moHinh: v.moHinh, viDo: v.viDo, kinhDo: v.kinhDo, roiNgauNhien: v.roiNgauNhien, banKinh: v.banKinh, soLuong: v.soLuong, batTu: v.batTu, tatSau: v.tatSau, ...tt(v.thuocTinh) })),
      sanPham, nhiemVu,
    },
    dapAn, loi, canhBao,
  };
};

/** Gói nội dung đang có (cột `noi_dung` + `dap_an`) -> gói mới: thay phần `taiSan` + đáp án `nv:*`, GIỮ NPC / câu hỏi / luật / muối. */
export const gopGoiNoiDung = (cu: { noiDung: string; dapAn: string } | null, taiSan: GoiTaiSan, dapAnNv: KetQuaGoi['dapAn'], muoiMoi: string, ngay: string): { noiDung: string; dapAn: string; muoi: string } => {
  let nd: Record<string, unknown> = {}; let da: Record<string, unknown> = {};
  try { const x = cu ? JSON.parse(cu.noiDung) : {}; if (x && typeof x === 'object' && !Array.isArray(x)) nd = x; } catch { /* hỏng: dựng mới */ }
  try { const x = cu ? JSON.parse(cu.dapAn) : {}; if (x && typeof x === 'object' && !Array.isArray(x)) da = x; } catch { /* hỏng */ }
  const muoi = typeof nd.muoi === 'string' && nd.muoi ? nd.muoi : muoiMoi;
  const giu = Object.fromEntries(Object.entries(da).filter(([k]) => !k.startsWith('nv:')));
  const moi = {
    v: 1, muoi, ngay,
    cauHoi: Array.isArray(nd.cauHoi) ? nd.cauHoi : [], npc: Array.isArray(nd.npc) ? nd.npc : [], luat: Array.isArray(nd.luat) ? nd.luat : [],
    taiSan,
  };
  return { noiDung: JSON.stringify(moi), dapAn: JSON.stringify({ ...giu, ...dapAnNv }), muoi };
};
/** Muối hiện tại của gói (để băm đáp án trước khi gộp) - chưa có gói thì dùng `muoiMoi`. */
export const muoiCua = (cu: { noiDung: string } | null, muoiMoi: string): string => {
  try { const x = cu ? JSON.parse(cu.noiDung) as { muoi?: unknown } : null; return typeof x?.muoi === 'string' && x.muoi ? x.muoi : muoiMoi; } catch { return muoiMoi; }
};

/** So gói mới với gói đang phục vụ (xem trước xuất bản): mã thêm / bỏ / đổi theo từng loại. */
export const soGoi = (cu: GoiTaiSan | null, moi: GoiTaiSan): Record<'vatPham' | 'sanPham' | 'nhiemVu', { them: number; bo: number; doi: number }> => {
  const mot = (a: ReadonlyArray<{ ma: string }>, b: ReadonlyArray<{ ma: string }>) => {
    const ma = new Map(a.map((x) => [x.ma, JSON.stringify(x)]));
    const mb = new Map(b.map((x) => [x.ma, JSON.stringify(x)]));
    return { them: [...mb.keys()].filter((k) => !ma.has(k)).length, bo: [...ma.keys()].filter((k) => !mb.has(k)).length, doi: [...mb].filter(([k, v]) => ma.has(k) && ma.get(k) !== v).length };
  };
  return { vatPham: mot(cu?.vatPham ?? [], moi.vatPham), sanPham: mot(cu?.sanPham ?? [], moi.sanPham), nhiemVu: mot(cu?.nhiemVu ?? [], moi.nhiemVu) };
};

// ------------------------------------------------------------------------------------------------ trò chơi đọc gói
const chuOk = (v: unknown, tran: number): string | null => (typeof v === 'string' && v.length <= tran ? v : null);
const ngayOk = (v: unknown): string | null => (typeof v === 'string' && LA_NGAY.test(v) ? v : null);
const soOk = (v: unknown, min: number, max: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null);
const ttOk = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? { thuocTinh: v as Record<string, unknown> } : {});
const docBuocCk = (x: unknown): BuocCk | null => {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const moTa = chuOk(o.moTa, 200);
  if (o.loai === 'toi-diem' || o.loai === 'chup-anh') {
    const banKinh = soOk(o.banKinh, BAN_KINH_BUOC.min, BAN_KINH_BUOC.max);
    return trongKhung(o.viDo, o.kinhDo) && banKinh !== null ? { loai: o.loai, moTa, viDo: o.viDo as number, kinhDo: o.kinhDo as number, banKinh } : null;
  }
  if (o.loai === 'noi-chuyen') return typeof o.npc === 'string' && MA_NPC.test(o.npc) ? { loai: 'noi-chuyen', moTa, npc: o.npc } : null;
  if (o.loai === 'nhat') return typeof o.vatPham === 'string' && MA_TAI_SAN.test(o.vatPham) ? { loai: 'nhat', moTa, vatPham: o.vatPham } : null;
  if (o.loai === 'tra-loi') {
    const id = chuOk(o.id, 64); const cauHoi = chuOk(o.cauHoi, 300); const h = chuOk(o.answerHash, 40);
    const ls = Array.isArray(o.luaChon) && o.luaChon.length >= 2 && o.luaChon.length <= 4 && o.luaChon.every((c) => chuOk(c, 120)) ? o.luaChon as string[] : null;
    return id && cauHoi && h && ls ? { loai: 'tra-loi', moTa, id, cauHoi, luaChon: ls, answerHash: h } : null;
  }
  return null;
};
/** Trò chơi kiểm lại `data.taiSan` của `/api/noi-dung`; sai dạng -> null. Bản ghi hỏng bị bỏ (nhiệm vụ có bước hỏng bỏ CẢ nhiệm vụ). */
export const docGoiTaiSan = (x: unknown): GoiTaiSan | null => {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (o.v !== 1 || !Array.isArray(o.vatPham) || !Array.isArray(o.sanPham) || !Array.isArray(o.nhiemVu)) return null;
  const ma = (v: unknown) => (typeof v === 'string' && MA_TAI_SAN.test(v) ? v : null);
  const vatPham: VatPhamCk[] = [];
  for (const m of o.vatPham.slice(0, TOI_DA_MOI_LOAI) as Array<Record<string, unknown>>) {
    if (!m || typeof m !== 'object' || !ma(m.ma) || !chuOk(m.ten, 120) || !trongKhung(m.viDo, m.kinhDo)) continue;
    const banKinh = soOk(m.banKinh, BAN_KINH.min, BAN_KINH.max) ?? BAN_KINH.min; const soLuong = soOk(m.soLuong, SO_LUONG_ROI.min, SO_LUONG_ROI.max);
    vatPham.push({ ma: m.ma as string, ten: m.ten as string, moTa: chuOk(m.moTa, 1000), anh: chuOk(m.anh, 200), moHinh: ma(m.moHinh), viDo: m.viDo as number, kinhDo: m.kinhDo as number, roiNgauNhien: m.roiNgauNhien === true, banKinh, soLuong: soLuong !== null && Number.isInteger(soLuong) ? soLuong : 1, batTu: ngayOk(m.batTu), tatSau: ngayOk(m.tatSau), ...ttOk(m.thuocTinh) });
  }
  const sanPham: SanPhamCk[] = [];
  for (const m of o.sanPham.slice(0, TOI_DA_MOI_LOAI) as Array<Record<string, unknown>>) {
    if (!m || typeof m !== 'object' || !ma(m.ma) || !chuOk(m.ten, 120)) continue;
    const coToaDo = trongKhung(m.viDo, m.kinhDo);
    sanPham.push({ ma: m.ma as string, ten: m.ten as string, loai: chuOk(m.loai, 40) ?? 'khac', saoOcop: soOk(m.saoOcop, 3, 5), moTa: chuOk(m.moTa, 1000), anh: chuOk(m.anh, 200), dichVu: ma(m.dichVu), noiBan: chuOk(m.noiBan, 200), viDo: coToaDo ? m.viDo as number : null, kinhDo: coToaDo ? m.kinhDo as number : null, ...ttOk(m.thuocTinh) });
  }
  const nhiemVu: NhiemVuCk[] = [];
  for (const m of o.nhiemVu.slice(0, TOI_DA_MOI_LOAI) as Array<Record<string, unknown>>) {
    if (!m || typeof m !== 'object' || !ma(m.ma) || !chuOk(m.ten, 120) || !Array.isArray(m.buoc) || !m.buoc.length || m.buoc.length > BUOC_TOI_DA) continue;
    const buoc = m.buoc.map(docBuocCk);
    if (buoc.some((b) => !b)) continue;
    const th = (m.thuong && typeof m.thuong === 'object' ? m.thuong : {}) as Record<string, unknown>;
    nhiemVu.push({
      ma: m.ma as string, ten: m.ten as string, moTa: chuOk(m.moTa, 1000), batTu: ngayOk(m.batTu), tatSau: ngayOk(m.tatSau), buoc: buoc as BuocCk[],
      thuong: { diem: soOk(th.diem, 0, THUONG.diem) ?? 0, xp: soOk(th.xp, 0, THUONG.xp) ?? 0, danhHieu: ma(th.danhHieu), tenDanhHieu: chuOk(th.tenDanhHieu, 120) }, ...ttOk(m.thuocTinh),
    });
  }
  return { v: 1, phienBan: soOk(o.phienBan, 0, 1e9) ?? 0, xuatBanLuc: chuOk(o.xuatBanLuc, 40) ?? '', vatPham, sanPham, nhiemVu };
};
