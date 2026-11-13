-- Phase ST9 (13/11/2026): TAI SAN & NHIEM VU (quan tri studio). Migration BAT BIEN (xem 0001) - chi THEM bang. Loi thuan:
-- src/loi/tai-san.ts; tuyen: workers/api/src/tai-san.ts. Form theo luoc do ST7 (loai 'vat-pham' / 'san-pham' / 'nhiem-vu'), thuoc
-- tinh tuy bien trong thuoc_tinh. Xoa = da_xoa 1 (nhiem vu cu / goi da xuat ban van doi chieu duoc). Khong chen du lieu mau.
-- vat_pham_the_gioi: vat pham dat trong the gioi (KHAC bang vat_pham cua cua hang diem). Co dinh tai (vi_do, kinh_do) hoac roi ngau
--   nhien so_luong cai trong ban_kinh m quanh do (vi tri theo ngay, tat dinh). Lich bat_tu / tat_sau: YYYY-MM-DD gio Viet Nam.
-- san_pham_dia_phuong: OCOP / dac san / dich vu dia phuong; GIA khong o day - dich_vu = ma muc Gia dich vu ST8 (khong khoa ngoai: muc
--   he thong cap treo co the chua co dong).
-- nhiem_vu: buoc = JSON [{loai: toi-diem | noi-chuyen | tra-loi | nhat | chup-anh, ...}] (dap an cau hoi chi o day + cot dap_an cua
--   goi_noi_dung khi xuat ban); phan thuong = diem thuong / XP so cai + danh_hieu (ma vat_pham loai 'danh-hieu').
-- Xuat ban: ghi muc taiSan vao goi_noi_dung (bang 0004) - khong them bang goi.
CREATE TABLE vat_pham_the_gioi (
  ma TEXT PRIMARY KEY CHECK (length(ma) <= 40),
  ten TEXT NOT NULL CHECK (length(ten) <= 120),
  mo_ta TEXT CHECK (mo_ta IS NULL OR length(mo_ta) <= 1000),
  anh TEXT CHECK (anh IS NULL OR length(anh) <= 200),
  mo_hinh TEXT CHECK (mo_hinh IS NULL OR length(mo_hinh) <= 40),
  vi_do REAL NOT NULL,
  kinh_do REAL NOT NULL,
  roi_ngau_nhien INTEGER NOT NULL DEFAULT 0 CHECK (roi_ngau_nhien IN (0, 1)),
  ban_kinh INTEGER NOT NULL DEFAULT 50 CHECK (ban_kinh >= 5 AND ban_kinh <= 2000),
  so_luong INTEGER NOT NULL DEFAULT 1 CHECK (so_luong >= 1 AND so_luong <= 50),
  bat_tu TEXT CHECK (bat_tu IS NULL OR length(bat_tu) = 10),
  tat_sau TEXT CHECK (tat_sau IS NULL OR length(tat_sau) = 10),
  thu_tu INTEGER NOT NULL DEFAULT 0,
  hien_thi INTEGER NOT NULL DEFAULT 1 CHECK (hien_thi IN (0, 1)),
  thuoc_tinh TEXT NOT NULL DEFAULT '{}' CHECK (length(thuoc_tinh) <= 16384),
  da_xoa INTEGER NOT NULL DEFAULT 0 CHECK (da_xoa IN (0, 1)),
  nguoi TEXT NOT NULL,
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE san_pham_dia_phuong (
  ma TEXT PRIMARY KEY CHECK (length(ma) <= 40),
  ten TEXT NOT NULL CHECK (length(ten) <= 120),
  loai TEXT NOT NULL CHECK (length(loai) <= 40),
  sao_ocop INTEGER CHECK (sao_ocop IS NULL OR (sao_ocop >= 3 AND sao_ocop <= 5)),
  mo_ta TEXT CHECK (mo_ta IS NULL OR length(mo_ta) <= 1000),
  anh TEXT CHECK (anh IS NULL OR length(anh) <= 200),
  dich_vu TEXT CHECK (dich_vu IS NULL OR length(dich_vu) <= 40),
  noi_ban TEXT CHECK (noi_ban IS NULL OR length(noi_ban) <= 200),
  vi_do REAL,
  kinh_do REAL,
  thu_tu INTEGER NOT NULL DEFAULT 0,
  hien_thi INTEGER NOT NULL DEFAULT 1 CHECK (hien_thi IN (0, 1)),
  thuoc_tinh TEXT NOT NULL DEFAULT '{}' CHECK (length(thuoc_tinh) <= 16384),
  da_xoa INTEGER NOT NULL DEFAULT 0 CHECK (da_xoa IN (0, 1)),
  nguoi TEXT NOT NULL,
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE nhiem_vu (
  ma TEXT PRIMARY KEY CHECK (length(ma) <= 40),
  ten TEXT NOT NULL CHECK (length(ten) <= 120),
  mo_ta TEXT CHECK (mo_ta IS NULL OR length(mo_ta) <= 1000),
  buoc TEXT NOT NULL CHECK (length(buoc) <= 32768),
  thuong_diem INTEGER NOT NULL DEFAULT 0 CHECK (thuong_diem >= 0 AND thuong_diem <= 500),
  thuong_xp INTEGER NOT NULL DEFAULT 0 CHECK (thuong_xp >= 0 AND thuong_xp <= 1000),
  danh_hieu TEXT CHECK (danh_hieu IS NULL OR length(danh_hieu) <= 40),
  bat_tu TEXT CHECK (bat_tu IS NULL OR length(bat_tu) = 10),
  tat_sau TEXT CHECK (tat_sau IS NULL OR length(tat_sau) = 10),
  thu_tu INTEGER NOT NULL DEFAULT 0,
  hien_thi INTEGER NOT NULL DEFAULT 1 CHECK (hien_thi IN (0, 1)),
  thuoc_tinh TEXT NOT NULL DEFAULT '{}' CHECK (length(thuoc_tinh) <= 16384),
  da_xoa INTEGER NOT NULL DEFAULT 0 CHECK (da_xoa IN (0, 1)),
  nguoi TEXT NOT NULL,
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now'))
);
