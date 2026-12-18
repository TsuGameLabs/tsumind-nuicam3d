# TÀI LIỆU YÊU CẦU KỸ THUẬT: XÂY DỰNG NỀN TẢNG BẢO MẬT VÀ CƠ CHẾ CHỐNG CAN THIỆP / XÂM NHẬP HỆ THỐNG WEBSITE (PROJECT UBND)

| Mục | Nội dung |
| :--- | :--- |
| **Mã tài liệu** | SPEC-SEC-2026-V2 (kế thừa và chuẩn hóa từ SPEC-SEC-2026-V1, ngày 27/10/2026) |
| **Dự án** | Hệ thống website UBND xã Núi Cấm (xanuicam.vn và các subdomain) |
| **Dành cho** | Dev Team, DevSecOps/SecOps, SysAdmin |
| **Mục tiêu** | Xây dựng hệ thống phòng thủ chiều sâu (Defense-in-Depth), Zero Trust, tự động phát hiện và ngăn chặn phần mềm/công cụ/thiết bị thứ ba can thiệp, xâm nhập, tấn công, thu thập dữ liệu trái phép |
| **Chuẩn tham chiếu** | OWASP Top 10, OWASP ASVS 4.0 (Level 2, riêng khu vực quản trị Level 3), OWASP API Security Top 10, NIST CSF 2.0, ISO/IEC 27001, TCVN 11930:2017 |

---

## 1. TỔNG QUAN

### 1.1. Mục tiêu
1. Ngăn chặn tối đa: botnet, scraper, công cụ tự động hóa (Selenium/Puppeteer/Playwright/curl/script), công cụ injection, script/extension độc hại và thiết bị thứ ba can thiệp luồng dữ liệu.
2. Bảo đảm tính bí mật, toàn vẹn, sẵn sàng (CIA) của dữ liệu.
3. Phát hiện sớm, cảnh báo thời gian thực, phản ứng tự động và truy vết được mọi sự cố.
4. Đạt các tiêu chí nghiệm thu đo được (mục 9) và sẵn sàng cho đánh giá an toàn thông tin theo cấp độ.

### 1.2. Phạm vi áp dụng (cần Dev xác nhận danh sách cuối cùng)

| Nhóm | Subdomain / thành phần | Mức nhạy cảm |
| :--- | :--- | :--- |
| Công khai | xanuicam.vn, thongtin., tailieu., dulieu. | Trung bình |
| Quản trị / điều hành | quantri., dieuhanh., trungtamdieuhanh. | **Rất cao** |
| Bản đồ / 3D | gis., map., studio3d. (World Editor, tab An ninh) | Cao |
| Hạ tầng dùng chung | API, CSDL, lưu trữ file/tài nguyên 3D, CI/CD, DNS | **Rất cao** |

### 1.3. Nguyên tắc kiến trúc
1. **Zero Trust:** không tin cậy mặc định, xác thực và phân quyền ở mọi yêu cầu, quyền tối thiểu (Least Privilege).
2. **Defense-in-Depth:** bảo vệ ở mọi tầng: Edge → Mạng → Gateway → Ứng dụng → Dữ liệu → Client.
3. **Secure by Default / Fail-Secure:** lỗi hoặc bất thường thì từ chối, không mở.
4. **Security as Code:** toàn bộ cấu hình bảo mật (WAF rule, header, policy) nằm trong Git, review và triển khai qua CI/CD.
5. **Observability:** mọi sự kiện bảo mật đều có log, metric, cảnh báo.

### 1.4. Nguyên tắc thực tế (bắt buộc đọc)
- Không có hệ thống "chặn tuyệt đối". Mọi chỉ tiêu phải **đo được** (tỷ lệ chặn, thời gian phát hiện, thời gian phản ứng) và được kiểm thử độc lập.
- Dữ liệu và trang **công khai** thì người dùng thật vẫn xem được; mục tiêu là chống tự động hóa trái phép, lạm dụng và khai thác, không phải ngăn người dùng hợp lệ.
- Fingerprint thiết bị/TLS chỉ là **tín hiệu chấm điểm rủi ro**, không dùng làm căn cứ chặn duy nhất (tránh chặn nhầm người dùng thật, đặc biệt trên mạng di động dùng chung IP/CGNAT).
- Kiểm soát phía client (JS) có thể bị vượt qua; **mọi quyết định bảo mật cuối cùng phải thực thi ở server/edge**.
- Hệ thống 3D/GIS cần WebAssembly, Web Worker, tải tile/model lớn: chính sách CSP và rate limit phải thiết kế riêng, không áp cứng số liệu chung.

