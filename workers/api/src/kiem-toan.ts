/**
 * Phase AN1 (27/10/2026): NHẬT KÝ KIỂM TOÁN + BẢO VỆ TUYẾN STUDIO (lõi thuần `src/loi/bao-ve-studio.ts`, `src/loi/kiem-dau-vao.ts`).
 *
 *   GET /api/studio/kiem-toan?truoc=&email=&hanhDong=&tu=&den=&q=   [Xem An ninh] 100 dòng mới nhất (IP / UA chỉ Quản trị thấy). KHÔNG có
 *       tuyến sửa / xóa. SEC4: `tu` / `den` (YYYY-MM-DD giờ VN hoặc thời điểm ISO, `den` không gồm) + `q` tìm trong đối tượng / trước / sau
 *       (chuỗi con, không phân biệt hoa thường; ký tự % _ được thoát). Xác minh chuỗi niêm: `niem-phong.ts`.
 *
 * `lenhKiemToan` trả MỘT lệnh để chạy CÙNG LÔ với thay đổi (chặn mà không ghi kiểm toán được thì không chặn).
 * `maCsrf` = HMAC-SHA256(PHIEN_KHOA, email + sub + iat của JWT Access) - cấp ở `GET /api/studio/toi`, kiểm ở mọi tuyến ghi.
 */
import type { CsdlGhi, Lenh } from './csdl';
import { ipCua } from './khach-la';
import { bamIp } from './gioi-han';
import { chuoiCsrf, giayConLai, TRAN_AN_NINH } from '../../../src/loi/bao-ve-studio';
import { kiemDauVao, type LuocDo } from '../../../src/loi/kiem-dau-vao';
import { docLuc } from '../../../src/loi/an-ninh';

const cat = (x: unknown): string | null => (x === undefined || x === null ? null : JSON.stringify(x).slice(0, 4000));

export const lenhKiemToan = (req: Request, email: string, hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown): Lenh => ({
  sql: 'INSERT INTO kiem_toan (email, hanh_dong, doi_tuong, truoc, sau, ip, ua) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)',
  thamSo: [email, hanhDong, doiTuong === null ? null : doiTuong.slice(0, 200), cat(truoc), cat(sau), ipCua(req), (req.headers.get('user-agent') ?? '').slice(0, 300) || null],
});

/** Cron: kiểm toán (kèm IP người thao tác) giữ 365 ngày - trigger chỉ cho xóa dòng quá hạn đó. */
export const donKiemToan = (db: CsdlGhi) => db.chayLo([{ sql: "DELETE FROM kiem_toan WHERE luc <= datetime('now', '-365 days')", thamSo: [] }]);

const b64url = (b: ArrayBuffer): string => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const maCsrf = async (khoa: string, email: string, sub: string, iat: number): Promise<string> => {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(khoa), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(chuoiCsrf(email, sub, iat)))).slice(0, 43);
};

/** Trần tần suất tuyến An ninh theo email + IP (đã băm) - đọc 60 / phút, ghi 10 / phút. `null` = cho qua. Bộ đếm lỗi -> cho qua. */
export const kiemTranAnNinh = async (db: CsdlGhi, req: Request, email: string, ghi: boolean, muoi: string, bayGio: number): Promise<number | null> => {
  const phut = Math.floor(bayGio / 60_000);
  const tran = ghi ? TRAN_AN_NINH.ghi : TRAN_AN_NINH.doc;
  try {
    const khoa = `an-ninh:${ghi ? 'ghi' : 'doc'}:${email}|${await bamIp(ipCua(req) ?? 'khong-ro', muoi)}`;
    const [r] = await db.tatCa<{ dem: number }>('INSERT INTO gioi_han (khoa, phut, dem) VALUES (?1, ?2, 1) ON CONFLICT (khoa, phut) DO UPDATE SET dem = dem + 1 RETURNING dem', khoa, phut);
    return r && r.dem > tran ? giayConLai(bayGio) : null;
  } catch { return null; }
};

const LOC: LuocDo = {
  kieu: 'doi-tuong',
  truong: {
    truoc: { kieu: 'so', min: 1, max: 1e15, nguyen: true, ten: 'Con trỏ trang' },
    email: { kieu: 'chu', tran: 200, ten: 'Email' },
    hanhDong: { kieu: 'chu', tran: 60, mau: /^[a-z0-9-]+$/, ten: 'Hành động' },
    tu: { kieu: 'chu', tran: 40, ten: 'Từ' },
    den: { kieu: 'chu', tran: 40, ten: 'Đến' },
    q: { kieu: 'chu', tran: 100, ten: 'Tìm' },
  },
};

interface NguCanh {
  db: CsdlGhi; xem: boolean; quanTri: boolean; url: URL;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
}

export const xuLyKiemToan = async (p: string[], m: string, c: NguCanh): Promise<Response | null> => {
  if (p[0] !== 'kiem-toan') return null;
  if (p.length !== 1) return c.loi(404, 'Không có tuyến này.');
  if (m !== 'GET') return c.loi(405, 'Nhật ký kiểm toán chỉ đọc - không sửa / xóa được.');
  if (!c.xem) return c.loi(403, 'Vai trò của bạn không xem được nhật ký kiểm toán.');
  const kq = kiemDauVao<{ truoc: number | null; email: string | null; hanhDong: string | null; tu: string | null; den: string | null; q: string | null }>(LOC, Object.fromEntries(c.url.searchParams));
  if (!kq.ok) return c.loi(400, kq.message);
  const { truoc, email, hanhDong } = kq.gt;
  const tu = kq.gt.tu ? docLuc(kq.gt.tu) : null; const den = kq.gt.den ? docLuc(kq.gt.den) : null;
  if ((kq.gt.tu && !tu) || (kq.gt.den && !den)) return c.loi(400, 'Thời điểm lọc không hợp lệ (YYYY-MM-DD hoặc YYYY-MM-DDTHH:MM).');
  const q = (kq.gt.q ?? '').trim().toLowerCase().replace(/[\\%_]/g, (x) => `\\${x}`);
  const ds = await c.db.tatCa<Record<string, unknown>>(
    `SELECT id, luc, email, hanh_dong AS hanhDong, doi_tuong AS doiTuong, truoc, sau, ip, ua FROM kiem_toan
      WHERE (?1 = 0 OR id < ?1) AND (?2 = '' OR email = ?2) AND (?3 = '' OR hanh_dong = ?3) AND (?4 = '' OR luc >= ?4) AND (?5 = '' OR luc < ?5)
        AND (?6 = '' OR lower(COALESCE(doi_tuong, '') || ' ' || COALESCE(truoc, '') || ' ' || COALESCE(sau, '')) LIKE '%' || ?6 || '%' ESCAPE '\\')
      ORDER BY id DESC LIMIT 100`,
    truoc ?? 0, (email ?? '').toLowerCase(), hanhDong ?? '', tu ?? '', den ?? '', q,
  );
  // IP là dữ liệu cá nhân (tài liệu 20261026 mục 5.3): chỉ Quản trị thấy IP / trình duyệt của người thao tác.
  const ra = c.quanTri ? ds : ds.map((r) => ({ ...r, ip: null, ua: null }));
  return c.ok({ ds: ra, tiep: ds.length === 100 ? Number(ds[99].id) : null });
};
