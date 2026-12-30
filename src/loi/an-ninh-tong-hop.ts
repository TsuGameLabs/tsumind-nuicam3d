/**
 * Phase SEC2 (14/11/2026, = AN2 + biểu đồ chặn theo mã thiết bị AN-A): AN NINH THỜI GIAN THỰC + BIỂU ĐỒ - lõi THUẦN (không DOM, không
 * D1, không three.js) dùng chung Worker api (`workers/api/src/an-ninh.ts`), Worker phòng (`TramAnNinh`) và studio.
 *
 *  - Tổng hợp sẵn: bảng `an_ninh_tong` (migration 0030, trigger cộng dồn khi ghi sự kiện) theo GIỜ (90 ngày) + 5 PHÚT (48 giờ). Bộ lọc
 *    chi tiết (loại / quốc gia / IP) không có trong bảng tổng -> đọc bảng thô (vẫn có chỉ mục theo `luc`).
 *  - Độ phân giải tự động: <= 24 giờ và trong 48 giờ gần nhất -> 5 phút; <= 14 ngày -> giờ; dài hơn -> ngày (giờ VN).
 *  - Bộ lọc phản ánh query URL (`docBoLoc` / `chuoiBoLoc` đối xứng) - dán đường dẫn là mở đúng khung nhìn.
 *  - Thời gian thực: vé ngắn hạn (`ve-phong.ts`), bộ gom 2 s ở Worker gửi, backoff 1 -> 30 s + jitter + máy trạng thái ở máy khách.
 */
import type { MucSuKien } from './su-kien-an-ninh';
import { lucD1, MUC_AN_NINH, type NguongAnNinh } from './an-ninh';
import { NGUON_STUDIO, XEM_TRUOC_STUDIO } from './ten-mien';

const PHUT = 60_000;
const GIO = 3_600_000;
const NGAY = 86_400_000;
/** Giờ VN = UTC + 7 (không có giờ mùa hè). */
const LECH_VN = 7 * GIO;

export type Buoc = '5p' | 'gio' | 'ngay';
export const DO_DAI_BUOC: Record<Buoc, number> = { '5p': 5 * PHUT, gio: GIO, ngay: NGAY };
export const NHAN_BUOC: Record<Buoc, string> = { '5p': '5 phút', gio: 'giờ', ngay: 'ngày' };
/** Bảng tổng hợp giữ 5 phút trong 48 giờ, giờ trong 90 ngày (cron `donTongHop`). */
export const GIU_5P = 48 * GIO;
export const GIU_GIO = 90 * NGAY;

/** Chọn độ phân giải cho khoảng [tu, den) (ms). */
export const chonBuoc = (tu: number, den: number, bayGio: number): Buoc => {
  const dai = den - tu;
  if (dai <= NGAY && tu >= bayGio - GIU_5P) return '5p';
  if (dai <= 14 * NGAY) return 'gio';
  return 'ngay';
};

/** Đầu khung chứa `t` (ms). Ngày = nửa đêm giờ VN. */
export const dauKhung = (t: number, b: Buoc): number =>
  b === 'ngay' ? Math.floor((t + LECH_VN) / NGAY) * NGAY - LECH_VN : Math.floor(t / DO_DAI_BUOC[b]) * DO_DAI_BUOC[b];

/** Chuỗi D1 UTC `YYYY-MM-DD HH:MM:SS` -> ms (rác -> NaN). */
export const msTuD1 = (s: string): number => Date.parse(`${s.replace(' ', 'T')}Z`);

// ---------------------------------------------------------------- bộ lọc (query URL)

export const KHUNG_NHANH = ['1h', '24h', 'hom-nay', '7d', '30d', 'tuy-chinh'] as const;
export type KhungNhanh = (typeof KHUNG_NHANH)[number];
export const NHAN_KHUNG: Record<KhungNhanh, string> = { '1h': '1 giờ', '24h': '24 giờ', 'hom-nay': 'Hôm nay', '7d': '7 ngày', '30d': '30 ngày', 'tuy-chinh': 'Tùy chỉnh' };
export const NGUON_TONG = ['may-chu', 'may-khach'] as const;
export type NguonTong = (typeof NGUON_TONG)[number];
export const NHAN_NGUON_TONG: Record<NguonTong, string> = { 'may-chu': 'Máy chủ', 'may-khach': 'Máy khách tự báo' };

