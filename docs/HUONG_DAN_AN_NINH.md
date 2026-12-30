# Hướng dẫn an ninh Núi Cấm 3D (vận hành, cấu hình, chặn nhầm, quay lui)

> Bàn giao của phase SEC4 (16/11/2026). Đọc cùng: `docs/UNG_PHO_SU_CO.md` (sổ tay ứng phó sự cố - MON-07),
> `docs/BAO_MAT_SPEC_SEC_V2.md` (ma trận SPEC-SEC-2026-V2 + tầng biên), `docs/HUONG_DAN_STUDIO_C3.md` (dựng studio + Access).
> Mọi lệnh `wrangler` chạy với tài khoản Cloudflare TsuDEV: `set -a; . ~/.config/tsudev/cloudflare.env; set +a` trước.

## 1. Bức tranh tổng thể

| Lớp | Ở đâu | Ai đổi |
| --- | --- | --- |
| Biên (DNSSEC, CAA, TLS, luật WAF `nuicam3d`) | Cloudflare dashboard, zone `tsudev.com` dùng chung | Chủ project (mục 4 `BAO_MAT_SPEC_SEC_V2.md`) |
| Tiêu đề HTTP, CSP nonce | `public/_headers`, `studio-pages/_headers`, `functions/_middleware.js` | Mã nguồn (PR) |
| Chặn IP / quốc gia / mã thiết bị, ngưỡng, cảnh báo | D1 `ban-do-3d` qua studio An ninh | Vai trò An ninh (chặn / ngưỡng) |
| Đăng nhập studio | Cloudflare Access (OTP / Google) + vai trò D1 | Chủ project (Access), Quản trị (vai trò) |
| Nhật ký kiểm toán + niêm phong | D1 `kiem_toan` + `niem_kiem_toan`, bản sao R2 `kiem-toan/` | Chỉ thêm - không ai sửa được |
| Sao lưu | R2 `ban-do-3d-tep/sao-luu/` mỗi ngày + D1 Time Travel | Tự động; khôi phục: Quản trị + chủ project |
| Sẵn sàng | Cron (lượt SEC4, 30 phút) -> D1 `san_sang` -> studio An ninh > Sẵn sàng | Tự động |

Bí mật Worker `ban-do-3d-api` (`npx wrangler secret put <TÊN>` trong `workers/api`): `PHIEN_KHOA` (dùng CHUNG với `workers/phong`),
`MA_TB_KHOA` (mã thiết bị; vắng thì dùng `PHIEN_KHOA`), `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `STUDIO_CHU`, `TELEGRAM_BOT_TOKEN`,
`TELEGRAM_CHAT_ID`; tùy chọn `CF_WAF_TOKEN`, `CF_TAI_KHOAN`, `CF_DS_IP`. Thiếu `ACCESS_*` -> mọi tuyến studio trả 503 (đóng khi lỗi).

## 2. Việc hằng ngày / hằng tuần của người trực

1. **Banner đỏ / toast "giữ" trên studio hoặc tin Telegram** -> mở An ninh, đọc cảnh báo, bấm "Xác nhận" (ghi tên người xác nhận - tắt
   cho mọi người). Loại cảnh báo: vượt ngưỡng (4 mức), đăng nhập studio từ quốc gia mới, thay đổi cấu hình nhạy cảm, **mất sẵn sàng /
   phục hồi** (SEC4), **mất toàn vẹn kiểm toán** (SEC4 - luôn coi là sự cố mức 1, xem sổ tay).
2. **Biểu đồ sự kiện**: bấm một cột để lọc "Nhật ký an ninh" đúng mốc đó; "Chi tiết" ở từng dòng mở toàn bộ JSON. Kéo ngang để thu
   phóng, bấm đúp để về toàn khoảng. "Tải PNG" lưu ảnh biểu đồ (chỉ có số đếm - không dữ liệu cá nhân).
3. **Tải CSV** (nhật ký an ninh, kiểm toán, người chơi): hộp cảnh báo DỮ LIỆU CÁ NHÂN hiện trước. Tệp có IP (chỉ khi bạn là Quản trị),
   mã thiết bị, email cán bộ - chỉ lưu trên máy được bảo vệ, không gửi qua kênh công khai, xóa khi xong việc (NĐ 13/2023). Ô bắt đầu
   bằng `= + - @` được thêm dấu `'` để Excel không chạy công thức do kẻ xấu gài vào User-Agent / chi tiết.
