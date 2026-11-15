/**
 * Kế hoạch Q2 (26/10/2026): THẺ AN NINH + TÀI KHOẢN STUDIO (lõi thuần `src/loi/an-ninh.ts`).
 *
 *   GET  /api/studio/an-ninh/dong?nguon=&muc=&loai=&ip=&tb=&tu=&den=&truoc=  [quan-tri, giam-sat] 100 dòng gộp 4 nguồn + con trỏ trang
 *        (nguồn `dang-nhap` - IP của cán bộ - chỉ quản trị thấy)
 *   GET  /api/studio/an-ninh/thong-ke     [quan-tri, giam-sat] 168 cột theo giờ (7 ngày) + đếm 60 phút + ngưỡng + cảnh báo (banner đỏ)
 *   GET  /api/studio/an-ninh/nguong, PUT {nghi, khach-la, chan}  [đọc: quan-tri, giam-sat; sửa: quan-tri]  (`cau_hinh` nguong_an_ninh)
 *   SEC2 (lõi `src/loi/an-ninh-tong-hop.ts`, bảng `an_ninh_tong` 0030):
 *   GET  /api/studio/an-ninh/tong-hop?khung=&tu=&den=&nguon=&muc=&loai=&qg=&ip=  [xem] cột xếp chồng 4 mức, độ phân giải tự động + KPI
 *   GET  /api/studio/an-ninh/chan-tb?khung=&tu=&den=   [xem] vi phạm có MÃ THIẾT BỊ theo khung + bậc 1..4, 10 mã nhiều nhất
 *   POST /api/studio/an-ninh/ve-truc-tiep               [xem] vé 60 s bắt tay WebSocket với `TramAnNinh` (Worker phòng)
 *   GET  /api/studio/an-ninh/dong?sau=<con trỏ>         chỉ dòng mới hơn (hỏi lại khi mất WebSocket / bù khi quay lại thẻ)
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
import {
  chonBuoc, cotTheoBuoc, docBoLoc, sqlChanTb, SQL_TOP_TB, sqlTongHop, HAN_VE_TRAM, type KpiAnNinh,
} from '../../../src/loi/an-ninh-tong-hop';
import { MUC_AN_NINH as MUC } from '../../../src/loi/an-ninh';
import { PHONG_WSS } from '../../../src/loi/ten-mien';
import { taoVeTram } from './ve-phong';
import { kiemDangNhapLa, xoaBoDemCanhBao } from './canh-bao';

const boDemDangNhap = new Map<string, number>();

export const ghiDangNhapStudio = async (db: CsdlGhi, req: Request, email: string, bayGio: number): Promise<void> => {
  const ip = ipCua(req) ?? '';
  const ngay = ngayVn(bayGio);
  if (!canGhiDangNhap(boDemDangNhap, `${email}|${ip}|${ngay}`, bayGio)) return;
  try {
    const qg = quocGiaCua(req);
    const [r] = await db.tatCa<{ id: number; so: number }>(
      `INSERT INTO dang_nhap_studio (email, ip, quoc_gia, ua, ngay) VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT (email, ip, ngay) DO UPDATE SET lan_cuoi = datetime('now'), so_lan = so_lan + 1, ua = excluded.ua RETURNING id, so_lan AS so`,
      email, ip, qg, (req.headers.get('user-agent') ?? '').slice(0, 300) || null, ngay);
    // SEC3 (IAM-08): dòng MỚI (email, IP, ngày) -> so quốc gia với lịch sử 90 ngày; quốc gia lạ -> cảnh báo + Telegram.
    if (r && Number(r.so) === 1) await kiemDangNhapLa(db, email, qg, Number(r.id), bayGio);
  } catch { /* thiếu migration 0020 / D1 lỗi: không chặn studio */ }
};

/** Cron: đăng nhập studio (kèm IP thô) giữ 90 ngày - cùng hạn với sự kiện an ninh. */
export const donDangNhapStudio = (db: CsdlGhi) => db.chayLo([{ sql: "DELETE FROM dang_nhap_studio WHERE luc < datetime('now', '-90 days')", thamSo: [] }]);

/** Cron (SEC2): `an_ninh_tong` - khung 5 phút quá 48 giờ, khung giờ quá 90 ngày. */
export const donTongHop = (db: CsdlGhi) => db.chayLo([
  { sql: "DELETE FROM an_ninh_tong WHERE buoc = '5p' AND moc < datetime('now', '-48 hours')", thamSo: [] },
  { sql: "DELETE FROM an_ninh_tong WHERE buoc = 'gio' AND moc < datetime('now', '-90 days')", thamSo: [] },
]);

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
  /** SEC2: khóa ký vé trạm (`PHIEN_KHOA`, dùng chung Worker phòng). Vắng -> 503 (đóng khi lỗi). */
  phienKhoa?: string;
}

const BAC_TB = ['1', '2', '3', '4'] as const;

