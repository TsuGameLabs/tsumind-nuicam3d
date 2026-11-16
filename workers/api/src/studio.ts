/**
 * STUDIO (đợt 4, Phase C3) - tuyến quản trị của studio. Chỉ tới được qua service binding từ Pages Function của studio
 * (Worker không mở workers.dev); danh tính = JWT Cloudflare Access (`access.ts`), quyền = vai trò trong D1 (`studio_vai_tro`).
 *
 *   GET    /api/studio/toi                      -> { email, vaiTro[], chuSoHuu }
 *   GET    /api/studio/dia-danh                 -> mọi địa danh (cả đang ẩn)            [mọi vai trò]
 *   POST   /api/studio/dia-danh                 -> tạo                                  [quan-tri, bien-tap]
 *   PUT    /api/studio/dia-danh/:ma             -> sửa                                  [như trên]
 *   DELETE /api/studio/dia-danh/:ma             -> xóa                                  [như trên]
 *   GET/POST /api/studio/don-vi, PUT/DELETE /api/studio/don-vi/:ma  (kèm nhân sự, tên trên cổng, logo)   [như trên]
 *   POST   /api/studio/tep {loai, duLieu: base64} -> { khoa } (logo, R2 - `tep.ts`)    [như trên]
 *   GET    /api/studio/cau-hinh, PUT /api/studio/cau-hinh/:khoa (cskv | cau_mau)       [như trên]
 *   GET    /api/studio/xuat                     -> tệp sao lưu (địa danh, đơn vị, câu nói - cả dòng ẩn)   [quan-tri]
 *   POST   /api/studio/nhap                     -> khôi phục từ tệp sao lưu (thay TOÀN BỘ)                 [quan-tri]
 *   GET    /api/studio/the-gioi, GET /api/studio/the-gioi/:bam, POST {patch, ghiChu, goc, ghiDe?}, POST /api/studio/the-gioi/:bam/moi-nhat  [quan-tri, xuat-ban]
 *          (CHỐNG GHI ĐÈ: `goc` = mã gói bản nháp dựa trên; khác gói đang dùng -> 409 trừ khi `ghiDe: true`)
 *   GET    /api/studio/tai-nguyen (cả bản ẩn), POST {ten, nhom, the[], tiLe, tep: GLB base64, anh?: base64, tamGiac, nguon}  [Biên tập]
 *          PUT /:ma {ten, nhom, the[], tiLe} · POST /:ma/phien-ban {tep, anh?, tamGiac, nguon} · DELETE /:ma (ẩn) · POST /:ma/hien  (đợt 9 Q12)
 *   GET    /api/studio/gui-duyet (50 dòng mới nhất; bản đang chờ kèm nội dung), POST {patch, ghiChu, goc}  [Biên tập, Xuất bản]
 *          POST /api/studio/gui-duyet/:id/duyet (-> gói thế giới mới), POST /:id/tra-lai {lyDo}        [quan-tri, xuat-ban]
 *   GET    /api/studio/to-cao, GET /api/studio/khang-nghi, PUT /api/studio/khang-nghi/:id, PUT /api/studio/thiet-bi/:id/khoa [quan-tri, giam-sat]
 *   GET    /api/studio/nhat-ky?truoc=<id>       -> 100 dòng                             [quan-tri, giam-sat]
 *   GET    /api/studio/bao-loi, PUT /api/studio/bao-loi/:khoa {trangThai}  (lỗi người chơi gặp)  [quan-tri, giam-sat]
 *   /api/studio/ranh-ap...                     -> ranh giới 7 ấp: lưu / gửi duyệt / duyệt / công bố TẠM (xem `ranh-ap.ts`)
 *   GET/PUT /api/studio/cau-hinh/bao-mat, POST /api/studio/truy-vet, GET /api/studio/truy-vet/:ma  (B1 - xem `bao-mat.ts`)
 *   GET    /api/studio/nguoi-dung, PUT /api/studio/nguoi-dung/:email {vaiTro[]}           [quan-tri]
 *   GET /api/studio/dang-ky-phat-hanh, DELETE /:id, POST /da-bao {nenTang}  (G2 - nhận tin phát hành, `dang-ky.ts`)  [quan-tri]
 *   /api/studio/an-ninh/{dong,thong-ke,nguong}, /api/studio/tai-khoan[/:email]  (Q2 - xem `an-ninh.ts`; mọi lượt ghi đăng nhập studio)
 *
 * Mọi thao tác GHI thêm một dòng `nhat_ky` (chỉ-thêm, trigger chặn sửa / xóa) TRONG CÙNG lô với thay đổi.
 * Chống CSRF: tuyến ghi đòi `x-studio: 1` + `content-type: application/json` (hai header không "đơn giản" -> trình duyệt phải hỏi
 * CORS trước, mà studio không trả CORS cho ai) - cookie `CF_Authorization` của Access không giúp được trang lạ.
 *
 * Từ 17/10/2026 (phase C4) studio là nơi DUY NHẤT sửa dữ liệu trò chơi - không còn đồng bộ nào từ hệ thống nguồn cũ.
 */
import type { CsdlGhi, Lenh } from './csdl';
import { kiemJwtAccess, type CauHinhAccess, type LayKhoa } from './access';
import { diTruPatch } from '../../../src/loi/the-gioi-patch';
import { luuAnhXem, luuLogo, luuMoHinh, khoaHopLe, type KhoTep } from './tep';
import { KHOA_SAO_LUU, kiemSaoLuu, saoLuu } from './sao-luu';
import { docTaiNguyenVao, laMaTn } from '../../../src/loi/thu-vien';
import { dsThaoTac, laVongPhamVi, ngoaiPhamVi, soSanhPhienBan } from '../../../src/loi/phien-ban';
import type { WorldPatch } from '../../../src/loi/the-gioi-patch';
import { xuLyRanhApStudio } from './ranh-ap';
import { xuLyBaoMatStudio } from './bao-mat';
import { xuLyChanTbStudio } from './chan-thiet-bi';
import { xuLyLienKetStudio } from './url-ky';
import { xuLyBaoCaoCspStudio } from './bao-cao-csp';
import { daKhoiPhong, xuLyNguoiChoiStudio, type PhongNoiBo } from './nguoi-choi';
import { ghiDangNhapStudio, xuLyAnNinhQ2 } from './an-ninh';
import { xuLyCanhBaoStudio } from './canh-bao';
import { ipCua } from './khach-la';
import { xuLyDangKyStudio } from './dang-ky';
import { chuLoiVung, kiemVungSua } from '../../../src/loi/vung-sua';
import { bangNhau, dsNguon, laTuyenAnNinh, nguonHopLe, quyenAnNinh } from '../../../src/loi/bao-ve-studio';
import { kiemDauVao, maLoiCua, type LuocDo } from '../../../src/loi/kiem-dau-vao';
import { kiemTranAnNinh, lenhKiemToan, maCsrf, xuLyKiemToan } from './kiem-toan';
import { xuLyNiemPhongStudio } from './niem-phong';
import { docDanhMuc, docLuocDo as docLuocDoForm, maTrongBo, xuLyLuocDoStudio } from './luoc-do';
import { xuLyDichVuStudio } from './dich-vu';
import { xuLyTaiSanStudio } from './tai-san';
import { xuLyNoiDungStudio } from './noi-dung-studio';
import { kiemBatBuocLoi, kiemThuocTinh, LoiLuocDo, traDanhMuc, type GiaTri, type LoaiTaiNguyen } from '../../../src/loi/luoc-do-form';
import ranhXaVung from '../../../public/data/ranh-gioi.json';
import vanhDai from '../../../public/data/vanh-dai.json';

// Kế hoạch R4 (22/10/2026): ngoài xã (trong vành đai 5 km) chỉ sửa nhẹ - cùng luật với studio (`src/loi/vung-sua.ts`).
const HOP_VANH = { x0: vanhDai.x0, z0: vanhDai.z0, x1: vanhDai.x0 + (vanhDai.cot - 1) * vanhDai.buoc, z1: vanhDai.z0 + (vanhDai.hang - 1) * vanhDai.buoc };
const goiDangPhat = async (db: CsdlGhi): Promise<WorldPatch | null> => {
  const [d] = await db.tatCa<{ noiDung: string }>('SELECT noi_dung AS noiDung FROM goi_the_gioi WHERE moi_nhat = 1 LIMIT 1');
  try { return d ? JSON.parse(d.noiDung) as WorldPatch : null; } catch { return null; }
};
/** Chỉ thao tác MỚI / ĐỔI so với gói đang phát hành (`cu`). */
const kiemVung = (p: WorldPatch, cu: WorldPatch | null): string | null => {
  const truoc = new Map(dsThaoTac(cu).map((t) => [t.id, JSON.stringify(t)]));
  const moi = dsThaoTac(p).filter((t) => truoc.get(t.id) !== JSON.stringify(t));
  const l = kiemVungSua(moi, (ranhXaVung as unknown as { vong: Array<Array<[number, number]>> }).vong[0], HOP_VANH);
  return l.length ? `${l.length} thao tác ngoài vùng được sửa (vd ${l[0].loai} ${l[0].id}): ${chuLoiVung(l[0])}` : null;
};

// Q1: PHIEN_KHOA (băm IP khi tìm theo IP) + PHONG (Service Binding tới entrypoint `NoiBo` của Worker phòng: ai đang chơi, đá khỏi phòng).
// AN1: STUDIO_NGUON = nguồn (Origin) thêm ngoài NGUON_STUDIO (`src/loi/ten-mien.ts`) được phép GHI (mặc định không cần đặt).
export interface MoiTruongStudio extends CauHinhAccess { STUDIO_CHU?: string; TEP?: KhoTep; PHIEN_KHOA?: string; PHONG?: PhongNoiBo; STUDIO_NGUON?: string }

// AN1 (migration 0022): ba vai trò An ninh tách theo hành động - Xem / Chặn / Đổi ngưỡng (`src/loi/bao-ve-studio.ts` QUYEN_AN_NINH).
export const VAI_TRO = ['quan-tri', 'bien-tap', 'tham-dinh', 'xuat-ban', 'giam-sat', 'agent', 'nguoi-xem', 'an-ninh-xem', 'an-ninh-chan', 'an-ninh-nguong'] as const;
export type VaiTroStudio = (typeof VAI_TRO)[number];
const SUA: VaiTroStudio[] = ['quan-tri', 'bien-tap'];
const XUAT_BAN: VaiTroStudio[] = ['quan-tri', 'xuat-ban'];
const GIAM_SAT: VaiTroStudio[] = ['quan-tri', 'giam-sat'];
const XEM_BAO_SAI: VaiTroStudio[] = ['quan-tri', 'bien-tap', 'giam-sat'];
const QUAN_TRI: VaiTroStudio[] = ['quan-tri'];

