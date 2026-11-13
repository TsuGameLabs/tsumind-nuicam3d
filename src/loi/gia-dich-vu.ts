/**
 * ST8 (13/11/2026) - GIÁ DỊCH VỤ + DANH MỤC NHÂN SỰ DỊCH VỤ (lõi thuần - Worker api, studio, trò chơi, vitest dùng chung).
 *
 * - MỤC DỊCH VỤ (bảng D1 `dich_vu`, form theo lược đồ ST7 loại `dich-vu`): tên, nhóm (danh mục `nhom-dich-vu`), đơn vị tính, mô tả,
 *   thứ tự, hiện / ẩn + thuộc tính tùy biến. Mục HỆ THỐNG (`DICH_VU_GOC`) có MÃ cố định trò chơi hiểu (cáp treo CT1, công viên nước):
 *   chỉ sửa / ẩn, không xóa; D1 chưa có dòng thì dùng bản gốc trong mã.
 * - GIÁ (bảng `gia_dich_vu`): mỗi lần đặt giá = MỘT dòng (giá VND nguyên, NGÀY ÁP DỤNG, ghi chú thời điểm) - lịch sử không bao giờ sửa.
 *   Giá ĐANG HIỆU LỰC của một mục = dòng chưa hủy có ngày áp dụng <= hôm nay (giờ Việt Nam) lớn nhất (cùng ngày: dòng nhập sau). Dòng
 *   ngày tương lai = "sắp áp dụng" (hủy được trước ngày đó); dòng đã / đang áp dụng bất biến - sửa sai bằng một dòng mới.
 *   Chưa có dòng nào: giá THAM KHẢO trong mã (`giaThamKhao`, không có ngày) để trò chơi vẫn chạy; trò chơi ghi rõ "tham khảo".
 * - NHÂN SỰ DỊCH VỤ (bảng `nhan_su_dich_vu`): số người / xe từng nghề cho đội NPC dịch vụ (NPC2). Nghề cố định trong mã (trò chơi
 *   hiểu mã), quản trị chỉ đổi số lượng 0..`NHAN_SU_TOI_DA`.
 * - Tuyến công khai `GET /api/gia-dich-vu` chỉ trả giá ĐANG HIỆU LỰC + nhân sự (cache CDN 5 phút) - `docGoiDichVu` kiểm lại phía trò chơi.
 */

export class LoiDichVu extends Error {}

// ------------------------------------------------------------------------------------------------ ngày (giờ Việt Nam)
const LECH_VN = 7 * 3600_000;
/** Ngày 'YYYY-MM-DD' theo giờ Việt Nam (UTC+7, không có giờ mùa hè) của mốc `ms`. */
export const ngayVN = (ms: number): string => new Date(ms + LECH_VN).toISOString().slice(0, 10);
/** Ngày lịch có thật, dạng 'YYYY-MM-DD', năm 2000..2100. */
export const laNgay = (s: unknown): s is string => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  if (y < 2000 || y > 2100) return false;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
};
/** Cộng `n` ngày vào 'YYYY-MM-DD'. */
export const congNgay = (s: string, n: number): string => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** 'YYYY-MM-DD' -> 'DD/MM/YYYY' (quy ước hiển thị). */
export const ngayHienThi = (s: string | null | undefined): string => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.split('-').reverse().join('/') : '');

// ------------------------------------------------------------------------------------------------ giá
export const GIA_TOI_DA = 100_000_000;
/** Giá tương lai đặt trước tối đa 1 năm. */
export const NGAY_TRUOC_TOI_DA = 366;
/** 270000 -> '270.000đ' (dấu chấm ngăn nghìn kiểu Việt Nam, không phụ thuộc Intl của máy). */
export const dinhDangGia = (n: number): string => `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}đ`;
/** Giá nhập ở studio: số nguyên VND 0..GIA_TOI_DA; nhận '270.000', '270 000', '270000đ'. */
export const docGia = (x: unknown): number | null => {
  const s = typeof x === 'number' ? (Number.isInteger(x) ? String(x) : '') : typeof x === 'string' ? x.replace(/[.\s ]/g, '').replace(/(đ|vnd|vnđ)$/i, '') : '';
  if (!/^\d{1,9}$/.test(s)) return null;
  const n = Number(s);
  return n <= GIA_TOI_DA ? n : null;
};

