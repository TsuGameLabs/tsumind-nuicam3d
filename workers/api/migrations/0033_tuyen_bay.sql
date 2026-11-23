-- Phase SEC5 (23/11/2026): TUYEN BAY (honeypot) - SPEC-SEC-2026-V2 muc 3.7 / 4.4. Migration BAT BIEN (xem 0001).
-- vi_pham_tan_suat (0023) them loai 'bay': mot luot goi duong bay (/api/admin, /wp-login.php, /x.php...) = mot vi pham, chan BAC 2
-- (1 gio) theo ma thiet bi khi co cookie __Host-tb, khong thi quy tac chan_ip boi = 'tu-dong'. CHECK cu khong noi duoc trong SQLite
-- -> dung lai bang (cung cach 0022 / 0032): bang moi + copy du lieu + doi ten + tao lai dung ba chi muc cua 0023.
-- Khong trigger / view nao tham chieu bang nay (chi mot ghi chu o 0030), nen khong phai tao lai gi them.
CREATE TABLE vi_pham_tan_suat_moi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma_tb TEXT CHECK (ma_tb IS NULL OR length(ma_tb) = 8),
  ip TEXT CHECK (ip IS NULL OR length(ip) <= 64),
  loai TEXT NOT NULL CHECK (loai IN ('api', 'trang', 'ip', 'tay', 'bay')),
  dem INTEGER NOT NULL DEFAULT 0,
  muc INTEGER NOT NULL CHECK (muc BETWEEN 1 AND 4),
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (ma_tb IS NOT NULL OR ip IS NOT NULL)
);
INSERT INTO vi_pham_tan_suat_moi (id, ma_tb, ip, loai, dem, muc, luc)
  SELECT id, ma_tb, ip, loai, dem, muc, luc FROM vi_pham_tan_suat;
DROP TABLE vi_pham_tan_suat;
ALTER TABLE vi_pham_tan_suat_moi RENAME TO vi_pham_tan_suat;
CREATE INDEX vi_pham_tan_suat_ma ON vi_pham_tan_suat (ma_tb, luc);
CREATE INDEX vi_pham_tan_suat_ip ON vi_pham_tan_suat (ip, luc);
CREATE INDEX vi_pham_tan_suat_luc ON vi_pham_tan_suat (luc);