export const LOAI_DIA_DANH = ['tham-quan', 'tin-nguong', 'dinh-nui', 'diem-ngam', 'di-tich', 'moc', 'tram-kiem-soat', 'vi-tri-camera'] as const;
export const KIEU_CONG_TRINH = ['tru-so', 'cong-an', 'y-te', 'truong-hoc', 'cho', 'chua-khmer', 'chua', 'khac'] as const;
export const KHOA_CAU_HINH = ['cskv', 'cau_mau'] as const;

const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const ok = (data: unknown, status = 200) => new Response(JSON.stringify({ status: 'success', data }), { status, headers: HDR });
// AN1: thân lỗi `{ status, code, message }` - `code` ổn định theo mã HTTP (hoặc riêng: `csrf`, `nguon`); không bao giờ kèm chi tiết nội bộ.
const loi = (status: number, message: string, code = maLoiCua(status), them: Record<string, string> = {}) => new Response(JSON.stringify({ status: 'error', code, message }), { status, headers: { ...HDR, ...them } });
const LD_VAI_TRO: LuocDo = { kieu: 'doi-tuong', truong: { vaiTro: { kieu: 'mang', toiDa: 20, batBuoc: true, phanTu: { kieu: 'chon', ds: VAI_TRO, ten: 'Vai trò' }, ten: 'Danh sách vai trò' } } };

class LoiNhap extends Error {}
const chu = (x: unknown, tran: number, batBuoc = false, ten = 'trường'): string | null => {
  if (x === null || x === undefined || (typeof x === 'string' && !x.trim())) { if (batBuoc) throw new LoiNhap(`Thiếu ${ten}.`); return null; }
  if (typeof x !== 'string') throw new LoiNhap(`${ten} phải là chữ.`);
  const s = x.normalize('NFC').trim();
  if (s.length > tran) throw new LoiNhap(`${ten} tối đa ${tran} ký tự.`);
  return s;
};
const so = (x: unknown, min: number, max: number, ten: string): number => {
  const n = typeof x === 'string' && x.trim() ? Number(x) : x;
  if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) throw new LoiNhap(`${ten} phải là số trong khoảng ${min} - ${max}.`);
  return n;
};
const trongDs = <T extends string>(x: unknown, ds: readonly T[], ten: string): T => {
  if (typeof x !== 'string' || !(ds as readonly string[]).includes(x)) throw new LoiNhap(`${ten} không hợp lệ.`);
  return x as T;
};
const lienKet = (x: unknown): string | null => {
  const s = chu(x, 500, false, 'Liên kết');
  if (s && !/^https?:\/\/[^\s<>"']+$/i.test(s)) throw new LoiNhap('Liên kết phải bắt đầu bằng http:// hoặc https://');
  return s;
};
// Vùng chơi quanh xã Núi Cấm (rộng tay - chỉ chặn tọa độ gõ nhầm hẳn ra ngoài tỉnh).
const VI_DO: [number, number] = [10.2, 10.8];
const KINH_DO: [number, number] = [104.7, 105.3];

export interface DiaDanhGhi { ten: string; loai: string; viDo: number; kinhDo: number; moTa: string | null; lienKet: string | null; hienThi: boolean; thuTu: number | null; anh: string | null; nhan: string[]; thuocTinh: Record<string, GiaTri> }
/** `dsLoai`: mã danh mục "Loại địa danh" hiện hành (ST7 - D1 `danh_muc`; mặc định = mã hệ thống). */
export const docDiaDanh = (b: Record<string, unknown>, dsLoai: readonly string[] = LOAI_DIA_DANH): DiaDanhGhi => ({
  ten: chu(b.ten, 200, true, 'Tên')!,
  loai: trongDs(b.loai, dsLoai, 'Loại địa danh'),
  viDo: so(b.viDo, VI_DO[0], VI_DO[1], 'Vĩ độ'),
  kinhDo: so(b.kinhDo, KINH_DO[0], KINH_DO[1], 'Kinh độ'),
  moTa: chu(b.moTa, 2000, false, 'Mô tả'),
  lienKet: lienKet(b.lienKet),
  hienThi: b.hienThi !== false,
  thuTu: b.thuTu === undefined || b.thuTu === null || b.thuTu === '' ? null : Math.round(so(b.thuTu, 0, 1e6, 'Thứ tự')),
  // Đợt 9 Q17: ảnh (khóa R2), nhãn, thuộc tính tùy biến (khóa a-z0-9-_ tối đa 30 khóa, giá trị chữ tối đa 500).
  anh: b.anh === null || b.anh === undefined || b.anh === '' ? null : (() => { if (typeof b.anh !== 'string' || !khoaHopLe(b.anh) || b.anh.startsWith('mo-hinh/')) throw new LoiNhap('Khóa ảnh không hợp lệ.'); return b.anh; })(),
  nhan: Array.isArray(b.nhan) ? [...new Set(b.nhan.filter((x): x is string => typeof x === 'string').map((x) => x.trim()).filter((x) => x && x.length <= 40))].slice(0, 12) : [],
  thuocTinh: b.thuocTinh && typeof b.thuocTinh === 'object' && !Array.isArray(b.thuocTinh) ? Object.fromEntries(Object.entries(b.thuocTinh as Record<string, unknown>).filter(([k, v]) => /^[a-z0-9_-]{1,40}$/.test(k) && (typeof v === 'string' || typeof v === 'number') && String(v).length <= 500).slice(0, 30).map(([k, v]) => [k, String(v)])) : {},
});
/** Lược đồ thuộc tính tùy biến của điểm (đợt 9 Q17 - nay chỉ còn cho tệp cũ; ST7 thay bằng `luoc-do.ts`). */
export const docLuocDo = (x: unknown): Array<{ khoa: string; nhan: string; kieu: 'chu' | 'so' | 'lien-ket' }> => {
  if (!Array.isArray(x)) throw new LoiNhap('Lược đồ phải là danh sách trường.');
  return x.slice(0, 30).map((t) => {
    const o = t as Record<string, unknown>;
    if (typeof o.khoa !== 'string' || !/^[a-z0-9_-]{1,40}$/.test(o.khoa)) throw new LoiNhap('Khóa trường chỉ gồm a-z, 0-9, - và _.');
    const nhan = chu(o.nhan, 80, true, 'Nhãn trường')!;
    const kieu = o.kieu === 'so' || o.kieu === 'lien-ket' ? o.kieu : 'chu';
    return { khoa: o.khoa, nhan, kieu };
  });
};

export interface NhanSuGhi { hoTen: string; chucVu: string | null; sdt: string | null }
export interface DonViGhi {
  ten: string; loai: string | null; kieu: string | null; diaChi: string | null; gioLamViec: string | null; viDo: number; kinhDo: number;
  moTa: string | null; sdt: string | null; hienThi: boolean; thuTu: number | null; tenCong: string | null; logo: string | null; nhanSu: NhanSuGhi[];
  thuocTinh?: Record<string, GiaTri>;
}
const sdt = (x: unknown, ten: string): string | null => {
  const s = chu(x, 40, false, ten);
  if (s && !/^[0-9+ ().-]{6,40}$/.test(s)) throw new LoiNhap(`${ten} chỉ gồm số và + ( ) . -`);
  return s;
};
export const docDonVi = (b: Record<string, unknown>, dsKieu: readonly string[] = KIEU_CONG_TRINH): DonViGhi => {
  const ns = b.nhanSu === undefined || b.nhanSu === null ? [] : b.nhanSu;
  if (!Array.isArray(ns) || ns.length > 50) throw new LoiNhap('Nhân sự phải là danh sách tối đa 50 người.');
  return {
    ten: chu(b.ten, 300, true, 'Tên đơn vị')!,
    loai: chu(b.loai, 200, false, 'Loại'),
    kieu: b.kieu === null || b.kieu === undefined || b.kieu === '' ? null : trongDs(b.kieu, dsKieu, 'Kiểu công trình'),
    diaChi: chu(b.diaChi, 500, false, 'Địa chỉ'),
    gioLamViec: chu(b.gioLamViec, 300, false, 'Giờ làm việc'),
    viDo: so(b.viDo, VI_DO[0], VI_DO[1], 'Vĩ độ'),
    kinhDo: so(b.kinhDo, KINH_DO[0], KINH_DO[1], 'Kinh độ'),
    moTa: chu(b.moTa, 2000, false, 'Mô tả'),
    sdt: sdt(b.sdt, 'Số điện thoại'),
    hienThi: b.hienThi !== false,
    thuTu: b.thuTu === undefined || b.thuTu === null || b.thuTu === '' ? null : Math.round(so(b.thuTu, 0, 1e6, 'Thứ tự')),
    // Đợt 9 Q8: chữ trên biển cổng (trống = tên đơn vị) + khóa logo đã tải (`/api/studio/tep`).
    tenCong: chu(b.tenCong, 120, false, 'Tên trên cổng'),
    logo: b.logo === null || b.logo === undefined || b.logo === '' ? null : typeof b.logo === 'string' && khoaHopLe(b.logo) ? b.logo : (() => { throw new LoiNhap('Logo không hợp lệ - tải lại ảnh.'); })(),
    nhanSu: ns.map((n: Record<string, unknown>, i: number) => ({
      hoTen: chu(n?.hoTen, 200, true, `Họ tên người thứ ${i + 1}`)!,
      chucVu: chu(n?.chucVu, 200, false, 'Chức vụ'),
      sdt: sdt(n?.sdt, `Số điện thoại người thứ ${i + 1}`),
    })),
  };
};

/** Câu nói: tối đa 30 câu, mỗi câu 1-300 ký tự sau khi bỏ khoảng trắng; rỗng = xóa cấu hình (trò chơi về mặc định). Cùng luật bên nguồn cũ. */
export const docCau = (x: unknown): string[] => {
  if (!Array.isArray(x)) throw new LoiNhap('Thiếu danh sách câu (giaTri).');
  const ds = x.filter((c): c is string => typeof c === 'string').map((c) => c.normalize('NFC').trim()).filter(Boolean);
  if (ds.length > 30) throw new LoiNhap('Tối đa 30 câu.');
  if (ds.some((c) => c.length > 300)) throw new LoiNhap('Mỗi câu tối đa 300 ký tự.');
  return ds;
};

const maMoi = (dau: string): string => `${dau}-${[...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
const ghiNhatKy = (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown): Lenh => ({
  sql: 'INSERT INTO nhat_ky (nguoi, hanh_dong, doi_tuong, chi_tiet) VALUES (?1, ?2, ?3, ?4)',
  thamSo: [nguoi, hanhDong, doiTuong, chiTiet === undefined ? null : JSON.stringify(chiTiet).slice(0, 4000)],
});
const capCauHinh = (khoa: string, giaTri: string): Lenh => ({
  sql: "INSERT INTO cau_hinh (khoa, gia_tri, cap_nhat_luc) VALUES (?1, ?2, datetime('now')) ON CONFLICT (khoa) DO UPDATE SET gia_tri = excluded.gia_tri, cap_nhat_luc = excluded.cap_nhat_luc",
  thamSo: [khoa, giaTri],
});
const thuTuCuoi = (bang: 'dia_danh' | 'don_vi') => `COALESCE((SELECT MAX(thu_tu) FROM ${bang}), 0) + 10`;

const lenhDiaDanh = (ma: string, d: DiaDanhGhi, moi: boolean): Lenh => (moi
  ? { sql: `INSERT INTO dia_danh (ma, ten, loai, vi_do, kinh_do, mo_ta, lien_ket, hien_thi, thu_tu, anh, nhan, thuoc_tinh) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, COALESCE(?9, ${thuTuCuoi('dia_danh')}), ?10, ?11, ?12)`, thamSo: [ma, d.ten, d.loai, d.viDo, d.kinhDo, d.moTa, d.lienKet, d.hienThi ? 1 : 0, d.thuTu, d.anh ?? null, JSON.stringify(d.nhan ?? []), JSON.stringify(d.thuocTinh ?? {})] }
  : { sql: "UPDATE dia_danh SET ten = ?2, loai = ?3, vi_do = ?4, kinh_do = ?5, mo_ta = ?6, lien_ket = ?7, hien_thi = ?8, thu_tu = COALESCE(?9, thu_tu), anh = ?10, nhan = ?11, thuoc_tinh = ?12, cap_nhat_luc = datetime('now') WHERE ma = ?1", thamSo: [ma, d.ten, d.loai, d.viDo, d.kinhDo, d.moTa, d.lienKet, d.hienThi ? 1 : 0, d.thuTu, d.anh ?? null, JSON.stringify(d.nhan ?? []), JSON.stringify(d.thuocTinh ?? {})] });

const lenhDonVi = (ma: string, d: DonViGhi, moi: boolean): Lenh[] => [
  moi
    ? { sql: `INSERT INTO don_vi (ma, ten, loai, kieu, dia_chi, gio_lam_viec, vi_do, kinh_do, mo_ta, sdt, hien_thi, thu_tu, ten_cong, logo, thuoc_tinh) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, COALESCE(?12, ${thuTuCuoi('don_vi')}), ?13, ?14, ?15)`, thamSo: [ma, d.ten, d.loai, d.kieu, d.diaChi, d.gioLamViec, d.viDo, d.kinhDo, d.moTa, d.sdt, d.hienThi ? 1 : 0, d.thuTu, d.tenCong, d.logo, JSON.stringify(d.thuocTinh ?? {})] }
    : { sql: "UPDATE don_vi SET ten = ?2, loai = ?3, kieu = ?4, dia_chi = ?5, gio_lam_viec = ?6, vi_do = ?7, kinh_do = ?8, mo_ta = ?9, sdt = ?10, hien_thi = ?11, thu_tu = COALESCE(?12, thu_tu), ten_cong = ?13, logo = ?14, thuoc_tinh = ?15, cap_nhat_luc = datetime('now') WHERE ma = ?1", thamSo: [ma, d.ten, d.loai, d.kieu, d.diaChi, d.gioLamViec, d.viDo, d.kinhDo, d.moTa, d.sdt, d.hienThi ? 1 : 0, d.thuTu, d.tenCong, d.logo, JSON.stringify(d.thuocTinh ?? {})] },
  { sql: 'DELETE FROM nhan_su WHERE don_vi_ma = ?1', thamSo: [ma] },
  ...d.nhanSu.map((n, k): Lenh => ({ sql: 'INSERT INTO nhan_su (don_vi_ma, ho_ten, chuc_vu, sdt, thu_tu) VALUES (?1, ?2, ?3, ?4, ?5)', thamSo: [ma, n.hoTen, n.chucVu, n.sdt, k] })),
];

/** Tệp sao lưu (`GET /api/studio/xuat`, cùng định dạng tệp chuyển giao từ quantri. ngày 17/10). Dòng hỏng -> báo đúng vị trí, KHÔNG nhập nửa vời. */
export interface TepNhap { diaDanh: Array<DiaDanhGhi & { ma: string }>; donVi: Array<DonViGhi & { ma: string }>; cskv: string[]; cauMau: string[] }
export const docTepNhap = (tho: unknown): TepNhap => {
  const t = tho as Record<string, unknown> | null;
  if (!t || typeof t !== 'object' || t.phienBan !== 1 || !Array.isArray(t.diaDanh) || !Array.isArray(t.donVi)) throw new LoiNhap('Không phải tệp sao lưu dữ liệu trò chơi (phienBan 1).');
  if (!t.diaDanh.length) throw new LoiNhap('Tệp không có địa danh nào - không nhập (tránh xóa trắng dữ liệu).');
  const ma = (x: unknown, vt: string): string => { const s = chu(x, 200, true, `Mã ${vt}`)!; if (!/^[a-z0-9][a-z0-9._-]*$/i.test(s)) throw new LoiNhap(`Mã ${vt} không hợp lệ.`); return s; };
  const trung = new Set<string>();
  const diaDanh = t.diaDanh.map((x: Record<string, unknown>, i: number) => {
    try { const m = ma(x?.ma, `địa danh #${i + 1}`); if (trung.has(`d:${m}`)) throw new LoiNhap(`trùng mã ${m}`); trung.add(`d:${m}`); return { ...docDiaDanh(x ?? {}), ma: m, thuTu: i * 10 }; } catch (e) { throw new LoiNhap(`Địa danh #${i + 1}: ${(e as Error).message}`); }
  });
  const donVi = t.donVi.map((x: Record<string, unknown>, i: number) => {
    try { const m = ma(x?.ma, `đơn vị #${i + 1}`); if (trung.has(`v:${m}`)) throw new LoiNhap(`trùng mã ${m}`); trung.add(`v:${m}`); return { ...docDonVi(x ?? {}), ma: m, thuTu: i * 10 }; } catch (e) { throw new LoiNhap(`Đơn vị #${i + 1}: ${(e as Error).message}`); }
  });
  return { diaDanh, donVi, cskv: t.cskv === undefined || t.cskv === null ? [] : docCau(t.cskv), cauMau: t.cauMau === undefined || t.cauMau === null ? [] : docCau(t.cauMau) };
};

