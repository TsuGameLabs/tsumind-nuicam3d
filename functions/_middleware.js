/**
 * NONCE CSP CHO TRANG HTML (23/10/2026, sau Q1). Bot Fight Mode của Cloudflare chèn một script NỘI TUYẾN (JavaScript Detections,
 * không tắt được ở gói miễn phí) vào mọi trang HTML của trò chơi -> CSP chặn -> lỗi console. Cloudflare gắn nonce lấy từ TIÊU ĐỀ
 * CSP vào script họ chèn, nên ở đây mỗi lượt tải trang thêm một nonce ngẫu nhiên vào `script-src` (lõi `src/loi/csp-nonce.ts`).
 * KHÔNG `unsafe-inline` / `unsafe-eval`.
 *
 * Chỉ chạy cho các đường dẫn HTML liệt kê trong `public/_routes.json` (+ /api/*) - ảnh, mô hình, assets KHÔNG gọi Function (hạn mức
 * 100.000 lượt / ngày miễn phí). Phản hồi không phải HTML / không có CSP thì trả nguyên.
 *
 * Phase AN-A (12/11/2026): mỗi lượt tải TRANG (không phải /api/*) hỏi Worker `GET /api/kiem-trang` qua service binding - Worker đếm lượt
 * tải trang theo mã thiết bị (cookie `__Host-tb`) / IP và trả 403 `chanTb` khi đang bị chặn -> trả TRANG CHẶN thân thiện (mã thiết bị,
 * thời hạn, cách khiếu nại; lõi `src/loi/ma-thiet-bi.ts` `dongChan`). Worker lỗi / chưa có binding -> cho qua (không khóa người chơi
 * vì máy chủ lỗi).
 *
 * Phase SEC5 (23/11/2026): đường BẪY dạng trang (`/wp-login.php`, `/.env`, `/phpmyadmin`... - `src/loi/tuyen-bay.ts`) báo về Worker
 * qua service binding rồi trả nguyên phản hồi của Pages (404 như mọi đường không có) - Worker chặn bậc 2. Các đường đó PHẢI có trong
 * `public/_routes.json` mới tới được Function; không đường nào trong số đó là trang thật của trò chơi.
 *
 * Phase SEC1 (13/11/2026): `TI_LE_MAU.troChoi` lượt tải trang được gắn thêm `report-to csp` vào CSP, CSP Report-Only Trusted Types
 * (`require-trusted-types-for 'script'`) và `Reporting-Endpoints: csp="/api/csp-bao-cao"` (lõi `src/loi/bao-cao-csp.ts`). LẤY MẪU vì mỗi
 * lượt gửi báo cáo tốn một lượt Function + Worker của gói free; lượt không được chọn không có Report-Only (không rác console).
 */
import { canNonce, taoNonce, themNonce } from '../src/loi/csp-nonce';
import { DUONG_BAO_CAO, layMau, TI_LE_MAU, tieuDeBaoCao } from '../src/loi/bao-cao-csp';
import { dongChan } from '../src/loi/ma-thiet-bi';
import { laTuyenBay } from '../src/loi/tuyen-bay';

const DAU_HIEU = ['cf-connecting-ip', 'cf-ipcountry', 'user-agent', 'sec-fetch-site', 'sec-fetch-mode', 'accept-language'];
const COOKIE_MA = /(?:^|;\s*)(__Host-tb=[0-9A-Z]{8}\.[A-Za-z0-9_-]{22,64})(?:;|$)/;

const thoat = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Hỏi Worker; trả `chanTb` khi bị chặn, null khi được đi tiếp / lỗi. */
const kiemTrang = async (request, env) => {
  if (!env?.API) return null;
  const h = new Headers({ accept: 'application/json', 'x-khach': '1' });
  for (const k of DAU_HIEU) { const v = request.headers.get(k); if (v) h.set(k, v); }
  const tb = COOKIE_MA.exec(request.headers.get('cookie') ?? '');
  if (tb) h.set('cookie', tb[1]);
  try {
    const tl = await env.API.fetch(new Request('https://api.noi-bo/api/kiem-trang', { headers: h }));
    if (tl.status !== 403) return null;
    const j = await tl.json();
    return j?.chanTb ?? null;
  } catch { return null; }
};