---

## 2. KIẾN TRÚC TỔNG THỂ

```
[Client] → [Edge: DNS + CDN + WAF + DDoS + Bot Mgmt] → [Reverse Proxy / API Gateway]
              │                                              │
   (Turnstile, JS challenge,                    (TLS1.3, mTLS nội bộ, rate limit,
    TLS/JA3/JA4 scoring)                         JWT verify, schema validation)
                                                             │
                                          [App & API (container non-root, RASP)]
                                                             │
                       [Redis (rate/session/blacklist)]  [DB mã hóa]  [Object storage]
                                                             │
                         [Log tập trung → SIEM → Alert → Auto-response → Ticket]
```

---

## 3. YÊU CẦU CHI TIẾT THEO TẦNG

> Ưu tiên: **P0** = bắt buộc trước go-live; **P1** = trong 8 tuần; **P2** = cải tiến tiếp theo.

### 3.1. Tầng Edge: DNS, CDN, WAF, DDoS, Bot Management

| ID | Yêu cầu | Ưu tiên |
| :--- | :--- | :--- |
| EDG-01 | Toàn bộ lưu lượng đi qua CDN/WAF (Cloudflare khuyến nghị; thay thế: AWS WAF + Shield, Imperva). **Ẩn IP origin**, origin chỉ nhận kết nối từ dải IP của edge (firewall allowlist) và/hoặc Authenticated Origin Pull (mTLS). | P0 |
| EDG-02 | Bật Managed Rules (OWASP Core Rule Set, rule CVE) ở chế độ chặn; có giai đoạn "log-only" 1 tuần để tinh chỉnh false-positive. | P0 |
| EDG-03 | Chống DDoS L3/L4/L7 tự động; cấu hình ngưỡng riêng cho từng subdomain. | P0 |
| EDG-04 | Bot Management: chặn User-Agent công cụ tự động và dải IP datacenter/proxy/VPN/Tor đã biết (cho khu vực quản trị: chặn hoàn toàn; khu vực công khai: challenge). | P0 |
| EDG-05 | CAPTCHA theo rủi ro: **Cloudflare Turnstile** (ưu tiên, thân thiện quyền riêng tư) hoặc reCAPTCHA v3; xác minh token **phía server**, token dùng một lần, hạn ngắn. | P0 |
| EDG-06 | DNSSEC, CAA record, khóa registrar (registrar lock), bảo vệ tài khoản DNS/CDN bằng MFA phần cứng. | P0 |
| EDG-07 | Khu vực quản trị (quantri, dieuhanh, tab An ninh): bổ sung lớp **truy cập theo danh tính** (Cloudflare Access / VPN WireGuard / IP allowlist) trước cả màn hình đăng nhập. | P0 |
| EDG-08 | Chặn theo quốc gia/ASN theo chính sách (ví dụ khu vực quản trị chỉ cho phép VN), có danh sách ngoại lệ do quản trị duyệt. | P1 |
| EDG-09 | Reverse-proxy ẩn thông tin phiên bản server (`Server`, `X-Powered-By`), trang lỗi chuẩn không lộ stack. | P0 |

### 3.2. Tầng truyền tải & HTTP Headers

| ID | Yêu cầu | Ưu tiên |
| :--- | :--- | :--- |
| TLS-01 | TLS 1.3 là mặc định; cho phép TLS 1.2 với AEAD cipher (ECDHE + AES-GCM/ChaCha20) nếu cần tương thích thiết bị đầu cuối của người dân; tắt TLS ≤ 1.1, cipher yếu, nén TLS. Mục tiêu SSL Labs **A+**. | P0 |
| TLS-02 | HSTS `max-age=31536000; includeSubDomains; preload`, chỉ bật `preload` sau khi xác nhận mọi subdomain đã có HTTPS. | P0 |
| TLS-03 | OCSP stapling, chứng chỉ tự động gia hạn (ACME), cảnh báo hết hạn ≥ 21 ngày. | P0 |
| TLS-04 | Mã hóa nội bộ giữa gateway ↔ app ↔ DB (TLS/mTLS). | P1 |
| HDR-01 | `X-Content-Type-Options: nosniff`; `X-Frame-Options: DENY` (kèm `frame-ancestors 'none'` trong CSP); `Referrer-Policy: strict-origin-when-cross-origin`. | P0 |
| HDR-02 | `Permissions-Policy`: tắt camera, microphone, geolocation, payment, usb... trừ trang thực sự cần. | P0 |
| HDR-03 | `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` (hoặc `same-site`), `Cross-Origin-Embedder-Policy: require-corp` nếu trang 3D dùng SharedArrayBuffer. | P1 |
| HDR-04 | Cookie: `Secure; HttpOnly; SameSite=Lax/Strict`, dùng tiền tố `__Host-`. | P0 |

### 3.3. Tầng Client (trình duyệt)

| ID | Yêu cầu | Ưu tiên |
| :--- | :--- | :--- |
| CLI-01 | **CSP Level 3** nghiêm ngặt, dựa trên `nonce` hoặc hash SHA-256 theo từng response + `'strict-dynamic'`; cấm `unsafe-inline`, `unsafe-eval`. Mẫu ở mục 5.1. Triển khai qua `Content-Security-Policy-Report-Only` 1 tuần trước khi chặn thật; bật `report-to` gửi về SIEM. | P0 |
| CLI-02 | **Subresource Integrity (SRI)** cho mọi script/style tải từ CDN; ưu tiên tự host thư viện (self-host) để loại bỏ domain bên thứ ba. | P0 |
| CLI-03 | **Trusted Types** (`require-trusted-types-for 'script'`) để chống DOM-XSS; cấm `innerHTML` thô, dùng thư viện **DOMPurify** nếu bắt buộc render HTML. | P1 |
| CLI-04 | Build production: minify, bỏ source map công khai, làm rối mã (obfuscation) cho các module nhạy cảm. Chỉ coi là biện pháp làm chậm kẻ tấn công, không thay thế kiểm soát phía server. | P1 |
| CLI-05 | Chống tự động hóa: thu thập tín hiệu hành vi (chuyển động chuột/cảm ứng, thời gian thao tác, `navigator.webdriver`, headless markers), gửi kèm token Turnstile/risk score về server để **server chấm điểm**. | P1 |
| CLI-06 | Device fingerprint (Canvas/WebGL/Audio) + TLS fingerprint **JA3/JA4** (lấy ở edge): dùng làm tín hiệu liên kết phiên và phát hiện bot; bắt buộc có cơ chế khiếu nại/mở khóa, tuân thủ quy định bảo vệ dữ liệu cá nhân (nêu rõ trong chính sách quyền riêng tư). | P1 |
| CLI-07 | Phát hiện mở DevTools/tamper chỉ ghi nhận tín hiệu (không dùng làm biện pháp chặn chính). | P2 |
| CLI-08 | Content-protection cho tài liệu/dữ liệu nhạy cảm: link tải **có chữ ký, hết hạn ngắn, gắn phiên người dùng**, watermark động (tên/ID/thời gian) trên tài liệu nội bộ. | P1 |

### 3.4. Tầng API Gateway & Kiểm soát tần suất

| ID | Yêu cầu | Ưu tiên |
| :--- | :--- | :--- |
| API-01 | Rate limiting **đa chiều**: theo IP, theo tài khoản/token, theo endpoint, theo fingerprint; thuật toán Token Bucket/Sliding Window lưu trên **Redis**. | P0 |
| API-02 | Hạn mức theo nhóm (mặc định, tinh chỉnh khi đo tải thực tế): trang công khai ~120 req/phút/IP (đã gồm tài nguyên tĩnh qua CDN cache); API công khai ~30 req/phút/IP; API đã xác thực ~120 req/phút/người dùng; **đăng nhập/OTP/quên mật khẩu: 5 lần/15 phút/tài khoản + 20 lần/15 phút/IP**; tải tile/model 3D tính theo băng thông, không theo số request. | P0 |
| API-03 | Phản hồi chuẩn `429` kèm `Retry-After`; leo thang: chậm dần (tarpit) → challenge → chặn tạm → chặn dài hạn. | P0 |
| API-04 | Mọi API (kể cả nội bộ) bắt buộc token hợp lệ; request không token bị từ chối ở gateway. | P0 |
| API-05 | Giới hạn kích thước body, số tham số, độ sâu JSON, thời gian xử lý (timeout), kích thước upload; chống Slowloris/slow POST. | P0 |
| API-06 | CORS allowlist chính xác từng origin (không dùng `*` với credentials); chặn HTTP method không dùng. | P0 |
| API-07 | Ẩn/loại bỏ endpoint debug, Swagger/OpenAPI công khai trên production (chỉ cho nội bộ). | P0 |
| API-08 | Versioning API, deprecate có kế hoạch; chống lạm dụng ID tuần tự (dùng UUID/ULID). | P1 |

