/**
 * URL KÝ (phase AN-B, 12/11/2026) - phía Worker. Lõi thuần `src/loi/url-ky.ts`; bảng D1 `lien_ket_ky` (migration 0024).
 *
 * Người chơi (qua Pages Function của trò chơi, `x-khach: 1`):
 *   GET    /api/ky                     -> { het, conLai, ky: { '/api/the-gioi': '<hạn>.<HMAC>', ... } }  chữ ký tuyến động, 10 phút,
 *                                         gắn mã thiết bị (cookie `__Host-tb`) - máy khách gọi SAU `POST /api/ma-thiet-bi`
 *   (GET tuyến động `TUYEN_KY`)        -> header `x-ky` thiếu (khi `kyBatBuoc`) / sai -> 403 + đếm vào chặn leo thang AN-A;
 *                                         hết hạn -> 403 `x-ky: het-han` (máy khách xin lại, không đếm)
 *   POST   /api/lien-ket {x, z, huong?, ngay?} -> { token, het } link chia sẻ vị trí (= link mời phòng ở đó), 1..30 ngày (mặc định 7)
 *   GET    /api/lien-ket/<token>       -> { x, z, huong?, het } | 410 (hết hạn / đã thu hồi) | 403 (chữ ký sai, đếm vi phạm)
 *   DELETE /api/lien-ket/<token>       -> thu hồi - CHỈ thiết bị đã tạo link (cookie mã thiết bị trùng `ma_tb`)
 *
 * Studio (sau Access + vai trò, quyền An ninh như AN-A, mọi thay đổi có kiểm toán):
 *   GET  /api/studio/lien-ket                         [xem]   200 link gần nhất (mã rút gọn, không chữ ký)
 *   POST /api/studio/lien-ket/:ma/thu-hoi {lyDo}      [chan]  thu hồi, BẮT BUỘC lý do
 *   POST /api/studio/ve-thao-tac {hanhDong, doiTuong} [quan-tri] vé MỘT LẦN 10 phút (SEC3 / SEC4 gửi qua Telegram); dùng vé:
 *                                                      `dungVeThaoTac` (nguyên tử: UPDATE ... WHERE dung_luc IS NULL RETURNING)
 *
 * Bí mật: `MA_TB_KHOA` nếu đặt riêng, không thì `PHIEN_KHOA` (thông điệp có tiền tố `ky:` / `lk:` riêng - không lẫn với mã thiết bị).
 * Thiếu cả hai -> tuyến động CHO QUA (máy dev), tuyến link 503.
 */
import type { CsdlGhi, Lenh } from './csdl';
import { NGUON_DUOC } from './danh-tinh';
import { ghiSuKien, ipCua, quocGiaCua } from './khach-la';
import { apViPham, layCauHinhChan, maCuaYeuCau, phanHoiChanTb, type MoiTruongChan } from './chan-thiet-bi';
import { CuaSoTruot } from '../../../src/loi/ma-thiet-bi';
import {
  capKy, docToken, docYeuCauLienKet, HAN_VE_THAO_TAC_MS, HEADER_KY, kiemKy, LA_MA, laTuyenKy, taoMaNgauNhien, taoToken, type DuLieuViTri,
} from '../../../src/loi/url-ky';

type Hoan = (p: Promise<unknown>) => void;
const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b: unknown, status = 200, them: Record<string, string> = {}) => new Response(JSON.stringify(b), { status, headers: { ...HDR, ...them } });
const loi = (status: number, message: string, them: Record<string, string> = {}) => json({ status: 'error', message }, status, them);

const khoaCua = (env: MoiTruongChan): string | null => env.MA_TB_KHOA || env.PHIEN_KHOA || null;
const lucD1 = (ms: number): string => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
const msD1 = (s: string): number => Date.parse(`${s.replace(' ', 'T')}Z`);

/** Số link một thiết bị (hoặc một yêu cầu không cookie) tạo được trong 24 giờ. */
export const TRAN_LIEN_KET_NGAY = 30;

