/**
 * TUYẾN ĐIỂM + CỬA HÀNG + GÓI NỘI DUNG (đợt 4, Phase E2). Danh tính = cookie thiết bị (E1); chủ điểm = tài khoản nếu đã đăng nhập,
 * còn không là thiết bị (`tb:<mã>`).
 *
 *   POST /api/su-kien  {suKien: [...]}   -> chấm lại + ghi sổ cái (gửi lại không cộng trùng), trả tổng mới
 *   GET  /api/diem                       -> tổng 3 loại, cấp, danh hiệu đang có
 *   GET  /api/xep-hang                   -> 20 tài khoản (đã đăng nhập) nhiều điểm thưởng nhất - chỉ điểm đã xác minh trong sổ cái
 *   GET  /api/cua-hang                   -> vật phẩm + đã sở hữu + số dư
 *   POST /api/mua      {ma}              -> mua (chỉ online): bút toán âm + sở hữu trong MỘT lô
 *   GET  /api/noi-dung                   -> gói nội dung mới nhất (KHÔNG có đáp án)
 */
import { kiemNguongSauSuKien } from './canh-bao';
import { dayTrucTiep } from './truc-tiep';
import type { CsdlGhi, Lenh } from './csdl';
import { NGUON_DUOC, docCookie, type MoiTruong } from './danh-tinh';
import { capTuXp, chamLo, docLo, type NguCanhCham } from './so-cai';

const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify({ status: status < 400 ? 'success' : 'error', ...(status < 400 ? { data: b } : { message: b }) }), { status, headers: HDR });

/** Đầu ngày theo giờ Việt Nam (UTC+7), ms. */
export const dauNgayVn = (ms: number): number => Math.floor((ms + 7 * 3600_000) / 86_400_000) * 86_400_000 - 7 * 3600_000;

const tong = async (db: CsdlGhi, chu: string) => {
  const r = await db.tatCa<{ loai: string; s: number }>('SELECT loai, SUM(diem) AS s FROM so_cai WHERE chu = ?1 GROUP BY loai', chu);
  const t = { thuong: 0, yThuc: 0, xp: 0 };
  for (const x of r) { if (x.loai === 'thuong') t.thuong = x.s; else if (x.loai === 'y-thuc') t.yThuc = x.s; else t.xp = x.s; }
  return { ...t, ...capTuXp(t.xp) };
};

