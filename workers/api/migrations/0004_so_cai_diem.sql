-- So cai diem + cua hang + goi noi dung (dot 4, Phase E2). Migration BAT BIEN (xem 0001).
CREATE TABLE so_cai (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  su_kien TEXT NOT NULL UNIQUE,
  chu TEXT NOT NULL,
  thiet_bi_id TEXT NOT NULL,
  loai TEXT NOT NULL CHECK (loai IN ('thuong', 'y-thuc', 'xp')),
  diem INTEGER NOT NULL,
  ly_do TEXT,
  luc_mk INTEGER NOT NULL,
  ghi_luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX so_cai_chu ON so_cai (chu, loai);
CREATE INDEX so_cai_chu_luc ON so_cai (chu, luc_mk);
CREATE TRIGGER so_cai_khong_sua BEFORE UPDATE ON so_cai BEGIN SELECT RAISE(ABORT, 'so cai chi them'); END;
CREATE TRIGGER so_cai_khong_xoa BEFORE DELETE ON so_cai BEGIN SELECT RAISE(ABORT, 'so cai chi them'); END;

-- Goi noi dung da xuat ban: `noi_dung` = goi gui may khach (KHONG co dap an), `dap_an` = {maCau: {dapAn, doKho}} chi may chu giu.
CREATE TABLE goi_noi_dung (
  bam TEXT PRIMARY KEY,
  noi_dung TEXT NOT NULL,
  dap_an TEXT NOT NULL,
  xuat_ban_luc TEXT NOT NULL DEFAULT (datetime('now')),
  nguoi TEXT NOT NULL,
  moi_nhat INTEGER NOT NULL DEFAULT 0 CHECK (moi_nhat IN (0, 1))
);
CREATE UNIQUE INDEX goi_noi_dung_mot_moi_nhat ON goi_noi_dung (moi_nhat) WHERE moi_nhat = 1;

CREATE TABLE vat_pham (
  ma TEXT PRIMARY KEY,
  ten TEXT NOT NULL,
  mo_ta TEXT,
  gia INTEGER NOT NULL CHECK (gia > 0),
  loai TEXT NOT NULL CHECK (loai IN ('danh-hieu', 'trang-phuc', 'du', 'xe')),
  ban INTEGER NOT NULL DEFAULT 1
);
INSERT INTO vat_pham (ma, ten, mo_ta, gia, loai) VALUES
  ('dh-guong-mau-giao-thong', 'Người tham gia giao thông gương mẫu', 'Danh hiệu hiện trong thẻ Tài khoản.', 200, 'danh-hieu'),
  ('dh-hieu-biet-dia-phuong', 'Am hiểu Núi Cấm', 'Danh hiệu cho người trả lời đúng nhiều câu về địa phương.', 300, 'danh-hieu'),
  ('dh-nha-tham-hiem', 'Nhà thám hiểm Thất Sơn', 'Danh hiệu cho người đi khắp xã.', 500, 'danh-hieu');

CREATE TABLE so_huu (
  chu TEXT NOT NULL,
  ma TEXT NOT NULL REFERENCES vat_pham (ma),
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (chu, ma)
);
