-- Ke hoach Q1 (23/10/2026): GIAM SAT NGUOI CHOI & THIET BI. Migration BAT BIEN (xem 0001).
-- truy_cap: GOP theo (thiet bi, IP da bam, ngay gio VN) - moi lan mo tro choi / tao thiet bi / xin ve phong chi tang so_lan, khong
-- them dong. ip_bam = SHA-256(PHIEN_KHOA:ip) cat 16 ky tu (cung ham bamIp cua gioi-han.ts). IP THO la du lieu ca nhan: chi quan-tri /
-- giam-sat xem; cron > 90 ngay -> ip = NULL (giu ip_bam de loc "cung IP"), > 365 ngay -> xoa dong.
CREATE TABLE truy_cap (
  thiet_bi_id TEXT NOT NULL,
  ip_bam TEXT NOT NULL,
  ngay TEXT NOT NULL,
  ip TEXT,
  quoc_gia TEXT,
  asn TEXT,
  he_dieu_hanh TEXT,
  trinh_duyet TEXT,
  phien_ban TEXT,
  so_lan INTEGER NOT NULL DEFAULT 1,
  dau_luc TEXT NOT NULL DEFAULT (datetime('now')),
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (thiet_bi_id, ip_bam, ngay)
);
CREATE INDEX truy_cap_ip_bam ON truy_cap (ip_bam, luc);
CREATE INDEX truy_cap_luc ON truy_cap (luc);

-- Tom tat lan truy cap cuoi tren thiet_bi (bang Nguoi choi cua studio khong phai gop truy_cap moi dong). trinh_duyet (0003) la UA
-- tho luc tao -> ten gon o trinh_duyet_gon. xoa_luc: xoa MEM (studio) - thiet bi khong con dung duoc, du lieu ca nhan da don.
ALTER TABLE thiet_bi ADD COLUMN ip_cuoi TEXT;
ALTER TABLE thiet_bi ADD COLUMN ip_bam_cuoi TEXT;
ALTER TABLE thiet_bi ADD COLUMN quoc_gia TEXT;
ALTER TABLE thiet_bi ADD COLUMN he_dieu_hanh TEXT;
ALTER TABLE thiet_bi ADD COLUMN trinh_duyet_gon TEXT;
ALTER TABLE thiet_bi ADD COLUMN phien_ban TEXT;
ALTER TABLE thiet_bi ADD COLUMN xoa_luc TEXT;
CREATE INDEX thiet_bi_lan_cuoi ON thiet_bi (lan_cuoi);
CREATE INDEX thiet_bi_ip_bam_cuoi ON thiet_bi (ip_bam_cuoi);
