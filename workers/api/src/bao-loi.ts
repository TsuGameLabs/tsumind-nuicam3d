/**
 * BÁO LỖI TRÒ CHƠI (20/10/2026 - sau lỗi production "Maximum call stack size exceeded" lúc khởi động). Trang gửi báo cáo khi khởi
 * động hỏng / lớp tùy chọn hỏng / lỗi chưa bắt (`src/loi/bao-loi.ts` dựng + kiểm, dùng chung):
 *   POST /api/bao-loi { loai, thongDiep, nganXep, giaiDoan, ban, trinhDuyet, anToan, khongChan } -> 202
 * Gom theo khóa SHA-256 (một lỗi một dòng + số lần). Tuyến công khai: kiểm Origin + giới hạn tần suất theo IP đã băm (`gioi-han.ts`);
 * TRẦN TỔNG `TRAN_DONG` dòng - đầy thì chỉ tăng đếm của lỗi đã có (không ai làm phình D1 được). Không lưu IP / cookie.
 */
import type { CsdlGhi } from './csdl';
import { NGUON_DUOC } from './danh-tinh';
import { chuoiKhoaLoi, docBaoLoi } from '../../../src/loi/bao-loi';

export const TRAN_DONG = 2000;
const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(status < 400 ? { status: 'success', data: b } : { status: 'error', message: b }), { status, headers: HDR });

export const bamKhoaLoi = async (s: string): Promise<string> => {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b).slice(0, 16), (x) => x.toString(16).padStart(2, '0')).join('');
};

export const xuLyBaoLoi = async (req: Request, db: CsdlGhi): Promise<Response | null> => {
  if (new URL(req.url).pathname !== '/api/bao-loi') return null;
  if (req.method !== 'POST') return json('Phương thức không hợp lệ.', 405);
  if (!NGUON_DUOC.some((r) => r.test(req.headers.get('origin') ?? ''))) return json('Nguồn gọi không hợp lệ.', 403);
  let tho: unknown = null;
  try { const t = await req.text(); if (t.length <= 16_384) tho = JSON.parse(t); } catch { /* rỗng */ }
  const b = docBaoLoi(tho);
  if (typeof b === 'string') return json(b, 400);
  const khoa = await bamKhoaLoi(chuoiKhoaLoi(b));
  const [da] = await db.tatCa<{ so_lan: number }>(
    "UPDATE bao_loi SET so_lan = so_lan + 1, lan_cuoi = datetime('now'), trinh_duyet = ?2, trang_thai = CASE WHEN trang_thai = 'da-sua' THEN 'moi' ELSE trang_thai END WHERE khoa = ?1 RETURNING so_lan",
    khoa, b.trinhDuyet,
  );
  if (da) return json({ khoa, soLan: da.so_lan }, 202);
  const [dem] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM bao_loi');
  if ((dem?.n ?? 0) >= TRAN_DONG) return json({ khoa, boQua: true }, 202);
  await db.tatCa(
    `INSERT INTO bao_loi (khoa, loai, thong_diep, ngan_xep, giai_doan, ban, trinh_duyet, an_toan, khong_chan) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
      ON CONFLICT (khoa) DO UPDATE SET so_lan = so_lan + 1, lan_cuoi = datetime('now')`,
    khoa, b.loai, b.thongDiep, b.nganXep, b.giaiDoan, b.ban, b.trinhDuyet, b.anToan ? 1 : 0, b.khongChan ? 1 : 0,
  );
  return json({ khoa, soLan: 1 }, 202);
};

/** Cron: bỏ lỗi đã xử lý / không lặp lại sau 30 ngày. */
export const donBaoLoi = (db: CsdlGhi) => db.chayLo([{ sql: "DELETE FROM bao_loi WHERE lan_cuoi < datetime('now', '-30 days')", thamSo: [] }]);
