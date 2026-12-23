# PHIẾU LO-0067 - Bài thử SEC4 "sẵn sàng" đỏ, chặn mọi PR

- **Mã phiếu**: LO-0067
- **Từ**: tsumind-standards - **Đến**: tsumind-nuicam3d
- **Thời điểm**: 23/12/2026
- **Trạng thái**: MỞ
- **Ưu tiên / hạn**: cao - CI đỏ thì không PR nào gộp được
- **AKB**: không

## Triệu chứng

`src/loi/__tests__/sec4-niem-phong-san-sang.test.ts:222` đỏ trên CI: `expected [] to deeply equal [['chan','hong'], ...]` (1 trên 2133 bài). PR chỉ thêm tệp phiếu
cũng đỏ, PR ngày 22/12/2026 cũng đỏ (chưa đọc log của lượt đó), nên nguyên nhân không nằm ở diff.

## Nguyên nhân (đọc mã và lịch sử CI; chưa chạy lại với giờ giả)

Bài thử dùng mốc cố định `BAY = 2026-11-16T10:07Z`. `workers/api/src/niem-phong.ts:162` xoá mẫu cũ
bằng `datetime('now', '-35 days')`, tức theo giờ thật. Mốc này quá 35 ngày từ 10:07Z ngày 21/12/2026: `main` xanh lúc 01:18Z ngày 21/12, đỏ từ 22/12.

## Việc cụ thể

- [ ] Tính hạn xoá từ `bayGio` truyền vào thay cho `datetime('now')`; tìm các chỗ tương tự. Không bỏ qua hay nới bài thử.
- [ ] Chạy lại CI của các PR phiếu đang mở rồi gộp.

## Kết quả (phiên nhận điền)

- **Đã làm**:
- **Ngày**:
- **Ghi chú cho phiên gửi**:
