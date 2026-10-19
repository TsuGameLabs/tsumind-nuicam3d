-- Đợt 9 Q12 (đợt 8 P9, W4.3): THƯ VIỆN TÀI NGUYÊN của studio - mô hình người dùng nhập (GLB đã tối ưu ở trình duyệt) + ảnh xem trước,
-- tệp ở R2 `ban-do-3d-tep` (khóa có mã băm nội dung). Xóa = ẩn (`an` = 1) để bản đã đặt trong gói thế giới cũ vẫn nạp được.
CREATE TABLE tai_nguyen (
  ma TEXT PRIMARY KEY,
  ten TEXT NOT NULL,
  nhom TEXT NOT NULL,
  the TEXT NOT NULL DEFAULT '[]',
  tep TEXT NOT NULL,
  anh TEXT,
  tam_giac INTEGER NOT NULL DEFAULT 0,
  kich_thuoc INTEGER NOT NULL DEFAULT 0,
  ti_le REAL NOT NULL DEFAULT 1,
  phien_ban INTEGER NOT NULL DEFAULT 1,
  nguon TEXT,
  nguoi TEXT NOT NULL,
  tao_luc TEXT NOT NULL DEFAULT (datetime('now')),
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now')),
  an INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX tai_nguyen_nhom ON tai_nguyen (an, nhom, ten);
