/**
 * NONCE CSP CHO TRANG HTML (23/10/2026, sau Q1). Bot Fight Mode của Cloudflare chèn một script NỘI TUYẾN (JavaScript Detections,
 * không tắt được ở gói miễn phí) vào mọi trang HTML của studio3d.xanuicam.vn (cùng zone với 3d.) -> CSP chặn -> lỗi console. Cloudflare gắn nonce lấy từ TIÊU ĐỀ
 * CSP vào script họ chèn, nên ở đây mỗi lượt tải trang thêm một nonce ngẫu nhiên vào `script-src` (lõi `src/loi/csp-nonce.ts`).
 * KHÔNG `unsafe-inline` / `unsafe-eval`.
 *
 * Chỉ chạy cho các đường dẫn HTML liệt kê trong `studio-pages/_routes.json` (vite.studio.config.ts chép vào dist-studio) (+ /api/*) - ảnh, mô hình, assets KHÔNG gọi Function (hạn mức
 * 100.000 lượt / ngày miễn phí). Phản hồi không phải HTML / không có CSP thì trả nguyên.
 */
import { canNonce, taoNonce, themNonce } from '../../src/loi/csp-nonce';

export async function onRequest({ next }) {
  const res = await next();
  const csp = res.headers.get('content-security-policy');
  if (!canNonce(res.headers.get('content-type'), csp)) return res;
  const h = new Headers(res.headers);
  h.set('content-security-policy', themNonce(csp, taoNonce()));
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
