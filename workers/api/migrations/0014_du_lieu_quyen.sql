-- Đợt 9 Q18 (W4.5 dữ liệu + quyền, W7 sao lưu):
--  * phiên bản ĐÁNH SỐ cho gói thế giới (đánh lại số theo thời điểm xuất bản các gói cũ);
--  * vai trò `nguoi-xem` (chỉ xem studio) - dựng lại bảng vai trò vì ràng buộc CHECK cũ không có;
--  * PHẠM VI khu vực của biên tập viên (đa giác hệ cảnh, JSON);
--  * NHẬT KÝ TỪNG ĐỐI TƯỢNG lúc xuất bản (thêm / xóa / sửa, trước / sau) - chỉ thêm;
--  * KHÓA MỀM + HIỆN DIỆN khi nhiều người cùng mở studio (hết hạn sau ~45 giây không báo).
ALTER TABLE goi_the_gioi ADD COLUMN so INTEGER;
UPDATE goi_the_gioi SET so = (SELECT COUNT(*) FROM goi_the_gioi g2 WHERE g2.xuat_ban_luc < goi_the_gioi.xuat_ban_luc OR (g2.xuat_ban_luc = goi_the_gioi.xuat_ban_luc AND g2.bam <= goi_the_gioi.bam));

CREATE TABLE studio_vai_tro_moi (
  email TEXT NOT NULL CHECK (email = lower(email) AND length(email) BETWEEN 3 AND 200),
  vai_tro TEXT NOT NULL CHECK (vai_tro IN ('quan-tri', 'bien-tap', 'tham-dinh', 'xuat-ban', 'giam-sat', 'agent', 'nguoi-xem')),
  them_boi TEXT NOT NULL,
  them_luc TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (email, vai_tro)
);
INSERT INTO studio_vai_tro_moi (email, vai_tro, them_boi, them_luc) SELECT email, vai_tro, them_boi, them_luc FROM studio_vai_tro;
DROP TABLE studio_vai_tro;
ALTER TABLE studio_vai_tro_moi RENAME TO studio_vai_tro;

CREATE TABLE studio_pham_vi (
  email TEXT PRIMARY KEY CHECK (email = lower(email)),
  vong TEXT NOT NULL,
  ghi_chu TEXT,
  them_boi TEXT NOT NULL,
  them_luc TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE nhat_ky_doi_tuong (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bam TEXT NOT NULL,
  so INTEGER,
  ma TEXT NOT NULL,
  loai TEXT NOT NULL,
  kieu TEXT NOT NULL CHECK (kieu IN ('them', 'xoa', 'sua')),
  truoc TEXT,
  sau TEXT,
  nguoi TEXT NOT NULL,
  luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX nhat_ky_doi_tuong_ma ON nhat_ky_doi_tuong (ma, id);
CREATE INDEX nhat_ky_doi_tuong_nguoi ON nhat_ky_doi_tuong (nguoi, id);
CREATE TRIGGER nhat_ky_doi_tuong_khong_sua BEFORE UPDATE ON nhat_ky_doi_tuong BEGIN SELECT RAISE(ABORT, 'nhat ky chi them'); END;
CREATE TRIGGER nhat_ky_doi_tuong_khong_xoa BEFORE DELETE ON nhat_ky_doi_tuong BEGIN SELECT RAISE(ABORT, 'nhat ky chi them'); END;

CREATE TABLE studio_hien_dien (
  email TEXT PRIMARY KEY,
  dang_chon TEXT,
  x REAL,
  z REAL,
  het_han INTEGER NOT NULL
);
