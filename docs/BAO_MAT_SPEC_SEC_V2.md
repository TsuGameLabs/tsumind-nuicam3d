# Ma trận áp dụng SPEC-SEC-2026-V2 cho Núi Cấm 3D

> Phase SEC1 (13/11/2026). Nguồn: bản yêu cầu SPEC-SEC-2026-V2 (bản nháp người dùng ở gốc repo, KHÔNG commit), kế hoạch
> `docs/ke-hoach/KE_HOACH_NANG_CAP_11_11.md` mục 5 (SEC1-SEC5). Tệp này là MỘT nguồn trả lời "ID nào đã làm, ở đâu, ai làm".
> Sửa trạng thái ở đây khi phase SEC kế hoàn thành.

## 1. Cách đọc

Hạ tầng của trò chơi là **serverless Cloudflare gói miễn phí**: Pages (tệp tĩnh + Pages Function), Worker `ban-do-3d-api` (D1, R2),
Worker `ban-do-3d-phong` (Durable Objects), Access (studio). Không có máy chủ, container, hệ điều hành, Redis hay cơ sở dữ liệu tự quản -
những gì SPEC yêu cầu ở tầng đó thì Cloudflare gánh, hoặc thay bằng thứ tương đương (D1 / DO / bộ đếm trong isolate).

| Trạng thái | Nghĩa |
| --- | --- |
| **Đã có** | Đã chạy ở production; cột "Ở đâu" chỉ tệp / phase |
| **SEC1** | Làm trong phase này |
| **SEC2 ... SEC5** | Làm ở phase SEC tương ứng (kế hoạch mục 5) |
| **Người dùng** | Cấu hình trong dashboard Cloudflare / nhà đăng ký tên miền - hướng dẫn ở mục 4 |
| **Không áp dụng** | Không có thành phần đó trên hạ tầng này; lý do ghi kèm |
| **Lệch có lý do** | Làm khác SPEC, lý do + cách bù ghi kèm |

## 2. Ma trận

### 2.1 Tầng Edge (SPEC 3.1)

| ID | Trạng thái | Ở đâu / ghi chú |
| --- | --- | --- |
| EDG-01 | Đã có | Pages + Worker chạy NGAY trên edge Cloudflare - không có IP origin để lộ. Worker `ban-do-3d-api` không mở `workers.dev`, chỉ gọi được qua service binding (`functions/api/[[path]].js`) |
| EDG-02 | Người dùng | Managed Rules (OWASP CRS) chỉ có ở gói trả phí. Gói free có "Cloudflare Free Managed Ruleset" (tự bật) + 5 luật WAF tự viết - mục 4.4 |
| EDG-03 | Đã có | Chống DDoS L3/L4/L7 tự động của Cloudflare (mọi gói, không giới hạn). Ngưỡng riêng từng tên miền cần gói trả phí |
| EDG-04 | Đã có + Người dùng | Bot Fight Mode đang bật (vì thế mới có nonce CSP ở `functions/_middleware.js`); máy chủ chấm phần mềm / terminal (B3, `workers/api/src/khach-la.ts`) + điểm rủi ro webdriver / headless (AN-A). Luật UA công cụ ở tuyến ghi: mục 4.4 luật 5 |
| EDG-05 | SEC5 | Turnstile cần site key + nới CSP `challenges.cloudflare.com` (người dùng tạo khóa); hoãn từ AN-A |
| EDG-06 | Đã có + Người dùng | Đo 13/11/2026: DNSSEC đang chạy (DS ở `.com`, phân giải có cờ AD), CAA chỉ Let's Encrypt / Google Trust Services / SSL.com + `iodef`, nhà đăng ký Spaceship `client transfer prohibited`. Còn: MFA khóa bảo mật cho tài khoản Cloudflare + Spaceship (agent không kiểm được) - mục 4.3 |
| EDG-07 | Đã có | Studio sau Cloudflare Access (OTP) + vai trò D1; `/api/studio/*` thiếu cấu hình Access thì 503 (C3, `workers/api/src/access.ts`) |
| EDG-08 | Người dùng | Studio chỉ Việt Nam: mục 4.4 luật 4 (Managed Challenge, Access vẫn là lớp chính) |
| EDG-09 | Đã có | Pages / Worker không có `X-Powered-By`; `Server: cloudflare` không gỡ được và không lộ phiên bản. Lỗi trả JSON chung (`Lỗi máy chủ.`), studio có `404.html` |