export interface BoLocBieuDo {
  khung: KhungNhanh;
  /** ms, [tu, den). Khung nhanh: `den` = bây giờ (cuộn theo thời gian thực). */
  tu: number; den: number;
  nguon: NguonTong[]; muc: MucSuKien[];
  loai: string | null; quocGia: string | null; ip: string | null;
}

const danhSach = <T extends string>(tho: string | null, hopLe: readonly T[]): T[] =>
  [...new Set((tho ?? '').split(',').map((x) => x.trim()).filter((x): x is T => (hopLe as readonly string[]).includes(x)))];

/** `YYYY-MM-DDTHH:MM` (ô datetime-local, giờ VN) hoặc `YYYY-MM-DD` -> ms; rác -> null. */
export const docGioVn = (x: string | null): number | null => {
  const s = (x ?? '').trim();
  const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?$/.exec(s);
  if (!m) return null;
  const t = Date.parse(`${m[1]}T${m[2] ?? '00:00'}:00+07:00`);
  return Number.isFinite(t) ? t : null;
};
/** ms -> `YYYY-MM-DDTHH:MM` giờ VN (giá trị ô datetime-local + query URL). */
export const chuoiGioVn = (t: number): string => new Date(t + LECH_VN).toISOString().slice(0, 16);

const KHOANG: Record<Exclude<KhungNhanh, 'hom-nay' | 'tuy-chinh'>, number> = { '1h': GIO, '24h': NGAY, '7d': 7 * NGAY, '30d': 30 * NGAY };

/** Khoảng thời gian của khung nhanh tại `bayGio` (tùy chỉnh: giữ nguyên `tu` / `den`). */
export const khoangKhung = (k: KhungNhanh, bayGio: number, tu?: number, den?: number): { tu: number; den: number } => {
  if (k === 'hom-nay') return { tu: dauKhung(bayGio, 'ngay'), den: bayGio };
  if (k === 'tuy-chinh') return { tu: tu ?? bayGio - NGAY, den: den ?? bayGio };
  return { tu: bayGio - KHOANG[k], den: bayGio };
};

const chu = (sp: URLSearchParams, k: string, max: number, mau: RegExp): string | null => {
  const v = (sp.get(k) ?? '').trim();
  return v && v.length <= max && mau.test(v) ? v : null;
};

/**
 * Query -> bộ lọc (rác bị bỏ, không ném). `khung` mặc định 24h. Tùy chỉnh: `tu` / `den` giờ VN; thiếu / ngược / xa hơn 90 ngày thì kẹp.
 */
export const docBoLoc = (sp: URLSearchParams, bayGio: number): BoLocBieuDo => {
  const k = (KHUNG_NHANH as readonly string[]).includes(sp.get('khung') ?? '') ? (sp.get('khung') as KhungNhanh) : '24h';
  let { tu, den } = khoangKhung(k, bayGio);
  if (k === 'tuy-chinh') {
    den = Math.min(docGioVn(sp.get('den')) ?? bayGio, bayGio);
    tu = docGioVn(sp.get('tu')) ?? den - NGAY;
    if (tu >= den) tu = den - GIO;
  }
  tu = Math.max(tu, bayGio - GIU_GIO);
  const nguon = danhSach(sp.get('nguon'), NGUON_TONG);
  const qg = (sp.get('qg') ?? '').trim().toUpperCase();
  return {
    khung: k, tu, den: Math.max(den, tu + PHUT),
    nguon: nguon.length ? nguon : [...NGUON_TONG], muc: danhSach(sp.get('muc'), MUC_AN_NINH),
    loai: chu(sp, 'loai', 60, /^[a-z0-9-]+$/), quocGia: /^[A-Z]{2}$/.test(qg) ? qg : null,
    ip: chu(sp, 'ip', 64, /^[\da-fA-F.:]+$/),
  };
};

