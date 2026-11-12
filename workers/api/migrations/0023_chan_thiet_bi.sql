-- Phase AN-A (12/11/2026): MA THIET BI + CHAN LEO THANG. Migration BAT BIEN (xem 0001) - chi THEM bang / cot, khong sua bang cu.
-- Ma thiet bi = 8 ky tu Crockford (HMAC bi mat Worker cua tin hieu chung trinh duyet + tien to IP), loi thuan src/loi/ma-thiet-bi.ts.
-- KHONG luu chuoi tin hieu tho - chi luu ma.

-- vi_pham_tan_suat: moi lan mot ma / IP vuot nguong trong cua so 60 s (Worker dem trong isolate, CHI ghi D1 khi vi pham).
-- loai: api (request API / phut), trang (luot tai trang / phut), ip (mot IP vuot heSoIp x nguong), tay (quan tri chan bang tay).
-- muc = bac chan da ap cho lan nay (1..4). IP tho la du lieu ca nhan: cron xoa dong > 90 ngay (cung han su_kien_an_ninh).
CREATE TABLE vi_pham_tan_suat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma_tb TEXT CHECK (ma_tb IS NULL OR length(ma_tb) = 8),
  ip TEXT CHECK (ip IS NULL OR length(ip) <= 64),
  loai TEXT NOT NULL CHECK (loai IN ('api', 'trang', 'ip', 'tay')),
  dem INTEGER NOT NULL DEFAULT 0,
  muc INTEGER NOT NULL CHECK (muc BETWEEN 1 AND 4),
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (ma_tb IS NOT NULL OR ip IS NOT NULL)
);
CREATE INDEX vi_pham_tan_suat_ma ON vi_pham_tan_suat (ma_tb, luc);
CREATE INDEX vi_pham_tan_suat_ip ON vi_pham_tan_suat (ip, luc);
CREATE INDEX vi_pham_tan_suat_luc ON vi_pham_tan_suat (luc);

-- chan_thiet_bi: trang thai chan HIEN TAI cua mot ma (mot dong / ma; lich su o vi_pham_tan_suat + kiem_toan).
-- het_han: luc tu mo. chi_quan_tri = 1 (bac 4) -> chi vai tro quan-tri mo som duoc. Mo som: dat het_han = luc mo + mo_boi / mo_ly_do.
-- Worker doc cac dong con han moi 30 s / isolate (khong doc D1 moi request).
CREATE TABLE chan_thiet_bi (
  ma_tb TEXT PRIMARY KEY CHECK (length(ma_tb) = 8),
  muc INTEGER NOT NULL CHECK (muc BETWEEN 1 AND 4),
  het_han TEXT NOT NULL,
  chi_quan_tri INTEGER NOT NULL DEFAULT 0 CHECK (chi_quan_tri IN (0, 1)),
  ly_do TEXT CHECK (ly_do IS NULL OR length(ly_do) <= 200),
  boi TEXT NOT NULL CHECK (length(boi) BETWEEN 1 AND 200),
  tao_luc TEXT NOT NULL DEFAULT (datetime('now')),
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now')),
  mo_boi TEXT CHECK (mo_boi IS NULL OR length(mo_boi) <= 200),
  mo_ly_do TEXT CHECK (mo_ly_do IS NULL OR length(mo_ly_do) <= 200),
  mo_luc TEXT
);
CREATE INDEX chan_thiet_bi_het_han ON chan_thiet_bi (het_han);

-- Thuy van: ma hien tren man hinh nay la MA THIET BI (truoc AN-A la ma ngau nhien moi phien). truy_vet.ma van la khoa phien;
-- ma_tb de studio "Tra ma thuy van" tim duoc theo ma thiet bi.
ALTER TABLE truy_vet ADD COLUMN ma_tb TEXT;
CREATE INDEX truy_vet_ma_tb ON truy_vet (ma_tb, tao_luc);
