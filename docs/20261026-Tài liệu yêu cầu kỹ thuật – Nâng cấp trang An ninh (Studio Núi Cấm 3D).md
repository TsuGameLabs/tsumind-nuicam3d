# Tài liệu yêu cầu kỹ thuật – Nâng cấp trang An ninh (Studio Núi Cấm 3D)

**Trang áp dụng:** studio3d.xanuicam.vn (tab "An ninh", hiện tại là `/#an-ninh`) **Đối tượng nhận:** Lập trình viên / nhóm phát triển **Phiên bản:** 1.0 – 26/10/2026 **Mức ưu tiên:** P0 = bắt buộc, P1 = quan trọng, P2 = nên có

---

## 1. Bối cảnh và hiện trạng

Trang An ninh là khu vực dành cho quản trị viên để giám sát sự kiện an ninh phát sinh từ hệ thống trò chơi (cả phía máy chủ lẫn máy khách), cấu hình ngưỡng cảnh báo và chặn IP/quốc gia.

**Hiện trạng ghi nhận:**

| Khu vực | Hiện trạng | Hạn chế |
| --- | --- | --- |
| URL | Dạng hash `/#an-ninh`, chung một trang cho mọi tab | Không có URL riêng cho từng chức năng, khó phân quyền, khó theo dõi log truy cập, trông thiếu chuyên nghiệp |
| Biểu đồ "Sự kiện theo giờ – 7 ngày (máy chủ + máy khách)" | Biểu đồ cột tĩnh, nhãn trục thô, chỉ cập nhật khi bấm "Tải lại" | Không real-time, không tooltip chi tiết, legend chỉ là chú thích, trục Y cố định "max 50/giờ" |
| Legend | 4 loại: Bị chặn, Khách lạ, Nghi vấn, Thông tin (hiển thị dạng `n / 60 phút`) | Không tương tác, không rõ so với ngưỡng |
| Ngưỡng cảnh báo | 3 ô nhập (Bị chặn 50, Khách lạ 20, Nghi vấn 30) tính theo số sự kiện / 60 phút, 0 = tắt | Chưa có cảnh báo trực quan khi vượt ngưỡng; chưa có kênh thông báo |
| Chặn IP / quốc gia | Form nhập IP, CIDR, IPv6 hoặc mã quốc gia (vd: `CN`), thời hạn (giờ, mặc định 24), lý do (chỉ quản trị thấy), nút "Chặn" | Không thấy danh sách tìm kiếm / phân trang / sắp xếp; chưa có "Hủy chặn" nhanh; chưa có xác nhận trước khi chặn |

**Nghiệp vụ cần giữ nguyên:** người chơi bị chặn thấy màn hình "Kết nối bị chặn" kèm mã CB-n (không thấy lý do), không gọi được máy chủ, không vào được phòng chơi; một IP thường là NAT chung của cả trường/quán nên mặc định chặn 24 giờ; phần mềm/terminal (curl, python…) gọi tuyến GHI bị từ chối và ghi nhật ký an ninh, hệ thống tự động bật chặn cho IP đó.

---

## 2. Mục tiêu và phạm vi

### 2.1 Mục tiêu

1. Biến trang An ninh thành **bảng điều khiển giám sát an ninh theo thời gian thực** (Security Operations Dashboard) với giao diện hiện đại, nhất quán với Studio.
2. **Biểu đồ động**, tự cập nhật liên tục, không cần bấm "Tải lại".
3. **Chuẩn hóa URL** sang đường dẫn sạch, có thể đánh dấu/chia sẻ và phân quyền theo từng khu vực.
4. **Siết chặt bảo mật** cho toàn bộ API an ninh (xác thực, phân quyền, CSRF, rate limit, nhật ký kiểm toán).
5. **Hoàn thiện quản lý chặn IP/quốc gia** (danh sách, tìm kiếm, phân trang, hủy chặn, chống chặn nhầm).

### 2.2 Ngoài phạm vi (giai đoạn này)

- Thay đổi logic phát hiện/chấm điểm sự kiện ở phía máy chủ game (chỉ đọc và hiển thị; nếu cần đổi, lập thành yêu cầu riêng).
- Các tab khác của Studio (Địa danh, Thế giới, Người chơi…) ngoại trừ phần router dùng chung.

---

## 3. Yêu cầu chức năng

### 3.A Biểu đồ thời gian thực (P0)