### 3.5. Tầng Xác thực & Phân quyền (Identity & Access)

| ID | Yêu cầu | Ưu tiên |
| :--- | :--- | :--- |
| IAM-01 | OAuth 2.0 + OIDC (Authorization Code + **PKCE**); khuyến nghị dùng IdP chuẩn (Keycloak / Authentik / Zitadel) thay vì tự viết. | P0 |
| IAM-02 | Access token JWT sống ngắn (5–15 phút), ký bất đối xứng (ES256/RS256), kiểm tra `iss/aud/exp/nbf`, hỗ trợ xoay khóa (JWKS). **Refresh Token Rotation** + phát hiện tái sử dụng (reuse detection) → thu hồi cả chuỗi. | P0 |
| IAM-03 | Phiên quản trị lưu **cookie HttpOnly** (không lưu token trong localStorage); có timeout nhàn rỗi và timeout tuyệt đối; cho phép thu hồi phiên từ xa. | P0 |
| IAM-04 | **MFA bắt buộc** cho mọi tài khoản quản trị/điều hành: ưu tiên **Passkey/WebAuthn (FIDO2)**, thay thế TOTP; không dùng SMS OTP làm yếu tố duy nhất. | P0 |
| IAM-05 | RBAC + ABAC (vai trò, đơn vị, thời gian, thiết bị, vị trí); kiểm tra quyền **ở server, ở từng đối tượng** (chống BOLA/IDOR). | P0 |
| IAM-06 | Chính sách mật khẩu: tối thiểu 12 ký tự, kiểm tra mật khẩu bị lộ (HIBP k-anonymity), không bắt buộc đổi định kỳ vô nghĩa; khóa tạm khi sai nhiều lần. | P0 |
| IAM-07 | Quản lý tài khoản dịch vụ/API key: tối thiểu quyền, xoay vòng định kỳ, lưu trong Secret Manager. | P0 |
| IAM-08 | Đăng nhập bất thường (thiết bị lạ, quốc gia lạ, "impossible travel") → yêu cầu xác thực bổ sung + thông báo cho người dùng và quản trị. | P1 |
| IAM-09 | Nhật ký phê duyệt cho thao tác nhạy cảm (xóa dữ liệu, đổi quyền, xuất dữ liệu): yêu cầu xác thực lại (step-up auth), có thể yêu cầu "4 mắt". | P1 |

### 3.6. Tầng Ứng dụng: Kiểm soát nội dung & dữ liệu

| ID | Yêu cầu | Ưu tiên |
| :--- | :--- | :--- |
| APP-01 | Truy vấn tham số hóa/ORM 100%; cấm nối chuỗi SQL; tài khoản DB ứng dụng chỉ có quyền tối thiểu. | P0 |
| APP-02 | Validate đầu vào bằng **JSON Schema/OpenAPI** (allowlist, chặn trường lạ); encode đầu ra theo ngữ cảnh (HTML/JS/URL/CSS) chống XSS. | P0 |
| APP-03 | Chống CSRF (SameSite + CSRF token/double-submit), kiểm tra `Origin/Referer` với request thay đổi trạng thái. | P0 |
| APP-04 | Chống SSRF (allowlist đích, chặn dải IP nội bộ/metadata), chống Path Traversal, XXE, Deserialization không an toàn, Prototype Pollution. | P0 |
| APP-05 | **Upload file an toàn:** kiểm tra MIME thực (magic bytes), giới hạn kích thước/định dạng, đổi tên ngẫu nhiên, lưu ngoài web-root hoặc object storage riêng, quét **ClamAV**/sandbox, xử lý lại ảnh (strip metadata), file model 3D/glb chỉ tải qua link có chữ ký. | P0 |
| APP-06 | Chống scraping dữ liệu: phân trang có giới hạn, chống liệt kê tuần tự, bảo vệ endpoint xuất dữ liệu, phát hiện truy cập hàng loạt theo hành vi, **canary/honeypot** (endpoint và trường bẫy) để nhận diện scraper. | P0 |
| APP-07 | Phân loại dữ liệu (Công khai / Nội bộ / Mật) và gắn chính sách truy cập, xuất, lưu trữ theo từng loại. | P1 |
| APP-08 | Chống lạm dụng logic nghiệp vụ (race condition, replay): idempotency key, nonce + timestamp cho API nhạy cảm; ký yêu cầu (HMAC) cho tích hợp máy-máy. | P1 |
| APP-09 | Thông báo lỗi chung chung cho người dùng, chi tiết chỉ ghi log nội bộ. | P0 |
| APP-10 | **RASP / IAST**: tích hợp giải pháp giám sát thời gian chạy (ví dụ Datadog ASM, Contrast, Sqreen/Datadog AppSec, hoặc OpenRASP nguồn mở) ở chế độ giám sát → chặn sau khi tinh chỉnh. | P1 |

### 3.7. Tầng hạ tầng, container & chuỗi cung ứng

| ID | Yêu cầu | Ưu tiên |
| :--- | :--- | :--- |
| INF-01 | Docker/Kubernetes: chạy **non-root**, `readOnlyRootFilesystem`, `drop ALL capabilities`, `no-new-privileges`, giới hạn CPU/RAM, seccomp/AppArmor; chỉ thư mục upload ghi được. | P0 |
| INF-02 | Image tối giản (distroless/alpine), ghim phiên bản theo digest; quét **Trivy** trong CI, chặn build có lỗ hổng Critical/High. | P0 |
| INF-03 | Phân đoạn mạng (network segmentation): DB/Redis chỉ trong mạng riêng, không mở ra Internet; NetworkPolicy deny-by-default; SSH bằng khóa + MFA hoặc bastion/VPN, tắt đăng nhập root và mật khẩu. | P0 |
| INF-04 | Quản lý bí mật: HashiCorp Vault / cloud Secret Manager / SOPS; **cấm** commit secret vào Git; quét secret bằng **gitleaks** trong CI. | P0 |
| INF-05 | Hardening OS (CIS Benchmark), cập nhật bản vá tự động, **fail2ban/CrowdSec** trên host, **auditd**, giám sát toàn vẹn file (AIDE/Wazuh FIM). | P0 |
| INF-06 | Supply chain: SCA (Dependabot/Renovate + OSV/Snyk), SBOM (CycloneDX), khóa phụ thuộc (lockfile), ký artifact (cosign), CI/CD quyền tối thiểu, bảo vệ nhánh `main` (review bắt buộc). | P1 |
| INF-07 | SAST (Semgrep/SonarQube) + DAST (OWASP ZAP) tích hợp pipeline; IaC scan (Checkov/tfsec). | P1 |
| INF-08 | Ảnh bản đồ/tài nguyên 3D và dữ liệu lớn: phân phối qua CDN với URL ký, cache chính sách rõ ràng, giới hạn hotlinking. | P1 |

### 3.8. Tầng dữ liệu & mã hóa

| ID | Yêu cầu | Ưu tiên |
| :--- | :--- | :--- |
| DAT-01 | Mã hóa at-rest: đĩa/DB/backup **AES-256 (GCM/XTS)**; khóa quản lý bằng KMS, tách khỏi dữ liệu, xoay khóa định kỳ. | P0 |
| DAT-02 | Mật khẩu băm bằng **Argon2id** (khuyến nghị: m ≥ 19 MiB, t ≥ 2, p = 1 hoặc cấu hình mạnh hơn theo benchmark máy chủ); tùy chọn pepper lưu trong KMS. Bcrypt (cost ≥ 12) chỉ khi bất khả kháng. | P0 |
| DAT-03 | Mã hóa cấp trường (field-level) cho PII/thông tin nhạy cảm; **masking** PII trong log, giao diện, môi trường test. | P0 |
| DAT-04 | Sao lưu 3-2-1, mã hóa, **bất biến (immutable/WORM)**, kiểm thử khôi phục định kỳ (≥ mỗi quý). Mục tiêu đề xuất: RPO ≤ 24h, RTO ≤ 4h (điều chỉnh theo mức quan trọng). | P0 |
| DAT-05 | Audit trail cho mọi truy cập/thay đổi dữ liệu nhạy cảm; dữ liệu không dùng thì xóa theo chính sách lưu trữ. | P1 |
| DAT-06 | Cơ sở dữ liệu: bật TLS, tắt truy cập từ xa trực tiếp, tài khoản riêng theo dịch vụ, giám sát truy vấn bất thường. | P0 |