### 2.2 Truyền tải và tiêu đề HTTP (SPEC 3.2)

| ID | Trạng thái | Ở đâu / ghi chú |
| --- | --- | --- |
| TLS-01 | Đã có | Đo 13/11/2026 qua API zone: SSL Full (strict), tối thiểu TLS 1.2, TLS 1.3 bật, Always Use HTTPS + Automatic HTTPS Rewrites bật. Bộ mã TLS 1.2 của Cloudflare đều ECDHE + AEAD |
| TLS-02 | SEC1 | `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` ở `public/_headers` + `studio-pages/_headers`. Danh sách preload chỉ nhận tên miền GỐC - mục 4.6 |
| TLS-03 | Đã có | Chứng chỉ Universal SSL của Cloudflare tự gia hạn, OCSP stapling tự động |
| TLS-04 | Đã có | Function -> Worker qua service binding (không ra Internet); Worker -> D1 / R2 / DO là kết nối nội bộ Cloudflare |
| HDR-01 | Đã có | `nosniff`, `X-Frame-Options: DENY` + `frame-ancestors 'none'` (riêng `/nhung`, `/nhung-choi` chỉ studio). `Referrer-Policy: no-referrer` - CHẶT hơn SPEC (`strict-origin-when-cross-origin`); luật WAF chống hotlink AN-B cho qua Referer rỗng nên không vướng |
| HDR-02 | SEC1 | `Permissions-Policy` tắt mọi cảm biến / thiết bị không dùng (camera, micro, vị trí, thanh toán, USB, serial, HID, Bluetooth, MIDI, gia tốc, con quay, từ kế, chụp màn hình, phát hiện rảnh, Topics, XR, PiP, khóa công khai, nội dung mã hóa); giữ `fullscreen=(self)` + `screen-wake-lock=(self)` cho trò chơi |
| HDR-03 | SEC1 | COOP `same-origin` (đã có) + CORP `same-site` cho MỌI tệp (trước chỉ `/data/*`, `/models/*`). COEP: Không áp dụng - trò chơi không dùng SharedArrayBuffer, bật `require-corp` chỉ thêm rủi ro vỡ tài nguyên |
| HDR-04 | Đã có | `__Host-tb` (HttpOnly, Secure, SameSite=Lax, Path=/), cookie phiên `tb` HttpOnly; studio dùng cookie `CF_Authorization` của Access |

### 2.3 Tầng trình duyệt (SPEC 3.3)

| ID | Trạng thái | Ở đâu / ghi chú |
| --- | --- | --- |
| CLI-01 | Đã có + SEC1 + Lệch có lý do | CSP chặn thật từ đợt 4, nonce 128 bit mỗi lượt tải trang (`src/loi/csp-nonce.ts`). SEC1: `report-to csp` -> tuyến báo cáo (mục 3.2). Lệch: (1) `style-src 'unsafe-inline'` - HUD / studio đặt `style` động; gỡ khi làm lại giao diện theo token (AGENTS.md B.4). Không có `unsafe-inline` ở `script-src`. (2) `'wasm-unsafe-eval'` - Rapier + Meshopt là WebAssembly, đúng như ghi chú SPEC 5.1 (KHÔNG phải `unsafe-eval`). (3) Không `'strict-dynamic'` - mọi script là tệp cùng nguồn `'self'`, không nạp script động |
| CLI-02 | Đã có | Không tải script / style từ CDN nào - mọi thư viện tự đóng gói (Vite). Không cần SRI |
| CLI-03 | SEC1 (theo dõi) | `Content-Security-Policy-Report-Only: require-trusted-types-for 'script'` trên lượt tải được lấy mẫu (mục 3.2). Bật chặn khi studio > An ninh > Báo cáo CSP hết vi phạm "Theo dõi" (mã còn gán `innerHTML` - phase sau, mỗi làn dọn phần của mình) |
| CLI-04 | Đã có | Build tối giản, không sourcemap, không console (`tools/kiem-tra/ve-sinh.mjs`), chunk làm rối bằng javascript-obfuscator an toàn CSP (B2, `vite.config.ts`) |
| CLI-05 | Đã có + SEC5 | Điểm rủi ro webdriver / headless / không GPU (AN-A `src/loi/ma-thiet-bi.ts`), máy chủ chấm. SEC5: thêm tín hiệu hành vi + Turnstile |
| CLI-06 | Đã có | Mã thiết bị HMAC (AN-A) + khiếu nại / mở khóa ở studio + mục "Mã thiết bị và chặn tự động" trên trang giới thiệu (NĐ 13/2023). JA3 / JA4 cần gói Enterprise - Không áp dụng |
| CLI-07 | Đã có | Phát hiện DevTools chỉ ghi tín hiệu (`src/loi/bao-ve.ts`) |
| CLI-08 | Đã có | Link ký + hạn + thu hồi (AN-B), thủy vân động mã thiết bị (B1). Không có tài liệu tải về |

