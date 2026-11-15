/**
 * Phase SEC3 (15/11/2026): CẢNH BÁO AN NINH + TELEGRAM + ĐẨY LUẬT LÊN WAF (lõi `src/loi/canh-bao-chan.ts`, migration 0031).
 *
 *  - KIỂM NGƯỠNG ngay sau khi ghi sự kiện (`ghiSuKien`, tín hiệu máy khách) - tối đa 30 s / isolate, không sự kiện thì không kiểm.
 *    Đếm từ bảng tổng `an_ninh_tong` (khung 5 phút), vượt -> `canh_bao_an_ninh` (chống lặp giữa isolate trong câu INSERT).
 *  - HÀNG ĐỢI TELEGRAM (outbox): mọi cảnh báo (vượt ngưỡng, đăng nhập studio lạ, đổi cấu hình nhạy cảm - trigger 0031) vào bảng với
 *    `telegram = 'cho'`; `guiHangDoi` giành tối đa 5 dòng bằng UPDATE ... RETURNING rồi gửi. Gọi sau cảnh báo mới, sau mỗi lượt GHI
 *    của studio và trong cron 15 phút (vét dòng sót / kẹt `dang-gui` quá 5 phút). Thiếu bí mật / tắt công tắc -> `tat`.
 *    Bí mật Worker (người dùng đặt): `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.
 *  - WAF (TÙY CHỌN, MON-04): đồng bộ các quy tắc IP / CIDR còn hiệu lực lên MỘT Cloudflare IP List (`PUT .../rules/lists/<id>/items`
 *    thay cả danh sách). Token phạm vi hẹp CHỈ "Account Filter Lists: Edit": `CF_WAF_TOKEN`, `CF_TAI_KHOAN`, `CF_DS_IP`. Luật WAF dùng
 *    danh sách (`ip.src in $<tên>`) người dùng thêm MỘT lần vào luật custom sẵn có (`docs/BAO_MAT_SPEC_SEC_V2.md` mục 4.8). Chỉ đẩy khi
 *    `phien_ban_chan` đổi so với lần đẩy trước.
 *  - Không import `khach-la.ts` / `an-ninh.ts` (chúng import tệp này - tránh vòng).
 */
import type { CsdlGhi, Lenh } from './csdl';
import { docNguong, lucD1, MUC_NGUONG, NGUONG_MAC_DINH, canhBaoNguong, type NguongAnNinh } from '../../../src/loi/an-ninh';
import {
  KIEM_NGUONG_MS, laDangNhapLa, lenhCanhBaoNguong, mocCuaSo, mucWaf, noiDungTelegram, SQL_DEM_CUA_SO, type DongCanhBao,
} from '../../../src/loi/canh-bao-chan';
import { GOC_STUDIO } from '../../../src/loi/ten-mien';

export interface MoiTruongCanhBao {
  TELEGRAM_BOT_TOKEN?: string; TELEGRAM_CHAT_ID?: string;
  CF_WAF_TOKEN?: string; CF_TAI_KHOAN?: string; CF_DS_IP?: string;
}
type GoiMang = (url: string, init: RequestInit) => Promise<Response>;

let mt: MoiTruongCanhBao = {};
let chuGui = false;
let goi: GoiMang = (u, i) => fetch(u, i);
/**
 * Đặt bí mật cho isolate (đầu mỗi yêu cầu / cron - rẻ). CHỈ Worker api gọi (là nơi giữ bí mật + gửi); Worker phòng không gọi -> vẫn
 * kiểm ngưỡng và xếp hàng cảnh báo, để api gửi ở lượt sau (không đánh dấu `tat` nhầm vì thiếu bí mật). Phép thử tiêm `goiMang` giả.
 */
export const datMoiTruongCanhBao = (e: MoiTruongCanhBao, goiMang?: GoiMang): void => { mt = e; chuGui = true; if (goiMang) goi = goiMang; };