export const loNhap = (d: TepNhap, nguoi: string): Lenh[] => [
  { sql: 'DELETE FROM nhan_su', thamSo: [] }, { sql: 'DELETE FROM don_vi', thamSo: [] }, { sql: 'DELETE FROM dia_danh', thamSo: [] },
  ...d.diaDanh.map((x) => lenhDiaDanh(x.ma, x, true)),
  ...d.donVi.flatMap((x) => lenhDonVi(x.ma, x, true)),
  ...KHOA_CAU_HINH.map((k): Lenh => { const v = k === 'cskv' ? d.cskv : d.cauMau; return v.length ? capCauHinh(k, JSON.stringify(v)) : { sql: 'DELETE FROM cau_hinh WHERE khoa = ?1', thamSo: [k] }; }),
  ghiNhatKy(nguoi, 'khoi-phuc-tu-tep', 'cong-khai', { diaDanh: d.diaDanh.length, donVi: d.donVi.length, cskv: d.cskv.length, cauMau: d.cauMau.length }),
];

/** SHA-256 hex của chuỗi - mã băm gói thế giới (trò chơi dùng làm ETag). */
const sha256 = async (s: string): Promise<string> => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

const giayChoPhep = (vaiTro: readonly VaiTroStudio[], can: readonly VaiTroStudio[]) => vaiTro.some((v) => can.includes(v));

const p0Ghi = (u: URL) => !u.pathname.endsWith('/hien-dien');
export const dsChuSoHuu = (env: MoiTruongStudio): string[] => (env.STUDIO_CHU ?? '').split(/[,\s]+/).map((e) => e.trim().toLowerCase()).filter((e) => /^[^\s@]+@[^\s@]+$/.test(e));

/**
 * Đợt 9 Q18: XUẤT BẢN một gói (dùng chung cho Xuất bản trực tiếp và Duyệt): số phiên bản = lớn nhất + 1, NHẬT KÝ TỪNG ĐỐI TƯỢNG so với
 * gói đang dùng (tối đa 500 dòng, trước / sau cắt 4.000 ký tự). Trả các lệnh để chạy cùng lô.
 */
const lenhXuatBan = async (db: CsdlGhi, noiDung: string, bam: string, nguoi: string, ghiChu: string | null): Promise<{ lenh: Lenh[]; so: number; soDoi: number }> => {
  const [dang] = await db.tatCa<{ noiDung: string }>('SELECT noi_dung AS noiDung FROM goi_the_gioi WHERE moi_nhat = 1 LIMIT 1');
  const [{ so }] = await db.tatCa<{ so: number }>('SELECT COALESCE(MAX(so), 0) + 1 AS so FROM goi_the_gioi');
  const doi = soSanhPhienBan(dsThaoTac(dang ? JSON.parse(dang.noiDung) as WorldPatch : null), dsThaoTac(JSON.parse(noiDung) as WorldPatch));
  const cat = (x: string | null) => (x && x.length > 4000 ? `${x.slice(0, 4000)}...` : x);
  return {
    so, soDoi: doi.length,
    lenh: [
      { sql: 'UPDATE goi_the_gioi SET moi_nhat = 0 WHERE moi_nhat = 1', thamSo: [] },
      { sql: 'INSERT INTO goi_the_gioi (bam, noi_dung, nguoi, ghi_chu, moi_nhat, so) VALUES (?1, ?2, ?3, ?4, 1, ?5) ON CONFLICT (bam) DO UPDATE SET moi_nhat = 1', thamSo: [bam, noiDung, nguoi, ghiChu, so] },
      ...doi.slice(0, 500).map((d): Lenh => ({ sql: 'INSERT INTO nhat_ky_doi_tuong (bam, so, ma, loai, kieu, truoc, sau, nguoi) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)', thamSo: [bam, so, d.ma, d.loai, d.kieu, cat(d.truoc), cat(d.sau), nguoi] })),
    ],
  };
};
/** Phạm vi khu vực của người dùng (đa giác hệ cảnh) hoặc null = toàn xã. */
const phamViCua = async (db: CsdlGhi, email: string): Promise<Array<[number, number]> | null> => {
  const [r] = await db.tatCa<{ vong: string }>('SELECT vong FROM studio_pham_vi WHERE email = ?1', email);
  if (!r) return null;
  try { const v = JSON.parse(r.vong); return laVongPhamVi(v) ? v : null; } catch { return null; }
};
/** Chặn thay đổi ngoài phạm vi (người không phải quản trị, có phạm vi). Trả Response 403 hoặc null. */
const kiemPhamVi = async (db: CsdlGhi, email: string, laQuanTri: boolean, noiDung: string): Promise<Response | null> => {
  if (laQuanTri) return null;
  const vong = await phamViCua(db, email);
  if (!vong) return null;
  const [dang] = await db.tatCa<{ noiDung: string }>('SELECT noi_dung AS noiDung FROM goi_the_gioi WHERE moi_nhat = 1 LIMIT 1');
  const ngoai = ngoaiPhamVi(dsThaoTac(dang ? JSON.parse(dang.noiDung) as WorldPatch : null), dsThaoTac(JSON.parse(noiDung) as WorldPatch), vong);
  return ngoai.length ? loi(403, `Có ${ngoai.length} thay đổi NGOÀI khu vực bạn được giao (${ngoai.slice(0, 5).join(', ')}${ngoai.length > 5 ? '...' : ''}) - bỏ chúng khỏi bản nháp hoặc nhờ quản trị.`) : null;
};

