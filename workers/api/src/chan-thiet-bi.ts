/**
 * MÃ THIẾT BỊ + CHẶN LEO THANG (phase AN-A, 12/11/2026). Lõi thuần `src/loi/ma-thiet-bi.ts`; bảng D1 `chan_thiet_bi`, `vi_pham_tan_suat`
 * (migration 0023), quy tắc IP tự động ghi vào `chan_ip` có sẵn (boi = 'tu-dong').
 *
 *   POST /api/ma-thiet-bi {tinHieu, rui}   -> { ma: '#XXXX-XXXX', diem } + cookie `__Host-tb` (ký); bị chặn -> 403 `chanTb`
 *   GET  /api/kiem-trang                   -> CHỈ Pages Function `_middleware.js` gọi qua service binding (không có trong danh sách
 *                                             tuyến của `functions/api/[[path]].js`): đếm LƯỢT TẢI TRANG theo mã / IP, trả 200 / 403 `chanTb`
 *   (mọi request có `x-khach: 1`)          -> đếm REQUEST API theo mã (cookie) + theo IP; vượt -> leo bậc (D1) -> 403 `chanTb`
 *
 * Studio (sau Access + vai trò; quyền An ninh tách theo hành động như AN1, mọi thay đổi có kiểm toán):
 *   GET  /api/studio/chan-thiet-bi                  [xem]    chặn còn hạn + đã hết / đã mở 7 ngày
 *   GET  /api/studio/chan-thiet-bi/cau-hinh          [xem]    ngưỡng + bậc;  PUT [nguong]  (`cau_hinh` khóa `chan_thiet_bi`)
 *   GET  /api/studio/chan-thiet-bi/:ma               [xem]    trạng thái + 50 vi phạm + 20 phiên gần nhất của mã
 *   POST /api/studio/chan-thiet-bi {ma, gio, lyDo}   [chan]   chặn bằng tay
 *   POST /api/studio/chan-thiet-bi/:ma/mo {lyDo}     [chan; bậc 4 CHỈ quan-tri]  mở khóa sớm, BẮT BUỘC lý do
 *
 * Đếm trong isolate (`CuaSoTruot`) - KHÔNG D1 mỗi request; danh sách chặn + cấu hình đọc D1 tối đa 30 / 60 giây một lần mỗi isolate.
 * Isolate khác nhau đếm riêng: kẻ tấn công trải đều qua nhiều điểm Cloudflare thì được nhiều hơn ngưỡng - chấp nhận ở gói free
 * (Durable Object mỗi request = gấp đôi số request bị tính). Lỗi D1 -> CHO QUA (không khóa người chơi vì bộ đếm hỏng).
 */
import type { CsdlGhi, Lenh } from './csdl';
import { NGUON_DUOC } from './danh-tinh';
import { ghiSuKien, ipCua, quocGiaCua, xoaBoDemChan } from './khach-la';
import {
  bacKeTiep, CHAN_MAC_DINH, CuaSoTruot, datCookieMa, diemRuiRo, dinhDangMaThietBi, docCauHinhChan, docTinHieu, laMaThietBi, loiCauHinhChan,
  maTuBam, tachCookieMa, thongDiepMa, type CauHinhChan, type DauHieuRuiRo,
} from '../../../src/loi/ma-thiet-bi';
import { chuanHoaMa } from '../../../src/loi/thuy-van';

export interface MoiTruongChan { PHIEN_KHOA?: string; MA_TB_KHOA?: string }
type Hoan = (p: Promise<unknown>) => void;

const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b: unknown, status = 200, them: Record<string, string> = {}) => new Response(JSON.stringify(b), { status, headers: { ...HDR, ...them } });

/** Bí mật HMAC của mã: `MA_TB_KHOA` nếu đặt riêng, không thì dùng `PHIEN_KHOA` (đã có ở cả hai Worker) với tiền tố thông điệp khác. */
const khoaCua = (env: MoiTruongChan): string | null => env.MA_TB_KHOA || env.PHIEN_KHOA || null;

