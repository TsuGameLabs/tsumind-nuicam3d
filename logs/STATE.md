# STATE.md - Trạng thái project

> **Phiên kế tiếp (phiếu toàn hệ 20261117-P2):** đọc `~/projects/logs/handover/20261117-P2_ke-hoach-phan-phoi-tin-cay-da-nen-tang.md` hàng 11 (`tsugamelabs`) ở mục 3
> + `.standards/docs/DISTRIBUTION_TRUST.md` (chuẩn v3.7.0) + `.standards/docs/VERSIONING.md` mục 2. Khuôn thẻ/tên tệp mới chỉ áp
> cho bản phát hành KẾ TIẾP, đọc mục 2.4 (updater đã cài) trước khi đổi.

> Agent đọc file này ở đầu mỗi phiên và cập nhật ở cuối mỗi phiên.
> Quy trình: `.standards/docs/AGENT_PROTOCOL.md`. Repo này điều phối NHIỀU MÁY bằng `./agents.sh` (khoá làn trên origin):
> hàng đợi phase = `docs/ke-hoach/KE_HOACH_NANG_CAP_11_11.md` mục 5-6, nhật ký chi tiết = `AGENTS_LOG.md` (AGENTS.md B.4).

## Hàng đợi task (làm từ trên xuống)

- [ ] App Android `app/` (0.94.1, không công bố nháp 0.94.0 vì chạy 4-10 khung/giây; số đo ở LO-0130 mục 7, `QUYET_DINH.md` 31/12/2026), còn lại: (1) khoá ký + khoá updater chủ dự án
  đã tạo, khoá công khai updater đã ghim vào `.github/workflows/android.yml` và vân tay `TSU_APK_CERT_SHA256` 01/01/2027; (2) đo trên điện thoại thật theo
  phiếu HD-TZZDR mục 2; (3) ký, đăng APK, trang `game.tsumind.com/nuicam3d/`; (4) khi APK tải được mới gỡ chơi trên web:
  `public/_redirects` chuyển 301 `/`, `/index.html`, `/tham-quan`, `/tham-quan.html`, `/nhung-choi` về `https://game.tsumind.com/nuicam3d/`; giữ
  `/nhung`, `/data/*`, `/models/*` và `/api/*` vì Studio và bản đồ nhúng còn dùng. Trang HTML hỏi mạng trước (`public/sw.js`) nên máy đã mở
  trò chơi cũng nhận chuyển hướng; (5) Environment `versions` và `kenh-phat-hanh.yml` đã có
  01/01/2027: sau khi APK tải được thì chạy tay workflow đó một lần để nâng bản kê.
- [ ] Nội dung 3D: Tượng Phật Di Lặc, khu Chùa Vạn Linh và ga cáp treo Lâm Viên đang lộ khối hộp trơn dựng từ mặt bằng nhà OpenStreetMap
  (`public/data/nha.json`), người chơi đi xuyên vào trong được. Dựng mô hình thật hoặc ẩn khối ở Studio (thấy khi chụp ảnh trang 31/12/2026).
