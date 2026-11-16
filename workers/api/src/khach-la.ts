/**
 * KHÁCH LẠ + CHẶN IP (kế hoạch B3, 23/10/2026) - phần Worker, dùng chung `ban-do-3d-api` (`index.ts`) và `ban-do-3d-phong`.
 * Lõi thuần ở `src/loi/khach-la.ts`.
 *
 *  - Danh sách `chan_ip` đọc D1 tối đa MỘT lần / 60 s / isolate (`layBoChan`); D1 lỗi thì dùng bản cũ (hoặc không chặn ai) - lỗi CSDL
 *    không được khóa người chơi. Studio sửa danh sách thì isolate đó xóa bộ đệm ngay, isolate khác chậm tối đa 60 s.
 *  - Chấm điểm CHỈ khi yêu cầu mang `x-khach: 1`: Pages Function của trang trò chơi đặt nó khi chuyển header của người gọi. Worker không
 *    mở workers.dev nên bên ngoài không gọi thẳng được; lượt gọi nội bộ (studio "Chơi thử", cron) không có header -> không chấm.
 *  - Tuyến studio `/api/studio/*` KHÔNG bị chặn IP (sau Cloudflare Access - đừng để quản trị tự khóa mình ngoài studio).
 *  - Ghi `su_kien_an_ninh` qua `waitUntil` (không làm chậm phản hồi), chống lặp 10 phút theo (loại, IP, tuyến) trong isolate.
 *  - IP thô KHÔNG bao giờ ra log Worker (không console) - chỉ vào D1 (90 ngày).
 */
import type { CsdlGhi, Lenh } from './csdl';
import { dayTrucTiep } from './truc-tiep';
import { kiemNguongSauSuKien, xoaBoDemCanhBao } from './canh-bao';
import {
  docChoPhep, docLocChan, docLyDoChan, docMucChan, kiemChanNham, laLoi, phienConMoi, soTrang, sqlDsChan, taoBoDemTuChoi, type DongChanIp,
} from '../../../src/loi/canh-bao-chan';
import { lucD1 } from '../../../src/loi/an-ninh';
import { kiemDauVao, type LuocDo } from '../../../src/loi/kiem-dau-vao';
import {
  bienDichChan, chamDiemKhach, chuanHoaCidr, docCidr, docIp, khopChan, maChan, nenGhi, trongCidr, type BoChan, type KetQuaKhach, type QuyTacChan,
} from '../../../src/loi/khach-la';

export interface SuKienAnNinh { loai: string; muc: 'thong-tin' | 'nghi' | 'khach-la' | 'chan'; ip: string | null; quocGia: string | null; thietBi?: string | null; tuyen: string; ua: string | null; chiTiet?: unknown }

const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
/** Nạp lại TOÀN BỘ danh sách tối đa 10 phút / lần (an toàn); giữa các lần chỉ đọc MỘT dòng `phien_ban_chan` mỗi 5 s (SEC3). */
export const BO_DEM_MS = 600_000;
export const KIEM_PHIEN_BAN_MS = 5_000;

let boDem: { luc: number; kiem: number; phienBan: number; bo: BoChan } | null = null;
const daGhi = new Map<string, number>();
const demTuChoi = taoBoDemTuChoi();

/** Studio thêm / gỡ quy tắc: isolate này đọc lại ngay (isolate khác <= 5 s nhờ `phien_ban_chan`); phép thử dùng để bắt đầu sạch. */
export const xoaBoDemChan = (): void => { boDem = null; daGhi.clear(); xoaBoDemCanhBao(); };

const docChoPhepTho = (g: string | undefined): string[] => {
  try { const r = docChoPhep(JSON.parse(g ?? '[]')); return laLoi(r) ? [] : r.ds; } catch { return []; }
};

