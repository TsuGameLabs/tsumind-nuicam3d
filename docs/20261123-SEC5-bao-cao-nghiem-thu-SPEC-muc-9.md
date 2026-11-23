# Báo cáo nghiệm thu SPEC-SEC-2026-V2 mục 9 (phase SEC5, 23/11/2026)

> MỘT nguồn trả lời câu "10 tiêu chí nghiệm thu của SPEC đạt tới đâu, đo bằng cách nào, trên hạ tầng 0 đồng".
> Ma trận từng ID yêu cầu (SPEC mục 3-4): [`BAO_MAT_SPEC_SEC_V2.md`](BAO_MAT_SPEC_SEC_V2.md). Kế hoạch:
> `docs/ke-hoach/KE_HOACH_NANG_CAP_11_11.md` mục 5 dòng **SEC5**. Quy trình ứng phó: `docs/UNG_PHO_SU_CO.md`.
>
> Nguyên tắc của báo cáo: chỉ ghi ĐO ĐƯỢC khi có lệnh / tệp / phép thử chạy lại được trên máy này. Tiêu chí nào cần dịch vụ trả phí,
> thiết bị đo riêng hoặc đơn vị kiểm định độc lập thì ghi rõ **ngoài phạm vi** - KHÔNG ghi "đạt" theo cảm tính.

## 1. Cách chạy lại toàn bộ phần tự động

```bash
npm run kiem-tra-phat-hanh     # gồm cổng chuỗi cung ứng (gitleaks ghim sha256 + osv-scanner + SBOM) ở bước cuối
npm run sast                   # Semgrep, luật tools/kiem-tra/semgrep-nuicam3d.yml (chạy tay, cần cài semgrep)
npm run dast [URL]             # ZAP baseline; mặc định máy dev, KHÔNG quét production (xem mục 4)
npx vitest run src/loi/__tests__/sec5-chuoi-cung-ung.test.ts src/loi/__tests__/sec5-tuyen-bay.test.ts
```

## 2. Bảng nghiệm thu (SPEC mục 9)