- [ ] Việc có hạn sau khi nâng bộ quy ước 13.172.0 (27/12/2026):
  - XONG 30/12/2026: mã gói đổi thành `com.tsumind.nuicam3d` (#166); `agents.sh` lấy token Cloudflare từ kho (#165).
- [ ] MÁY KHÁC: phiếu `logs/handover/20261112-03_*.md` - đổi remote, chuyển thư mục sang `~/projects/tsugamelabs/tsudev-nuicam3d`,
  token tsudev, danh tính git.
- [ ] Phase kế của từng luồng: `./agents.sh tiep <A|B|C>` (luồng B: ST4, phiếu mở mới nhất của `agent-luong-b`).
- [ ] Theo dõi studio > An ninh > Báo cáo CSP vài ngày (Trusted Types Report-Only) trước khi tính bật chặn - KHÔNG bật khi chưa
  dọn hết vi phạm "Theo dõi".

## Đang thực hiện

| Task | Agent | Bắt đầu |
| --- | --- | --- |
| Xem `./agents.sh claims` (khoá làn trên origin) | | |

## Đã hoàn thành (mới nhất trên cùng)

- 01/01/2027 - Phiếu LO-0130 (đơ, lag, đứng máy), phần sửa mã: vòng lặp sống qua khung lỗi, nút "Mở lại", hạ mức khi thiếu bộ nhớ, biên dịch
  shader trước, bỏ 25 giây dò ranh giới lúc gieo cây (số đo máy LM). Phiếu còn MỞ: chưa đo trên điện thoại thật. Công cụ đo:
  `tools/thu/app-do.mjs`, thử độ bền: `tools/thu/app-ben.mjs`.
- 30/12/2026 - Chuyển gốc sang `tsumind.com` (HD-0007, PR #166, làn C: bản quyền, cấu hình deploy; rà độc lập: không chặn). Production đã lên
  từ `c1e97aa`: `ban-do-3d-phong` 1b0d5c01, `ban-do-3d-api` da22939d, trò chơi de87e520, studio 3db3a0d3. Bản để lùi: phòng 6af05f4f, api
  dbb2e3e8, trò chơi d67a3902. Đo trên web: các lệnh ghi API từ 403 thành 200/201; nhật ký phòng không còn `phong-nguon-la` với gốc mới.
  CHƯA đo được một lượt vào phòng trọn vẹn: trình duyệt headless bị lớp chống bot từ chối (`phong-khach-la`), cần thử bằng hai máy thật.

- 13/11/2026 - Luồng B phase ST6 (v0.64.0): studio NPC / câu hỏi / văn bản luật (`/noi-dung/npc|cau-hoi|luat|cho-duyet`) -
  trình soạn cây hội thoại (kiểm mồ côi / vòng không lối ra), tạo hình hồ sơ v2, Chơi thử NPC, CSV câu hỏi lên D1, quy trình duyệt
  ba luật cứng; xuất bản ghi vào gói nội dung (giữ `taiSan`). World Editor đặt / dời / xoay NPC (`/studio?npc=`). D1 0029 + Worker
  api đã lên production 13/11 (người dùng chạy; version c15b9b04). Phần trò chơi = ST6g (luồng A).
- 13/11/2026 - Luồng B phase ST9 (v0.63.0): studio "Tài sản & Nhiệm vụ" (`/tai-san`, `/san-pham`, `/nhiem-vu`, `/xuat-ban`) -
  vật phẩm (cố định / rơi ngẫu nhiên theo ngày, lịch), sản phẩm địa phương (OCOP, giá theo mục ST8), nhiệm vụ nhiều bước (thưởng
  điểm / XP / danh hiệu sẵn có); xuất bản ghi `taiSan` vào gói nội dung (`/api/noi-dung`). D1 0028 + Worker api đã lên production 13/11.
- 13/11/2026 - Luồng B phase ST8 (v0.62.0): studio "Giá dịch vụ" (`/dich-vu`) - mục dịch vụ theo lược đồ form, giá có ngày áp
  dụng + ghi chú thời điểm + lịch sử bất biến, hủy giá tương lai; "Nhân sự dịch vụ" (`/dich-vu/nhan-su`) cho NPC2; tuyến công
  khai `/api/gia-dich-vu` (cache 5 phút). D1 0027 + Worker api đã lên production 13/11.
- 13/11/2026 - Luồng B phase ST7 (v0.61.0): studio "Lược đồ & Danh mục" (`/luoc-do`) - lược đồ form có phiên bản, kéo thả
  bố cục, xem trước di trú, hoàn tác; danh mục dropdown có phiên bản; form động thay dropdown cứng (`/dia-danh`, `/don-vi`,
  World Editor). D1 0026 + Worker api ĐÃ LÊN production 13/11 (người dùng chạy; đo: gói công khai có `danhMuc`).
- 13/11/2026 - Luồng B phase SEC1 (v0.59.0): tiêu đề biên (HSTS preload, CORP mọi tệp, Permissions-Policy), báo cáo CSP +
  Trusted Types Report-Only lấy mẫu -> studio An ninh > Báo cáo CSP, `/.well-known/security.txt`, ma trận SPEC-SEC
  `docs/BAO_MAT_SPEC_SEC_V2.md` (+ hướng dẫn DNSSEC / CAA / WAF). Observatory A+ (xem trước 135, production 130). Worker + D1 0023-0025 ĐÃ LÊN
  production 13/11 (người dùng chạy). DNSSEC / CAA / khóa nhà đăng ký / TLS đã có sẵn. Luật WAF `nuicam3d` đã tạo (gộp một luật theo host - zone hết
  chỗ). 2 bước Cloudflare + Spaceship: người dùng báo đã bật 13/11. SEC1 hết việc tồn.
- 13/11/2026 - Luồng B phase AN-B (v0.58.0): URL ký - link chia sẻ vị trí ký (mã 128 bit + chữ ký + hạn 7 ngày, thu hồi ở
  studio An ninh > Liên kết ký), gói thế giới / danh mục / địa danh cần header `x-ky` (10 phút, gắn mã thiết bị), vé thao tác
  một lần cho SEC3 / SEC4. Worker + 0024 đã lên production (đo 13/11:
  `/api/ky` 200, `/api/the-gioi` thiếu chữ ký 403).
- 12/11/2026 - Luồng B phase AN-A (PR #73, v0.57.0, đã phát hành game + studio): mã thiết bị `#XXXX-XXXX` + chặn leo thang
  15 phút -> 1 giờ -> 7 ngày -> 30 ngày, trang chặn, studio An ninh > Chặn thiết bị. Worker + 0023 đã lên production
  (13/11).
- 12/11/2026 - Đổi slug sản phẩm sang `nuicam3d` / "Núi Cấm 3D" (PR #67, v0.55.0, đã phát hành game + studio + 2 Worker):
  `nuicam3d.tsudev.com`, `studio-nuicam3d.tsudev.com` (Access cùng AUD), `phong-nuicam3d.tsudev.com`, Pages `tsudev-nuicam3d(-studio)`;
  repo `TsuGameLabs/tsudev-nuicam3d`, thư mục máy gốc `~/projects/tsugamelabs/tsudev-nuicam3d`; mọi tên miền / project cũ trả 301. Ảnh chia sẻ + biểu tượng sinh lại với id `nuicam3d` (PR #69, v0.56.0).
- 12/11/2026 - Phiếu 20261112-02 (PR #59, v0.51.0, đã phát hành game + studio): toàn bộ hạ tầng sang tài khoản Cloudflare
  tsudev - D1 mới (nhập lượt cuối lúc đóng băng, lệch 0), Worker `phong` qua `phong-ban-do-3d.tsudev.com`, Pages
  `tsudev-ban-do-3d(-studio)` trên `ban-do-3d.tsudev.com` / `studio-ban-do-3d.tsudev.com` (Access mới); tên miền cũ 301.
  Gỡ thế hệ tên miền cũ khỏi mã (PR #62, v0.52.0); Worker / D1 / R2 ở tài khoản cũ đã xóa; bản xuất tạm đã hủy theo quyết định chủ project 12/11/2026 (có email / IP) - dữ liệu chỉ còn ở D1 + R2 tài khoản tsudev.
- 12/11/2026 - Luồng A phase U2 -> AS1 (v0.43.0 -> v0.50.0, đã phát hành game từng phase): U2 ngăn xếp lớp nổi + popover giờ,
  U3 máy trạng thái điều khiển (chữa lỗi đơ khi gọi xe + xe tự tăng tốc), U4 menu ngữ cảnh + giữ khung cuối + tiết kiệm pin,
  VL1 va chạm mô hình gộp + thùng rác vật động + gỡ kẹt xe, CAM1 góc nhìn (đảo H3, vai phải, chống "bơm" camera, tour bay vòng), AS1 ánh sáng (bóng tiếp xúc, chói theo góc nhìn, đèn mình không soi mình).
  Chi tiết từng phase: `docs/ke-hoach/KE_HOACH_NANG_CAP_11_11.md` mục 6.

- 12/11/2026 - Phiếu 20261112-01 bước 4-5 (PR #53, #54, v0.48.0, đã phát hành game + studio): tên miền một nguồn
  `src/loi/ten-mien.ts`, nhận diện tsudev, cổng `dau-vet.mjs`; tài liệu gốc cũ chuyển ra `~/projects/luu-tru/tsudev-ban-do-3d-tai-lieu-cu/`.
- 12/11/2026 - Phiếu 20261112-01 bước 2-3: đổi tên repo thành `TsuGameLabs/tsudev-ban-do-3d`, áp bộ quy ước tsudev v3.5.0.
- 12/11/2026 - ST3 (studio dựng 3D bằng bộ dựng trò chơi + đặt chồng), v0.46.0.

## Quyết định quan trọng

- 12/11/2026 - Phiếu 20261112-01 Q1-Q4 (agent chọn theo uỷ quyền của chủ project, ghi ở mục 7 phiếu): tên miền
  `ban-do-3d.tsudev.com` + `studio-ban-do-3d.tsudev.com`; khách nhúng ngoài khai qua cấu hình (không cắt); giữ tài khoản
  Cloudflare hiện tại tới khi chủ project chuyển; giữ lịch sử git.
- Quyết định sản phẩm trước đây: `QUYET_DINH.md`.

## Sự cố bảo mật

> Ghi theo `.standards/docs/SECURITY_BASELINE.md` mục 9. Để trống nếu chưa có.

- (chưa có)
