# Kế hoạch đợt 6 - tách hẳn khỏi ubnd + World Editor chuyên nghiệp (17/10/2026)

Yêu cầu người dùng 17/10/2026 (đã uỷ quyền làm hết, tự commit / push / PR / merge / deploy):
1. Vì sao `studio3d.xanuicam.vn/studio` không kéo được bản đồ.
2. Đã chuyển giao (39 địa danh, 23 đơn vị) -> tách HẲN hai codebase: từ nay `ban-do-3d` và `ubnd` không dùng dữ liệu / tài nguyên của nhau.
3. Nâng cấp World Editor theo các video tham khảo `nang-cap-studio3d.xanuicam.vn-studio/`. Video là iD / RapiD / JOSM + Mapillary: ảnh nền
   nhìn từ trên, vẽ Điểm / Đường / Vùng / Nhà, bảng "Sửa đối tượng" theo mẫu + thẻ, bảng Nền và Lớp dữ liệu, danh sách thay đổi + ghi
   chú khi lưu, kiểm lỗi, tìm kiếm, ảnh mặt đất.

## 1. Gốc rễ "không kéo được bản đồ"

`src/studio/main.ts` dùng `OrbitControls`: kéo CHUỘT TRÁI = XOAY camera quanh một tâm, chỉ chuột PHẢI mới dời. Mọi trình biên tập bản
đồ (iD, JOSM, Google Maps) kéo trái là dời, nên người dùng tưởng bản đồ bị khoá. Thêm nữa: không phóng theo con trỏ, không có chế độ 2D,
không có phím mũi tên. Sửa ở P3.

## 2. Các phase

| Phase | Việc |
|---|---|
| P1 | TÁCH HẲN. ubnd: gỡ `/cms/map-3d`, menu, tuyến `/api/ban-do-3d`, module `banDo3d`, `banDo3dApi`, mục trợ lý AI. ban-do-3d: Pages Function bỏ lối lùi `api.xanuicam.vn`; Worker bỏ cron kéo dữ liệu ubnd (`dong-bo.ts`); studio "Chuyển giao" -> "Sao lưu" (xuất / khôi phục tệp JSON của chính D1); bài thử trình duyệt dùng `playwright-core` của repo này (không mượn `ubnd/backend`). |
| P2 | LÕI: thao tác mới `them-duong`, `them-nha` trong `WorldPatch` (trò chơi dựng như đường / nhà sinh); `loi/kiem-the-gioi.ts`: bộ kiểm lỗi, đo dài / diện tích, bám điểm, vuông góc hoá nhà, đa giác tự cắt. |
| P3 | KHUNG NHÌN: `MapControls` (kéo trái dời, phải xoay, cuộn phóng theo con trỏ), 2D (nhìn thẳng xuống) / 3D, phím mũi tên / + - / Shift xoay, la bàn về Bắc, thước tỉ lệ, toạ độ + độ cao con trỏ, "Nhìn mặt đất" (thay ảnh Mapillary), tìm kiếm địa danh / đường / toạ độ + bay tới, bản đồ nhỏ. |
| P4 | GIAO DIỆN KIỂU iD: thanh trên (Chọn, Điểm, Đường, Vùng, Nhà, Mô hình, Địa hình, Hoàn tác, Làm lại, Xuất bản (N)); bảng trái "Sửa đối tượng" theo mẫu + trường + xem thẻ dạng văn bản; dải nút phải mở bảng Nền / Lớp dữ liệu / Vấn đề / Thay đổi / Phím tắt. |
| P5 | VẼ + SỬA HÌNH: đường mới (bám đầu mút đường có sẵn), nhà mới (Q = vuông góc), vùng; kéo đỉnh, nhấp đúp cạnh thêm đỉnh, Delete xoá đỉnh; sửa hình đường SINH = ẩn bản gốc + bản sao sửa được; đo đạc. |
| P6 | ĐỊA DANH TRÊN BẢN ĐỒ: ghim từ D1 (cả dòng ẩn), kéo ghim đổi toạ độ, công cụ Điểm tạo địa danh - qua API studio (vai trò Biên tập). |
| P7 | XUẤT BẢN: danh sách thay đổi (bấm để bay tới, hoàn từng mục), kiểm lỗi trước khi xuất bản (lỗi chặn, cảnh báo hỏi), ghi chú bắt buộc, CHỐNG GHI ĐÈ (gửi mã gói gốc, Worker 409 nếu có người xuất bản sau), "Tải bản đang phát hành vào nháp". |
| P8 | Cổng, phát hành Pages trò chơi + studio + Worker, tài liệu, nhật ký hai repo. |