const b64url = (b: ArrayBuffer): string => btoa(Array.from(new Uint8Array(b), (x) => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// Khóa đã nạp giữ trong isolate: `importKey` mỗi request tốn CPU (Workers Free trần 10 ms CPU / request).
let khoaNap: { tho: string; k: Promise<CryptoKey> } | null = null;
const hmac = async (khoa: string, du: string): Promise<ArrayBuffer> => {
  if (khoaNap?.tho !== khoa) khoaNap = { tho: khoa, k: crypto.subtle.importKey('raw', new TextEncoder().encode(khoa), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) };
  return crypto.subtle.sign('HMAC', await khoaNap.k, new TextEncoder().encode(du));
};
const bang = (a: string, b: string): boolean => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i += 1) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };

export const kyMa = async (ma: string, khoa: string): Promise<string> => `${ma}.${b64url(await hmac(khoa, `mtb-ky:${ma}`)).slice(0, 32)}`;
/** Mã trong cookie `__Host-tb` nếu chữ ký đúng. */
export const docMaCookie = async (header: string | null, khoa: string | null): Promise<string | null> => {
  const c = tachCookieMa(header);
  if (!c || !khoa) return null;
  const dung = (await kyMa(c.ma, khoa)).split('.')[1];
  return bang(c.ky, dung) ? c.ma : null;
};
/** Mã TÍNH từ tín hiệu + tiền tố IP. */
export const tinhMa = async (khoa: string, thongDiep: string): Promise<string> => maTuBam(new Uint8Array(await hmac(khoa, `mtb:${thongDiep}`)));

// ---------------------------------------------------------------- trạng thái isolate
const dem = new CuaSoTruot(5000);
let boDemChan: { luc: number; ds: Map<string, { den: number; muc: number }> } | null = null;
let boDemCh: { luc: number; ch: CauHinhChan } | null = null;
export const BO_DEM_CHAN_MS = 30_000;
export const BO_DEM_CH_MS = 60_000;

/** Studio sửa / phép thử: đọc lại ngay ở isolate này. */
export const xoaBoDemChanTb = (tatCa = false): void => { boDemChan = null; boDemCh = null; if (tatCa) dem.xoa(); };

const lucD1 = (ms: number): string => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
const msD1 = (s: string): number => Date.parse(`${s.replace(' ', 'T')}Z`);

export const layCauHinhChan = async (db: CsdlGhi, bayGio: number): Promise<CauHinhChan> => {
  if (boDemCh && bayGio - boDemCh.luc < BO_DEM_CH_MS) return boDemCh.ch;
  try {
    const [r] = await db.tatCa<{ g: string }>("SELECT gia_tri AS g FROM cau_hinh WHERE khoa = 'chan_thiet_bi'");
    boDemCh = { luc: bayGio, ch: docCauHinhChan(r ? JSON.parse(r.g) : null) };
  } catch { boDemCh = { luc: bayGio, ch: boDemCh?.ch ?? CHAN_MAC_DINH }; }
  return boDemCh.ch;
};

const layDsChan = async (db: CsdlGhi, bayGio: number) => {
  if (boDemChan && bayGio - boDemChan.luc < BO_DEM_CHAN_MS) return boDemChan.ds;
  try {
    const ds = await db.tatCa<{ ma: string; den: string; muc: number }>('SELECT ma_tb AS ma, het_han AS den, muc FROM chan_thiet_bi WHERE het_han > ?1', lucD1(bayGio));
    boDemChan = { luc: bayGio, ds: new Map(ds.map((r) => [r.ma, { den: msD1(r.den), muc: Number(r.muc) }])) };
  } catch { boDemChan = { luc: bayGio, ds: boDemChan?.ds ?? new Map() }; }
  return boDemChan.ds;
};

export const thanChanTb = (ma: string | null, denMs: number, muc: number, ip = false) => ({
  status: 'error', message: 'Tạm dừng truy cập: quá nhiều yêu cầu trong thời gian ngắn.',
  chanTb: { ma, den: new Date(denMs).toISOString(), muc, ip },
});
export const phanHoiChanTb = (ma: string | null, denMs: number, muc: number, ip = false): Response =>
  json(thanChanTb(ma, denMs, muc, ip), 403, { 'x-chan-tb': ma ? dinhDangMaThietBi(ma) : 'ip', 'retry-after': String(Math.max(1, Math.ceil((denMs - Date.now()) / 1000))) });

