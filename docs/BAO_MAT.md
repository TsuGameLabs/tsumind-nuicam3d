# Bảo mật trò chơi 3D xã Núi Cấm - mô hình đe doạ, ứng phó sự cố, việc tự bật ở Cloudflare

Kế hoạch B3 (23/10/2026). Bảng kiểm OWASP chi tiết từng tuyến máy chủ: `docs/bao-mat-may-chu.md`. Kế hoạch:
`docs/ke-hoach/KE_HOACH_BAO_MAT_GIAM_SAT_STUDIO_23_10.md` (B1 thủy vân, B2 chống sao chép + DevTools, B3 khách lạ + chặn IP).

## 1. Mô hình đe doạ (thu gọn)

Không có bảo vệ tuyệt đối cho thứ chạy trên máy người chơi. Mục tiêu: TỐN CÔNG, DỄ PHÁT HIỆN, DỄ TRUY VẾT.

| Đe doạ | Lớp chặn / làm chậm | Dấu vết để lại |
|---|---|---|
| Sao chép ảnh / chữ / mô hình qua trình duyệt | B2: chặn chuột phải, bôi đen, kéo ảnh, Ctrl+S/U/P; `@media print`; làm rối chunk nạp trễ | `tin_hieu` loại `devtools` |
| Mở DevTools đọc / sửa trạng thái | B2: phát hiện ước đoán -> màn đen (công tắc ở studio) | `tin_hieu` + thủy vân Tự động |
| Quay / chụp màn hình rồi phát tán | B1: thủy vân VẼ SẴN + mã truy vết 8 ký tự gắn phiên | `truy_vet` (IP, thiết bị, trình duyệt - 90 ngày) |
| Phần mềm / terminal (curl, python, Go, Postman...) gọi API | B3: `src/loi/khach-la.ts` chấm điểm; tuyến GHI -> 403 `KHACH-LA`; tuyến ĐỌC vẫn trả | `su_kien_an_ninh` + thủy vân Tự động cho IP / thiết bị đó |
| Bơm sự kiện / điểm, spam tố cáo | Giới hạn tần suất theo IP băm + thiết bị (G2) -> 429 | `su_kien_an_ninh` loại `tan-suat` |
| Kết nối phòng chơi bằng kịch bản | Origin + vé AES-GCM (G3) + B3 chấm điểm UA | `su_kien_an_ninh` loại `phong-*` |
| Một IP / mạng / quốc gia quấy phá | B3: bảng `chan_ip` (studio thẻ Bảo mật) -> 403 mọi tuyến, phòng đóng 4003, trang hiện "Kết nối bị chặn" + mã `CB-n` | `su_kien_an_ninh` loại `ip-bi-chan` |
| Trang lạ nhúng / đọc tài nguyên | CSP `frame-ancestors`, `X-Frame-Options`, COOP `same-origin`, CORP `same-site` ở `/models` + `/data` | - |
| Người chơi quấy phá trong phòng / nhiều thiết bị cùng IP | Q1: studio thẻ Người chơi - ai đang chơi (Worker phòng qua Service Binding RPC `NoiBo`), lọc cùng IP / tố cáo / nghi DevTools; sửa tên, khoá có hạn, đá khỏi phòng (đóng 4009), xoá mềm, hàng loạt, CSV | `truy_cap` (IP 90 ngày rồi chỉ giữ băm, dòng 365 ngày) + `nhat_ky` (cả lượt XEM chi tiết) |
| Chiếm phiên studio | Cloudflare Access + JWT kiểm ở Worker + vai trò D1; studio KHÔNG bị chặn IP (tránh tự khoá) | `nhat_ky` |

Giới hạn đã biết:
- Kẻ giả ĐỦ header như trình duyệt (UA Chrome + Origin + Sec-Fetch + Accept-Language) qua được lớp chấm điểm - lớp này chặn công cụ
  "ngây thơ". Chặn tiếp bằng giới hạn tần suất + chặn IP thủ công.
- Một IP thường là NAT chung (trường học, quán net, nhà mạng di động CGNAT): chặn có hạn (mặc định 24 h), xem số thiết bị dùng chung
  IP ở hộp xác nhận trước khi chặn. Không chặn được cả `VN`, không chặn mạng rộng hơn IPv4 /8 / IPv6 /16.
- Chặn ở Worker chỉ chặn API + phòng chơi: tệp tĩnh (HTML / JS / mô hình) vẫn tải được từ Pages. Muốn chặn hẳn ở biên: quy tắc WAF
  (mục 3).

## 2. Chấm điểm khách lạ (B3)

Pages Function `functions/api/[[path]].js` chuyển header chẩn đoán + `x-khach: 1` tới Worker ở MỌI tuyến. Worker không mở workers.dev,
nên header này không giả được từ ngoài. Điểm (`chamDiemKhach`):

| Dấu hiệu | Điểm |
|---|---|
| UA trống / UA công cụ dòng lệnh, thư viện HTTP, máy quét | 3 |
| UA trình duyệt tự động (HeadlessChrome, Puppeteer, Playwright, Selenium) | 2 |
| Tuyến ghi thiếu `Origin` | 2 |
| Tuyến ghi có `Sec-Fetch-Site` khác `same-origin` (phòng chơi: bỏ qua) | 2 |
| Điểm bot Cloudflare < 30 (chỉ gói có Bot Management) | 2 |
| Thiếu cả `Sec-Fetch-Site` lẫn `Sec-Fetch-Mode` (Safari < 16.4 cũng thiếu) | 1 |
| Thiếu `Accept-Language` | 1 |