### 2.4 API và tần suất (SPEC 3.4)

| ID | Trạng thái | Ở đâu / ghi chú |
| --- | --- | --- |
| API-01 | Đã có + Lệch có lý do | Giới hạn theo IP băm + thiết bị (G2, D1 cửa sổ phút) và theo mã thiết bị (AN-A, cửa sổ trượt trong isolate). Thay Redis: bộ đếm isolate + D1 chỉ khi vi phạm (Redis không có ở hạ tầng này) |
| API-02 | Đã có | Ngưỡng sửa ở studio > An ninh > Chặn tự động (mặc định 300 request / 30 lượt tải trang mỗi phút); studio 60 đọc / 10 ghi mỗi phút (AN1). Mô hình / địa hình là tệp tĩnh cache CDN, không tính |
| API-03 | Đã có | 429 + `Retry-After` (G2, AN1); leo thang 15 phút -> 1 giờ -> 7 ngày -> 30 ngày (AN-A) |
| API-04 | Đã có + Lệch có lý do | Tuyến động cần chữ ký 10 phút gắn thiết bị (AN-B); studio cần JWT Access. Tuyến công khai chỉ đọc (danh mục địa danh, ranh giới) là dữ liệu công khai của trò chơi |
| API-05 | Đã có | Thân giới hạn theo tuyến (16 kB báo lỗi, 32 kB báo cáo CSP, R2 có trần tệp); Worker có giới hạn CPU / thời gian của Cloudflare - không có Slowloris |
| API-06 | Đã có | CORS danh sách chính xác (`src/loi/ten-mien.ts`, không `*`); `/api/ban-do/v1/*` chỉ studio (phiếu "Giai đoạn 2" đã xong - mục 2.9). Phương thức lạ -> 405 |
| API-07 | Đã có | Không endpoint debug; `docs/openapi-*.yaml` chỉ trong repo private, không phục vụ |
| API-08 | Đã có | `/api/ban-do/v1/` có phiên bản; mã thiết bị / link dùng mã ngẫu nhiên 128 bit, không ID tuần tự lộ ra |

### 2.5 Xác thực và phân quyền (SPEC 3.5)

| ID | Trạng thái | Ở đâu / ghi chú |
| --- | --- | --- |
| IAM-01 | Đã có | Studio: Cloudflare Access (IdP chuẩn). Người chơi: Google OAuth (E1) |
| IAM-02 | Đã có | JWT Access ký RS256, kiểm `iss / aud / exp` + JWKS xoay khóa (`workers/api/src/access.ts`). Refresh do Access quản lý |
| IAM-03 | Đã có | Phiên studio là cookie HttpOnly của Access, hạn phiên đặt trong Access; thu hồi = Access > Revoke |
| IAM-04 | SEC4 + Người dùng | Access + passkey / Google 2 bước - hướng dẫn ở SEC4 |
| IAM-05 | Đã có | Vai trò D1 + quyền An ninh tách theo hành động (AN1), kiểm ở Worker từng tuyến |
| IAM-06 | Không áp dụng | Không có mật khẩu (Access OTP / Google) |
| IAM-07 | Đã có | Bí mật Worker (`wrangler secret`), không trong repo (gitleaks pre-commit) |
| IAM-08 | SEC3 | Cảnh báo đăng nhập studio bất thường (dữ liệu đã có ở Q2) |
| IAM-09 | Đã có + SEC3 | Kiểm toán mọi thao tác nhạy cảm (AN1), lý do bắt buộc khi mở chặn / thu hồi; vé thao tác một lần (AN-B) dùng ở SEC3 / SEC4 |

### 2.6 Ứng dụng (SPEC 3.6)