| Mã | Yêu cầu |
| --- | --- |
| A1 | Dữ liệu sự kiện cập nhật tự động qua **Server-Sent Events (SSE)** hoặc **WebSocket**; nếu mất kết nối thì tự chuyển sang **polling** (chu kỳ cấu hình được, mặc định 5 giây). |
| A2 | Tự kết nối lại với **exponential backoff + jitter** (1s → 2s → 4s … tối đa 30s). Hiển thị trạng thái kết nối: 🟢 Trực tiếp / 🟡 Đang kết nối lại / 🔴 Mất kết nối, kèm thời điểm cập nhật cuối. |
| A3 | **Tạm dừng** cập nhật khi tab trình duyệt bị ẩn (Page Visibility API) và cập nhật bù ngay khi quay lại; có nút **Tạm dừng / Tiếp tục** thủ công. |
| A4 | Chỉ truyền **dữ liệu tăng thêm (delta)** sau lần cập nhật cuối (theo `since`/`cursor`), không tải lại toàn bộ 7 ngày mỗi lần. |
| A5 | Hiệu ứng chuyển động mượt (animation 300–500 ms) khi cột thay đổi hoặc xuất hiện dữ liệu mới; tôn trọng `prefers-reduced-motion`. |
| A6 | Giữ nút "Tải lại" như tùy chọn dự phòng (làm mới cưỡng bức). |

### 3.B Nâng cấp biểu đồ (P0)

| Mã | Yêu cầu |
| --- | --- |
| B1 | Dùng thư viện biểu đồ hiện đại, ưu tiên **Apache ECharts** (hiệu năng tốt với dữ liệu lớn, có dataZoom); phương án thay thế: ApexCharts hoặc Chart.js. Lập trình viên nêu lý do chọn thư viện và dung lượng bundle. |
| B2 | **Tooltip chi tiết** khi rê chuột/chạm: mốc giờ, số lượng chính xác từng loại (Bị chặn, Khách lạ, Nghi vấn, Thông tin) và tổng. |
| B3 | **Legend tương tác**: nhấp để ẩn/hiện từng loại; trục Y tự co giãn theo dữ liệu đang hiển thị (không cố định "max 50/giờ"). |
| B4 | Phân biệt rõ nguồn **máy chủ** và **máy khách** (bộ chuyển đổi: Tất cả / Máy chủ / Máy khách). |
| B5 | Trục thời gian rõ ràng theo múi giờ **Asia/Ho\_Chi\_Minh (UTC+7)**, nhãn ngày/giờ dễ đọc, có đường tham chiếu **ngưỡng cảnh báo**. |
| B6 | **Thu phóng/kéo chọn khoảng** (dataZoom) và nút đặt lại thu phóng. |
| B7 | Màu sắc nhất quán, **không chỉ dựa vào màu** (thêm biểu tượng/kiểu nét cho người khiếm sắc) và đạt tương phản WCAG AA trên nền tối. |
| B8 | Xuất biểu đồ ra **PNG** và dữ liệu ra **CSV** (P2). |
| B9 | Có trạng thái **đang tải (skeleton)**, **không có dữ liệu** và **lỗi** (kèm nút thử lại). |

### 3.C Bộ lọc thời gian "Sự kiện theo giờ" (P0)

- Nút nhanh: **1 giờ · 24 giờ · Hôm nay · 7 ngày · 30 ngày · Tùy chỉnh** (chọn từ ngày – đến ngày, giờ).
- Khoảng lọc phản ánh trên URL (query string, vd `?range=7d` hoặc `?from=…&to=…`) để chia sẻ/đánh dấu.
- Độ phân giải tự động: ≤ 24 giờ hiển thị theo phút/5 phút; ≤ 7 ngày theo giờ; 30 ngày theo giờ hoặc ngày (máy chủ tổng hợp sẵn, không gửi dữ liệu thô).
- Bộ lọc thêm: loại sự kiện, nguồn (máy chủ/máy khách), mã quốc gia, IP (P1).

### 3.D Thẻ chỉ số (KPI) và danh sách sự kiện (P1)

