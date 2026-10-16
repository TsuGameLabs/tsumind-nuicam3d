-- To cao + tam khoa + khang nghi (dot 4, Phase G3). Migration BAT BIEN (xem 0001).
ALTER TABLE thiet_bi ADD COLUMN ly_do_khoa TEXT;
CREATE TABLE to_cao (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nguoi_to TEXT NOT NULL,
  nguoi_bi TEXT NOT NULL,
  ly_do TEXT NOT NULL,
  ngay TEXT NOT NULL,
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (nguoi_to, nguoi_bi, ngay)
);
CREATE INDEX to_cao_nguoi_bi ON to_cao (nguoi_bi, luc);
CREATE TABLE khang_nghi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  thiet_bi_id TEXT NOT NULL,
  noi_dung TEXT NOT NULL,
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  trang_thai TEXT NOT NULL DEFAULT 'cho' CHECK (trang_thai IN ('cho', 'chap-nhan', 'bac'))
);
