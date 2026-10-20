-- Bao loi tro choi (20/10/2026, sau loi production "Maximum call stack size exceeded" luc khoi dong): trang gui bao cao loi ve
-- Worker rieng (POST /api/bao-loi), gom theo khoa = SHA-256 (thong diep bo so + dong ngan xep dau + ban + giai doan) -> moi loi
-- mot dong + so lan. KHONG du lieu ca nhan: khong IP, khong thiet bi, User-Agent rut ve "trinh duyet + he dieu hanh".
-- Quan tri / giam sat xem o trang quan tri studio (/api/studio/bao-loi). Cron xoa dong khong lap lai sau 30 ngay. Migration BAT BIEN.
CREATE TABLE bao_loi (
  khoa TEXT PRIMARY KEY,
  loai TEXT NOT NULL,
  thong_diep TEXT NOT NULL,
  ngan_xep TEXT NOT NULL DEFAULT '',
  giai_doan TEXT NOT NULL,
  ban TEXT NOT NULL DEFAULT '',
  trinh_duyet TEXT NOT NULL DEFAULT '',
  an_toan INTEGER NOT NULL DEFAULT 0,
  khong_chan INTEGER NOT NULL DEFAULT 0,
  so_lan INTEGER NOT NULL DEFAULT 1,
  lan_dau TEXT NOT NULL DEFAULT (datetime('now')),
  lan_cuoi TEXT NOT NULL DEFAULT (datetime('now')),
  trang_thai TEXT NOT NULL DEFAULT 'moi' CHECK (trang_thai IN ('moi', 'da-sua', 'bo-qua'))
);
CREATE INDEX bao_loi_lan_cuoi ON bao_loi (trang_thai, lan_cuoi);
