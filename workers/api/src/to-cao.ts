/**
 * TỐ CÁO + TẠM KHOÁ + KHÁNG NGHỊ (đợt 4, Phase G3).
 *   GET  /api/ve-phong              -> { ve } (thiết bị đang bị khóa: 403 + lý do, hạn)
 *   POST /api/to-cao   {ma, lyDo}   -> ghi tố cáo (một người tố một người tối đa một lần / ngày); >= NGUONG_KHOA người KHÁC NHAU trong
 *                                      24 giờ thì tạm khóa 24 giờ (`thiet_bi.bi_khoa_den`, `ly_do_khoa`)
 *   POST /api/khang-nghi {noiDung}  -> người bị khóa gửi giải trình (người duyệt xử lý ở studio - C3)
 * Mọi tuyến ghi đã qua giới hạn tần suất (G2) + kiểm Origin.
 */
import type { CsdlGhi } from './csdl';
import { NGUON_DUOC, docCookie, type MoiTruong } from './danh-tinh';
import { docMaToCao, taoVe } from './ve-phong';
import { docTruyCap, lenhTruyCap } from './truy-cap';

export const LY_DO_TO_CAO: Record<string, string> = { 'ten-xau': 'Tên không phù hợp', spam: 'Spam câu chào', 'quay-roi': 'Quấy rối / chặn đường người khác', khac: 'Khác' };
export const NGUONG_KHOA = 3;
const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(status < 400 ? { status: 'success', data: b } : { status: 'error', ...(typeof b === 'string' ? { message: b } : b as object) }), { status, headers: HDR });

export const xuLyToCao = async (req: Request, db: CsdlGhi, env: MoiTruong, bayGio = Date.now()): Promise<Response | null> => {
  const p = new URL(req.url).pathname;
  if (!['/api/ve-phong', '/api/to-cao', '/api/khang-nghi'].includes(p)) return null;
  if (!env.PHIEN_KHOA) return json('Máy chủ chưa cấu hình phiên.', 503);
  if (req.method !== 'GET' && !NGUON_DUOC.some((r) => r.test(req.headers.get('origin') ?? ''))) return json('Nguồn gọi không hợp lệ.', 403);
  const tb = await docCookie(req.headers.get('cookie'), env.PHIEN_KHOA);
  if (!tb) return json('Chưa có thiết bị - tải lại trang.', 401);
  const [tt] = await db.tatCa<{ khoa: string | null; lyDo: string | null }>('SELECT bi_khoa_den AS khoa, ly_do_khoa AS lyDo FROM thiet_bi WHERE id = ?1 AND xoa_luc IS NULL', tb);
  if (!tt) return json('Thiết bị không tồn tại.', 401);
  const dangKhoa = Boolean(tt.khoa && tt.khoa > new Date(bayGio).toISOString().replace('T', ' ').slice(0, 19));

  if (p === '/api/ve-phong' && req.method === 'GET') {
    if (dangKhoa) return json({ message: 'Thiết bị đang bị tạm khóa phòng chơi nhiều người.', khoa: { den: tt.khoa, lyDo: tt.lyDo } }, 403);
    // Q1: nối phòng chơi cũng là một lần truy cập (người chơi đổi mạng giữa chừng: Wi-Fi -> 4G).
    await db.chayLo(lenhTruyCap(tb, await docTruyCap(req, env.PHIEN_KHOA), bayGio));
    return json({ ve: await taoVe(env.PHIEN_KHOA, tb, bayGio) });
  }
  if (p === '/api/to-cao' && req.method === 'POST') {
    let tho: { ma?: unknown; lyDo?: unknown } = {};
    try { tho = await req.json(); } catch { /* rỗng */ }
    const lyDo = typeof tho.lyDo === 'string' && tho.lyDo in LY_DO_TO_CAO ? tho.lyDo : null;
    const bi = await docMaToCao(env.PHIEN_KHOA, tho.ma, bayGio);
    if (!lyDo || !bi) return json('Tố cáo không hợp lệ (mã hết hạn hoặc lý do lạ).', 400);
    if (bi === tb) return json('Không tự tố cáo chính mình.', 400);
    const ngay = new Date(bayGio + 7 * 3600_000).toISOString().slice(0, 10);
    await db.chayLo([{ sql: 'INSERT OR IGNORE INTO to_cao (nguoi_to, nguoi_bi, ly_do, ngay) VALUES (?1, ?2, ?3, ?4)', thamSo: [tb, bi, lyDo, ngay] }]);
    const [n] = await db.tatCa<{ n: number }>("SELECT COUNT(DISTINCT nguoi_to) AS n FROM to_cao WHERE nguoi_bi = ?1 AND luc > datetime('now', '-24 hours')", bi);
    if ((n?.n ?? 0) >= NGUONG_KHOA) {
      await db.chayLo([{ sql: "UPDATE thiet_bi SET bi_khoa_den = datetime('now', '+24 hours'), ly_do_khoa = ?2 WHERE id = ?1 AND (bi_khoa_den IS NULL OR bi_khoa_den < datetime('now'))", thamSo: [bi, `Bị ${n.n} người chơi tố cáo trong 24 giờ`] }]);
    }
    return json({ ok: true });
  }
  if (p === '/api/khang-nghi' && req.method === 'POST') {
    let tho: { noiDung?: unknown } = {};
    try { tho = await req.json(); } catch { /* rỗng */ }
    const nd = typeof tho.noiDung === 'string' ? tho.noiDung.trim().slice(0, 500) : '';
    if (nd.length < 10) return json('Hãy viết ít nhất 10 chữ.', 400);
    if (!dangKhoa) return json('Thiết bị không bị khóa.', 400);
    await db.chayLo([{ sql: 'INSERT INTO khang_nghi (thiet_bi_id, noi_dung) VALUES (?1, ?2)', thamSo: [tb, nd] }]);
    return json({ ok: true });
  }
  return json('Phương thức không hợp lệ.', 405);
};
