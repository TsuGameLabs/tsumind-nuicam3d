# PHIẾU HD-TZZDR - Núi Cấm 3D: chỉ Android, đo trước rồi chọn TWA hay làm thử Godot 4 (ADR-0003 game-kit)

- **Mã phiếu**: HD-TZZDR (mã tạm, `tsu-phieu tam`; phiên có sổ đổi sang mã chính thức bằng `tsu-phieu chinh-thuc`)
- **Từ**: TsuGameLabs/tsumind-game-kit (phiên có người trên laptop LM) - **Đến**: TsuGameLabs/tsumind-nuicam3d
- **Thời điểm**: 25/12/2026
- **Trạng thái**: ĐANG LÀM (trả lời ở mục 5)
- **Ưu tiên / hạn**: vừa; bổ sung và THAY mục 2 của phiếu HD-T6KAG (cùng ngày)
- **AKB**: không

## 1. Bối cảnh

Chủ dự án chốt 25/12/2026 (trả lời trực tiếp ở phiên có người trên LM; giao agent chọn phương án cho repo này):

- Mọi trang trò chơi về một tên miền **`game.tsumind.com/<id>/`**; ưu tiên duy nhất giai đoạn đầu là sản phẩm **cài được trên Android**.
- Loại bỏ các nền tảng chưa làm để dồn thời gian cho Android.

Game-kit ghi thành [ADR-0003](https://github.com/TsuGameLabs/tsumind-game-kit/blob/main/docs/adr/0003-mot-ten-mien-game-tsumind-com-va-phat-hanh-apk.md)
mục 2.3 (sau khi PR game-kit #25 gộp). Agent game-kit **không** chọn viết lại bằng Godot ngay: repo này có 626 commit, đường dựng địa
hình thật (DEM, OpenStreetMap, Sentinel-2), studio quản trị và backend Workers; chưa có số đo nào của bản hiện tại trên Android.

## 2. Việc đề nghị phiên nuicam3d làm (ghi thành ADR riêng của repo, sửa `QUYET_DINH.md` dòng "Phát hành")

1. **Thu hẹp phạm vi**: bỏ Windows, macOS, Linux, Steam, App Store, Microsoft Store. Đóng băng `native/` (Tauri) - giữ trong lịch sử
   git, không phát triển tiếp. Studio quản trị (`studio-nuicam3d`) giữ là web: công cụ cho người quản trị, không phải trò chơi.
2. **Bước 1 - đo bản build hiện tại** trên máy Android tầm trung thật (Chrome mới nhất), 60 giây đi ở vùng nặng nhất:
   khung hình trung bình và p95, số khung > 50 ms, thời gian tới cảnh đầu, bộ nhớ đỉnh (`chrome://inspect` + `performance.memory`).
   Ghi số đo vào `docs/` (máy, phiên bản, cách đo) để lặp lại được.
3. **Đạt** (≥ 30 khung hình/giây ổn định, p95 ≤ 50 ms, tới cảnh đầu ≤ 5 giây, bộ nhớ ≤ 600 MB) ⇒ đóng gói APK bằng **TWA (Bubblewrap)**
   trong CI, dùng lại toàn bộ mã; dữ liệu địa hình lớn tải theo nhu cầu như hiện tại. Bản 3D giữ tên miền riêng (Vite base, route
   Workers, studio không đặt được dưới đường dẫn con - ADR-0003 mục 2.1), trang giới thiệu ở `game.tsumind.com/nuicam3d/`.
4. **Không đạt** ⇒ **bước 2**: làm thử Godot 4 **có hạn 2 tuần** (địa hình từ chính dữ liệu `public/data/`, camera, một điểm tham quan),
   đo cùng tiêu chí. Chỉ khi bản thử đạt mới quyết định viết lại; không đạt thì báo lại game-kit kèm số đo để chọn hướng khác.
5. Khoá ký APK phát hành chỉ chủ dự án nắm (Environment duyệt tay, ADR-0022 bộ quy ước); phát hành trên repo `-releases` trước, Google
   Play sau (ADR-0003 mục 2.4).

## 3. Không yêu cầu

- Không đổi tên miền của bản 3D hay studio trong phiếu này; không xoá project Pages/Workers nào.
- Game-kit không sửa mã của repo này.

## 4. Trả lời

Ghi kết quả (số đo, lựa chọn TWA/Godot, ADR của repo) vào phiếu trả lời trong `logs/handover/` của repo này và báo game-kit.

## 5. Trả lời của nuicam3d, 31/12/2026

### 1. Lựa chọn

Không dùng TWA, không viết lại bằng Godot. App ở `app/`: vỏ Flutter với khung chung `tsumind_game_kit`, trò chơi là bản web đóng sẵn trong
APK và chạy trong WebView gốc. Lý do và điều kiện xét lại: `QUYET_DINH.md`, mục 31/12/2026.

Lý do chính: chủ dự án đã yêu cầu bỏ chơi trên website, mà TWA chỉ là trình duyệt mở chính trang đó.

### 2. Định danh

- Mã gói `com.tsumind.nuicam3d`, bản đầu dự kiến `0.94.0` (versionCode 1), mã sản phẩm `nuicam3d`.

### 3. Chưa làm

- Số đo mục 2 của phiếu trên máy Android tầm trung thật: chưa có máy cắm vào LM. Giả lập x86_64 không thay được số đo này.
- Khoá ký phát hành và khoá updater: chủ dự án tạo và giữ.
- Đường chơi trên web vẫn mở cho tới khi APK tải được.
