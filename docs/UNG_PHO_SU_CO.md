# Sổ tay ứng phó sự cố an ninh - Núi Cấm 3D (SPEC MON-07)

> SEC4 (16/11/2026). Cấu hình / thao tác chi tiết: `docs/HUONG_DAN_AN_NINH.md`. In một bản giấy để dùng khi studio / máy chủ không vào
> được. Diễn tập tối thiểu **2 lần / năm** (mục 6) - ghi kết quả vào bảng mục 7.

## 1. Phân loại mức độ

| Mức | Ví dụ | Phản hồi đầu | Báo ai |
| --- | --- | --- | --- |
| **1 - Nghiêm trọng** | Mất toàn vẹn kiểm toán; mã băm sao lưu khác lúc ghi; đăng nhập studio lạ đã thao tác; lộ bí mật Worker / token Cloudflare; dữ liệu bị sửa / xóa trái phép; trò chơi bị chèn mã (CSP "Đang chặn" tăng đột biến từ nguồn lạ) | <= 30 phút | Chủ project ngay (gọi điện) |
| **2 - Cao** | Mất sẵn sàng > 30 phút; tấn công làm vượt ngưỡng "Bị chặn" liên tục > 1 giờ; chặn nhầm diện rộng (cả nhà mạng) | <= 2 giờ | Chủ project (Telegram) |
| **3 - Trung bình** | Dò quét / khách lạ vượt ngưỡng nhưng đã bị chặn; một thiết bị gian lận điểm; đăng nhập lạ CHƯA thao tác | Trong ngày | Ghi sổ |
| **4 - Thấp** | Cảnh báo "Thông tin", báo cáo CSP lẻ, chặn nhầm một người | Khi rảnh | Ghi sổ |

Nghi ngờ thì nâng mức. Có dữ liệu cá nhân bị lộ (IP, email, mã thiết bị) = mức 1 + mục 5.

## 2. Vai trò

| Vai trò | Ai | Việc |
| --- | --- | --- |
| Chỉ huy sự cố | Chủ project | Quyết định cô lập / khôi phục / thông báo; duy nhất được xoay bí mật, rollback Worker, Time Travel |
| Người trực | Cán bộ có vai trò An ninh (chặn) | Phát hiện, xác nhận cảnh báo, chặn / gỡ chặn, thu thập bằng chứng, ghi dòng thời gian |
| Kỹ thuật | Agent / lập trình viên theo phiếu `logs/handover/` | Sửa mã, phân tích, viết báo cáo sau sự cố |

## 3. Kênh liên lạc
- Chính: nhóm Telegram trực (cùng nhóm nhận cảnh báo của bot). Dự phòng: gọi điện cho chủ project.
- KHÔNG gửi IP / mã thiết bị / email người chơi / bí mật vào nhóm chat - ghi mã sự kiện (`#id`) để tra trong studio.
- Báo cáo lỗ hổng từ bên ngoài: `security@tsumind.com` (`/.well-known/security.txt` - MON-08), xác nhận đã nhận trong 72 giờ.

## 4. Các bước (Phát hiện -> Cô lập -> Loại bỏ -> Khôi phục -> Rút kinh nghiệm)

### 4.1 Phát hiện
1. Nguồn: banner / toast studio, Telegram, An ninh > Sẵn sàng, Xác minh toàn vẹn, báo cáo CSP, người dùng báo, `security@`.
2. Ghi NGAY dòng thời gian (giờ VN): lúc phát hiện, ai phát hiện, thấy gì, mã sự kiện / cảnh báo.
3. Bằng chứng TRƯỚC khi sửa gì: An ninh > Nhật ký an ninh lọc đúng khoảng (bấm cột biểu đồ) -> "Tải CSV"; Kiểm toán -> "Tải CSV";
   "Xác minh + đối chiếu bản sao R2" -> chụp màn hình kết quả; Time Travel: `npx wrangler d1 time-travel info ban-do-3d` ghi bookmark.
4. Xếp mức (mục 1), báo người theo cột "Báo ai".

