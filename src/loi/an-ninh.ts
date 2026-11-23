/**
 * Q2 (26/10/2026): THẺ AN NINH + TÀI KHOẢN STUDIO - lõi THUẦN (không DOM, không D1) dùng chung Worker api (`workers/api/src/an-ninh.ts`)
 * và studio. Dòng sự kiện GỘP bốn nguồn: `su_kien_an_ninh` (khách lạ / chặn / tần suất), `tin_hieu` (máy khách tự báo - DevTools...),
 * `dang_nhap_studio` (migration 0020) và `nhat_ky` (chỉ thao tác an ninh: khóa / đá / xóa thiết bị, chặn IP, đặt vai trò...).
 * Thời gian trong D1 = `datetime('now')` (UTC, `YYYY-MM-DD HH:MM:SS`) - so chuỗi được.
 */
import type { MucSuKien } from './su-kien-an-ninh';

export const NGUON_AN_NINH = ['su-kien', 'tin-hieu', 'dang-nhap', 'thao-tac'] as const;
export type NguonAnNinh = (typeof NGUON_AN_NINH)[number];
export const MUC_AN_NINH: readonly MucSuKien[] = ['thong-tin', 'nghi', 'khach-la', 'chan'];

/** Hành động `nhat_ky` hiện ở dòng an ninh (còn lại là sửa nội dung - xem ở thẻ Nhật ký). */
export const THAO_TAC_AN_NINH = [
  'khoa-thiet-bi', 'mo-khoa-thiet-bi', 'da-khoi-phong', 'xoa-thiet-bi', 'chan-ip', 'go-chan-ip', 'sua-han-chan-ip',
  'dat-vai-tro', 'sua-cau-hinh-bao-mat', 'sua-nguong-an-ninh', 'tra-ma-truy-vet', 'xuat-csv-nguoi-choi',
  'chan-thiet-bi', 'mo-chan-thiet-bi', 'sua-chan-tu-dong', 'thu-hoi-lien-ket', 'tao-ve-thao-tac', 'huy-chan-ip', 'sua-cho-phep-ip', 'xac-nhan-canh-bao',
] as const;

export interface CotTro { luc: string; nguon: NguonAnNinh; id: number }
export interface LocAnNinh {
  nguon: NguonAnNinh[]; muc: MucSuKien[]; loai: string | null; ip: string | null; thietBi: string | null;
  /** UTC `YYYY-MM-DD HH:MM:SS`; `tu` mặc định 7 ngày trước, không xa hơn 90 ngày (cron xóa). */
  tu: string; den: string | null; truoc: CotTro | null;
  /** SEC2: chỉ dòng MỚI HƠN con trỏ (hỏi lại khi mất WebSocket / bù khi quay lại thẻ) - cũ -> mới. */
  sau?: CotTro | null;
}

const NGAY = 86_400_000;
/** `Date` -> chuỗi thời gian kiểu D1. */
export const lucD1 = (t: number): string => new Date(t).toISOString().slice(0, 19).replace('T', ' ');

/** `YYYY-MM-DD` (giờ VN, nửa đêm) hoặc ISO / D1 đầy đủ -> chuỗi D1 UTC; rác -> null. */
export const docLuc = (x: string | null): string | null => {
  if (!x) return null;
  const s = x.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) { const t = Date.parse(`${s}T00:00:00+07:00`); return Number.isFinite(t) ? lucD1(t) : null; }
  if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/.test(s)) return null;
  const co = /(Z|[+-]\d{2}:\d{2})$/.test(s) ? s.replace(' ', 'T') : `${s.replace(' ', 'T')}Z`;
  const t = Date.parse(co);
  return Number.isFinite(t) ? lucD1(t) : null;
};

const danhSach = <T extends string>(tho: string | null, hopLe: readonly T[]): T[] =>
  [...new Set((tho ?? '').split(',').map((x) => x.trim()).filter((x): x is T => (hopLe as readonly string[]).includes(x)))];