/** Bộ lọc -> query (chỉ ghi khóa khác mặc định). `docBoLoc(chuoiBoLoc(l))` cho lại cùng bộ lọc (khung nhanh tính lại theo giờ đọc). */
export const chuoiBoLoc = (l: BoLocBieuDo): string => {
  const sp = new URLSearchParams();
  if (l.khung !== '24h') sp.set('khung', l.khung);
  if (l.khung === 'tuy-chinh') { sp.set('tu', chuoiGioVn(l.tu)); sp.set('den', chuoiGioVn(l.den)); }
  if (l.nguon.length && l.nguon.length < NGUON_TONG.length) sp.set('nguon', l.nguon.join(','));
  if (l.muc.length) sp.set('muc', l.muc.join(','));
  if (l.loai) sp.set('loai', l.loai);
  if (l.quocGia) sp.set('qg', l.quocGia);
  if (l.ip) sp.set('ip', l.ip);
  return sp.toString();
};

/** Có lọc chi tiết (không có trong bảng tổng) -> đọc bảng thô. */
export const canDocTho = (l: BoLocBieuDo): boolean => !!(l.loai || l.quocGia || l.ip);

// ---------------------------------------------------------------- SQL

const KHUNG_5P = (cot: string) => `substr(${cot}, 1, 14) || printf('%02d', (CAST(substr(${cot}, 15, 2) AS INTEGER) / 5) * 5) || ':00'`;
const KHUNG_GIO = (cot: string) => `substr(${cot}, 1, 13) || ':00:00'`;

/**
 * Câu đếm theo khung: trả các dòng `{ moc, muc, so }` (moc = chuỗi D1 đầu khung 5 phút hoặc giờ - bước `ngay` đọc theo GIỜ rồi gộp ở
 * `cotTheoBuoc`, vì nửa đêm VN = 17h UTC không trùng khung ngày UTC). Tham số đánh số liên tục.
 */
export const sqlTongHop = (l: BoLocBieuDo, buoc: Buoc): { sql: string; thamSo: unknown[] } => {
  const thamSo: unknown[] = [];
  const them = (v: unknown) => { thamSo.push(v); return `?${thamSo.length}`; };
  const b = buoc === '5p' ? '5p' : 'gio';
  const tu = lucD1(dauKhung(l.tu, buoc));
  const den = lucD1(l.den);
  const mucDk = (cot: string) => (l.muc.length ? ` AND ${cot} IN (${l.muc.map(them).join(', ')})` : '');
  if (!canDocTho(l)) {
    const nguon = l.nguon.map(them).join(', ');
    // `<=`: `den` cắt theo giây, nên ở đúng giây đầu của khung mới thì `moc` = `den` (khung ngoài khoảng do `cotTheoBuoc` bỏ).
    const sql = `SELECT moc, muc, SUM(so) AS so FROM an_ninh_tong WHERE buoc = ${them(b)} AND moc >= ${them(tu)} AND moc <= ${them(den)} AND nguon IN (${nguon})${mucDk('muc')} GROUP BY moc, muc`;
    return { sql, thamSo };
  }
  const khung = b === '5p' ? KHUNG_5P : KHUNG_GIO;
  // `den` tính GỒM (luc theo giây): sự kiện ghi cùng giây với yêu cầu vẫn được đếm.
  const phan: string[] = [];
  const pTu = them(tu); const pDen = them(den);
  if (l.nguon.includes('may-chu')) {
    let dk = `luc >= ${pTu} AND luc <= ${pDen}${mucDk('muc')}`;
    if (l.loai) dk += ` AND loai = ${them(l.loai)}`;
    if (l.quocGia) dk += ` AND quoc_gia = ${them(l.quocGia)}`;
    // IP: khớp đúng, hoặc tiền tố khi kết thúc bằng `.` / `:` (như dòng sự kiện).
    if (l.ip) dk += /[.:]$/.test(l.ip) ? ` AND ip LIKE ${them(`${l.ip}%`)}` : ` AND ip = ${them(l.ip)}`;
    phan.push(`SELECT ${khung('luc')} AS moc, muc FROM su_kien_an_ninh WHERE ${dk}`);
  }
  // Máy khách tự báo không có IP / quốc gia: lọc theo hai trường đó thì bỏ nguồn này. Luôn mức 'nghi'.
  if (l.nguon.includes('may-khach') && !l.ip && !l.quocGia && (!l.muc.length || l.muc.includes('nghi'))) {
    phan.push(`SELECT ${khung('luc')} AS moc, 'nghi' AS muc FROM tin_hieu WHERE luc >= ${pTu} AND luc <= ${pDen}${l.loai ? ` AND loai = ${them(l.loai)}` : ''}`);
  }
  if (!phan.length) return { sql: 'SELECT NULL AS moc, NULL AS muc, 0 AS so WHERE 0', thamSo: [] };
  return { sql: `SELECT moc, muc, COUNT(*) AS so FROM (${phan.join(' UNION ALL ')}) GROUP BY moc, muc`, thamSo };
};