// ---------------------------------------------------------------- đếm chữ ký sai (trong isolate, như AN-A)
const demSai = new CuaSoTruot(5000);
export const xoaDemKySai = (): void => demSai.xoa();

/** Một lượt chữ ký thiếu / sai: đếm theo mã thiết bị (có cookie) hoặc IP; vượt `kySaiPhut` -> một vi phạm AN-A (leo bậc). */
const demViPham = async (req: Request, db: CsdlGhi, ma: string | null, hoan: Hoan, bayGio: number, kq: string): Promise<Response | null> => {
  try {
    const ch = await layCauHinhChan(db, bayGio);
    const ip = ipCua(req);
    const k = ma ? `ky|${ma}` : `ky|ip|${ip ?? '-'}`;
    const n = demSai.dem(k, bayGio);
    // Không cookie = theo IP: chỉ khi vượt RẤT xa ngưỡng (CGNAT - nhiều người sau một IP), như AN-A.
    if (!demSai.vuotLanDau(k, n, ma ? ch.kySaiPhut : ch.kySaiPhut * ch.heSoIp)) return null;
    const theoIp = !ma;
    if (theoIp && !ip) return null;
    const b = await apViPham(db, { ma, ip, loai: theoIp ? 'ip' : 'api', dem: n, lyDo: `${n} lần chữ ký URL ${kq === 'thieu' ? 'thiếu' : 'sai'} / phút` }, ch, bayGio);
    hoan(ghiSuKien(db, {
      loai: 'ky-sai', muc: 'chan', ip, quocGia: quocGiaCua(req), thietBi: ma, tuyen: `${req.method} ${new URL(req.url).pathname}`, ua: req.headers.get('user-agent'), chiTiet: { dem: n, bac: b.muc, kq },
    }, bayGio));
    return ch.bat ? phanHoiChanTb(ma, b.den, b.muc, theoIp) : null;
  } catch { return null; }
};

// ---------------------------------------------------------------- tuyến động
/** Kiểm chữ ký của tuyến động; null = đi tiếp. Chỉ yêu cầu của NGƯỜI CHƠI (`x-khach: 1`) - studio / cron / "Chơi thử" không ký. */
export const kiemKyTuyen = async (req: Request, db: CsdlGhi, env: MoiTruongChan, hoan: Hoan, bayGio = Date.now()): Promise<Response | null> => {
  if (req.headers.get('x-khach') !== '1' || req.method !== 'GET') return null;
  const duong = new URL(req.url).pathname;
  if (!laTuyenKy(duong)) return null;
  const bi = khoaCua(env);
  if (!bi) return null;
  const ma = await maCuaYeuCau(req, env);
  const kq = await kiemKy(bi, req.headers.get(HEADER_KY), duong, ma, bayGio);
  if (kq === 'ok') return null;
  if (kq === 'het-han') return loi(403, 'Chữ ký yêu cầu đã hết hạn.', { [HEADER_KY]: 'het-han' });
  if (kq === 'thieu' && !(await layCauHinhChan(db, bayGio)).kyBatBuoc) return null;
  const chan = await demViPham(req, db, ma, hoan, bayGio, kq);
  return chan ?? loi(403, kq === 'thieu' ? 'Thiếu chữ ký yêu cầu - tải lại trang.' : 'Chữ ký yêu cầu không hợp lệ.', { [HEADER_KY]: kq });
};

// ---------------------------------------------------------------- tuyến người chơi
const TOKEN_TRONG_DUONG = /^\/api\/lien-ket\/([0-9A-Za-z._-]{1,61})$/;