---

## 4. GIÁM SÁT, CẢNH BÁO & PHẢN ỨNG SỰ CỐ

| ID | Yêu cầu | Ưu tiên |
| :--- | :--- | :--- |
| MON-01 | Log tập trung (access, app, auth, WAF, audit) về **SIEM** (Elastic Security / Wazuh / Splunk / Grafana Loki + Wazuh), đồng bộ giờ NTP, chuẩn JSON có `request_id`/`trace_id`. | P0 |
| MON-02 | Log **không thể sửa/xóa** (WORM / object lock / hash chain), lưu tối thiểu **12 tháng** (đối chiếu yêu cầu pháp lý hiện hành, tối thiểu 6 tháng hot/12 tháng cold). | P0 |
| MON-03 | Cảnh báo thời gian thực qua Telegram/Slack/Email/PagerDuty cho: brute force, credential stuffing, đăng nhập quản trị bất thường, tăng đột biến lưu lượng, 4xx/5xx vượt ngưỡng, thay đổi file/cấu hình, WAF rule bị kích hoạt hàng loạt, truy cập vào honeypot. | P0 |
| MON-04 | **Phản ứng tự động:** khóa tạm tài khoản, thêm IP/ASN/fingerprint vào blacklist có thời hạn (leo thang theo mức độ), đẩy rule lên WAF qua API; **có cơ chế duyệt/gỡ chặn thủ công** và nhật ký. | P0 |
| MON-05 | Tab **An ninh (studio3d)**: dashboard thời gian thực (request/s, chặn/cho phép, top IP/quốc gia/ASN, sự kiện WAF, đăng nhập thất bại, trạng thái blacklist); thao tác chặn/gỡ chặn IP có ghi audit. | P1 |
| MON-06 | Giám sát sẵn sàng: uptime, độ trễ, chứng chỉ, tên miền; Prometheus + Grafana. | P1 |
| MON-07 | Quy trình ứng phó sự cố (IR Playbook): phân loại mức độ, vai trò, kênh liên lạc, các bước Phát hiện → Cô lập → Loại bỏ → Khôi phục → Rút kinh nghiệm; diễn tập tối thiểu 2 lần/năm. | P0 |
| MON-08 | Kênh báo cáo lỗ hổng (`security.txt` tại `/.well-known/security.txt`). | P1 |

---

## 5. CẤU HÌNH THAM CHIẾU (Dev điều chỉnh theo thực tế)

### 5.1. CSP mẫu (khu vực công khai / 3D)
```http
Content-Security-Policy:
  default-src 'none';
  script-src 'self' 'nonce-{RANDOM_PER_REQUEST}' 'strict-dynamic';
  style-src 'self' 'nonce-{RANDOM_PER_REQUEST}';
  img-src 'self' data: blob:;
  font-src 'self';
  connect-src 'self' https://challenges.cloudflare.com;
  frame-src https://challenges.cloudflare.com;
  worker-src 'self' blob:;
  media-src 'self' blob:;
  manifest-src 'self';
  base-uri 'none';
  form-action 'self';
  frame-ancestors 'none';
  object-src 'none';
  upgrade-insecure-requests;
  require-trusted-types-for 'script';
  report-to csp-endpoint
```
Ghi chú: trang 3D dùng giải mã Draco/KTX2/WASM có thể cần thêm `'wasm-unsafe-eval'` trong `script-src` (chỉ cho route 3D). Đưa vào Report-Only trước khi bật chặn.

### 5.2. Rate limit Nginx (ví dụ)
```nginx
limit_req_zone  $binary_remote_addr zone=pub:20m   rate=2r/s;
limit_req_zone  $binary_remote_addr zone=login:10m rate=5r/m;
limit_conn_zone $binary_remote_addr zone=perip:10m;

server {
  server_tokens off;
  client_max_body_size 10m;
  client_body_timeout 10s; client_header_timeout 10s; send_timeout 10s;
  limit_conn perip 30;

  location /api/        { limit_req zone=pub   burst=20 nodelay; limit_req_status 429; }
  location /api/auth/   { limit_req zone=login burst=3  nodelay; limit_req_status 429; }
}
```
Lưu ý: nếu phía sau CDN, phải lấy IP thật từ `CF-Connecting-IP` và chỉ tin header này từ dải IP edge (`set_real_ip_from`).

