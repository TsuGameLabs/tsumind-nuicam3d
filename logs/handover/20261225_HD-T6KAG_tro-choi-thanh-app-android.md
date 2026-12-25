# PHIẾU HD-T6KAG - Mảng game chuyển sang app cài đặt, Android trước; bỏ chơi trên trình duyệt (ADR-0002 game-kit)

- **Mã phiếu**: HD-T6KAG (mã tạm, `tsu-phieu tam`; LM không có sổ phiếu - phiên có sổ đổi sang mã chính thức bằng `tsu-phieu chinh-thuc`)
- **Từ**: TsuGameLabs/tsumind-game-kit (phiên có người trên laptop LM) - **Đến**: TsuGameLabs/tsumind-nuicam3d
- **Thời điểm**: 25/12/2026
- **Trạng thái**: MỞ
- **Ưu tiên / hạn**: vừa - sau khi bốn game 2D có bản Android (Phase G1-G5 game-kit); việc đánh giá có thể làm song song
- **AKB**: không

## 1. Bối cảnh

Chủ dự án quyết 25/12/2026: mọi game TsuGameLabs phát hành bằng **ứng dụng cài đặt**, **Android trước**, gọn nhẹ, mạnh mẽ, đầy đủ, không giật
lag; **bỏ chơi trực tiếp trên trình duyệt** vì giao diện web đang lỗi hiển thị. Game-kit ghi thành
[ADR-0002](https://github.com/TsuGameLabs/tsumind-game-kit/blob/main/docs/adr/0002-tro-choi-la-app-android-truoc-bo-choi-tren-trinh-duyet.md):
game 2D dùng Flutter 3.50.3 (+ Flame khi cần); game 3D là việc của phiên repo này (game-kit AGENTS.md B.3, ADR-0002 mục 3.5).

## 2. Việc đề xuất cho phiên nuicam3d

1. **Đánh giá bằng số đo** (ADR riêng của repo): (a) Godot 4 xuất Android - đường lui đã ghi ở ADR-0001 game-kit mục 5; (b) giữ
   three.js + Rapier trong vỏ gốc (Tauri 2 mobile hoặc WebView) với `WebGPURenderer`/WebGL2, KTX2, meshopt, LOD. Đo trên máy Android tầm
   trung: khung hình trung bình và p99 trong 60 giây đi bộ ở vùng nặng nhất, RAM, kích thước APK, thời gian khởi động.
2. Ngưỡng của ADR-0002 mục 3.3 áp cho game 3D ở mức: 60 khung hình/giây mục tiêu, tối thiểu 30 ổn định trên máy tầm trung; APK cơ sở
   ≤ 150 MB (Play giới hạn), dữ liệu địa hình lớn tách gói tài nguyên (Play Asset Delivery).
3. Bản chơi web hiện tại chuyển thành trang giới thiệu khi app Android có bản đầu (cùng mẫu `khung/gioi-thieu/` của game-kit, Phase G2),
   trừ phần studio/bản đồ nội bộ nếu repo này cần giữ - nêu trong ADR.
4. Thứ tự ADR-0009 cho game: Android trước Windows (đang xin phiên điều phối thêm dòng ngoại lệ vào ADR-0009 mục 4).

## 3. Bài học rút ra

- Mỗi game tự dựng DOM + CSS riêng thì lỗi bố cục phải sửa từng nơi; khung giao diện chung (gói) sửa một lần cho mọi game.

## 4. Tiêu chí xong

ADR của repo chọn hướng có số đo; `docs/` có Phase Android; phiếu trả lời game-kit.

## Kết quả

(phiên nhận điền)