export const coTelegram = (): boolean => !!(mt.TELEGRAM_BOT_TOKEN && /^\d+:[\w-]{20,}$/.test(mt.TELEGRAM_BOT_TOKEN) && mt.TELEGRAM_CHAT_ID && /^-?\d{1,20}$|^@\w{4,64}$/.test(mt.TELEGRAM_CHAT_ID));
export const coWaf = (): boolean => !!(mt.CF_WAF_TOKEN && mt.CF_TAI_KHOAN && /^[0-9a-f]{32}$/.test(mt.CF_TAI_KHOAN) && mt.CF_DS_IP && /^[0-9a-f]{32}$/.test(mt.CF_DS_IP));

// ---------------------------------------------------------------- ngưỡng (bộ đệm 60 s / isolate)

let boDemNguong: { luc: number; n: NguongAnNinh } | null = null;
let kiemCuoi = 0;
/** Studio đổi ngưỡng / phép thử: đọc lại ngay. */
export const xoaBoDemCanhBao = (): void => { boDemNguong = null; kiemCuoi = 0; };

export const docNguongCanhBao = async (db: CsdlGhi, bayGio: number): Promise<NguongAnNinh> => {
  if (boDemNguong && bayGio - boDemNguong.luc < 60_000) return boDemNguong.n;
  let n: NguongAnNinh = { ...NGUONG_MAC_DINH };
  try {
    const [r] = await db.tatCa<{ g: string }>("SELECT gia_tri AS g FROM cau_hinh WHERE khoa = 'nguong_an_ninh'");
    n = (r && docNguong(JSON.parse(r.g))) || n;
  } catch { /* mặc định */ }
  boDemNguong = { luc: bayGio, n };
  return n;
};

/** Gọi qua `waitUntil` sau khi ghi sự kiện. Lỗi nuốt im (cảnh báo không được làm hỏng đường người chơi). */
export const kiemNguongSauSuKien = async (db: CsdlGhi, bayGio = Date.now()): Promise<void> => {
  if (bayGio - kiemCuoi < KIEM_NGUONG_MS) return;
  kiemCuoi = bayGio;
  try {
    const n = await docNguongCanhBao(db, bayGio);
    if (!MUC_NGUONG.some((m) => n[m] > 0)) return;
    const dem = Object.fromEntries((await db.tatCa<{ muc: string; so: number }>(SQL_DEM_CUA_SO, mocCuaSo(bayGio, n.cuaSo))).map((r) => [r.muc, Number(r.so) || 0]));
    let moi = 0;
    for (const c of canhBaoNguong(dem, n)) {
      const l = lenhCanhBaoNguong(c, n, bayGio);
      moi += (await db.tatCa<{ id: number }>(l.sql, ...l.thamSo)).length;
    }
    if (moi) await guiHangDoi(db, bayGio);
  } catch { /* bảng chưa có (thiếu 0031) / D1 lỗi */ }
};

// ---------------------------------------------------------------- đăng nhập studio lạ (IAM-08)

/** Gọi khi `dang_nhap_studio` vừa có dòng MỚI (email, IP, ngày) - `idMoi` là dòng đó (không tính vào lịch sử). */
export const kiemDangNhapLa = async (db: CsdlGhi, email: string, quocGia: string | null, idMoi: number, bayGio = Date.now()): Promise<void> => {
  if (!quocGia) return;
  try {
    const ds = await db.tatCa<{ qg: string | null; n: number }>(
      "SELECT quoc_gia AS qg, COUNT(*) AS n FROM dang_nhap_studio WHERE email = ?1 AND id != ?2 AND luc > datetime('now', '-90 days') GROUP BY quoc_gia", email, idMoi);
    const daCo = ds.map((r) => r.qg).filter((q): q is string => !!q);
    if (!laDangNhapLa(quocGia, daCo, ds.reduce((t, r) => t + Number(r.n), 0))) return;
    await db.chayLo([{
      sql: "INSERT INTO canh_bao_an_ninh (loai, muc, chi_tiet) VALUES ('dang-nhap-la', 'nghi', ?1)",
      thamSo: [JSON.stringify({ email, quocGia, cu: daCo.slice(0, 10) })],
    }]);
    await guiHangDoi(db, bayGio);
  } catch { /* thiếu 0031 */ }
};

