/**
 * TUYẾN BẪY (honeypot) - phase SEC5, 23/11/2026. LÕI THUẦN dùng chung Worker `ban-do-3d-api`, Pages Function của trò chơi và cổng kiểm.
 *
 * Trang này KHÔNG có PHP, không có `/wp-admin`, không có `/api/admin`: mọi lượt gọi tới các đường dưới đây là máy quét lỗ hổng, không
 * phải người chơi. Một lượt là đủ để coi là vi phạm -> chặn AN-A BẬC 2 (1 giờ, `chan_thiet_bi` theo mã thiết bị khi có cookie
 * `__Host-tb`, không thì quy tắc `chan_ip` `boi = 'tu-dong'`). Không có bậc 1: kẻ quét không cần "nhắc nhở 15 phút".
 *
 * Nguyên tắc: phản hồi của tuyến bẫy phải GIỐNG HỆT một đường không tồn tại - không thông báo, không độ trễ lạ, để máy quét không
 * biết mình vừa bị ghi nhận (SPEC-SEC mục 4.4). Đo trên Pages 24/11/2026: đường TRANG lạ trả 200 kèm `index.html` (project không có
 * `404.html`), đường `/api/` lạ trả 404 `{"message":"Không tìm thấy."}` - bẫy trả đúng hai thứ đó nên không phân biệt được.
 *
 * Giới hạn đã biết: đường dạng TRANG (không `/api/`) chỉ tới được Pages Function nếu có trong `public/_routes.json` -> `BAY_TUYEN_PAGES`
 * là danh sách phải khai ở đó (phép thử `sec5-tuyen-bay` đối chiếu). Mỗi lượt bẫy tốn một lượt Function + một lượt Worker của gói free;
 * đổi lại chỉ các đường không ai dùng thật mới gọi Function, và bộ đếm trong isolate chỉ ghi D1 một lần mỗi 60 giây mỗi mã / IP.
 */

/** Bậc chặn tối thiểu cho một lượt bẫy (kế hoạch 11/11 dòng SEC5: "-> chặn AN-A mức 2"). */
export const BAY_BAC = 2;

/**
 * Đường quét mà LUẬT WAF đã chặn ngay ở edge (ma trận `docs/BAO_MAT_SPEC_SEC_V2.md` mục 4.4): không tốn lượt Pages Function nào, nên
 * KHÔNG khai trong `public/_routes.json` (khai = tốn chỗ trong danh sách và gây hiểu lầm là bẫy đang chạy ở đó). Vẫn nhận ở lõi này
 * để nếu luật WAF bị sửa / xóa (zone dùng chung với sản phẩm khác, 5 luật free đã hết) thì bẫy vẫn ghi nhận được.
 */
export const BAY_WAF: readonly string[] = ['/.env', '/.git', '/vendor', '/cgi-bin', '/phpmyadmin'];

/** Đường BẪY dạng trang WAF CHO QUA (kế hoạch: `/wp-login.php` cố ý để dành cho bẫy) - phải khớp `public/_routes.json`. */
export const BAY_TRANG: readonly string[] = [
  '/wp-login.php', '/wp-admin', '/wp-content', '/wp-includes', '/xmlrpc.php',
  '/.aws', '/.ssh', '/.vscode',
  '/pma', '/administrator', '/admin', '/phpinfo.php',
  '/actuator', '/solr', '/jenkins',
];

/** Đường BẪY dưới `/api/` - Pages Function `/api/[[path]].js` đã nhận mọi `/api/*` nên không cần khai thêm tuyến. */
export const BAY_API: readonly string[] = [
  '/api/admin', '/api/administrator', '/api/v1/admin', '/api/config', '/api/configuration', '/api/debug',
  '/api/console', '/api/actuator', '/api/graphql', '/api/graphiql', '/api/wp-login.php',
  '/api/backup', '/api/sao-luu', '/api/secret', '/api/token', '/api/users', '/api/user/all',
];

/** Phần mở rộng của nền tảng mà trang KHÔNG dùng: gọi tới là đang quét (`/x.php`, `/a/b.aspx`...). */
const DUOI_LA = /\.(php[0-9]?|phtml|asp|aspx|jsp|jspx|cfm|cgi|pl|do|action)$/;

/** Đường chuẩn hóa để so: giải mã %xx (hỏng thì giữ nguyên), bỏ dấu `/` cuối, gộp `//`, chữ thường. */
export const chuanHoaDuong = (duong: string): string => {
  let d = String(duong ?? '').split('?')[0].split('#')[0];
  try { d = decodeURIComponent(d); } catch { /* %xx hỏng: so trên bản thô */ }
  d = d.replace(/\\/g, '/').replace(/\/{2,}/g, '/').toLowerCase();
  if (d.length > 1 && d.endsWith('/')) d = d.slice(0, -1);
  return d.startsWith('/') ? d : `/${d}`;
};

/**
 * Đường này có phải tuyến bẫy? Trả về NHÃN bẫy đã khớp (ghi vào sự kiện an ninh) hoặc null.
 * Khớp khi: trùng đúng một đường trong danh sách, hoặc nằm DƯỚI nó (`/wp-admin/setup.php`), hoặc có đuôi của nền tảng khác.
 */
export const laTuyenBay = (duong: string): string | null => {
  const d = chuanHoaDuong(duong);
  if (d === '/' || d === '') return null;
  for (const b of [...BAY_TRANG, ...BAY_API]) if (d === b || d.startsWith(`${b}/`)) return b;
  // Nhóm WAF so kiểu CHỨA (như luật WAF): `/api/.env`, `/x/vendor/autoload.php` cũng là quét. Không đường thật nào chứa các mẩu này.
  for (const b of BAY_WAF) if (d.includes(b)) return b;
  if (DUOI_LA.test(d)) return `duoi:${DUOI_LA.exec(d)?.[1] ?? ''}`;
  return null;
};

/** Danh sách `include` mà `public/_routes.json` phải có để Pages Function thấy được bẫy dạng trang. */
export const BAY_TUYEN_PAGES: readonly string[] = BAY_TRANG.flatMap((b) => (b.endsWith('.php') ? [b] : [b, `${b}/*`]));
