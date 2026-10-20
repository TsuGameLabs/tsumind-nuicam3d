-- Ranh gioi 7 ap (ke hoach M, 20/10/2026): MOI LAN LUU la mot ban BAT BIEN (noi_dung = BanRanhAp JSON, toa do CANH, ma bam SHA-256).
-- Vong doi: nhap -> cho-duyet -> da-duyet | tra-lai. Toi da MOT ban cong_bo = 1 (API cong khai /api/ban-do/v1/ap + trang nhung):
--   da-duyet + cong_bo  -> trang thai DA_DUYET (co can cu phap ly)
--   nhap / cho-duyet + cong_bo -> trang thai TAM (nguoi dung dong y 20/10: hien ranh TAM kem dau "chua duyet")
-- Khong ban nao cong_bo -> API lui ve ban TAM dung tu OSM trong goi (public/data/ranh-ap.json). Migration BAT BIEN (xem 0001).
CREATE TABLE ranh_ap_ban (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bam TEXT NOT NULL,
  noi_dung TEXT NOT NULL,
  trang_thai TEXT NOT NULL DEFAULT 'nhap' CHECK (trang_thai IN ('nhap', 'cho-duyet', 'da-duyet', 'tra-lai')),
  cong_bo INTEGER NOT NULL DEFAULT 0 CHECK (cong_bo IN (0, 1)),
  ghi_chu TEXT NOT NULL DEFAULT '',
  so_loi INTEGER NOT NULL DEFAULT 0,
  so_canh_bao INTEGER NOT NULL DEFAULT 0,
  tao_boi TEXT NOT NULL,
  tao_luc TEXT NOT NULL DEFAULT (datetime('now')),
  xu_ly_boi TEXT,
  xu_ly_luc TEXT,
  ly_do TEXT,
  can_cu TEXT
);
CREATE UNIQUE INDEX ranh_ap_ban_mot_cong_bo ON ranh_ap_ban (cong_bo) WHERE cong_bo = 1;
CREATE INDEX ranh_ap_ban_moi ON ranh_ap_ban (id DESC);
