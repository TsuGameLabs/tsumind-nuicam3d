/**
 * Q1 (23/10/2026): GIÁM SÁT NGƯỜI CHƠI & THIẾT BỊ - lõi THUẦN dùng chung Worker api (`workers/api/src/nguoi-choi.ts`) và studio
 * (thẻ "Người chơi", `src/studio/quan-tri.ts`): đọc bộ lọc từ tham số, dựng câu SQL lọc + phân trang PHÍA MÁY CHỦ, gộp danh sách
 * đang trực tuyến từ các phòng chơi, xuất CSV. Không DOM, không three.js.
 *
 * Trực tuyến: Worker phòng (`workers/phong`) trả danh sách kết nối {tb, ten, phong, vao} qua Service Binding (RPC); Worker api gộp
 * thành `Map<thiết bị, ...>` rồi đưa MẢNG mã thiết bị vào SQL bằng `json_each(?n)` (D1 giới hạn 100 tham số - không dựng `IN (?, ?...)`).
 */
import { docIp } from './khach-la';

export const BO_LOC = ['online', 'offline', 'khoa', 'to-cao', 'moi', 'cung-ip', 'devtools', 'chan', 'da-xoa'] as const;
export type BoLoc = (typeof BO_LOC)[number];
export const NHAN_BO_LOC: Record<BoLoc, string> = {
  online: 'Đang chơi', offline: 'Không trực tuyến', khoa: 'Đang bị khóa', 'to-cao': 'Bị tố cáo (30 ngày)', moi: 'Mới (24 giờ)',
  'cung-ip': 'Dùng chung IP', devtools: 'Nghi DevTools / tự động (30 ngày)', chan: 'Bị chặn IP (30 ngày)', 'da-xoa': 'Đã xóa',
};
/** Cột lọc bằng-giá-trị (hộp chọn lấy từ dữ liệu thật - `sqlChon`). */
export const COT_CHON = { hdh: 't.he_dieu_hanh', td: 't.trinh_duyet_gon', qg: 't.quoc_gia', pb: 't.phien_ban' } as const;
export type KhoaChon = keyof typeof COT_CHON;
export const NHAN_CHON: Record<KhoaChon, string> = { hdh: 'Hệ điều hành', td: 'Trình duyệt', qg: 'Quốc gia', pb: 'Phiên bản' };
/** Loại `tin_hieu` tính là "nghi DevTools / tự động" (cùng `LOAI_CO` của `workers/api/src/bao-mat.ts`). */
export const LOAI_NGHI = ['devtools', 'webdriver', 'tu-dong'];
export const CO_TRANG = [25, 50, 100] as const;
/** Xuất CSV: tối đa từng này dòng một lần (đủ cho một xã; nhiều hơn thì lọc bớt). */
export const TRAN_XUAT = 5000;
/** Thao tác hàng loạt: tối đa từng này thiết bị một lượt. */
export const TRAN_HANG_LOAT = 200;

export interface LocNguoiChoi { q: string; loc: BoLoc[]; chon: Partial<Record<KhoaChon, string>>; trang: number; co: number }

/** Tham số URL -> bộ lọc hợp lệ (rác bị bỏ, trang >= 1, cỡ trang thuộc `CO_TRANG`). */
export const docLocNguoiChoi = (s: URLSearchParams): LocNguoiChoi => {
  const loc = [...new Set((s.get('loc') ?? '').split(',').filter((x): x is BoLoc => (BO_LOC as readonly string[]).includes(x)))];
  const chon: Partial<Record<KhoaChon, string>> = {};
  for (const k of Object.keys(COT_CHON) as KhoaChon[]) { const v = (s.get(k) ?? '').trim().slice(0, 80); if (v) chon[k] = v; }
  const trang = Math.floor(Number(s.get('trang')));
  const co = Number(s.get('co'));
  return {
    q: (s.get('q') ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 80),
    loc, chon,
    trang: Number.isFinite(trang) && trang >= 1 ? Math.min(trang, 100000) : 1,
    co: (CO_TRANG as readonly number[]).includes(co) ? co : 50,
  };
};

/** Bộ lọc -> chuỗi tham số (studio gọi API, bỏ giá trị mặc định cho gọn). */
export const thamSoLoc = (l: LocNguoiChoi): string => {
  const s = new URLSearchParams();
  if (l.q) s.set('q', l.q);
  if (l.loc.length) s.set('loc', l.loc.join(','));
  for (const [k, v] of Object.entries(l.chon)) if (v) s.set(k, v);
  if (l.trang > 1) s.set('trang', String(l.trang));
  if (l.co !== 50) s.set('co', String(l.co));
  return s.toString();
};

/** Ô tìm là một địa chỉ IP (v4 / v6) - máy chủ băm rồi so `ip_bam` (tìm được cả sau 90 ngày khi IP thô đã xóa). */
export const laIpTim = (q: string): boolean => docIp(q.trim()) !== null;