4. **Hằng tuần**: An ninh > Kiểm toán > "Xác minh + đối chiếu bản sao R2" (máy chủ cũng tự xác minh lúc 03:15 giờ VN mỗi ngày, hỏng thì
   báo đỏ + Telegram). Ghi "đầu chuỗi" (`#<id> <băm 64 ký tự>`) vào sổ tay ngoài máy (giấy / ghi chú điện thoại) - mốc này giúp phát hiện
   cả trường hợp kẻ xấu viết lại toàn bộ chuỗi.
5. **Hằng tuần**: An ninh > Sẵn sàng. "Thiếu mẫu" > 8 / 24 giờ nghĩa là chính cron của Worker api không chạy đều.
6. **Hằng quý (DAT-04)**: Sao lưu > "Kiểm" một bản (diễn tập khôi phục không đụng dữ liệu thật - kết quả vào nhật ký kiểm toán) + diễn tập
   Time Travel (mục 6.3) trên CSDL thử. Ghi ngày diễn tập vào sổ tay.

## 3. Cấu hình

### 3.1 Ngưỡng cảnh báo + chặn tự động
- Studio > An ninh > Ngưỡng: số sự kiện / cửa sổ (phút) cho 4 mức, thời gian chờ báo lại, % tăng thì báo lại sớm, bật / tắt Telegram.
- Studio > An ninh > Chặn thiết bị > Chặn tự động: bậc 15 phút -> 1 giờ -> 1 tuần -> 1 tháng, ngưỡng request / lượt tải trang, hệ số IP
  (CGNAT), chữ ký URL bắt buộc. Worker áp dụng trong <= 60 giây.
- Mọi lần đổi vào kiểm toán + sinh cảnh báo "Thay đổi nhạy cảm".

### 3.2 Telegram, WAF
Xem `BAO_MAT_SPEC_SEC_V2.md` mục 4.7. Tin Telegram KHÔNG chứa IP / mã thiết bị.

### 3.3 Đăng nhập studio an toàn (IAM-04)

> **Trạng thái 22/11/2026** (phiên luồng B, làm + đo bằng API Cloudflare):
> - Bước 1 **XONG**: thêm phương thức đăng nhập **Google** (OIDC, IdP `ef6bba70`) bằng OAuth client của Google
>   Cloud do chủ project cấp (redirect URI `https://purple-cake-8f2a.cloudflareaccess.com/cdn-cgi/access/callback`,
>   client id / secret nằm ở `~/.config/tsudev/google-oidc.env`, NGOÀI repo). Ứng dụng studio nay có
>   `allowed_idps` = [Email OTP, Google] và `auto_redirect_to_identity` = **false** - trang đăng nhập hiện CẢ HAI
>   lựa chọn. Cố ý GIỮ Email OTP: nếu Google lỗi cấu hình thì vẫn không ai bị khoá ngoài studio.
> - Bước 3 (chính sách `include` = ĐÚNG MỘT email chủ project, không "mọi @gmail.com") và bước 4 (session 8 giờ)
>   **đã đúng sẵn**; destinations đã gồm `studio-nuicam3d.tsumind.com` + Pages project mới. Đối chiếu trước / sau
>   khi sửa: `aud`, 6 destinations, cookie `strict`, session 8h, chính sách đều KHÔNG đổi (quan trọng - Worker
>   kiểm JWT Access theo `aud`).
> - **CÒN LẠI, chỉ chủ thiết bị làm được**: bước 2 - passkey trên tài khoản Google (`myaccount.google.com` >
>   Bảo mật > Khoá truy cập) + xác minh 2 bước, và passkey cho tài khoản Cloudflare (My Profile >
>   Authentication). Chưa có passkey thì Google chỉ mạnh bằng mật khẩu Google, chưa đạt "chống lừa đảo" IAM-04.
> - Token Cloudflare dùng cho việc này cần quyền `Access: Organizations, Identity Providers, and Groups: Edit`
>   + `Access: Apps and Policies: Edit`; token hạ tầng thường (`cloudflare.env`) CHỈ đọc được Access
>   (`auth.forbidden 1010` khi ghi). Xong việc nên THU HỒI token phạm vi Access.
Studio đứng sau Cloudflare Access (Zero Trust > Access > Applications > ứng dụng studio). Mục tiêu: mọi tài khoản Quản trị / An ninh
đăng nhập bằng yếu tố chống lừa đảo (passkey / khóa bảo mật), không dùng SMS.