/** Biểu đồ chặn theo MÃ THIẾT BỊ (AN-A): vi phạm có mã (api / trang / tay) theo khung + bậc 1..4. */
export const sqlChanTb = (tu: number, den: number, buoc: Buoc): { sql: string; thamSo: unknown[] } => ({
  sql: `SELECT ${(buoc === '5p' ? KHUNG_5P : KHUNG_GIO)('luc')} AS moc, muc, COUNT(*) AS so FROM vi_pham_tan_suat
        WHERE luc >= ?1 AND luc <= ?2 AND ma_tb IS NOT NULL GROUP BY moc, muc`,
  thamSo: [lucD1(dauKhung(tu, buoc)), lucD1(den)],
});
export const SQL_TOP_TB = `SELECT ma_tb AS ma, COUNT(*) AS lan, MAX(muc) AS bac, MAX(luc) AS cuoi FROM vi_pham_tan_suat
  WHERE luc >= ?1 AND luc <= ?2 AND ma_tb IS NOT NULL GROUP BY ma_tb ORDER BY lan DESC, cuoi DESC LIMIT 10`;

// ---------------------------------------------------------------- dữ liệu cột

/** Dữ liệu cột cho uPlot: `moc` = giây epoch đầu khung (cũ -> mới); `so[k][i]` = số của khóa k ở khung i. Khung thiếu = 0. */
export interface DuLieuCot<K extends string = string> { buoc: Buoc; moc: number[]; so: Record<K, number[]> }

export const TRAN_KHUNG = 400;

export const cotTheoBuoc = <K extends string>(
  dong: ReadonlyArray<{ moc: string; muc: string | number; so: number }>, tu: number, den: number, buoc: Buoc, khoa: readonly K[],
): DuLieuCot<K> => {
  const dau = dauKhung(tu, buoc);
  const buocMs = DO_DAI_BUOC[buoc];
  const n = Math.min(TRAN_KHUNG, Math.max(1, Math.ceil((den - dau) / buocMs)));
  const moc: number[] = [];
  for (let i = 0; i < n; i += 1) moc.push((dau + i * buocMs) / 1000);
  const so = Object.fromEntries(khoa.map((k) => [k, new Array<number>(n).fill(0)])) as Record<K, number[]>;
  for (const r of dong) {
    const k = String(r.muc) as K;
    if (!so[k]) continue;
    const t = msTuD1(r.moc);
    if (!Number.isFinite(t)) continue;
    const i = Math.floor((dauKhung(t, buoc) - dau) / buocMs);
    if (i >= 0 && i < n) so[k][i] += Number(r.so) || 0;
  }
  return { buoc, moc, so };
};

/**
 * Cột XẾP CHỒNG cho uPlot (dưới -> trên theo `thuTu`): mảng cộng dồn; chuỗi bị ẩn (bấm chú giải) góp 0 -> trục Y tự co theo phần
 * còn hiện. Trả `[chồng theo thuTu]` + `tong` (đỉnh) + `max` (>= 1).
 */
export const chongCot = <K extends string>(d: DuLieuCot<K>, thuTu: readonly K[], hien: ReadonlySet<K>): { chong: number[][]; tong: number[]; max: number } => {
  const n = d.moc.length;
  const day = new Array<number>(n).fill(0);
  const chong: number[][] = [];
  for (const k of thuTu) {
    const a = d.so[k] ?? [];
    for (let i = 0; i < n; i += 1) if (hien.has(k)) day[i] += a[i] ?? 0;
    chong.push(day.slice());
  }
  let max = 1;
  for (let i = 0; i < n; i += 1) if (day[i] > max) max = day[i];
  return { chong, tong: day, max };
};

