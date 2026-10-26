-- Ke hoach Q2 (26/10/2026): DANG NHAP STUDIO - the "Tai khoan studio" + dong "dang nhap" o the An ninh. Migration BAT BIEN (xem 0001).
-- Moi dong = (email Access, IP, ngay gio Viet Nam): lan dau trong ngay + lan cuoi (Worker chi cap nhat lan_cuoi moi 10 phut mot isolate).
-- IP THO la du lieu ca nhan: chi quan-tri xem; cron xoa dong > 90 ngay (giong su_kien_an_ninh, QUYET_DINH 23/10).
CREATE TABLE dang_nhap_studio (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  ip TEXT NOT NULL DEFAULT '',
  quoc_gia TEXT,
  ua TEXT,
  ngay TEXT NOT NULL,
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  lan_cuoi TEXT NOT NULL DEFAULT (datetime('now')),
  so_lan INTEGER NOT NULL DEFAULT 1,
  UNIQUE (email, ip, ngay)
);
CREATE INDEX dang_nhap_studio_luc ON dang_nhap_studio (luc);
CREATE INDEX dang_nhap_studio_email ON dang_nhap_studio (email, luc);
CREATE INDEX nhat_ky_nguoi ON nhat_ky (nguoi, luc);
CREATE INDEX tin_hieu_luc ON tin_hieu (luc);