1. **Phương thức đăng nhập** (Zero Trust > Settings > Authentication > Login methods): thêm **Google** (OIDC). Giữ "One-time PIN" chỉ
   làm đường dự phòng cho chủ project (hoặc tắt hẳn khi mọi người đã dùng Google).
2. **Tài khoản Google của từng cán bộ**: myaccount.google.com > Bảo mật > **Khóa truy cập (passkey)** - tạo passkey trên điện thoại /
   máy tính; bật **Xác minh 2 bước** với ứng dụng xác thực hoặc khóa bảo mật; GỠ số điện thoại khỏi phương thức 2 bước nếu đã có passkey.
   Google Workspace: bắt buộc 2SV ở Admin console > Security > 2-Step Verification ("Only security key" cho quản trị).
3. **Chính sách Access của ứng dụng studio**: Include = danh sách email cán bộ (không dùng "mọi email @gmail.com"); nếu dùng Workspace,
   thêm Require "Login Methods: Google". Nếu tài khoản Zero Trust có mục "Independent MFA" / "Require MFA" thì bật cho ứng dụng này.
4. **Thời hạn phiên** (Application > Settings > Session Duration): **8 giờ** cho studio. Thao tác nguy hiểm (chặn quốc gia / vĩnh
   viễn / mạng rộng, sửa danh sách cho phép) đã đòi phiên Access mới <= 5 phút ở máy chủ (SEC3) - nút "Đăng nhập lại" hiện khi cần.
5. **Thu hồi ngay** một người: Zero Trust > My Team > Users > chọn người > Revoke session, rồi studio > Tài khoản: gỡ vai trò.
6. Tài khoản Cloudflare + Spaceship đã bật 2 bước (13/11/2026). Thêm passkey cho tài khoản Cloudflare: My Profile > Authentication.

### 3.4 Bucket Lock R2 (bất biến cho sao lưu + niêm phong - DAT-04 / MON-02)

> **ĐÃ BẬT 22/11/2026** (phiên luồng B, sau khi deploy SEC4-sua). Đo lại bất cứ lúc nào:
> `set -a; . ~/.config/tsudev/cloudflare.env; set +a; npx wrangler r2 bucket lock list ban-do-3d-tep`
> -> phải thấy `kiem-toan` (prefix `kiem-toan/`, after 365 days, enabled) và `sao-luu` (prefix `sao-luu/`,
> after 35 days, enabled). Đã kiểm trước khi bật: `workers/api/src/sao-luu.ts` bọc `kho.delete()` trong
> try/catch nên cron giữ 30 bản bỏ qua êm khi bản cũ còn trong hạn khoá, không làm đứt chuỗi cron.
Dashboard > R2 > `ban-do-3d-tep` > Settings > **Bucket lock rules** > Add rule (hoặc `npx wrangler r2 bucket lock --help`):
- Quy tắc `kiem-toan`: prefix `kiem-toan/`, giữ **365 ngày** (bằng hạn giữ kiểm toán - sau đó cron xóa dữ liệu cá nhân được).
- Quy tắc `sao-luu`: prefix `sao-luu/`, giữ **35 ngày** (cron giữ 30 bản mới nhất; bản còn trong hạn khóa thì cron bỏ qua lượt xóa).
Khi đã bật, KHÔNG ai (kể cả token của Worker, kể cả quản trị Cloudflare bị lộ mật khẩu) sửa / xóa được đối tượng trong hạn. Bấm
"Sao lưu ngay" tạo tệp mới `sao-luu/<ngày>-<giờphút>.json` nên không đụng khóa của bản hằng ngày.

