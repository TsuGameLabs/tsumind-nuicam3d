/**
 * BÁO SAI CẢNH BÁO (đợt 8 P2, Y15). Người chơi bấm "Báo sai" trên thẻ nhắc vi phạm (lên vỉa hè, quá tốc độ, ngược chiều) -> nhập
 * lý do -> ghi D1 (`bao_sai`, migration 0009); biên tập viên xem và đánh dấu đã xử lý ở studio (`/api/studio/bao-sai`).
 *   POST /api/bao-sai { loai, ten?, lyDo, x, z, tocDo?, gioiHan? } -> { id }
 * Tuyến công khai: kiểm Origin + giới hạn tần suất (`gioi-han.ts`, theo IP đã băm và thiết bị); cookie thiết bị KHÔNG bắt buộc.
 */
import type { CsdlGhi } from './csdl';
import { NGUON_DUOC, docCookie, type MoiTruong } from './danh-tinh';

export const LOAI_BAO_SAI = ['leo-via-he', 'qua-toc-do', 'nguoc-chieu', 'khac'] as const;
const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(status < 400 ? { status: 'success', data: b } : { status: 'error', message: b }), { status, headers: HDR });

export interface BaoSai { loai: string; ten: string | null; lyDo: string; x: number; z: number; tocDo: number | null; gioiHan: number | null }

/** Kiểm thân yêu cầu; `string` = thông báo lỗi. */
export const docBaoSai = (b: Record<string, unknown>): BaoSai | string => {
  const loai = typeof b.loai === 'string' && (LOAI_BAO_SAI as readonly string[]).includes(b.loai) ? b.loai : null;
  if (!loai) return 'Loại cảnh báo không hợp lệ.';
  const lyDo = typeof b.lyDo === 'string' ? b.lyDo.replace(/\s+/g, ' ').trim().slice(0, 500) : '';
  if (lyDo.length < 5) return 'Hãy viết lý do ít nhất 5 chữ.';
  const so = (v: unknown, tran: number) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= tran ? v : null);
  const x = so(b.x, 1e5); const z = so(b.z, 1e5);
  if (x === null || z === null) return 'Tọa độ không hợp lệ.';
  const tocDo = so(b.tocDo, 1000); const gioiHan = so(b.gioiHan, 1000);
  const ten = typeof b.ten === 'string' && b.ten.trim() ? b.ten.trim().slice(0, 120) : null;
  return { loai, ten, lyDo, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, tocDo: tocDo === null ? null : Math.round(tocDo), gioiHan: gioiHan === null ? null : Math.round(gioiHan) };
};

export const xuLyBaoSai = async (req: Request, db: CsdlGhi, env: MoiTruong): Promise<Response | null> => {
  if (new URL(req.url).pathname !== '/api/bao-sai') return null;
  if (req.method !== 'POST') return json('Phương thức không hợp lệ.', 405);
  if (!NGUON_DUOC.some((r) => r.test(req.headers.get('origin') ?? ''))) return json('Nguồn gọi không hợp lệ.', 403);
  let tho: Record<string, unknown> = {};
  try { const v = await req.json(); if (v && typeof v === 'object') tho = v as Record<string, unknown>; } catch { /* rỗng */ }
  const d = docBaoSai(tho);
  if (typeof d === 'string') return json(d, 400);
  const tb = env.PHIEN_KHOA ? await docCookie(req.headers.get('cookie'), env.PHIEN_KHOA) : null;
  const [r] = await db.tatCa<{ id: number }>(
    'INSERT INTO bao_sai (thiet_bi_id, loai, ten_duong, ly_do, x, z, toc_do, gioi_han) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8) RETURNING id',
    tb, d.loai, d.ten, d.lyDo, d.x, d.z, d.tocDo, d.gioiHan,
  );
  return json({ id: r?.id ?? null }, 201);
};
