/**
 * BẢO MẬT - THỦY VÂN + MÃ TRUY VẾT (kế hoạch B1, 23/10/2026). Lõi thuần ở `src/loi/thuy-van.ts` (dùng chung trò chơi / studio).
 *
 *   GET  /api/cau-hinh-bao-mat          -> { thuyVan, baoVe } CHỈ trường trình duyệt cần, công khai, bộ đệm 60 s (baoVe: B2)
 *   POST /api/truy-vet {trang}          -> { ma, tuDong } mã 8 ký tự cho PHIÊN này; tuDong = thiết bị có tín hiệu DevTools / tự động
 *                                          hoặc thiết bị / IP có sự kiện an ninh (B3, `khach-la.ts`) 7 ngày qua (thủy vân chế độ Tự động hiện cho họ). Kiểm Origin + giới hạn tần suất (gioi-han.ts).
 * Studio (gọi từ `studio.ts`, sau JWT Access + vai trò):
 *   GET  /api/studio/cau-hinh/bao-mat   [mọi vai trò - studio tự vẽ thủy vân]   PUT {giaTri}  [quan-tri]
 *   POST /api/studio/truy-vet {trang}   [mọi vai trò - mã cho phiên studio, gắn email Access]
 *   GET  /api/studio/truy-vet/:ma       [quan-tri, giam-sat] -> thiết bị / tài khoản / IP / trình duyệt / HĐH / lúc
 * IP THÔ lưu 90 ngày (cron `donTruyVet`), không ghi ra log Worker.
 */
import type { CsdlGhi, Lenh } from './csdl';
import { NGUON_DUOC, docCookie } from './danh-tinh';
import { chuanHoaMa, docCauHinhBaoMat, taoMaTruyVet, tachTrinhDuyet, TRANG_BAO_MAT, type CauHinhBaoMat, type TrangBaoMat } from '../../../src/loi/thuy-van';
import { tomTrinhDuyet } from '../../../src/loi/bao-loi';
import { coCoAnNinh, ipCua, xuLyAnNinhStudio } from './khach-la';
import { maCuaYeuCau, type MoiTruongChan } from './chan-thiet-bi';