export const layBoChan = async (db: CsdlGhi, bayGio = Date.now()): Promise<BoChan> => {
  if (boDem && bayGio - boDem.kiem < KIEM_PHIEN_BAN_MS) return boDem.bo;
  try {
    // -1 = chưa có migration 0031 (bảng phiên bản / cột hủy): giữ cách cũ - đọc lại cả bảng 60 s một lần.
    const phienBan = Number((await db.tatCa<{ so: number }>('SELECT so FROM phien_ban_chan WHERE id = 1').catch(() => []))[0]?.so ?? -1);
    if (boDem && phienBan === boDem.phienBan && bayGio - boDem.luc < (phienBan === -1 ? 60_000 : BO_DEM_MS)) { boDem.kiem = bayGio; return boDem.bo; }
    const [ds, cp] = await Promise.all([
      db.tatCa<QuyTacChan>(`SELECT ma, cidr, quoc_gia AS quocGia, het_han AS hetHan FROM chan_ip WHERE (het_han IS NULL OR het_han > datetime('now'))${phienBan === -1 ? '' : ' AND huy_luc IS NULL'}`),
      db.tatCa<{ g: string }>("SELECT gia_tri AS g FROM cau_hinh WHERE khoa = 'cho_phep_ip'").catch(() => []),
    ]);
    boDem = { luc: bayGio, kiem: bayGio, phienBan, bo: bienDichChan(ds, docChoPhepTho(cp[0]?.g)) };
  } catch {
    // Bảng chưa có (migration chưa áp) / D1 lỗi: giữ bản cũ, thử lại sau 5 s.
    boDem = { luc: bayGio, kiem: bayGio, phienBan: boDem?.phienBan ?? -1, bo: boDem?.bo ?? { ds: [] } };
  }
  return boDem.bo;
};

/** Danh sách cho phép hiện hành (bộ đệm chung với danh sách chặn) - `apViPham` tự động không chặn các IP này. */
export const trongDsChoPhep = async (db: CsdlGhi, ip: string | null, bayGio = Date.now()): Promise<boolean> => {
  if (!ip) return false;
  const bo = await layBoChan(db, bayGio);
  const d = docIp(ip);
  return !!d && !!bo.choPhep?.some((c) => trongCidr(d, c));
};

/** Số lượt bị từ chối theo quy tắc: gom trong bộ nhớ, ghi D1 tối đa 30 s / isolate (không ghi mỗi yêu cầu). */
const ghiTuChoi = async (db: CsdlGhi, bayGio: number): Promise<void> => {
  const lo = demTuChoi.lay(bayGio);
  if (!lo) return;
  await db.chayLo(lo.map(([ma, so]): Lenh => ({ sql: 'UPDATE chan_ip SET so_tu_choi = so_tu_choi + ?2, tu_choi_cuoi = ?3 WHERE ma = ?1', thamSo: [ma, so, lucD1(bayGio)] }))).catch(() => {});
};

export const ipCua = (req: Request): string | null => (req.headers.get('cf-connecting-ip') ?? '').slice(0, 64) || null;
export const quocGiaCua = (req: Request): string | null => (req.headers.get('cf-ipcountry') ?? '').slice(0, 4).toUpperCase() || null;

/** Quy tắc chặn khớp IP / quốc gia của yêu cầu (bộ đệm 60 s), hoặc null. */
export const khopChanYeuCau = async (req: Request, db: CsdlGhi, bayGio = Date.now()) => {
  const ip = ipCua(req); const qg = quocGiaCua(req);
  return ip || qg ? khopChan(await layBoChan(db, bayGio), ip, qg, bayGio) : null;
};

export const chamYeuCau = (req: Request, choCheoTrang = false): KetQuaKhach => {
  const h = req.headers;
  const bot = Number(h.get('x-diem-bot'));
  return chamDiemKhach({
    phuongThuc: req.method, ua: h.get('user-agent'), origin: h.get('origin'), secFetchSite: h.get('sec-fetch-site'), secFetchMode: h.get('sec-fetch-mode'),
    acceptLanguage: h.get('accept-language'), diemBot: Number.isFinite(bot) && bot > 0 ? bot : null, choCheoTrang,
  });
};

