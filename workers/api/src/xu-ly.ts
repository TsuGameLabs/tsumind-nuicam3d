/**
 * MÁY CHỦ RIÊNG CỦA TRÒ CHƠI 3D (đợt 4, Phase C1) - phần xử lý THUẦN (không phụ thuộc runtime Workers: CSDL tiêm vào), để
 * vitest ở gốc repo kiểm được. `index.ts` chỉ nối D1 vào đây.
 *
 * Tuyến:
 *   GET /api/ban-do-3d/public              -> { status, data: DiaDanh[] }                      (hợp đồng CŨ, bản trang trong bộ đệm)
 *   GET /api/ban-do-3d/public?kem=don-vi   -> { status, data: { diaDanh, donVi, cskv?, cauMau? } }
 *   GET /api/suc-khoe                      -> { status, data: { ok, luocDo } }
 *   GET /api/tai-nguyen                    -> danh mục mô hình người dùng nhập (đợt 9 Q12)
 *   GET /api/the-gioi                      -> { status, data: { bam, patch } } gói WorldPatch mới nhất (đợt 4 D1); chưa có -> 404
 *   GET /api/gia-dich-vu                   -> { status, data: GoiDichVu } giá ĐANG HIỆU LỰC + nhân sự dịch vụ (ST8, cache 5 phút)
 * Tên tuyến `/api/ban-do-3d/public` giữ từ thời dữ liệu nằm ở hệ thống nguồn cũ (bản trang cũ trong bộ đệm ngoại tuyến vẫn gọi nó).
 * Từ 17/10/2026 (phase C4) D1 là nguồn DUY NHẤT, sửa ở studio; không còn máy chủ nào khác để lùi về.
 *
 * D1 chỉ chứa BẢN CÔNG KHAI: SĐT / nhân sự nhập ở studio là để hiện công khai (studio cảnh báo ngay trên form).
 * Dòng `hien_thi = 0` không bao giờ ra tuyến này.
 *
 * Chưa có dữ liệu -> 503 + `x-nguon: trong` (không trả danh sách rỗng): trò chơi lùi về `poi.json` trong gói của nó.
 */

import { danhMucCongKhai } from './luoc-do';
import { goiDichVuCongKhai } from './dich-vu';

export interface CsdlDoc {
  /** Chạy một câu SELECT có tham số (`?1`, `?2`...), trả mọi dòng. */
  tatCa: <T = Record<string, unknown>>(sql: string, ...thamSo: unknown[]) => Promise<T[]>;
}

export const PHIEN_BAN_LUOC_DO = 2;

export interface DiaDanhCongKhai { ma: string; ten: string; loai: string; viDo: number; kinhDo: number; moTa: string | null; lienKet: string | null; anh?: string | null; nhan?: string[] }
export interface NhanSuCongKhai { hoTen: string; chucVu: string | null; sdt: string | null }
export interface DonViCongKhai {
  ma: string; ten: string; loai: string | null; kieu: string | null; diaChi: string | null; gioLamViec: string | null;
  viDo: number; kinhDo: number; moTa: string | null; sdt: string | null; tenCong?: string | null; logo?: string | null; nhanSu: NhanSuCongKhai[];
}