const HDR = { 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff' };
const json = (b: unknown, status = 200, them: Record<string, string> = {}) =>
  new Response(JSON.stringify(status < 400 ? { status: 'success', data: b } : { status: 'error', message: b }), { status, headers: { ...HDR, 'cache-control': 'no-store', ...them } });

/** Loại tín hiệu `tin_hieu` khiến thủy vân Tự động hiện. */
export const LOAI_CO = ['webdriver', 'tu-dong', 'devtools'];

export const docBaoMat = async (db: CsdlGhi): Promise<CauHinhBaoMat> => {
  const [r] = await db.tatCa<{ g: string }>("SELECT gia_tri AS g FROM cau_hinh WHERE khoa = 'bao_mat'");
  try { return docCauHinhBaoMat(r ? JSON.parse(r.g) : null); } catch { return docCauHinhBaoMat(null); }
};

const maMoi = (): string => taoMaTruyVet(crypto.getRandomValues(new Uint8Array(5)));

/** Ghi một mã mới (thử lại khi trùng - 40 bit, gần như không bao giờ). */
export const ghiTruyVet = async (db: CsdlGhi, req: Request, v: { thietBi: string | null; taiKhoan: string | null; trang: TrangBaoMat; maTb?: string | null }): Promise<string> => {
  const ua = (req.headers.get('user-agent') ?? '').slice(0, 300);
  const { trinhDuyet, heDieuHanh } = tachTrinhDuyet(tomTrinhDuyet(ua));
  const ip = (req.headers.get('cf-connecting-ip') ?? '').slice(0, 64) || null;
  const qg = (req.headers.get('cf-ipcountry') ?? '').slice(0, 4) || null;
  const asn = (req.headers.get('x-asn') ?? '').replace(/[^\w .-]/g, '').slice(0, 80) || null;
  for (let lan = 0; ; lan += 1) {
    const ma = maMoi();
    try {
      await db.chayLo([{ sql: 'INSERT INTO truy_vet (ma, thiet_bi_id, tai_khoan_id, ip, quoc_gia, asn, ua, he_dieu_hanh, trinh_duyet, trang, ma_tb) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)', thamSo: [ma, v.thietBi, v.taiKhoan, ip, qg, asn, ua, heDieuHanh, trinhDuyet, v.trang, v.maTb ?? null] }]);
      return ma;
    } catch (e) { if (lan >= 3) throw e; }
  }
};

const docTrang = (x: unknown): TrangBaoMat => (TRANG_BAO_MAT.includes(x as TrangBaoMat) ? x as TrangBaoMat : 'tro-choi');

export const xuLyBaoMat = async (req: Request, db: CsdlGhi, env: { PHIEN_KHOA?: string } & MoiTruongChan): Promise<Response | null> => {
  const p = new URL(req.url).pathname;
  if (p === '/api/cau-hinh-bao-mat') {
    if (req.method !== 'GET') return json('Phương thức không hợp lệ.', 405);
    const ch = await docBaoMat(db);
    return json({ thuyVan: ch.thuyVan, baoVe: ch.baoVe }, 200, { 'cache-control': 'public, max-age=60, s-maxage=60' });
  }
  if (p !== '/api/truy-vet') return null;
  if (req.method !== 'POST') return json('Phương thức không hợp lệ.', 405);
  if (!NGUON_DUOC.some((r) => r.test(req.headers.get('origin') ?? ''))) return json('Nguồn gọi không hợp lệ.', 403);
  const tb = env.PHIEN_KHOA ? await docCookie(req.headers.get('cookie'), env.PHIEN_KHOA) : null;
  let tho: { trang?: unknown } = {};
  try { const t = await req.text(); if (t.length <= 1024) tho = JSON.parse(t); } catch { /* rỗng */ }
  let tk: string | null = null; let tuDong = false;
  if (tb) {
    const [r] = await db.tatCa<{ tk: string | null }>('SELECT tai_khoan_id AS tk FROM thiet_bi WHERE id = ?1', tb);
    tk = r?.tk ?? null;
    const [c] = await db.tatCa<{ n: number }>(`SELECT COUNT(*) AS n FROM tin_hieu WHERE thiet_bi_id = ?1 AND loai IN (${LOAI_CO.map((_, i) => `?${i + 2}`).join(', ')}) AND luc > datetime('now', '-7 days')`, tb, ...LOAI_CO);
    tuDong = (c?.n ?? 0) > 0;
  }
  // B3: thiết bị HOẶC IP từng gọi máy chủ bằng phần mềm / terminal (hoặc bị chặn) 7 ngày qua cũng bật thủy vân Tự động.
  if (!tuDong) tuDong = await coCoAnNinh(db, tb, ipCua(req));
  // AN-A: thủy vân hiện MÃ THIẾT BỊ (cookie `__Host-tb`, cấp ở /api/ma-thiet-bi) - cùng mã với trang chặn / danh sách chặn của studio.
  // Chưa có (bản trang cũ, máy chủ chưa có khóa) -> mã phiên như B1.
  const maTb = await maCuaYeuCau(req, env);
  const ma = await ghiTruyVet(db, req, { thietBi: tb, taiKhoan: tk, trang: docTrang(tho.trang), maTb });
  return json({ ma: maTb ?? ma, tuDong, thietBi: Boolean(maTb) }, 201);
};

/** Cron: mã truy vết (kèm IP thô) quá 90 ngày. */
export const donTruyVet = (db: CsdlGhi) => db.chayLo([{ sql: "DELETE FROM truy_vet WHERE tao_luc < datetime('now', '-90 days')", thamSo: [] }]);

interface NguCanhStudio {
  db: CsdlGhi; req: Request; email: string; quanTri: boolean; giamSat: boolean;
  /** AN1: quyền An ninh tách theo hành động + kiểm toán - chuyển thẳng cho `xuLyAnNinhStudio`. */
  anNinh?: { xem: boolean; chan: boolean }; kiemToan?: (hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown) => Lenh;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string, ma?: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
  /** SEC3: chống tự chặn mình + phiên Access mới cho thao tác nặng (chuyển cho `xuLyAnNinhStudio`). */
  ipQuanTri?: string | null; phienIat?: number; bayGio?: number;
}

export const xuLyBaoMatStudio = async (p: string[], m: string, c: NguCanhStudio): Promise<Response | null> => {
  const { db, ok, loi } = c;
  // B3: danh sách chặn IP + nhật ký an ninh.
  const an = await xuLyAnNinhStudio(p, m, { ...c, url: new URL(c.req.url) });
  if (an) return an;
  if (p[0] === 'cau-hinh' && p[1] === 'bao-mat' && p.length === 2) {
    if (m === 'GET') return ok(await docBaoMat(db));
    if (m !== 'PUT') return loi(405, 'Phương thức không hợp lệ.');
    if (!c.quanTri) return loi(403, 'Chỉ Quản trị sửa được cấu hình bảo mật.');
    const tho = (await c.than()).giaTri;
    if (!tho || typeof tho !== 'object' || Array.isArray(tho)) return loi(400, 'Cấu hình không hợp lệ.');
    const ch = docCauHinhBaoMat(tho);
    const s = JSON.stringify(ch);
    if (s.length > 8000) return loi(400, 'Cấu hình quá lớn.');
    await db.chayLo([
      { sql: "INSERT INTO cau_hinh (khoa, gia_tri, cap_nhat_luc, sua_boi) VALUES ('bao_mat', ?1, datetime('now'), ?2) ON CONFLICT (khoa) DO UPDATE SET gia_tri = excluded.gia_tri, cap_nhat_luc = excluded.cap_nhat_luc, sua_boi = excluded.sua_boi", thamSo: [s, c.email] },
      c.ghiNhatKy(c.email, 'sua-cau-hinh-bao-mat', 'bao_mat', { thuyVan: ch.thuyVan, baoVe: ch.baoVe }),
    ]);
    return ok(ch);
  }
  if (p[0] !== 'truy-vet') return null;
  if (m === 'POST' && p.length === 1) return ok({ ma: await ghiTruyVet(db, c.req, { thietBi: null, taiKhoan: `access:${c.email}`, trang: 'studio' }), tuDong: false }, 201);
  if (m === 'GET' && p.length === 2) {
    if (!c.giamSat) return loi(403, 'Chỉ Quản trị / Giám sát tra được mã truy vết.');
    const ma = chuanHoaMa(p[1]);
    if (!ma) return loi(400, 'Mã gồm 8 ký tự (vd #K7Q2-M9XA).');
    const [r] = await db.tatCa<Record<string, unknown>>(
      `SELECT v.ma, v.thiet_bi_id AS thietBi, t.ten AS tenThietBi, t.lan_cuoi AS lanCuoi, CASE WHEN t.bi_khoa_den > datetime('now') THEN t.bi_khoa_den END AS khoaDen,
              v.tai_khoan_id AS taiKhoan, k.ten AS tenTaiKhoan, k.nha_cung_cap AS nhaCungCap, v.ip, v.quoc_gia AS quocGia, v.asn, v.ua,
              v.he_dieu_hanh AS heDieuHanh, v.trinh_duyet AS trinhDuyet, v.trang, v.tao_luc AS taoLuc,
              (SELECT COUNT(*) FROM truy_vet x WHERE x.thiet_bi_id = v.thiet_bi_id) AS soPhien
         FROM truy_vet v LEFT JOIN thiet_bi t ON t.id = v.thiet_bi_id LEFT JOIN tai_khoan k ON k.id = COALESCE(v.tai_khoan_id, t.tai_khoan_id)
        WHERE v.ma = ?1 OR v.ma_tb = ?1 ORDER BY v.tao_luc DESC LIMIT 1`, ma);
    if (!r) return loi(404, `Không có mã ${ma} (mã quá 90 ngày đã bị xóa).`);
    await db.chayLo([c.ghiNhatKy(c.email, 'tra-ma-truy-vet', ma, undefined)]);
    return ok(r);
  }
  return loi(405, 'Phương thức không hợp lệ.');
};
