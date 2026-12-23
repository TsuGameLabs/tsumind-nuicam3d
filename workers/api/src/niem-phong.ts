/**
 * Phase SEC4 (16/11/2026): NIÊM PHONG KIỂM TOÁN (SPEC MON-02) + THEO DÕI SẴN SÀNG (MON-06). Lõi thuần `src/loi/niem-phong.ts`,
 * `src/loi/san-sang.ts`; migration 0032.
 *
 *   GET /api/studio/kiem-toan/xac-minh[?r2=1]   [Xem An ninh] băm lại cả chuỗi; `r2=1` đối chiếu thêm 20 bản sao R2 mới nhất
 *   GET /api/studio/an-ninh/san-sang            [Xem An ninh] tỷ lệ sẵn sàng 24 giờ / 7 / 30 ngày + 96 mẫu gần nhất / mục tiêu
 *
 * Chạy ở lượt SEC4 của cron 15 phút (phút 15 / 45 - `laLuotSec4`), tách khỏi lượt dọn dẹp để mỗi lượt dưới trần 50 truy vấn D1.
 */
import type { CsdlGhi } from './csdl';
import type { KhoTep } from './tep';
import {
  DONG_MOI_NIEM, dungNiem, khoaR2Niem, taoBanSao, xacMinhBanSao, xacMinhChuoi, type DongKiemToanGoc, type KetQuaXacMinh, type NiemKiemToan,
} from '../../../src/loi/niem-phong';
import {
  cauSanSang, DUONG_KIEM, HET_GIO_MS, MUC_TIEU_SAN_SANG, phanLoai, quyetDinhCanhBao, tomTatSanSang, type MauSanSang, type MucTieuSanSang,
} from '../../../src/loi/san-sang';
import { GOC_TRO_CHOI, PHONG_WSS } from '../../../src/loi/ten-mien';
import { lucD1 } from '../../../src/loi/an-ninh';

/**
 * v0.72.1: gói Free chỉ cho 5 cron / TÀI KHOẢN (tsudev đã dùng hết - deploy 16/11 báo 10072) nên KHÔNG thêm cron thứ hai. Dùng chung
 * cron 15 phút duy nhất và CHIA LƯỢT theo phút: 0 / 30 = dọn dẹp + cảnh báo (như trước), 15 / 45 = phần SEC4 + sao lưu. Mỗi lượt vẫn dưới trần
 * 50 truy vấn D1 / lượt gọi. THUẦN.
 */
export const laLuotSec4 = (scheduledTime: number): boolean => Math.floor(new Date(scheduledTime).getUTCMinutes() / 15) % 2 === 1;

const COT_KT = 'id, luc, email, hanh_dong, doi_tuong, truoc, sau, ip, ua';
const COT_NIEM = 'den_id, tu_id, so_dong, bam_truoc, bam, luc_dau, luc_cuoi, luc, r2_luc';
const thieuBang = (e: unknown) => /no such table/i.test(String((e as Error)?.message ?? e));

/** Cron: niêm các dòng kiểm toán mới (tối đa 500) + ghi bản sao R2; điền bản sao còn thiếu của niêm cũ (R2 lỗi lượt trước). */
export const niemPhongKiemToan = async (db: CsdlGhi, kho: KhoTep | undefined, bayGio = Date.now()): Promise<NiemKiemToan | null> => {
  let cuoi: NiemKiemToan | undefined;
  try { [cuoi] = await db.tatCa<NiemKiemToan>(`SELECT ${COT_NIEM} FROM niem_kiem_toan ORDER BY den_id DESC LIMIT 1`); } catch (e) { if (thieuBang(e)) return null; throw e; }
  const ds = await db.tatCa<DongKiemToanGoc>(`SELECT ${COT_KT} FROM kiem_toan WHERE id > ?1 ORDER BY id LIMIT ${DONG_MOI_NIEM}`, cuoi?.den_id ?? 0);
  if (kho) await bu(db, kho);
  const n = await dungNiem(cuoi ?? null, ds, lucD1(bayGio));
  if (!n) return null;
  // Hai isolate cùng niêm: chỉ lượt nối đúng đầu chuỗi được ghi (điều kiện trong CÙNG câu INSERT - D1 ghi tuần tự).
  const r = await db.tatCa<{ den_id: number }>(
    `INSERT INTO niem_kiem_toan (den_id, tu_id, so_dong, bam_truoc, bam, luc_dau, luc_cuoi, luc)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8 WHERE (SELECT COALESCE(MAX(den_id), 0) FROM niem_kiem_toan) = ?9 RETURNING den_id`,
    n.den_id, n.tu_id, n.so_dong, n.bam_truoc, n.bam, n.luc_dau, n.luc_cuoi, n.luc, cuoi?.den_id ?? 0,
  );
  if (!r.length) return null;
  const moi: NiemKiemToan = { ...n, r2_luc: null };
  if (kho) await ghiBanSao(db, kho, moi, ds, bayGio);
  return moi;
};