/** Mã đang bị chặn (bộ đệm 30 s) -> { den, muc } hoặc null. */
export const maDangChan = async (db: CsdlGhi, ma: string, bayGio: number) => {
  const c = (await layDsChan(db, bayGio)).get(ma);
  return c && c.den > bayGio ? c : null;
};

/**
 * Ghi MỘT vi phạm + áp bậc. Mã: upsert `chan_thiet_bi` (chỉ KÉO DÀI hạn, không rút ngắn hạn đang có). IP: thêm quy tắc `chan_ip`
 * (`boi = 'tu-dong'`) - Worker api + phòng chơi đã đọc bảng đó. `ch.bat = false` -> chỉ ghi vi phạm, không chặn.
 *
 * SEC5: `loai = 'bay'` (tuyến bẫy) + `mucToiThieu` = bậc SÀN cho lần này (bẫy vào thẳng bậc 2, không có bậc 1 "nhắc nhở"); `theoIp`
 * tách khỏi `loai` vì một vi phạm bẫy có thể tính theo IP (máy quét không mang cookie mã thiết bị).
 */
export const apViPham = async (db: CsdlGhi, v: { ma: string | null; ip: string | null; loai: 'api' | 'trang' | 'ip' | 'bay'; dem: number; lyDo?: string; mucToiThieu?: 1 | 2 | 3 | 4; theoIp?: boolean }, ch: CauHinhChan, bayGio: number) => {
  const theoIp = v.theoIp ?? v.loai === 'ip';
  const [lich] = await db.tatCa<{ lan: number; bac3: number }>(
    theoIp
      ? "SELECT SUM(CASE WHEN luc > ?2 THEN 1 ELSE 0 END) AS lan, MAX(CASE WHEN muc >= 3 THEN 1 ELSE 0 END) AS bac3 FROM vi_pham_tan_suat WHERE loai IN ('ip', 'bay') AND ip = ?1 AND luc > ?3"
      : "SELECT SUM(CASE WHEN luc > ?2 THEN 1 ELSE 0 END) AS lan, MAX(CASE WHEN muc >= 3 THEN 1 ELSE 0 END) AS bac3 FROM vi_pham_tan_suat WHERE loai IN ('api', 'trang', 'tay', 'bay') AND ma_tb = ?1 AND luc > ?3",
    theoIp ? v.ip : v.ma, lucD1(bayGio - 24 * 3_600_000), lucD1(bayGio - 90 * 24 * 3_600_000));
  const tho = bacKeTiep(Number(lich?.lan ?? 0) + 1, Number(lich?.bac3 ?? 0) === 1, ch);
  const muc = Math.max(tho.muc, v.mucToiThieu ?? 1) as 1 | 2 | 3 | 4;
  const bac = muc === tho.muc ? tho : { muc, phut: ch.phut[muc - 1], chiQuanTri: muc === 4 };
  const den = bayGio + bac.phut * 60_000;
  const lenh: Lenh[] = [{ sql: 'INSERT INTO vi_pham_tan_suat (ma_tb, ip, loai, dem, muc, luc) VALUES (?1, ?2, ?3, ?4, ?5, ?6)', thamSo: [v.ma, v.ip, v.loai, v.dem, bac.muc, lucD1(bayGio)] }];
  if (ch.bat && !theoIp && v.ma) {
    lenh.push({
      sql: `INSERT INTO chan_thiet_bi (ma_tb, muc, het_han, chi_quan_tri, ly_do, boi, tao_luc, cap_nhat_luc) VALUES (?1, ?2, ?3, ?4, ?5, 'tu-dong', ?6, ?6)
            ON CONFLICT (ma_tb) DO UPDATE SET muc = excluded.muc, het_han = MAX(chan_thiet_bi.het_han, excluded.het_han), chi_quan_tri = excluded.chi_quan_tri,
              ly_do = excluded.ly_do, boi = 'tu-dong', cap_nhat_luc = excluded.cap_nhat_luc, mo_boi = NULL, mo_ly_do = NULL, mo_luc = NULL`,
      thamSo: [v.ma, bac.muc, lucD1(den), bac.chiQuanTri ? 1 : 0, v.lyDo ?? `Vượt ${v.dem} ${v.loai === 'trang' ? 'lượt tải trang' : 'request'} / phút`, lucD1(bayGio)],
    });
  }
  if (ch.bat && theoIp && v.ip) {
    lenh.push({ sql: 'INSERT INTO chan_ip (cidr, quoc_gia, het_han, ly_do, boi) VALUES (?1, NULL, ?2, ?3, ?4)', thamSo: [v.ip, lucD1(den), `Tự động: ${v.lyDo ?? `vượt ${v.dem} request / phút`} (bậc ${bac.muc})`, 'tu-dong'] });
  }
  await db.chayLo(lenh);
  // Quy tắc IP mới: `kiemKhach` của isolate này đọc lại ngay (isolate khác <= 60 s, trong lúc đó vẫn bị 403 ở đây lần đầu).
  if (ch.bat && theoIp) xoaBoDemChan();
  if (ch.bat && !theoIp && v.ma && boDemChan) {
    const cu = boDemChan.ds.get(v.ma);
    boDemChan.ds.set(v.ma, { den: Math.max(den, cu?.den ?? 0), muc: bac.muc });
  }
  return { ...bac, den };
};