export interface MucGiaMoi { gia: number; ngayApDung: string; ghiChu: string | null }
const chuGon = (x: unknown, tran: number): string => (typeof x === 'string' ? x.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, tran) : '');
/** Kiểm một lần đặt giá. Ngày áp dụng: ngày thật, không quá `NGAY_TRUOC_TOI_DA` ngày sau hôm nay (quá khứ được - ghi giá cũ). */
export const kiemMucGia = (x: unknown, homNay: string): MucGiaMoi => {
  const o = x && typeof x === 'object' ? x as Record<string, unknown> : {};
  const gia = docGia(o.gia);
  if (gia === null) throw new LoiDichVu(`Giá phải là số nguyên VND từ 0 đến ${dinhDangGia(GIA_TOI_DA)}.`);
  if (!laNgay(o.ngayApDung)) throw new LoiDichVu('Ngày áp dụng không hợp lệ (YYYY-MM-DD).');
  if (o.ngayApDung > congNgay(homNay, NGAY_TRUOC_TOI_DA)) throw new LoiDichVu('Ngày áp dụng tối đa một năm sau hôm nay.');
  return { gia, ngayApDung: o.ngayApDung, ghiChu: chuGon(o.ghiChu, 300) || null };
};

export interface DongGia { id: number; dichVu: string; gia: number; ngayApDung: string; ghiChu: string | null; huy: number | boolean; nguoi?: string; luc?: string }
export type TrangThaiGia = 'dang-ap-dung' | 'sap-ap-dung' | 'cu' | 'da-huy';
export const NHAN_TRANG_THAI_GIA: Record<TrangThaiGia, string> = { 'dang-ap-dung': 'Đang áp dụng', 'sap-ap-dung': 'Sắp áp dụng', cu: 'Đã thay', 'da-huy': 'Đã hủy' };
const sau = (a: DongGia, b: DongGia): boolean => a.ngayApDung > b.ngayApDung || (a.ngayApDung === b.ngayApDung && a.id > b.id);

/** Giá đang hiệu lực của từng mục (mã -> dòng). */
export const giaHieuLuc = (ds: readonly DongGia[], homNay: string): Map<string, DongGia> => {
  const ra = new Map<string, DongGia>();
  for (const d of ds) {
    if (d.huy || d.ngayApDung > homNay) continue;
    const c = ra.get(d.dichVu);
    if (!c || sau(d, c)) ra.set(d.dichVu, d);
  }
  return ra;
};
/** Lần đổi giá SẮP TỚI gần nhất của từng mục (ngày > hôm nay, chưa hủy). */
export const giaSapToi = (ds: readonly DongGia[], homNay: string): Map<string, DongGia> => {
  const ra = new Map<string, DongGia>();
  for (const d of ds) {
    if (d.huy || d.ngayApDung <= homNay) continue;
    const c = ra.get(d.dichVu);
    if (!c || d.ngayApDung < c.ngayApDung || (d.ngayApDung === c.ngayApDung && d.id > c.id)) ra.set(d.dichVu, d);
  }
  return ra;
};
/** Trạng thái từng dòng lịch sử giá của MỘT mục. */
export const trangThaiGia = (d: DongGia, dsCuaMuc: readonly DongGia[], homNay: string): TrangThaiGia => {
  if (d.huy) return 'da-huy';
  if (d.ngayApDung > homNay) return 'sap-ap-dung';
  return giaHieuLuc(dsCuaMuc, homNay).get(d.dichVu)?.id === d.id ? 'dang-ap-dung' : 'cu';
};
/** Hủy được chỉ dòng chưa tới ngày áp dụng (đã áp dụng = lịch sử, bất biến). */
export const huyDuoc = (d: DongGia, homNay: string): boolean => !d.huy && d.ngayApDung > homNay;