| ID | Trạng thái | Ở đâu / ghi chú |
| --- | --- | --- |
| APP-01 | Đã có | D1 chỉ `prepare().bind()` - không nối chuỗi SQL từ dữ liệu người dùng |
| APP-02 | Đã có | Kiểm đầu vào cả hai đầu (`src/loi/kiem-dau-vao.ts` và các `doc*` thuần); giao diện dựng DOM bằng `textContent` |
| APP-03 | Đã có | Origin kiểm ở mọi tuyến ghi (`NGUON_DUOC`), studio có CSRF token (AN1), cookie SameSite |
| APP-04 | Đã có | Worker không gọi URL do người dùng đưa (không SSRF); khóa R2 là SHA-256 do máy chủ tạo (không path traversal); không XML |
| APP-05 | Đã có | Tải lên studio: kiểm GLB / ảnh theo byte đầu (`workers/api/src/tep.ts`), khóa = SHA-256, R2 riêng. ClamAV: Không áp dụng (không chạy được trên Worker; chỉ GLB / ảnh, không tệp thực thi) |
| APP-06 | Đã có + SEC5 | Chặn theo thiết bị + chữ ký tuyến (AN-A, AN-B). SEC5: honeypot tuyến bẫy |
| APP-07 | Đã có | Phân loại D0-D2 theo bộ quy ước (AGENTS.md B.1) |
| APP-08 | Đã có | Vé thao tác dùng một lần nguyên tử (AN-B), sổ cái điểm chống trùng (E2) |
| APP-09 | Đã có | Lỗi trả thông điệp chung, chi tiết chỉ ở D1 (báo lỗi trò chơi) |
| APP-10 | Không áp dụng | Không có RASP cho Workers; bù bằng báo cáo CSP (SEC1) + sự kiện an ninh (B3) |

### 2.7 Hạ tầng và chuỗi cung ứng (SPEC 3.7)

| ID | Trạng thái | Ở đâu / ghi chú |
| --- | --- | --- |
| INF-01, INF-02, INF-03, INF-05 | Không áp dụng | Không container, không máy chủ, không SSH, không OS tự quản. D1 / R2 / DO không mở ra Internet, chỉ binding |
| INF-04 | Đã có + SEC5 | Bí mật bằng `wrangler secret`; gitleaks pre-commit + CI. SEC5: binary ghim sha256 trong cổng phát hành |
| INF-06 | Đã có + SEC5 | Lockfile + `npm ci`, PR bắt buộc lên `main`. SEC5: osv-scanner + SBOM CycloneDX |
| INF-07 | SEC5 | Semgrep + OWASP ZAP baseline |
| INF-08 | Đã có + Người dùng | Mô hình / địa hình là tài nguyên công khai cache CDN (mã băm, bất biến); chống hotlink bằng luật WAF Referer (AN-B, mục 4.4 luật 2). Ký URL cho tệp tĩnh sẽ đốt hạn mức Function - cố ý không làm |

### 2.8 Dữ liệu và giám sát (SPEC 3.8, 4)

| ID | Trạng thái | Ở đâu / ghi chú |
| --- | --- | --- |
| DAT-01 | Đã có | D1 / R2 mã hóa at-rest AES-256 bởi Cloudflare |
| DAT-02 | Không áp dụng | Không lưu mật khẩu |
| DAT-03 | Đã có | IP thô chỉ Quản trị thấy, giữ 90 ngày rồi chỉ còn băm (Q1, AN-A); thủy vân không chứa dữ liệu cá nhân |
| DAT-04 | Đã có + SEC4 | Sao lưu D1 -> R2 mỗi ngày, giữ 30 bản (Q18). SEC4: Time Travel + diễn tập khôi phục |
| DAT-05 | Đã có | Kiểm toán 365 ngày (AN1); dọn theo hạn ở cron |
| DAT-06 | Đã có | D1 không có cổng mạng, chỉ binding |
| MON-01 | Đã có + Lệch có lý do | Sự kiện an ninh, kiểm toán, báo lỗi, báo cáo CSP ở D1 (JSON, giờ UTC). SIEM ngoài: Không áp dụng (0 đồng) - studio An ninh là bảng điều khiển |
| MON-02 | SEC4 | Kiểm toán chỉ thêm (không tuyến sửa / xóa); bất biến thật (chuỗi băm / xuất R2) ở SEC4 |
| MON-03 | SEC3 | Cảnh báo Telegram |
| MON-04 | Đã có + SEC3 | Tự chặn leo thang + mở chặn có lý do (AN-A); đẩy luật lên WAF qua API (tùy chọn) ở SEC3 |
| MON-05 | Đã có + SEC2 | Thẻ An ninh studio; thời gian thực + biểu đồ ở SEC2 |
| MON-06 | SEC4 | Theo dõi sẵn sàng |
| MON-07 | SEC4 | IR playbook |
| MON-08 | SEC1 | `/.well-known/security.txt` (RFC 9116, Contact `mailto:security@tsudev.com` + trang tsudev.com, hạn 13/11/2027 - bài thử chặn khi còn < 60 ngày) |