- Hàng thẻ KPI phía trên biểu đồ: số sự kiện **60 phút gần nhất** của từng loại (kèm so với ngưỡng, ví dụ `12 / 50`), tổng IP đang bị chặn, số lượt kết nối bị chặn trong 24 giờ; màu đổi khi tiến sát/vượt ngưỡng (≥ 80% vàng, ≥ 100% đỏ).
- Bảng **sự kiện gần nhất** chạy trực tiếp (thời gian, loại, nguồn, IP đã che một phần theo quyền, quốc gia, mô tả ngắn), có lọc, phân trang, nhấp vào xem chi tiết.
- Nhấp vào cột biểu đồ → lọc bảng sự kiện đúng mốc thời gian đó.

### 3.E Ngưỡng cảnh báo (P0)

- Giữ 3 ngưỡng hiện có (Bị chặn, Khách lạ, Nghi vấn; `0 = tắt`); bổ sung ngưỡng cho "Thông tin" (tùy chọn) và **cửa sổ thời gian cấu hình được** (mặc định 60 phút).
- Khi vượt ngưỡng: **Toast / banner đỏ** ngay trên giao diện (không tự biến mất cho đến khi quản trị xác nhận), kèm âm báo tùy chọn (mặc định tắt), biểu tượng trên thanh tab "An ninh" và tiêu đề trang (vd `(3) An ninh`).
- **Chống spam cảnh báo**: mỗi ngưỡng chỉ báo lại sau thời gian chờ (cooldown, mặc định 15 phút) hoặc khi mức tăng thêm đáng kể.
- Kiểm tra giá trị nhập (số nguyên 0–100000), hiển thị lỗi tại chỗ, xác nhận lưu thành công; ghi nhật ký ai đổi ngưỡng, giá trị cũ → mới.
- Kênh thông báo ngoài giao diện (P2): Telegram/Zalo/Email cho quản trị viên khi vượt ngưỡng.

### 3.F Chặn IP / Quốc gia (P0)

| Mã | Yêu cầu |
| --- | --- |
| F1 | **Danh sách đang chặn** dạng bảng: Đối tượng (IP/CIDR/quốc gia), loại, lý do, người tạo, thời điểm tạo, thời điểm hết hạn/còn lại, số lần bị từ chối. |
| F2 | **Tìm kiếm**, **sắp xếp theo cột**, **phân trang** (mặc định 25 dòng/trang), lọc theo loại (IP / CIDR / quốc gia) và trạng thái (đang hiệu lực / đã hết hạn). |
| F3 | Nút **Hủy chặn (Unblock)** từng dòng, có hộp xác nhận; hỗ trợ chọn nhiều dòng để hủy hàng loạt (P1). Ghi nhật ký kiểm toán. |
| F4 | **Gia hạn / sửa thời hạn** nhanh cho một mục đang chặn (P1). |
| F5 | Kiểm tra đầu vào: IPv4, IPv6, CIDR (`1.2.3.0/24`, `2001:db8::/48`), mã quốc gia ISO 3166-1 alpha-2; từ chối định dạng sai kèm thông báo rõ ràng. |
| F6 | **Chống chặn nhầm**: không cho chặn IP hiện tại của quản trị viên, dải mạng nội bộ/loopback, và các IP/CIDR trong **danh sách cho phép (allowlist)** do admin cấu hình; cảnh báo khi CIDR quá rộng (vd IPv4 nhỏ hơn /16) hoặc khi chặn cả quốc gia, bắt buộc xác nhận lần hai. |
| F7 | Hiển thị **ước tính ảnh hưởng** trước khi chặn (số người chơi đang trực tuyến thuộc IP/dải/quốc gia đó) – P1. |
| F8 | Thời hạn: ô nhập giờ như hiện nay kèm các nút nhanh (1 giờ, 24 giờ, 7 ngày, 30 ngày, vĩnh viễn); **chặn vĩnh viễn** yêu cầu xác nhận. |
| F9 | Trường lý do **bắt buộc** (hoặc chọn mẫu: Tấn công, Gian lận, Spam…), chỉ quản trị thấy – giữ đúng nghiệp vụ hiện tại. |
| F10 | Khi chặn/hủy chặn: hiệu lực **gần như tức thì** (trong vòng ≤ 5 giây) trên toàn bộ máy chủ game; cập nhật danh sách theo thời gian thực. |
| F11 | Hiển thị **mã CB-n** tương ứng với từng mục chặn để quản trị tra cứu khi người chơi báo lỗi (nếu hệ thống đã có ánh xạ). |

### 3.G Nhật ký kiểm toán (Audit log) (P1)