/**
 * Kiểm ở ĐẦU Worker api (sau `kiemKhach`). Chỉ yêu cầu từ NGƯỜI CHƠI (`x-khach: 1` do Pages Function đặt) - cron, "Chơi thử" của studio,
 * tuyến studio thì không đếm. `null` = đi tiếp.
 */
export const kiemChanTb = async (req: Request, db: CsdlGhi, env: MoiTruongChan, hoan: Hoan, bayGio = Date.now()): Promise<Response | null> => {
  const duong = new URL(req.url).pathname;
  if (duong.startsWith('/api/studio/') || req.headers.get('x-khach') !== '1') return null;
  try {
    const ma = await docMaCookie(req.headers.get('cookie'), khoaCua(env));
    const ip = ipCua(req);
    const ch = await layCauHinhChan(db, bayGio);
    if (ma) {
      const c = await maDangChan(db, ma, bayGio);
      if (c) return phanHoiChanTb(ma, c.den, c.muc);
    }
    const trang = duong === '/api/kiem-trang';
    const gioi = trang ? ch.trangPhut : ch.apiPhut;
    const ghiSk = (loai: string, muc: 1 | 2 | 3 | 4, n: number) => hoan(ghiSuKien(db, {
      loai, muc: 'chan', ip, quocGia: quocGiaCua(req), thietBi: ma, tuyen: `${req.method} ${duong}`, ua: req.headers.get('user-agent'), chiTiet: { dem: n, bac: muc },
    }, bayGio));
    if (ma) {
      const k = `${trang ? 'trang' : 'api'}|${ma}`;
      const n = dem.dem(k, bayGio);
      if (dem.vuotLanDau(k, n, gioi)) {
        const b = await apViPham(db, { ma, ip, loai: trang ? 'trang' : 'api', dem: n }, ch, bayGio);
        ghiSk('chan-thiet-bi', b.muc, n);
        if (ch.bat) return phanHoiChanTb(ma, b.den, b.muc);
      }
    }
    // Theo IP chỉ khi vượt RẤT xa ngưỡng (CGNAT) - kể cả yêu cầu không có cookie mã (curl, bản trang cũ).
    if (ip) {
      const k = `${trang ? 'trang' : 'api'}|ip|${ip}`;
      const n = dem.dem(k, bayGio);
      if (dem.vuotLanDau(k, n, gioi * ch.heSoIp)) {
        const b = await apViPham(db, { ma: null, ip, loai: 'ip', dem: n }, ch, bayGio);
        ghiSk('chan-ip-tu-dong', b.muc, n);
        if (ch.bat) return phanHoiChanTb(null, b.den, b.muc, true);
      }
    }
  } catch { /* D1 lỗi: cho qua */ }
  return null;
};

