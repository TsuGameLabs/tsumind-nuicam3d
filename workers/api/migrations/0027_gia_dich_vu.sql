-- Phase ST8 (13/11/2026): GIA DICH VU + NHAN SU DICH VU. Migration BAT BIEN (xem 0001) - chi THEM bang. Loi thuan:
-- src/loi/gia-dich-vu.ts; tuyen: workers/api/src/dich-vu.ts.
-- dich_vu: muc dich vu (form theo luoc do ST7 loai 'dich-vu', thuoc tinh tuy bien trong thuoc_tinh). Muc HE THONG (cap treo, cong
--   vien nuoc - ma co dinh tro choi hieu) chua co dong thi Worker dung goc trong ma (khong chen du lieu mau o day - mot nguon).
--   Xoa muc rieng = da_xoa 1 (lich su gia van con de doi chieu).
-- gia_dich_vu: moi lan dat gia MOT dong (gia VND nguyen, ngay ap dung YYYY-MM-DD gio Viet Nam, ghi chu thoi diem). Gia dang hieu
--   luc = dong chua huy co ngay_ap_dung <= hom nay lon nhat (cung ngay: id lon hon). Dong da / dang ap dung KHONG sua; dong ngay
--   tuong lai chi duoc HUY (huy = 1). Khong khoa ngoai toi dich_vu: muc he thong co the chua co dong.
-- nhan_su_dich_vu: so nguoi / xe tung nghe cho doi NPC dich vu (NPC2); nghe co dinh trong ma.
CREATE TABLE dich_vu (
  ma TEXT PRIMARY KEY CHECK (length(ma) <= 40),
  ten TEXT NOT NULL CHECK (length(ten) <= 120),
  nhom TEXT NOT NULL CHECK (length(nhom) <= 40),
  don_vi TEXT NOT NULL CHECK (length(don_vi) <= 40),
  mo_ta TEXT CHECK (mo_ta IS NULL OR length(mo_ta) <= 1000),
  thu_tu INTEGER NOT NULL DEFAULT 0,
  hien_thi INTEGER NOT NULL DEFAULT 1 CHECK (hien_thi IN (0, 1)),
  thuoc_tinh TEXT NOT NULL DEFAULT '{}' CHECK (length(thuoc_tinh) <= 16384),
  da_xoa INTEGER NOT NULL DEFAULT 0 CHECK (da_xoa IN (0, 1)),
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE gia_dich_vu (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dich_vu TEXT NOT NULL CHECK (length(dich_vu) <= 40),
  gia INTEGER NOT NULL CHECK (gia >= 0 AND gia <= 100000000),
  ngay_ap_dung TEXT NOT NULL CHECK (length(ngay_ap_dung) = 10),
  ghi_chu TEXT CHECK (ghi_chu IS NULL OR length(ghi_chu) <= 300),
  huy INTEGER NOT NULL DEFAULT 0 CHECK (huy IN (0, 1)),
  nguoi TEXT NOT NULL,
  luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX gia_dich_vu_theo_muc ON gia_dich_vu (dich_vu, ngay_ap_dung, id);
CREATE TABLE nhan_su_dich_vu (
  nghe TEXT PRIMARY KEY CHECK (length(nghe) <= 40),
  so_luong INTEGER NOT NULL CHECK (so_luong >= 0 AND so_luong <= 20),
  nguoi TEXT NOT NULL,
  luc TEXT NOT NULL DEFAULT (datetime('now'))
);
