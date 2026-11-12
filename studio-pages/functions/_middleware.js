/**
 * NONCE CSP CHO TRANG HTML (23/10/2026, sau Q1). Bot Fight Mode của Cloudflare chèn một script NỘI TUYẾN (JavaScript Detections,
 * không tắt được ở gói miễn phí) vào mọi trang HTML của studio (cùng zone với trò chơi) -> CSP chặn -> lỗi console. Cloudflare gắn nonce lấy từ TIÊU ĐỀ
 * CSP vào script họ chèn, nên ở đây mỗi lượt tải trang thêm một nonce ngẫu nhiên vào `script-src` (lõi `src/loi/csp-nonce.ts`).
 * KHÔNG `unsafe-inline` / `unsafe-eval`.
 *
 * Chỉ chạy cho các đường dẫn HTML liệt kê trong `studio-pages/_routes.json` (vite.studio.config.ts chép vào dist-studio) (+ /api/*) - ảnh, mô hình, assets KHÔNG gọi Function (hạn mức
 * 100.000 lượt / ngày miễn phí). Phản hồi không phải HTML / không có CSP thì trả nguyên.
 *
 * X2 (27/10/2026): HISTORY ROUTING của trang quản trị - đường dẫn thẻ đã liệt kê (`/an-ninh`, `/an-ninh/chan-ip`, `/nguoi-choi`...,
 * lõi `src/loi/dinh-tuyen-studio.ts`) -> phục vụ tệp `/` (= quan-tri.html, cùng `_headers`) rồi gắn nonce như mọi trang. Đường lạ không
 * vào Function -> Pages trả `404.html` với mã 404 thật (có 404.html thì Pages tắt lối lùi SPA).
 *
 * Phase SEC1 (13/11/2026): mọi trang studio (`TI_LE_MAU.studio`) gắn `report-to csp`, CSP Report-Only Trusted Types và
 * `Reporting-Endpoints` trỏ sang tuyến báo cáo của TRANG TRÒ CHƠI (`GOC_TRO_CHOI` + `/api/csp-bao-cao`): studio đứng sau Cloudflare
 * Access mà bản báo cáo của trình duyệt KHÔNG mang cookie -> gửi về chính studio sẽ bị Access chặn. Function trò chơi mở preflight
 * CORS cho đúng nguồn studio (`nguonGuiCheo`). Bản xem trước của studio cũng gửi về production trò chơi (Worker nhận nguồn xem trước).
 */
import { canNonce, taoNonce, themNonce } from '../../src/loi/csp-nonce';
import { DUONG_BAO_CAO, layMau, TI_LE_MAU, tieuDeBaoCao } from '../../src/loi/bao-cao-csp';
import { GOC_TRO_CHOI } from '../../src/loi/ten-mien';
import { khopDuong } from '../../src/loi/dinh-tuyen-studio';

export async function onRequest({ request, next }) {
  const u = new URL(request.url);
  const res = u.pathname !== '/' && khopDuong(u.pathname)?.ma ? await next(new Request(new URL('/', u), request)) : await next();
  const csp = res.headers.get('content-security-policy');
  if (!canNonce(res.headers.get('content-type'), csp)) return res;
  const h = new Headers(res.headers);
  const coNonce = themNonce(csp, taoNonce());
  if (layMau(Math.random(), TI_LE_MAU.studio)) {
    const bc = tieuDeBaoCao(coNonce, `${GOC_TRO_CHOI}${DUONG_BAO_CAO}`);
    h.set('content-security-policy', bc.csp);
    h.set('content-security-policy-report-only', bc.cspTheoDoi);
    h.set('reporting-endpoints', bc.diemBaoCao);
  } else h.set('content-security-policy', coNonce);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