// ---------------------------------------------------------------- tuyến người chơi
export const xuLyMaThietBi = async (req: Request, db: CsdlGhi, env: MoiTruongChan, hoan: Hoan, bayGio = Date.now()): Promise<Response | null> => {
  const duong = new URL(req.url).pathname;
  if (duong === '/api/kiem-trang') {
    // Đã đếm + kiểm chặn ở `kiemChanTb` (đi trước); tới đây là được đi tiếp.
    return req.method === 'GET' ? json({ status: 'success', data: { chan: null } }) : json({ status: 'error', message: 'Phương thức không hợp lệ.' }, 405);
  }
  if (duong !== '/api/ma-thiet-bi') return null;
  if (req.method !== 'POST') return json({ status: 'error', message: 'Phương thức không hợp lệ.' }, 405);
  if (!NGUON_DUOC.some((r) => r.test(req.headers.get('origin') ?? ''))) return json({ status: 'error', message: 'Nguồn gọi không hợp lệ.' }, 403);
  const khoa = khoaCua(env);
  if (!khoa) return json({ status: 'error', message: 'Máy chủ chưa sẵn sàng.' }, 503);
  let tho: { tinHieu?: unknown; rui?: DauHieuRuiRo } = {};
  try { const t = await req.text(); if (t.length <= 2048) tho = JSON.parse(t); } catch { /* rỗng */ }
  const t = docTinHieu(tho.tinHieu);
  const ip = ipCua(req);
  const tinh = await tinhMa(khoa, thongDiepMa(t, ip));
  const cookie = await docMaCookie(req.headers.get('cookie'), khoa);
  // Cookie hợp lệ thì GIỮ mã cũ (đổi mạng không đổi mã); không có cookie (xóa dữ liệu trang / trình duyệt khác) thì mã tính lại
  // từ tín hiệu - cùng máy, cùng mạng ra cùng mã nên xóa cookie không thoát được lệnh chặn.
  const ma = cookie ?? tinh;
  const datLai = { 'set-cookie': datCookieMa(await kyMa(ma, khoa)) };
  for (const m of cookie && cookie !== tinh ? [cookie, tinh] : [ma]) {
    const c = await maDangChan(db, m, bayGio).catch(() => null);
    if (c) return json(thanChanTb(m, c.den, c.muc), 403, { 'set-cookie': datCookieMa(await kyMa(m, khoa)), 'x-chan-tb': dinhDangMaThietBi(m) });
  }
  const r = tho.rui && typeof tho.rui === 'object' ? tho.rui : {};
  const ua = req.headers.get('user-agent') ?? '';
  const diem = diemRuiRo({
    webdriver: r.webdriver === true, headless: r.headless === true, uaHeadless: /headless/i.test(ua), khongGpu: !t.gpu, khongNgonNgu: !t.ngonNgu,
  });
  const ch = await layCauHinhChan(db, bayGio);
  if (diem >= ch.nguongRuiRo) {
    hoan(ghiSuKien(db, { loai: 'rui-ro-cao', muc: 'nghi', ip, quocGia: quocGiaCua(req), thietBi: ma, tuyen: 'POST /api/ma-thiet-bi', ua, chiTiet: { diem } }, bayGio));
  }
  return json({ status: 'success', data: { ma: dinhDangMaThietBi(ma), diem } }, 200, datLai);
};

/** Mã thiết bị của yêu cầu (cookie ký) - cho thủy vân / truy vết. */
export const maCuaYeuCau = (req: Request, env: MoiTruongChan): Promise<string | null> => docMaCookie(req.headers.get('cookie'), khoaCua(env));

/** Cron: vi phạm (kèm IP thô) quá 90 ngày; dòng chặn đã hết hạn quá 90 ngày. */
export const donChanTb = (db: CsdlGhi) => db.chayLo([
  { sql: "DELETE FROM vi_pham_tan_suat WHERE luc < datetime('now', '-90 days')", thamSo: [] },
  { sql: "DELETE FROM chan_thiet_bi WHERE het_han < datetime('now', '-90 days')", thamSo: [] },
]);

// ---------------------------------------------------------------- studio
interface NguCanh {
  db: CsdlGhi; email: string; quanTri: boolean; bayGio: number;
  anNinh: { xem: boolean; chan: boolean; nguong: boolean };
  kiemToan: (hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown) => Lenh;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
}

