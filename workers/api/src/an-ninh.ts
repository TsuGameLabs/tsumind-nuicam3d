/**
 * Kế hoạch Q2 (26/10/2026): THẺ AN NINH + TÀI KHOẢN STUDIO (lõi thuần `src/loi/an-ninh.ts`).
 *
 *   GET  /api/studio/an-ninh/dong?nguon=&muc=&loai=&ip=&tb=&tu=&den=&truoc=  [quan-tri, giam-sat] 100 dòng gộp 4 nguồn + con trỏ trang
 *        (nguồn `dang-nhap` - IP của cán bộ - chỉ quản trị thấy)
 *   GET  /api/studio/an-ninh/thong-ke     [quan-tri, giam-sat] 168 cột theo giờ (7 ngày) + đếm 60 phút + ngưỡng + cảnh báo (banner đỏ)
 *   GET  /api/studio/an-ninh/nguong, PUT {nghi, khach-la, chan}  [đọc: quan-tri, giam-sat; sửa: quan-tri]  (`cau_hinh` nguong_an_ninh)
 *   GET  /api/studio/tai-khoan            [quan-tri] mọi email có vai trò / từng đăng nhập: lần đầu, lần cuối, số IP, số thao tác
 *   GET  /api/studio/tai-khoan/:email     [quan-tri] 100 lần đăng nhập + 50 thao tác gần nhất (thu hồi vai trò = PUT /nguoi-dung/:email)
 *
 * Mọi yêu cầu studio đã qua Access gọi `ghiDangNhapStudio` (lần đầu mỗi email / IP / ngày VN; lần cuối cập nhật tối đa 10 phút một lần
 * mỗi isolate - không ghi D1 mỗi yêu cầu).
 */
import type { CsdlGhi, Lenh } from './csdl';
import { ipCua, quocGiaCua } from './khach-la';
import { ngayVn } from './truy-cap';
import {
  canGhiDangNhap, canhBaoNguong, chuoiCotTro, cotTheoGio, docLocAnNinh, docNguong, gopTaiKhoan, lucD1, NGUONG_MAC_DINH, sqlDongAnNinh,
  SQL_DEM_MUC, SQL_THEO_GIO, type CotTro, type NguongAnNinh,
} from '../../../src/loi/an-ninh';

const boDemDangNhap = new Map<string, number>();

export const ghiDangNhapStudio = async (db: CsdlGhi, req: Request, email: string, bayGio: number): Promise<void> => {
  const ip = ipCua(req) ?? '';
  const ngay = ngayVn(bayGio);
  if (!canGhiDangNhap(boDemDangNhap, `${email}|${ip}|${ngay}`, bayGio)) return;
  try {
    await db.chayLo([{
      sql: `INSERT INTO dang_nhap_studio (email, ip, quoc_gia, ua, ngay) VALUES (?1, ?2, ?3, ?4, ?5)
            ON CONFLICT (email, ip, ngay) DO UPDATE SET lan_cuoi = datetime('now'), so_lan = so_lan + 1, ua = excluded.ua`,
      thamSo: [email, ip, quocGiaCua(req), (req.headers.get('user-agent') ?? '').slice(0, 300) || null, ngay],
    }]);
  } catch { /* thiếu migration 0020 / D1 lỗi: không chặn studio */ }
};

/** Cron: đăng nhập studio (kèm IP thô) giữ 90 ngày - cùng hạn với sự kiện an ninh. */
export const donDangNhapStudio = (db: CsdlGhi) => db.chayLo([{ sql: "DELETE FROM dang_nhap_studio WHERE luc < datetime('now', '-90 days')", thamSo: [] }]);

export const docNguongDb = async (db: CsdlGhi): Promise<NguongAnNinh> => {
  const [r] = await db.tatCa<{ g: string }>("SELECT gia_tri AS g FROM cau_hinh WHERE khoa = 'nguong_an_ninh'");
  try { return (r && docNguong(JSON.parse(r.g))) || { ...NGUONG_MAC_DINH }; } catch { return { ...NGUONG_MAC_DINH }; }
};

interface NguCanh {
  db: CsdlGhi; email: string; quanTri: boolean; giamSat: boolean; url: URL; bayGio: number; chuSoHuu: string[];
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
  /** AN1: quyền An ninh tách theo hành động (vắng = như trước AN1: xem = giamSat, đổi ngưỡng = quanTri). */
  anNinh?: { xem: boolean; nguong: boolean };
  /** AN1: một dòng `kiem_toan` (trước / sau) chạy CÙNG LÔ với thay đổi. */
  kiemToan?: (hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown) => Lenh;
}

