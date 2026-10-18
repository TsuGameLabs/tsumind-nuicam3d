-- Bao sai canh bao (dot 8 P2, Y15): nguoi choi bam "Bao sai" tren the nhac vi pham -> ly do -> bien tap vien xem / danh dau da xu ly
-- o studio. Migration BAT BIEN (xem 0001). Khong luu IP; thiet_bi_id co the NULL (chua co cookie thiet bi).
CREATE TABLE bao_sai (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  thiet_bi_id TEXT,
  loai TEXT NOT NULL,
  ten_duong TEXT,
  ly_do TEXT NOT NULL,
  x REAL NOT NULL,
  z REAL NOT NULL,
  toc_do INTEGER,
  gioi_han INTEGER,
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  trang_thai TEXT NOT NULL DEFAULT 'cho' CHECK (trang_thai IN ('cho', 'da-xu-ly', 'bo-qua')),
  ghi_chu TEXT,
  nguoi_xu_ly TEXT,
  xu_ly_luc TEXT
);
CREATE INDEX bao_sai_trang_thai ON bao_sai (trang_thai, luc);
