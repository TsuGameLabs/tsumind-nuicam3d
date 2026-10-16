-- Luoc do v1 cua may chu tro choi 3D (dot 4, Phase C1). Migration BAT BIEN: da ap dung thi KHONG sua (ke ca chu thich) - tao tep moi.
-- Ma bam cua moi tep ghi o `migrations/MA_BAM.txt`, phep thu `dot-4-c1.test.ts` kiem.
-- CHI chua BAN CONG KHAI: sdt don vi chi chep khi `hien_sdt` bat; nhan su chi chep khi `hien_danh_ba` bat VA nguoi do `cong_khai`.

CREATE TABLE dia_danh (
  ma TEXT PRIMARY KEY,
  ten TEXT NOT NULL,
  loai TEXT NOT NULL,
  vi_do REAL NOT NULL CHECK (vi_do BETWEEN -90 AND 90),
  kinh_do REAL NOT NULL CHECK (kinh_do BETWEEN -180 AND 180),
  mo_ta TEXT,
  lien_ket TEXT CHECK (lien_ket IS NULL OR lien_ket LIKE 'http://%' OR lien_ket LIKE 'https://%'),
  thu_tu INTEGER NOT NULL DEFAULT 0,
  hien_thi INTEGER NOT NULL DEFAULT 1 CHECK (hien_thi IN (0, 1)),
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE don_vi (
  ma TEXT PRIMARY KEY,
  ten TEXT NOT NULL,
  loai TEXT,
  kieu TEXT,
  dia_chi TEXT,
  gio_lam_viec TEXT,
  vi_do REAL NOT NULL CHECK (vi_do BETWEEN -90 AND 90),
  kinh_do REAL NOT NULL CHECK (kinh_do BETWEEN -180 AND 180),
  mo_ta TEXT,
  sdt TEXT,
  thu_tu INTEGER NOT NULL DEFAULT 0,
  hien_thi INTEGER NOT NULL DEFAULT 1 CHECK (hien_thi IN (0, 1)),
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE nhan_su (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  don_vi_ma TEXT NOT NULL REFERENCES don_vi (ma) ON DELETE CASCADE,
  ho_ten TEXT NOT NULL,
  chuc_vu TEXT,
  sdt TEXT,
  thu_tu INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX nhan_su_don_vi ON nhan_su (don_vi_ma);

CREATE TABLE cau_hinh (
  khoa TEXT PRIMARY KEY,
  gia_tri TEXT NOT NULL,
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Nhat ky quan tri CHI THEM (C3 dung): trigger chan sua / xoa.
CREATE TABLE nhat_ky (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  nguoi TEXT NOT NULL,
  hanh_dong TEXT NOT NULL,
  doi_tuong TEXT,
  chi_tiet TEXT
);
CREATE TRIGGER nhat_ky_khong_sua BEFORE UPDATE ON nhat_ky BEGIN SELECT RAISE(ABORT, 'nhat ky chi them'); END;
CREATE TRIGGER nhat_ky_khong_xoa BEFORE DELETE ON nhat_ky BEGIN SELECT RAISE(ABORT, 'nhat ky chi them'); END;
