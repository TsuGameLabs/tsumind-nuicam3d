/**
 * KHÁCH LẠ + CHẶN IP (kế hoạch B3, 23/10/2026) - lõi THUẦN dùng chung Worker `ban-do-3d-api` và `ban-do-3d-phong` (không DOM / runtime).
 *
 *  - `chamDiemKhach`: chấm điểm MỘT yêu cầu theo dấu hiệu "không phải trình duyệt" (UA công cụ dòng lệnh / thư viện HTTP / trình duyệt
 *    tự động, thiếu `Origin` / `Sec-Fetch-*` / `Accept-Language` mà trình duyệt nào cũng gửi, điểm bot của Cloudflare nếu gói có).
 *    `khach-la` (>= 3) ở tuyến GHI -> 403; tuyến ĐỌC vẫn trả (không phá trình duyệt cũ) nhưng ghi `su_kien_an_ninh` -> thủy vân Tự động.
 *    Không có gì tuyệt đối: kẻ giả đủ header như trình duyệt vẫn lọt - lớp này chặn công cụ "ngây thơ" và để lại dấu vết.
 *  - `docIp` / `docCidr` / `trongCidr`: IPv4 + IPv6 (rút gọn `::`, IPv4 nhúng `::ffff:a.b.c.d` coi như IPv4) bằng BigInt.
 *  - `bienDichChan` + `khopChan`: danh sách `chan_ip` (IP / CIDR / quốc gia, có hạn) dịch MỘT lần mỗi 60 s ở isolate, khớp mỗi yêu cầu.
 */

export type MucKhach = 'sach' | 'nghi' | 'khach-la';

export interface DauHieuYeuCau {
  phuongThuc: string;
  ua: string | null;
  origin: string | null;
  secFetchSite: string | null;
  secFetchMode: string | null;
  acceptLanguage: string | null;
  /** `request.cf.botManagement.score` (1 = chắc chắn bot, 99 = người) - gói miễn phí thường KHÔNG có -> null. */
  diemBot?: number | null;
  /** Phòng chơi: WebSocket từ trang trò chơi sang workers.dev luôn là `cross-site` - không tính dấu hiệu chéo trang. */
  choCheoTrang?: boolean;
}

export interface KetQuaKhach { diem: number; muc: MucKhach; lyDo: string[] }