### 3.5 Giám sát ngoài (khuyên dùng, 0 đồng)
Cron SEC4 tự kiểm sẵn sàng nhưng KHÔNG thể báo khi chính Worker api chết. Thêm một máy giám sát ngoài miễn phí (vd. gói free của một
dịch vụ uptime) gọi `GET https://nuicam3d.tsumind.com/api/suc-khoe` mỗi 5 phút, báo về email / Telegram khi khác 200. Tuyến này chỉ
đọc, không dữ liệu, không bị chấm "khách lạ".

> **PHẢI đặt phương thức GET, KHÔNG dùng HEAD** (đo 22/11/2026 trên production): `GET` trả 200 +
> `{"status":"success","data":{"ok":true,...}}`, còn `HEAD` và `POST` đều trả **403** (tuyến chỉ nhận GET,
> và lớp chấm khách lạ chặn phương thức ghi). Nhiều dịch vụ uptime mặc định dùng HEAD - để nguyên sẽ báo
> "sập" liên tục dù máy chủ tốt. Trước đó (đến 22/11/2026) chính `GET` cũng trả 404 vì Pages Function chưa
> chuyển tiếp `suc-khoe` - xem mục SEC4-sua2 trong `AGENTS_LOG.md`.

## 4. Chặn nhầm - cách gỡ

| Người dùng báo | Làm gì |
| --- | --- |
| Trang "Truy cập bị chặn" có mã thiết bị `#XXXX-XXXX` | Studio > An ninh > Chặn thiết bị > Tra mã -> "Mở chặn" + lý do |
| Trang chặn theo IP / quốc gia | An ninh > Chặn IP: tìm IP -> Hủy chặn (bắt buộc lý do - hủy MỀM, dòng còn lại để đối chiếu) |
| Cả một nhà mạng / văn phòng bị chặn tự động | Hủy chặn + thêm dải đó vào **Danh sách cho phép** (không bao giờ bị chặn, kể cả tự động) |
| Cán bộ studio bị chặn | Tuyến studio không qua bộ chặn IP. Nếu Access từ chối: Zero Trust > Access > Logs xem lý do |
| Chặn nhầm vì ngưỡng quá thấp | An ninh > Chặn tự động: tăng ngưỡng / hệ số IP, hoặc tạm tắt "Bật chặn tự động" (vẫn ghi vi phạm) |

Hiệu lực <= 5 giây ở mọi isolate (`phien_ban_chan`). Đã đẩy lên WAF (tùy chọn) thì "Đồng bộ ngay" để gỡ ở biên.

## 5. Quay lui (rollback)

| Thứ cần lùi | Cách |
| --- | --- |
| Trang trò chơi / studio (Pages) | Dashboard > Workers & Pages > project (`DU_AN_DANG_PHUC_VU` trong `src/loi/ten-mien.ts`) > Deployments > bản trước > "Rollback" |
| Worker api / phòng | `cd workers/api && npx wrangler deployments list` rồi `npx wrangler rollback <id>` (phòng: `workers/phong`, lùi phòng SAU api) |
| Migration D1 | Không có "down" - migration bất biến. Lùi DỮ LIỆU bằng Time Travel (mục 6.3); lùi LƯỢC ĐỒ bằng migration mới |
| Ngưỡng / cấu hình chặn sai | Studio: nút "Mặc định" ở từng khối, hoặc nhập lại giá trị "trước" trong kiểm toán |
| Một gói thế giới xuất bản sai | Studio > Thế giới > lịch sử > "Dùng lại bản này" |

Worker mới cần migration mới: áp migration TRƯỚC (`npx wrangler d1 migrations apply ban-do-3d --remote`), deploy `workers/phong` TRƯỚC
`workers/api`. Worker cũ chạy trên lược đồ mới vẫn được (mọi bảng mới đều được đọc kiểu "thiếu bảng thì bỏ qua").

## 6. Sao lưu và khôi phục (DAT-04)

### 6.1 Ba lớp
1. **D1 Time Travel** (Cloudflare, có sẵn, gói Free giữ 7 ngày): khôi phục cả CSDL về bất kỳ phút nào trong 7 ngày - RPO ~ 1 phút.
2. **Bản JSON hằng ngày** ở R2 `sao-luu/<ngày>.json` (giữ 30 bản, mã băm SHA-256 ghi ở D1 `sao_luu_bam`, Bucket Lock 35 ngày): nội
   dung trò chơi, gói thế giới, thư viện, vai trò studio. RPO 24 giờ.
3. **Bản tải về máy** (Sao lưu > Tải về / Tải tệp sao lưu) - bản ngoại tuyến thứ ba, nên giữ một bản mới nhất mỗi tháng trên ổ ngoài.
Niêm phong kiểm toán ở R2 `kiem-toan/` (một tệp / niêm) là bản sao bất biến của nhật ký kiểm toán.

### 6.2 Kiểm bản sao lưu (diễn tập không đụng dữ liệu thật)
Studio > Sao lưu > "Kiểm" ở một bản: máy chủ đọc lại tệp từ R2, băm lại và so với mã băm lúc ghi, phân tích JSON, đếm từng phần (địa danh,
đơn vị, vai trò...), báo lỗi nếu thiếu phần / gói thế giới hỏng / không có vai trò Quản trị. "Mã băm KHÁC lúc ghi" = tệp bị sửa sau khi
sao lưu -> sự cố mức 1.

### 6.3 Khôi phục bằng Time Travel (cả CSDL)
```bash
cd workers/api
npx wrangler d1 time-travel info ban-do-3d                                   # mốc hiện tại (bookmark)
npx wrangler d1 time-travel info ban-do-3d --timestamp=2026-11-16T03:00:00Z  # mốc tại một thời điểm (UTC)
# GHI LẠI bookmark hiện tại TRƯỚC khi khôi phục (để quay lại nếu chọn nhầm mốc)
npx wrangler d1 time-travel restore ban-do-3d --timestamp=2026-11-16T03:00:00Z
```
Khôi phục ghi đè TOÀN BỘ CSDL (kể cả kiểm toán / sự kiện sau mốc đó) - bản sao kiểm toán ở R2 vẫn còn. Diễn tập: làm trên một D1 thử
(`npx wrangler d1 create ban-do-3d-thu`, nạp `npx wrangler d1 export ban-do-3d --remote --output thu.sql` rồi `d1 execute ... --file`),
không diễn tập trên CSDL thật.

### 6.4 Khôi phục từ bản JSON (khi Time Travel đã quá 7 ngày)
Studio > Sao lưu: "Khôi phục từ tệp sao lưu" (địa danh, đơn vị, câu nói) + "Xuất bản lại gói thế giới từ tệp sao lưu". Vai trò studio /
tài sản / NPC: theo `docs/HUONG_DAN_STUDIO_DOT_9.md`. Mục tiêu RTO <= 4 giờ.

## 7. Niêm phong kiểm toán (MON-02) - cách hoạt động
- Mỗi 30 phút (lượt phút 15 / 45 của cron `*/15` - gói Free chỉ có 5 cron / tài khoản nên không thêm cron riêng), các dòng `kiem_toan` mới được gom thành một **niêm**: băm SHA-256 nối tiếp từng dòng, bắt đầu từ băm của
  niêm trước. Niêm ghi vào D1 `niem_kiem_toan` (chỉ thêm) và một tệp R2 `kiem-toan/<id>.json` (bất biến khi bật Bucket Lock).
- "Xác minh toàn vẹn" băm lại mọi dòng: **sửa** (băm lệch), **xóa** trước hạn 365 ngày, **chen** dòng lạ, **cắt chuỗi**; "đối chiếu bản
  sao R2" phát hiện cả trường hợp kẻ có quyền D1 viết lại toàn bộ chuỗi trong D1.
- Dòng quá 365 ngày bị cron dọn hợp lệ (dữ liệu cá nhân) - niêm của chúng hiện "hết hạn", không tính là hỏng.

## 8. Sẵn sàng (MON-06)
Ba mục tiêu mỗi 30 phút: trang (`/manifest.webmanifest`), API (`/api/suc-khoe` qua Pages Function -> Worker -> D1), phòng (Worker phòng).
Chậm > 4 giây = "Chậm"; trang / API khác 2xx hoặc phòng >= 500 / không kết nối = "Hỏng". Hai lần hỏng liền -> cảnh báo đỏ + Telegram;
tốt lại -> "Phục hồi". Mẫu giữ 35 ngày. Việc dọn dẹp + vét cảnh báo / đồng bộ WAF chạy ở lượt phút 0 / 30 (cũng 30 phút / lần); cảnh báo do sự kiện vẫn gửi ngay.