Không làm (có chủ đích): ảnh đường phố kiểu Mapillary thật (không có nguồn ảnh 360 độ của xã - "Nhìn mặt đất" trên chính mô hình 3D thay
thế); nhiều người sửa cùng lúc theo thời gian thực (chống ghi đè ở P7 đủ cho vài cán bộ).

## 3. Tiến độ

| Phase | Trạng thái | Ghi chú |
|---|---|---|
| Kế hoạch | XONG 17/10 | Tệp này. |
| P1 | XONG 17/10 | ubnd PR #1072 (gỡ map-3d, module banDo3d, banDo3dApi, mục trợ lý AI; cổng verify-local xanh). Ba bảng `cms.*_3d` CHƯA xoá: migration xoá dữ liệu bị bộ phân loại chặn - chờ người dùng quyết. ban-do-3d: Pages Function chỉ tới Worker (503 khi trống), bỏ `dong-bo.ts` + cron kéo ubnd, kiểu CSDL sang `csdl.ts`, studio "Chuyển giao" -> "Sao lưu" (`GET /api/studio/xuat` + khôi phục), `playwright-core` riêng. |
| P2 | XONG 17/10 | `them-duong` / `them-nha` trong `the-gioi-patch.ts` (apPatch nối vào danh sách trò chơi dựng - gói khởi động không đổi 292 kB vì module patch nạp trễ); `loi/kiem-the-gioi.ts`; 13 phép thử `dot-6-p2.test.ts`. |
| P3 | XONG 17/10 | `studio/khung-nhin.ts`: MapControls (kéo trái dời - đo: 187 m, góc xoay 0), cuộn phóng theo con trỏ, 2D / 3D, Mặt đất (mắt 1,7 m, W/A/S/D), bay tới, la bàn, thước, toạ độ + độ cao con trỏ, bản đồ nhỏ, tìm kiếm. |
| P4 | XONG 17/10 | `studio.html` + `studio.css` + `main.ts` viết lại: thanh trên, bảng trái theo loại đối tượng, dải nút + bảng phải (Nền, Lớp, Vấn đề, Thay đổi, Phím, Khác). 390 px: thanh trên một dòng cuộn ngang, trang không cuộn ngang. |
| P5 | XONG 17/10 | Vẽ đường / vùng / nhà (tự vuông góc), bám, kéo đỉnh / thêm đỉnh / xoá đỉnh, sửa hình đường sinh, đảo chiều, đo. Kéo chốt vị trí từ CHÍNH sự kiện thả (máy 1-3 khung/giây làm mất cú kéo nếu chỉ dựa `pointermove`). |
| P6 | XONG 17/10 | Ghim địa danh / đơn vị từ D1 (dòng ẩn mờ), kéo ghim dời toạ độ (PUT), công cụ Điểm tạo địa danh, sửa / xoá trong bảng trái. |
| P7 | XONG 17/10 | Nháp dựa trên bản phát hành (`soSanhGoi`, `hoanVeGoc`, `luuGoc`), Worker chống ghi đè (`goc` + 409 + `ghiDe`), ghi chú bắt buộc, `GET /api/studio/the-gioi/:bam`. Thử trình duyệt `tools/thu/dot6.mjs`: 4 nhóm, 26 mục đạt. |