/** Con trỏ trang: `<luc>|<nguon>|<id>` (dòng cuối của trang trước). */
export const chuoiCotTro = (c: CotTro): string => `${c.luc}|${c.nguon}|${c.id}`;
const docCotTro = (x: string | null): CotTro | null => {
  const m = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\|([a-z-]+)\|(\d{1,12})$/.exec(x ?? '');
  return m && (NGUON_AN_NINH as readonly string[]).includes(m[2]) ? { luc: m[1], nguon: m[2] as NguonAnNinh, id: Number(m[3]) } : null;
};

/** Đọc bộ lọc từ query; rác bị bỏ. Không phải quản trị -> bỏ nguồn `dang-nhap` (IP của cán bộ). */
export const docLocAnNinh = (sp: URLSearchParams, bayGio: number, quanTri: boolean): LocAnNinh => {
  const duoc = NGUON_AN_NINH.filter((n) => quanTri || n !== 'dang-nhap');
  const nguon = danhSach(sp.get('nguon'), duoc);
  const chu = (k: string, max: number) => { const v = (sp.get(k) ?? '').trim(); return v && v.length <= max && /^[\w.:/@-]+$/.test(v) ? v : null; };
  const san = lucD1(bayGio - 90 * NGAY);
  const tu = docLuc(sp.get('tu')) ?? lucD1(bayGio - 7 * NGAY);
  return {
    nguon: nguon.length ? nguon : [...duoc], muc: danhSach(sp.get('muc'), MUC_AN_NINH),
    loai: chu('loai', 60), ip: /^[\da-fA-F.:]+$/.test(chu('ip', 64) ?? '') ? chu('ip', 64) : null, thietBi: chu('tb', 64),
    tu: tu < san ? san : tu, den: docLuc(sp.get('den')), truoc: docCotTro(sp.get('truoc')), sau: docCotTro(sp.get('sau')),
  };
};

/** Mỗi nguồn -> cùng một bộ cột: nguon, id, loai, muc, ip, quocGia, thietBi, chiTiet, ai, luc. */
const CHON: Record<NguonAnNinh, string> = {
  'su-kien': "SELECT 'su-kien' AS nguon, id, loai, muc, ip, quoc_gia AS quocGia, thiet_bi_id AS thietBi, chi_tiet AS chiTiet, NULL AS ai, luc FROM su_kien_an_ninh WHERE luc >= ?1",
  'tin-hieu': "SELECT 'tin-hieu' AS nguon, id, loai, 'nghi' AS muc, NULL AS ip, NULL AS quocGia, thiet_bi_id AS thietBi, chi_tiet AS chiTiet, NULL AS ai, luc FROM tin_hieu WHERE luc >= ?1",
  'dang-nhap': "SELECT 'dang-nhap' AS nguon, id, 'dang-nhap-studio' AS loai, 'thong-tin' AS muc, NULLIF(ip, '') AS ip, quoc_gia AS quocGia, NULL AS thietBi, ua AS chiTiet, email AS ai, luc FROM dang_nhap_studio WHERE luc >= ?1",
  'thao-tac': `SELECT 'thao-tac' AS nguon, id, hanh_dong AS loai, 'thong-tin' AS muc, NULL AS ip, NULL AS quocGia, CASE WHEN hanh_dong IN ('khoa-thiet-bi', 'mo-khoa-thiet-bi', 'da-khoi-phong', 'xoa-thiet-bi') THEN doi_tuong END AS thietBi, chi_tiet AS chiTiet, nguoi AS ai, luc FROM nhat_ky WHERE luc >= ?1 AND hanh_dong IN (${THAO_TAC_AN_NINH.map((h) => `'${h}'`).join(', ')})`,
};

/** Câu SQL một trang (100 dòng, mới nhất trước). Tham số đánh số liên tục - SQLite từ chối tham số thừa. */
export const sqlDongAnNinh = (l: LocAnNinh, co = 100): { sql: string; thamSo: unknown[] } => {
  const thamSo: unknown[] = [l.tu];
  const them = (v: unknown) => { thamSo.push(v); return `?${thamSo.length}`; };
  const dk: string[] = [];
  if (l.muc.length) dk.push(`muc IN (${l.muc.map(them).join(', ')})`);
  if (l.loai) dk.push(`loai = ${them(l.loai)}`);
  // IP: khớp đúng, hoặc tiền tố khi kết thúc bằng `.` / `:` (vd `113.161.` = cả mạng nhà mạng).
  if (l.ip) dk.push(/[.:]$/.test(l.ip) ? `ip LIKE ${them(`${l.ip}%`)}` : `ip = ${them(l.ip)}`);
  if (l.thietBi) dk.push(`thietBi = ${them(l.thietBi)}`);
  if (l.den) dk.push(`luc < ${them(l.den)}`);
  if (l.truoc) {
    const [a, b, c] = [them(l.truoc.luc), them(l.truoc.nguon), them(l.truoc.id)];
    dk.push(`(luc < ${a} OR (luc = ${a} AND (nguon < ${b} OR (nguon = ${b} AND id < ${c}))))`);
  }
  if (l.sau) {
    // `luc` chỉ có độ phân giải MỘT GIÂY, nên KHÔNG được so theo thứ tự (luc, nguon, id) như `truoc`: con trỏ đứng ở
    // nguồn `tin-hieu` mà một dòng `su-kien` ghi vào CÙNG GIÂY đó thì `'su-kien' > 'tin-hieu'` = sai -> dòng mới bị
    // loại VĨNH VIỄN khỏi bảng trực tiếp (đo 22/11/2026: cổng CI nhanh thì gãy, máy chậm thì không - xem BAY_DA_GAP).
    // Đúng là: tất cả dòng sau giây `a`, CỘNG mọi dòng trong giây `a` trừ chính nguồn của con trỏ tới `id` đó.
    // Gửi lại vài dòng cùng giây của nguồn khác là chấp nhận được - máy khách chống trùng theo `nguon|id`
    // (`daThay` trong `src/studio/an-ninh-truc-tiep.ts`), và `truoc` (lật trang về quá khứ) giữ nguyên thứ tự tổng.
    const [a, b, c] = [them(l.sau.luc), them(l.sau.nguon), them(l.sau.id)];
    dk.push(`(luc > ${a} OR (luc = ${a} AND NOT (nguon = ${b} AND id <= ${c})))`);
  }
  const hop = l.nguon.map((n) => CHON[n]).join(' UNION ALL ');
  const chieu = l.sau ? 'ASC' : 'DESC';
  return { sql: `SELECT * FROM (${hop})${dk.length ? ` WHERE ${dk.join(' AND ')}` : ''} ORDER BY luc ${chieu}, nguon ${chieu}, id ${chieu} LIMIT ${co}`, thamSo };
};

/** Biểu đồ: số sự kiện theo GIỜ trong 7 ngày (168 cột, cũ -> mới), mỗi cột tách theo mức. Cột thiếu = 0. */
export interface CotGio { gio: string; so: Record<MucSuKien, number> }
export const SQL_THEO_GIO = `SELECT substr(luc, 1, 13) AS gio, muc, COUNT(*) AS so FROM (
  SELECT muc, luc FROM su_kien_an_ninh WHERE luc >= ?1 UNION ALL SELECT 'nghi', luc FROM tin_hieu WHERE luc >= ?1
) GROUP BY gio, muc`;
/** Đếm theo mức từ `?1` (60 phút gần nhất) - so với ngưỡng. */
export const SQL_DEM_MUC = `SELECT muc, COUNT(*) AS so FROM (
  SELECT muc FROM su_kien_an_ninh WHERE luc >= ?1 UNION ALL SELECT 'nghi' FROM tin_hieu WHERE luc >= ?1
) GROUP BY muc`;
export const cotTheoGio = (ds: Array<{ gio: string; muc: string; so: number }>, bayGio: number, soGio = 168): CotGio[] => {
  const gioNay = Math.floor(bayGio / 3_600_000) * 3_600_000;
  const cot: CotGio[] = [];
  const theo = new Map<string, CotGio>();
  for (let i = soGio - 1; i >= 0; i -= 1) {
    const c: CotGio = { gio: lucD1(gioNay - i * 3_600_000).slice(0, 13), so: { 'thong-tin': 0, nghi: 0, 'khach-la': 0, chan: 0 } };
    cot.push(c); theo.set(c.gio, c);
  }
  for (const r of ds) { const c = theo.get(r.gio); if (c && (MUC_AN_NINH as readonly string[]).includes(r.muc)) c.so[r.muc as MucSuKien] += Number(r.so) || 0; }
  return cot;
};