const HEADER_CHUNG = { 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff' };
const json = (body: unknown, status = 200, them: Record<string, string> = {}): Response => new Response(JSON.stringify(body), { status, headers: { ...HEADER_CHUNG, ...them } });
const loi = (status: number, message: string, them: Record<string, string> = {}): Response => json({ status: 'error', message }, status, them);

export const docDiaDanh = async (db: CsdlDoc): Promise<DiaDanhCongKhai[]> =>
  (await db.tatCa<Omit<DiaDanhCongKhai, 'nhan'> & { nhan: string | null }>(
    // Đợt 9 Q17: "vị trí camera" chỉ dùng trong studio - không ra trò chơi; ảnh + nhãn đi kèm để hộp "Xem chi tiết" hiện.
    "SELECT ma, ten, loai, vi_do AS viDo, kinh_do AS kinhDo, mo_ta AS moTa, lien_ket AS lienKet, anh, nhan FROM dia_danh WHERE hien_thi = 1 AND loai <> 'vi-tri-camera' ORDER BY thu_tu, ten",
  )).map((r) => (r.nhan === undefined ? r as unknown as DiaDanhCongKhai : { ...r, nhan: (() => { try { const v = JSON.parse(r.nhan ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } })() }));

export const docDonVi = async (db: CsdlDoc): Promise<DonViCongKhai[]> => {
  const dv = await db.tatCa<Omit<DonViCongKhai, 'nhanSu'>>(
    `SELECT ma, ten, loai, kieu, dia_chi AS diaChi, gio_lam_viec AS gioLamViec, vi_do AS viDo, kinh_do AS kinhDo, mo_ta AS moTa, sdt, ten_cong AS tenCong, logo
       FROM don_vi WHERE hien_thi = 1 ORDER BY thu_tu, ten`,
  );
  const ns = await db.tatCa<NhanSuCongKhai & { donVi: string }>('SELECT don_vi_ma AS donVi, ho_ten AS hoTen, chuc_vu AS chucVu, sdt FROM nhan_su ORDER BY thu_tu, id');
  const theoDv = new Map<string, NhanSuCongKhai[]>();
  for (const { donVi, ...n } of ns) (theoDv.get(donVi) ?? theoDv.set(donVi, []).get(donVi)!).push(n);
  return dv.map((d) => ({ ...d, nhanSu: theoDv.get(d.ma) ?? [] }));
};

/** Câu CSKV / câu mẫu: chỉ trả khi đã cấu hình VÀ là mảng chuỗi (dữ liệu hỏng thì coi như chưa cấu hình). */
export const docCauHinh = async (db: CsdlDoc): Promise<{ cskv?: string[]; cauMau?: string[] }> => {
  const ds = await db.tatCa<{ khoa: string; giaTri: string }>("SELECT khoa, gia_tri AS giaTri FROM cau_hinh WHERE khoa IN ('cskv', 'cau_mau')");
  const ra: { cskv?: string[]; cauMau?: string[] } = {};
  for (const { khoa, giaTri } of ds) {
    let v: unknown;
    try { v = JSON.parse(giaTri); } catch { continue; }
    if (!Array.isArray(v) || !v.length || !v.every((x) => typeof x === 'string')) continue;
    if (khoa === 'cskv') ra.cskv = v; else ra.cauMau = v;
  }
  return ra;
};

export const xuLy = async (req: Request, db: CsdlDoc | null): Promise<Response> => {
  const url = new URL(req.url);
  if (req.method !== 'GET') return loi(405, 'Chỉ nhận GET.', { allow: 'GET' });
  if (url.pathname === '/api/suc-khoe') {
    if (!db) return loi(503, 'Chưa nối CSDL.');
    const [{ n }] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM dia_danh');
    return json({ status: 'success', data: { ok: true, luocDo: PHIEN_BAN_LUOC_DO, diaDanh: n } }, 200, { 'cache-control': 'no-store' });
  }
  if (url.pathname === '/api/the-gioi') {
    if (!db) return loi(503, 'Chưa nối CSDL.');
    const [g] = await db.tatCa<{ bam: string; noiDung: string }>('SELECT bam, noi_dung AS noiDung FROM goi_the_gioi WHERE moi_nhat = 1 LIMIT 1');
    if (!g) return loi(404, 'Chưa có gói thế giới.', { 'cache-control': 'public, max-age=60' });
    // Gói đã kiểm lúc xuất bản; trò chơi vẫn kiểm lại (`diTruPatch`). Mã băm trong ETag để trình duyệt hỏi lại rẻ.
    return new Response(`{"status":"success","data":{"bam":${JSON.stringify(g.bam)},"patch":${g.noiDung}}}`, { status: 200, headers: { ...HEADER_CHUNG, 'cache-control': 'public, max-age=60, s-maxage=300', etag: `"${g.bam}"`, 'x-nguon': 'd1' } });
  }
  // Đợt 9 Q12: danh mục tài nguyên người dùng nhập (đang hiện) - trò chơi tra mã `tn-...` của mô hình đặt thêm ra tệp R2.
  if (url.pathname === '/api/tai-nguyen') {
    if (!db) return loi(503, 'Chưa nối CSDL.');
    const ds = await db.tatCa<{ ma: string; ten: string; nhom: string; the: string; tep: string; anh: string | null; tiLe: number; tamGiac: number }>('SELECT ma, ten, nhom, the, tep, anh, ti_le AS tiLe, tam_giac AS tamGiac FROM tai_nguyen WHERE an = 0 ORDER BY nhom, ten');
    return json({ status: 'success', data: ds.map((r) => ({ ...r, the: JSON.parse(r.the) as string[] })) }, 200, { 'cache-control': 'public, max-age=60, s-maxage=120', 'x-nguon': 'd1' });
  }
  // ST8: giá dịch vụ đang hiệu lực (ngày Việt Nam) + số nhân sự dịch vụ - công khai, không chữ ký (CDN giữ 5 phút cho mọi người).
  if (url.pathname === '/api/gia-dich-vu') {
    if (!db) return loi(503, 'Chưa nối CSDL.');
    return json({ status: 'success', data: await goiDichVuCongKhai(db, Date.now()) }, 200, { 'cache-control': 'public, max-age=300, s-maxage=300', 'x-nguon': 'd1' });
  }
  if (url.pathname !== '/api/ban-do-3d/public') return loi(404, 'Không tìm thấy.');
  if (!db) return loi(503, 'Chưa nối CSDL.', { 'x-nguon': 'trong' });
  const diaDanh = await docDiaDanh(db);
  if (!diaDanh.length) return loi(503, 'Chưa có dữ liệu.', { 'x-nguon': 'trong', 'cache-control': 'no-store' });
  const cache = { 'cache-control': 'public, max-age=60, s-maxage=300', 'x-nguon': 'd1' };
  if (url.searchParams.get('kem') !== 'don-vi') return json({ status: 'success', data: diaDanh }, 200, cache);
  // ST7: nhãn danh mục (loại địa danh, kiểu công trình, bộ quản trị thêm) - trò chơi hiện nhãn quản trị đặt, mã lạ rơi về mặc định.
  const [donVi, ch, danhMuc] = await Promise.all([docDonVi(db), docCauHinh(db), danhMucCongKhai(db)]);
  return json({ status: 'success', data: { diaDanh, donVi, ...ch, danhMuc } }, 200, cache);
};