export const xuLyUrlKy = async (req: Request, db: CsdlGhi, env: MoiTruongChan, hoan: Hoan, bayGio = Date.now()): Promise<Response | null> => {
  const duong = new URL(req.url).pathname;
  if (duong === '/api/ky') {
    if (req.method !== 'GET') return loi(405, 'Phương thức không hợp lệ.');
    const bi = khoaCua(env);
    if (!bi) return loi(503, 'Máy chủ chưa sẵn sàng.');
    return json({ status: 'success', data: await capKy(bi, await maCuaYeuCau(req, env), bayGio) });
  }
  const tk = TOKEN_TRONG_DUONG.exec(duong);
  if (duong !== '/api/lien-ket' && !tk) return null;
  const bi = khoaCua(env);
  if (!bi) return loi(503, 'Máy chủ chưa sẵn sàng.');
  const ma = await maCuaYeuCau(req, env);

  if (!tk) {
    if (req.method !== 'POST') return loi(405, 'Phương thức không hợp lệ.');
    if (!NGUON_DUOC.some((r) => r.test(req.headers.get('origin') ?? ''))) return loi(403, 'Nguồn gọi không hợp lệ.');
    let tho: unknown = null;
    try { const t = await req.text(); if (t.length <= 1024) tho = JSON.parse(t); } catch { /* sai */ }
    const yc = docYeuCauLienKet(tho);
    if (!yc) return loi(400, 'Vị trí không hợp lệ.');
    if (ma) {
      const [{ n }] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM lien_ket_ky WHERE ma_tb = ?1 AND tao_luc > ?2', ma, lucD1(bayGio - 24 * 3_600_000));
      if (Number(n) >= TRAN_LIEN_KET_NGAY) return loi(429, `Mỗi thiết bị tạo tối đa ${TRAN_LIEN_KET_NGAY} liên kết / 24 giờ.`);
    }
    const maLk = taoMaNgauNhien();
    const het = bayGio + yc.hanMs;
    await db.chayLo([{
      sql: "INSERT INTO lien_ket_ky (ma, loai, du_lieu, ma_tb, het_han, tao_luc) VALUES (?1, 'vi-tri', ?2, ?3, ?4, ?5)",
      thamSo: [maLk, JSON.stringify(yc.duLieu), ma, lucD1(het), lucD1(bayGio)],
    }]);
    return json({ status: 'success', data: { token: await taoToken(bi, 'vi-tri', maLk, het), het: new Date(het).toISOString() } }, 201);
  }

  const d = await docToken(bi, 'vi-tri', tk[1], bayGio);
  if (d.kq === 'sai') {
    const chan = await demViPham(req, db, ma, hoan, bayGio, 'sai');
    return chan ?? loi(403, 'Liên kết không hợp lệ.');
  }
  if (req.method === 'DELETE') {
    if (!NGUON_DUOC.some((r) => r.test(req.headers.get('origin') ?? ''))) return loi(403, 'Nguồn gọi không hợp lệ.');
    const [r] = await db.tatCa<{ maTb: string | null }>('SELECT ma_tb AS maTb FROM lien_ket_ky WHERE ma = ?1', d.ma);
    if (!r) return loi(404, 'Không có liên kết này.');
    if (!ma || r.maTb !== ma) return loi(403, 'Chỉ thiết bị đã tạo liên kết mới thu hồi được.');
    await db.chayLo([{ sql: "UPDATE lien_ket_ky SET thu_hoi_luc = ?2, thu_hoi_boi = 'thiet-bi' WHERE ma = ?1 AND thu_hoi_luc IS NULL", thamSo: [d.ma, lucD1(bayGio)] }]);
    return json({ status: 'success', data: { thuHoi: true } });
  }
  if (req.method !== 'GET') return loi(405, 'Phương thức không hợp lệ.');
  if (d.kq === 'het-han') return loi(410, 'Liên kết đã hết hạn.');
  const [r] = await db.tatCa<{ duLieu: string; thuHoi: string | null }>("SELECT du_lieu AS duLieu, thu_hoi_luc AS thuHoi FROM lien_ket_ky WHERE ma = ?1 AND loai = 'vi-tri'", d.ma);
  if (!r || r.thuHoi) return loi(410, 'Liên kết đã bị thu hồi.');
  hoan(db.chayLo([{ sql: 'UPDATE lien_ket_ky SET luot_mo = luot_mo + 1 WHERE ma = ?1', thamSo: [d.ma] }]).catch(() => {}));
  let v: DuLieuViTri;
  try { v = JSON.parse(r.duLieu) as DuLieuViTri; } catch { return loi(410, 'Liên kết hỏng.'); }
  return json({ status: 'success', data: { ...v, het: new Date(d.het).toISOString() } });
};