Ghi mọi thao tác nhạy cảm: chặn, hủy chặn, sửa thời hạn, đổi ngưỡng, đăng nhập/đăng xuất khu vực an ninh. Mỗi dòng gồm thời gian, tài khoản quản trị, hành động, đối tượng, giá trị trước/sau, IP và User-Agent của người thao tác. Có màn hình xem với lọc/tìm kiếm; **không cho sửa/xóa** từ giao diện.

---

## 4. Chuẩn hóa URL và định tuyến (P0)

- Chuyển từ hash routing (`/#an-ninh`) sang **history routing / đường dẫn sạch** cho **toàn bộ** các tab của Studio để nhất quán. Đề xuất:

| Tab / chức năng | URL mới đề xuất |
| --- | --- |
| An ninh – Tổng quan | `/admin/security` |
| Sự kiện | `/admin/security/events` |
| Ngưỡng cảnh báo | `/admin/security/thresholds` |
| Chặn IP / Quốc gia | `/admin/security/blocks` |
| Nhật ký kiểm toán | `/admin/security/audit` |

(Lập trình viên có thể đề xuất tiền tố khác như `/studio/security`, miễn là nhất quán và có tài liệu.)

- **Chuyển hướng tương thích ngược**: `/#an-ninh` → `/admin/security` (xử lý phía trình duyệt vì phần hash không gửi lên máy chủ); các hash cũ của tab khác cũng cần ánh xạ tương tự.
- Máy chủ cấu hình **fallback SPA** (trả `index.html` cho các đường dẫn con) nhưng trả đúng **404** cho đường dẫn không tồn tại.
- Hỗ trợ **nút Back/Forward** của trình duyệt, tiêu đề trang (`<title>`) theo từng khu vực.
- Trang quản trị gắn `<meta name="robots" content="noindex, nofollow">` và header `X-Robots-Tag: noindex`; không liệt kê trong sitemap.
- Chưa đăng nhập hoặc không phải Admin → chuyển về trang đăng nhập (giữ đường dẫn đích để quay lại), **không** lộ cấu trúc/chức năng.
- Cân nhắc **không phơi bày tên miền/đường dẫn quản trị rõ ràng** là lớp bảo vệ phụ (không thay thế xác thực) – có thể bổ sung giới hạn theo IP/VPN cho nhóm `/admin/*` (P2).

---

## 5. Yêu cầu bảo mật (P0)

### 5.1 Xác thực và phân quyền

- Mọi API an ninh (đọc sự kiện, đọc/ghi ngưỡng, danh sách chặn, chặn/hủy chặn, kênh real-time) **bắt buộc** xác thực bằng phiên/token hợp lệ **và kiểm tra vai trò Admin ở phía máy chủ** trên từng yêu cầu (không chỉ ẩn nút ở giao diện).
- Phân quyền theo hành động (RBAC): *Xem* (chỉ đọc) tách khỏi *Chặn/Hủy chặn/Đổi ngưỡng*; quyền cao nhất cho Quản trị viên chính.
- Cookie phiên: `HttpOnly`, `Secure`, `SameSite=Lax` hoặc `Strict`; thời hạn hợp lý, có làm mới và thu hồi khi đăng xuất. Nếu dùng JWT: thời hạn ngắn, refresh token xoay vòng, **không lưu token trong localStorage**.
- Kênh SSE/WebSocket phải xác thực khi bắt tay (handshake), kiểm tra `Origin`, và ngắt kết nối khi phiên hết hạn/bị thu hồi.
- Đề xuất **xác thực hai lớp (2FA/MFA)** cho tài khoản Quản trị (P1) và thao tác nhạy cảm cần nhập lại mật khẩu (chặn quốc gia, chặn vĩnh viễn).

### 5.2 Chống tấn công

