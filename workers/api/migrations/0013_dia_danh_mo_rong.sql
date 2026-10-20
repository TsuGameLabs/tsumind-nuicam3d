-- Đợt 9 Q17 (W4.2 "Điểm"): địa danh có ẢNH (khóa R2 do /api/studio/tep cấp), NHÃN (mảng JSON) và THUỘC TÍNH TÙY BIẾN theo lược đồ
-- quản trị định nghĩa (đối tượng JSON; lược đồ ở cau_hinh khóa 'luoc_do_diem'). Loại điểm mới (mốc, trạm kiểm soát, vị trí camera)
-- không cần đổi bảng (cột loai không ràng buộc).
ALTER TABLE dia_danh ADD COLUMN anh TEXT;
ALTER TABLE dia_danh ADD COLUMN nhan TEXT NOT NULL DEFAULT '[]';
ALTER TABLE dia_danh ADD COLUMN thuoc_tinh TEXT NOT NULL DEFAULT '{}';