/** Ghi một sự kiện (chống lặp). Trả Promise để gọi qua `waitUntil`; lỗi D1 nuốt im. */
export const ghiSuKien = async (db: CsdlGhi, s: SuKienAnNinh, bayGio = Date.now()): Promise<void> => {
  if (!nenGhi(daGhi, `${s.loai}|${s.ip ?? ''}|${s.thietBi ?? ''}|${s.tuyen}`, bayGio)) return;
  const chiTiet = s.chiTiet === undefined ? null : JSON.stringify(s.chiTiet).slice(0, 1000);
  let r: { id: number; luc: string } | undefined;
  try {
    // SEC2: trigger 0030 cộng dồn `an_ninh_tong` trong CÙNG câu; RETURNING lấy id + giờ để đẩy trực tiếp tới trạm.
    [r] = await db.tatCa<{ id: number; luc: string }>(
      'INSERT INTO su_kien_an_ninh (loai, muc, ip, quoc_gia, thiet_bi_id, tuyen, ua, chi_tiet) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8) RETURNING id, luc',
      s.loai, s.muc, s.ip, s.quocGia, s.thietBi ?? null, s.tuyen.slice(0, 120), (s.ua ?? '').slice(0, 300) || null, chiTiet);
  } catch { return; /* bảng chưa có / D1 lỗi */ }
  if (r) await dayTrucTiep({ nguon: 'su-kien', id: Number(r.id), loai: s.loai.slice(0, 60), muc: s.muc, ip: s.ip, quocGia: s.quocGia, thietBi: s.thietBi ?? null, chiTiet, ai: null, luc: r.luc }, bayGio);
  // SEC3: vượt ngưỡng -> cảnh báo + Telegram (tối đa 30 s / isolate kiểm một lần).
  await kiemNguongSauSuKien(db, bayGio);
};

export const thanChan = (ma: number, hetHanMs: number) => ({
  status: 'error', message: 'Kết nối bị chặn.', chan: { ma: maChan(ma), den: Number.isFinite(hetHanMs) ? new Date(hetHanMs).toISOString() : null },
});
export const phanHoiChan = (ma: number, hetHanMs: number): Response => new Response(JSON.stringify(thanChan(ma, hetHanMs)), { status: 403, headers: { ...HDR, 'x-chan': maChan(ma) } });
export const phanHoiKhachLa = (): Response => new Response(JSON.stringify({ status: 'error', message: 'Yêu cầu bị từ chối: chỉ nhận từ trò chơi trên trình duyệt.', ma: 'KHACH-LA' }), { status: 403, headers: HDR });

type Hoan = (p: Promise<unknown>) => void;

/**
 * Kiểm ở ĐẦU Worker api (sau tuyến studio). `null` = đi tiếp. IP bị chặn -> 403 `chan` (mọi tuyến, kể cả đọc); khách lạ ở tuyến GHI -> 403;
 * khách lạ / nghi ở tuyến ĐỌC -> vẫn đi tiếp, chỉ ghi sự kiện.
 */
export const kiemKhach = async (req: Request, db: CsdlGhi, hoan: Hoan, thietBi: string | null = null, bayGio = Date.now()): Promise<Response | null> => {
  const duong = new URL(req.url).pathname;
  if (duong.startsWith('/api/studio/')) return null;
  const ip = ipCua(req); const qg = quocGiaCua(req);
  const ua = req.headers.get('user-agent');
  {
    const k = await khopChanYeuCau(req, db, bayGio);
    if (k) { demTuChoi.them(k.ma); hoan(ghiTuChoi(db, bayGio)); hoan(ghiSuKien(db, { loai: 'ip-bi-chan', muc: 'chan', ip, quocGia: qg, thietBi, tuyen: `${req.method} ${duong}`, ua, chiTiet: { quyTac: maChan(k.ma) } }, bayGio)); return phanHoiChan(k.ma, k.hetHanMs); }
  }
  if (req.headers.get('x-khach') !== '1') return null;
  // SEC4 (MON-06): tuyến sức khỏe chỉ đọc, không dữ liệu - máy theo dõi sẵn sàng (cron, dịch vụ ngoài) không bị chấm khách lạ.
  if (duong === '/api/suc-khoe' && req.method === 'GET') return null;
  const c = chamYeuCau(req);
  if (c.muc === 'sach') return null;
  const ghi = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  const tuChoi = ghi && c.muc === 'khach-la';
  hoan(ghiSuKien(db, { loai: tuChoi ? 'ghi-tu-khach-la' : 'khach-la', muc: c.muc, ip, quocGia: qg, thietBi, tuyen: `${req.method} ${duong}`, ua, chiTiet: { diem: c.diem, lyDo: c.lyDo } }, bayGio));
  return tuChoi ? phanHoiKhachLa() : null;
};

