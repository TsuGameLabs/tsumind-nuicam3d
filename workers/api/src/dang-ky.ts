/**
 * ĐĂNG KÝ NHẬN TIN PHÁT HÀNH (kế hoạch G2, 26/10/2026):
 *   POST /api/dang-ky-phat-hanh { email, ten?, nenTang[], ngonNgu, dongY: true, web: '' } -> 202 (luôn cùng câu trả lời: không lộ email
 *        nào đã có). Kiểm Origin + giới hạn tần suất theo IP đã băm (`gioi-han.ts`) + ô bẫy `web` (điền -> 202 nhưng không lưu) + TRẦN
 *        tổng `TRAN_DONG` dòng. Không lưu IP / cookie; không ghi email ra log.
 * Studio (`xuLyDangKyStudio`, vai trò Quản trị):
 *   GET    /api/studio/dang-ky-phat-hanh               -> { ds[], dem{nenTang: n} }
 *   DELETE /api/studio/dang-ky-phat-hanh/:id
 *   POST   /api/studio/dang-ky-phat-hanh/da-bao { nenTang } -> gỡ nền tảng đó khỏi mọi dòng, dòng hết nền tảng thì xóa
 */
import type { CsdlGhi, Lenh } from './csdl';
import { NGUON_DUOC } from './danh-tinh';
import { docDangKy, docNenTang, gopNenTang, laNenTang, NEN_TANG, vietNenTang } from '../../../src/loi/dang-ky';

export const TRAN_DONG = 20_000;
const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(status < 400 ? { status: 'success', data: b } : { status: 'error', message: b }), { status, headers: HDR });

export const xuLyDangKy = async (req: Request, db: CsdlGhi): Promise<Response | null> => {
  if (new URL(req.url).pathname !== '/api/dang-ky-phat-hanh') return null;
  if (req.method !== 'POST') return json('Phương thức không hợp lệ.', 405);
  if (!NGUON_DUOC.some((r) => r.test(req.headers.get('origin') ?? ''))) return json('Nguồn gọi không hợp lệ.', 403);
  let tho: unknown = null;
  try { const t = await req.text(); if (t.length <= 4096) tho = JSON.parse(t); } catch { /* rỗng */ }
  const b = docDangKy(tho);
  if (typeof b === 'string') return json(b, 400);
  if (b.bay) return json({ daNhan: true }, 202);
  const [cu] = await db.tatCa<{ nenTang: string }>('SELECT nen_tang AS nenTang FROM dang_ky_phat_hanh WHERE email = ?1', b.email);
  if (cu) {
    await db.tatCa("UPDATE dang_ky_phat_hanh SET nen_tang = ?2, ten = CASE WHEN ?3 = '' THEN ten ELSE ?3 END, ngon_ngu = ?4, sua_luc = datetime('now') WHERE email = ?1",
      b.email, gopNenTang(cu.nenTang, b.nenTang), b.ten, b.ngonNgu);
    return json({ daNhan: true }, 202);
  }
  const [dem] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM dang_ky_phat_hanh');
  if ((dem?.n ?? 0) >= TRAN_DONG) return json('Danh sách nhận tin tạm đầy - mời bạn quay lại sau.', 503);
  await db.tatCa('INSERT INTO dang_ky_phat_hanh (email, ten, nen_tang, ngon_ngu) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (email) DO NOTHING',
    b.email, b.ten, vietNenTang(b.nenTang), b.ngonNgu);
  return json({ daNhan: true }, 202);
};

/** Cron: dòng không đăng ký lại quá 12 tháng. */
export const donDangKy = (db: CsdlGhi) => db.chayLo([{ sql: "DELETE FROM dang_ky_phat_hanh WHERE sua_luc < datetime('now', '-12 months')", thamSo: [] }]);

interface NguCanh {
  db: CsdlGhi; email: string; quanTri: boolean;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
}

export const xuLyDangKyStudio = async (p: string[], m: string, c: NguCanh): Promise<Response | null> => {
  if (p[0] !== 'dang-ky-phat-hanh') return null;
  const { db, ok, loi } = c;
  if (!c.quanTri) return loi(403, 'Chỉ Quản trị xem được danh sách nhận tin.');
  if (m === 'GET' && p.length === 1) {
    const ds = await db.tatCa<{ id: number; email: string; ten: string; nenTang: string; ngonNgu: string; taoLuc: string; suaLuc: string }>(
      'SELECT id, email, ten, nen_tang AS nenTang, ngon_ngu AS ngonNgu, tao_luc AS taoLuc, sua_luc AS suaLuc FROM dang_ky_phat_hanh ORDER BY sua_luc DESC LIMIT 5000');
    const dem = Object.fromEntries(NEN_TANG.map((n) => [n, 0])) as Record<string, number>;
    for (const d of ds) for (const n of docNenTang(d.nenTang)) dem[n] += 1;
    return ok({ ds: ds.map((d) => ({ ...d, nenTang: docNenTang(d.nenTang) })), dem });
  }
  if (m === 'DELETE' && p.length === 2 && /^\d{1,12}$/.test(p[1])) {
    const id = Number(p[1]);
    const [co] = await db.tatCa<{ id: number }>('SELECT id FROM dang_ky_phat_hanh WHERE id = ?1', id);
    if (!co) return loi(404, 'Không có đăng ký này.');
    await db.chayLo([{ sql: 'DELETE FROM dang_ky_phat_hanh WHERE id = ?1', thamSo: [id] }, c.ghiNhatKy(c.email, 'xoa-dang-ky-phat-hanh', String(id), undefined)]);
    return ok({ id });
  }
  if (m === 'POST' && p.length === 2 && p[1] === 'da-bao') {
    const n = (await c.than()).nenTang;
    if (!laNenTang(n)) return loi(400, 'Nền tảng không hợp lệ.');
    const [dem] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM dang_ky_phat_hanh WHERE nen_tang LIKE ?1', `%,${n},%`);
    await db.chayLo([
      { sql: "UPDATE dang_ky_phat_hanh SET nen_tang = replace(nen_tang, ?1, ',') WHERE nen_tang LIKE ?2", thamSo: [`,${n},`, `%,${n},%`] },
      { sql: "DELETE FROM dang_ky_phat_hanh WHERE nen_tang = ','", thamSo: [] },
      c.ghiNhatKy(c.email, 'da-bao-phat-hanh', n, { soDong: dem?.n ?? 0 }),
    ]);
    return ok({ nenTang: n, soDong: dem?.n ?? 0 });
  }
  return null;
};