// ---------------------------------------------------------------- hàng đợi Telegram

const COT_CB = `id, loai, muc, so, nguong, cua_so AS cuaSo, chi_tiet AS chiTiet, telegram, luc, xac_nhan_boi AS xacNhanBoi, xac_nhan_luc AS xacNhanLuc`;

export const guiTelegram = async (text: string): Promise<boolean> => {
  if (!coTelegram()) return false;
  try {
    const r = await goi(`https://api.telegram.org/bot${mt.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: mt.TELEGRAM_CHAT_ID, text: text.slice(0, 4000), disable_web_page_preview: true }),
      signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(8000) : undefined,
    });
    return r.ok;
  } catch { return false; }
};

/** Giành + gửi tối đa 5 cảnh báo đang chờ. Trả số đã gửi được. */
export const guiHangDoi = async (db: CsdlGhi, bayGio = Date.now()): Promise<number> => {
  if (!chuGui) return 0;
  try {
    const n = await docNguongCanhBao(db, bayGio);
    if (!coTelegram() || !n.telegram) {
      await db.chayLo([{ sql: "UPDATE canh_bao_an_ninh SET telegram = 'tat' WHERE telegram = 'cho'", thamSo: [] }]);
      return 0;
    }
    const ds = await db.tatCa<DongCanhBao>(
      `UPDATE canh_bao_an_ninh SET telegram = 'dang-gui', gui_luc = ?1 WHERE id IN (
         SELECT id FROM canh_bao_an_ninh WHERE (telegram = 'cho' OR (telegram = 'dang-gui' AND gui_luc < ?2)) AND luc > ?3 ORDER BY id LIMIT 5
       ) RETURNING ${COT_CB}`, lucD1(bayGio), lucD1(bayGio - 5 * 60_000), lucD1(bayGio - 24 * 3_600_000));
    let gui = 0;
    const lenh: Lenh[] = [];
    for (const d of ds.sort((a, b) => a.id - b.id)) {
      const ok = await guiTelegram(noiDungTelegram(d, GOC_STUDIO));
      if (ok) gui += 1;
      lenh.push({ sql: 'UPDATE canh_bao_an_ninh SET telegram = ?2 WHERE id = ?1', thamSo: [d.id, ok ? 'da-gui' : 'loi'] });
    }
    if (lenh.length) await db.chayLo(lenh);
    return gui;
  } catch { return 0; }
};

// ---------------------------------------------------------------- WAF

export interface TrangThaiWaf { phienBan: number; luc: string; so: number; loi: string | null }

export const dongBoWaf = async (db: CsdlGhi, bayGio = Date.now(), ep = false): Promise<TrangThaiWaf | null> => {
  if (!coWaf()) return null;
  try {
    const [[pb], [cu]] = await Promise.all([
      db.tatCa<{ so: number }>('SELECT so FROM phien_ban_chan WHERE id = 1'),
      db.tatCa<{ g: string }>("SELECT gia_tri AS g FROM cau_hinh WHERE khoa = 'waf_trang_thai'"),
    ]);
    const truoc = cu ? JSON.parse(cu.g) as TrangThaiWaf : null;
    const phienBan = Number(pb?.so ?? 0);
    // Hạn chặn trôi qua không đổi phiên bản -> vẫn đẩy lại tối thiểu 15 phút / lần (cron) để gỡ mục đã hết hạn khỏi biên.
    if (!ep && truoc && truoc.phienBan === phienBan && !truoc.loi && bayGio - Date.parse(`${truoc.luc.replace(' ', 'T')}Z`) < 14 * 60_000) return truoc;
    const ds = await db.tatCa<{ ma: number; cidr: string | null }>(
      'SELECT ma, cidr FROM chan_ip WHERE cidr IS NOT NULL AND huy_luc IS NULL AND (het_han IS NULL OR het_han > ?1) ORDER BY ma', lucD1(bayGio));
    const muc = mucWaf(ds);
    let loi: string | null = null;
    try {
      const r = await goi(`https://api.cloudflare.com/client/v4/accounts/${mt.CF_TAI_KHOAN}/rules/lists/${mt.CF_DS_IP}/items`, {
        method: 'PUT', headers: { authorization: `Bearer ${mt.CF_WAF_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(muc),
      });
      if (!r.ok) {
        const b = await r.json().catch(() => null) as { errors?: Array<{ message?: string }> } | null;
        loi = `HTTP ${r.status}${b?.errors?.[0]?.message ? `: ${String(b.errors[0].message).slice(0, 160)}` : ''}`;
      }
    } catch (e) { loi = String((e as Error).message ?? e).slice(0, 160); }
    const tt: TrangThaiWaf = { phienBan, luc: lucD1(bayGio), so: muc.length, loi };
    await db.chayLo([{
      sql: "INSERT INTO cau_hinh (khoa, gia_tri, cap_nhat_luc, sua_boi) VALUES ('waf_trang_thai', ?1, datetime('now'), 'he-thong') ON CONFLICT (khoa) DO UPDATE SET gia_tri = excluded.gia_tri, cap_nhat_luc = excluded.cap_nhat_luc",
      thamSo: [JSON.stringify(tt)],
    }]);
    return tt;
  } catch { return null; }
};

/** Sau mỗi lượt GHI của studio (qua `waitUntil`): gửi cảnh báo do trigger 0031 sinh + đẩy WAF nếu danh sách đổi. */
export const sauGhiStudio = async (db: CsdlGhi, bayGio = Date.now()): Promise<void> => {
  await guiHangDoi(db, bayGio);
  await dongBoWaf(db, bayGio);
};

/** Cron: kiểm ngưỡng lần cuối + vét hàng đợi + đẩy WAF + xóa cảnh báo quá 90 ngày. */
export const cronCanhBao = async (db: CsdlGhi, bayGio = Date.now()): Promise<void> => {
  // Đợt sự kiện dồn trong 30 s bị bỏ qua kiểm (isolate đã kiểm ở sự kiện đầu) rồi im hẳn -> cron vét lại.
  kiemCuoi = 0;
  await kiemNguongSauSuKien(db, bayGio);
  await guiHangDoi(db, bayGio);
  await dongBoWaf(db, bayGio);
  await db.chayLo([{ sql: "DELETE FROM canh_bao_an_ninh WHERE luc < datetime('now', '-90 days')", thamSo: [] }]).catch(() => {});
};

// ---------------------------------------------------------------- tuyến studio

interface NguCanh {
  db: CsdlGhi; email: string; bayGio: number; url: URL;
  anNinh: { xem: boolean; chan: boolean; nguong: boolean };
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
}

/**
 *   GET  /api/studio/an-ninh/canh-bao                 [xem] cảnh báo CHƯA xác nhận (7 ngày, 50) + 50 gần nhất + số chưa xác nhận
 *   POST /api/studio/an-ninh/canh-bao/xac-nhan {id: number[] | "het"}  [xem] xác nhận (banner / toast tắt cho mọi người)
 *   GET  /api/studio/an-ninh/ket-noi                  [xem] Telegram / WAF đã cấu hình chưa + trạng thái đẩy WAF lần cuối
 *   POST /api/studio/an-ninh/ket-noi/thu-telegram     [nguong] gửi một tin thử
 *   POST /api/studio/an-ninh/ket-noi/dong-bo-waf      [chan] đẩy lại danh sách lên WAF ngay
 */
export const xuLyCanhBaoStudio = async (p: string[], m: string, c: NguCanh): Promise<Response | null> => {
  if (p[0] !== 'an-ninh' || (p[1] !== 'canh-bao' && p[1] !== 'ket-noi')) return null;
  const { db, ok, loi } = c;
  if (!c.anNinh.xem) return loi(403, 'Chỉ Quản trị / Giám sát xem được cảnh báo an ninh.');
  if (p[1] === 'canh-bao') {
    if (p.length === 2 && m === 'GET') {
      const [chua, gan, [dem]] = await Promise.all([
        db.tatCa<DongCanhBao>(`SELECT ${COT_CB} FROM canh_bao_an_ninh WHERE xac_nhan_luc IS NULL AND luc > ?1 ORDER BY id DESC LIMIT 50`, lucD1(c.bayGio - 7 * 86_400_000)),
        db.tatCa<DongCanhBao>(`SELECT ${COT_CB} FROM canh_bao_an_ninh ORDER BY id DESC LIMIT 50`),
        db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM canh_bao_an_ninh WHERE xac_nhan_luc IS NULL AND luc > ?1', lucD1(c.bayGio - 7 * 86_400_000)),
      ]);
      return ok({ chua, gan, soChua: Number(dem?.n ?? 0) });
    }
    if (p.length === 3 && p[2] === 'xac-nhan' && m === 'POST') {
      const b = await c.than();
      const het = b.id === 'het';
      const ids = Array.isArray(b.id) ? [...new Set(b.id.filter((x): x is number => Number.isInteger(x) && x > 0))].slice(0, 200) : [];
      if (!het && !ids.length) return loi(400, 'Thiếu mã cảnh báo cần xác nhận.');
      const r = await db.tatCa<{ id: number }>(
        `UPDATE canh_bao_an_ninh SET xac_nhan_boi = ?1, xac_nhan_luc = datetime('now') WHERE xac_nhan_luc IS NULL${het ? '' : ` AND id IN (${ids.map((_, i) => `?${i + 2}`).join(', ')})`} RETURNING id`,
        c.email, ...(het ? [] : ids));
      if (r.length) await db.chayLo([c.ghiNhatKy(c.email, 'xac-nhan-canh-bao', het ? 'tat-ca' : ids.join(',').slice(0, 200), { so: r.length })]);
      return ok({ so: r.length });
    }
    return loi(405, 'Phương thức không hợp lệ.');
  }
  // ket-noi
  if (p.length === 2 && m === 'GET') {
    let waf: TrangThaiWaf | null = null;
    try { const [r] = await db.tatCa<{ g: string }>("SELECT gia_tri AS g FROM cau_hinh WHERE khoa = 'waf_trang_thai'"); waf = r ? JSON.parse(r.g) : null; } catch { /* chưa có */ }
    const n = await docNguongCanhBao(db, c.bayGio);
    return ok({ telegram: { cauHinh: coTelegram(), bat: n.telegram }, waf: { cauHinh: coWaf(), trangThai: waf } });
  }
  if (p.length === 3 && m === 'POST' && p[2] === 'thu-telegram') {
    if (!c.anNinh.nguong) return loi(403, 'Vai trò của bạn không thử gửi Telegram được.');
    if (!coTelegram()) return loi(503, 'Worker chưa có bí mật TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID.');
    const da = await guiTelegram(`[THỬ] Núi Cấm 3D - kênh cảnh báo an ninh hoạt động. Xem: ${GOC_STUDIO}/an-ninh`);
    return da ? ok({ gui: true }) : loi(502, 'Telegram từ chối tin (kiểm token / chat id, bot đã được thêm vào nhóm chưa).');
  }
  if (p.length === 3 && m === 'POST' && p[2] === 'dong-bo-waf') {
    if (!c.anNinh.chan) return loi(403, 'Vai trò của bạn không đồng bộ WAF được.');
    if (!coWaf()) return loi(503, 'Worker chưa có bí mật CF_WAF_TOKEN / CF_TAI_KHOAN / CF_DS_IP (tùy chọn - xem hướng dẫn).');
    const tt = await dongBoWaf(db, c.bayGio, true);
    return tt && !tt.loi ? ok(tt) : loi(502, `Đẩy lên WAF lỗi: ${tt?.loi ?? 'không rõ'}.`);
  }
  return loi(405, 'Phương thức không hợp lệ.');
};