/**
 * Ngưỡng cảnh báo: số sự kiện mỗi mức trong `cuaSo` phút gần nhất (0 = tắt). Lưu ở `cau_hinh` khóa `nguong_an_ninh`.
 * SEC3 (= AN3): thêm mức "Thông tin", cửa sổ phút, thời gian chờ giữa hai cảnh báo cùng mức (`lamMoi` phút) - trong thời gian chờ chỉ
 * báo lại khi số tăng >= `tang` % so với lần báo trước - và công tắc gửi Telegram. Bản lưu cũ (3 mức) đọc vẫn đúng (thiếu = mặc định).
 */
export const MUC_NGUONG = ['thong-tin', 'nghi', 'khach-la', 'chan'] as const;
export type MucNguong = (typeof MUC_NGUONG)[number];
export type NguongAnNinh = Record<MucNguong, number> & { cuaSo: number; lamMoi: number; tang: number; telegram: boolean };
export const NGUONG_MAC_DINH: NguongAnNinh = { 'thong-tin': 0, nghi: 30, 'khach-la': 20, chan: 50, cuaSo: 60, lamMoi: 15, tang: 50, telegram: true };
/** Miền giá trị từng trường số (kiểm cả studio - tại chỗ - lẫn Worker). */
export const MIEN_NGUONG: Record<Exclude<keyof NguongAnNinh, 'telegram'>, { min: number; max: number }> = {
  'thong-tin': { min: 0, max: 100_000 }, nghi: { min: 0, max: 100_000 }, 'khach-la': { min: 0, max: 100_000 }, chan: { min: 0, max: 100_000 },
  cuaSo: { min: 5, max: 1440 }, lamMoi: { min: 1, max: 1440 }, tang: { min: 10, max: 1000 },
};
/** Một trường: số nguyên trong miền -> null; sai -> câu lỗi hiện ngay cạnh ô. */
export const loiTruongNguong = (k: keyof typeof MIEN_NGUONG, x: unknown): string | null => {
  const { min, max } = MIEN_NGUONG[k];
  const n = typeof x === 'string' && x.trim() === '' ? NaN : Number(x);
  return Number.isInteger(n) && n >= min && n <= max ? null : `Nhập số nguyên ${min}..${max.toLocaleString('vi-VN')}.`;
};
export const docNguong = (x: unknown): NguongAnNinh | null => {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const kq = { ...NGUONG_MAC_DINH };
  for (const k of Object.keys(MIEN_NGUONG) as Array<keyof typeof MIEN_NGUONG>) {
    if (o[k] === undefined) continue;
    if (loiTruongNguong(k, o[k])) return null;
    kq[k] = Number(o[k]);
  }
  if (o.telegram !== undefined) { if (typeof o.telegram !== 'boolean') return null; kq.telegram = o.telegram; }
  return kq;
};
export interface CanhBao { muc: MucNguong; so: number; nguong: number }
export const canhBaoNguong = (dem: Partial<Record<string, number>>, n: Partial<NguongAnNinh>): CanhBao[] =>
  MUC_NGUONG.filter((k) => (n[k] ?? 0) > 0 && (dem[k] ?? 0) >= (n[k] ?? 0)).map((k) => ({ muc: k, so: dem[k] ?? 0, nguong: n[k] ?? 0 }));