| STT | Hạng mục | Chuẩn của SPEC | Trạng thái 23/11/2026 | Đo bằng gì |
|---|---|---|---|---|
| 1 | Lỗ hổng ứng dụng | 0 Critical / High (OWASP Top 10, API Top 10) | **ĐO MỘT PHẦN.** Luật SAST riêng của repo (7 luật, mỗi luật là một bẫy đã gặp thật hoặc một P0 của SPEC) chạy được không mạng; Semgrep + ZAP CHƯA CÀI trên máy này nên cổng phát hành chỉ CẢNH BÁO. Không có SonarQube / Burp (trả phí). | `npm run sast`, `npm run dast`; `tools/kiem-tra/mau-nguy-hiem.mjs` + 160+ tệp vitest trong cổng phát hành |
| 2 | Pentest độc lập | Vượt kịch bản black-box / grey-box | **NGOÀI PHẠM VI** - cần đơn vị bảo mật độc lập (ngân sách 0 đồng). Thay bằng: bài thử tấn công tự viết (`tools/thu/dot-an-a.mjs` bắn 320 request vào workerd thật), phép thử chặn / leo bậc, tuyến bẫy. | `tools/thu/dot-an-a.mjs`, `sec5-tuyen-bay.test.ts` |
| 3 | Chống bot & tự động hóa | Chặn / challenge >= 99% request tự động tới khu vực bảo vệ; chặn nhầm người thật <= 0,5% | **ĐO MỘT PHẦN.** Đã có: chấm khách lạ theo UA / Sec-Fetch / Accept-Language (B3), chặn tuyến GHI của phần mềm, mã thiết bị + leo bậc (AN-A), chữ ký tuyến động (AN-B), tuyến bẫy (SEC5), điểm rủi ro webdriver / headless / không GPU. CHƯA có Turnstile (challenge) - cần site key của người dùng + nới CSP `challenges.cloudflare.com`. Tỷ lệ chặn nhầm CHƯA đo được: cần lưu lượng thật (không có dữ liệu người chơi để lấy mẫu). | `an-a-ma-thiet-bi.test.ts` (25 mục), `sec5-tuyen-bay.test.ts`, bảng An ninh của studio |
| 4 | Hiệu năng khi bị tấn công | p95 < 200 ms khi mô phỏng DDoS L7 | **NGOÀI PHẠM VI** - gói Cloudflare Free không cho chạy kịch bản tải cao vào chính mình (vi phạm điều khoản), không có giấy phép k6 / JMeter cloud. Thay bằng: tài nguyên tĩnh có mã băm phục vụ TỪ edge (không qua Function / Worker), bộ đếm chặn nằm trong isolate (không D1 mỗi request), ngân sách gói khởi động <= 300 kB gzip. | `tools/kiem-tra/ngan-sach.mjs`, thiết kế `chan-thiet-bi.ts` (`CuaSoTruot`) |
| 5 | Cấu hình TLS / Headers | SSL Labs A+, securityheaders A+, CSP không `unsafe-inline` / `unsafe-eval` | **ĐẠT phần đo được tại chỗ.** CSP không `unsafe-eval`, không `unsafe-inline` cho script (nonce từng lượt tải); HSTS / COOP / CORP / X-Frame-Options / Permissions-Policy khai ở `public/_headers`; TLS do Cloudflare quản (bản A+ mặc định, không sửa được ở gói free). Điểm SSL Labs / securityheaders là dịch vụ ngoài - người dùng chạy khi cần bản PDF. | `sec1-bien-tieu-de.test.ts` (đếm từng tiêu đề), `tools/kiem-tra/ve-sinh.mjs` |
| 6 | Xác thực | MFA bắt buộc cho quản trị; phát hiện dùng lại refresh token; khóa tài khoản đúng ngưỡng | **ĐẠT phần hạ tầng cho phép.** Studio sau Cloudflare Access (OTP email) + vai trò D1 + kiểm toán; thiếu biến Access -> tuyến `/api/studio/*` trả 503 (đóng khi lỗi). CÒN LẠI của người dùng: bật passkey / 2 bước cho tài khoản Google + Cloudflare (IAM-04) - agent không làm thay được. | `docs/HUONG_DAN_STUDIO_C3.md`, `workers/api/src/access.ts`, `an1-nen-tang-api.test.ts` |
| 7 | Giám sát & phản ứng | Phát hiện < 1 phút, cảnh báo < 2 phút, auto-block < 1 phút, log bất biến | **ĐẠT phần đo được.** Sự kiện an ninh đẩy trực tiếp sang trạm An ninh (SEC2, gom 2 giây); ngưỡng -> cảnh báo + Telegram (SEC3); auto-block hiệu lực ngay trong isolate ghi nhận và <= 30 giây ở isolate khác; nhật ký kiểm toán niêm phong theo chuỗi băm + sao lưu R2 (SEC4). Cron 15/45 phút là ràng buộc của gói free (5 cron / TÀI KHOẢN) nên các việc ĐỊNH KỲ (xác minh, sao lưu) không nhanh hơn 15 phút được. | `sec2-an-ninh-truc-tiep.test.ts`, `sec3-canh-bao-chan.test.ts`, `sec4-niem-phong-san-sang.test.ts` |
| 8 | Dữ liệu | Mã hóa at-rest / in-transit; PII mask trong log; khôi phục backup trong RTO | **ĐẠT phần hạ tầng cho phép.** D1 / R2 mã hóa at-rest bởi Cloudflare (không khai báo được tham số); mọi lượt là TLS; IP thô chỉ Quản trị thấy và cron xóa sau 90 ngày; sao lưu D1 -> R2 hằng ngày giữ 30 bản + mã băm + lượt KIỂM khôi phục. Diễn tập khôi phục đầy đủ (RTO <= 4 h) do người dùng chạy theo `docs/UNG_PHO_SU_CO.md`. | `workers/api/src/sao-luu.ts`, `niem-phong.ts`, bảng `sao_luu_bam` |
| 9 | Container / Hạ tầng | 100% container non-root, read-only FS, không Critical/High trong image, DB không mở Internet | **KHÔNG ÁP DỤNG** (serverless): không có container / VPS / SSH / cổng DB nào của mình. D1 chỉ gọi được qua Worker; Worker không mở `workers.dev`; Pages Function chỉ chuyển đúng danh sách tuyến. Phần "hardening OS" (INF-01/02/03/05) vì vậy không áp dụng - đã ghi trong ma trận. | `dot-4-c1.test.ts` (`workers_dev = false`), `functions/api/[[path]].js` (danh sách tuyến) |
| 10 | Chuỗi cung ứng | Không còn secret trong repo; SBOM đầy đủ; phụ thuộc không có lỗ hổng Critical | **ĐẠT phần tự động được, 1 việc cần cài công cụ.** gitleaks 8.30.1 ghim sha256 (binary + tarball, một nguồn `tools/kiem-tra/cong-cu.json`, trùng với CI) quét cây làm việc mỗi lượt cổng + toàn lịch sử ở CI + staged ở pre-commit: 0 phát hiện. SBOM CycloneDX 1.5 sinh từ lockfile vào `dist/sbom.cdx.json` (284 thành phần, 30 vào bản phát hành). `osv-scanner` CHƯA CÀI -> cổng chỉ cảnh báo. ĐO THAY bằng Dependabot của GitHub (đọc 24/11/2026, 28 cảnh báo mở): **0 cảnh báo nào thuộc phụ thuộc CHẠY THẬT** - cả 28 đều `scope: development` (vite, vitest, @vitest/mocker, tinypool, esbuild, sharp), tức không có gì trong bản gửi tới trình duyệt. Xem mục 3.1. | `npm run kiem-tra-phat-hanh` (bước `chuoi-cung-ung.mjs`), `sec5-chuoi-cung-ung.test.ts` |

