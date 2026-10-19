-- Đợt 9 Q9 (Z9): bản nháp studio GỬI DUYỆT - biên tập viên gửi, người có quyền Xuất bản duyệt (thành gói thế giới mới) hoặc trả lại.
-- Chỉ thêm / đổi trạng thái; nội dung đã gửi không sửa (gửi lại = dòng mới).
CREATE TABLE gui_duyet (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  noi_dung TEXT NOT NULL,
  goc TEXT,
  nguoi TEXT NOT NULL,
  ghi_chu TEXT NOT NULL,
  gui_luc TEXT NOT NULL DEFAULT (datetime('now')),
  trang_thai TEXT NOT NULL DEFAULT 'cho' CHECK (trang_thai IN ('cho', 'da-duyet', 'tra-lai', 'rut')),
  xu_ly_boi TEXT,
  xu_ly_luc TEXT,
  ly_do TEXT
);
CREATE INDEX gui_duyet_trang_thai ON gui_duyet (trang_thai, id);
