-- Phase SEC2 (14/11/2026): AN NINH THOI GIAN THUC + BIEU DO. Migration BAT BIEN (xem 0001) - chi THEM bang / trigger / chi muc.
-- Loi thuan: src/loi/an-ninh-tong-hop.ts; tuyen: workers/api/src/an-ninh.ts (GET /api/studio/an-ninh/tong-hop, /chan-tb, /ve-truc-tiep).
--
-- an_ninh_tong: SO SU KIEN DA TONG HOP SAN theo moc thoi gian (bieu do doc bang nay, khong quet su_kien_an_ninh / tin_hieu moi lan mo).
--   buoc = 'gio' (moc = dau gio, giu 90 ngay - cung han su_kien_an_ninh) | '5p' (moc = dau khung 5 phut, giu 48 gio). Cron xoa dong cu.
--   nguon = 'may-chu' (su_kien_an_ninh, ca Worker api lan phong) | 'may-khach' (tin_hieu - trinh duyet tu bao, luon muc 'nghi').
--   moc / luc la chuoi UTC kieu D1 'YYYY-MM-DD HH:MM:SS' (so chuoi duoc). KHONG IP, KHONG ma thiet bi - chi dem.
-- Cong don bang TRIGGER sau INSERT: moi noi ghi su kien (api, phong, ca ban Worker cu chua deploy) deu duoc dem, cung giao dich voi dong
-- su kien (khong lech khi D1 loi giua chung), khong ton them mot luot goi D1.
CREATE TABLE an_ninh_tong (
  buoc TEXT NOT NULL CHECK (buoc IN ('gio', '5p')),
  moc TEXT NOT NULL CHECK (length(moc) = 19),
  nguon TEXT NOT NULL CHECK (nguon IN ('may-chu', 'may-khach')),
  muc TEXT NOT NULL CHECK (muc IN ('thong-tin', 'nghi', 'khach-la', 'chan')),
  so INTEGER NOT NULL DEFAULT 0 CHECK (so >= 0),
  PRIMARY KEY (buoc, moc, nguon, muc)
) WITHOUT ROWID;

CREATE TRIGGER an_ninh_tong_su_kien AFTER INSERT ON su_kien_an_ninh
BEGIN
  INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so) VALUES ('gio', substr(NEW.luc, 1, 13) || ':00:00', 'may-chu', NEW.muc, 1)
    ON CONFLICT (buoc, moc, nguon, muc) DO UPDATE SET so = so + 1;
  INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so)
    VALUES ('5p', substr(NEW.luc, 1, 14) || printf('%02d', (CAST(substr(NEW.luc, 15, 2) AS INTEGER) / 5) * 5) || ':00', 'may-chu', NEW.muc, 1)
    ON CONFLICT (buoc, moc, nguon, muc) DO UPDATE SET so = so + 1;
END;

CREATE TRIGGER an_ninh_tong_tin_hieu AFTER INSERT ON tin_hieu
BEGIN
  INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so) VALUES ('gio', substr(NEW.luc, 1, 13) || ':00:00', 'may-khach', 'nghi', 1)
    ON CONFLICT (buoc, moc, nguon, muc) DO UPDATE SET so = so + 1;
  INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so)
    VALUES ('5p', substr(NEW.luc, 1, 14) || printf('%02d', (CAST(substr(NEW.luc, 15, 2) AS INTEGER) / 5) * 5) || ':00', 'may-khach', 'nghi', 1)
    ON CONFLICT (buoc, moc, nguon, muc) DO UPDATE SET so = so + 1;
END;

-- Nap nguoc du lieu da co (90 ngay theo gio, 48 gio theo 5 phut) - bieu do co lich su ngay khi ap migration.
INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so)
  SELECT 'gio', substr(luc, 1, 13) || ':00:00', 'may-chu', muc, COUNT(*) FROM su_kien_an_ninh
  WHERE luc >= datetime('now', '-90 days') GROUP BY 2, 4;
INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so)
  SELECT 'gio', substr(luc, 1, 13) || ':00:00', 'may-khach', 'nghi', COUNT(*) FROM tin_hieu
  WHERE luc >= datetime('now', '-90 days') GROUP BY 2;
INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so)
  SELECT '5p', substr(luc, 1, 14) || printf('%02d', (CAST(substr(luc, 15, 2) AS INTEGER) / 5) * 5) || ':00', 'may-chu', muc, COUNT(*)
  FROM su_kien_an_ninh WHERE luc >= datetime('now', '-48 hours') GROUP BY 2, 4;
INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so)
  SELECT '5p', substr(luc, 1, 14) || printf('%02d', (CAST(substr(luc, 15, 2) AS INTEGER) / 5) * 5) || ':00', 'may-khach', 'nghi', COUNT(*)
  FROM tin_hieu WHERE luc >= datetime('now', '-48 hours') GROUP BY 2;

-- Bieu do "chan theo ma thiet bi" (AN-A) loc vi_pham_tan_suat theo luc + loai: chi muc vi_pham_tan_suat_luc (0023) da du.
-- Loc theo quoc gia (bo loc studio, duong tho khi co loc chi tiet): chi muc moi.
CREATE INDEX su_kien_an_ninh_quoc_gia ON su_kien_an_ninh (quoc_gia, luc);