/** Mức sự kiện khiến thủy vân Tự động hiện cho thiết bị / IP (cùng cửa sổ 7 ngày với `tin_hieu`). */
export const MUC_CO = ['nghi', 'khach-la', 'chan'];

export const coCoAnNinh = async (db: CsdlGhi, thietBi: string | null, ip: string | null): Promise<boolean> => {
  if (!thietBi && !ip) return false;
  try {
    const [r] = await db.tatCa<{ n: number }>(
      "SELECT COUNT(*) AS n FROM su_kien_an_ninh WHERE muc IN ('nghi', 'khach-la', 'chan') AND luc > datetime('now', '-7 days') AND (thiet_bi_id = ?1 OR ip = ?2)", thietBi, ip);
    return (r?.n ?? 0) > 0;
  } catch { return false; }
};

/** Cron: sự kiện (kèm IP thô) quá 90 ngày; quy tắc chặn đã hết hạn quá 90 ngày. */
export const donAnNinh = (db: CsdlGhi) => db.chayLo([
  { sql: "DELETE FROM su_kien_an_ninh WHERE luc < datetime('now', '-90 days')", thamSo: [] },
  { sql: "DELETE FROM chan_ip WHERE het_han IS NOT NULL AND het_han < datetime('now', '-90 days')", thamSo: [] },
]).then(() => db.chayLo([{ sql: "DELETE FROM chan_ip WHERE huy_luc IS NOT NULL AND huy_luc < datetime('now', '-90 days')", thamSo: [] }]).catch(() => {}));

// ---------------------------------------------------------------- Studio (B3 danh sách + thêm + gỡ; Q2 sửa hạn; SEC3 = AN3 đầy đủ)

interface NguCanhAnNinh {
  db: CsdlGhi; email: string; quanTri: boolean; giamSat: boolean;
  /** AN1: quyền An ninh tách theo hành động (vắng = như trước AN1: xem = giamSat, chặn = quanTri). */
  anNinh?: { xem: boolean; chan: boolean };
  /** AN1: một dòng `kiem_toan` (trước / sau) chạy CÙNG LÔ với thay đổi. */
  kiemToan?: (hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown) => Lenh;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string, ma?: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
  url: URL;
  /** SEC3: IP của quản trị đang thao tác (không cho tự chặn mình) + `iat` phiên Access (thao tác nặng đòi phiên <= 5 phút). */
  ipQuanTri?: string | null; phienIat?: number; bayGio?: number;
}

// AN1: lược đồ thân yêu cầu (trường lạ -> 400). Kiểm sâu (IP / CIDR / quốc gia, hạn, lý do, chống chặn nhầm) ở lõi `canh-bao-chan.ts`.
const LD_CHAN: LuocDo = { kieu: 'doi-tuong', truong: {
  muc: { kieu: 'chu', tran: 64, batBuoc: true, ten: 'IP / mạng / quốc gia' }, gio: { kieu: 'so', min: 0, max: 8760, nguyen: true, ten: 'Hạn chặn (giờ)' },
  mau: { kieu: 'chu', tran: 20, ten: 'Mẫu lý do' }, lyDo: { kieu: 'chu', tran: 200, ten: 'Lý do' },
} };
const LD_HAN: LuocDo = { kieu: 'doi-tuong', truong: { gio: { kieu: 'so', min: 0, max: 8760, nguyen: true, ten: 'Hạn chặn (giờ)' } } };
const LD_HUY: LuocDo = { kieu: 'doi-tuong', truong: {
  ma: { kieu: 'mang', phanTu: { kieu: 'so', min: 1, max: 1e12, nguyen: true }, toiDa: 100, ten: 'Mã quy tắc' }, lyDo: { kieu: 'chu', tran: 200, batBuoc: true, ten: 'Lý do hủy' },
} };