const ghiBanSao = async (db: CsdlGhi, kho: KhoTep, n: NiemKiemToan, ds: DongKiemToanGoc[], bayGio: number): Promise<void> => {
  try {
    await kho.put(khoaR2Niem(n.den_id), new TextEncoder().encode(JSON.stringify(taoBanSao(n, ds))), { httpMetadata: { contentType: 'application/json' } });
  } catch {
    // Bucket Lock: khóa đã có (lượt trước ghi R2 xong nhưng chưa kịp điền r2_luc) -> đọc lại; khớp thì coi như đã có.
    if ((await xacMinhBanSao(n, await docJson(kho, khoaR2Niem(n.den_id)))) !== null) return;
  }
  await db.chayLo([{ sql: 'UPDATE niem_kiem_toan SET r2_luc = ?2 WHERE den_id = ?1 AND r2_luc IS NULL', thamSo: [n.den_id, lucD1(bayGio)] }]);
};

/** Niêm còn thiếu bản sao (tối đa 3 / lượt) - đọc lại đúng các dòng của niêm. */
const bu = async (db: CsdlGhi, kho: KhoTep): Promise<void> => {
  const thieu = await db.tatCa<NiemKiemToan>(`SELECT ${COT_NIEM} FROM niem_kiem_toan WHERE r2_luc IS NULL ORDER BY den_id LIMIT 3`);
  for (const n of thieu) {
    const ds = await db.tatCa<DongKiemToanGoc>(`SELECT ${COT_KT} FROM kiem_toan WHERE id BETWEEN ?1 AND ?2 ORDER BY id`, n.tu_id, n.den_id);
    if (ds.length === n.so_dong) await ghiBanSao(db, kho, n, ds, Date.now());
  }
};

const docJson = async (kho: KhoTep, khoa: string): Promise<unknown> => {
  try { const o = await kho.get(khoa); return o ? JSON.parse(await new Response(o.body).text()) : null; } catch { return null; }
};

/** Trang đọc dòng kiểm toán (truy vấn D1 / lượt gọi có trần - đọc theo khối 500, tối đa 30 khối = 15 000 dòng). */
const TRANG = 500;
const TRAN_TRANG = 30;