export const trangChan = (chanTb) => {
  const { tieuDe, dong } = dongChan(chanTb);
  const nonce = taoNonce();
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${thoat(tieuDe)} - Núi Cấm 3D</title><style nonce="${nonce}">
:root{color-scheme:light dark;--nen:#f8fafc;--chu:#0f172a;--phu:#475569;--vien:#cbd5e1;--nhan:#b45309}
@media (prefers-color-scheme:dark){:root{--nen:#0b1220;--chu:#f1f5f9;--phu:#94a3b8;--vien:#334155;--nhan:#fbbf24}}
body{margin:0;min-height:100dvh;display:grid;place-items:center;background:var(--nen);color:var(--chu);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:34rem;margin:1rem;padding:1.5rem;border:1px solid var(--vien);border-radius:12px}
h1{margin:0 0 .75rem;font-size:1.35rem;color:var(--nhan)}p{margin:.5rem 0}p.ma{font:600 1.1rem ui-monospace,monospace;letter-spacing:.05em}
p.phu{color:var(--phu);font-size:.9rem}
</style></head><body><main role="alert"><h1>${thoat(tieuDe)}</h1>${dong.map((d) => `<p${d.startsWith('Mã thiết bị') ? ' class="ma"' : d.startsWith('Nếu bạn') ? ' class="phu"' : ''}>${thoat(d)}</p>`).join('')}</main></body></html>`;
  return new Response(html, {
    status: 403,
    headers: {
      'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY',
      'content-security-policy': `default-src 'none'; style-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      ...(chanTb?.den ? { 'retry-after': String(Math.max(1, Math.ceil((Date.parse(chanTb.den) - Date.now()) / 1000))) } : {}),
    },
  });
};

/** SEC5: báo một lượt bẫy về Worker (nó quyết chặn). Không bao giờ đổi phản hồi của trang. */
const baoBay = (request, env, duong) => {
  if (!env?.API) return null;
  const h = new Headers({ accept: 'application/json', 'x-khach': '1', 'x-bay': duong.slice(0, 200) });
  for (const k of DAU_HIEU) { const v = request.headers.get(k); if (v) h.set(k, v); }
  const tb = COOKIE_MA.exec(request.headers.get('cookie') ?? '');
  if (tb) h.set('cookie', tb[1]);
  return env.API.fetch(new Request('https://api.noi-bo/api/tuyen-bay', { method: 'POST', headers: h })).catch(() => null);
};

export async function onRequest({ request, env, next, waitUntil }) {
  const duongVao = new URL(request.url).pathname;
  // `/api/<bẫy>` do `functions/api/[[path]].js` lo (nó cũng chạy sau middleware này) - không báo hai lần.
  if (!duongVao.startsWith('/api/') && laTuyenBay(duongVao)) {
    const p = baoBay(request, env, duongVao);
    if (p) { if (waitUntil) waitUntil(p); else await p; }
    return next();
  }
  if (request.method === 'GET' && !duongVao.startsWith('/api/')) {
    const chan = await kiemTrang(request, env);
    if (chan) return trangChan(chan);
  }
  const res = await next();
  const csp = res.headers.get('content-security-policy');
  if (!canNonce(res.headers.get('content-type'), csp)) return res;
  const h = new Headers(res.headers);
  const coNonce = themNonce(csp, taoNonce());
  if (layMau(Math.random(), TI_LE_MAU.troChoi)) {
    const bc = tieuDeBaoCao(coNonce, DUONG_BAO_CAO);
    h.set('content-security-policy', bc.csp);
    h.set('content-security-policy-report-only', bc.cspTheoDoi);
    h.set('reporting-endpoints', bc.diemBaoCao);
  } else h.set('content-security-policy', coNonce);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