const thoatLike = (s: string): string => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export interface CauSql { where: string; thamSo: unknown[] }

/**
 * Dựng WHERE + ORDER cho `FROM thiet_bi t LEFT JOIN tai_khoan k ON k.id = t.tai_khoan_id`. `ipBam` = băm của ô tìm khi nó là IP
 * (Worker tính - cần khóa bí mật). `online` = mã thiết bị đang trong phòng chơi; `null` = chưa nối Worker phòng (lọc "Đang chơi"
 * khi đó trả rỗng, "Không trực tuyến" không lọc). Các bộ lọc trong `loc` kết hợp bằng VÀ.
 */
export const cauLoc = (l: LocNguoiChoi, o: { ipBam: string | null; online: string[] | null }): CauSql => {
  const ts: unknown[] = [];
  const t = (v: unknown) => `?${ts.push(v)}`;
  const dk: string[] = [l.loc.includes('da-xoa') ? 't.xoa_luc IS NOT NULL' : 't.xoa_luc IS NULL'];
  if (o.ipBam) { const b = t(o.ipBam); dk.push(`(t.ip_bam_cuoi = ${b} OR EXISTS (SELECT 1 FROM truy_cap c WHERE c.thiet_bi_id = t.id AND c.ip_bam = ${b}))`); }
  else if (l.q) {
    const chua = t(`%${thoatLike(l.q)}%`); const dau = t(`${thoatLike(l.q)}%`);
    dk.push(`(t.ten LIKE ${chua} ESCAPE '\\' OR k.ten LIKE ${chua} ESCAPE '\\' OR t.id LIKE ${dau} ESCAPE '\\' OR t.tai_khoan_id LIKE ${dau} ESCAPE '\\')`);
  }
  // Tham số danh sách trực tuyến chỉ thêm khi có bộ lọc dùng nó (D1 / SQLite báo lỗi khi truyền thừa tham số).
  let so: string | null = null;
  const dsOnline = () => (so ??= t(JSON.stringify(o.online)));
  for (const x of l.loc) {
    if (x === 'online') dk.push(o.online ? `t.id IN (SELECT value FROM json_each(${dsOnline()}))` : '0');
    else if (x === 'offline') { if (o.online) dk.push(`t.id NOT IN (SELECT value FROM json_each(${dsOnline()}))`); }
    else if (x === 'khoa') dk.push("t.bi_khoa_den > datetime('now')");
    else if (x === 'to-cao') dk.push("EXISTS (SELECT 1 FROM to_cao x WHERE x.nguoi_bi = t.id AND x.luc > datetime('now', '-30 days'))");
    else if (x === 'moi') dk.push("t.tao_luc > datetime('now', '-24 hours')");
    else if (x === 'cung-ip') dk.push('(t.ip_bam_cuoi IS NOT NULL AND EXISTS (SELECT 1 FROM thiet_bi x WHERE x.ip_bam_cuoi = t.ip_bam_cuoi AND x.id <> t.id AND x.xoa_luc IS NULL))');
    else if (x === 'devtools') dk.push(`EXISTS (SELECT 1 FROM tin_hieu x WHERE x.thiet_bi_id = t.id AND x.loai IN (${LOAI_NGHI.map((v) => `'${v}'`).join(', ')}) AND x.luc > datetime('now', '-30 days'))`);
    else if (x === 'chan') dk.push("EXISTS (SELECT 1 FROM su_kien_an_ninh x WHERE x.muc = 'chan' AND x.luc > datetime('now', '-30 days') AND (x.thiet_bi_id = t.id OR (t.ip_cuoi IS NOT NULL AND x.ip = t.ip_cuoi)))");
  }
  for (const [k, v] of Object.entries(l.chon) as Array<[KhoaChon, string]>) dk.push(`${COT_CHON[k]} = ${t(v)}`);
  return { where: dk.join(' AND '), thamSo: ts };
};

const COT_DS = `t.id AS ma, t.ten, t.tao_luc AS taoLuc, t.lan_cuoi AS lanCuoi, t.ip_cuoi AS ipCuoi, t.quoc_gia AS quocGia,
  t.he_dieu_hanh AS heDieuHanh, t.trinh_duyet_gon AS trinhDuyet, t.phien_ban AS phienBan, t.xoa_luc AS xoaLuc,
  CASE WHEN t.bi_khoa_den > datetime('now') THEN t.bi_khoa_den END AS khoaDen, t.ly_do_khoa AS lyDoKhoa,
  t.tai_khoan_id AS taiKhoan, k.ten AS tenTaiKhoan, k.nha_cung_cap AS nhaCungCap,
  (SELECT COUNT(DISTINCT x.nguoi_to) FROM to_cao x WHERE x.nguoi_bi = t.id AND x.luc > datetime('now', '-30 days')) AS soToCao,
  (SELECT COUNT(*) FROM thiet_bi x WHERE t.ip_bam_cuoi IS NOT NULL AND x.ip_bam_cuoi = t.ip_bam_cuoi AND x.id <> t.id AND x.xoa_luc IS NULL) AS soCungIp,
  (SELECT COUNT(*) FROM tin_hieu x WHERE x.thiet_bi_id = t.id AND x.loai IN (${LOAI_NGHI.map((v) => `'${v}'`).join(', ')}) AND x.luc > datetime('now', '-30 days')) AS soNghi`;