export const xuLyAnNinhQ2 = async (p: string[], m: string, c: NguCanh): Promise<Response | null> => {
  const { db, ok, loi } = c;
  if (p[0] === 'an-ninh' && p.length === 2) {
    if (!(c.anNinh?.xem ?? c.giamSat)) return loi(403, 'Chỉ Quản trị / Giám sát xem được nhật ký an ninh.');
    if (p[1] === 'dong' && m === 'GET') {
      const l = docLocAnNinh(c.url.searchParams, c.bayGio, c.quanTri);
      const q = sqlDongAnNinh(l);
      const ds = await db.tatCa<CotTro & Record<string, unknown>>(q.sql, ...q.thamSo);
      return ok({ ds, tiep: ds.length === 100 ? chuoiCotTro(ds[99]) : null, loc: { ...l, truoc: undefined } });
    }
    if (p[1] === 'thong-ke' && m === 'GET') {
      const [theoGio, gan, nguong] = await Promise.all([
        db.tatCa<{ gio: string; muc: string; so: number }>(SQL_THEO_GIO, lucD1(Math.floor(c.bayGio / 3_600_000) * 3_600_000 - 167 * 3_600_000)),
        db.tatCa<{ muc: string; so: number }>(SQL_DEM_MUC, lucD1(c.bayGio - 3_600_000)),
        docNguongDb(db),
      ]);
      const dem = Object.fromEntries(gan.map((r) => [r.muc, Number(r.so)]));
      return ok({ cot: cotTheoGio(theoGio, c.bayGio), dem60: dem, nguong, canhBao: canhBaoNguong(dem, nguong) });
    }
    if (p[1] === 'nguong') {
      if (m === 'GET') return ok(await docNguongDb(db));
      if (m !== 'PUT') return loi(405, 'Phương thức không hợp lệ.');
      if (!(c.anNinh?.nguong ?? c.quanTri)) return loi(403, 'Vai trò của bạn không đổi được ngưỡng cảnh báo.');
      const tho = await c.than();
      // AN1: trường lạ -> 400 (lược đồ đóng); giá trị kiểm ở `docNguong`.
      const la = Object.keys(tho).find((k) => !(k in NGUONG_MAC_DINH));
      if (la !== undefined) return loi(400, `Trường lạ: ${la.slice(0, 40)}.`);
      const n = docNguong(tho);
      if (!n) return loi(400, 'Ngưỡng là số nguyên 0..100000 (0 = tắt) cho nghi / khach-la / chan.');
      const cu = c.kiemToan ? await docNguongDb(db) : null;
      await db.chayLo([
        ...(c.kiemToan ? [c.kiemToan('sua-nguong-an-ninh', 'nguong_an_ninh', cu, n)] : []),
        { sql: "INSERT INTO cau_hinh (khoa, gia_tri, cap_nhat_luc, sua_boi) VALUES ('nguong_an_ninh', ?1, datetime('now'), ?2) ON CONFLICT (khoa) DO UPDATE SET gia_tri = excluded.gia_tri, cap_nhat_luc = excluded.cap_nhat_luc, sua_boi = excluded.sua_boi", thamSo: [JSON.stringify(n), c.email] },
        c.ghiNhatKy(c.email, 'sua-nguong-an-ninh', 'nguong_an_ninh', n),
      ]);
      return ok(n);
    }
    return null;
  }
  if (p[0] !== 'tai-khoan') return null;
  if (m !== 'GET') return loi(405, 'Phương thức không hợp lệ.');
  if (!c.quanTri) return loi(403, 'Chỉ Quản trị xem được tài khoản studio.');
  if (p.length === 1) {
    const [vt, dn, tt] = await Promise.all([
      db.tatCa<{ email: string; v: string }>('SELECT email, vai_tro AS v FROM studio_vai_tro ORDER BY email, vai_tro'),
      db.tatCa<{ email: string; lanDau: string; lanCuoi: string; soNgay: number; soIp: number; ip: string | null; quocGia: string | null; ua: string | null }>(
        `SELECT g.email, g.lanDau, g.lanCuoi, g.soNgay, g.soIp, d.ip, d.quoc_gia AS quocGia, d.ua FROM (
           SELECT email, MIN(luc) AS lanDau, MAX(lan_cuoi) AS lanCuoi, COUNT(DISTINCT ngay) AS soNgay, COUNT(DISTINCT ip) AS soIp, MAX(id) AS cuoi
           FROM dang_nhap_studio GROUP BY email) g JOIN dang_nhap_studio d ON d.id = g.cuoi`),
      db.tatCa<{ email: string; so: number; cuoi: string }>("SELECT nguoi AS email, COUNT(*) AS so, MAX(luc) AS cuoi FROM nhat_ky WHERE nguoi LIKE '%@%' GROUP BY nguoi"),
    ]);
    return ok(gopTaiKhoan(vt, c.chuSoHuu, dn, tt));
  }
  if (p.length === 2) {
    const email = p[1].trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return loi(400, 'Email không hợp lệ.');
    const [dangNhap, thaoTac] = await Promise.all([
      db.tatCa("SELECT id, NULLIF(ip, '') AS ip, quoc_gia AS quocGia, ua, ngay, luc, lan_cuoi AS lanCuoi, so_lan AS soLan FROM dang_nhap_studio WHERE email = ?1 ORDER BY id DESC LIMIT 100", email),
      db.tatCa('SELECT id, luc, hanh_dong AS hanhDong, doi_tuong AS doiTuong, chi_tiet AS chiTiet FROM nhat_ky WHERE nguoi = ?1 ORDER BY id DESC LIMIT 50', email),
    ]);
    return ok({ email, dangNhap, thaoTac });
  }
  return loi(404, 'Không có tuyến này.');
};