- **CSRF**: token chống CSRF (double-submit hoặc synchronizer) cho mọi yêu cầu `POST/PUT/PATCH/DELETE`, kết hợp kiểm tra `Origin/Referer`.
- **Rate limiting** theo tài khoản và theo IP: ví dụ đọc ≤ 60 yêu cầu/phút; ghi (chặn/hủy chặn/đổi ngưỡng) ≤ 10 yêu cầu/phút; trả `429` kèm `Retry-After`. Giới hạn số kết nối real-time đồng thời mỗi tài khoản.
- **Kiểm tra đầu vào** ở máy chủ (schema validation), truy vấn tham số hóa chống SQL injection, escape đầu ra chống XSS (đặc biệt trường lý do, User-Agent, đường dẫn từ máy khách gửi lên – đây là dữ liệu không tin cậy).
- **Security headers**: `Content-Security-Policy` chặt chẽ, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`.
- Cấu hình **CORS** chỉ cho phép đúng nguồn (origin) của Studio.
- Không trả về chi tiết lỗi nội bộ (stack trace); thông báo lỗi chung cho người dùng, chi tiết ghi vào log máy chủ.

### 5.3 Quyền riêng tư dữ liệu

- IP là dữ liệu cá nhân: chỉ Admin được xem; xác định **thời gian lưu trữ** (đề xuất: sự kiện chi tiết 90 ngày, số liệu tổng hợp theo giờ 1 năm) và cơ chế tự xóa.
- Lý do chặn và nhật ký kiểm toán không được lộ cho người chơi (giữ nghiệp vụ hiện tại).

---

## 6. Đề xuất API (để lập trình viên điều chỉnh và tài liệu hóa)

Tất cả đều yêu cầu xác thực Admin; ghi chú rõ phiên bản (`/api/v1/...`).

| Phương thức | Đường dẫn | Mô tả |
| --- | --- | --- |
| GET | `/api/v1/security/events/summary?from=&to=&interval=&source=` | Số liệu tổng hợp theo mốc thời gian cho biểu đồ (4 loại sự kiện) |
| GET | `/api/v1/security/events?cursor=&limit=&type=&source=&country=&ip=` | Danh sách sự kiện, phân trang theo cursor |
| GET | `/api/v1/security/stream` | Kênh SSE/WebSocket đẩy sự kiện/delta và thay đổi danh sách chặn |
| GET | `/api/v1/security/stats/window?minutes=60` | Số liệu cửa sổ 60 phút để so với ngưỡng (KPI) |
| GET / PUT | `/api/v1/security/thresholds` | Đọc / lưu ngưỡng cảnh báo |
| GET | `/api/v1/security/blocks?q=&type=&status=&sort=&page=&pageSize=` | Danh sách chặn (tìm kiếm, sắp xếp, phân trang) |
| POST | `/api/v1/security/blocks` | Thêm chặn (target, durationHours, reason) |
| PATCH | `/api/v1/security/blocks/{id}` | Gia hạn / sửa lý do |
| DELETE | `/api/v1/security/blocks/{id}` | Hủy chặn (hỗ trợ hủy hàng loạt qua `POST /blocks/bulk-delete`) |
| GET | `/api/v1/security/allowlist` | Quản lý danh sách cho phép (P1) |
| GET | `/api/v1/security/audit?cursor=&limit=` | Nhật ký kiểm toán |

**Quy ước chung:** thời gian theo chuẩn ISO 8601 (UTC lưu trữ, hiển thị UTC+7); mã lỗi chuẩn (`400`, `401`, `403`, `404`, `409`, `422`, `429`, `5xx`) kèm thân lỗi `{ code, message }`; các thao tác ghi có tính **idempotent** (chặn trùng trả `409` hoặc cập nhật) để tránh nhân đôi khi bấm nhiều lần.

---

## 7. Kiến trúc real-time đề xuất

1. Máy chủ gom sự kiện an ninh vào kho dữ liệu và **tổng hợp sẵn theo mốc giờ** (bảng/materialized aggregate), tránh quét dữ liệu thô khi vẽ biểu đồ.
2. Khi có sự kiện mới, máy chủ **phát (publish)** qua kênh nội bộ (Redis Pub/Sub hoặc tương đương nếu có nhiều tiến trình) → kênh SSE/WebSocket tới các quản trị viên đang mở trang.
3. Máy chủ **gộp (batch/throttle)** sự kiện, ví dụ đẩy mỗi 1–3 giây, tránh gửi từng sự kiện khi bị tấn công dồn dập.
4. Máy khách giữ **bộ đệm vòng** (ring buffer) dữ liệu trên biểu đồ; chỉ vẽ lại phần thay đổi.
5. Mất đồng bộ (bỏ lỡ delta) → máy khách gọi lại `summary` để **đồng bộ lại** (dùng `lastEventId`/cursor).
6. SSE được ưu tiên vì một chiều, đơn giản và tự kết nối lại; WebSocket nếu cần kênh hai chiều. Cấu hình reverse proxy (Nginx/Cloudflare…) không đệm (buffer) và có heartbeat 15–25 giây.

---

## 8. Giao diện và trải nghiệm (UI/UX)

- Giữ phong cách tối (dark) hiện tại của Studio nhưng nâng cấp: bố cục lưới, thẻ (card) có bo góc/khoảng cách thống nhất, cỡ chữ và hệ màu chuẩn hóa bằng biến (design tokens); hỗ trợ **chế độ sáng/tối** (P2).
- Bố cục đề xuất (trên → dưới): thanh trạng thái kết nối + bộ lọc thời gian → thẻ KPI → biểu đồ chính → bảng sự kiện gần nhất → ngưỡng cảnh báo → chặn IP/quốc gia. Trên màn hình rộng, ngưỡng cảnh báo và danh sách chặn có thể nằm cột bên phải (hiện tại cột phải đang để trống).
- **Responsive**: Desktop ≥ 1280px, máy tính bảng 768–1279px, điện thoại < 768px (biểu đồ co giãn, bảng cuộn ngang hoặc chuyển dạng thẻ, nút đủ lớn ≥ 44px để chạm).
- Thông báo bằng toast; thao tác nguy hiểm có hộp thoại xác nhận; mọi nút có trạng thái đang xử lý/vô hiệu hóa để tránh bấm trùng.
- **Khả năng truy cập (a11y)**: điều hướng bằng bàn phím, `aria-label`/`aria-live` cho cảnh báo mới, tiêu điểm (focus) rõ ràng, tương phản WCAG AA.
- Việt hóa nhất quán (đơn vị, định dạng ngày `dd/MM/yyyy`, giờ 24h); sửa các lỗi chính tả/thuật ngữ hiện có (ví dụ nhãn "Nghi" nên là "Nghi vấn", "Thông tin" hiển thị đầy đủ).
- Dòng chữ giải thích dài ở phần chặn IP nên rút gọn hoặc đưa vào biểu tượng trợ giúp (tooltip/thu gọn).

---

## 9. Hiệu năng và độ tin cậy

- Cập nhật real-time không làm CPU trình duyệt tăng đáng kể: mục tiêu **≥ 55 FPS** khi hoạt ảnh, mức dùng CPU nền **< 5%** khi dashboard mở và không có biến động lớn.
- Giới hạn số điểm dữ liệu vẽ (downsampling/aggregation); dùng `requestAnimationFrame`, gộp cập nhật (debounce/throttle), render canvas thay vì SVG khi dữ liệu lớn.
- Không rò rỉ bộ nhớ khi mở trang nhiều giờ (hủy kết nối/biểu đồ khi rời trang, dọn sự kiện).
- Tải theo nhu cầu (**lazy-load**) thư viện biểu đồ chỉ khi vào khu vực An ninh; cân nhắc tách bundle.
- Phía máy chủ: truy vấn có **chỉ mục** theo thời gian/loại/IP; thời gian phản hồi API đọc **p95 < 300 ms**; kênh real-time chịu được tối thiểu 20 quản trị viên đồng thời mà không ảnh hưởng máy chủ game.
- Việc ghi sự kiện an ninh **không được làm chậm** luồng chơi game (ghi bất đồng bộ/hàng đợi).

---

## 10. Kiểm thử và tiêu chí nghiệm thu

### 10.1 Kiểm thử bắt buộc

- Kiểm thử đơn vị cho logic ngưỡng, kiểm tra IP/CIDR, tổng hợp sự kiện.
- Kiểm thử tích hợp API: xác thực, phân quyền, CSRF, rate limit (đúng mã `401/403/429`).
- Kiểm thử phân quyền: tài khoản không phải Admin **không** truy cập được bất kỳ API/đường dẫn an ninh nào, kể cả khi biết URL.
- Kiểm thử real-time: mất mạng/khôi phục, chuyển tab, nhiều quản trị viên cùng lúc, bị tấn công dồn dập (tải cao).
- Kiểm thử trình duyệt/thiết bị: Chrome, Edge, Firefox, Safari (iOS), Android; điện thoại cũ.
- Kiểm tra bảo mật cơ bản theo **OWASP Top 10** (XSS, injection, broken access control, CSRF…).

### 10.2 Tiêu chí nghiệm thu

| # | Tiêu chí |
| --- | --- |
| 1 | Sự kiện mới xuất hiện trên biểu đồ trong vòng **≤ 5 giây** mà không cần bấm "Tải lại". |
| 2 | Tooltip hiển thị đúng số lượng 4 loại; legend ẩn/hiện được và trục Y tự điều chỉnh. |
| 3 | Bộ lọc Hôm nay / 7 ngày / 30 ngày / tùy chỉnh hoạt động, URL phản ánh bộ lọc. |
| 4 | Vượt ngưỡng trong 60 phút → hiện toast/banner cảnh báo và chỉ báo lại theo cooldown. |
| 5 | `/#an-ninh` tự chuyển hướng sang URL sạch; Back/Forward hoạt động; truy cập khi chưa đăng nhập bị chặn. |
| 6 | Danh sách chặn có tìm kiếm, sắp xếp, phân trang; **Hủy chặn** có hiệu lực ≤ 5 giây trên toàn hệ thống; không thể tự chặn IP của chính mình. |
| 7 | Mọi API an ninh bị từ chối khi thiếu token/CSRF hoặc không phải Admin; vượt giới hạn trả `429`. |
| 8 | Giao diện dùng tốt trên desktop, tablet, điện thoại; không giật lag khi mở liên tục ≥ 2 giờ. |
| 9 | Nhật ký kiểm toán ghi đầy đủ các thao tác chặn/hủy chặn/đổi ngưỡng. |
| 10 | Có tài liệu bàn giao đầy đủ (mục 11). |