// ---------------------------------------------------------------- vé thao tác một lần
/** Tạo vé (gọi từ tuyến studio hoặc SEC3 / SEC4). Trả token để gửi đi (Telegram); D1 chỉ giữ mã. */
export const taoVeThaoTac = async (db: CsdlGhi, bi: string, boi: string, hanhDong: string, doiTuong: string | null, bayGio: number): Promise<{ token: string; het: number }> => {
  const ma = taoMaNgauNhien();
  const het = bayGio + HAN_VE_THAO_TAC_MS;
  await db.chayLo([{
    sql: "INSERT INTO lien_ket_ky (ma, loai, du_lieu, boi, het_han, tao_luc) VALUES (?1, 'thao-tac', ?2, ?3, ?4, ?5)",
    thamSo: [ma, JSON.stringify({ hanhDong, doiTuong }), boi, lucD1(het), lucD1(bayGio)],
  }]);
  return { token: await taoToken(bi, 'thao-tac', ma, het), het };
};

/**
 * Dùng vé: đúng chữ ký + còn hạn + đúng `hanhDong` + chưa dùng + chưa thu hồi -> đánh dấu đã dùng NGUYÊN TỬ (hai lượt cùng lúc chỉ một
 * lượt thắng) và trả `doiTuong`. Mọi trường hợp khác -> null.
 */
export const dungVeThaoTac = async (db: CsdlGhi, bi: string, token: unknown, hanhDong: string, bayGio: number): Promise<{ doiTuong: string | null; boi: string | null } | null> => {
  const d = await docToken(bi, 'thao-tac', token, bayGio);
  if (d.kq !== 'ok') return null;
  const [r] = await db.tatCa<{ duLieu: string; boi: string | null }>(
    "UPDATE lien_ket_ky SET dung_luc = ?2 WHERE ma = ?1 AND loai = 'thao-tac' AND dung_luc IS NULL AND thu_hoi_luc IS NULL AND het_han > ?2 RETURNING du_lieu AS duLieu, boi",
    d.ma, lucD1(bayGio),
  );
  if (!r) return null;
  try {
    const o = JSON.parse(r.duLieu) as { hanhDong?: string; doiTuong?: string | null };
    return o.hanhDong === hanhDong ? { doiTuong: o.doiTuong ?? null, boi: r.boi } : null;
  } catch { return null; }
};

/** Cron: dòng hết hạn quá 90 ngày. */
export const donLienKet = (db: CsdlGhi) => db.chayLo([{ sql: "DELETE FROM lien_ket_ky WHERE het_han < datetime('now', '-90 days')", thamSo: [] }]);

// ---------------------------------------------------------------- studio
interface NguCanh {
  db: CsdlGhi; email: string; quanTri: boolean; bayGio: number; bi: string | null;
  anNinh: { xem: boolean; chan: boolean; nguong: boolean };
  kiemToan: (hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown) => Lenh;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
}
const docChu = (x: unknown, tran: number): string | null => (typeof x === 'string' ? x.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, tran) : '') || null;
const HANH_DONG_VE = /^[a-z0-9-]{3,40}$/;

