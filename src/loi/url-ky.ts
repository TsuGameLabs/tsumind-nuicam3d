/**
 * URL KÝ (phase AN-B, 12/11/2026) - lõi THUẦN dùng chung Worker `ban-do-3d-api`, Pages Function và trình duyệt. Chỉ Web Crypto
 * (`crypto.subtle` có ở cả ba nơi), không phụ thuộc runtime.
 *
 * Ba thứ được ký:
 *  1. CHỮ KÝ TUYẾN ĐỘNG (header `x-ky`): `/api/the-gioi`, `/api/tai-nguyen`, `/api/ban-do-3d/public` chỉ trả cho yêu cầu mang
 *     `<hạn base36>.<HMAC(đường dẫn | hạn | mã thiết bị)>`, hạn 10 phút, cấp qua `GET /api/ky` (sau `POST /api/ma-thiet-bi`).
 *     LỆCH KẾ HOẠCH (agent tự chọn): HEADER thay tham số `sig` trên URL - URL giữ nguyên nên bộ đệm service worker / trình duyệt không
 *     phình theo chữ ký, chữ ký không lọt vào lịch sử / nhật ký / Referer, và gọi chéo nguồn mang header lạ thì trình duyệt phải hỏi
 *     CORS trước (Worker không trả CORS cho các tuyến này) - chặn nhúng trộm từ trang khác.
 *  2. LIÊN KẾT CHIA SẺ (`/tham-quan?lk=<token>`): mã ngẫu nhiên 128 bit (Crockford 26 ký tự) + hạn + HMAC 128 bit; dòng D1
 *     `lien_ket_ky` để thu hồi. Phòng chơi nhiều người theo Ô của bản đồ (`workers/phong/src/loc.ts tenPhong`) nên link vị trí CŨNG
 *     là link mời vào phòng ở đó. Ảnh / video người chơi không lên máy chủ (AGENTS.md B.5) - không có link ảnh.
 *  3. VÉ THAO TÁC MỘT LẦN (studio, SEC3 / SEC4 dùng): cùng dạng token, khác phạm vi (`loai`) - token của phạm vi này không dùng được
 *     cho phạm vi khác; dùng xong đánh dấu trong D1 (một lần).
 *
 * So sánh chữ ký thời gian HẰNG (`bangHangThoiGian`). Token sai dạng bị loại TRƯỚC khi tính HMAC (rẻ, không D1).
 */
import { BANG_MA } from './thuy-van';

const enc = new TextEncoder();