### 5.3. Bộ công cụ khuyến nghị

| Mục đích | Công cụ đề xuất |
| :--- | :--- |
| Edge/WAF/DDoS/Bot | Cloudflare (Pro/Business/Enterprise tùy ngân sách) hoặc AWS WAF + Shield |
| WAF tự quản (bổ sung) | ModSecurity v3 + OWASP CRS, Coraza |
| Chống brute-force/IP độc hại | CrowdSec, fail2ban |
| IdP / SSO / MFA | Keycloak, Authentik, Zitadel; WebAuthn/Passkey |
| Rate limit / blacklist | Redis (Token Bucket), Nginx/Envoy/Kong |
| Secret | HashiCorp Vault / SOPS |
| Quét lỗ hổng | Trivy, OWASP ZAP, Semgrep, gitleaks, Nuclei |
| SIEM/HIDS | Wazuh + Elastic/OpenSearch, Grafana Loki |
| Virus upload | ClamAV |

---

## 6. TUÂN THỦ & PHÁP LÝ (Việt Nam)

- Luật An toàn thông tin mạng 2015; Luật An ninh mạng 2018 (và văn bản hướng dẫn); Nghị định 85/2016/NĐ-CP về bảo đảm an toàn hệ thống thông tin theo cấp độ; TCVN 11930:2017.
- Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân: cần thông báo xử lý dữ liệu, giới hạn mục đích, bảo mật, thông báo vi phạm; áp dụng cho fingerprint/log chứa định danh.
- Đề nghị đơn vị chủ quản **xác định cấp độ an toàn hệ thống thông tin** và lập hồ sơ đề xuất cấp độ; yêu cầu về lưu trữ dữ liệu/vị trí máy chủ theo quy định hiện hành cần được pháp chế/đơn vị chuyên trách xác nhận trước khi chọn nhà cung cấp cloud.

---

## 7. LỘ TRÌNH THỰC HIỆN (8 tuần + vận hành)

| Giai đoạn | Thời gian | Hạng mục chính |
| :--- | :--- | :--- |
| **0. Khảo sát nền** | Tuần 0 | Kiểm kê tài sản (subdomain, API, DB), threat model (STRIDE), đo baseline (SSL Labs, securityheaders.com, ZAP scan), chốt phạm vi và ngân sách công cụ |
| **1. Edge & Headers** | Tuần 1–2 | CDN/WAF/DDoS, ẩn IP origin, DNSSEC/CAA, TLS, HSTS, Headers, CSP (Report-Only), Cloudflare Access cho khu vực quản trị, `security.txt` |
| **2. Identity & API** | Tuần 3–5 | IdP/OIDC/PKCE, JWT + Refresh rotation, MFA/Passkey, RBAC/ABAC, Rate limit Redis, schema validation, CORS/CSRF, upload an toàn, Turnstile, honeypot, chống scraping |
| **3. Runtime, Data & Giám sát** | Tuần 6–7 | Hardening container/OS, secret manager, RASP, mã hóa/Argon2id, masking, SIEM, cảnh báo, auto-response, dashboard An ninh, backup bất biến |
| **4. Kiểm thử & Nghiệm thu** | Tuần 8 | VA + Pentest độc lập, khắc phục, diễn tập IR, bàn giao tài liệu và runbook, bật CSP chế độ chặn |
| **5. Vận hành** | Liên tục | Quét hằng tuần, pentest hằng năm, rà soát rule WAF hằng tháng, cập nhật bản vá, diễn tập IR 2 lần/năm |

---

## 8. SẢN PHẨM BÀN GIAO (DELIVERABLES)

1. Mã nguồn + cấu hình bảo mật trong Git (IaC, WAF rule, header, CSP, rate-limit policy).
2. Sơ đồ kiến trúc bảo mật, threat model, ma trận phân quyền.
3. Báo cáo VA/Pentest (trước và sau khắc phục), báo cáo SonarQube/ZAP/Trivy.
4. Runbook vận hành, IR Playbook, quy trình sao lưu/khôi phục, quy trình gỡ chặn.
5. Dashboard giám sát và danh sách cảnh báo.
6. Tài liệu hướng dẫn quản trị và đào tạo cho cán bộ quản trị.

---

## 9. TIÊU CHÍ NGHIỆM THU