export const xuLyLienKetStudio = async (p: string[], m: string, c: NguCanh): Promise<Response | null> => {
  if (p[0] === 've-thao-tac') {
    if (p.length !== 1 || m !== 'POST') return c.loi(405, 'Phương thức không hợp lệ.');
    if (!c.quanTri) return c.loi(403, 'Chỉ Quản trị tạo được vé thao tác.');
    if (!c.bi) return c.loi(503, 'Máy chủ chưa có khóa ký.');
    const t = await c.than();
    const hanhDong = typeof t.hanhDong === 'string' && HANH_DONG_VE.test(t.hanhDong) ? t.hanhDong : null;
    if (!hanhDong) return c.loi(400, 'Hành động gồm 3-40 ký tự a-z, 0-9, "-".');
    const doiTuong = docChu(t.doiTuong, 120);
    const ve = await taoVeThaoTac(c.db, c.bi, c.email, hanhDong, doiTuong, c.bayGio);
    await c.db.chayLo([c.kiemToan('tao-ve-thao-tac', doiTuong, null, { hanhDong, doiTuong, het: lucD1(ve.het) }), c.ghiNhatKy(c.email, 'tao-ve-thao-tac', doiTuong, { hanhDong })]);
    return c.ok({ token: ve.token, het: new Date(ve.het).toISOString() }, 201);
  }
  if (p[0] !== 'lien-ket') return null;
  if (!c.anNinh.xem) return c.loi(403, 'Vai trò của bạn không xem được liên kết ký.');
  if (p.length === 1 && m === 'GET') {
    const ds = await c.db.tatCa<{ ma: string; loai: string; duLieu: string; maTb: string | null; boi: string | null; hetHan: string; taoLuc: string; luotMo: number; dungLuc: string | null; thuHoiLuc: string | null; thuHoiBoi: string | null; thuHoiLyDo: string | null }>(
      `SELECT ma, loai, du_lieu AS duLieu, ma_tb AS maTb, boi, het_han AS hetHan, tao_luc AS taoLuc, luot_mo AS luotMo, dung_luc AS dungLuc,
              thu_hoi_luc AS thuHoiLuc, thu_hoi_boi AS thuHoiBoi, thu_hoi_ly_do AS thuHoiLyDo FROM lien_ket_ky ORDER BY tao_luc DESC LIMIT 200`,
    );
    return c.ok(ds.map((r) => ({ ...r, conHan: msD1(r.hetHan) > c.bayGio && !r.thuHoiLuc && !r.dungLuc })));
  }
  if (p.length === 3 && p[2] === 'thu-hoi' && m === 'POST') {
    if (!c.anNinh.chan) return c.loi(403, 'Vai trò của bạn không thu hồi được liên kết.');
    const ma = (p[1] ?? '').toUpperCase();
    if (!LA_MA.test(ma)) return c.loi(400, 'Mã liên kết gồm 26 ký tự.');
    const lyDo = docChu((await c.than()).lyDo, 200);
    if (!lyDo || lyDo.length < 3) return c.loi(400, 'Cần lý do thu hồi (ít nhất 3 ký tự) - ghi vào nhật ký kiểm toán.');
    const [r] = await c.db.tatCa<{ thuHoiLuc: string | null; hetHan: string }>('SELECT thu_hoi_luc AS thuHoiLuc, het_han AS hetHan FROM lien_ket_ky WHERE ma = ?1', ma);
    if (!r) return c.loi(404, 'Không có liên kết này.');
    if (r.thuHoiLuc) return c.loi(409, 'Liên kết đã bị thu hồi.');
    const bay = lucD1(c.bayGio);
    await c.db.chayLo([
      { sql: 'UPDATE lien_ket_ky SET thu_hoi_luc = ?2, thu_hoi_boi = ?3, thu_hoi_ly_do = ?4 WHERE ma = ?1', thamSo: [ma, bay, c.email, lyDo] },
      c.kiemToan('thu-hoi-lien-ket', ma, { hetHan: r.hetHan }, { thuHoiLuc: bay, lyDo }),
      c.ghiNhatKy(c.email, 'thu-hoi-lien-ket', ma, { lyDo }),
    ]);
    return c.ok({ ma, thuHoiLuc: bay });
  }
  return c.loi(405, 'Phương thức không hợp lệ.');
};