// ---------------------------------------------------------------- mã hóa
/** base64url không đệm. Vòng lặp từng byte (không trải mảng vào đối số - `tools/kiem-tra/mau-nguy-hiem.mjs`). */
export const b64url = (b: ArrayLike<number>): string => {
  let s = '';
  for (let i = 0; i < b.length; i += 1) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** 16 byte -> 26 ký tự Crockford base32 (bit cao trước; 130 bit, 2 bit đầu luôn 0). */
export const base32 = (b: ArrayLike<number>): string => {
  let s = '';
  let dem = 0;
  let bit = 0;
  // Đệm trái để tổng số bit chia hết cho 5: 128 bit -> 130 bit.
  const tong = b.length * 8;
  const dau = (5 - (tong % 5)) % 5;
  bit = dau;
  for (let i = 0; i < b.length; i += 1) {
    dem = (dem << 8) | b[i];
    bit += 8;
    while (bit >= 5) { bit -= 5; s += BANG_MA[(dem >>> bit) & 31]; }
    dem &= (1 << bit) - 1;
  }
  return s;
};

export const DO_DAI_MA = 26;
export const LA_MA = /^[0-9A-HJKMNP-TV-Z]{26}$/;

/** Mã ngẫu nhiên 128 bit (CSPRNG). */
export const taoMaNgauNhien = (rng: (b: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string => base32(rng(new Uint8Array(16)));

/** So hai chuỗi thời gian HẰNG theo nội dung (độ dài khác -> sai ngay; độ dài không phải bí mật). */
export const bangHangThoiGian = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i += 1) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
};

// Khóa đã nạp giữ trong isolate / trang: `importKey` mỗi lượt tốn CPU (Workers Free trần 10 ms CPU / request).
let khoaNap: { tho: string; k: Promise<CryptoKey> } | null = null;
/** HMAC-SHA256(bi mật, thông điệp) -> base64url, cắt `kyTu` ký tự đầu (22 = 128 bit, 32 = 192 bit). */
export const hmacB64 = async (bi: string, thongDiep: string, kyTu = 43): Promise<string> => {
  if (khoaNap?.tho !== bi) khoaNap = { tho: bi, k: crypto.subtle.importKey('raw', enc.encode(bi), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) };
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', await khoaNap.k, enc.encode(thongDiep)))).slice(0, kyTu);
};

// ---------------------------------------------------------------- 1. chữ ký tuyến động
/** Tuyến phải mang chữ ký (đúng đường dẫn, không tham số). */
export const TUYEN_KY = ['/api/the-gioi', '/api/tai-nguyen', '/api/ban-do-3d/public'] as const;
export type TuyenKy = typeof TUYEN_KY[number];
export const laTuyenKy = (duong: string): duong is TuyenKy => (TUYEN_KY as readonly string[]).includes(duong);
export const HAN_KY_MS = 10 * 60_000;
/** Header mang chữ ký (máy khách -> Pages Function -> Worker) và header Worker báo lý do 403. */
export const HEADER_KY = 'x-ky';
const DANG_KY = /^([0-9a-z]{6,11})\.([A-Za-z0-9_-]{32})$/;

const thongDiepKy = (duong: string, het: number, tb: string | null): string => `ky:${duong}|${het}|${tb ?? '-'}`;

/** Chữ ký của MỘT tuyến cho thiết bị `tb` (null = chưa có cookie mã thiết bị), hết hạn lúc `het` (ms epoch). */
export const kyTuyen = async (bi: string, duong: string, het: number, tb: string | null): Promise<string> =>
  `${het.toString(36)}.${await hmacB64(bi, thongDiepKy(duong, het, tb), 32)}`;

export interface CapKy { het: number; conLai: number; ky: Record<TuyenKy, string> }
/** Bộ chữ ký cho mọi tuyến động (trả về `GET /api/ky`). `conLai` = giây - máy khách tính hạn theo đồng hồ CỦA NÓ, không theo `het`. */
export const capKy = async (bi: string, tb: string | null, bayGio: number): Promise<CapKy> => {
  const het = bayGio + HAN_KY_MS;
  const ky = {} as Record<TuyenKy, string>;
  for (const d of TUYEN_KY) ky[d] = await kyTuyen(bi, d, het, tb);
  return { het, conLai: Math.floor(HAN_KY_MS / 1000), ky };
};

export type KetQuaKy = 'ok' | 'thieu' | 'sai' | 'het-han';
/**
 * Kiểm header `x-ky`. Hạn xa hơn `HAN_KY_MS` + 1 phút (không thể do máy chủ cấp) = `sai` mà KHÔNG cần tính HMAC; hạn đã qua chỉ là
 * `het-han` khi chữ ký ĐÚNG (máy khách xin lại) - chữ ký sai luôn là `sai` (đếm vi phạm).
 */
export const kiemKy = async (bi: string, giaTri: string | null, duong: string, tb: string | null, bayGio: number): Promise<KetQuaKy> => {
  if (!giaTri) return 'thieu';
  const m = DANG_KY.exec(giaTri);
  if (!m) return 'sai';
  const het = parseInt(m[1], 36);
  if (!Number.isSafeInteger(het) || het > bayGio + HAN_KY_MS + 60_000) return 'sai';
  const dung = await hmacB64(bi, thongDiepKy(duong, het, tb), 32);
  if (!bangHangThoiGian(m[2], dung)) return 'sai';
  return het < bayGio ? 'het-han' : 'ok';
};

// ---------------------------------------------------------------- 2 + 3. token liên kết / vé một lần
/** Phạm vi token: `vi-tri` = link chia sẻ vị trí / mời phòng; `thao-tac` = vé thao tác một lần của studio. */
export type PhamViToken = 'vi-tri' | 'thao-tac';
export const HAN_LK_MAC_DINH_MS = 7 * 24 * 3_600_000;
export const HAN_LK_TOI_DA_MS = 30 * 24 * 3_600_000;
export const HAN_VE_THAO_TAC_MS = 10 * 60_000;
const DANG_TOKEN = /^([0-9A-HJKMNP-TV-Z]{26})\.([0-9a-z]{6,11})\.([A-Za-z0-9_-]{22})$/;
/** Độ dài tối đa của token (26 + 1 + 11 + 1 + 22). */
export const DO_DAI_TOKEN_TOI_DA = 61;

const thongDiepToken = (pv: PhamViToken, ma: string, het: number): string => `lk:${pv}:${ma}|${het}`;

export const taoToken = async (bi: string, pv: PhamViToken, ma: string, het: number): Promise<string> =>
  `${ma}.${het.toString(36)}.${await hmacB64(bi, thongDiepToken(pv, ma, het), 22)}`;

export type KetQuaToken = { kq: 'ok'; ma: string; het: number } | { kq: 'het-han'; ma: string; het: number } | { kq: 'sai' };
/** Kiểm dạng + chữ ký + hạn (KHÔNG D1 - thu hồi / một lần kiểm ở Worker sau bước này). */
export const docToken = async (bi: string, pv: PhamViToken, token: unknown, bayGio: number): Promise<KetQuaToken> => {
  if (typeof token !== 'string' || token.length > DO_DAI_TOKEN_TOI_DA) return { kq: 'sai' };
  const m = DANG_TOKEN.exec(token);
  if (!m) return { kq: 'sai' };
  const het = parseInt(m[2], 36);
  if (!Number.isSafeInteger(het) || het > bayGio + HAN_LK_TOI_DA_MS + 60_000) return { kq: 'sai' };
  if (!bangHangThoiGian(m[3], await hmacB64(bi, thongDiepToken(pv, m[1], het), 22))) return { kq: 'sai' };
  return het < bayGio ? { kq: 'het-han', ma: m[1], het } : { kq: 'ok', ma: m[1], het };
};

/** Mã (26 ký tự) trong token đúng dạng - cho studio / thu hồi; KHÔNG kiểm chữ ký. */
export const maCuaToken = (token: unknown): string | null => (typeof token === 'string' ? DANG_TOKEN.exec(token)?.[1] ?? null : null);

// ---------------------------------------------------------------- dữ liệu link vị trí
export interface DuLieuViTri { x: number; z: number; huong?: number }
const so = (v: unknown, tran: number): number | null => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= tran ? Math.round(v * 10) / 10 : null);
/** Kiểm thân `POST /api/lien-ket`: tọa độ cảnh (m, |x|,|z| <= 100 km), hướng tùy chọn; số ngày hạn 1..30 (mặc định 7). */
export const docYeuCauLienKet = (tho: unknown): { duLieu: DuLieuViTri; hanMs: number } | null => {
  if (!tho || typeof tho !== 'object' || Array.isArray(tho)) return null;
  const o = tho as Record<string, unknown>;
  if (Object.keys(o).some((k) => !['x', 'z', 'huong', 'ngay'].includes(k))) return null;
  const x = so(o.x, 1e5);
  const z = so(o.z, 1e5);
  if (x === null || z === null) return null;
  const h = o.huong === undefined ? undefined : so(o.huong, 10);
  if (h === null) return null;
  const ngay = o.ngay === undefined ? 7 : o.ngay;
  if (typeof ngay !== 'number' || !Number.isInteger(ngay) || ngay < 1 || ngay > 30) return null;
  return { duLieu: { x, z, ...(h === undefined ? {} : { huong: h }) }, hanMs: ngay * 24 * 3_600_000 };
};

