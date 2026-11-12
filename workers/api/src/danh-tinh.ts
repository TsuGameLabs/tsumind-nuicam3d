/**
 * DANH TÍNH (đợt 4, Phase E1): khách mặc định = THIẾT BỊ (mã ngẫu nhiên 128 bit + tên thiết bị, Q7); đăng nhập Google tùy chọn gắn
 * thiết bị vào TÀI KHOẢN. Phiên = cookie `tb` HttpOnly + Secure + SameSite=Lax trên gốc trò chơi (`src/loi/ten-mien.ts`), giá trị `<mã>.<HMAC-SHA256>`
 * (khóa `PHIEN_KHOA` - `wrangler secret put`), không có gì để JS của trang đọc được.
 *
 *   GET   /api/toi                         -> { thietBi: {ma, ten} | null, taiKhoan: {ten, nhaCungCap} | null, google: bool }
 *   POST  /api/thiet-bi        {ten}       -> tạo thiết bị + đặt cookie (đã có cookie hợp lệ thì chỉ đổi tên)
 *   GET   /api/dang-nhap/google            -> 302 sang Google (mã ủy quyền + PKCE S256 + state; chỉ xin `openid profile`)
 *   GET   /api/dang-nhap/google/ve         -> đổi mã lấy id_token, gắn tài khoản, 302 về trò chơi
 *   POST  /api/dang-xuat                   -> bỏ liên kết tài khoản khỏi thiết bị này (thiết bị vẫn là khách)
 *
 * Chống CSRF: tuyến GHI chỉ nhận khi header `Origin` thuộc danh sách (cookie SameSite=Lax vốn không đi theo POST chéo trang).
 * Tên đi qua CÙNG bộ lọc với phòng chơi (`workers/phong/src/loc.ts`).
 */
import { TU_CHAN, boDau } from '../../phong/src/loc';
import { GOC_TRO_CHOI, NGUON_TRO_CHOI, laNguonTroChoi } from '../../../src/loi/ten-mien';
import type { CsdlGhi } from './csdl';
import { docTruyCap, lenhTruyCap } from './truy-cap';

export interface MoiTruong { PHIEN_KHOA?: string; GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string }

/** Origin được gọi API trò chơi - danh sách ở `src/loi/ten-mien.ts`. */
export const NGUON_DUOC = [{ test: (o: string): boolean => laNguonTroChoi(o) }];
/** Gốc trò chơi của CHÍNH yêu cầu: header `x-goc` do Pages Function đặt (người gọi không đặt được - Function dựng Headers mới); cũ -> cũ,
 * mới -> mới. redirect_uri Google phải đăng ký cả hai gốc trong lúc chuyển. */
const gocCua = (req: Request): string => { const o = req.headers.get('x-goc') ?? ''; return NGUON_TRO_CHOI.includes(o) ? o : GOC_TRO_CHOI; };

// Vòng lặp từng byte, không trải mảng vào đối số (tràn ngăn xếp với mảng lớn - tools/kiem-tra/mau-nguy-hiem.mjs).
const b64url = (b: ArrayBuffer | Uint8Array): string => btoa(Array.from(new Uint8Array(b), (x) => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ngauNhien = (n: number): string => b64url(crypto.getRandomValues(new Uint8Array(n)));

const hmac = async (khoa: string, du: string): Promise<string> => {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(khoa), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(du)));
};
/** So sánh thời gian hằng (không lộ độ dài khớp qua thời gian phản hồi). */
const bang = (a: string, b: string): boolean => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i += 1) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };

export const kyCookie = async (ma: string, khoa: string): Promise<string> => `${ma}.${await hmac(khoa, `tb:${ma}`)}`;
export const docCookie = async (header: string | null, khoa: string): Promise<string | null> => {
  const m = /(?:^|;\s*)tb=([A-Za-z0-9_-]{16,64})\.([A-Za-z0-9_-]{43})(?:;|$)/.exec(header ?? '');
  if (!m) return null;
  return bang(m[2], await hmac(khoa, `tb:${m[1]}`)) ? m[1] : null;
};
const datCookie = (gt: string): string => `tb=${gt}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=63072000`;

const HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b: unknown, status = 200, them: Record<string, string> = {}) => new Response(JSON.stringify(b), { status, headers: { ...HDR, ...them } });
const loi = (status: number, message: string) => json({ status: 'error', message }, status);
const chuyen = (den: string, them: Record<string, string> = {}) => new Response(null, { status: 302, headers: { location: den, 'cache-control': 'no-store', ...them } });

