/**
 * VÉ PHÒNG + MÃ TỐ CÁO (đợt 4, Phase G3) - dùng chung cho Worker API và Worker phòng chơi (`workers/phong`), cùng khóa bí mật
 * `PHIEN_KHOA` (đặt bằng `wrangler secret put` ở CẢ HAI Worker).
 *  - Vé phòng: API cấp cho thiết bị (cookie) KHÔNG bị khóa, sống 10 phút; phòng chơi giải vé để biết kết nối thuộc thiết bị nào và
 *    từ chối kết nối không có vé hợp lệ -> thiết bị đang bị khóa không vào được phòng.
 *  - Mã tố cáo: phòng phát cho NGƯỜI KHÁC một mã AES-GCM chứa mã thiết bị (IV ngẫu nhiên mỗi lần - người chơi không đọc được, không
 *    so khớp được giữa hai lần); người tố cáo gửi mã đó về API, API giải ra thiết bị bị tố cáo. Sống 1 giờ.
 */
// Vòng lặp từng byte, không trải mảng vào đối số (tools/kiem-tra/mau-nguy-hiem.mjs).
const b64 = (b: Uint8Array): string => btoa(Array.from(b, (x) => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const tuB64 = (s: string): Uint8Array => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

const khoa = async (bi: string): Promise<CryptoKey> => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`phong:${bi}`)), 'AES-GCM', false, ['encrypt', 'decrypt']);

export const maHoa = async (bi: string, o: unknown): Promise<string> => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await khoa(bi), new TextEncoder().encode(JSON.stringify(o))));
  const ra = new Uint8Array(12 + ct.length); ra.set(iv); ra.set(ct, 12);
  return b64(ra);
};
export const giaiMa = async <T>(bi: string, s: unknown): Promise<T | null> => {
  if (typeof s !== 'string' || s.length < 24 || s.length > 600 || !/^[A-Za-z0-9_-]+$/.test(s)) return null;
  try {
    const b = tuB64(s);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await khoa(bi), b.slice(12));
    return JSON.parse(new TextDecoder().decode(pt)) as T;
  } catch { return null; }
};

export const taoVe = (bi: string, tb: string, bayGio = Date.now()) => maHoa(bi, { l: 've', tb, het: bayGio + 600_000 });
export const docVe = async (bi: string, s: unknown, bayGio = Date.now()): Promise<string | null> => {
  const o = await giaiMa<{ l?: string; tb?: string; het?: number }>(bi, s);
  return o?.l === 've' && typeof o.tb === 'string' && (o.het ?? 0) >= bayGio ? o.tb : null;
};
export const taoMaToCao = (bi: string, tb: string, bayGio = Date.now()) => maHoa(bi, { l: 'tc', tb, het: bayGio + 3600_000 });
export const docMaToCao = async (bi: string, s: unknown, bayGio = Date.now()): Promise<string | null> => {
  const o = await giaiMa<{ l?: string; tb?: string; het?: number }>(bi, s);
  return o?.l === 'tc' && typeof o.tb === 'string' && (o.het ?? 0) >= bayGio ? o.tb : null;
};

/**
 * Phase SEC2: VÉ TRẠM AN NINH - api cấp SAU khi kiểm Access + quyền xem An ninh, studio gửi qua giao thức con WebSocket khi bắt tay với
 * `TramAnNinh` (Worker phòng). Sống `HAN_VE_TRAM` (60 s); mang email (giới hạn 3 kết nối / tài khoản) + cờ quản trị.
 */
export const taoVeTram = (bi: string, email: string, quanTri: boolean, bayGio = Date.now()) => maHoa(bi, { l: 'tram', e: email, qt: quanTri ? 1 : 0, het: bayGio + 60_000 });
export const docVeTram = async (bi: string, s: unknown, bayGio = Date.now()): Promise<{ email: string; quanTri: boolean } | null> => {
  const o = await giaiMa<{ l?: string; e?: string; qt?: number; het?: number }>(bi, s);
  return o?.l === 'tram' && typeof o.e === 'string' && o.e.length <= 200 && (o.het ?? 0) >= bayGio ? { email: o.e, quanTri: o.qt === 1 } : null;
};
