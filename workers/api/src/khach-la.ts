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
import { kiemDauVao, type LuocDo } from '../../../src/loi/kiem-dau-vao';
import {
  bienDichChan, chamDiemKhach, chuanHoaCidr, cidrQuaRong, docCidr, docIp, khopChan, maChan, nenGhi, trongCidr, type BoChan, type KetQuaKhach, type QuyTacChan,
} from '../../../src/loi/khach-la';

export interface SuKienAnNinh { loai: string; muc: 'thong-tin' | 'nghi' | 'khach-la' | 'chan'; ip: string | null; quocGia: string | null; thietBi?: string | null; tuyen: string; ua: string | null; chiTiet?: unknown }

const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
export const BO_DEM_MS = 60_000;

let boDem: { luc: number; bo: BoChan } | null = null;
const daGhi = new Map<string, number>();

/** Studio thêm / gỡ quy tắc: isolate này đọc lại ngay; phép thử dùng để bắt đầu sạch. */
export const xoaBoDemChan = (): void => { boDem = null; daGhi.clear(); };

export const layBoChan = async (db: CsdlGhi, bayGio = Date.now()): Promise<BoChan> => {
  if (boDem && bayGio - boDem.luc < BO_DEM_MS) return boDem.bo;
  try {
    const ds = await db.tatCa<QuyTacChan>("SELECT ma, cidr, quoc_gia AS quocGia, het_han AS hetHan FROM chan_ip WHERE het_han IS NULL OR het_han > datetime('now')");
    boDem = { luc: bayGio, bo: bienDichChan(ds) };
  } catch {
    // Bảng chưa có (migration chưa áp) / D1 lỗi: giữ bản cũ, thử lại sau 60 s.
    boDem = { luc: bayGio, bo: boDem?.bo ?? { ds: [] } };
  }
  return boDem.bo;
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
    if (k) { hoan(ghiSuKien(db, { loai: 'ip-bi-chan', muc: 'chan', ip, quocGia: qg, thietBi, tuyen: `${req.method} ${duong}`, ua, chiTiet: { quyTac: maChan(k.ma) } }, bayGio)); return phanHoiChan(k.ma, k.hetHanMs); }
  }
  if (req.headers.get('x-khach') !== '1') return null;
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
]);

// ---------------------------------------------------------------- Studio (giao diện đầy đủ ở Q2; B3 có danh sách + thêm + gỡ)

interface NguCanhAnNinh {
  db: CsdlGhi; email: string; quanTri: boolean; giamSat: boolean;
  /** AN1: quyền An ninh tách theo hành động (vắng = như trước AN1: xem = giamSat, chặn = quanTri). */
  anNinh?: { xem: boolean; chan: boolean };
  /** AN1: một dòng `kiem_toan` (trước / sau) chạy CÙNG LÔ với thay đổi. */
  kiemToan?: (hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown) => Lenh;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
  url: URL;
}

// AN1: lược đồ thân yêu cầu (trường lạ -> 400). Kiểm sâu (IP / CIDR / quốc gia, hạn) vẫn ở dưới.
const LD_CHAN: LuocDo = { kieu: 'doi-tuong', truong: { muc: { kieu: 'chu', tran: 64, batBuoc: true, ten: 'IP / mạng / quốc gia' }, gio: { kieu: 'so', min: 0, max: 8760, nguyen: true, ten: 'Hạn chặn (giờ)' }, lyDo: { kieu: 'chu', tran: 200, ten: 'Lý do' } } };
const LD_HAN: LuocDo = { kieu: 'doi-tuong', truong: { gio: { kieu: 'so', min: 0, max: 8760, nguyen: true, ten: 'Hạn chặn (giờ)' } } };

/** Hạn chặn: số giờ 1..8760 (mặc định 24 - NAT chung cả trường / quán); 0 = vĩnh viễn. */
export const docGioChan = (x: unknown): number | null => {
  if (x === undefined || x === null || x === '') return 24;
  const n = Number(x);
  return Number.isInteger(n) && n >= 0 && n <= 8760 ? n : null;
};

/**
 *   GET    /api/studio/chan-ip               [quan-tri, giam-sat] quy tắc còn hiệu lực + đã hết hạn 7 ngày
 *   GET    /api/studio/chan-ip/xem?muc=      [quan-tri, giam-sat] số thiết bị / phiên dùng IP / mạng đó 90 ngày (xem TRƯỚC khi chặn)
 *   POST   /api/studio/chan-ip {muc, gio, lyDo}  [quan-tri] muc = IP / CIDR / mã quốc gia 2 chữ
 *   PUT    /api/studio/chan-ip/:ma {gio}     [quan-tri] sửa hạn (Q2): tính lại TỪ BÂY GIỜ, 0 = vĩnh viễn
 *   DELETE /api/studio/chan-ip/:ma           [quan-tri]
 *   GET    /api/studio/an-ninh?truoc=        [quan-tri, giam-sat] 100 sự kiện mới nhất (phân trang theo id)
 */
