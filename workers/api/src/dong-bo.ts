/**
 * ĐỒNG BỘ TỪ MÁY CHỦ UBND (đợt 4, Phase C2) - THUẦN. Cron của Worker kéo tuyến CÔNG KHAI cũ
 * `api.xanuicam.vn/api/ban-do-3d/public?kem=don-vi` và ghi D1, cho tới khi studio (C3) thành nơi sửa dữ liệu.
 *
 * Vì sao kéo tuyến công khai chứ không đọc thẳng CSDL ubnd: tuyến đó đã trả ĐÚNG bản chiếu công khai mà D1 cần (SĐT đơn vị chỉ khi
 * `hien_sdt`, nhân sự chỉ khi `hien_danh_ba` + `cong_khai` - lọc ở SQL phía ubnd), không cần mật khẩu CSDL production, và chạy lặp
 * được nên D1 không lệch dần trong lúc cán bộ còn sửa ở `quantri./cms/map-3d`.
 *
 * Ba luật an toàn:
 *  1. Phản hồi hỏng / sai hình dạng / KHÔNG có địa danh nào -> KHÔNG ghi gì (không bao giờ xoá trắng D1 vì máy chủ cũ trục trặc).
 *  2. `cau_hinh.dong_bo_tu_ubnd = '0'` -> dừng hẳn (studio C3 đặt lúc chuyển giao, để cron không ghi đè chỉnh sửa trong studio).
 *  3. Dữ liệu không đổi (so mã băm) -> không ghi (tiết kiệm hạn mức ghi D1 miễn phí).
 * Ghi trong MỘT lô (D1 batch = một giao dịch): xoá + chèn lại toàn bộ, kèm một dòng nhật ký chỉ-thêm.
 */
import type { DiaDanhCongKhai, DonViCongKhai } from './xu-ly';

export const NGUON_UBND = 'https://api.xanuicam.vn/api/ban-do-3d/public?kem=don-vi';

export interface Lenh { sql: string; thamSo: unknown[] }
export interface CsdlGhi {
  tatCa: <T = Record<string, unknown>>(sql: string, ...thamSo: unknown[]) => Promise<T[]>;
  /** Chạy nhiều lệnh trong MỘT giao dịch. */
  chayLo: (lenh: Lenh[]) => Promise<void>;
}

export interface DuLieuCongKhai { diaDanh: DiaDanhCongKhai[]; donVi: DonViCongKhai[]; cskv: string[] | null; cauMau: string[] | null }

