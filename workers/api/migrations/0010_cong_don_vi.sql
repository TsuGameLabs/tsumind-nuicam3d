-- Đợt 9 Q8 (= đợt 8 P7, Y8): cổng trước cơ quan hiện TÊN + LOGO. `ten_cong` = chữ trên biển cổng (trống = tên đơn vị);
-- `logo` = khóa tệp trong R2 `ban-do-3d-tep` (ảnh đã kiểm loại / kích thước ở `/api/studio/tep`), phục vụ qua `/api/tep/<khóa>`.
ALTER TABLE don_vi ADD COLUMN ten_cong TEXT;
ALTER TABLE don_vi ADD COLUMN logo TEXT;