/** Ghi đăng nhập studio: lần đầu (email, IP, ngày) trong isolate thì ghi, sau đó tối đa 10 phút / lần (chỉ cập nhật lần cuối). */
export const CHU_KY_DANG_NHAP = 600_000;
export const canGhiDangNhap = (boDem: Map<string, number>, khoa: string, bayGio: number): boolean => {
  const cu = boDem.get(khoa);
  if (cu !== undefined && bayGio - cu < CHU_KY_DANG_NHAP) return false;
  if (boDem.size > 2000) boDem.clear();
  boDem.set(khoa, bayGio);
  return true;
};

/** Thẻ Tài khoản: gộp vai trò + đăng nhập + số thao tác theo email (chủ sở hữu luôn có, kể cả chưa đăng nhập). */
export interface TaiKhoan {
  email: string; vaiTro: string[]; chuSoHuu: boolean;
  lanDau: string | null; lanCuoi: string | null; soNgay: number; soIp: number; ipCuoi: string | null; quocGiaCuoi: string | null; uaCuoi: string | null;
  soThaoTac: number; thaoTacCuoi: string | null;
}
export const gopTaiKhoan = (
  vaiTro: Array<{ email: string; v: string }>, chu: string[],
  dn: Array<{ email: string; lanDau: string; lanCuoi: string; soNgay: number; soIp: number; ip: string | null; quocGia: string | null; ua: string | null }>,
  tt: Array<{ email: string; so: number; cuoi: string }>,
): TaiKhoan[] => {
  const m = new Map<string, TaiKhoan>();
  const lay = (email: string) => m.get(email) ?? m.set(email, {
    email, vaiTro: [], chuSoHuu: chu.includes(email), lanDau: null, lanCuoi: null, soNgay: 0, soIp: 0, ipCuoi: null, quocGiaCuoi: null, uaCuoi: null, soThaoTac: 0, thaoTacCuoi: null,
  }).get(email)!;
  for (const e of chu) lay(e);
  for (const r of vaiTro) lay(r.email).vaiTro.push(r.v);
  for (const r of dn) Object.assign(lay(r.email), { lanDau: r.lanDau, lanCuoi: r.lanCuoi, soNgay: Number(r.soNgay), soIp: Number(r.soIp), ipCuoi: r.ip || null, quocGiaCuoi: r.quocGia, uaCuoi: r.ua });
  for (const r of tt) Object.assign(lay(r.email), { soThaoTac: Number(r.so), thaoTacCuoi: r.cuoi });
  return [...m.values()].sort((a, b) => (b.lanCuoi ?? '').localeCompare(a.lanCuoi ?? '') || a.email.localeCompare(b.email));
};

// ---------------------------------------------------------------- studio (Q2b): nhãn, hình biểu đồ, câu cảnh báo