/** Tham số trên URL trang của link chia sẻ. */
export const THAM_SO_LK = 'lk';
export const taoUrlLienKet = (goc: string, token: string): string => `${goc}/tham-quan?${THAM_SO_LK}=${encodeURIComponent(token)}`;

// ---------------------------------------------------------------- máy khách: tự gắn chữ ký
type Fetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
/** Đường dẫn cần ký của một lượt fetch CÙNG NGUỒN tới đúng tuyến động; khác -> null. */
export const tuyenCanKy = (input: RequestInfo | URL, goc: string): TuyenKy | null => {
  try {
    const u = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, goc);
    return u.origin === goc && laTuyenKy(u.pathname) ? u.pathname : null;
  } catch { return null; }
};

/**
 * Bọc `fetch`: lượt gọi cùng nguồn tới `TUYEN_KY` được gắn `x-ky` (xin bộ chữ ký qua `xinKy` - một lần mỗi ~9 phút, dùng chung giữa
 * các lượt song song); máy chủ báo `x-ky: het-han` thì xin lại và thử ĐÚNG một lần nữa. Không xin được chữ ký (máy dev không có
 * Worker, mất mạng) -> gọi như cũ, máy chủ quyết. `dongHo` = ms đơn điệu của máy khách (performance.now).
 */
