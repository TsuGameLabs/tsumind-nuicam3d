-- Danh tinh (dot 4, Phase E1): thiet bi (khach) + tai khoan (Google / Zalo / Facebook sau). Migration BAT BIEN (xem 0001).
CREATE TABLE tai_khoan (
  id TEXT PRIMARY KEY,
  nha_cung_cap TEXT NOT NULL CHECK (nha_cung_cap IN ('google', 'zalo', 'facebook')),
  ma_ngoai TEXT NOT NULL,
  ten TEXT,
  tao_luc TEXT NOT NULL DEFAULT (datetime('now')),
  bi_khoa_den TEXT
);
CREATE UNIQUE INDEX tai_khoan_ngoai ON tai_khoan (nha_cung_cap, ma_ngoai);

CREATE TABLE thiet_bi (
  id TEXT PRIMARY KEY,
  ten TEXT NOT NULL,
  trinh_duyet TEXT,
  tao_luc TEXT NOT NULL DEFAULT (datetime('now')),
  lan_cuoi TEXT NOT NULL DEFAULT (datetime('now')),
  tai_khoan_id TEXT REFERENCES tai_khoan (id),
  bi_khoa_den TEXT
);
CREATE INDEX thiet_bi_tai_khoan ON thiet_bi (tai_khoan_id);

-- State + PKCE verifier cua luot dang nhap dang do (song 10 phut).
CREATE TABLE dang_nhap_tam (
  state TEXT PRIMARY KEY,
  verifier TEXT NOT NULL,
  thiet_bi_id TEXT NOT NULL,
  tao_luc TEXT NOT NULL DEFAULT (datetime('now'))
);
