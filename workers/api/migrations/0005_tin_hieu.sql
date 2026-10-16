-- Tin hieu bat thuong tu may khach (dot 4, Phase G1, Q3): chi GHI NHAN de giam sat (G3), khong khoa ai. Migration BAT BIEN (xem 0001).
CREATE TABLE tin_hieu (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  thiet_bi_id TEXT,
  loai TEXT NOT NULL,
  chi_tiet TEXT,
  luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX tin_hieu_thiet_bi ON tin_hieu (thiet_bi_id, loai, luc);