export const bocFetchKy = (goc: Fetch, nguon: () => string, xinKy: () => Promise<{ conLai: number; ky: Partial<Record<TuyenKy, string>> } | null>, dongHo: () => number): Fetch => {
  type Bo = { ky: Partial<Record<TuyenKy, string>>; den: number } | null;
  let bo: Bo = null;
  let dang: Promise<Bo> | null = null;
  const lay = (moi: boolean): Promise<Bo> => {
    if (!moi && bo && dongHo() < bo.den) return Promise.resolve(bo);
    dang ??= xinKy().then((k): Bo => {
      // Gia hạn trước 1 phút (trễ mạng + lệch giữa các isolate).
      bo = k ? { ky: k.ky, den: dongHo() + Math.max(0, k.conLai - 60) * 1000 } : null;
      return bo;
    }).catch(() => null).finally(() => { dang = null; });
    return dang;
  };
  return async (input, init) => {
    const duong = tuyenCanKy(input, nguon());
    if (!duong) return goc(input, init);
    const goi = async (moi: boolean) => {
      const k = (await lay(moi))?.ky[duong];
      if (!k) return goc(input, init);
      const h = new Headers(init?.headers ?? (typeof input === 'object' && 'headers' in input ? input.headers : undefined));
      h.set(HEADER_KY, k);
      return goc(input, { ...init, headers: h });
    };
    const r = await goi(false);
    return r.status === 403 && r.headers.get(HEADER_KY) === 'het-han' ? goi(true) : r;
  };
};

// ---------------------------------------------------------------- máy khách: link chia sẻ ký
/** Token `?lk=` trên URL trang (đúng ký tự / độ dài; chữ ký do máy chủ kiểm). */
export const docThamSoLk = (truyVan: string): string | null => {
  const v = new URLSearchParams(truyVan).get(THAM_SO_LK);
  return v && v.length <= DO_DAI_TOKEN_TOI_DA && /^[0-9A-Za-z._-]+$/.test(v) ? v : null;
};

/** Xin máy chủ một link chia sẻ vị trí. Lỗi / máy dev không có Worker -> null (nơi gọi tự lùi). */
export const xinLienKetKy = async (f: Fetch, goc: string, x: number, z: number, huong?: number): Promise<string | null> => {
  try {
    const r = await f('/api/lien-ket', {
      method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, ...(huong === undefined ? {} : { huong: Math.round(huong * 100) / 100 }) }),
    });
    if (!r.ok) return null;
    const tk = ((await r.json()) as { data?: { token?: unknown } }).data?.token;
    return typeof tk === 'string' && maCuaToken(tk) ? taoUrlLienKet(goc, tk) : null;
  } catch { return null; }
};

export type KetQuaMoLk = DuLieuViTri | 'khong-dung' | 'loi';
/** Mở link: tọa độ, `khong-dung` (hết hạn / thu hồi / sai - báo người chơi), `loi` (mạng / máy chủ - im lặng). */
export const moLienKetKy = async (f: Fetch, token: string): Promise<KetQuaMoLk> => {
  try {
    const r = await f(`/api/lien-ket/${encodeURIComponent(token)}`, { credentials: 'same-origin', headers: { accept: 'application/json' } });
    if (r.status === 403 || r.status === 404 || r.status === 410) return 'khong-dung';
    if (!r.ok) return 'loi';
    const d = ((await r.json()) as { data?: Record<string, unknown> }).data;
    const v = docYeuCauLienKet(d ? { x: d.x, z: d.z, ...(typeof d.huong === 'number' ? { huong: d.huong } : {}) } : null);
    return v ? v.duLieu : 'loi';
  } catch { return 'loi'; }
};