/** Hạn chặn: số giờ 1..8760 (mặc định 24 - NAT chung cả trường / quán); 0 = vĩnh viễn. */
export const docGioChan = (x: unknown): number | null => {
  if (x === undefined || x === null || x === '') return 24;
  const n = Number(x);
  return Number.isInteger(n) && n >= 0 && n <= 8760 ? n : null;
};

/** Tách cờ xác nhận lần hai khỏi thân (lược đồ đóng không có kiểu boolean). */
const tachXacNhan = (b: Record<string, unknown>): { b: Record<string, unknown>; xacNhan: boolean } => {
  const { xacNhan, ...con } = b;
  return { b: con, xacNhan: xacNhan === true };
};

/**
 *   GET    /api/studio/chan-ip?v=2&q=&loai=&tt=&sap=&chieu=&trang=  [xem] trang 25 dòng + tổng (vắng `v=2`: mảng như trước SEC3)
 *   GET    /api/studio/chan-ip/xem?muc=      [xem] ƯỚC TÍNH ẢNH HƯỞNG: thiết bị trực tuyến (15 phút) + 24 giờ + phiên 90 ngày cùng IP / dải / quốc gia
 *   POST   /api/studio/chan-ip {muc, gio, mau, lyDo, xacNhan?}  [chan] mẫu lý do bắt buộc; mục rộng / quốc gia / vĩnh viễn -> 428 tới khi
 *          `xacNhan: true` VÀ phiên Access <= 5 phút
 *   PUT    /api/studio/chan-ip/:ma {gio, xacNhan?}  [chan] gia hạn (tính lại TỪ BÂY GIỜ, 0 = vĩnh viễn - cũng cần xác nhận lần hai)
 *   POST   /api/studio/chan-ip/huy {ma: number[], lyDo}    [chan] HỦY hàng loạt (giữ dòng + người hủy + lý do)
 *   DELETE /api/studio/chan-ip/:ma {lyDo}    [chan] hủy một quy tắc (như trên)
 *   GET    /api/studio/an-ninh/cho-phep, PUT {ds}  [xem / chan] DANH SÁCH CHO PHÉP (`cau_hinh` cho_phep_ip) - không bao giờ bị chặn
 *   GET    /api/studio/an-ninh?truoc=        [xem] 100 sự kiện mới nhất (phân trang theo id)
 */