const TU = 'FROM thiet_bi t LEFT JOIN tai_khoan k ON k.id = t.tai_khoan_id';

/** Hai câu: đếm tổng + một trang (hoặc tối đa `TRAN_XUAT` dòng khi xuất CSV). */
export const sqlDanhSach = (l: LocNguoiChoi, o: { ipBam: string | null; online: string[] | null; xuat?: boolean }) => {
  const c = cauLoc(l, o);
  const lim = o.xuat ? TRAN_XUAT : l.co;
  const off = o.xuat ? 0 : (l.trang - 1) * l.co;
  // Đang chơi lên đầu, rồi lần cuối mới nhất; mã thiết bị phá hòa để phân trang ổn định. Tham số thứ tự chỉ ở câu danh sách.
  const thuTu = o.online ? `(t.id IN (SELECT value FROM json_each(?${c.thamSo.length + 1}))) DESC, ` : '';
  return {
    dem: { sql: `SELECT COUNT(*) AS n ${TU} WHERE ${c.where}`, thamSo: c.thamSo },
    ds: { sql: `SELECT ${COT_DS} ${TU} WHERE ${c.where} ORDER BY ${thuTu}t.lan_cuoi DESC, t.id LIMIT ${lim} OFFSET ${off}`, thamSo: o.online ? [...c.thamSo, JSON.stringify(o.online)] : c.thamSo },
  };
};

/** Giá trị có thật cho các hộp chọn (thiết bị chưa xóa, 50 giá trị phổ biến nhất mỗi cột). */
export const sqlChon = (): string => (Object.entries(COT_CHON) as Array<[KhoaChon, string]>).map(([k, cot]) =>
  `SELECT * FROM (SELECT '${k}' AS k, ${cot} AS v, COUNT(*) AS n FROM thiet_bi t WHERE t.xoa_luc IS NULL AND ${cot} IS NOT NULL AND ${cot} <> '' GROUP BY ${cot} ORDER BY n DESC LIMIT 50)`).join(' UNION ALL ');

export const soTrang = (tong: number, co: number): number => Math.max(1, Math.ceil(tong / co));

// ---------------------------------------------------------------- trực tuyến

export interface KetNoiTrucTuyen { tb: string | null; ten: string; phong: string; vao: number }
export interface TrucTuyen { phong: string; ten: string; vao: number; soKetNoi: number }

/**
 * Gộp danh sách kết nối của các phòng. Một thiết bị hai kết nối (hai thẻ / đổi phòng chưa kịp đóng): giữ kết nối MỚI nhất làm phòng
 * hiện tại, đếm `soKetNoi`. Kết nối không có thiết bị (phòng chưa bật vé) chỉ được đếm vào `khach`.
 */
export const gopTrucTuyen = (ds: KetNoiTrucTuyen[]): { theo: Map<string, TrucTuyen>; khach: number; tong: number } => {
  const theo = new Map<string, TrucTuyen>();
  let khach = 0;
  for (const k of ds) {
    if (!k.tb) { khach += 1; continue; }
    const cu = theo.get(k.tb);
    if (!cu) theo.set(k.tb, { phong: k.phong, ten: k.ten, vao: k.vao, soKetNoi: 1 });
    else { cu.soKetNoi += 1; if (k.vao > cu.vao) Object.assign(cu, { phong: k.phong, ten: k.ten, vao: k.vao }); }
  }
  return { theo, khach, tong: ds.length };
};

// ---------------------------------------------------------------- CSV

/**
 * CSV cho Excel: BOM UTF-8, CRLF, trường có , ; " hoặc xuống dòng thì bọc "...". Chống CÔNG THỨC (CSV injection): ô bắt đầu bằng
 * = + - @ tab / CR được thêm dấu nháy đơn - tên thiết bị do người chơi đặt.
 */
export const oCsv = (v: unknown): string => {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",;\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const taoCsv = (cot: Array<[string, string]>, dong: Array<Record<string, unknown>>): string =>
  `﻿${[cot.map(([, nhan]) => oCsv(nhan)).join(','), ...dong.map((d) => cot.map(([k]) => oCsv(d[k])).join(','))].join('\r\n')}\r\n`;

/** Thời lượng đã ở trong phòng, dạng gọn "5 phút" / "2 giờ 10 phút". */
export const thoiLuong = (ms: number): string => {
  const p = Math.max(0, Math.floor(ms / 60_000));
  if (p < 1) return 'vừa vào';
  if (p < 60) return `${p} phút`;
  const g = Math.floor(p / 60);
  return p % 60 ? `${g} giờ ${p % 60} phút` : `${g} giờ`;
};