// ------------------------------------------------------------------------------------------------ mục dịch vụ
export const NHOM_DICH_VU_GOC: Record<string, string> = { 'cap-treo': 'Cáp treo', 'cong-vien-nuoc': 'Công viên nước', 've-tham-quan': 'Vé tham quan', khac: 'Khác' };
export interface DichVuGoc { ma: string; ten: string; nhom: string; donVi: string; moTa: string | null; giaThamKhao: number | null }
/** Mục HỆ THỐNG - mã cố định trò chơi tra (CT1 cáp treo). Giá tham khảo = giá niêm yết người dùng cung cấp 11/11/2026. */
export const DICH_VU_GOC: readonly DichVuGoc[] = [
  { ma: 'cap-treo-len-mot-chieu', ten: 'Cáp treo lên núi - Một chiều', nhom: 'cap-treo', donVi: 'vé / người', moTa: 'Ga chân núi lên ga đỉnh núi, chỉ ngắm cảnh.', giaThamKhao: 270_000 },
  { ma: 'cap-treo-len-khu-hoi', ten: 'Cáp treo lên núi - Khứ hồi', nhom: 'cap-treo', donVi: 'vé / người', moTa: 'Lên núi và xuống núi bằng cáp treo.', giaThamKhao: 360_000 },
  { ma: 'cap-treo-xuong', ten: 'Cáp treo xuống núi', nhom: 'cap-treo', donVi: 'vé / người', moTa: 'Ga đỉnh núi xuống ga chân núi.', giaThamKhao: 170_000 },
  { ma: 'cong-vien-nuoc', ten: 'Vé Công viên nước Thanh Long', nhom: 'cong-vien-nuoc', donVi: 'vé / người', moTa: null, giaThamKhao: null },
];
export const laDichVuGoc = (ma: string): boolean => DICH_VU_GOC.some((d) => d.ma === ma);
export const MA_DICH_VU = /^[a-z0-9][a-z0-9-]{0,39}$/;

export interface DichVu { ma: string; ten: string; nhom: string; donVi: string; moTa: string | null; thuTu: number; hienThi: boolean; thuocTinh: Record<string, unknown>; heThong?: boolean }
/** Dòng D1 (bỏ dòng đã xóa) gộp lên mục hệ thống; mục hệ thống chưa có dòng = bản gốc (thứ tự theo mảng gốc). */
export const gopDichVu = (tuD1: readonly DichVu[]): DichVu[] => {
  const theoMa = new Map(tuD1.map((d) => [d.ma, d]));
  const goc = DICH_VU_GOC.map((g, i): DichVu => {
    const d = theoMa.get(g.ma);
    return d ? { ...d, heThong: true } : { ma: g.ma, ten: g.ten, nhom: g.nhom, donVi: g.donVi, moTa: g.moTa, thuTu: i, hienThi: true, thuocTinh: {}, heThong: true };
  });
  const rieng = tuD1.filter((d) => !laDichVuGoc(d.ma));
  return [...goc, ...rieng].sort((a, b) => a.thuTu - b.thuTu || (a.ten < b.ten ? -1 : a.ten > b.ten ? 1 : 0));
};