/** KPI 60 phút + số IP / mã đang chặn + lượt bị chặn 24 giờ (bảng tổng - không quét bảng thô). */
const docKpi = async (db: CsdlGhi, bayGio: number): Promise<KpiAnNinh> => {
  const bay = lucD1(bayGio);
  const [gan, nguong, ip, ma, c24] = await Promise.all([
    db.tatCa<{ muc: string; so: number }>(SQL_DEM_MUC, lucD1(bayGio - 3_600_000)),
    docNguongDb(db),
    db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM chan_ip WHERE het_han IS NULL OR het_han > ?1', bay).catch(() => [{ n: 0 }]),
    db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM chan_thiet_bi WHERE het_han > ?1', bay).catch(() => [{ n: 0 }]),
    db.tatCa<{ n: number }>("SELECT COALESCE(SUM(so), 0) AS n FROM an_ninh_tong WHERE buoc = 'gio' AND muc = 'chan' AND moc >= ?1", lucD1(Math.floor(bayGio / 3_600_000) * 3_600_000 - 23 * 3_600_000)).catch(() => [{ n: 0 }]),
  ]);
  const dem60 = Object.fromEntries(MUC.map((m) => [m, 0])) as KpiAnNinh['dem60'];
  for (const r of gan) if (r.muc in dem60) dem60[r.muc as keyof typeof dem60] = Number(r.so) || 0;
  return { dem60, nguong, ipDangChan: Number(ip[0]?.n ?? 0), maDangChan: Number(ma[0]?.n ?? 0), chan24h: Number(c24[0]?.n ?? 0) };
};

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
      const nguong = await docNguongDb(db);
      const [theoGio, gan] = await Promise.all([
        db.tatCa<{ gio: string; muc: string; so: number }>(SQL_THEO_GIO, lucD1(Math.floor(c.bayGio / 3_600_000) * 3_600_000 - 167 * 3_600_000)),
        // SEC3: đếm theo CỬA SỔ cấu hình (mặc định 60 phút) - tên trường `dem60` giữ cho bản studio cũ.
        db.tatCa<{ muc: string; so: number }>(SQL_DEM_MUC, lucD1(c.bayGio - nguong.cuaSo * 60_000)),
      ]);
      const dem = Object.fromEntries(gan.map((r) => [r.muc, Number(r.so)]));
      return ok({ cot: cotTheoGio(theoGio, c.bayGio), dem60: dem, nguong, canhBao: canhBaoNguong(dem, nguong) });
    }
    if (p[1] === 'tong-hop' && m === 'GET') {
      const l = docBoLoc(c.url.searchParams, c.bayGio);
      const buoc = chonBuoc(l.tu, l.den, c.bayGio);
      const q = sqlTongHop(l, buoc);
      const [dong, kpi] = await Promise.all([db.tatCa<{ moc: string; muc: string; so: number }>(q.sql, ...q.thamSo), docKpi(db, c.bayGio)]);
      return ok({ loc: l, cot: cotTheoBuoc(dong, l.tu, l.den, buoc, MUC), kpi });
    }
    if (p[1] === 'chan-tb' && m === 'GET') {
      const l = docBoLoc(c.url.searchParams, c.bayGio);
      const buoc = chonBuoc(l.tu, l.den, c.bayGio);
      const q = sqlChanTb(l.tu, l.den, buoc);
      const [dong, top] = await Promise.all([
        db.tatCa<{ moc: string; muc: number; so: number }>(q.sql, ...q.thamSo),
        db.tatCa<{ ma: string; lan: number; bac: number; cuoi: string }>(SQL_TOP_TB, lucD1(l.tu), lucD1(l.den)),
      ]);
      return ok({ loc: l, cot: cotTheoBuoc(dong, l.tu, l.den, buoc, BAC_TB), top });
    }
    if (p[1] === 've-truc-tiep') {
      if (m !== 'POST') return loi(405, 'Phương thức không hợp lệ.');
      if (!c.phienKhoa) return loi(503, 'Máy chủ chưa cấu hình khóa phiên - không mở được kênh trực tiếp.');
      return ok({ ve: await taoVeTram(c.phienKhoa, c.email, c.quanTri, c.bayGio), url: `${PHONG_WSS}/tram-an-ninh`, het: c.bayGio + HAN_VE_TRAM });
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
      if (!n) return loi(400, 'Ngưỡng là số nguyên 0..100000 (0 = tắt) cho từng mức; cửa sổ 5..1440 phút; chờ 1..1440 phút; tăng 10..1000 %; telegram bật / tắt.');
      const cu = c.kiemToan ? await docNguongDb(db) : null;
      await db.chayLo([
        ...(c.kiemToan ? [c.kiemToan('sua-nguong-an-ninh', 'nguong_an_ninh', cu, n)] : []),
        { sql: "INSERT INTO cau_hinh (khoa, gia_tri, cap_nhat_luc, sua_boi) VALUES ('nguong_an_ninh', ?1, datetime('now'), ?2) ON CONFLICT (khoa) DO UPDATE SET gia_tri = excluded.gia_tri, cap_nhat_luc = excluded.cap_nhat_luc, sua_boi = excluded.sua_boi", thamSo: [JSON.stringify(n), c.email] },
        c.ghiNhatKy(c.email, 'sua-nguong-an-ninh', 'nguong_an_ninh', n),
      ]);
      xoaBoDemCanhBao();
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