### 2.9 Phiếu "Giai đoạn 2" (HG3D-1028-155941) - xong trước SEC1

Đối chiếu 13/11/2026: (1) CORS origin của hệ thống điều hành cũ ở `/api/ban-do/v1/*` - đã gỡ (phiếu 20261112-01, danh sách nguồn chỉ
còn `src/loi/ten-mien.ts`); (2) `/nhung` thu hồi khỏi danh sách nhúng - `NGUON_NHUNG_NGOAI` rỗng, chỉ studio (commit `6fc3969`);
(3) SDK nhúng - đã xóa (commit `888d184`), SEC1 gỡ nốt `sdk` khỏi `tsconfig.json`. Studio GIỮ quyền nhúng `/nhung`. Bài thử
`ten-mien.test.ts` khóa danh sách rỗng.

## 3. Tiêu đề HTTP sau SEC1

### 3.1 Tĩnh (`public/_headers`, `studio-pages/_headers`)

| Tiêu đề | Giá trị | Ghi chú |
| --- | --- | --- |
| Strict-Transport-Security | `max-age=63072000; includeSubDomains; preload` | 2 năm (ngưỡng preload >= 1 năm) |
| Content-Security-Policy | như trước + nonce mỗi lượt (middleware) | xem CLI-01 |
| X-Frame-Options | `DENY` (trừ `/nhung`, `/nhung-choi`) | |
| X-Content-Type-Options | `nosniff` | |
| Referrer-Policy | `no-referrer` | |
| Permissions-Policy | xem HDR-02 | |
| Cross-Origin-Opener-Policy | `same-origin` | |
| Cross-Origin-Resource-Policy | `same-site` cho mọi tệp | KHÔNG lặp lại ở luật con: Pages nối giá trị trùng bằng dấu phẩy -> `same-site, same-site` là giá trị sai, trình duyệt bỏ cả tiêu đề |

### 3.2 Báo cáo CSP (middleware, lấy mẫu)

Lượt tải trang được chọn (trò chơi 10 %, studio 100 %) có thêm:

```http
Content-Security-Policy: <như trên>; report-to csp
Content-Security-Policy-Report-Only: require-trusted-types-for 'script'; report-to csp
Reporting-Endpoints: csp="/api/csp-bao-cao"                 # studio: "<gốc trò chơi>/api/csp-bao-cao"
```

- Vì sao lấy mẫu: mỗi lượt gửi báo cáo = 1 lượt Pages Function + 1 lượt Worker (gói free 100.000 / ngày). Trusted Types Report-Only báo
  MỌI lượt gán `innerHTML`; gắn cho mọi lượt tải trang thì vài trăm người chơi là hết hạn mức. Lượt không chọn không có Report-Only (không
  rác console).
- Chỉ `report-to` (trình duyệt gom ~1 phút / lượt gửi), không `report-uri` (mỗi vi phạm một POST). Firefox / Safari chưa gửi - chấp nhận.
- Studio gửi sang trang trò chơi: studio đứng sau Access, bản báo cáo không mang cookie nên gửi về studio sẽ bị Access chặn. Function trò
  chơi trả preflight CORS cho đúng nguồn studio.
- Worker (`workers/api/src/bao-cao-csp.ts`): trần 20 thân / phút / IP + 600 / phút / isolate (vượt: bỏ, vẫn 204); làm gọn (nguồn bị
  chặn chỉ scheme + host, trang chỉ đường dẫn, mẫu <= 40 ký tự), gom theo khóa SHA-256, trần 2000 dòng, xóa sau 30 ngày không lặp lại.
  Không IP, không cookie. Bảng D1 `bao_cao_csp` (migration 0025).
- Xem: studio > An ninh > Báo cáo CSP (`/an-ninh/csp`).

## 4. Tầng biên: hiện trạng + việc còn lại của người dùng

