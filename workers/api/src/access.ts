/**
 * KIỂM JWT CỦA CLOUDFLARE ACCESS (đợt 4, Phase C3). Studio (`ubnd-3d-studio`) đứng sau Access: mọi lượt tới đã qua đăng nhập OTP
 * email ở biên, và Access gắn header `Cf-Access-Jwt-Assertion` (RS256). Worker KHÔNG tin header đó trần - kiểm chữ ký bằng khóa công
 * khai của chính nhóm Access (`https://<nhom>/cdn-cgi/access/certs`), rồi `iss`, `aud`, `exp`, `nbf`.
 *
 * Thiếu cấu hình (`ACCESS_TEAM_DOMAIN` / `ACCESS_AUD`) -> TỪ CHỐI mọi lượt (đóng khi lỗi), không có chế độ "tạm mở" nào.
 * Hàm thuần: `layKhoa` + `bayGio` tiêm vào để vitest kiểm được bằng khóa tự sinh.
 */

export interface CauHinhAccess { ACCESS_TEAM_DOMAIN?: string; ACCESS_AUD?: string }
export interface DanhTinhAccess { email: string; sub: string; iat: number }
export type LayKhoa = (url: string) => Promise<{ keys: JsonWebKey[] }>;

const tuB64url = (s: string): Uint8Array => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  const ra = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i += 1) ra[i] = b.charCodeAt(i);
  return ra;
};
const docJson = (s: string): Record<string, unknown> | null => {
  try { const v = JSON.parse(new TextDecoder().decode(tuB64url(s))); return v && typeof v === 'object' ? v : null; } catch { return null; }
};

/** Tên nhóm Access hợp lệ: `<ten>.cloudflareaccess.com`, chữ thường. Chặn cấu hình trỏ khóa sang máy chủ khác. */
export const nhomHopLe = (d: string | undefined): d is string => typeof d === 'string' && /^[a-z0-9-]+\.cloudflareaccess\.com$/.test(d);

// Bộ đệm khóa trong một isolate (Access xoay khóa định kỳ; `kid` lạ thì tải lại một lần).
let boDem: { nhom: string; luc: number; keys: JsonWebKey[] } | null = null;
export const xoaBoDemKhoa = (): void => { boDem = null; };

const layKhoaCongKhai = async (nhom: string, kid: string, layKhoa: LayKhoa, bayGio: number): Promise<JsonWebKey | null> => {
  const tim = (ds: JsonWebKey[]) => ds.find((k) => (k as { kid?: string }).kid === kid && k.kty === 'RSA') ?? null;
  if (boDem && boDem.nhom === nhom && bayGio - boDem.luc < 3600_000) { const k = tim(boDem.keys); if (k) return k; }
  const { keys } = await layKhoa(`https://${nhom}/cdn-cgi/access/certs`);
  if (!Array.isArray(keys)) return null;
  boDem = { nhom, luc: bayGio, keys };
  return tim(keys);
};

/** `null` = không hợp lệ (bất kỳ lý do gì). Không phân biệt lý do ra ngoài - chỉ "chưa đăng nhập". */
export const kiemJwtAccess = async (
  jwt: string | null, cfg: CauHinhAccess, layKhoa: LayKhoa = async (u) => (await fetch(u)).json(), bayGio = Date.now(),
): Promise<DanhTinhAccess | null> => {
  const nhom = cfg.ACCESS_TEAM_DOMAIN?.trim().toLowerCase();
  const aud = cfg.ACCESS_AUD?.trim();
  if (!jwt || !nhomHopLe(nhom) || !aud) return null;
  const phan = jwt.split('.');
  if (phan.length !== 3) return null;
  const dau = docJson(phan[0]); const than = docJson(phan[1]);
  if (!dau || !than || dau.alg !== 'RS256' || typeof dau.kid !== 'string') return null;
  const k = await layKhoaCongKhai(nhom, dau.kid, layKhoa, bayGio).catch(() => null);
  if (!k) return null;
  const khoa = await crypto.subtle.importKey('jwk', { kty: k.kty, n: k.n, e: k.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']).catch(() => null);
  if (!khoa) return null;
  const dung = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', khoa, tuB64url(phan[2]), new TextEncoder().encode(`${phan[0]}.${phan[1]}`)).catch(() => false);
  if (!dung) return null;
  const giay = Math.floor(bayGio / 1000);
  const auds = Array.isArray(than.aud) ? than.aud : [than.aud];
  if (than.iss !== `https://${nhom}` || !auds.includes(aud)) return null;
  if (typeof than.exp !== 'number' || than.exp < giay - 30) return null;
  if (typeof than.nbf === 'number' && than.nbf > giay + 30) return null;
  const email = typeof than.email === 'string' ? than.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return null;
  // AN1: `iat` = lúc Access cấp phiên - mã CSRF gắn với nó (phiên mới = mã mới).
  return { email, sub: typeof than.sub === 'string' ? than.sub : '', iat: typeof than.iat === 'number' && Number.isFinite(than.iat) ? Math.floor(than.iat) : 0 };
};