// ------------------------------------------------------------------------------------------------ nhân sự dịch vụ (NPC2)
export interface NgheDichVu { ma: string; nhan: string; donVi: 'người' | 'xe'; macDinh: number; moTa: string }
export const NGHE_DICH_VU: readonly NgheDichVu[] = [
  { ma: 'tho-dien', nhan: 'Thợ điện', donVi: 'người', macDinh: 2, moTa: 'Sửa cột / đường dây điện bị tông, mất điện.' },
  { ma: 'tho-nuoc', nhan: 'Thợ nước', donVi: 'người', macDinh: 1, moTa: 'Sửa ống nước, vòi chữa cháy.' },
  { ma: 'ky-thuat', nhan: 'Kỹ thuật viên', donVi: 'người', macDinh: 1, moTa: 'Đèn tín hiệu, camera, biển điện tử.' },
  { ma: 'cong-nhan', nhan: 'Công nhân', donVi: 'người', macDinh: 3, moTa: 'Dọn mảnh vỡ, sửa mặt đường, rào chắn.' },
  { ma: 'ky-su-dien', nhan: 'Kỹ sư điện', donVi: 'người', macDinh: 1, moTa: 'Đi cùng thợ điện khi sự cố lớn.' },
  { ma: 'csgt', nhan: 'CSGT', donVi: 'xe', macDinh: 2, moTa: 'Xe tuần tra giao thông, xử lý va chạm.' },
  { ma: 'cong-an-xa', nhan: 'Công an xã', donVi: 'xe', macDinh: 1, moTa: 'Xe tuần tra, tiếp nhận báo tin.' },
];
export const NHAN_SU_TOI_DA = 10;
export type NhanSuDichVu = Record<string, number>;
export const nhanSuGoc = (): NhanSuDichVu => Object.fromEntries(NGHE_DICH_VU.map((n) => [n.ma, n.macDinh]));
const soNhanSu = (x: unknown): number | null => {
  const n = typeof x === 'number' ? x : typeof x === 'string' && x.trim() ? Number(x) : NaN;
  return Number.isInteger(n) && n >= 0 && n <= NHAN_SU_TOI_DA ? n : null;
};
/** Dòng D1 gộp lên mặc định; nghề lạ bỏ, số hỏng giữ mặc định. */
export const gopNhanSu = (tuD1: ReadonlyArray<{ nghe: string; soLuong: unknown }>): NhanSuDichVu => {
  const ra = nhanSuGoc();
  for (const { nghe, soLuong } of tuD1) { const n = soNhanSu(soLuong); if (nghe in ra && n !== null) ra[nghe] = n; }
  return ra;
};
/** Studio gửi { soLuong: { nghe: n } } - PHẢI đủ mọi nghề, đúng khoảng. */
export const kiemNhanSu = (x: unknown): NhanSuDichVu => {
  const o = x && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : null;
  if (!o) throw new LoiDichVu('Thiếu bảng số lượng.');
  const ra: NhanSuDichVu = {};
  for (const n of NGHE_DICH_VU) {
    const v = soNhanSu(o[n.ma]);
    if (v === null) throw new LoiDichVu(`${n.nhan}: số ${n.donVi} phải là số nguyên 0..${NHAN_SU_TOI_DA}.`);
    ra[n.ma] = v;
  }
  for (const k of Object.keys(o)) if (!(k in ra)) throw new LoiDichVu(`Nghề lạ: ${k.slice(0, 40)}.`);
  return ra;
};

// ------------------------------------------------------------------------------------------------ gói công khai (trò chơi đọc)
export interface GiaCongKhai {
  ma: string; ten: string; nhom: string; donVi: string; moTa: string | null;
  /** null = chưa niêm yết. */
  gia: number | null;
  /** null = giá tham khảo trong mã (chưa đặt ở studio). */
  ngayApDung: string | null;
  ghiChu: string | null;
  thuocTinh?: Record<string, unknown>;
}
export interface GoiDichVu { ngay: string; dichVu: GiaCongKhai[]; nhanSu: NhanSuDichVu }