| STT | Hạng mục | Tiêu chuẩn nghiệm thu | Phương pháp |
| :--- | :--- | :--- | :--- |
| 1 | Lỗ hổng ứng dụng | **0 lỗ hổng Critical/High** (OWASP Top 10, API Top 10); Medium có kế hoạch xử lý | SonarQube, Semgrep, OWASP ZAP, Burp Suite |
| 2 | Pentest độc lập | Vượt qua kịch bản black-box/grey-box; không chiếm được quyền quản trị, không rò rỉ dữ liệu | Đơn vị bảo mật độc lập / Red Team |
| 3 | Chống bot & tự động hóa | Chặn hoặc challenge **≥ 99%** request tự động (curl, Postman, Python, Selenium/Puppeteer/Playwright headless mặc định) tới API/khu vực bảo vệ khi không có token/phiên hợp lệ; tỷ lệ chặn nhầm người dùng thật **≤ 0,5%** | Bộ test tự động + profiling thiết bị |
| 4 | Hiệu năng khi bị tấn công | p95 độ trễ **< 200 ms** (nội dung cache tại edge) khi mô phỏng DDoS L7 theo kịch bản thỏa thuận; hệ thống không gián đoạn | JMeter, k6, Locust (theo giấy phép của nhà cung cấp) |
| 5 | Cấu hình TLS/Headers | SSL Labs **A+**; securityheaders.com **A+**; CSP không `unsafe-inline/unsafe-eval` | SSL Labs, Mozilla Observatory |
| 6 | Xác thực | MFA bắt buộc cho quản trị; refresh-token reuse bị phát hiện và thu hồi; khóa tài khoản đúng ngưỡng | Test chức năng + kịch bản tấn công |
| 7 | Giám sát & phản ứng | Phát hiện brute force/scan trong **< 1 phút**; cảnh báo tới kênh trong **< 2 phút**; auto-block có hiệu lực **< 1 phút**; log bất biến | Diễn tập mô phỏng |
| 8 | Dữ liệu | Mã hóa at-rest/in-transit đúng chuẩn; PII được mask trong log; khôi phục backup thành công trong RTO | Rà soát cấu hình + diễn tập khôi phục |
| 9 | Container/Hạ tầng | 100% container non-root, read-only FS; không có Critical/High trong image; DB không mở Internet | Trivy, kube-bench/Docker Bench, nmap |
| 10 | Chuỗi cung ứng | Không còn secret trong repo; SBOM đầy đủ; phụ thuộc không có lỗ hổng Critical | gitleaks, Syft/Grype |

---

## 10. RỦI RO & CÂU HỎI CẦN XÁC NHẬN VỚI ĐƠN VỊ CHỦ QUẢN / DEV

1. Hiện đang chạy trên hạ tầng nào (VPS/cloud/on-prem), nhà cung cấp CDN/WAF nào, ngân sách hằng tháng cho dịch vụ bảo mật?
2. Danh sách đầy đủ subdomain, API công khai/nội bộ, và đối tượng người dùng (cán bộ/người dân)?
3. Yêu cầu lưu trữ dữ liệu trong nước và cấp độ an toàn hệ thống đã được xác định chưa?
4. Có cần cho phép đối tác/hệ thống bên ngoài gọi API (khi đó dùng API key + ký HMAC + allowlist IP)?
5. Rủi ro chặn nhầm: người dân dùng mạng di động (IP dùng chung), thiết bị cũ không hỗ trợ TLS 1.3. Cần chốt chính sách tương thích.
6. Đơn vị thực hiện pentest độc lập và ngân sách.
7. Tính vận hành: ai trực cảnh báo ngoài giờ, SLA xử lý theo mức độ sự cố?

---

## 11. GHI CHÚ CHO LẬP TRÌNH VIÊN

- Triển khai theo nguyên tắc **"quan sát trước, chặn sau"** cho WAF/CSP/bot-rule (Report-Only/Log-only → tinh chỉnh → Block).
- Mọi chỉ tiêu P0 phải hoàn thành trước go-live; P1 theo lộ trình; P2 đưa vào backlog.
- Mỗi hạng mục cần có: tài liệu cấu hình, bằng chứng kiểm thử, và cách khôi phục (rollback) trong trường hợp chặn nhầm.
- Không dùng giải pháp "tự chế" cho mật mã, xác thực, quản lý phiên; ưu tiên thư viện/dịch vụ chuẩn đã được kiểm chứng.