---

## 11. Bàn giao

1. Mã nguồn đã hợp nhất (merge) kèm lịch sử commit rõ ràng; môi trường thử nghiệm (staging) để nghiệm thu trước khi lên chính thức.
2. **Tài liệu API** (OpenAPI/Swagger hoặc Markdown) cho toàn bộ điểm cuối ở mục 6, kèm ví dụ yêu cầu/phản hồi và mã lỗi.
3. **Hướng dẫn cấu hình** các tham số thời gian thực: chu kỳ polling, thời gian heartbeat, cửa sổ ngưỡng, cooldown cảnh báo, giới hạn rate limit, thời gian lưu trữ dữ liệu, allowlist (nêu vị trí cấu hình và giá trị mặc định).
4. **Hướng dẫn vận hành**: cấu hình reverse proxy cho SSE/WebSocket, sao lưu/khôi phục dữ liệu an ninh, quy trình xử lý khi chặn nhầm.
5. **Hướng dẫn sử dụng** ngắn cho quản trị viên (có ảnh chụp màn hình) và **kế hoạch quay lui (rollback)** nếu bản nâng cấp gặp sự cố.
6. Báo cáo kết quả kiểm thử và danh sách vấn đề tồn đọng (nếu có).

---

## 12. Đề xuất chia giai đoạn