/** Công cụ dòng lệnh / thư viện HTTP: không trình duyệt nào mang các chuỗi này. */
export const UA_CONG_CU = /(^|[\s(;/])(curl|wget|python-requests|python-urllib|python\/|aiohttp|httpx|websockets?\/|websocket-client|go-http-client|okhttp|java\/|apache-httpclient|libwww-perl|lwp::|node-fetch|axios|undici|^node$|got \(|postmanruntime|insomnia|httpie|powershell|winhttp|scrapy|php\/|guzzlehttp|ruby|rest-client|dart\/|reqwest|bun\/|deno\/|nmap|masscan|zgrab|nikto|sqlmap|nuclei)/i;
/** Trình duyệt TỰ ĐỘNG (vẫn là trình duyệt thật: chỉ "nghi", không chặn - bài thử của chính dự án cũng chạy Chromium không đầu). */
export const UA_TU_DONG = /(headlesschrome|phantomjs|puppeteer|playwright|selenium|slimerjs)/i;

const GHI = (pt: string) => !['GET', 'HEAD', 'OPTIONS'].includes(pt.toUpperCase());

export const chamDiemKhach = (d: DauHieuYeuCau): KetQuaKhach => {
  const lyDo: string[] = [];
  let diem = 0;
  const cong = (n: number, l: string) => { diem += n; lyDo.push(l); };
  const ua = (d.ua ?? '').trim();
  const ghi = GHI(d.phuongThuc);
  if (!ua) cong(3, 'ua-trong');
  else if (UA_CONG_CU.test(ua)) cong(3, 'ua-cong-cu');
  else if (UA_TU_DONG.test(ua)) cong(2, 'ua-tu-dong');
  if (ghi && !d.origin) cong(2, 'thieu-origin');
  if (ghi && !d.choCheoTrang && d.secFetchSite && d.secFetchSite !== 'same-origin') cong(2, 'cheo-trang');
  // Safari < 16.4 chưa gửi Sec-Fetch-*: chỉ 1 điểm, một mình không đủ thành "nghi".
  if (!d.secFetchSite && !d.secFetchMode) cong(1, 'thieu-sec-fetch');
  if (!d.acceptLanguage) cong(1, 'thieu-ngon-ngu');
  if (typeof d.diemBot === 'number' && d.diemBot > 0 && d.diemBot < 30) cong(2, 'cf-bot');
  return { diem, muc: diem >= 3 ? 'khach-la' : diem >= 2 ? 'nghi' : 'sach', lyDo };
};

// ---------------------------------------------------------------- IP / CIDR

export interface DiaChiIp { ban: 4 | 6; so: bigint }

const B0 = BigInt(0);
const B8 = BigInt(8);
const B16 = BigInt(16);
const FFFF = BigInt(0xffff);

const docV4 = (s: string): bigint | null => {
  const p = s.split('.');
  if (p.length !== 4) return null;
  let so = B0;
  for (const x of p) {
    if (!/^\d{1,3}$/.test(x) || (x.length > 1 && x[0] === '0')) return null;
    const n = Number(x);
    if (n > 255) return null;
    so = (so << B8) | BigInt(n);
  }
  return so;
};

const docV6 = (s: string): bigint | null => {
  let t = s;
  let duoi: number[] = [];
  // IPv4 nhúng ở cuối (::ffff:1.2.3.4, 64:ff9b::1.2.3.4).
  const m4 = /:(\d+\.\d+\.\d+\.\d+)$/.exec(t);
  if (m4) {
    const v4 = docV4(m4[1]);
    if (v4 === null) return null;
    duoi = [Number(v4 >> B16), Number(v4 & FFFF)];
    // `::ffff:` -> `::ffff`, nhưng `::` (toàn số 0 phía trước) giữ nguyên.
    t = t.slice(0, m4.index + 1);
    if (!t.endsWith('::')) t = t.slice(0, -1);
  }
  const hai = t.split('::');
  if (hai.length > 2) return null;
  const nhom = (x: string) => (x === '' ? [] : x.split(':'));
  const dau = nhom(hai[0]);
  const sau = hai.length === 2 ? nhom(hai[1]) : [];
  const can = 8 - duoi.length;
  if (hai.length === 1 && dau.length !== can) return null;
  if (hai.length === 2 && dau.length + sau.length > can - 1) return null;
  const ds = [...dau, ...Array<string>(can - dau.length - sau.length).fill('0'), ...sau];
  let so = B0;
  for (const x of ds) {
    if (!/^[0-9a-f]{1,4}$/i.test(x)) return null;
    so = (so << B16) | BigInt(parseInt(x, 16));
  }
  for (const n of duoi) so = (so << B16) | BigInt(n);
  return so;
};

const V4_TRONG_V6 = BigInt('0xffff00000000');
const MAT_V4_TRONG_V6 = BigInt('0xffffffffffffffffffffffff00000000');

/** Đọc một địa chỉ; `::ffff:a.b.c.d` trả về IPv4 (Cloudflare đôi khi đưa dạng này). Bỏ `%zone`. Sai -> null. */
export const docIp = (tho: unknown): DiaChiIp | null => {
  if (typeof tho !== 'string') return null;
  const s = tho.trim().replace(/%.*$/, '');
  if (!s || s.length > 64) return null;
  if (!s.includes(':')) { const v = docV4(s); return v === null ? null : { ban: 4, so: v }; }
  const v = docV6(s);
  if (v === null) return null;
  if ((v & MAT_V4_TRONG_V6) === V4_TRONG_V6) return { ban: 4, so: v & BigInt(0xffffffff) };
  return { ban: 6, so: v };
};

export interface Cidr { ban: 4 | 6; mang: bigint; tien: number }

const mat = (ban: 4 | 6, tien: number): bigint => {
  const bit = ban === 4 ? 32 : 128;
  const tat = (BigInt(1) << BigInt(bit)) - BigInt(1);
  return tien === 0 ? B0 : (tat >> BigInt(bit - tien)) << BigInt(bit - tien);
};

/** `1.2.3.4`, `1.2.3.0/24`, `2001:db8::/32`. Bit thừa sau tiền tố bị xóa (`1.2.3.4/24` -> mạng `1.2.3.0/24`). */
export const docCidr = (tho: unknown): Cidr | null => {
  if (typeof tho !== 'string') return null;
  const [dc, tt, thua] = tho.trim().split('/');
  if (thua !== undefined) return null;
  const ip = docIp(dc);
  if (!ip) return null;
  const toiDa = ip.ban === 4 ? 32 : 128;
  // `::ffff:1.2.3.0/120` -> IPv4 /24.
  let tien = toiDa;
  if (tt !== undefined) {
    if (!/^\d{1,3}$/.test(tt)) return null;
    tien = Number(tt);
    if (ip.ban === 4 && dc.includes(':')) tien -= 96;
    if (tien < 0 || tien > toiDa) return null;
  }
  return { ban: ip.ban, mang: ip.so & mat(ip.ban, tien), tien };
};

export const trongCidr = (ip: DiaChiIp, c: Cidr): boolean => ip.ban === c.ban && (ip.so & mat(c.ban, c.tien)) === c.mang;

const vietV4 = (so: bigint) => [24, 16, 8, 0].map((d) => Number((so >> BigInt(d)) & BigInt(255))).join('.');
const vietV6 = (so: bigint): string => {
  const nhom = Array.from({ length: 8 }, (_, i) => Number((so >> BigInt(112 - i * 16)) & FFFF));
  // Rút gọn dãy 0 dài nhất (>= 2 nhóm) thành `::` (RFC 5952).
  let bd = -1; let dai = 0;
  for (let i = 0; i < 8;) {
    if (nhom[i] !== 0) { i += 1; continue; }
    let j = i; while (j < 8 && nhom[j] === 0) j += 1;
    if (j - i > dai && j - i >= 2) { bd = i; dai = j - i; }
    i = j;
  }
  const hex = nhom.map((n) => n.toString(16));
  if (bd < 0) return hex.join(':');
  return `${hex.slice(0, bd).join(':')}::${hex.slice(bd + dai).join(':')}`;
};

/** Dạng chuẩn để lưu / so trùng: IP đơn không có `/`, mạng có `/n`. */
export const chuanHoaCidr = (tho: unknown): string | null => {
  const c = docCidr(tho);
  if (!c) return null;
  const s = c.ban === 4 ? vietV4(c.mang) : vietV6(c.mang);
  return c.tien === (c.ban === 4 ? 32 : 128) ? s : `${s}/${c.tien}`;
};

/** Chặn cả mạng quá rộng là tự khóa chính mình / cả nước: IPv4 >= /8, IPv6 >= /16 mới nhận. */
export const cidrQuaRong = (c: Cidr): boolean => c.tien < (c.ban === 4 ? 8 : 16);

// ---------------------------------------------------------------- Danh sách chặn

export interface QuyTacChan { ma: number; cidr: string | null; quocGia: string | null; hetHan: string | null }
interface QuyTacDich { ma: number; cidr: Cidr | null; quocGia: string | null; hetHanMs: number }
/** SEC3: `choPhep` = DANH SÁCH CHO PHÉP (`cau_hinh` cho_phep_ip) - IP trong đó không bao giờ bị quy tắc nào chặn (kể cả tự động). */
export interface BoChan { ds: QuyTacDich[]; choPhep?: Cidr[] }

/** `YYYY-MM-DD HH:MM:SS` (UTC, dạng `datetime('now')` của D1) hoặc ISO -> ms; null / rác -> Infinity (không hết hạn). */
export const msHetHan = (s: string | null): number => {
  if (!s) return Infinity;
  const t = Date.parse(/[zZ]|[+-]\d\d:\d\d$/.test(s) ? s : `${s.replace(' ', 'T')}Z`);
  return Number.isFinite(t) ? t : Infinity;
};

export const bienDichChan = (ds: QuyTacChan[], choPhep: readonly string[] = []): BoChan => ({
  choPhep: choPhep.map((x) => docCidr(x)).filter((c): c is Cidr => c !== null),
  ds: ds.map((q) => ({ ma: q.ma, cidr: q.cidr ? docCidr(q.cidr) : null, quocGia: q.quocGia ? q.quocGia.toUpperCase() : null, hetHanMs: msHetHan(q.hetHan) }))
    .filter((q) => q.cidr || q.quocGia),
});

/** Quy tắc còn hạn đầu tiên khớp IP hoặc quốc gia (`cf-ipcountry`); không khớp -> null. */
export const khopChan = (bo: BoChan, ipTho: string | null, quocGia: string | null, bayGio: number): { ma: number; hetHanMs: number } | null => {
  const ip = ipTho ? docIp(ipTho) : null;
  const qg = quocGia ? quocGia.toUpperCase() : null;
  if (ip && bo.choPhep?.some((c) => trongCidr(ip, c))) return null;
  for (const q of bo.ds) {
    if (q.hetHanMs <= bayGio) continue;
    if ((q.cidr && ip && trongCidr(ip, q.cidr)) || (q.quocGia && qg && q.quocGia === qg)) return { ma: q.ma, hetHanMs: q.hetHanMs };
  }
  return null;
};

/** Mã hiện cho người bị chặn (họ báo lại mã này để quản trị tra / gỡ). */
export const maChan = (ma: number): string => `CB-${ma}`;

// ---------------------------------------------------------------- Ghi sự kiện có chống lặp

/**
 * Cùng (khóa) trong `khoangMs` chỉ ghi MỘT lần - một kịch bản curl vòng lặp không được biến thành một triệu dòng D1. Bộ nhớ sống trong
 * isolate (mỗi isolate tự đếm - đủ để giữ D1 nhỏ). Quá `tran` khóa thì dọn hết (không cấp phát vô hạn).
 */
export const nenGhi = (boNho: Map<string, number>, khoa: string, bayGio: number, khoangMs = 600_000, tran = 5000): boolean => {
  const cu = boNho.get(khoa);
  if (cu !== undefined && bayGio - cu < khoangMs) return false;
  if (boNho.size >= tran) boNho.clear();
  boNho.set(khoa, bayGio);
  return true;
};