/** Dựng gói công khai: chỉ mục đang hiện, giá ĐANG HIỆU LỰC (không lộ giá sắp áp dụng / lịch sử / người nhập). */
export const dungGoiDichVu = (ds: readonly DichVu[], dongGia: readonly DongGia[], nhanSu: NhanSuDichVu, homNay: string): GoiDichVu => {
  const hl = giaHieuLuc(dongGia, homNay);
  return {
    ngay: homNay,
    nhanSu,
    dichVu: ds.filter((d) => d.hienThi).map((d): GiaCongKhai => {
      const g = hl.get(d.ma);
      const tk = DICH_VU_GOC.find((x) => x.ma === d.ma)?.giaThamKhao ?? null;
      const tt = d.thuocTinh && Object.keys(d.thuocTinh).length ? { thuocTinh: d.thuocTinh } : {};
      return { ma: d.ma, ten: d.ten, nhom: d.nhom, donVi: d.donVi, moTa: d.moTa, gia: g ? g.gia : tk, ngayApDung: g ? g.ngayApDung : null, ghiChu: g ? g.ghiChu : null, ...tt };
    }),
  };
};

/** Gói tạm khi máy chủ chưa trả được (ngoại tuyến / lỗi): mục hệ thống + giá tham khảo + nhân sự mặc định. */
export const goiDichVuGoc = (homNay: string): GoiDichVu => dungGoiDichVu(gopDichVu([]), [], nhanSuGoc(), homNay);

/** Trò chơi kiểm lại phản hồi `/api/gia-dich-vu` (`data`); sai dạng -> null (dùng `goiDichVuGoc`). Mục hỏng bị bỏ, không làm hỏng cả gói. */
export const docGoiDichVu = (x: unknown): GoiDichVu | null => {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (!laNgay(o.ngay) || !Array.isArray(o.dichVu)) return null;
  const chu = (v: unknown, tran: number): string | null => (typeof v === 'string' && v.length <= tran ? v : null);
  const dichVu: GiaCongKhai[] = [];
  for (const m of o.dichVu.slice(0, 200)) {
    if (!m || typeof m !== 'object') continue;
    const d = m as Record<string, unknown>;
    const ma = chu(d.ma, 40); const ten = chu(d.ten, 120);
    if (!ma || !MA_DICH_VU.test(ma) || !ten) continue;
    const gia = d.gia === null ? null : docGia(d.gia);
    if (gia === null && d.gia !== null) continue;
    dichVu.push({
      ma, ten, nhom: chu(d.nhom, 40) ?? 'khac', donVi: chu(d.donVi, 40) ?? '', moTa: chu(d.moTa, 1000),
      gia, ngayApDung: laNgay(d.ngayApDung) ? d.ngayApDung : null, ghiChu: chu(d.ghiChu, 300),
      ...(d.thuocTinh && typeof d.thuocTinh === 'object' && !Array.isArray(d.thuocTinh) ? { thuocTinh: d.thuocTinh as Record<string, unknown> } : {}),
    });
  }
  const ns = o.nhanSu && typeof o.nhanSu === 'object' ? Object.entries(o.nhanSu as Record<string, unknown>).map(([nghe, soLuong]) => ({ nghe, soLuong })) : [];
  return { ngay: o.ngay, dichVu, nhanSu: gopNhanSu(ns) };
};

/** Giá một mục trong gói (null = không có / ẩn / chưa niêm yết). */
export const giaCua = (g: GoiDichVu | null | undefined, ma: string): GiaCongKhai | null => {
  const m = g?.dichVu.find((d) => d.ma === ma);
  return m && m.gia !== null ? m : null;
};
/** Dòng ghi chú thời điểm giá hiện cùng nút chọn trong trò chơi (mục 2.2: "giá niêm yết tham khảo tại ngày ..."). */
export const chuThoiDiemGia = (m: Pick<GiaCongKhai, 'ngayApDung' | 'ghiChu'>): string => {
  const dau = m.ngayApDung ? `Giá niêm yết tham khảo tại ngày ${ngayHienThi(m.ngayApDung)}` : 'Giá niêm yết tham khảo (chưa cập nhật ngày áp dụng)';
  return m.ghiChu ? `${dau}. ${m.ghiChu}` : `${dau}.`;
};
