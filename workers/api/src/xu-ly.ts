/**
 * MÁY CHỦ RIÊNG CỦA TRÒ CHƠI 3D (đợt 4, Phase C1) - phần xử lý THUẦN (không phụ thuộc runtime Workers: CSDL tiêm vào), để
 * vitest ở gốc repo kiểm được. `index.ts` chỉ nối D1 vào đây.
 *
 * Tuyến:
 *   GET /api/ban-do-3d/public              -> { status, data: DiaDanh[] }                      (hợp đồng CŨ, bản trang trong bộ đệm)
 *   GET /api/ban-do-3d/public?kem=don-vi   -> { status, data: { diaDanh, donVi, cskv?, cauMau? } }
 *   GET /api/suc-khoe                      -> { status, data: { ok, luocDo } }
 *   GET /api/the-gioi                      -> { status, data: { bam, patch } } gói WorldPatch mới nhất (đợt 4 D1); chưa có -> 404
 * Hình dạng y hệt `GET api.xanuicam.vn/api/ban-do-3d/public` (backend/src/modules/banDo3d ở repo ubnd) - trò chơi không phải đổi gì.
 *
 * D1 CHỈ chứa BẢN CÔNG KHAI: lúc chép (Phase C2) SĐT đơn vị chỉ đi theo khi `hien_sdt` bật, nhân sự chỉ đi theo khi `hien_danh_ba`
 * bật VÀ người đó `cong_khai`. Không có gì riêng tư trong CSDL này để lọc nhầm.
 *
 * Chưa có dữ liệu (C2 chưa chạy) -> 503 + `x-nguon: trong`: Pages Function hiểu là "lùi về máy chủ cũ", KHÔNG trả danh sách rỗng
 * (rỗng thì trò chơi lùi về `poi.json` tạm - đúng nhưng kém hơn dữ liệu thật đang có ở máy chủ cũ).
 */

export interface CsdlDoc {
  /** Chạy một câu SELECT có tham số (`?1`, `?2`...), trả mọi dòng. */
  tatCa: <T = Record<string, unknown>>(sql: string, ...thamSo: unknown[]) => Promise<T[]>;
}

export const PHIEN_BAN_LUOC_DO = 2;

export interface DiaDanhCongKhai { ma: string; ten: string; loai: string; viDo: number; kinhDo: number; moTa: string | null; lienKet: string | null }
export interface NhanSuCongKhai { hoTen: string; chucVu: string | null; sdt: string | null }
export interface DonViCongKhai {
  ma: string; ten: string; loai: string | null; kieu: string | null; diaChi: string | null; gioLamViec: string | null;
  viDo: number; kinhDo: number; moTa: string | null; sdt: string | null; nhanSu: NhanSuCongKhai[];
}

const HEADER_CHUNG = { 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff' };
const json = (body: unknown, status = 200, them: Record<string, string> = {}): Response => new Response(JSON.stringify(body), { status, headers: { ...HEADER_CHUNG, ...them } });
const loi = (status: number, message: string, them: Record<string, string> = {}): Response => json({ status: 'error', message }, status, them);

export const docDiaDanh = (db: CsdlDoc): Promise<DiaDanhCongKhai[]> =>
  db.tatCa<DiaDanhCongKhai>(
    'SELECT ma, ten, loai, vi_do AS viDo, kinh_do AS kinhDo, mo_ta AS moTa, lien_ket AS lienKet FROM dia_danh WHERE hien_thi = 1 ORDER BY thu_tu, ten',
  );

export const docDonVi = async (db: CsdlDoc): Promise<DonViCongKhai[]> => {
  const dv = await db.tatCa<Omit<DonViCongKhai, 'nhanSu'>>(
    `SELECT ma, ten, loai, kieu, dia_chi AS diaChi, gio_lam_viec AS gioLamViec, vi_do AS viDo, kinh_do AS kinhDo, mo_ta AS moTa, sdt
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
  if (url.pathname !== '/api/ban-do-3d/public') return loi(404, 'Không tìm thấy.');
  if (!db) return loi(503, 'Chưa nối CSDL.', { 'x-nguon': 'trong' });
  const diaDanh = await docDiaDanh(db);
  if (!diaDanh.length) return loi(503, 'Chưa có dữ liệu.', { 'x-nguon': 'trong', 'cache-control': 'no-store' });
  const cache = { 'cache-control': 'public, max-age=60, s-maxage=300', 'x-nguon': 'd1' };
  if (url.searchParams.get('kem') !== 'don-vi') return json({ status: 'success', data: diaDanh }, 200, cache);
  const [donVi, ch] = await Promise.all([docDonVi(db), docCauHinh(db)]);
  return json({ status: 'success', data: { diaDanh, donVi, ...ch } }, 200, cache);
};