/** Tổng từng khóa trên toàn khoảng (chú giải). */
export const tongTheoKhoa = <K extends string>(d: DuLieuCot<K>, khoa: readonly K[]): Record<K, number> =>
  Object.fromEntries(khoa.map((k) => [k, (d.so[k] ?? []).reduce((a, b) => a + b, 0)])) as Record<K, number>;

/**
 * Thêm MỘT sự kiện trực tiếp vào cột (khung nhanh cuộn theo giờ thật: sự kiện sau khung cuối -> đẩy thêm khung rỗng, bỏ khung đầu).
 * Trả false khi sự kiện nằm ngoài khoảng (vd tùy chỉnh trong quá khứ) hoặc khóa lạ - người gọi bỏ qua.
 */
export const congTrucTiep = <K extends string>(d: DuLieuCot<K>, khoa: K, lucMs: number, cuon: boolean): boolean => {
  if (!d.so[khoa] || !d.moc.length || !Number.isFinite(lucMs)) return false;
  const buocMs = DO_DAI_BUOC[d.buoc];
  const dau = dauKhung(lucMs, d.buoc) / 1000;
  let i = Math.round((dau - d.moc[0]) / (buocMs / 1000));
  if (i < 0) return false;
  if (i >= d.moc.length) {
    if (!cuon) return false;
    const them = Math.min(i - d.moc.length + 1, d.moc.length);
    for (let j = 0; j < them; j += 1) {
      d.moc.push(d.moc[d.moc.length - 1] + buocMs / 1000); d.moc.shift();
      for (const a of Object.values(d.so) as number[][]) { a.push(0); a.shift(); }
    }
    i = d.moc.length - 1;
  }
  d.so[khoa][i] += 1;
  return true;
};

// ---------------------------------------------------------------- KPI

export type MauKpi = 'xanh' | 'vang' | 'do';
/** So với ngưỡng 60 phút: vàng >= 80 %, đỏ >= 100 %. Ngưỡng 0 = tắt -> xanh. */
export const mauKpi = (so: number, nguong: number): MauKpi => (nguong <= 0 ? 'xanh' : so >= nguong ? 'do' : so >= 0.8 * nguong ? 'vang' : 'xanh');
export const phanTramNguong = (so: number, nguong: number): number | null => (nguong > 0 ? Math.round((so / nguong) * 100) : null);
export interface KpiAnNinh { dem60: Record<MucSuKien, number>; nguong: NguongAnNinh; ipDangChan: number; maDangChan: number; chan24h: number }

// ---------------------------------------------------------------- thời gian thực: tin của trạm

/** Dòng sự kiện đẩy qua trạm - CÙNG hình dòng của `/an-ninh/dong` (studio chèn thẳng vào danh sách). */
export interface DongTrucTiep {
  nguon: 'su-kien' | 'tin-hieu'; id: number; loai: string; muc: MucSuKien; ip: string | null; quocGia: string | null;
  thietBi: string | null; chiTiet: string | null; ai: null; luc: string;
}
const LA_LUC = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
const chuoiHoacNull = (x: unknown, max: number): string | null => (typeof x === 'string' && x ? x.slice(0, max) : null);

/** Kiểm một dòng (cả ở trạm lẫn máy khách - không tin dữ liệu qua mạng). Dòng hỏng -> null. */
export const kiemDongTrucTiep = (x: unknown): DongTrucTiep | null => {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (o.nguon !== 'su-kien' && o.nguon !== 'tin-hieu') return null;
  if (!Number.isInteger(o.id) || (o.id as number) < 0 || typeof o.loai !== 'string' || !o.loai || o.loai.length > 60) return null;
  if (!(MUC_AN_NINH as readonly unknown[]).includes(o.muc) || typeof o.luc !== 'string' || !LA_LUC.test(o.luc)) return null;
  return {
    nguon: o.nguon, id: o.id as number, loai: o.loai, muc: o.muc as MucSuKien, ip: chuoiHoacNull(o.ip, 64), quocGia: chuoiHoacNull(o.quocGia, 8),
    thietBi: chuoiHoacNull(o.thietBi, 64), chiTiet: chuoiHoacNull(o.chiTiet, 1000), ai: null, luc: o.luc,
  };
};
export const TRAN_LO_TRUC_TIEP = 200;
export const kiemLoTrucTiep = (x: unknown): DongTrucTiep[] =>
  (Array.isArray(x) ? x.slice(0, TRAN_LO_TRUC_TIEP) : []).map(kiemDongTrucTiep).filter((d): d is DongTrucTiep => d !== null);