`>= 3` khách lạ (tuyến ghi 403), `2` nghi (ghi sự kiện), còn lại sạch. Sự kiện chống lặp 10 phút / (loại, IP, thiết bị, tuyến) / isolate.
Thiết bị hoặc IP có sự kiện mức `nghi` / `khach-la` / `chan` 7 ngày qua -> `/api/truy-vet` trả `tuDong: true` -> thủy vân chế độ Tự động hiện.

## 3. Ứng phó sự cố

1. **Phát hiện**: studio thẻ Bảo mật / Giám sát; `su_kien_an_ninh` (Q2 thêm thẻ "An ninh" có biểu đồ + ngưỡng cảnh báo). Ảnh / video
   lan truyền: đọc dòng 3 thủy vân -> "Tra mã thủy vân" -> thiết bị, IP, trình duyệt.
2. **Khoanh vùng**: tra IP đó ở `truy_vet` / `su_kien_an_ninh` / thẻ Người chơi (ô tìm nhận IP - cả IP cũ qua bản băm; lọc "Dùng chung IP"). Một thiết bị -> khoá có hạn (Giám sát). Một IP /
   mạng -> studio "Chặn IP / quốc gia" (hiệu lực <= 60 s ở mọi isolate).
3. **Dồn dập (DDoS / quét hàng loạt)**: Cloudflare dashboard -> Security -> WAF -> Custom rules -> chặn / Managed Challenge theo IP, ASN,
   quốc gia (gói miễn phí có 5 quy tắc) - chặn ở BIÊN, trước cả Pages; bật "Under Attack Mode" tạm thời nếu cần.
4. **Lộ bí mật** (`PHIEN_KHOA`, Google client secret): `wrangler secret put` khoá mới ở CẢ HAI Worker (`workers/api`, `workers/phong`) -
   mọi cookie / vé / mã tố cáo cũ mất hiệu lực (người chơi thành khách mới, không mất gì quan trọng).
5. **Khôi phục dữ liệu**: R2 `ban-do-3d-tep` có bản sao lưu D1 hằng ngày (giữ 30 bản) - studio thẻ Sao lưu.
6. **Sau sự cố**: ghi `docs/BAY_DA_GAP.md` (bẫy + cách tránh), gỡ quy tắc chặn tạm.

## 4. Việc người dùng tự bật ở dashboard Cloudflare (gói miễn phí, 0 đồng)

| Mục | Ở đâu | Ghi chú |
|---|---|---|
| Bot Fight Mode | Security -> Bots | Thách thức bot đã biết ở biên. Kèm "JavaScript Detections" chèn `<script>` nội tuyến vào HTML - CSP `script-src 'self'` CHẶN nó (1 lỗi console mỗi trang, trang vẫn chạy - BAY_DA_GAP "CF CHALLENGE INLINE"). KHÔNG nới CSP. Muốn hết lỗi console: tắt riêng "JavaScript Detections" (Bot Fight Mode vẫn chạy). Nonce / hash không khả thi: trang là tệp tĩnh, nội dung script của Cloudflare đổi theo phiên. |
| WAF Managed Rules (Free Managed Ruleset) | Security -> WAF -> Managed rules | Bật mặc định ở gói miễn phí - kiểm còn bật. |
| WAF Custom rules | Security -> WAF -> Custom rules | 5 quy tắc miễn phí - dành cho sự cố (mục 3.3). |
| HSTS preload | SSL/TLS -> Edge Certificates -> HSTS | `_headers` đã gửi `max-age=31536000; includeSubDomains`. Preload (hstspreload.org) cần thêm `preload` + áp cho CẢ `xanuicam.vn` và mọi tên miền con - quyết định của chủ tên miền (ảnh hưởng hệ thống ubnd), KHÔNG tự thêm. |
| Always Use HTTPS, TLS tối thiểu 1.2 | SSL/TLS -> Edge Certificates | |
| Cloudflare Access cho studio | Zero Trust -> Access | Đã có (C3); rà danh sách email định kỳ. |

## 5. Tiêu đề bảo mật (B3)

- `Cross-Origin-Opener-Policy: same-origin` ở mọi trang trò chơi + studio (cửa sổ khác nguồn không giữ tham chiếu `window.opener`).
  `/nhung` trong iframe không bị ảnh hưởng (COOP chỉ áp cho cửa sổ cấp cao nhất).
- `Cross-Origin-Resource-Policy: same-site` ở `/models/*` (trò chơi + studio) và `/data/*` (trò chơi): trang ngoài `*.xanuicam.vn` không
  nhúng / đọc thẳng mô hình, địa hình. `same-site` để studio và trang chủ ubnd cùng tên miền vẫn dùng được.
- Studio `_headers` có đủ: CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, HSTS, noindex, COOP, CORP.

### 5.1 Nonce cho script Cloudflare chèn (23/10/2026, v0.21.1)
Bot Fight Mode (gói miễn phí, JavaScript Detections KHÔNG tắt được) chèn một `<script>` nội tuyến vào cuối mọi trang HTML ở tên miền
riêng (`/cdn-cgi/challenge-platform/scripts/jsd/main.js`). CSP `script-src 'self'` chặn nó -> lỗi console + Cloudflare mất tín hiệu
chấm bot. Cloudflare đọc nonce trong TIÊU ĐỀ CSP rồi gắn vào script họ chèn (không hỗ trợ nonce qua `<meta>`), nên
`functions/_middleware.js` (studio: `studio-pages/functions/_middleware.js`) thêm `'nonce-<128 bit>'` mới mỗi lượt tải vào `script-src`
(lõi `src/loi/csp-nonce.ts`). Không `unsafe-inline` / `unsafe-eval`. Function chỉ chạy ở `/api/*` + các trang HTML liệt kê trong
`public/_routes.json` / `studio-pages/_routes.json` - thêm trang HTML mới thì thêm vào đó.
