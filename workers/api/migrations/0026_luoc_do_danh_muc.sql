-- Phase ST7 (13/11/2026): TRINH DUNG FORM DAY DU - LUOC DO TRUONG + DANH MUC DROPDOWN CO PHIEN BAN. Migration BAT BIEN (xem 0001) -
-- chi THEM bang / cot. Loi thuan: src/loi/luoc-do-form.ts; tuyen: workers/api/src/luoc-do.ts.
-- luoc_do: moi lan XUAT BAN mot dong (loai tai nguyen, phien ban tang dan); ban hien hanh = phien ban lon nhat. Hoan tac = xuat ban
--   lai noi dung ban cu thanh phien ban MOI (tu_ban = ban goc) - lich su khong bao gio bi sua.
-- danh_muc: moi lan luu mot bo dropdown = mot dong (bo, phien ban); muc la mang JSON [{ma, nhan, an}]. Bo he thong (loai-dia-danh,
--   kieu-cong-trinh) chua co dong thi Worker dung goc trong ma (khong chen du lieu mau o day - mot nguon).
-- don_vi.thuoc_tinh: truong TUY BIEN cua co quan, don vi (dia_danh da co tu 0013).
CREATE TABLE luoc_do (
  loai TEXT NOT NULL CHECK (length(loai) <= 20),
  phien_ban INTEGER NOT NULL CHECK (phien_ban >= 1),
  noi_dung TEXT NOT NULL CHECK (length(noi_dung) <= 65536),
  ghi_chu TEXT CHECK (ghi_chu IS NULL OR length(ghi_chu) <= 300),
  tu_ban INTEGER,
  nguoi TEXT NOT NULL,
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (loai, phien_ban)
);
CREATE TABLE danh_muc (
  bo TEXT NOT NULL CHECK (length(bo) <= 40),
  phien_ban INTEGER NOT NULL CHECK (phien_ban >= 1),
  nhan TEXT NOT NULL CHECK (length(nhan) <= 80),
  muc TEXT NOT NULL CHECK (length(muc) <= 32768),
  da_xoa INTEGER NOT NULL DEFAULT 0 CHECK (da_xoa IN (0, 1)),
  ghi_chu TEXT CHECK (ghi_chu IS NULL OR length(ghi_chu) <= 300),
  nguoi TEXT NOT NULL,
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (bo, phien_ban)
);
ALTER TABLE don_vi ADD COLUMN thuoc_tinh TEXT NOT NULL DEFAULT '{}';
