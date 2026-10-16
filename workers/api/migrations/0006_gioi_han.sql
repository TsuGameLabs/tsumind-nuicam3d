-- Gioi han tan suat (dot 4, Phase G2): dem theo (khoa, phut). Khoa = loai tuyen + ma thiet bi HOAC IP DA BAM (khong luu IP tho).
-- Cron cua Worker xoa dong cu hon 2 gio. Migration BAT BIEN (xem 0001).
CREATE TABLE gioi_han (
  khoa TEXT NOT NULL,
  phut INTEGER NOT NULL,
  dem INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (khoa, phut)
);