export const xuLyAnNinhStudio = async (p: string[], m: string, c: NguCanhAnNinh): Promise<Response | null> => {
  const { db, ok, loi } = c;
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
  if (p[0] !== 'chan-ip') return null;
  if (!xem) return loi(403, 'Chỉ Quản trị / Giám sát xem được danh sách chặn.');
  if (m === 'GET' && p.length === 1) {
    return ok(await db.tatCa("SELECT ma, cidr, quoc_gia AS quocGia, het_han AS hetHan, ly_do AS lyDo, boi, tao_luc AS taoLuc FROM chan_ip WHERE het_han IS NULL OR het_han > datetime('now', '-7 days') ORDER BY ma DESC LIMIT 500"));
  }
  if (m === 'GET' && p.length === 2 && p[1] === 'xem') {
    const cidr = chuanHoaCidr(c.url.searchParams.get('muc'));
    if (!cidr) return loi(400, 'Không phải IP / CIDR hợp lệ.');
    // IP đơn: so khớp thẳng; mạng: lọc ở đây (bảng nhỏ, tối đa vài nghìn dòng 90 ngày).
    const ds = await db.tatCa<{ ip: string; tb: string | null }>("SELECT ip, thiet_bi_id AS tb FROM truy_vet WHERE ip IS NOT NULL AND tao_luc > datetime('now', '-90 days') LIMIT 20000");
    const cd = docCidr(cidr)!;
    const khop = ds.filter((r) => { const ip = docIp(r.ip); return ip ? trongCidr(ip, cd) : false; });
    return ok({ muc: cidr, soPhien: khop.length, soThietBi: new Set(khop.map((r) => r.tb).filter(Boolean)).size });
  }
  if (!duocChan) return loi(403, 'Vai trò của bạn không chặn / gỡ chặn được.');
  if (m === 'POST' && p.length === 1) {
    const kq = kiemDauVao<{ muc: string; gio: number | null; lyDo: string | null }>(LD_CHAN, await c.than());
    if (!kq.ok) return loi(400, kq.message);
    const t = kq.gt;
    const tho = String(t.muc ?? '').trim();
    const gio = docGioChan(t.gio);
    if (gio === null) return loi(400, 'Hạn chặn là số giờ 0..8760 (0 = vĩnh viễn).');
    const lyDo = typeof t.lyDo === 'string' ? t.lyDo.replace(/\s+/g, ' ').trim().slice(0, 200) || null : null;
    let cidr: string | null = null; let qg: string | null = null;
    if (/^[A-Za-z]{2}$/.test(tho)) qg = tho.toUpperCase();
    else {
      const cd = docCidr(tho);
      if (!cd) return loi(400, 'Nhập IP (1.2.3.4, 2001:db8::1), mạng CIDR (1.2.3.0/24) hoặc mã quốc gia 2 chữ (vd CN).');
      if (cidrQuaRong(cd)) return loi(400, 'Mạng quá rộng (IPv4 nhỏ hơn /8, IPv6 nhỏ hơn /16) - dễ chặn nhầm cả nước.');
      cidr = chuanHoaCidr(tho);
    }
    if (qg === 'VN') return loi(400, 'Không chặn cả Việt Nam - người chơi chính ở đây.');
    const [r] = await db.tatCa<{ ma: number }>(
      `INSERT INTO chan_ip (cidr, quoc_gia, het_han, ly_do, boi) VALUES (?1, ?2, ${gio ? `datetime('now', '+${gio} hours')` : 'NULL'}, ?3, ?4) RETURNING ma`, cidr, qg, lyDo, c.email);
    // Không ghi được nhật ký / kiểm toán thì gỡ lại quy tắc vừa thêm (chặn mà không có dấu vết là không chấp nhận).
    await db.chayLo([c.ghiNhatKy(c.email, 'chan-ip', cidr ?? qg, { ma: r.ma, gio, lyDo }), ...kt('chan-ip', cidr ?? qg, null, { ma: r.ma, cidr, quocGia: qg, gio, lyDo })])
      .catch(async (e) => { await db.chayLo([{ sql: 'DELETE FROM chan_ip WHERE ma = ?1', thamSo: [r.ma] }]).catch(() => {}); throw e; });
    xoaBoDemChan();
    return ok({ ma: r.ma, cidr, quocGia: qg, gio }, 201);
  }
  if (m === 'PUT' && p.length === 2) {
    const ma = Number(p[1]);
    if (!Number.isInteger(ma) || ma <= 0) return loi(400, 'Mã quy tắc không hợp lệ.');
    const kq = kiemDauVao<{ gio: number | null }>(LD_HAN, await c.than());
    if (!kq.ok) return loi(400, kq.message);
    const gio = docGioChan(kq.gt.gio);
    if (gio === null) return loi(400, 'Hạn chặn là số giờ 0..8760 (0 = vĩnh viễn).');
    const [r] = await db.tatCa<{ cidr: string | null; qg: string | null; hetHan: string | null }>('SELECT cidr, quoc_gia AS qg, het_han AS hetHan FROM chan_ip WHERE ma = ?1', ma);
    if (!r) return loi(404, 'Không có quy tắc này.');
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
    const [r] = await db.tatCa<{ cidr: string | null; qg: string | null; hetHan: string | null; lyDo: string | null }>('SELECT cidr, quoc_gia AS qg, het_han AS hetHan, ly_do AS lyDo FROM chan_ip WHERE ma = ?1', ma);
    if (!r) return loi(404, 'Không có quy tắc này.');
    await db.chayLo([{ sql: 'DELETE FROM chan_ip WHERE ma = ?1', thamSo: [ma] }, c.ghiNhatKy(c.email, 'go-chan-ip', r.cidr ?? r.qg, { ma }), ...kt('go-chan-ip', r.cidr ?? r.qg, { ma, ...r }, null)]);
    xoaBoDemChan();
    return ok({ ma });
  }
  return loi(405, 'Phương thức không hợp lệ.');
};