const docLyDo = (x: unknown): string | null => (typeof x === 'string' ? x.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 200) : '') || null;
const CHON_CHAN = `SELECT ma_tb AS ma, muc, het_han AS hetHan, chi_quan_tri AS chiQuanTri, ly_do AS lyDo, boi, tao_luc AS taoLuc, cap_nhat_luc AS capNhatLuc,
  mo_boi AS moBoi, mo_ly_do AS moLyDo, mo_luc AS moLuc FROM chan_thiet_bi`;

export const xuLyChanTbStudio = async (p: string[], m: string, c: NguCanh): Promise<Response | null> => {
  if (p[0] !== 'chan-thiet-bi') return null;
  const { db, ok, loi } = c;
  if (!c.anNinh.xem) return loi(403, 'Vai trò của bạn không xem được danh sách chặn thiết bị.');
  if (p.length === 1 && m === 'GET') {
    return ok(await db.tatCa(`${CHON_CHAN} WHERE het_han > ?1 ORDER BY cap_nhat_luc DESC LIMIT 500`, lucD1(c.bayGio - 7 * 24 * 3_600_000)));
  }
  if (p.length === 2 && p[1] === 'cau-hinh') {
    if (m === 'GET') { boDemCh = null; return ok(await layCauHinhChan(db, c.bayGio)); }
    if (m !== 'PUT') return loi(405, 'Phương thức không hợp lệ.');
    if (!c.anNinh.nguong) return loi(403, 'Vai trò của bạn không đổi được ngưỡng chặn.');
    const tho = await c.than();
    const sai = loiCauHinhChan(tho);
    if (sai) return loi(400, sai);
    const moi = docCauHinhChan(tho);
    boDemCh = null;
    const cu = await layCauHinhChan(db, c.bayGio);
    await db.chayLo([
      c.kiemToan('sua-chan-tu-dong', 'chan_thiet_bi', cu, moi),
      { sql: "INSERT INTO cau_hinh (khoa, gia_tri, cap_nhat_luc, sua_boi) VALUES ('chan_thiet_bi', ?1, datetime('now'), ?2) ON CONFLICT (khoa) DO UPDATE SET gia_tri = excluded.gia_tri, cap_nhat_luc = excluded.cap_nhat_luc, sua_boi = excluded.sua_boi", thamSo: [JSON.stringify(moi), c.email] },
      c.ghiNhatKy(c.email, 'sua-chan-tu-dong', 'chan_thiet_bi', moi),
    ]);
    boDemCh = null;
    return ok(moi);
  }
  if (p.length === 1 && m === 'POST') {
    if (!c.anNinh.chan) return loi(403, 'Vai trò của bạn không chặn / mở chặn được.');
    const t = await c.than();
    const la = Object.keys(t).find((k) => !['ma', 'gio', 'lyDo'].includes(k));
    if (la !== undefined) return loi(400, `Trường lạ: ${la.slice(0, 40)}.`);
    const ma = typeof t.ma === 'string' ? chuanHoaMa(t.ma) : null;
    if (!ma || !laMaThietBi(ma)) return loi(400, 'Mã thiết bị gồm 8 ký tự (vd #K7Q2-M9XA).');
    const gio = Number(t.gio);
    if (!Number.isInteger(gio) || gio < 1 || gio > 8760) return loi(400, 'Hạn chặn là số giờ 1..8760.');
    const lyDo = docLyDo(t.lyDo);
    if (!lyDo || lyDo.length < 3) return loi(400, 'Cần lý do chặn (ít nhất 3 ký tự) - ghi vào nhật ký kiểm toán.');
    const muc = gio <= 1 ? 2 : gio <= 7 * 24 ? 3 : 4;
    const den = lucD1(c.bayGio + gio * 3_600_000);
    const [truoc] = await db.tatCa(`${CHON_CHAN} WHERE ma_tb = ?1`, ma);
    await db.chayLo([
      { sql: 'INSERT INTO vi_pham_tan_suat (ma_tb, ip, loai, dem, muc, luc) VALUES (?1, NULL, \'tay\', 0, ?2, ?3)', thamSo: [ma, muc, lucD1(c.bayGio)] },
      {
        sql: `INSERT INTO chan_thiet_bi (ma_tb, muc, het_han, chi_quan_tri, ly_do, boi, tao_luc, cap_nhat_luc) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7)
              ON CONFLICT (ma_tb) DO UPDATE SET muc = excluded.muc, het_han = excluded.het_han, chi_quan_tri = excluded.chi_quan_tri, ly_do = excluded.ly_do,
                boi = excluded.boi, cap_nhat_luc = excluded.cap_nhat_luc, mo_boi = NULL, mo_ly_do = NULL, mo_luc = NULL`,
        thamSo: [ma, muc, den, muc === 4 ? 1 : 0, lyDo, c.email, lucD1(c.bayGio)],
      },
      c.kiemToan('chan-thiet-bi', ma, truoc ?? null, { ma, gio, muc, lyDo }),
      c.ghiNhatKy(c.email, 'chan-thiet-bi', ma, { gio, lyDo }),
    ]);
    boDemChan = null;
    return ok({ ma, muc, hetHan: den }, 201);
  }
  const ma = p[1] ? chuanHoaMa(p[1]) : null;
  if (!ma) return loi(400, 'Mã thiết bị gồm 8 ký tự (vd #K7Q2-M9XA).');
  if (p.length === 2 && m === 'GET') {
    const [[chan], viPham, phien] = await Promise.all([
      db.tatCa(`${CHON_CHAN} WHERE ma_tb = ?1`, ma),
      db.tatCa('SELECT id, loai, dem, muc, ip, luc FROM vi_pham_tan_suat WHERE ma_tb = ?1 ORDER BY id DESC LIMIT 50', ma),
      db.tatCa('SELECT ma AS maPhien, ip, quoc_gia AS quocGia, trinh_duyet AS trinhDuyet, he_dieu_hanh AS heDieuHanh, trang, tao_luc AS taoLuc FROM truy_vet WHERE ma_tb = ?1 ORDER BY tao_luc DESC LIMIT 20', ma),
    ]);
    // IP thô chỉ Quản trị thấy (như bảng sự kiện an ninh).
    const anIp = <T extends { ip?: unknown }>(ds: T[]) => (c.quanTri ? ds : ds.map((r) => ({ ...r, ip: null })));
    return ok({ ma, chan: chan ?? null, viPham: anIp(viPham as Array<{ ip?: unknown }>), phien: anIp(phien as Array<{ ip?: unknown }>) });
  }
  if (p.length === 3 && p[2] === 'mo' && m === 'POST') {
    if (!c.anNinh.chan) return loi(403, 'Vai trò của bạn không chặn / mở chặn được.');
    const t = await c.than();
    const lyDo = docLyDo(t.lyDo);
    if (!lyDo || lyDo.length < 3) return loi(400, 'Cần lý do mở khóa (ít nhất 3 ký tự) - ghi vào nhật ký kiểm toán.');
    const [r] = await db.tatCa<{ muc: number; hetHan: string; chiQuanTri: number }>('SELECT muc, het_han AS hetHan, chi_quan_tri AS chiQuanTri FROM chan_thiet_bi WHERE ma_tb = ?1', ma);
    if (!r || msD1(r.hetHan) <= c.bayGio) return loi(404, 'Mã này không còn bị chặn.');
    if (Number(r.chiQuanTri) === 1 && !c.quanTri) return loi(403, 'Chặn bậc 4 (tái phạm sau bậc 3) chỉ Quản trị mở được.');
    const bay = lucD1(c.bayGio);
    await db.chayLo([
      { sql: 'UPDATE chan_thiet_bi SET het_han = ?2, mo_boi = ?3, mo_ly_do = ?4, mo_luc = ?2, cap_nhat_luc = ?2 WHERE ma_tb = ?1', thamSo: [ma, bay, c.email, lyDo] },
      c.kiemToan('mo-chan-thiet-bi', ma, { muc: r.muc, hetHan: r.hetHan }, { hetHan: bay, lyDo }),
      c.ghiNhatKy(c.email, 'mo-chan-thiet-bi', ma, { lyDo }),
    ]);
    boDemChan = null;
    return ok({ ma, moLuc: bay });
  }
  return loi(405, 'Phương thức không hợp lệ.');
};