export const xuLyStudio = async (req: Request, db: CsdlGhi, env: MoiTruongStudio, layKhoa?: LayKhoa, bayGio = Date.now()): Promise<Response | null> => {
  const url = new URL(req.url);
  if (!url.pathname.startsWith('/api/studio/')) return null;
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return loi(503, 'Studio chưa cấu hình Cloudflare Access (ACCESS_TEAM_DOMAIN, ACCESS_AUD).');
  const ai = await kiemJwtAccess(req.headers.get('cf-access-jwt-assertion'), env, layKhoa, bayGio);
  if (!ai) return loi(401, 'Chưa đăng nhập qua Cloudflare Access.');
  const chu0 = dsChuSoHuu(env);
  const laChu = chu0.includes(ai.email);
  const vaiTro = [...new Set<VaiTroStudio>([
    ...(laChu ? ['quan-tri' as const] : []),
    ...(await db.tatCa<{ v: VaiTroStudio }>('SELECT vai_tro AS v FROM studio_vai_tro WHERE email = ?1', ai.email)).map((r) => r.v),
  ])];
  if (!vaiTro.length) return loi(403, `Email ${ai.email} chưa được cấp vai trò trong studio - nhờ quản trị cấp ở mục Người dùng.`);
  await ghiDangNhapStudio(db, req, ai.email, bayGio);

  const m = req.method;
  if (m !== 'GET' && (req.headers.get('x-studio') !== '1' || !(req.headers.get('content-type') ?? '').startsWith('application/json'))) return loi(403, 'Yêu cầu ghi không hợp lệ.');
  // AN1 (tài liệu 20261026 mục 5.2): tuyến GHI phải đến từ ĐÚNG nguồn studio VÀ mang mã CSRF của phiên Access hiện tại
  // (`GET /api/studio/toi` cấp). Khóa ký = PHIEN_KHOA (thiếu thì ACCESS_AUD - vẫn không đoán được từ bên ngoài).
  const khoaKy = (env.PHIEN_KHOA || env.ACCESS_AUD) as string;
  const csrf = await maCsrf(khoaKy, ai.email, ai.sub, ai.iat);
  if (m !== 'GET' && m !== 'HEAD') {
    if (!nguonHopLe(req.headers.get('origin'), dsNguon(env.STUDIO_NGUON))) return loi(403, 'Nguồn gọi không hợp lệ.', 'nguon');
    if (!bangNhau(req.headers.get('x-studio-csrf') ?? '', csrf)) return loi(403, 'Phiên làm việc đã đổi - tải lại trang rồi thử lại.', 'csrf');
  }
  const can = (ds: readonly VaiTroStudio[]): Response | null => (giayChoPhep(vaiTro, ds) ? null : loi(403, 'Vai trò của bạn không làm được thao tác này.'));
  // Đợt 9 Q18 (W7): giới hạn tần suất GHI - 120 lần / phút / người (bảng `gioi_han`, cron dọn).
  if (m !== 'GET' && p0Ghi(url)) {
    const phut = Math.floor(bayGio / 60_000);
    const [r] = await db.tatCa<{ dem: number }>('INSERT INTO gioi_han (khoa, phut, dem) VALUES (?1, ?2, 1) ON CONFLICT (khoa, phut) DO UPDATE SET dem = dem + 1 RETURNING dem', `studio:${ai.email}`, phut);
    if (r && r.dem > 120) return loi(429, 'Quá nhiều thao tác ghi trong một phút - đợi một chút rồi thử lại.', 'qua-nhanh', { 'retry-after': String(60 - Math.floor((bayGio % 60_000) / 1000)) });
  }
  const p0 = url.pathname.slice('/api/studio/'.length).split('/')[0];
  // AN1: tuyến An ninh - trần riêng theo email + IP (đọc 60 / phút, ghi 10 / phút).
  if (laTuyenAnNinh(p0)) {
    const doi = await kiemTranAnNinh(db, req, ai.email, m !== 'GET', khoaKy, bayGio);
    if (doi !== null) return loi(429, 'Quá nhiều yêu cầu tới khu vực An ninh - đợi một chút rồi thử lại.', 'qua-nhanh', { 'retry-after': String(doi) });
  }
  const anNinh = quyenAnNinh(vaiTro);
  const kiemToan = (hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown) => lenhKiemToan(req, ai.email, hanhDong, doiTuong, truoc, sau);
  const than = async (): Promise<Record<string, unknown>> => { try { const v = await req.json(); return v && typeof v === 'object' ? v as Record<string, unknown> : {}; } catch { return {}; } };
  const p = url.pathname.slice('/api/studio/'.length).split('/').map(decodeURIComponent);
  /** ST7: kiểm bản ghi theo LƯỢC ĐỒ hiện hành + DANH MỤC (mã loại / kiểu từ D1, trường lõi quản trị đặt bắt buộc, thuộc tính tùy biến có kiểu). */
  const theoLuocDo = async (loai: Extract<LoaiTaiNguyen, 'dia-danh' | 'don-vi'>, b: Record<string, unknown>): Promise<DiaDanhGhi | DonViGhi> => {
    const [dm, { ld }] = await Promise.all([docDanhMuc(db), docLuocDoForm(db, loai)]);
    const d = loai === 'dia-danh' ? docDiaDanh(b, maTrongBo(dm, 'loai-dia-danh')) : docDonVi(b, maTrongBo(dm, 'kieu-cong-trinh'));
    kiemBatBuocLoi(ld, d as unknown as Record<string, unknown>);
    d.thuocTinh = kiemThuocTinh(ld, b.thuocTinh, traDanhMuc(dm));
    return d;
  };

  try {
    if (p[0] === 'toi' && m === 'GET') return ok({ email: ai.email, vaiTro, chuSoHuu: laChu, phamVi: vaiTro.includes('quan-tri') ? null : await phamViCua(db, ai.email), csrf });

    // ---- Địa danh
    if (p[0] === 'dia-danh') {
      if (m === 'GET' && p.length === 1) {
        return ok((await db.tatCa<Record<string, unknown> & { nhan: string; thuocTinh: string }>('SELECT ma, ten, loai, vi_do AS viDo, kinh_do AS kinhDo, mo_ta AS moTa, lien_ket AS lienKet, hien_thi AS hienThi, thu_tu AS thuTu, cap_nhat_luc AS capNhatLuc, anh, nhan, thuoc_tinh AS thuocTinh FROM dia_danh ORDER BY thu_tu, ten')).map((r) => ({ ...r, nhan: JSON.parse(r.nhan ?? '[]'), thuocTinh: JSON.parse(r.thuocTinh ?? '{}') })));
      }
      const c = can(SUA); if (c) return c;
      if (m === 'POST' && p.length === 1) {
        const d = await theoLuocDo('dia-danh', await than()) as DiaDanhGhi; const ma = maMoi('st');
        await db.chayLo([lenhDiaDanh(ma, d, true), ghiNhatKy(ai.email, 'tao-dia-danh', ma, d)]);
        return ok({ ma }, 201);
      }
      if (p.length === 2 && (m === 'PUT' || m === 'DELETE')) {
        const [co] = await db.tatCa<{ ma: string }>('SELECT ma FROM dia_danh WHERE ma = ?1', p[1]);
        if (!co) return loi(404, 'Không tìm thấy địa danh.');
        if (m === 'DELETE') { await db.chayLo([{ sql: 'DELETE FROM dia_danh WHERE ma = ?1', thamSo: [p[1]] }, ghiNhatKy(ai.email, 'xoa-dia-danh', p[1], undefined)]); return ok({ ma: p[1] }); }
        const d = await theoLuocDo('dia-danh', await than()) as DiaDanhGhi;
        await db.chayLo([lenhDiaDanh(p[1], d, false), ghiNhatKy(ai.email, 'sua-dia-danh', p[1], d)]);
        return ok({ ma: p[1] });
      }
    }

    // ---- Ranh giới 7 ấp (kế hoạch M, 20/10/2026) - `ranh-ap.ts`.
    const ra = await xuLyRanhApStudio(p, m, { db, email: ai.email, sua: giayChoPhep(vaiTro, SUA), xuatBan: giayChoPhep(vaiTro, XUAT_BAN), ok, loi, ghiNhatKy, than });
    if (ra) return ra;

    // ---- Lược đồ thuộc tính tùy biến của điểm (đợt 9 Q17): đọc [mọi vai trò], ghi [quan-tri].
    // ST7: thay bằng "Lược đồ & Danh mục" - GET giữ cho bản studio cũ còn mở (trường tùy biến của lược đồ địa danh hiện hành).
    if (p[0] === 'luoc-do-diem' && p.length === 1) {
      if (m === 'GET') return ok((await docLuocDoForm(db, 'dia-danh')).ld.truong.filter((t) => !t.loi && t.kieu !== 'dac-biet').map((t) => ({ khoa: t.khoa, nhan: t.nhan, kieu: t.kieu === 'so' || t.kieu === 'lien-ket' ? t.kieu : 'chu' })));
      return loi(410, 'Lược đồ thuộc tính điểm đã chuyển sang trang quản trị "Lược đồ & Danh mục" - tải lại studio.');
    }
    // ---- ST7: lược đồ form + danh mục dropdown (`luoc-do.ts`).
    const ld0 = await xuLyLuocDoStudio(p, m, { db, email: ai.email, quanTri: giayChoPhep(vaiTro, QUAN_TRI), ok, loi, ghiNhatKy, kiemToan, than });
    if (ld0) return ld0;
    // ---- ST8: giá dịch vụ + nhân sự dịch vụ (`dich-vu.ts`).
    const dv0 = await xuLyDichVuStudio(p, m, { db, email: ai.email, sua: giayChoPhep(vaiTro, SUA), bayGio, ok, loi, ghiNhatKy, kiemToan, than });
    if (dv0) return dv0;
    // ---- ST9: tài sản & nhiệm vụ + xuất bản vào gói nội dung (`tai-san.ts`).
    const ts0 = await xuLyTaiSanStudio(p, m, { db, email: ai.email, sua: giayChoPhep(vaiTro, SUA), xuatBan: giayChoPhep(vaiTro, XUAT_BAN), bayGio, ok, loi, ghiNhatKy, kiemToan, than });
    if (ts0) return ts0;
    // ---- ST6: NPC / câu hỏi / văn bản luật + duyệt + xuất bản vào gói nội dung (`noi-dung-studio.ts`).
    const nd0 = await xuLyNoiDungStudio(p, m, { db, email: ai.email, vaiTro, sua: giayChoPhep(vaiTro, SUA), suaLuat: giayChoPhep(vaiTro, ['quan-tri', 'tham-dinh']), xuatBan: giayChoPhep(vaiTro, XUAT_BAN), bayGio, ok, loi, ghiNhatKy, kiemToan, than });
    if (nd0) return nd0;
    // ---- Tệp (đợt 9 Q8): logo cơ quan -> R2.
    if (p[0] === 'tep' && m === 'POST') {
      const c = can(SUA); if (c) return c;
      if (!env.TEP) return loi(503, 'Máy chủ chưa nối kho tệp (R2).');
      const b = await than();
      try { const khoa = await luuLogo(env.TEP, b.duLieu); await db.chayLo([ghiNhatKy(ai.email, 'tai-tep', khoa, undefined)]); return ok({ khoa }, 201); }
      catch (e) { return loi(400, (e as Error).message); }
    }
    // ---- Thư viện tài nguyên (đợt 9 Q12): mô hình người dùng nhập -> R2 + bảng `tai_nguyen`. Xóa = ẩn (bản đã đặt vẫn nạp được).
    if (p[0] === 'tai-nguyen') {
      const COT = 'ma, ten, nhom, the, tep, anh, tam_giac AS tamGiac, kich_thuoc AS kichThuoc, ti_le AS tiLe, phien_ban AS phienBan, nguon, nguoi, tao_luc AS taoLuc, cap_nhat_luc AS capNhatLuc, an';
      if (m === 'GET' && p.length === 1) return ok((await db.tatCa<Record<string, unknown> & { the: string }>(`SELECT ${COT} FROM tai_nguyen ORDER BY an, nhom, ten`)).map((r) => ({ ...r, the: JSON.parse(r.the) as string[] })));
      const c = can(SUA); if (c) return c;
      if (!env.TEP) return loi(503, 'Máy chủ chưa nối kho tệp (R2).');
      const b = await than();
      const soTg = typeof b.tamGiac === 'number' && Number.isFinite(b.tamGiac) ? Math.max(0, Math.min(1e7, Math.round(b.tamGiac))) : 0;
      const nguon = typeof b.nguon === 'string' ? b.nguon.slice(0, 200) : null;
      try {
        if (m === 'POST' && p.length === 1) {
          const v = docTaiNguyenVao(b);
          const tep = await luuMoHinh(env.TEP, b.tep);
          const anh = b.anh ? await luuAnhXem(env.TEP, b.anh) : null;
          const ma = `tn-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
          await db.chayLo([
            { sql: 'INSERT INTO tai_nguyen (ma, ten, nhom, the, tep, anh, tam_giac, kich_thuoc, ti_le, nguon, nguoi) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)', thamSo: [ma, v.ten, v.nhom, JSON.stringify(v.the), tep.khoa, anh, soTg, tep.co, v.tiLe, nguon, ai.email] },
            ghiNhatKy(ai.email, 'tao-tai-nguyen', ma, { ...v, tep: tep.khoa, co: tep.co, tamGiac: soTg }),
          ]);
          return ok({ ma, tep: tep.khoa, anh }, 201);
        }
        if (p.length >= 2 && laMaTn(p[1])) {
          const [co] = await db.tatCa<{ ma: string; phienBan: number }>('SELECT ma, phien_ban AS phienBan FROM tai_nguyen WHERE ma = ?1', p[1]);
          if (!co) return loi(404, 'Không tìm thấy tài nguyên.');
          if (m === 'PUT' && p.length === 2) {
            const v = docTaiNguyenVao(b);
            await db.chayLo([{ sql: "UPDATE tai_nguyen SET ten = ?2, nhom = ?3, the = ?4, ti_le = ?5, cap_nhat_luc = datetime('now') WHERE ma = ?1", thamSo: [p[1], v.ten, v.nhom, JSON.stringify(v.the), v.tiLe] }, ghiNhatKy(ai.email, 'sua-tai-nguyen', p[1], v)]);
            return ok({ ma: p[1] });
          }
          if (m === 'POST' && p[2] === 'phien-ban') {
            const tep = await luuMoHinh(env.TEP, b.tep);
            const anh = b.anh ? await luuAnhXem(env.TEP, b.anh) : null;
            await db.chayLo([
              { sql: "UPDATE tai_nguyen SET tep = ?2, anh = COALESCE(?3, anh), tam_giac = ?4, kich_thuoc = ?5, nguon = COALESCE(?6, nguon), phien_ban = phien_ban + 1, cap_nhat_luc = datetime('now') WHERE ma = ?1", thamSo: [p[1], tep.khoa, anh, soTg, tep.co, nguon] },
              ghiNhatKy(ai.email, 'phien-ban-tai-nguyen', p[1], { tep: tep.khoa, phienBan: co.phienBan + 1 }),
            ]);
            return ok({ ma: p[1], tep: tep.khoa, phienBan: co.phienBan + 1 });
          }
          if ((m === 'DELETE' && p.length === 2) || (m === 'POST' && p[2] === 'hien')) {
            const an = m === 'DELETE' ? 1 : 0;
            await db.chayLo([{ sql: "UPDATE tai_nguyen SET an = ?2, cap_nhat_luc = datetime('now') WHERE ma = ?1", thamSo: [p[1], an] }, ghiNhatKy(ai.email, an ? 'an-tai-nguyen' : 'hien-tai-nguyen', p[1], undefined)]);
            return ok({ ma: p[1], an: an === 1 });
          }
        }
      } catch (e) { return loi(400, (e as Error).message); }
    }
    // ---- Đơn vị (+ nhân sự). Mọi SĐT / người nhập ở đây đều HIỆN CÔNG KHAI khi đơn vị đang hiện.
    if (p[0] === 'don-vi') {
      if (m === 'GET' && p.length === 1) {
        const dv = await db.tatCa<Record<string, unknown> & { ma: string }>('SELECT * FROM don_vi ORDER BY thu_tu, ten');
        const ns = await db.tatCa<{ dv: string; hoTen: string; chucVu: string | null; sdt: string | null }>('SELECT don_vi_ma AS dv, ho_ten AS hoTen, chuc_vu AS chucVu, sdt FROM nhan_su ORDER BY thu_tu, id');
        // ST7: SELECT * - cột thuoc_tinh chỉ có sau migration 0026 (Worker deploy trước migration vẫn đọc được).
        return ok(dv.map((d) => ({
          ma: d.ma, ten: d.ten, loai: d.loai, kieu: d.kieu, diaChi: d.dia_chi, gioLamViec: d.gio_lam_viec, viDo: d.vi_do, kinhDo: d.kinh_do, moTa: d.mo_ta, sdt: d.sdt,
          hienThi: d.hien_thi, thuTu: d.thu_tu, tenCong: d.ten_cong, logo: d.logo, capNhatLuc: d.cap_nhat_luc, thuocTinh: (() => { try { return JSON.parse(String(d.thuoc_tinh ?? '{}')); } catch { return {}; } })(),
          nhanSu: ns.filter((n) => n.dv === d.ma).map(({ dv: _b, ...n }) => n),
        })));
      }
      const c = can(SUA); if (c) return c;
      if (m === 'POST' && p.length === 1) {
        const d = await theoLuocDo('don-vi', await than()) as DonViGhi; const ma = maMoi('dvs');
        await db.chayLo([...lenhDonVi(ma, d, true), ghiNhatKy(ai.email, 'tao-don-vi', ma, { ...d, nhanSu: d.nhanSu.length })]);
        return ok({ ma }, 201);
      }
      if (p.length === 2 && (m === 'PUT' || m === 'DELETE')) {
        const [co] = await db.tatCa<{ ma: string }>('SELECT ma FROM don_vi WHERE ma = ?1', p[1]);
        if (!co) return loi(404, 'Không tìm thấy đơn vị.');
        if (m === 'DELETE') { await db.chayLo([{ sql: 'DELETE FROM nhan_su WHERE don_vi_ma = ?1', thamSo: [p[1]] }, { sql: 'DELETE FROM don_vi WHERE ma = ?1', thamSo: [p[1]] }, ghiNhatKy(ai.email, 'xoa-don-vi', p[1], undefined)]); return ok({ ma: p[1] }); }
        const d = await theoLuocDo('don-vi', await than()) as DonViGhi;
        await db.chayLo([...lenhDonVi(p[1], d, false), ghiNhatKy(ai.email, 'sua-don-vi', p[1], { ...d, nhanSu: d.nhanSu.length })]);
        return ok({ ma: p[1] });
      }
    }

    // ---- Kế hoạch B1: cấu hình bảo mật (thủy vân) + mã truy vết - `bao-mat.ts`.
    // Q1: thẻ Người chơi (danh sách / chi tiết / thao tác thiết bị, ai đang chơi).
    const nc = await xuLyNguoiChoiStudio(p, m, { db, email: ai.email, quanTri: giayChoPhep(vaiTro, QUAN_TRI), giamSat: giayChoPhep(vaiTro, GIAM_SAT), url, muoi: env.PHIEN_KHOA, phong: env.PHONG, ok, loi, ghiNhatKy, than });
    if (nc) return nc;
    // SEC3: cảnh báo (xác nhận) + trạng thái kênh Telegram / WAF (`canh-bao.ts`).
    const cb = await xuLyCanhBaoStudio(p, m, { db, email: ai.email, bayGio, url, anNinh, ok, loi, ghiNhatKy, than });
    if (cb) return cb;
    const an = await xuLyAnNinhQ2(p, m, { db, email: ai.email, quanTri: giayChoPhep(vaiTro, QUAN_TRI), giamSat: giayChoPhep(vaiTro, GIAM_SAT), url, bayGio, chuSoHuu: chu0, ok, loi, ghiNhatKy, than, anNinh, kiemToan, phienKhoa: env.PHIEN_KHOA });
    if (an) return an;
    // SEC4: xác minh chuỗi niêm phong kiểm toán + theo dõi sẵn sàng (`niem-phong.ts`) - TRƯỚC `kiem-toan` (tuyến con).
    const np = await xuLyNiemPhongStudio(p, m, { db, kho: env.TEP, anNinh, url, bayGio, ok, loi });
    if (np) return np;
    const kt = await xuLyKiemToan(p, m, { db, xem: anNinh.xem, quanTri: giayChoPhep(vaiTro, QUAN_TRI), url, ok, loi });
    if (kt) return kt;
    // Phase AN-A: chặn theo mã thiết bị (danh sách, chặn tay, mở khóa có lý do, ngưỡng tự động).
    const ctb = await xuLyChanTbStudio(p, m, { db, email: ai.email, quanTri: giayChoPhep(vaiTro, QUAN_TRI), bayGio, anNinh, kiemToan, ok, loi, ghiNhatKy, than });
    if (ctb) return ctb;
    // Phase AN-B: link ký (danh sách, thu hồi có lý do) + vé thao tác một lần.
    const lk = await xuLyLienKetStudio(p, m, { db, email: ai.email, quanTri: giayChoPhep(vaiTro, QUAN_TRI), bayGio, bi: (env as { MA_TB_KHOA?: string }).MA_TB_KHOA || env.PHIEN_KHOA || null, anNinh, kiemToan, ok, loi, ghiNhatKy, than });
    if (lk) return lk;
    // Phase SEC1: báo cáo CSP / Trusted Types (chỉ đọc).
    const bc = await xuLyBaoCaoCspStudio(p, m, { db, anNinh, ok, loi });
    if (bc) return bc;
    const bm = await xuLyBaoMatStudio(p, m, { ipQuanTri: ipCua(req), phienIat: ai.iat, bayGio, db, req, email: ai.email, quanTri: giayChoPhep(vaiTro, QUAN_TRI), giamSat: giayChoPhep(vaiTro, GIAM_SAT), ok, loi, ghiNhatKy, than, anNinh, kiemToan });
    if (bm) return bm;
    // Kế hoạch G2: đăng ký nhận tin phát hành (`dang-ky.ts`).
    const dk = await xuLyDangKyStudio(p, m, { db, email: ai.email, quanTri: giayChoPhep(vaiTro, QUAN_TRI), ok, loi, ghiNhatKy, than });
    if (dk) return dk;

    // ---- Nội dung trò chơi: câu nói CSKV, bảng câu mẫu
    if (p[0] === 'cau-hinh') {
      if (m === 'GET' && p.length === 1) {
        const ds = await db.tatCa<{ khoa: string; g: string }>("SELECT khoa, gia_tri AS g FROM cau_hinh WHERE khoa IN ('cskv', 'cau_mau')");
        const doc = (k: string): string[] => { try { const v = JSON.parse(ds.find((x) => x.khoa === k)?.g ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } };
        return ok({ cskv: doc('cskv'), cauMau: doc('cau_mau') });
      }
      if (m === 'PUT' && p.length === 2) {
        const c = can(SUA); if (c) return c;
        const khoa = trongDs(p[1], KHOA_CAU_HINH, 'Khóa cấu hình');
        const ds = docCau((await than()).giaTri);
        await db.chayLo([ds.length ? capCauHinh(khoa, JSON.stringify(ds)) : { sql: 'DELETE FROM cau_hinh WHERE khoa = ?1', thamSo: [khoa] }, ghiNhatKy(ai.email, 'sua-cau-hinh', khoa, { soCau: ds.length })]);
        return ok({ khoa, giaTri: ds });
      }
    }

    // ---- Sao lưu: xuất / khôi phục dữ liệu nội dung (không gồm gói thế giới - nó có lịch sử riêng ở mục Thế giới).
    if (p[0] === 'xuat' && p.length === 1 && m === 'GET') {
      const c = can(QUAN_TRI); if (c) return c;
      const dd = await db.tatCa<Record<string, unknown> & { hienThi: number }>('SELECT ma, ten, loai, vi_do AS viDo, kinh_do AS kinhDo, mo_ta AS moTa, lien_ket AS lienKet, hien_thi AS hienThi FROM dia_danh ORDER BY thu_tu, ten');
      const dv = await db.tatCa<Record<string, unknown> & { ma: string; hienThi: number }>('SELECT ma, ten, loai, kieu, dia_chi AS diaChi, gio_lam_viec AS gioLamViec, vi_do AS viDo, kinh_do AS kinhDo, mo_ta AS moTa, sdt, hien_thi AS hienThi, ten_cong AS tenCong, logo FROM don_vi ORDER BY thu_tu, ten');
      const ns = await db.tatCa<{ dv: string; hoTen: string; chucVu: string | null; sdt: string | null }>('SELECT don_vi_ma AS dv, ho_ten AS hoTen, chuc_vu AS chucVu, sdt FROM nhan_su ORDER BY thu_tu, id');
      const ch = await db.tatCa<{ khoa: string; g: string }>("SELECT khoa, gia_tri AS g FROM cau_hinh WHERE khoa IN ('cskv', 'cau_mau')");
      const cau = (k: string): string[] => { try { const v = JSON.parse(ch.find((x) => x.khoa === k)?.g ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
      return ok({
        phienBan: 1, nguon: 'studio3d', luc: new Date(bayGio).toISOString(),
        diaDanh: dd.map((x) => ({ ...x, hienThi: x.hienThi === 1 })),
        donVi: dv.map((x) => ({ ...x, hienThi: x.hienThi === 1, nhanSu: ns.filter((n) => n.dv === x.ma).map(({ dv: _b, ...n }) => n) })),
        cskv: cau('cskv'), cauMau: cau('cau_mau'),
      });
    }
    if (p[0] === 'nhap' && p.length === 1 && m === 'POST') {
      const c = can(QUAN_TRI); if (c) return c;
      const d = docTepNhap(await than());
      await db.chayLo(loNhap(d, ai.email));
      return ok({ diaDanh: d.diaDanh.length, donVi: d.donVi.length, cskv: d.cskv.length, cauMau: d.cauMau.length });
    }

    // ---- Gói thế giới (World Editor): xuất bản + quay lại bản cũ
    // ---- Gửi duyệt (đợt 9 Q9, Z9): Biên tập gửi bản nháp -> người có quyền Xuất bản duyệt (thành gói thế giới mới) / trả lại.
    if (p[0] === 'gui-duyet') {
      if (m === 'GET' && p.length === 1) {
        return ok(await db.tatCa("SELECT id, nguoi, ghi_chu AS ghiChu, gui_luc AS guiLuc, trang_thai AS trangThai, xu_ly_boi AS xuLyBoi, xu_ly_luc AS xuLyLuc, ly_do AS lyDo, goc, CASE WHEN trang_thai = 'cho' THEN noi_dung END AS noiDung FROM gui_duyet ORDER BY id DESC LIMIT 50"));
      }
      if (m === 'POST' && p.length === 1) {
        const c = can([...SUA, 'xuat-ban']); if (c) return c;
        const b = await than();
        const kq = diTruPatch(b.patch);
        if (!kq) return loi(400, 'Bản nháp không hợp lệ.');
        if (kq.hong) return loi(400, `Bản nháp có ${kq.hong} thao tác hỏng - sửa rồi gửi lại.`);
        const vg = kiemVung(kq.patch, await goiDangPhat(db)); if (vg) return loi(400, vg);
        const noiDung = JSON.stringify(kq.patch);
        if (noiDung.length > 2_000_000) return loi(413, 'Bản nháp quá 2 MB.');
        const ghiChu = chu(b.ghiChu, 300, true, 'Ghi chú gửi duyệt')!;
        const pv = await kiemPhamVi(db, ai.email, vaiTro.includes('quan-tri'), noiDung); if (pv) return pv;
        const goc = typeof b.goc === 'string' && /^[0-9a-f]{1,64}$/.test(b.goc) ? b.goc : null;
        // Mỗi người MỘT bản đang chờ: gửi lại thì bản cũ chuyển "rút".
        await db.chayLo([
          { sql: "UPDATE gui_duyet SET trang_thai = 'rut', xu_ly_boi = ?1, xu_ly_luc = datetime('now') WHERE nguoi = ?1 AND trang_thai = 'cho'", thamSo: [ai.email] },
          { sql: 'INSERT INTO gui_duyet (noi_dung, goc, nguoi, ghi_chu) VALUES (?1, ?2, ?3, ?4)', thamSo: [noiDung, goc, ai.email, ghiChu] },
          ghiNhatKy(ai.email, 'gui-duyet', null, { co: noiDung.length, ghiChu }),
        ]);
        return ok({}, 201);
      }
      if (m === 'POST' && p.length === 3 && (p[2] === 'duyet' || p[2] === 'tra-lai')) {
        const c = can(XUAT_BAN); if (c) return c;
        const id = Number(p[1]);
        const [g] = await db.tatCa<{ noiDung: string; nguoi: string; ghiChu: string }>("SELECT noi_dung AS noiDung, nguoi, ghi_chu AS ghiChu FROM gui_duyet WHERE id = ?1 AND trang_thai = 'cho'", id);
        if (!g) return loi(404, 'Không có bản chờ duyệt này (đã xử lý hoặc đã rút).');
        if (p[2] === 'tra-lai') {
          const lyDo = chu((await than()).lyDo, 300, true, 'Lý do trả lại')!;
          await db.chayLo([{ sql: "UPDATE gui_duyet SET trang_thai = 'tra-lai', xu_ly_boi = ?2, xu_ly_luc = datetime('now'), ly_do = ?3 WHERE id = ?1", thamSo: [id, ai.email, lyDo] }, ghiNhatKy(ai.email, 'tra-lai-gui-duyet', String(id), { lyDo })]);
          return ok({ id });
        }
        const bam = (await sha256(g.noiDung)).slice(0, 32);
        const xb = await lenhXuatBan(db, g.noiDung, bam, `${g.nguoi} (duyệt: ${ai.email})`, g.ghiChu);
        await db.chayLo([
          ...xb.lenh,
          { sql: "UPDATE gui_duyet SET trang_thai = 'da-duyet', xu_ly_boi = ?2, xu_ly_luc = datetime('now') WHERE id = ?1", thamSo: [id, ai.email] },
          ghiNhatKy(ai.email, 'duyet-xuat-ban', bam, { id, nguoi: g.nguoi, so: xb.so, soDoi: xb.soDoi }),
        ]);
        return ok({ bam, so: xb.so });
      }
    }

    if (p[0] === 'the-gioi') {
      // Đợt 9 Q18: mọi vai trò XEM lịch sử phiên bản (so sánh); xuất bản / khôi phục mới cần quyền.
      const c = m === 'GET' ? null : can(XUAT_BAN); if (c) return c;
      if (m === 'GET' && p.length === 1) return ok(await db.tatCa('SELECT bam, so, xuat_ban_luc AS luc, nguoi, ghi_chu AS ghiChu, moi_nhat AS moiNhat, length(noi_dung) AS co FROM goi_the_gioi ORDER BY COALESCE(so, 0) DESC, xuat_ban_luc DESC LIMIT 50'));
      if (m === 'POST' && p.length === 1) {
        const b = await than();
        const kq = diTruPatch(b.patch);
        if (!kq) return loi(400, 'Gói thế giới không hợp lệ (phiên bản lạ hoặc sai hình dạng).');
        if (kq.hong) return loi(400, `Gói có ${kq.hong} thao tác hỏng - sửa trong studio rồi xuất bản lại.`);
        const vg = kiemVung(kq.patch, await goiDangPhat(db)); if (vg) return loi(400, vg);
        const noiDung = JSON.stringify(kq.patch);
        if (noiDung.length > 2_000_000) return loi(413, 'Gói thế giới quá 2 MB.');
        const bam = (await sha256(noiDung)).slice(0, 32);
        const ghiChu = chu(b.ghiChu, 300, true, 'Ghi chú phiên bản');
        const [dang] = await db.tatCa<{ bam: string; nguoi: string; luc: string }>('SELECT bam, nguoi, xuat_ban_luc AS luc FROM goi_the_gioi WHERE moi_nhat = 1 LIMIT 1');
        const goc = typeof b.goc === 'string' && b.goc ? b.goc : null;
        if (dang && dang.bam !== goc && b.ghiDe !== true) {
          return new Response(JSON.stringify({ status: 'error', message: `${dang.nguoi} đã xuất bản lúc ${dang.luc} (UTC) sau khi bạn bắt đầu bản nháp - xuất bản bây giờ sẽ THAY bản đó. Tải bản đang phát hành vào nháp để gộp, hoặc xác nhận ghi đè.`, dangDung: dang }), { status: 409, headers: HDR });
        }
        const pv = await kiemPhamVi(db, ai.email, vaiTro.includes('quan-tri'), noiDung); if (pv) return pv;
        const xb = await lenhXuatBan(db, noiDung, bam, ai.email, ghiChu);
        await db.chayLo([...xb.lenh, ghiNhatKy(ai.email, 'xuat-ban-the-gioi', bam, { co: noiDung.length, ghiChu, so: xb.so, soDoi: xb.soDoi })]);
        return ok({ bam, so: xb.so }, 201);
      }
      if (m === 'GET' && p.length === 2) {
        const [g] = await db.tatCa<{ bam: string; noiDung: string; moiNhat: number }>('SELECT bam, noi_dung AS noiDung, moi_nhat AS moiNhat FROM goi_the_gioi WHERE bam = ?1', p[1]);
        if (!g) return loi(404, 'Không có gói này.');
        return ok({ bam: g.bam, moiNhat: g.moiNhat === 1, patch: JSON.parse(g.noiDung) });
      }
      if (m === 'POST' && p.length === 3 && p[2] === 'moi-nhat') {
        // Đợt 9 Q18 (RBAC): KHÔI PHỤC phiên bản cũ chỉ quản trị.
        const cq = can(QUAN_TRI); if (cq) return cq;
        const [co] = await db.tatCa<{ bam: string }>('SELECT bam FROM goi_the_gioi WHERE bam = ?1', p[1]);
        if (!co) return loi(404, 'Không có gói này.');
        await db.chayLo([
          { sql: 'UPDATE goi_the_gioi SET moi_nhat = 0 WHERE moi_nhat = 1', thamSo: [] },
          { sql: 'UPDATE goi_the_gioi SET moi_nhat = 1 WHERE bam = ?1', thamSo: [p[1]] },
          ghiNhatKy(ai.email, 'quay-lai-the-gioi', p[1], undefined),
        ]);
        return ok({ bam: p[1] });
      }
    }

    // ---- Giám sát: tố cáo, kháng nghị, khóa thiết bị
    // ---- Báo sai cảnh báo (đợt 8 P2): biên tập / giám sát xem, đánh dấu đã xử lý / bỏ qua kèm ghi chú.
    if (p[0] === 'bao-sai') {
      const c = can(XEM_BAO_SAI); if (c) return c;
      if (m === 'GET' && p.length === 1) {
        const loc = url.searchParams.get('trangThai');
        const tt = loc === 'cho' || loc === 'da-xu-ly' || loc === 'bo-qua' ? loc : null;
        return ok(await db.tatCa(`SELECT id, loai, ten_duong AS ten, ly_do AS lyDo, x, z, toc_do AS tocDo, gioi_han AS gioiHan, luc, trang_thai AS trangThai,
            ghi_chu AS ghiChu, nguoi_xu_ly AS nguoiXuLy, xu_ly_luc AS xuLyLuc FROM bao_sai ${tt ? 'WHERE trang_thai = ?1' : ''}
          ORDER BY (trang_thai = 'cho') DESC, luc DESC LIMIT 300`, ...(tt ? [tt] : [])));
      }
      if (m === 'PUT' && p.length === 2) {
        const b = await than();
        const tt = trongDs(b.trangThai, ['cho', 'da-xu-ly', 'bo-qua'] as const, 'Trạng thái');
        const ghiChu = b.ghiChu === undefined || b.ghiChu === null || b.ghiChu === '' ? null : chu(b.ghiChu, 500, false, 'Ghi chú');
        const id = Number(p[1]);
        const [co] = await db.tatCa<{ id: number }>('SELECT id FROM bao_sai WHERE id = ?1', id);
        if (!co) return loi(404, 'Không có báo sai này.');
        await db.chayLo([
          { sql: "UPDATE bao_sai SET trang_thai = ?2, ghi_chu = ?3, nguoi_xu_ly = ?4, xu_ly_luc = CASE WHEN ?2 = 'cho' THEN NULL ELSE datetime('now') END WHERE id = ?1", thamSo: [id, tt, ghiChu, tt === 'cho' ? null : ai.email] },
          ghiNhatKy(ai.email, 'xu-ly-bao-sai', String(id), { trangThai: tt, ghiChu }),
        ]);
        return ok({ id, trangThai: tt });
      }
    }

    // ---- Báo lỗi trò chơi (20/10/2026): quản trị / giám sát xem lỗi người chơi gặp, đánh dấu đã sửa / bỏ qua.
    if (p[0] === 'bao-loi') {
      const c = can(GIAM_SAT); if (c) return c;
      if (m === 'GET' && p.length === 1) {
        return ok(await db.tatCa(`SELECT khoa, loai, thong_diep AS thongDiep, ngan_xep AS nganXep, giai_doan AS giaiDoan, ban, trinh_duyet AS trinhDuyet,
            an_toan AS anToan, khong_chan AS khongChan, so_lan AS soLan, lan_dau AS lanDau, lan_cuoi AS lanCuoi, trang_thai AS trangThai
          FROM bao_loi ORDER BY (trang_thai = 'moi') DESC, lan_cuoi DESC LIMIT 200`));
      }
      if (m === 'PUT' && p.length === 2 && /^[0-9a-f]{32}$/.test(p[1])) {
        const b = await than();
        const tt = trongDs(b.trangThai, ['moi', 'da-sua', 'bo-qua'] as const, 'Trạng thái');
        const [co] = await db.tatCa<{ khoa: string }>('SELECT khoa FROM bao_loi WHERE khoa = ?1', p[1]);
        if (!co) return loi(404, 'Không có lỗi này.');
        await db.chayLo([
          { sql: 'UPDATE bao_loi SET trang_thai = ?2 WHERE khoa = ?1', thamSo: [p[1], tt] },
          ghiNhatKy(ai.email, 'xu-ly-bao-loi', p[1], { trangThai: tt }),
        ]);
        return ok({ khoa: p[1], trangThai: tt });
      }
    }

    if (['to-cao', 'khang-nghi', 'thiet-bi'].includes(p[0])) {
      const c = can(GIAM_SAT); if (c) return c;
      if (p[0] === 'to-cao' && m === 'GET') {
        return ok(await db.tatCa(`SELECT t.nguoi_bi AS thietBi, b.ten, COUNT(*) AS soLuot, COUNT(DISTINCT t.nguoi_to) AS soNguoi, MAX(t.luc) AS lanCuoi,
            group_concat(DISTINCT t.ly_do) AS lyDo, CASE WHEN b.bi_khoa_den > datetime('now') THEN b.bi_khoa_den END AS khoaDen, b.ly_do_khoa AS lyDoKhoa
          FROM to_cao t LEFT JOIN thiet_bi b ON b.id = t.nguoi_bi WHERE t.luc > datetime('now', '-30 days')
          GROUP BY t.nguoi_bi ORDER BY lanCuoi DESC LIMIT 200`));
      }
      if (p[0] === 'khang-nghi' && m === 'GET') {
        return ok(await db.tatCa(`SELECT k.id, k.thiet_bi_id AS thietBi, b.ten, k.noi_dung AS noiDung, k.luc, k.trang_thai AS trangThai,
            CASE WHEN b.bi_khoa_den > datetime('now') THEN b.bi_khoa_den END AS khoaDen, b.ly_do_khoa AS lyDoKhoa
          FROM khang_nghi k LEFT JOIN thiet_bi b ON b.id = k.thiet_bi_id ORDER BY (k.trang_thai = 'cho') DESC, k.luc DESC LIMIT 200`));
      }
      if (p[0] === 'khang-nghi' && m === 'PUT' && p.length === 2) {
        const tt = trongDs((await than()).trangThai, ['chap-nhan', 'bac'] as const, 'Trạng thái');
        const [k] = await db.tatCa<{ tb: string }>("SELECT thiet_bi_id AS tb FROM khang_nghi WHERE id = ?1 AND trang_thai = 'cho'", Number(p[1]));
        if (!k) return loi(404, 'Không có kháng nghị đang chờ này.');
        await db.chayLo([
          { sql: 'UPDATE khang_nghi SET trang_thai = ?2 WHERE id = ?1', thamSo: [Number(p[1]), tt] },
          ...(tt === 'chap-nhan' ? [{ sql: 'UPDATE thiet_bi SET bi_khoa_den = NULL, ly_do_khoa = NULL WHERE id = ?1', thamSo: [k.tb] }] : []),
          ghiNhatKy(ai.email, tt === 'chap-nhan' ? 'chap-nhan-khang-nghi' : 'bac-khang-nghi', k.tb, { khangNghi: Number(p[1]) }),
        ]);
        return ok({ id: Number(p[1]), trangThai: tt });
      }
      if (p[0] === 'thiet-bi' && m === 'PUT' && p.length === 3 && p[2] === 'khoa') {
        const b = await than();
        const gio = b.gio === 0 || b.gio === null ? 0 : Math.round(so(b.gio, 1, 24 * 365, 'Số giờ khóa'));
        const lyDo = gio ? chu(b.lyDo, 300, true, 'Lý do') : null;
        const [tb] = await db.tatCa<{ id: string }>('SELECT id FROM thiet_bi WHERE id = ?1', p[1]);
        if (!tb) return loi(404, 'Không có thiết bị này.');
        await db.chayLo([
          gio
            ? { sql: "UPDATE thiet_bi SET bi_khoa_den = datetime('now', ?2), ly_do_khoa = ?3 WHERE id = ?1", thamSo: [p[1], `+${gio} hours`, lyDo] }
            : { sql: 'UPDATE thiet_bi SET bi_khoa_den = NULL, ly_do_khoa = NULL WHERE id = ?1', thamSo: [p[1]] },
          ghiNhatKy(ai.email, gio ? 'khoa-thiet-bi' : 'mo-khoa-thiet-bi', p[1], gio ? { gio, lyDo } : undefined),
        ]);
        // Q1: khóa có hiệu lực NGAY ở phòng chơi (trước đây chỉ chặn lần xin vé sau) - người chơi thấy lý do khi trang xin vé lại.
        if (gio) await daKhoiPhong(env.PHONG, [p[1]], 'khoa');
        return ok({ id: p[1], gio });
      }
    }

    if (p[0] === 'nhat-ky' && m === 'GET' && p.length === 1) {
      // Đợt 9 Q18 (RBAC): quản trị / giám sát xem TẤT CẢ; vai trò khác chỉ nhật ký CỦA MÌNH.
      const tatCa = giayChoPhep(vaiTro, GIAM_SAT);
      const truoc = Number(url.searchParams.get('truoc'));
      return ok(await db.tatCa('SELECT id, luc, nguoi, hanh_dong AS hanhDong, doi_tuong AS doiTuong, chi_tiet AS chiTiet FROM nhat_ky WHERE (?1 = 0 OR id < ?1) AND (?2 = 1 OR nguoi = ?3) ORDER BY id DESC LIMIT 100', Number.isInteger(truoc) && truoc > 0 ? truoc : 0, tatCa ? 1 : 0, ai.email));
    }
    // ---- Đợt 9 Q18 (W4.5): NHẬT KÝ TỪNG ĐỐI TƯỢNG (ai, khi nào, đối tượng nào, trước / sau) - lọc theo mã đối tượng / phiên bản.
    if (p[0] === 'nhat-ky-doi-tuong' && m === 'GET' && p.length === 1) {
      const tatCa = giayChoPhep(vaiTro, GIAM_SAT);
      const ma = url.searchParams.get('ma') ?? ''; const bam = url.searchParams.get('bam') ?? '';
      const truoc = Number(url.searchParams.get('truoc'));
      return ok(await db.tatCa("SELECT id, bam, so, ma, loai, kieu, truoc, sau, nguoi, luc FROM nhat_ky_doi_tuong WHERE (?1 = '' OR ma = ?1) AND (?2 = '' OR bam = ?2) AND (?3 = 0 OR id < ?3) AND (?4 = 1 OR nguoi LIKE ?5) ORDER BY id DESC LIMIT 100", ma, bam, Number.isInteger(truoc) && truoc > 0 ? truoc : 0, tatCa ? 1 : 0, `${ai.email}%`));
    }
    // ---- Đợt 9 Q18 (RBAC theo khu vực): phạm vi của biên tập viên - đa giác hệ cảnh. Đọc: quản trị tất cả, người khác của mình.
    if (p[0] === 'pham-vi') {
      if (m === 'GET' && p.length === 1) {
        const ds = await db.tatCa<{ email: string; vong: string; ghiChu: string | null }>('SELECT email, vong, ghi_chu AS ghiChu FROM studio_pham_vi ORDER BY email');
        return ok(ds.filter((r) => vaiTro.includes('quan-tri') || r.email === ai.email).map((r) => ({ ...r, vong: JSON.parse(r.vong) })));
      }
      const c = can(QUAN_TRI); if (c) return c;
      if (p.length === 2 && (m === 'PUT' || m === 'DELETE')) {
        const email = p[1].toLowerCase();
        if (!/^[^\s@]+@[^\s@]+$/.test(email)) return loi(400, 'Email không hợp lệ.');
        if (m === 'DELETE') { await db.chayLo([{ sql: 'DELETE FROM studio_pham_vi WHERE email = ?1', thamSo: [email] }, ghiNhatKy(ai.email, 'bo-pham-vi', email, undefined)]); return ok({ email }); }
        const b = await than();
        if (!laVongPhamVi(b.vong)) return loi(400, 'Phạm vi phải là đa giác 3-500 đỉnh.');
        const ghiChu = chu(b.ghiChu, 200, false, 'Ghi chú');
        await db.chayLo([{ sql: "INSERT INTO studio_pham_vi (email, vong, ghi_chu, them_boi) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (email) DO UPDATE SET vong = ?2, ghi_chu = ?3, them_boi = ?4, them_luc = datetime('now')", thamSo: [email, JSON.stringify(b.vong), ghiChu, ai.email] }, ghiNhatKy(ai.email, 'dat-pham-vi', email, { soDinh: (b.vong as unknown[]).length })]);
        return ok({ email });
      }
    }
    // ---- Đợt 9 Q18 (W4.5 đồng bộ): HIỆN DIỆN + KHÓA MỀM - mỗi phiên studio báo 15 giây / lần đối tượng đang chọn; hết hạn sau 45 giây.
    if (p[0] === 'hien-dien' && m === 'POST' && p.length === 1) {
      const b = await than();
      const dangChon = typeof b.dangChon === 'string' && b.dangChon.length <= 200 ? b.dangChon : null;
      const x = typeof b.x === 'number' && Number.isFinite(b.x) ? b.x : null; const z = typeof b.z === 'number' && Number.isFinite(b.z) ? b.z : null;
      const giay = Math.floor(bayGio / 1000);
      await db.chayLo([
        { sql: 'DELETE FROM studio_hien_dien WHERE het_han < ?1', thamSo: [giay] },
        { sql: 'INSERT INTO studio_hien_dien (email, dang_chon, x, z, het_han) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (email) DO UPDATE SET dang_chon = ?2, x = ?3, z = ?4, het_han = ?5', thamSo: [ai.email, dangChon, x, z, giay + 45] },
      ]);
      return ok(await db.tatCa('SELECT email, dang_chon AS dangChon, x, z FROM studio_hien_dien WHERE email <> ?1 AND het_han >= ?2', ai.email, giay));
    }
    // ---- Đợt 9 Q18 (W7): SAO LƯU hằng ngày ở R2 (cron) - danh sách / tải / tạo ngay [quan-tri].
    if (p[0] === 'sao-luu') {
      const c = can(QUAN_TRI); if (c) return c;
      if (!env.TEP?.list) return loi(503, 'Máy chủ chưa nối kho tệp (R2).');
      if (m === 'GET' && p.length === 1) {
        // SEC4: kèm mã băm lúc ghi + lần KIỂM gần nhất (thiếu 0032 -> chỉ danh sách R2 như cũ).
        let bam: Array<{ khoa: string; bam: string; kiemLuc: string | null; kiemBoi: string | null; kiemKetQua: string | null }> = [];
        try { bam = await db.tatCa('SELECT khoa, bam, kiem_luc AS kiemLuc, kiem_boi AS kiemBoi, kiem_ket_qua AS kiemKetQua FROM sao_luu_bam'); } catch { /* thiếu 0032 */ }
        return ok((await env.TEP.list({ prefix: 'sao-luu/' })).objects.map((o) => { const b = bam.find((x) => x.khoa === o.key); return { khoa: o.key, co: o.size, bam: b?.bam ?? null, kiemLuc: b?.kiemLuc ?? null, kiemBoi: b?.kiemBoi ?? null, kiemKetQua: b?.kiemKetQua ?? null }; }).sort((a, b) => b.khoa.localeCompare(a.khoa)));
      }
      if (m === 'POST' && p.length === 3 && p[2] === 'kiem' && KHOA_SAO_LUU.test(p[1])) {
        const kq = await kiemSaoLuu(db, env.TEP, p[1], ai.email);
        if (!kq) return loi(404, 'Không có bản sao lưu này.');
        await db.chayLo([kiemToan('kiem-sao-luu', kq.khoa, null, { khop: kq.khop, loi: kq.loi.length, co: kq.co })]);
        return ok(kq);
      }
      if (m === 'GET' && p.length === 2 && KHOA_SAO_LUU.test(p[1])) { const o = await env.TEP.get(`sao-luu/${p[1]}.json`); if (!o) return loi(404, 'Không có bản sao lưu ngày này.'); return new Response(o.body, { headers: { ...HDR, 'content-disposition': `attachment; filename="sao-luu-${p[1]}.json"` } }); }
      if (m === 'POST' && p.length === 1) { const k = await saoLuu(db, env.TEP, bayGio, true); await db.chayLo([ghiNhatKy(ai.email, 'sao-luu', k, undefined)]); return ok({ khoa: k }, 201); }
    }

    if (p[0] === 'nguoi-dung') {
      const c = can(QUAN_TRI); if (c) return c;
      if (m === 'GET' && p.length === 1) {
        const ds = await db.tatCa<{ email: string; v: VaiTroStudio }>('SELECT email, vai_tro AS v FROM studio_vai_tro ORDER BY email, vai_tro');
        const gom = new Map<string, VaiTroStudio[]>();
        for (const r of ds) (gom.get(r.email) ?? gom.set(r.email, []).get(r.email)!).push(r.v);
        return ok({ chuSoHuu: chu0, nguoiDung: [...gom].map(([email, vt]) => ({ email, vaiTro: vt })) });
      }
      if (m === 'PUT' && p.length === 2) {
        const email = p[1].trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return loi(400, 'Email không hợp lệ.');
        const kq = kiemDauVao<{ vaiTro: VaiTroStudio[] }>(LD_VAI_TRO, await than());
        if (!kq.ok) return loi(400, 'Danh sách vai trò không hợp lệ.');
        const moi = [...new Set(kq.gt.vaiTro)];
        const cu = (await db.tatCa<{ v: string }>('SELECT vai_tro AS v FROM studio_vai_tro WHERE email = ?1 ORDER BY vai_tro', email)).map((r) => r.v);
        await db.chayLo([
          kiemToan('dat-vai-tro', email, { vaiTro: cu }, { vaiTro: moi }),
          { sql: 'DELETE FROM studio_vai_tro WHERE email = ?1', thamSo: [email] },
          ...moi.map((v): Lenh => ({ sql: 'INSERT INTO studio_vai_tro (email, vai_tro, them_boi) VALUES (?1, ?2, ?3)', thamSo: [email, v, ai.email] })),
          ghiNhatKy(ai.email, 'dat-vai-tro', email, { vaiTro: moi }),
        ]);
        return ok({ email, vaiTro: moi });
      }
    }
    return loi(404, 'Không có tuyến này.');
  } catch (e) {
    if (e instanceof LoiNhap || e instanceof LoiLuocDo) return loi(400, e.message);
    throw e;
  }
};