Zone `tsudev.com` DÙNG CHUNG cho khoảng 20 sản phẩm của hệ tsudev - mọi luật WAF dưới đây PHẢI giới hạn theo `http.host` của Núi Cấm 3D,
không đặt luật toàn zone. Đo 13/11/2026 bằng API zone (token tsudev chỉ đọc được DNS / cài đặt, KHÔNG đọc / ghi được WAF và Bot).

### 4.1 DNSSEC (EDG-06) - ĐÃ CÓ
Trạng thái `active`, bản ghi DS (`2371 13 2 ...`) đã ở `.com`, truy vấn `nuicam3d.tsudev.com` qua 1.1.1.1 có cờ AD. Không phải làm gì.
Đổi nhà đăng ký / tắt DNSSEC: GỠ DS ở nhà đăng ký TRƯỚC, nếu không cả hệ mất phân giải.

### 4.2 CAA (EDG-06) - ĐÃ CÓ
`issue` + `issuewild`: `letsencrypt.org`, `pki.goog`, `ssl.com` (đủ các CA Universal SSL của Cloudflare dùng); `iodef`:
`mailto:security@tsudev.com`. Thêm nhà cung cấp chứng chỉ khác (Vercel dùng Let's Encrypt - đã có) thì thêm CA đó vào CAA trước.

### 4.3 Khóa nhà đăng ký + tài khoản (EDG-06)
- ĐÃ CÓ: nhà đăng ký Spaceship, RDAP trả `client transfer prohibited`.
- NGƯỜI DÙNG tự kiểm: tài khoản Cloudflare + Spaceship bật xác thực 2 bước bằng khóa bảo mật / passkey (không SMS); tắt API token
  không dùng.

### 4.4 Năm luật WAF miễn phí (Security > WAF > Custom rules) - NGƯỜI DÙNG
Token của agent không có quyền WAF. Tạo trong dashboard, zone `tsudev.com`, đúng thứ tự (thứ tự = độ ưu tiên). Mỗi biểu thức đã gồm
điều kiện tên miền - KHÔNG bỏ đi (zone dùng chung).

| # | Tên | Biểu thức | Hành động |
| --- | --- | --- | --- |
| 1 | nuicam3d - đường quét | `http.host in {"nuicam3d.tsudev.com" "studio-nuicam3d.tsudev.com"} and (starts_with(http.request.uri.path, "/.git") or starts_with(http.request.uri.path, "/.env") or starts_with(http.request.uri.path, "/vendor/") or starts_with(http.request.uri.path, "/cgi-bin/") or http.request.uri.path contains "phpmyadmin")` | Block |
| 2 | nuicam3d - hotlink mô hình (AN-B) | `http.host eq "nuicam3d.tsudev.com" and (http.request.uri.path wildcard "/models/*.glb" or starts_with(http.request.uri.path, "/api/tep/mo-hinh/")) and http.referer ne "" and not starts_with(http.referer, "https://nuicam3d.tsudev.com/") and not starts_with(http.referer, "https://studio-nuicam3d.tsudev.com/")` | Block |
| 3 | nuicam3d - phương thức lạ | `http.host in {"nuicam3d.tsudev.com" "studio-nuicam3d.tsudev.com"} and not http.request.method in {"GET" "HEAD" "POST" "PUT" "PATCH" "DELETE" "OPTIONS"}` | Block |
| 4 | nuicam3d - studio chỉ Việt Nam (EDG-08) | `http.host eq "studio-nuicam3d.tsudev.com" and ip.src.country ne "VN"` | Managed Challenge |
| 5 | nuicam3d - công cụ ở tuyến ghi | `http.host eq "nuicam3d.tsudev.com" and starts_with(http.request.uri.path, "/api/") and http.request.method ne "GET" and http.request.uri.path ne "/api/csp-bao-cao" and not cf.client.bot and (http.user_agent eq "" or http.user_agent contains "curl" or http.user_agent contains "python-requests" or http.user_agent contains "Go-http-client" or http.user_agent contains "PostmanRuntime" or http.user_agent contains "HeadlessChrome")` | Block |

- Gói Free có tổng cộng 5 luật custom cho CẢ zone: nếu sản phẩm khác đã dùng hết chỗ, chủ hệ chọn luật nào giữ (thứ tự đề nghị:
  2, 5, 1, 3, 4 - luật 4 ít cần vì studio đã sau Access).
- KHÔNG chặn `/wp-login.php`, `/api/admin` ở WAF: SEC5 dùng làm tuyến bẫy (honeypot) để máy chủ chặn theo mã thiết bị.
- Hành động "Log" chỉ có ở gói Enterprise. Các đường của luật 1 / 3 không bao giờ là lượt hợp lệ của trò chơi nên chặn ngay; sau khi
  bật, xem Security > Events (lọc theo tên luật) trong tuần đầu, thấy chặn nhầm thì tắt luật đó.
- Gói Free có thêm MỘT luật Rate limiting cho cả zone (Security > WAF > Rate limiting rules): `http.host eq "nuicam3d.tsudev.com" and
  starts_with(http.request.uri.path, "/api/")`, 200 request / 10 giây / IP, chặn 10 giây - để rộng vì CGNAT; ngưỡng chính ở máy chủ
  (AN-A). Chỉ đặt nếu chưa sản phẩm nào dùng luật duy nhất này.
- Kiểm sau khi tạo: `curl -s -o /dev/null -w '%{http_code}' https://nuicam3d.tsudev.com/.env` -> 403 (trước: 404).

### 4.5 TLS (TLS-01) - ĐÃ CÓ; Bot Fight Mode (EDG-04)
- Đo qua API: SSL Full (strict), Minimum TLS 1.2, TLS 1.3 bật, Always Use HTTPS bật, Automatic HTTPS Rewrites bật; HSTS ở zone TẮT -
  đúng (Pages đã gửi tiêu đề; bật cả hai thì giá trị bị nhân đôi).
- Bot Fight Mode: token không đọc được; trang trò chơi có script nội tuyến mang nonce của Cloudflare chèn vào nên đang bật. Đừng gỡ
  middleware nonce. Theo dõi studio > An ninh > Báo cáo CSP: nếu số báo cáo của trò chơi đứng ở 0 nhiều ngày (lấy mẫu 10 %), có thể
  Bot Fight Mode đang chặn bản báo cáo của trình duyệt.
- Kiểm định kỳ: https://www.ssllabs.com/ssltest/ (mục tiêu A+), https://securityheaders.com, https://developer.mozilla.org/en-US/observatory.

### 4.6 HSTS preload (TLS-02)
Danh sách preload của trình duyệt CHỈ nhận tên miền gốc (`tsudev.com`), không nhận `nuicam3d.tsudev.com`. Khi chủ hệ đã xác nhận MỌI
tên miền con của `tsudev.com` chạy HTTPS (kể cả nội bộ / thử nghiệm): cho `https://tsudev.com` gửi
`Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, rồi đăng ký ở https://hstspreload.org. Gỡ khỏi danh sách mất
hàng tháng - đây là quyết định của chủ hệ, không phải của sản phẩm này. Tiêu đề của Núi Cấm 3D đã đủ điều kiện, không phải sửa thêm.

## 5. Kết quả đo

| Ngày | Bản | Nơi | Kết quả |
| --- | --- | --- | --- |
| 13/11/2026 | v0.59.0 | bản xem trước Pages (nhánh `sec1-luong-b`) | Mozilla Observatory **A+ (135 điểm, 12/12 mục đạt)**; `dot-sec1.mjs bien trinh-duyet` 30/30 |
| 13/11/2026 | v0.59.0 + Worker 0025 | production `nuicam3d.tsudev.com` | Observatory **A+ (130, 12/12)**; `POST /api/csp-bao-cao` 204 + một dòng D1 (dòng thử đã xóa), sai kiểu 400, `/api/the-gioi` thiếu chữ ký 403 |

### 5.1 Ghi chú đo
- `BIEN=<gốc> tools/thu/dot-sec1.mjs bien trinh-duyet` kiểm tiêu đề thật trên Pages (tiêu đề tĩnh chỉ có ở Pages - máy dev không có):
  `/`, `/tham-quan`, `/nhung` đủ HSTS / CORP / COOP / Permissions-Policy / CSP nonce; lấy mẫu báo cáo 6/60 lượt; security.txt
  `text/plain`; preflight studio có CORS, nguồn lạ không; trình duyệt: fullscreen + wake lock được, camera + vị trí tắt, không tài
  nguyên nào bị CORP / CSP chặn, trò chơi chạy.
- Worker + migration 0025 đã lên production 13/11/2026 (trước đó POST báo cáo nhận 403 từ Worker cũ).
- securityheaders.com: chạy tay sau khi lên production (trang đó chặn công cụ tự động).