export const xacMinhKiemToan = async (db: CsdlGhi, kho: KhoTep | undefined, r2: boolean, bayGio = Date.now()): Promise<KetQuaXacMinh & { gioiHan: boolean; banSao: number | null }> => {
  const niem = await db.tatCa<NiemKiemToan>(`SELECT ${COT_NIEM} FROM niem_kiem_toan ORDER BY den_id`);
  const cuoi = niem.length ? niem[niem.length - 1].den_id : 0;
  const dong: DongKiemToanGoc[] = [];
  let tu = niem.length ? niem[0].tu_id - 1 : 0;
  let gioiHan = false;
  for (let i = 0; i < TRAN_TRANG && niem.length; i += 1) {
    const k = await db.tatCa<DongKiemToanGoc>(`SELECT ${COT_KT} FROM kiem_toan WHERE id > ?1 AND id <= ?2 ORDER BY id LIMIT ${TRANG}`, tu, cuoi);
    for (const x of k) dong.push(x);
    if (k.length < TRANG) break;
    tu = Number(k[k.length - 1].id);
    if (i === TRAN_TRANG - 1) gioiHan = true;
  }
  const [{ n: chuaNiem }] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM kiem_toan WHERE id > ?1', cuoi);
  // Tìm khoảng bằng chia đôi trên mảng đã sắp - không truy vấn thêm.
  const tim = (id: number) => { let a = 0; let b = dong.length; while (a < b) { const g = (a + b) >> 1; if (Number(dong[g].id) < id) a = g + 1; else b = g; } return a; };
  // Giới hạn đọc: chỉ xác minh các niêm nằm trọn trong phần đã đọc.
  const docToi = gioiHan ? Number(dong[dong.length - 1]?.id ?? 0) : cuoi;
  const xet = niem.filter((n) => n.den_id <= docToi);
  const kq = await xacMinhChuoi(xet, async (a, b) => dong.slice(tim(a), tim(b + 1)), Number(chuaNiem), bayGio);
  let banSao: number | null = null;
  if (r2 && kho) {
    banSao = 0;
    for (const n of niem.slice(-20)) {
      const l = n.r2_luc ? await xacMinhBanSao(n, await docJson(kho, khoaR2Niem(n.den_id))) : 'thieu-ban-sao';
      if (l) kq.loi.push({ denId: n.den_id, loai: l }); else banSao += 1;
    }
    kq.nguyenVen = kq.loi.length === 0;
  }
  return { ...kq, gioiHan, banSao };
};

/** Cron hằng ngày (lượt SEC4 03:15 giờ VN): xác minh chuỗi + bản sao; hỏng -> cảnh báo "toàn vẹn" mức Bị chặn (Telegram). */
export const xacMinhHangNgay = async (db: CsdlGhi, kho: KhoTep | undefined, bayGio = Date.now()): Promise<KetQuaXacMinh | null> => {
  const gioVn = new Date(bayGio + 7 * 3_600_000).getUTCHours();
  if (gioVn !== 3 || new Date(bayGio).getUTCMinutes() >= 20) return null;
  try {
    const kq = await xacMinhKiemToan(db, kho, true, bayGio);
    if (!kq.nguyenVen) await themCanhBao(db, 'toan-ven', 'chan', { nguon: 'kiem-toan', loi: kq.loi.slice(0, 5) }, bayGio);
    return kq;
  } catch (e) { if (thieuBang(e)) return null; throw e; }
};

/** Cảnh báo SEC4 (không IP) - chống lặp: cùng loại + chi tiết trong 6 giờ chỉ một dòng. */
export const themCanhBao = async (db: CsdlGhi, loai: 'san-sang' | 'toan-ven', muc: 'thong-tin' | 'chan', chiTiet: Record<string, unknown>, bayGio: number): Promise<boolean> => {
  const ct = JSON.stringify(chiTiet).slice(0, 1000);
  const r = await db.tatCa<{ id: number }>(
    `INSERT INTO canh_bao_an_ninh (loai, muc, chi_tiet) SELECT ?1, ?2, ?3
      WHERE NOT EXISTS (SELECT 1 FROM canh_bao_an_ninh WHERE loai = ?1 AND chi_tiet = ?3 AND luc > ?4) RETURNING id`,
    loai, muc, ct, lucD1(bayGio - 6 * 3_600_000),
  );
  return r.length > 0;
};

// ---------------------------------------------------------------- sẵn sàng (MON-06)

export type GoiMang = (url: string, init: RequestInit) => Promise<Response>;
const DICH: Record<MucTieuSanSang, string> = {
  trang: `${GOC_TRO_CHOI}${DUONG_KIEM.trang}`, api: `${GOC_TRO_CHOI}${DUONG_KIEM.api}`, phong: `${PHONG_WSS.replace(/^wss:/, 'https:')}${DUONG_KIEM.phong}`,
};

