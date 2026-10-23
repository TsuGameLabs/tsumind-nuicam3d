-- Ke hoach B3 (23/10/2026): KHACH LA (phan mem / terminal goi may chu) + CHAN IP. Migration BAT BIEN (xem 0001).
-- su_kien_an_ninh: moi dong mot su kien (khach la, tuyen ghi bi tu choi, IP bi chan, vuot tan suat, nguon la o phong choi).
-- Worker chong lap trong isolate (cung ip + loai + tuyen 10 phut chi ghi mot lan). IP THO la du lieu ca nhan: chi quan-tri /
-- giam-sat xem; cron xoa dong > 90 ngay (QUYET_DINH 23/10). Thiet bi / IP co su kien muc nghi / khach-la 7 ngay -> thuy van Tu dong.
CREATE TABLE su_kien_an_ninh (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loai TEXT NOT NULL,
  muc TEXT NOT NULL CHECK (muc IN ('thong-tin', 'nghi', 'khach-la', 'chan')),
  ip TEXT,
  quoc_gia TEXT,
  thiet_bi_id TEXT,
  tuyen TEXT,
  ua TEXT,
  chi_tiet TEXT,
  luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX su_kien_an_ninh_luc ON su_kien_an_ninh (luc);
CREATE INDEX su_kien_an_ninh_ip ON su_kien_an_ninh (ip, luc);
CREATE INDEX su_kien_an_ninh_thiet_bi ON su_kien_an_ninh (thiet_bi_id, luc);

-- chan_ip: MOT trong hai (cidr = IP don hoac mang dang chuan cua src/loi/khach-la.ts chuanHoaCidr; quoc_gia = ma ISO 2 chu cua
-- cf-ipcountry). het_han NULL = vinh vien (studio mac dinh 24 h vi NAT chung ca truong / quan). Worker api + phong doc bang nay
-- moi 60 s mot lan moi isolate (khong doc D1 moi yeu cau). Cron xoa dong het han > 90 ngay.
CREATE TABLE chan_ip (
  ma INTEGER PRIMARY KEY AUTOINCREMENT,
  cidr TEXT,
  quoc_gia TEXT,
  het_han TEXT,
  ly_do TEXT,
  boi TEXT NOT NULL,
  tao_luc TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK ((cidr IS NULL) <> (quoc_gia IS NULL))
);
CREATE INDEX chan_ip_het_han ON chan_ip (het_han);