## 3. Việc còn lại (cần người dùng)

### 3.1 Lỗ hổng phụ thuộc DEV (đọc Dependabot 24/11/2026) - KHÔNG chặn SEC5, cần một phase riêng

28 cảnh báo mở, **tất cả `scope: development`** (không có gì trong gói gửi tới người chơi), trong đó 4 Critical + 4 High:

| Gói | Mức | Khoảng bị ảnh hưởng | Bản vá | Ghi chú |
|---|---|---|---|---|
| `vitest` | Critical | `>= 2.0.0, < 2.1.9` | **2.1.9 - PATCH trong major 2** | sửa được mà không đổi major (đang dùng 2.1.8) |
| `vitest` | Critical | `< 3.2.6` | 3.2.6+ | **đổi MAJOR** (2 -> 3) |
| `tinypool` | Critical (x2) | `<= 2.1.0`, `< 2.1.2` | theo `vitest` | phụ thuộc gián tiếp của vitest |
| `sharp` | High (x3) | `< 0.35.0 / 0.35.4 / 0.35.5` | **0.35.5 - trong major 0.35** | chỉ cổng `the-chia-se.mjs` dùng |
| `vite` | High + 13 medium / low | `<= 6.4.3` | 6.4.4+ | **đổi MAJOR** (5 -> 6), kéo theo `vite.config` + plugin |
| `esbuild` | medium | `<= 0.24.2` | theo `vite` | phụ thuộc gián tiếp |

Vì sao SEC5 KHÔNG tự nâng: `package.json` / `package-lock.json` đang bị phiên khác (CT2m) claim, và nâng `vite` 5 -> 6 /
`vitest` 2 -> 3 là đổi MAJOR - phải chạy lại toàn bộ cổng + bài thử trình duyệt, không nhét vào một phase bảo mật được.
**Đề xuất**: một phase riêng nâng theo HAI bước - (1) an toàn ngay: `vitest@2.1.9` + `sharp@0.35.5` (xoá 2 Critical + 3 High,
không đổi major); (2) có kế hoạch: `vite` 6 + `vitest` 3/4.


| Việc | Vì sao agent không làm được | Hệ quả khi chưa làm |
|---|---|---|
| Cài `osv-scanner` (binary tĩnh, 0 đồng) | Tải từ Internet + đặt vào `~/.local/bin` | Tiêu chí 10 còn một nửa: chưa quét lỗ hổng phụ thuộc tự động TRÊN MÁY (Dependabot vẫn quét ở GitHub) |
| Quyết định nâng phụ thuộc dev theo mục 3.1 | Đổi MAJOR `vite` / `vitest` là quyết định của chủ project (rủi ro gãy build) | 4 Critical + 4 High mức DEV còn mở; không ảnh hưởng người chơi |
| Cài `semgrep` (pipx) và `OWASP ZAP` (bản tĩnh) | Cài phần mềm lên máy người dùng | Tiêu chí 1 chỉ còn phần vitest + luật riêng, không có SAST / DAST đầy đủ |
| Tạo site key Turnstile + nới CSP `challenges.cloudflare.com` | Khóa thuộc tài khoản Cloudflare của người dùng | Tiêu chí 3: chỉ CHẶN được, chưa CHALLENGE được (người dùng bị chặn nhầm không có đường tự mở) |
| Bật passkey / 2 bước cho Google + Cloudflare (IAM-04) | Thao tác trên tài khoản cá nhân | Tiêu chí 6: MFA của quản trị chưa cứng |
| Diễn tập khôi phục sao lưu (mỗi quý) | Phải xác nhận dữ liệu thật trước khi ghi đè | Tiêu chí 8: RTO chưa có số đo thật |