const kiemMot = async (goi: GoiMang, muc: MucTieuSanSang): Promise<Omit<MauSanSang, 'luc'>> => {
  const dau = Date.now();
  try {
    const r = await goi(DICH[muc], {
      method: 'GET', redirect: 'manual', headers: { accept: muc === 'trang' ? '*/*' : 'application/json', 'user-agent': 'nuicam3d-san-sang/1' },
      signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(HET_GIO_MS) : undefined,
    });
    try { await r.body?.cancel(); } catch { /* đã đọc */ }
    const ms = Date.now() - dau;
    return { muc, ma: r.status, ms, tt: phanLoai(muc, r.status, ms) };
  } catch {
    return { muc, ma: null, ms: Date.now() - dau, tt: 'hong' };
  }
};

/** Cron: một mẫu / mục tiêu (song song) + cảnh báo khi đổi trạng thái (2 mẫu liền hỏng / hết hỏng). Dọn mẫu > 35 ngày. */
export const kiemSanSang = async (db: CsdlGhi, goi: GoiMang = (u, i) => fetch(u, i), bayGio = Date.now()): Promise<MauSanSang[]> => {
  const mau = await Promise.all(MUC_TIEU_SAN_SANG.map((m) => kiemMot(goi, m)));
  const luc = lucD1(bayGio);
  try {
    await db.chayLo([
      ...mau.map((x) => ({ sql: 'INSERT INTO san_sang (muc, tt, ma, ms, luc) VALUES (?1, ?2, ?3, ?4, ?5)', thamSo: [x.muc, x.tt, x.ma, x.ms, luc] })),
      { sql: 'DELETE FROM san_sang WHERE luc < ?1', thamSo: [lucD1(bayGio - 35 * 86_400_000)] },
    ]);
    const gan = await db.tatCa<{ muc: MucTieuSanSang; tt: string; ma: number | null }>(
      'SELECT muc, tt, ma FROM (SELECT muc, tt, ma, ROW_NUMBER() OVER (PARTITION BY muc ORDER BY id DESC) AS h FROM san_sang WHERE luc > ?1) WHERE h <= 3 ORDER BY muc, h',
      lucD1(bayGio - 2 * 3_600_000),
    );
    for (const m of MUC_TIEU_SAN_SANG) {
      const ds = gan.filter((x) => x.muc === m);
      const qd = quyetDinhCanhBao(ds.map((x) => x.tt !== 'hong'));
      if (!qd) continue;
      await themCanhBao(db, 'san-sang', qd === 'hong' ? 'chan' : 'thong-tin', { muc: m, loai: qd, ma: ds[0]?.ma ?? null, cau: cauSanSang(m, qd, ds[0]?.ma ?? null), luc }, bayGio);
    }
  } catch (e) { if (!thieuBang(e)) throw e; }
  return mau.map((x) => ({ ...x, luc }));
};

interface NguCanh {
  db: CsdlGhi; kho: KhoTep | undefined; anNinh: { xem: boolean }; url: URL; bayGio: number;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
}

export const xuLyNiemPhongStudio = async (p: string[], m: string, c: NguCanh): Promise<Response | null> => {
  const laXm = p[0] === 'kiem-toan' && p[1] === 'xac-minh' && p.length === 2;
  const laSs = p[0] === 'an-ninh' && p[1] === 'san-sang' && p.length === 2;
  if (!laXm && !laSs) return null;
  if (m !== 'GET') return c.loi(405, 'Chỉ đọc.');
  if (!c.anNinh.xem) return c.loi(403, 'Vai trò của bạn không xem được mục An ninh này.');
  try {
    if (laXm) return c.ok(await xacMinhKiemToan(c.db, c.kho, c.url.searchParams.get('r2') === '1', c.bayGio));
    const ds = await c.db.tatCa<MauSanSang>('SELECT muc, tt, ma, ms, luc FROM san_sang WHERE luc > ?1 ORDER BY id DESC LIMIT 9000', lucD1(c.bayGio - 30 * 86_400_000));
    return c.ok({ tomTat: tomTatSanSang(ds, c.bayGio), gan: MUC_TIEU_SAN_SANG.map((muc) => ({ muc, mau: ds.filter((x) => x.muc === muc).slice(0, 96) })) });
  } catch (e) {
    if (thieuBang(e)) return c.loi(503, 'Máy chủ chưa áp migration 0032 (niêm phong / sẵn sàng).');
    throw e;
  }
};