export const xuLyDiem = async (req: Request, db: CsdlGhi, env: MoiTruong, bayGio = Date.now(), hoan?: (p: Promise<unknown>) => void): Promise<Response | null> => {
  const p = new URL(req.url).pathname;
  if (p === '/api/noi-dung' && req.method === 'GET') {
    const [g] = await db.tatCa<{ noiDung: string }>('SELECT noi_dung AS noiDung FROM goi_noi_dung WHERE moi_nhat = 1 LIMIT 1');
    if (!g) return new Response(JSON.stringify({ status: 'error', message: 'Chưa có gói nội dung.' }), { status: 404, headers: { ...HDR, 'cache-control': 'public, max-age=60' } });
    return new Response(`{"status":"success","data":${g.noiDung}}`, { headers: { ...HDR, 'cache-control': 'public, max-age=60, s-maxage=300' } });
  }
  if (p === '/api/xep-hang' && req.method === 'GET') {
    const r = await db.tatCa<{ ten: string | null; diem: number }>(
      "SELECT k.ten AS ten, SUM(s.diem) AS diem FROM so_cai s JOIN tai_khoan k ON k.id = s.chu WHERE s.loai = 'thuong' AND s.diem > 0 GROUP BY s.chu ORDER BY diem DESC LIMIT 20");
    return json(r.map((x, i) => ({ hang: i + 1, ten: (x.ten ?? 'Người chơi').slice(0, 20), diem: x.diem })));
  }
  // Đợt 4 Phase G1 (Q3): tín hiệu trình duyệt tự động - CHỈ ghi nhận (một dòng / thiết bị / loại / giờ), không khóa, không chặn.
  if (p === '/api/tin-hieu' && req.method === 'POST') {
    if (!NGUON_DUOC.some((r) => r.test(req.headers.get('origin') ?? ''))) return json('Nguồn gọi không hợp lệ.', 403);
    const tb = env.PHIEN_KHOA ? await docCookie(req.headers.get('cookie'), env.PHIEN_KHOA) : null;
    let tho: { loai?: unknown; chiTiet?: unknown } = {};
    try { tho = await req.json(); } catch { /* rỗng */ }
    const loai = ['webdriver', 'tu-dong', 'devtools'].includes(String(tho.loai)) ? String(tho.loai) : null;
    if (!loai) return json('Loại tín hiệu không hợp lệ.', 400);
    const [gan] = await db.tatCa<{ n: number }>("SELECT COUNT(*) AS n FROM tin_hieu WHERE thiet_bi_id IS ?1 AND loai = ?2 AND luc > datetime('now', '-1 hour')", tb, loai);
    if (!gan?.n) {
      // SEC2: trigger 0030 cộng dồn `an_ninh_tong`; RETURNING -> đẩy trực tiếp tới trạm An ninh (gom 2 s, qua `waitUntil`).
      const chiTiet = String(tho.chiTiet ?? '').slice(0, 200);
      const [r] = await db.tatCa<{ id: number; luc: string }>('INSERT INTO tin_hieu (thiet_bi_id, loai, chi_tiet) VALUES (?1, ?2, ?3) RETURNING id, luc', tb, loai, chiTiet);
      if (r && hoan) hoan(dayTrucTiep({ nguon: 'tin-hieu', id: Number(r.id), loai, muc: 'nghi', ip: null, quocGia: null, thietBi: tb, chiTiet: chiTiet || null, ai: null, luc: r.luc }, bayGio));
      // SEC3: tín hiệu máy khách cũng tính vào ngưỡng "Đáng ngờ" -> kiểm cảnh báo (tối đa 30 s / isolate).
      if (r && hoan) hoan(kiemNguongSauSuKien(db, bayGio));
    }
    return json({ ok: true });
  }
  if (!['/api/su-kien', '/api/diem', '/api/cua-hang', '/api/mua'].includes(p)) return null;
  if (!env.PHIEN_KHOA) return json('Máy chủ chưa cấu hình phiên.', 503);
  if (req.method !== 'GET' && !NGUON_DUOC.some((r) => r.test(req.headers.get('origin') ?? ''))) return json('Nguồn gọi không hợp lệ.', 403);
  const tb = await docCookie(req.headers.get('cookie'), env.PHIEN_KHOA);
  if (!tb) return json('Chưa có thiết bị - tải lại trang.', 401);
  const [tt] = await db.tatCa<{ tk: string | null; khoa: string | null }>('SELECT tai_khoan_id AS tk, bi_khoa_den AS khoa FROM thiet_bi WHERE id = ?1', tb);
  if (!tt) return json('Thiết bị không tồn tại.', 401);
  // `bi_khoa_den` là datetime của SQLite ("YYYY-MM-DD HH:MM:SS", UTC) - so với CÙNG định dạng (chuỗi ISO có chữ T thì trong cùng ngày luôn lớn hơn).
  if (tt.khoa && tt.khoa > new Date(bayGio).toISOString().replace('T', ' ').slice(0, 19)) return json('Thiết bị đang bị tạm khóa.', 403);
  const chu = tt.tk ?? `tb:${tb}`;

  if (p === '/api/diem' && req.method === 'GET') {
    const dh = await db.tatCa<{ ten: string }>("SELECT v.ten FROM so_huu s JOIN vat_pham v ON v.ma = s.ma WHERE s.chu = ?1 AND v.loai = 'danh-hieu'", chu);
    return json({ ...(await tong(db, chu)), danhHieu: dh.map((x) => x.ten), xacMinh: Boolean(tt.tk) });
  }
  if (p === '/api/cua-hang' && req.method === 'GET') {
    const vp = await db.tatCa<{ ma: string; ten: string; moTa: string | null; gia: number; loai: string; co: number }>(
      'SELECT v.ma, v.ten, v.mo_ta AS moTa, v.gia, v.loai, (SELECT COUNT(*) FROM so_huu s WHERE s.chu = ?1 AND s.ma = v.ma) AS co FROM vat_pham v WHERE v.ban = 1 ORDER BY v.gia', chu);
    return json({ soDu: (await tong(db, chu)).thuong, vatPham: vp.map((x) => ({ ...x, co: x.co > 0 })) });
  }
  if (p === '/api/mua' && req.method === 'POST') {
    let ma = '';
    try { ma = String(((await req.json()) as { ma?: unknown }).ma ?? ''); } catch { /* rỗng */ }
    const [v] = await db.tatCa<{ gia: number }>('SELECT gia FROM vat_pham WHERE ma = ?1 AND ban = 1', ma);
    if (!v) return json('Không có vật phẩm này.', 404);
    const [co] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM so_huu WHERE chu = ?1 AND ma = ?2', chu, ma);
    if (co.n) return json('Bạn đã có vật phẩm này.', 409);
    const soDu = (await tong(db, chu)).thuong;
    if (soDu < v.gia) return json('Chưa đủ điểm thưởng.', 402);
    // `su_kien` = mua:<chủ>:<mã> - mua lại cùng món (bấm hai lần) bị UNIQUE chặn, sở hữu là khóa chính - một lô một giao dịch.
    await db.chayLo([
      { sql: "INSERT INTO so_cai (su_kien, chu, thiet_bi_id, loai, diem, ly_do, luc_mk) VALUES (?1, ?2, ?3, 'thuong', ?4, ?5, ?6)", thamSo: [`mua:${chu}:${ma}`, chu, tb, -v.gia, `mua:${ma}`, bayGio] },
      { sql: 'INSERT INTO so_huu (chu, ma) VALUES (?1, ?2)', thamSo: [chu, ma] },
    ]);
    return json({ ma, soDu: soDu - v.gia });
  }
  if (p === '/api/su-kien' && req.method === 'POST') {
    let tho: unknown = null;
    try { tho = await req.json(); } catch { /* rỗng */ }
    const lo = docLo(tho, bayGio);
    if (!lo.length) return json({ nhan: [], ...(await tong(db, chu)) });
    // Bỏ sự kiện đã ghi trước đó (gửi lại) TRƯỚC khi chấm - không để chúng ăn vào trần ngày lần nữa.
    const daCo = new Set((await db.tatCa<{ s: string }>(`SELECT su_kien AS s FROM so_cai WHERE su_kien IN (${lo.map((_, i) => `?${i + 1}`).join(',')})`, ...lo.map((x) => x.id))).map((x) => x.s));
    const moi = lo.filter((x) => !daCo.has(x.id));
    const [goi] = await db.tatCa<{ dapAn: string }>('SELECT dap_an AS dapAn FROM goi_noi_dung WHERE moi_nhat = 1 LIMIT 1');
    let dapAn = new Map<string, { dapAn: number; doKho: number }>();
    try { dapAn = new Map(Object.entries(JSON.parse(goi?.dapAn ?? '{}'))); } catch { /* gói hỏng: không chấm câu hỏi */ }
    const dau = dauNgayVn(bayGio);
    const [hn] = await db.tatCa<{ thuong: number | null }>("SELECT SUM(diem) AS thuong FROM so_cai WHERE chu = ?1 AND loai = 'thuong' AND diem > 0 AND luc_mk >= ?2", chu, dau);
    const [met] = await db.tatCa<{ m: number | null }>("SELECT SUM(CAST(substr(ly_do, 4) AS INTEGER)) AS m FROM so_cai WHERE chu = ?1 AND ly_do LIKE 'qd:%' AND luc_mk >= ?2", chu, dau);
    const daTra = await db.tatCa<{ c: string }>("SELECT substr(ly_do, 6) AS c FROM so_cai WHERE chu = ?1 AND ly_do LIKE 'dung:%'", chu);
    const [qdt] = await db.tatCa<{ t: number | null }>("SELECT MAX(luc_mk) AS t FROM so_cai WHERE chu = ?1 AND ly_do LIKE 'qd:%'", chu);
    const ng: NguCanhCham = { dapAn, homNay: { thuong: hn?.thuong ?? 0, met: met?.m ?? 0 }, daTraLoi: new Set(daTra.map((x) => x.c)), quangDuongTruoc: qdt?.t ?? null };
    const bt = chamLo(moi, ng);
    const lenh: Lenh[] = bt.map((b) => ({ sql: 'INSERT OR IGNORE INTO so_cai (su_kien, chu, thiet_bi_id, loai, diem, ly_do, luc_mk) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)', thamSo: [b.suKien, chu, tb, b.loai, b.diem, b.lyDo, moi.find((m) => b.suKien.startsWith(m.id))?.luc ?? bayGio] }));
    if (lenh.length) await db.chayLo(lenh);
    return json({ nhan: moi.map((x) => x.id).concat([...daCo]), ...(await tong(db, chu)) });
  }
  return json('Phương thức không hợp lệ.', 405);
};