export const xuLyAnNinhStudio = async (p: string[], m: string, c: NguCanhAnNinh): Promise<Response | null> => {
  const { db, ok, loi } = c;
  const bayGio = c.bayGio ?? Date.now();
  const xem = c.anNinh?.xem ?? c.giamSat; const duocChan = c.anNinh?.chan ?? c.quanTri;
  const kt = (h: string, d: string | null, truoc: unknown, sau: unknown): Lenh[] => (c.kiemToan ? [c.kiemToan(h, d, truoc, sau)] : []);
  if (p[0] === 'an-ninh' && p.length === 1) {
    if (m !== 'GET') return loi(405, 'Phương thức không hợp lệ.');
    if (!xem) return loi(403, 'Chỉ Quản trị / Giám sát xem được nhật ký an ninh.');
    const truoc = Number(c.url.searchParams.get('truoc'));
    return ok(await db.tatCa(
      `SELECT id, loai, muc, ip, quoc_gia AS quocGia, thiet_bi_id AS thietBi, tuyen, ua, chi_tiet AS chiTiet, luc FROM su_kien_an_ninh
        ${Number.isInteger(truoc) && truoc > 0 ? 'WHERE id < ?1' : ''} ORDER BY id DESC LIMIT 100`, ...(Number.isInteger(truoc) && truoc > 0 ? [truoc] : [])));
  }
  const docCp = async (): Promise<string[]> => docChoPhepTho((await db.tatCa<{ g: string }>("SELECT gia_tri AS g FROM cau_hinh WHERE khoa = 'cho_phep_ip'").catch(() => []))[0]?.g);
  if (p[0] === 'an-ninh' && p[1] === 'cho-phep' && p.length === 2) {
    if (!xem) return loi(403, 'Chỉ Quản trị / Giám sát xem được danh sách cho phép.');
    if (m === 'GET') return ok({ ds: await docCp(), ipCuaBan: c.ipQuanTri ?? null });
    if (m !== 'PUT') return loi(405, 'Phương thức không hợp lệ.');
    if (!duocChan) return loi(403, 'Vai trò của bạn không sửa được danh sách cho phép.');
    const r = docChoPhep((await c.than()).ds);
    if (laLoi(r)) return loi(400, r.loi);
    const cu = await docCp();
    await db.chayLo([
      ...kt('sua-cho-phep-ip', 'cho_phep_ip', cu, r.ds),
      { sql: "INSERT INTO cau_hinh (khoa, gia_tri, cap_nhat_luc, sua_boi) VALUES ('cho_phep_ip', ?1, datetime('now'), ?2) ON CONFLICT (khoa) DO UPDATE SET gia_tri = excluded.gia_tri, cap_nhat_luc = excluded.cap_nhat_luc, sua_boi = excluded.sua_boi", thamSo: [JSON.stringify(r.ds), c.email] },
      c.ghiNhatKy(c.email, 'sua-cho-phep-ip', 'cho_phep_ip', { so: r.ds.length }),
    ]);
    xoaBoDemChan();
    return ok({ ds: r.ds });
  }
  if (p[0] !== 'chan-ip') return null;
  if (!xem) return loi(403, 'Chỉ Quản trị / Giám sát xem được danh sách chặn.');
  if (m === 'GET' && p.length === 1) {
    if (c.url.searchParams.get('v') !== '2') {
      return ok(await db.tatCa("SELECT ma, cidr, quoc_gia AS quocGia, het_han AS hetHan, ly_do AS lyDo, boi, tao_luc AS taoLuc FROM chan_ip WHERE het_han IS NULL OR het_han > datetime('now', '-7 days') ORDER BY ma DESC LIMIT 500"));
    }
    const l = docLocChan(c.url.searchParams);
    const q = sqlDsChan(l, lucD1(bayGio));
    const [ds, [dem]] = await Promise.all([db.tatCa<DongChanIp>(q.sql, ...q.thamSo), db.tatCa<{ n: number }>(q.sqlDem, ...q.thamSo)]);
    const tong = Number(dem?.n ?? 0);
    return ok({ ds, tong, soTrang: soTrang(tong), loc: l });
  }
  if (m === 'GET' && p.length === 2 && p[1] === 'xem') {
    const mc = docMucChan(c.url.searchParams.get('muc'));
    if (laLoi(mc)) return loi(400, mc.loi);
    // Bảng nhỏ (truy cập 24 giờ / phiên 90 ngày, tối đa vài nghìn dòng) - lọc mạng ở đây; quốc gia lọc thẳng trong SQL.
    const [tc, tv] = await Promise.all([
      mc.quocGia
        ? db.tatCa<{ ip: string | null; tb: string; luc: string }>("SELECT ip, thiet_bi_id AS tb, luc FROM truy_cap WHERE luc > datetime('now', '-1 day') AND quoc_gia = ?1 LIMIT 20000", mc.quocGia)
        : db.tatCa<{ ip: string | null; tb: string; luc: string }>("SELECT ip, thiet_bi_id AS tb, luc FROM truy_cap WHERE luc > datetime('now', '-1 day') AND ip IS NOT NULL LIMIT 20000"),
      mc.quocGia
        ? db.tatCa<{ ip: string | null; tb: string | null }>("SELECT ip, thiet_bi_id AS tb FROM truy_vet WHERE quoc_gia = ?1 AND tao_luc > datetime('now', '-90 days') LIMIT 20000", mc.quocGia)
        : db.tatCa<{ ip: string | null; tb: string | null }>("SELECT ip, thiet_bi_id AS tb FROM truy_vet WHERE ip IS NOT NULL AND tao_luc > datetime('now', '-90 days') LIMIT 20000"),
    ]);
    const khop = (ip: string | null) => { if (!mc.c) return true; const d = ip ? docIp(ip) : null; return d ? trongCidr(d, mc.c) : false; };
    const tc2 = tc.filter((r) => khop(r.ip)); const tv2 = tv.filter((r) => khop(r.ip));
    const moc15 = lucD1(bayGio - 15 * 60_000);
    return ok({
      muc: mc.cidr ?? mc.quocGia, loai: mc.loai,
      tbTrucTuyen: new Set(tc2.filter((r) => r.luc >= moc15).map((r) => r.tb)).size, tb24h: new Set(tc2.map((r) => r.tb)).size,
      soPhien: tv2.length, soThietBi: new Set(tv2.map((r) => r.tb).filter(Boolean)).size,
    });
  }
  if (!duocChan) return loi(403, 'Vai trò của bạn không chặn / gỡ chặn được.');
  /** Thao tác nặng: cần `xacNhan` + phiên Access mới. null = được làm. */
  const canXacNhan = (lyDo: string[], xacNhan: boolean): Response | null => {
    if (!lyDo.length) return null;
    if (!xacNhan) return loi(428, `Cần xác nhận lần hai: ${lyDo.join(' ')}`, 'can-xac-nhan');
    if (!phienConMoi(c.phienIat ?? 0, bayGio)) return loi(428, 'Thao tác này cần phiên đăng nhập Cloudflare Access trong 5 phút gần nhất - đăng nhập lại rồi thử lại.', 'phien-cu');
    return null;
  };
  const huy = async (ma: number[], lyDoTho: unknown): Promise<Response> => {
    const lyDo = typeof lyDoTho === 'string' ? lyDoTho.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
    if (lyDo.length < 3) return loi(400, 'Ghi lý do hủy chặn (ít nhất 3 ký tự) - lưu vào nhật ký kiểm toán.');
    if (!ma.length) return loi(400, 'Chọn ít nhất một quy tắc.');
    const ds = await db.tatCa<{ ma: number; cidr: string | null; qg: string | null; hetHan: string | null; lyDo: string | null }>(
      `SELECT ma, cidr, quoc_gia AS qg, het_han AS hetHan, ly_do AS lyDo FROM chan_ip WHERE huy_luc IS NULL AND ma IN (${ma.map((_, i) => `?${i + 1}`).join(', ')})`, ...ma);
    if (!ds.length) return loi(404, 'Không có quy tắc nào còn hủy được (đã hủy / không tồn tại).');
    await db.chayLo([
      { sql: `UPDATE chan_ip SET huy_luc = datetime('now'), huy_boi = ?1, huy_ly_do = ?2 WHERE huy_luc IS NULL AND ma IN (${ds.map((_, i) => `?${i + 3}`).join(', ')})`, thamSo: [c.email, lyDo, ...ds.map((d) => d.ma)] },
      c.ghiNhatKy(c.email, 'huy-chan-ip', ds.map((d) => d.cidr ?? d.qg).join(', ').slice(0, 200), { ma: ds.map((d) => d.ma), lyDo }),
      ...kt('huy-chan-ip', ds.map((d) => `CB-${d.ma}`).join(', ').slice(0, 200), ds, { lyDo }),
    ]);
    xoaBoDemChan();
    return ok({ ma: ds.map((d) => d.ma) });
  };
  if (m === 'POST' && p.length === 1) {
    const { b, xacNhan } = tachXacNhan(await c.than());
    const kq = kiemDauVao<{ muc: string; gio: number | null; mau: string | null; lyDo: string | null }>(LD_CHAN, b);
    if (!kq.ok) return loi(400, kq.message);
    const t = kq.gt;
    const gio = docGioChan(t.gio);
    if (gio === null) return loi(400, 'Hạn chặn là số giờ 0..8760 (0 = vĩnh viễn).');
    const mc = docMucChan(t.muc);
    if (laLoi(mc)) return loi(400, mc.loi);
    const ly = docLyDoChan(t.mau, t.lyDo);
    if (laLoi(ly)) return loi(400, ly.loi);
    const nham = kiemChanNham(mc, gio, { ipQuanTri: c.ipQuanTri ?? null, choPhep: await docCp() });
    if (laLoi(nham)) return loi(400, nham.loi);
    const doi = canXacNhan(nham.xacNhan, xacNhan); if (doi) return doi;
    const [trung] = await db.tatCa<{ ma: number }>(
      `SELECT ma FROM chan_ip WHERE huy_luc IS NULL AND (het_han IS NULL OR het_han > ?1) AND ${mc.cidr ? 'cidr = ?2' : 'quoc_gia = ?2'} LIMIT 1`, lucD1(bayGio), mc.cidr ?? mc.quocGia);
    if (trung) return loi(409, `Đã có quy tắc đang hiệu lực CB-${trung.ma} cho mục này - dùng Gia hạn.`, 'trung');
    const [r] = await db.tatCa<{ ma: number }>(
      `INSERT INTO chan_ip (cidr, quoc_gia, het_han, ly_do, mau, boi) VALUES (?1, ?2, ${gio ? `datetime('now', '+${gio} hours')` : 'NULL'}, ?3, ?4, ?5) RETURNING ma`, mc.cidr, mc.quocGia, ly.lyDo, ly.mau, c.email);
    // Không ghi được nhật ký / kiểm toán thì gỡ lại quy tắc vừa thêm (chặn mà không có dấu vết là không chấp nhận).
    await db.chayLo([c.ghiNhatKy(c.email, 'chan-ip', mc.cidr ?? mc.quocGia, { ma: r.ma, gio, mau: ly.mau, lyDo: ly.lyDo }), ...kt('chan-ip', mc.cidr ?? mc.quocGia, null, { ma: r.ma, cidr: mc.cidr, quocGia: mc.quocGia, gio, mau: ly.mau, lyDo: ly.lyDo })])
      .catch(async (e) => { await db.chayLo([{ sql: 'DELETE FROM chan_ip WHERE ma = ?1', thamSo: [r.ma] }]).catch(() => {}); throw e; });
    xoaBoDemChan();
    return ok({ ma: r.ma, cidr: mc.cidr, quocGia: mc.quocGia, gio }, 201);
  }
  if (m === 'POST' && p.length === 2 && p[1] === 'huy') {
    const kq = kiemDauVao<{ ma: number[]; lyDo: string }>(LD_HUY, await c.than());
    if (!kq.ok) return loi(400, kq.message);
    return huy([...new Set(kq.gt.ma ?? [])], kq.gt.lyDo);
  }
  if (m === 'PUT' && p.length === 2) {
    const ma = Number(p[1]);
    if (!Number.isInteger(ma) || ma <= 0) return loi(400, 'Mã quy tắc không hợp lệ.');
    const { b, xacNhan } = tachXacNhan(await c.than());
    const kq = kiemDauVao<{ gio: number | null }>(LD_HAN, b);
    if (!kq.ok) return loi(400, kq.message);
    const gio = docGioChan(kq.gt.gio);
    if (gio === null) return loi(400, 'Hạn chặn là số giờ 0..8760 (0 = vĩnh viễn).');
    const [r] = await db.tatCa<{ cidr: string | null; qg: string | null; hetHan: string | null; huyLuc: string | null }>('SELECT cidr, quoc_gia AS qg, het_han AS hetHan, huy_luc AS huyLuc FROM chan_ip WHERE ma = ?1', ma);
    if (!r) return loi(404, 'Không có quy tắc này.');
    if (r.huyLuc) return loi(409, 'Quy tắc đã hủy - tạo quy tắc mới nếu cần chặn lại.', 'da-huy');
    const doi = canXacNhan(gio === 0 ? ['Chặn VĨNH VIỄN - chỉ gỡ được bằng tay.'] : [], xacNhan); if (doi) return doi;
    await db.chayLo([
      { sql: `UPDATE chan_ip SET het_han = ${gio ? `datetime('now', '+${gio} hours')` : 'NULL'} WHERE ma = ?1`, thamSo: [ma] },
      c.ghiNhatKy(c.email, 'sua-han-chan-ip', r.cidr ?? r.qg, { ma, gio }),
      ...kt('sua-han-chan-ip', r.cidr ?? r.qg, { ma, hetHan: r.hetHan }, { ma, gio }),
    ]);
    xoaBoDemChan();
    return ok({ ma, gio });
  }
  if (m === 'DELETE' && p.length === 2) {
    const ma = Number(p[1]);
    if (!Number.isInteger(ma) || ma <= 0) return loi(400, 'Mã quy tắc không hợp lệ.');
    return huy([ma], (await c.than()).lyDo);
  }
  return loi(405, 'Phương thức không hợp lệ.');
};