/**
 * Tên thiết bị: chữ / số / khoảng / ngoặc / chấm / gạch, 2-40 ký tự, CÙNG danh sách từ chặn của tên người chơi - trừ `dien` / `dong`
 * (bỏ dấu thì trùng "Điện thoại", "Đồng hồ": tên thiết bị thường gặp nhất bị chặn nhầm).
 */
const CHAN_THIET_BI = TU_CHAN.filter((c) => c !== 'dien' && c !== 'dong');
export const locTenThietBi = (tho: unknown): string => {
  const s = typeof tho === 'string' ? tho.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 40) : '';
  if (s.length < 2 || !/^[\p{L}\p{N} ().\-]+$/u.test(s)) return 'Thiết bị';
  const tu = boDau(s).toLowerCase().split(/[\s().\-]+/);
  const gon = tu.join('');
  return CHAN_THIET_BI.some((c) => (c.length <= 4 ? tu.includes(c) : gon.includes(c))) ? 'Thiết bị' : s;
};

export const xuLyDanhTinh = async (req: Request, db: CsdlGhi, env: MoiTruong, layGoogle: typeof fetch = fetch): Promise<Response | null> => {
  const url = new URL(req.url);
  const p = url.pathname;
  if (!['/api/toi', '/api/thiet-bi', '/api/dang-nhap/google', '/api/dang-nhap/google/ve', '/api/dang-xuat'].includes(p)) return null;
  if (!env.PHIEN_KHOA || env.PHIEN_KHOA.length < 32) return loi(503, 'Máy chủ chưa cấu hình phiên.');
  const khoa = env.PHIEN_KHOA;
  const coGoogle = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  const ma = await docCookie(req.headers.get('cookie'), khoa);
  const ghi = req.method !== 'GET';
  if (ghi && !NGUON_DUOC.some((r) => r.test(req.headers.get('origin') ?? ''))) return loi(403, 'Nguồn gọi không hợp lệ.');

  if (p === '/api/toi' && req.method === 'GET') {
    if (!ma) return json({ status: 'success', data: { thietBi: null, taiKhoan: null, google: coGoogle } });
    const [r] = await db.tatCa<{ ten: string; tk: string | null; tkTen: string | null; ncc: string | null; khoa?: string | null; lyDo?: string | null }>(
      "SELECT t.ten, t.tai_khoan_id AS tk, k.ten AS tkTen, k.nha_cung_cap AS ncc, CASE WHEN t.bi_khoa_den > datetime('now') THEN t.bi_khoa_den END AS khoa, t.ly_do_khoa AS lyDo FROM thiet_bi t LEFT JOIN tai_khoan k ON k.id = t.tai_khoan_id WHERE t.id = ?1 AND t.xoa_luc IS NULL", ma);
    // Q1: thiết bị studio đã xóa = như chưa có -> trang tạo thiết bị mới (cookie mới).
    if (!r) return json({ status: 'success', data: { thietBi: null, taiKhoan: null, google: coGoogle } });
    // Q1: ghi truy cập (IP / quốc gia / HĐH / trình duyệt / phiên bản) cùng lô với cập nhật lần cuối.
    await db.chayLo(lenhTruyCap(ma, await docTruyCap(req, khoa)));
    return json({ status: 'success', data: { thietBi: { ma, ten: r.ten }, taiKhoan: r.tk ? { ten: r.tkTen, nhaCungCap: r.ncc } : null, google: coGoogle, ...(r.khoa ? { khoa: { den: r.khoa, lyDo: r.lyDo } } : {}) } });
  }
  if (p === '/api/thiet-bi' && req.method === 'POST') {
    let tho: { ten?: unknown } = {};
    try { tho = await req.json(); } catch { /* thân rỗng: tên mặc định */ }
    const ten = locTenThietBi(tho.ten);
    const trinhDuyet = (req.headers.get('user-agent') ?? '').slice(0, 160);
    const tc = await docTruyCap(req, khoa);
    // Q1: cookie của thiết bị đã bị studio xóa -> tạo thiết bị mới thay vì sửa dòng đã dọn.
    if (ma && (await db.tatCa("UPDATE thiet_bi SET ten = ?2, lan_cuoi = datetime('now') WHERE id = ?1 AND xoa_luc IS NULL RETURNING id", ma, ten)).length) {
      await db.chayLo(lenhTruyCap(ma, tc));
      return json({ status: 'success', data: { thietBi: { ma, ten } } });
    }
    const moi = ngauNhien(16);
    await db.chayLo([{ sql: 'INSERT INTO thiet_bi (id, ten, trinh_duyet) VALUES (?1, ?2, ?3)', thamSo: [moi, ten, trinhDuyet] }, ...lenhTruyCap(moi, tc)]);
    return json({ status: 'success', data: { thietBi: { ma: moi, ten } } }, 201, { 'set-cookie': datCookie(await kyCookie(moi, khoa)) });
  }
  if (p === '/api/dang-xuat' && req.method === 'POST') {
    if (ma) await db.chayLo([{ sql: 'UPDATE thiet_bi SET tai_khoan_id = NULL WHERE id = ?1', thamSo: [ma] }]);
    return json({ status: 'success', data: { ok: true } });
  }
  if (p === '/api/dang-nhap/google' && req.method === 'GET') {
    if (!coGoogle) return loi(503, 'Đăng nhập Google chưa được cấu hình.');
    if (!ma) return chuyen(`${gocCua(req)}/tham-quan.html?dang-nhap=can-thiet-bi`);
    const state = ngauNhien(24);
    const verifier = ngauNhien(48);
    const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    await db.chayLo([{ sql: 'INSERT INTO dang_nhap_tam (state, verifier, thiet_bi_id) VALUES (?1, ?2, ?3)', thamSo: [state, verifier, ma] }]);
    const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID!, redirect_uri: `${gocCua(req)}/api/dang-nhap/google/ve`, response_type: 'code', scope: 'openid profile', state, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account' });
    return chuyen(`https://accounts.google.com/o/oauth2/v2/auth?${q}`);
  }
  if (p === '/api/dang-nhap/google/ve' && req.method === 'GET') {
    if (!coGoogle) return loi(503, 'Đăng nhập Google chưa được cấu hình.');
    const state = url.searchParams.get('state') ?? ''; const code = url.searchParams.get('code') ?? '';
    const [t] = await db.tatCa<{ verifier: string; tb: string; luc: string }>("SELECT verifier, thiet_bi_id AS tb, tao_luc AS luc FROM dang_nhap_tam WHERE state = ?1 AND tao_luc > datetime('now', '-10 minutes')", state);
    await db.chayLo([{ sql: 'DELETE FROM dang_nhap_tam WHERE state = ?1 OR tao_luc < datetime(\'now\', \'-10 minutes\')', thamSo: [state] }]);
    // state phải khớp VÀ thuộc đúng thiết bị đang gọi (chặn nhét mã ủy quyền của người khác vào phiên mình).
    if (!t || !code || t.tb !== ma) return chuyen(`${gocCua(req)}/tham-quan.html?dang-nhap=loi`);
    const tl = await layGoogle('https://oauth2.googleapis.com/token', {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID!, client_secret: env.GOOGLE_CLIENT_SECRET!, redirect_uri: `${gocCua(req)}/api/dang-nhap/google/ve`, grant_type: 'authorization_code', code_verifier: t.verifier }),
    });
    if (!tl.ok) return chuyen(`${gocCua(req)}/tham-quan.html?dang-nhap=loi`);
    const { id_token: idt } = await tl.json() as { id_token?: string };
    // id_token nhận TRỰC TIẾP từ máy chủ token của Google qua TLS (luồng mã ủy quyền có client secret) - OIDC cho phép tin phần thân.
    let claim: { sub?: string; name?: string; aud?: string; iss?: string } = {};
    try { claim = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob((idt ?? '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); } catch { /* hỏng */ }
    if (!claim.sub || claim.aud !== env.GOOGLE_CLIENT_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(claim.iss ?? '')) return chuyen(`${gocCua(req)}/tham-quan.html?dang-nhap=loi`);
    const tk = `google:${claim.sub}`;
    await db.chayLo([
      { sql: "INSERT INTO tai_khoan (id, nha_cung_cap, ma_ngoai, ten) VALUES (?1, 'google', ?2, ?3) ON CONFLICT (id) DO UPDATE SET ten = excluded.ten", thamSo: [tk, claim.sub, (claim.name ?? '').slice(0, 60)] },
      { sql: 'UPDATE thiet_bi SET tai_khoan_id = ?2 WHERE id = ?1', thamSo: [ma, tk] },
    ]);
    return chuyen(`${gocCua(req)}/tham-quan.html?dang-nhap=ok`);
  }
  return loi(405, 'Phương thức không hợp lệ.');
};