### 4.2 Cô lập
| Tình huống | Làm |
| --- | --- |
| Tấn công từ IP / dải / quốc gia | Studio > Chặn IP (mạng rộng / quốc gia cần xác nhận lần hai + phiên Access mới); đẩy WAF "Đồng bộ ngay" |
| Thiết bị / bot gian lận | Chặn thiết bị theo mã, bậc 4 (chỉ Quản trị mở) |
| Tài khoản studio bị chiếm | Zero Trust > Users > Revoke session; studio > Tài khoản gỡ mọi vai trò; đổi mật khẩu + passkey của tài khoản Google đó |
| Lộ bí mật Worker (`PHIEN_KHOA`...) | Xoay ngay: `npx wrangler secret put PHIEN_KHOA` ở CẢ `workers/api` và `workers/phong` (phiên người chơi + vé bị hủy - chấp nhận) |
| Lộ token Cloudflare / Telegram | Cloudflare > My Profile > API Tokens > Roll / Delete; Telegram `@BotFather` > `/revoke` rồi đặt lại bí mật |
| Mã trò chơi bị chèn / bản phát hành hỏng | Pages > Deployments > Rollback bản trước (mục 5 hướng dẫn) |
| Cần dừng hẳn studio | Zero Trust > Access > ứng dụng studio > chính sách chỉ còn chủ project (Worker vẫn đóng khi lỗi) |

### 4.3 Loại bỏ
- Tìm đường vào (kiểm toán: ai làm gì; nhật ký an ninh: IP / thiết bị / tuyến; Access logs: ai đăng nhập). Vá lỗ hổng bằng PR (cổng
  `npm run kiem-tra-phat-hanh`), phát hành bằng `./agents.sh phat-hanh`.
- Gỡ mọi thứ kẻ xấu để lại: vai trò lạ (studio > Tài khoản), quy tắc chặn / cho phép lạ (kiểm toán `sua-cho-phep-ip`), link ký lạ
  (An ninh > Liên kết ký > Thu hồi), mô hình / nội dung lạ (studio > Chờ duyệt / lịch sử xuất bản).

### 4.4 Khôi phục
1. Dữ liệu bị sửa / xóa: chọn mốc TRƯỚC sự cố từ dòng thời gian -> Time Travel (`HUONG_DAN_AN_NINH.md` mục 6.3) hoặc bản JSON (6.4).
2. Mất toàn vẹn kiểm toán: KHÔNG sửa D1 cho "hết báo". Bản R2 `kiem-toan/<id>.json` (Bucket Lock) là bản gốc - đối chiếu với D1 để
   biết dòng nào bị sửa; khôi phục D1 bằng Time Travel về trước lúc sửa nếu cần; giữ nguyên các niêm lỗi làm bằng chứng.
3. Kiểm lại: Xác minh toàn vẹn nguyên vẹn; Sẵn sàng 3 mục tiêu "Tốt"; trò chơi vào được, studio đăng nhập được.
4. Gỡ chặn tạm (nếu đã chặn rộng) khi đã an toàn - có lý do.

### 4.5 Rút kinh nghiệm (trong 5 ngày làm việc)
Báo cáo `logs/handover/<YYYYMMDD>-NN_su-co-<tên>.md`: dòng thời gian, mức, nguyên nhân gốc, dữ liệu ảnh hưởng, đã làm gì, việc phòng
ngừa (phiếu cho phase sau), sửa sổ tay này nếu có bước sai / thiếu. Không chép IP / email người chơi vào báo cáo (ghi mã sự kiện).

## 5. Dữ liệu cá nhân bị lộ (NĐ 13/2023)
Khi xác nhận dữ liệu cá nhân (IP, email, mã thiết bị) bị truy cập trái phép: chủ project quyết định việc thông báo cơ quan chức năng
(trong 72 giờ theo NĐ 13/2023) và người bị ảnh hưởng; ghi lại phạm vi (bảng nào, khoảng thời gian, bao nhiêu dòng) từ kiểm toán + bằng
chứng mục 4.1.

## 6. Diễn tập (>= 2 lần / năm)
| Kịch bản | Cách diễn tập an toàn | Đạt khi |
| --- | --- | --- |
| A. Mất toàn vẹn kiểm toán | Trên D1 thử (mục 6.3 hướng dẫn): gỡ trigger, sửa một dòng, chạy xác minh | Phát hiện đúng niêm "sửa", đội làm đủ 4.1-4.4 trong 60 phút |
| B. Mất sẵn sàng | Xem bản ghi Sẵn sàng; giả lập: đọc cảnh báo cũ + đi các bước rollback trên bản xem trước Pages | Rollback xong <= 15 phút |
| C. Tài khoản studio bị chiếm | Tài khoản thử: Revoke session + gỡ vai trò | Người đó mất quyền <= 5 phút |
| D. Khôi phục sao lưu | Sao lưu > Kiểm + Time Travel trên D1 thử | RTO <= 4 giờ, dữ liệu đếm khớp |

## 7. Nhật ký diễn tập

| Ngày | Kịch bản | Người tham gia | Kết quả / thời gian | Việc cần sửa |
| --- | --- | --- | --- | --- |
| | | | | |