## 4. Đừng làm hỏng những điều sau (bẫy của phase này)

- **KHÔNG quét DAST vào production.** ZAP spider sinh hàng nghìn lượt -> chính bộ chặn tần suất / mã thiết bị của trò chơi chặn máy
  chạy quét và đốt hạn mức Worker của gói free. `npm run dast` tự từ chối gốc production; quét bản xem trước Pages hoặc máy dev.
- **KHÔNG thêm cron mới** cho việc quét định kỳ: gói free chỉ cho 5 cron trigger cho CẢ tài khoản và đã hết. Việc định kỳ mới chèn vào
  lượt cron 15/45 phút (`laLuotSec4` trong `workers/api/src/niem-phong.ts`).
- **Tuyến bẫy phải im lặng.** ĐO trên bản xem trước Pages 24/11/2026: đường TRANG không tồn tại (`/khong-co-gi-ca`) trả **200 kèm
  trang giới thiệu** - Pages không có `404.html` nên phục vụ `index.html` cho mọi đường lạ; đường bẫy `/wp-login.php`, `/admin`,
  `/phpinfo.php` trả ĐÚNG như vậy (200, cùng thân, cùng tiêu đề). Đường `/api/<bẫy>` trả `404 {"message":"Không tìm thấy."}` giống
  `/api/<đường lạ>`. Giữ nguyên tính chất đó: thêm thông báo / đổi mã trạng thái = chỉ cho máy quét biết nó đã bị ghi nhận.
- **ĐỪNG tự gọi đường bẫy từ mạng của mình sau khi deploy Worker.** Một lượt `curl https://<gốc trò chơi>/wp-login.php` không mang
  cookie mã thiết bị = một quy tắc `chan_ip` tự động 1 giờ cho CHÍNH IP đó (cả nhà / cả cơ quan dùng chung IP đó cũng bị). Muốn thử
  thì thử trên bản XEM TRƯỚC khi Worker chưa có mã bẫy, hoặc gỡ ngay ở studio > An ninh > Chặn IP (có lý do, vào kiểm toán).
- **Bẫy chỉ chạy khi Worker đã deploy.** Đo 24/11 trên bản xem trước: Pages đã có mã bẫy nhưng Worker production còn bản cũ (chưa có
  tuyến `/api/tuyen-bay`) nên lượt báo rơi vào 404 nội bộ và KHÔNG có ai bị chặn - đúng như thiết kế "lỗi thì cho qua".
- **Bẫy dạng trang phải có trong `public/_routes.json`.** Không có thì Pages trả tệp tĩnh 404 và Function không bao giờ chạy -> bẫy
  thành vô hiệu mà không ai biết. Phép thử `sec5-tuyen-bay` đối chiếu hai danh sách.
- **Nâng gitleaks = đổi BỐN chỗ** (phiên bản + sha tarball + sha binary trong `tools/kiem-tra/cong-cu.json`, và hai biến trong
  `.github/workflows/standards.yml`). Phép thử `sec5-chuoi-cung-ung` chặn khi hai nơi lệch nhau.
- **SBOM nằm trong `dist/` nên CÔNG KHAI.** Đã cân: gói trò chơi là mã chạy ở trình duyệt, phiên bản three.js / Rapier đọc được từ
  chính gói đó, nên SBOM không thêm thông tin nào đáng kể cho kẻ tấn công; đổi lại ai cũng đối chiếu CVE được. Muốn đổi chỗ thì sửa
  `DUONG_SBOM` trong `tools/kiem-tra/chuoi-cung-ung.mjs`.