/** Tin trạm -> máy khách. */
export type TinTram = { t: 'chao'; tg: number } | { t: 'su-kien'; ds: DongTrucTiep[] };
export const docTinTram = (tho: unknown): TinTram | null => {
  if (typeof tho !== 'string' || tho.length > 400_000) return null;
  let o: unknown;
  try { o = JSON.parse(tho); } catch { return null; }
  if (!o || typeof o !== 'object') return null;
  const r = o as Record<string, unknown>;
  if (r.t === 'chao' && typeof r.tg === 'number') return { t: 'chao', tg: r.tg };
  if (r.t === 'su-kien') { const ds = kiemLoTrucTiep(r.ds); return ds.length ? { t: 'su-kien', ds } : null; }
  return null;
};

/** Nguồn được bắt tay với trạm: studio + bản xem trước studio + localhost (máy dev). Vé mới là lớp xác thực chính. */
export const laNguonTram = (o: string | null | undefined): boolean =>
  !!o && (NGUON_STUDIO.includes(o) || XEM_TRUOC_STUDIO.test(o) || /^http:\/\/localhost(:\d+)?$/.test(o));

/** `Sec-WebSocket-Protocol: an-ninh, <vé>` -> vé (hoặc null). */
export const veTuGiaoThuc = (h: string | null): string | null => {
  const ds = (h ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  return ds.length === 2 && ds[0] === 'an-ninh' && /^[A-Za-z0-9_-]{24,600}$/.test(ds[1]) ? ds[1] : null;
};

/** Giao thức con WebSocket: `an-ninh` + vé (vé không nằm trong URL - không lọt nhật ký truy cập). */
export const GIAO_THUC_TRAM = 'an-ninh';
/** Mã đóng của trạm: 4001 vé hết hạn (lấy vé mới, nối lại ngay) · 4003 vé / nguồn sai · 4008 quá 3 kết nối (không tự nối lại). */
export const DONG_TRAM = { hetHan: 4001, tuChoi: 4003, quaGioiHan: 4008 } as const;
export const TOI_DA_KET_NOI_TRAM = 3;
/** Vé trạm sống 60 s (chỉ để bắt tay); kết nối sống tối đa 1 giờ rồi lấy vé mới (kiểm lại Access + vai trò). */
export const HAN_VE_TRAM = 60_000;
export const HAN_KET_NOI_TRAM = GIO;
export const NHIP_TIM = 20_000;
export const HOI_KHI_MAT = 15_000;

// ---------------------------------------------------------------- máy khách: backoff + trạng thái

/** Chờ trước lần nối lại thứ `lan` (0 = lần đầu): 1 s, 2 s, 4 s ... trần 30 s, jitter +-20 % (`ngauNhien` trong [0, 1)). */
export const treNoiLai = (lan: number, ngauNhien: number): number => {
  const goc = Math.min(30_000, 1000 * 2 ** Math.max(0, Math.min(lan, 10)));
  return Math.min(30_000, Math.round(goc * (0.8 + 0.4 * Math.min(Math.max(ngauNhien, 0), 1))));
};

export type TrangThaiTruc = 'dang-noi' | 'truc-tiep' | 'dang-noi-lai' | 'mat-ket-noi' | 'tam-dung' | 'qua-gioi-han';
export const NHAN_TRANG_THAI: Record<TrangThaiTruc, string> = {
  'dang-noi': 'Đang nối', 'truc-tiep': 'Trực tiếp', 'dang-noi-lai': 'Đang nối lại', 'mat-ket-noi': 'Mất kết nối - hỏi lại mỗi 15 giây',
  'tam-dung': 'Tạm dừng', 'qua-gioi-han': 'Đã mở 3 kết nối trực tiếp - đóng bớt thẻ khác',
};
export interface MayTruc { tt: TrangThaiTruc; lanLoi: number; nguoiDung: boolean; an: boolean }
export type SuKienTruc = 'mo' | 'dong' | 'qua-gioi-han' | 'tam-dung' | 'tiep-tuc' | 'an' | 'hien';
export const MAY_TRUC_DAU: MayTruc = { tt: 'dang-noi', lanLoi: 0, nguoiDung: false, an: false };
/** Lỗi liên tiếp từ lần này trở đi -> "Mất kết nối" (vẫn thử nối lại theo backoff, cùng lúc hỏi REST 15 s một lần). */
export const LOI_TOI_MAT = 3;

/** Máy trạng thái kết nối trực tiếp (thuần): tạm dừng = người dùng bấm HOẶC thẻ bị ẩn. */
export const chuyenTruc = (m: MayTruc, e: SuKienTruc): MayTruc => {
  switch (e) {
    case 'mo': return { ...m, tt: m.nguoiDung || m.an ? 'tam-dung' : 'truc-tiep', lanLoi: 0 };
    case 'dong': {
      if (m.nguoiDung || m.an || m.tt === 'qua-gioi-han') return m;
      const lanLoi = m.lanLoi + 1;
      return { ...m, lanLoi, tt: lanLoi >= LOI_TOI_MAT ? 'mat-ket-noi' : 'dang-noi-lai' };
    }
    case 'qua-gioi-han': return { ...m, tt: 'qua-gioi-han' };
    case 'tam-dung': return { ...m, nguoiDung: true, tt: 'tam-dung' };
    case 'an': return { ...m, an: true, tt: m.tt === 'qua-gioi-han' ? m.tt : 'tam-dung' };
    case 'tiep-tuc': { const n = { ...m, nguoiDung: false }; return n.an ? n : { ...n, tt: 'dang-noi', lanLoi: 0 }; }
    case 'hien': { const n = { ...m, an: false }; return n.nguoiDung || n.tt === 'qua-gioi-han' ? n : { ...n, tt: 'dang-noi', lanLoi: 0 }; }
    default: return m;
  }
};
/** Có nên giữ WebSocket mở / hỏi REST định kỳ không. */
export const canNoi = (m: MayTruc): boolean => !m.nguoiDung && !m.an && m.tt !== 'qua-gioi-han';
export const canHoiDinhKy = (m: MayTruc): boolean => canNoi(m) && m.tt === 'mat-ket-noi';

// ---------------------------------------------------------------- Worker: bộ gom 2 s

export interface BoGom<T> { them: (x: T) => Promise<void>; cho: () => number }
/**
 * Gom phần tử trong `choMs` rồi gửi MỘT lô (Worker api / phòng gọi trạm qua RPC - không một lượt gọi mỗi sự kiện). Mọi `them` trong
 * cùng lô trả CÙNG một Promise (người gọi đưa vào `waitUntil` để isolate sống tới khi gửi xong). Lô đầy `toiDa` thì gửi ngay. Lỗi gửi
 * nuốt im (trạm vắng không được làm hỏng việc ghi sự kiện).
 */
export const taoBoGom = <T>(gui: (ds: T[]) => Promise<unknown>, choMs = 2000, toiDa = TRAN_LO_TRUC_TIEP,
  hen: (f: () => void, ms: number) => unknown = (f, ms) => setTimeout(f, ms)): BoGom<T> => {
  let lo: T[] = [];
  let hua: Promise<void> | null = null;
  let xong: (() => void) | null = null;
  let the = 0;
  const guiLo = async () => {
    const ds = lo; const x = xong;
    lo = []; hua = null; xong = null; the += 1;
    try { if (ds.length) await gui(ds); } catch { /* trạm vắng / lỗi mạng */ }
    x?.();
  };
  return {
    them: (x: T) => {
      lo.push(x);
      if (!hua) {
        hua = new Promise<void>((r) => { xong = r; });
        const cua = the;
        // Hẹn của lô ĐÃ gửi sớm (đầy) không được gửi non lô sau.
        hen(() => { if (cua === the) void guiLo(); }, choMs);
      }
      const h = hua;
      if (lo.length >= toiDa) void guiLo();
      return h;
    },
    cho: () => lo.length,
  };
};