| Giai đoạn | Nội dung | Ưu tiên |
| --- | --- | --- |
| 1 – Nền tảng bảo mật & URL | Router URL sạch + chuyển hướng, rà soát xác thực/CSRF/rate limit toàn bộ API an ninh, security headers | P0 |
| 2 – Biểu đồ real-time | Thư viện biểu đồ mới, SSE/WebSocket + polling dự phòng, tooltip, legend tương tác, bộ lọc thời gian | P0 |
| 3 – Cảnh báo & chặn IP | Toast/banner vượt ngưỡng, danh sách chặn (tìm kiếm/phân trang/sắp xếp), Hủy chặn, allowlist, chống chặn nhầm | P0 |
| 4 – Hoàn thiện | KPI, bảng sự kiện trực tiếp, audit log, xuất CSV/PNG, 2FA, thông báo ngoài | P1–P2 |
| 5 – Nghiệm thu & bàn giao | Kiểm thử, tối ưu hiệu năng, tài liệu, hướng dẫn | P0 |

---

## 13. Lưu ý quan trọng cho lập trình viên

- Không làm thay đổi nghiệp vụ hiện có: người chơi bị chặn vẫn chỉ thấy màn hình "Kết nối bị chặn" kèm mã CB-n, **không** thấy lý do.
- Một IP có thể là NAT chung của cả trường/quán: ưu tiên chặn có thời hạn, cảnh báo rõ khi chặn dải rộng hoặc cả quốc gia.
- Mọi thao tác ghi cần thử trên **staging** trước; có chế độ "chỉ xem" để kiểm thử an toàn.
- Nếu phát hiện lỗ hổng hoặc điểm yếu ngoài phạm vi tài liệu này trong quá trình thực hiện, vui lòng ghi nhận và báo lại riêng.