const chu = (x: unknown, tran = 2000): string | null => (typeof x === 'string' && x.trim() ? x.trim().slice(0, tran) : null);
const so = (x: unknown, min: number, max: number): number | null => (typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max ? x : null);
const lienKet = (x: unknown): string | null => { const s = chu(x, 500); return s && /^https?:\/\/[^\s<>"']+$/i.test(s) ? s : null; };
const dsChu = (x: unknown): string[] | null => (Array.isArray(x) && x.length && x.every((v) => typeof v === 'string') ? (x as string[]) : null);

/** Đọc + kiểm phản hồi của máy chủ cũ. Hỏng / rỗng địa danh -> null (luật 1). Dòng hỏng lẻ bị bỏ, không làm hỏng cả lượt. */
export const docPhanHoiCu = (tho: unknown): DuLieuCongKhai | null => {
  const d = (tho as { data?: unknown } | null)?.data as Record<string, unknown> | undefined;
  if (!d || typeof d !== 'object' || !Array.isArray(d.diaDanh)) return null;
  const diaDanh: DiaDanhCongKhai[] = [];
  const daCo = new Set<string>();
  for (const x of d.diaDanh as Array<Record<string, unknown>>) {
    const ma = chu(x?.ma, 200); const ten = chu(x?.ten, 200); const loai = chu(x?.loai, 60);
    const viDo = so(x?.viDo, -90, 90); const kinhDo = so(x?.kinhDo, -180, 180);
    if (!ma || !ten || !loai || viDo === null || kinhDo === null || daCo.has(ma)) continue;
    daCo.add(ma);
    diaDanh.push({ ma, ten, loai, viDo, kinhDo, moTa: chu(x.moTa), lienKet: lienKet(x.lienKet) });
  }
  if (!diaDanh.length) return null;
  const donVi: DonViCongKhai[] = [];
  const dvCo = new Set<string>();
  for (const x of (Array.isArray(d.donVi) ? d.donVi : []) as Array<Record<string, unknown>>) {
    const ma = chu(x?.ma, 200); const ten = chu(x?.ten, 300);
    const viDo = so(x?.viDo, -90, 90); const kinhDo = so(x?.kinhDo, -180, 180);
    if (!ma || !ten || viDo === null || kinhDo === null || dvCo.has(ma)) continue;
    dvCo.add(ma);
    const nhanSu = (Array.isArray(x.nhanSu) ? x.nhanSu : [])
      .map((n: Record<string, unknown>) => ({ hoTen: chu(n?.hoTen, 200), chucVu: chu(n?.chucVu, 200), sdt: chu(n?.sdt, 40) }))
      .filter((n): n is { hoTen: string; chucVu: string | null; sdt: string | null } => Boolean(n.hoTen));
    donVi.push({ ma, ten, loai: chu(x.loai, 200), kieu: chu(x.kieu, 60), diaChi: chu(x.diaChi, 500), gioLamViec: chu(x.gioLamViec, 300), viDo, kinhDo, moTa: chu(x.moTa), sdt: chu(x.sdt, 40), nhanSu });
  }
  return { diaDanh, donVi, cskv: dsChu(d.cskv), cauMau: dsChu(d.cauMau) };
};

/** Mã băm ổn định của dữ liệu (FNV-1a 32 bit x2 trên JSON) - chỉ để biết "có đổi không" (luật 3), không dùng cho bảo mật. */
export const maBam = (d: DuLieuCongKhai): string => {
  const s = JSON.stringify(d);
  let a = 2166136261; let b = 5381;
  for (let i = 0; i < s.length; i += 1) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; }
  return `${(a >>> 0).toString(16)}${(b >>> 0).toString(16)}-${s.length}`;
};

const capCauHinh = (khoa: string, giaTri: string): Lenh => ({
  sql: "INSERT INTO cau_hinh (khoa, gia_tri, cap_nhat_luc) VALUES (?1, ?2, datetime('now')) ON CONFLICT (khoa) DO UPDATE SET gia_tri = excluded.gia_tri, cap_nhat_luc = excluded.cap_nhat_luc",
  thamSo: [khoa, giaTri],
});

/** Lô lệnh thay TOÀN BỘ dữ liệu công khai bằng `d`. Thứ tự trong mảng của máy chủ cũ = `thu_tu`. */
export const loGhi = (d: DuLieuCongKhai, bam: string): Lenh[] => {
  const lo: Lenh[] = [
    { sql: 'DELETE FROM nhan_su', thamSo: [] }, { sql: 'DELETE FROM don_vi', thamSo: [] }, { sql: 'DELETE FROM dia_danh', thamSo: [] },
  ];
  d.diaDanh.forEach((x, i) => lo.push({
    sql: 'INSERT INTO dia_danh (ma, ten, loai, vi_do, kinh_do, mo_ta, lien_ket, thu_tu) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)',
    thamSo: [x.ma, x.ten, x.loai, x.viDo, x.kinhDo, x.moTa, x.lienKet, i * 10],
  }));
  d.donVi.forEach((x, i) => {
    lo.push({
      sql: 'INSERT INTO don_vi (ma, ten, loai, kieu, dia_chi, gio_lam_viec, vi_do, kinh_do, mo_ta, sdt, thu_tu) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)',
      thamSo: [x.ma, x.ten, x.loai, x.kieu, x.diaChi, x.gioLamViec, x.viDo, x.kinhDo, x.moTa, x.sdt, i * 10],
    });
    x.nhanSu.forEach((n, k) => lo.push({ sql: 'INSERT INTO nhan_su (don_vi_ma, ho_ten, chuc_vu, sdt, thu_tu) VALUES (?1, ?2, ?3, ?4, ?5)', thamSo: [x.ma, n.hoTen, n.chucVu, n.sdt, k] }));
  });
  for (const [khoa, v] of [['cskv', d.cskv], ['cau_mau', d.cauMau]] as const) {
    lo.push(v ? capCauHinh(khoa, JSON.stringify(v)) : { sql: 'DELETE FROM cau_hinh WHERE khoa = ?1', thamSo: [khoa] });
  }
  lo.push(capCauHinh('dong_bo_bam', bam));
  lo.push({ sql: "INSERT INTO nhat_ky (nguoi, hanh_dong, doi_tuong, chi_tiet) VALUES ('cron', 'dong-bo-tu-ubnd', 'cong-khai', ?1)", thamSo: [JSON.stringify({ diaDanh: d.diaDanh.length, donVi: d.donVi.length, bam })] });
  return lo;
};

export type KetQuaDongBo = 'tat' | 'hong' | 'khong-doi' | 'da-ghi';

/** Một lượt đồng bộ. `layJson` tiêm vào (Worker: fetch; phép thử: giả). */
export const dongBo = async (db: CsdlGhi, layJson: () => Promise<unknown>): Promise<KetQuaDongBo> => {
  const ch = await db.tatCa<{ khoa: string; giaTri: string }>("SELECT khoa, gia_tri AS giaTri FROM cau_hinh WHERE khoa IN ('dong_bo_tu_ubnd', 'dong_bo_bam')");
  const lay = (k: string) => ch.find((x) => x.khoa === k)?.giaTri;
  if (lay('dong_bo_tu_ubnd') === '0') return 'tat';
  let d: DuLieuCongKhai | null = null;
  try { d = docPhanHoiCu(await layJson()); } catch { d = null; }
  if (!d) return 'hong';
  const bam = maBam(d);
  if (bam === lay('dong_bo_bam')) return 'khong-doi';
  await db.chayLo(loGhi(d, bam));
  return 'da-ghi';
};