export const NHAN_NGUON_AN_NINH: Record<NguonAnNinh, string> = {
  'su-kien': 'Máy chủ', 'tin-hieu': 'Máy khách tự báo', 'dang-nhap': 'Đăng nhập studio', 'thao-tac': 'Thao tác cán bộ',
};
const NHAN_TIN_HIEU: Record<string, string> = { devtools: 'Mở công cụ lập trình (DevTools)' };
const NHAN_THAO_TAC: Record<(typeof THAO_TAC_AN_NINH)[number], string> = {
  'khoa-thiet-bi': 'Khóa thiết bị', 'mo-khoa-thiet-bi': 'Mở khóa thiết bị', 'da-khoi-phong': 'Đá khỏi phòng', 'xoa-thiet-bi': 'Xóa thiết bị',
  'chan-ip': 'Chặn IP / quốc gia', 'go-chan-ip': 'Gỡ chặn IP', 'sua-han-chan-ip': 'Sửa hạn chặn IP', 'dat-vai-tro': 'Đặt vai trò studio',
  'sua-cau-hinh-bao-mat': 'Sửa cấu hình bảo mật', 'sua-nguong-an-ninh': 'Sửa ngưỡng cảnh báo', 'tra-ma-truy-vet': 'Tra mã thủy vân', 'xuat-csv-nguoi-choi': 'Xuất CSV người chơi',
  'chan-thiet-bi': 'Chặn mã thiết bị', 'mo-chan-thiet-bi': 'Mở chặn mã thiết bị', 'sua-chan-tu-dong': 'Sửa ngưỡng chặn tự động',
  'thu-hoi-lien-ket': 'Thu hồi liên kết chia sẻ', 'tao-ve-thao-tac': 'Tạo vé thao tác một lần',
  'huy-chan-ip': 'Hủy chặn IP', 'sua-cho-phep-ip': 'Sửa danh sách cho phép', 'xac-nhan-canh-bao': 'Xác nhận cảnh báo',
};
/** Nhãn loại theo nguồn (sự kiện máy chủ: bảng Q0 `nhanLoai`). Loại lạ hiện nguyên mã. */
export const nhanLoaiTheoNguon = (nguon: string, loai: string, nhanSuKien: (l: string) => string): string => {
  if (nguon === 'tin-hieu') return NHAN_TIN_HIEU[loai] ?? `Tín hiệu ${loai}`;
  if (nguon === 'thao-tac') return NHAN_THAO_TAC[loai as keyof typeof NHAN_THAO_TAC] ?? loai;
  if (nguon === 'dang-nhap') return 'Mở studio';
  return nhanSuKien(loai);
};

/** Biểu đồ cột XẾP CHỒNG theo mức (dưới -> trên: chặn, khách lạ, nghi, thông tin). Tọa độ SVG, gốc trên-trái, trục y lật. */
export const THU_TU_CHONG: readonly MucSuKien[] = ['chan', 'khach-la', 'nghi', 'thong-tin'];
export interface HinhBieuDo {
  max: number;
  cot: Array<{ x: number; w: number; gio: string; tong: number; khoi: Array<{ muc: MucSuKien; y: number; h: number }> }>;
  /** Vạch nửa đêm giờ VN (UTC 17h) - nhãn `dd/mm`. */
  vach: Array<{ x: number; nhan: string }>;
}
export const hinhBieuDo = (cot: CotGio[], rong: number, cao: number): HinhBieuDo => {
  const tong = cot.map((c) => THU_TU_CHONG.reduce((t, m) => t + c.so[m], 0));
  const max = tong.reduce((a, b) => (b > a ? b : a), 1);
  const buoc = rong / Math.max(1, cot.length);
  const w = Math.max(1, buoc - (buoc > 3 ? 1 : 0));
  const kq: HinhBieuDo = { max, cot: [], vach: [] };
  cot.forEach((c, i) => {
    const x = i * buoc;
    let day = cao;
    const khoi: HinhBieuDo['cot'][number]['khoi'] = [];
    for (const m of THU_TU_CHONG) {
      if (!c.so[m]) continue;
      const h = (c.so[m] / max) * cao;
      day -= h;
      khoi.push({ muc: m, y: day, h });
    }
    kq.cot.push({ x, w, gio: c.gio, tong: tong[i], khoi });
    if (c.gio.endsWith(' 17')) { const d = new Date(Date.parse(`${c.gio}:00:00Z`) + 7 * 3_600_000); kq.vach.push({ x, nhan: `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}` }); }
  });
  return kq;
};

/** Một câu cho banner đỏ đầu studio; rỗng = không cảnh báo. */
export const chuCanhBao = (ds: CanhBao[], nhanMuc: (m: string) => string, cuaSo = 60): string =>
  ds.length ? `Cảnh báo an ninh - ${cuaSo} phút qua: ${ds.map((c) => `${nhanMuc(c.muc)} ${c.so} sự kiện (ngưỡng ${c.nguong})`).join('; ')}.` : '';
