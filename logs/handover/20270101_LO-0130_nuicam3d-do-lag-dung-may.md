# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Núi Cấm 3D đơ, lag, đứng máy

- **Mã phiếu**: LO-0130
- **Từ**: TsuGameLabs/tsumind-giai-do-nui-cam (máy `dell`) - **Đến**: TsuGameLabs/tsumind-nuicam3d
- **Thời điểm**: 01/01/2027
- **Trạng thái**: MỞ
- **Ưu tiên / hạn**: cao
- **AKB**: LES-20261231-2119-84cd (bài học game 2D liên quan)

## 1. Bối cảnh

Chủ dự án yêu cầu khắc phục triệt để lỗi đơ/lag/đứng máy của Núi Cấm 3D. Phiên gửi đọc mã ở `origin/main` `bd75357`.

**Chưa đo trên máy.** Mức ảnh hưởng của từng mục dưới đây là giả thuyết. Đo trước (mục 6), rồi sửa theo số đo.

## 2. Việc / đề xuất cụ thể

Xếp theo thứ tự nên làm.

- [ ] **A. Đứng hẳn: một ngoại lệ làm dừng vòng lặp.** `src/tro-choi/vong-lap.ts` (khoảng dòng 1392) chỉ gọi `requestAnimationFrame(vong)` ở
      cuối thân hàm, nên lỗi ở giữa khung có thể làm hình đứng mãi. `src/main.ts:224` bỏ qua việc báo lỗi khi `LA_APP`, nên không để lại dấu vết.
      Sửa: đặt lịch khung kế trong `finally`; lỗi nhiều khung liên tiếp thì hiện nút "Mở lại"; ghi lỗi ra logcat (không gửi mạng).
- [ ] **B. Mất ngữ cảnh WebGL.** `src/main.ts` (khoảng dòng 790) mời "tải lại trang", nhưng app không có nút tải lại; `TroChoiWeb.kt` (khoảng
      dòng 155) thoát với `het-bo-nho`. Sửa: thêm nút "Mở lại", lần mở sau tự hạ mức đồ họa, xử lý `onTrimMemory`.
- [ ] **C. Màn tải đứng.** `nghi()` ở `src/the-gioi/dung-the-gioi.ts:212` chỉ nhường luồng khi `v.dong === false`; lời gọi ở `src/main.ts:895`
      không truyền `dong`, nên chỉ là microtask. Lưới va chạm Rapier dựng đồng bộ (`src/loi/vat-ly.ts:266-272`).
      Sửa: nhường bằng `setTimeout`/`MessageChannel`, không để tác vụ nào quá 200 ms.
- [ ] **D. Khựng khi thấy vật mới.** `bienDichTruoc` (`src/tai-nguyen/quan-ly.ts:130`) không nơi nào gọi. Đổi mức đồ họa bật/tắt bóng
      (`src/the-gioi/mat-troi.ts`, khoảng dòng 97-103) có thể buộc biên dịch lại shader.
      Sửa: biên dịch trước ở màn tải, sau khi nạp lớp trễ và khi đổi mức.
- [ ] **E. Lag đều trên máy tầm trung.** Danh sách `GPU_YEU` (`src/loi/thiet-bi.ts:29`) thiếu Mali-G57, Mali-G68, Adreno 610/618/619. Khử răng
      cưa cố định từ lúc tạo (`main.ts:777`); nhiều lưới đặt `frustumCulled = false` (cây, ruộng lúa, thảm cỏ, khu dân cư).
      Sửa: app bắt đầu ở mức Thấp rồi nâng theo số đo, bổ sung danh sách, tắt khử răng cưa trên điện thoại, đặt hộp bao cho từng ô cây,
      vẽ lại bóng 2-3 khung một lần, thử trần 30 khung/giây.
- [ ] **F. Khựng khi bắt đầu mưa.** `src/the-gioi/thoi-tiet.ts:244` gieo cả 1500 hạt trong một khung, kể cả mức chỉ dùng 500; mỗi hạt có thể dò
      va chạm. Sửa: chỉ gieo số hạt cần dùng, rải qua nhiều khung.
- [ ] **G. Giật theo nhịp khi di chuyển.** Cập nhật mỗi 6 m (`vong-lap.ts:1184-1189`, `vat-ly.ts:273-284`) và mỗi 12 m (`cay.ts:144-165`) làm đồng
      bộ. Sửa: rải qua nhiều khung, tái dùng collider.
- [ ] **H. Chi phí nhỏ mỗi khung.** Ghi DOM (`vong-lap.ts:169-170`), bản đồ nhỏ (`ban-do-nho.ts:249-254`), chụp khung WebGL mỗi 2 giây
      (`ben-di-dong.ts:19,66`), tạo `RAPIER.Ray` mới (`vat-ly.ts:298-312`). Sửa: chỉ ghi khi giá trị đổi, dùng lại đối tượng.

Kiểm thêm: `Cache-Control: no-store` có thể làm mở app chậm.

## 3. Bằng chứng

Phiên gửi đã tự đối chiếu trong mã: vị trí gọi `requestAnimationFrame` và phần bỏ báo lỗi (A), B trừ `onTrimMemory`, `nghi()` (C), D, danh sách
GPU và khử răng cưa (E), số hạt mưa (F), chụp khung 2 giây (H). Phần còn lại lấy từ một lượt rà chỉ đọc: mở lại mã trước khi sửa. Chưa đọc kỹ:
`nhan-vat.ts`, `mo-hinh.ts`, `src/ban-do/*`, phần lớn `ha-tang.ts` và `dung-the-gioi.ts`.

Điểm đang ổn: thời gian mỗi khung được kẹp ở 0,1 giây và bước vật lý con có giới hạn.

## 4. Bài học rút ra

- Một vòng lặp vẽ phải sống sót qua lỗi của một khung, và lỗi phải để lại dấu vết trên máy.
- Phân biệt ba triệu chứng trước khi sửa: đứng hẳn (A, B, C), khựng từng lúc (D, F, G), chậm đều (E, H).
- Ở Giải Đố Núi Cấm, nguyên nhân chính nằm ở âm thanh. Hãy thử tắt âm thanh khi đo.

## 5. Phương án và lý do

| Phương án | Ưu | Nhược | Bên đề xuất |
| --- | --- | --- | --- |
| Đo, sửa A-H, đo lại | Giữ toàn bộ mã và dữ liệu | WebView vẫn có trần hiệu năng | Phiên gửi (chọn) |
| Viết lại bằng Godot 4 ngay | Hiệu năng gốc | Làm lại phần lớn game khi chưa có số đo | Chỉ khi vẫn không đạt mục 6, theo HD-TZZDR |

## 6. Tiêu chí xong

- Đo trên máy Android tầm trung, bản release, 60 giây ở vùng nặng nhất, trước và sau khi sửa: từ 30 khung/giây, p95 không quá 50 ms, cảnh đầu
  trong 5 giây, bộ nhớ không quá 600 MB (HD-TZZDR mục 2.3).
- Chơi liên tục 30 phút: FPS không giảm dần, bộ nhớ đi ngang (`dumpsys meminfo com.tsumind.nuicam3d` ở phút 0, 10, 30).
- Cố ý ném lỗi trong một khung: game chạy tiếp và lỗi có trong logcat. Cố ý làm mất ngữ cảnh WebGL: game khôi phục hoặc hiện nút "Mở lại".
- Chỉ bật `setWebContentsDebuggingEnabled` ở bản debug.

## 7. Kết quả (phiên nhận điền)

- **Đã làm**:
- **Ngày**:
- **Ghi chú cho phiên gửi**:
