/**
 * NONCE CHO CSP (23/10/2026, sau Q1) - lõi THUẦN dùng bởi Pages Function `functions/_middleware.js` (trò chơi) và
 * `studio-pages/functions/_middleware.js` (studio).
 *
 * Vì sao: Bot Fight Mode của Cloudflare (gói miễn phí, KHÔNG tắt được JavaScript Detections) chèn một `<script>` NỘI TUYẾN vào cuối
 * mọi trang HTML ở tên miền riêng -> CSP `script-src 'self'` chặn -> lỗi đỏ trên console + Cloudflare mất tín hiệu chấm bot. Cloudflare
 * đọc nonce trong tiêu đề CSP và gắn nó vào script họ chèn (không hỗ trợ nonce qua `<meta>`). Nên: mỗi lượt tải trang HTML một nonce
 * NGẪU NHIÊN 128 bit thêm vào `script-src` - KHÔNG `unsafe-inline`, KHÔNG `unsafe-eval` (luật CLAUDE.md "không nới CSP").
 * Mã của trang không dùng nonce (mọi script là tệp `'self'`); chỉ script mang đúng nonce của lượt tải đó chạy được.
 */

/** Thêm `'nonce-<n>'` vào `script-src`; CSP không có `script-src` / đã có nonce / nonce sai dạng -> giữ nguyên. */
export const themNonce = (csp: string, nonce: string): string => {
  if (!/^[A-Za-z0-9+/_-]{16,64}={0,2}$/.test(nonce)) return csp;
  const phan = csp.split(';').map((p) => p.trim()).filter(Boolean);
  const i = phan.findIndex((p) => /^script-src\s/i.test(p) || p.toLowerCase() === 'script-src');
  if (i < 0) return csp;
  if (phan[i].includes("'nonce-")) return csp;
  phan[i] = `${phan[i]} 'nonce-${nonce}'`;
  return phan.join('; ');
};

/** Nonce 128 bit base64 (crypto của Worker / trình duyệt). */
// Ghép từng byte, không trải mảng vào đối số (tools/kiem-tra/mau-nguy-hiem.mjs).
export const taoNonce = (): string => btoa(Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => String.fromCharCode(x)).join(''));

/** Có nên gắn nonce cho phản hồi này: HTML + đã có CSP. */
export const canNonce = (contentType: string | null, csp: string | null): boolean => Boolean(csp) && /text\/html/i.test(contentType ?? '');
