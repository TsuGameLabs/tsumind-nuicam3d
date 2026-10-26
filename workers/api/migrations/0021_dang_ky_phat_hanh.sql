-- Dang ky nhan tin phat hanh (ke hoach G2, 26/10/2026): bieu mau o trang gioi thieu 3d.xanuicam.vn (POST /api/dang-ky-phat-hanh).
-- Mot email mot dong; dang ky lai thi GOP nen tang. `nen_tang` dang ',windows,linux,' (src/loi/dang-ky.ts). KHONG IP, khong thiet bi.
-- Quan tri studio: danh sach / CSV / xoa / "da bao phat hanh <nen tang>" (go nen tang do, dong het nen tang thi xoa).
-- Cron xoa dong khong dang ky lai qua 12 thang. Migration BAT BIEN.
CREATE TABLE dang_ky_phat_hanh (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  ten TEXT NOT NULL DEFAULT '',
  nen_tang TEXT NOT NULL,
  ngon_ngu TEXT NOT NULL DEFAULT 'vi' CHECK (ngon_ngu IN ('vi', 'en')),
  tao_luc TEXT NOT NULL DEFAULT (datetime('now')),
  sua_luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX dang_ky_phat_hanh_sua_luc ON dang_ky_phat_hanh (sua_luc);
