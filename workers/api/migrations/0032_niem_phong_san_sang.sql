-- Phase SEC4 (16/11/2026): AN NINH HOAN THIEN (= AN4 + SPEC MON-02 / MON-06 / DAT-04). Migration BAT BIEN (xem 0001).
--  * niem_kiem_toan: CHUOI BAM nhat ky kiem toan (lo thuan src/loi/niem-phong.ts). Moi niem = mot khoang id kiem_toan [tu_id, den_id],
--    bam = SHA-256 noi tiep tung dong tu bam cua niem truoc. CHI THEM: khong xoa; chi duoc dien r2_luc MOT lan (sau khi ghi ban sao R2).
--    Khong dung trigger tren kiem_toan (Worker cron tinh bam - SQLite khong co SHA-256) nen khong dung trigger canh_bao_cau_hinh (0031).
--  * san_sang: mau theo doi san sang 15 phut / muc tieu (trang, api, phong) - giu 35 ngay (cron don).
--  * sao_luu_bam: SHA-256 + co cua ban sao luu hang ngay o R2 + ket qua lan KIEM (dien tap khoi phuc) gan nhat.
--  * canh_bao_an_ninh: them loai 'san-sang' (mat / phuc hoi san sang) + 'toan-ven' (chuoi kiem toan / ban sao luu hong). CHECK cu khong
--    noi duoc -> dung lai bang (cung cach 0022). Trigger canh_bao_cau_hinh (0031) tham chieu bang nay: xoa truoc, tao lai nguyen van.
CREATE TABLE niem_kiem_toan (
  den_id INTEGER PRIMARY KEY,
  tu_id INTEGER NOT NULL CHECK (tu_id <= den_id),
  so_dong INTEGER NOT NULL CHECK (so_dong BETWEEN 1 AND 500),
  bam_truoc TEXT NOT NULL CHECK (length(bam_truoc) = 64),
  bam TEXT NOT NULL CHECK (length(bam) = 64),
  luc_dau TEXT NOT NULL,
  luc_cuoi TEXT NOT NULL,
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  r2_luc TEXT
);
CREATE TRIGGER niem_kiem_toan_khong_xoa BEFORE DELETE ON niem_kiem_toan BEGIN SELECT RAISE(ABORT, 'niem kiem toan chi them'); END;
CREATE TRIGGER niem_kiem_toan_khong_sua BEFORE UPDATE ON niem_kiem_toan
WHEN OLD.r2_luc IS NOT NULL OR NEW.r2_luc IS NULL OR NEW.den_id IS NOT OLD.den_id OR NEW.tu_id IS NOT OLD.tu_id
  OR NEW.so_dong IS NOT OLD.so_dong OR NEW.bam_truoc IS NOT OLD.bam_truoc OR NEW.bam IS NOT OLD.bam
  OR NEW.luc_dau IS NOT OLD.luc_dau OR NEW.luc_cuoi IS NOT OLD.luc_cuoi OR NEW.luc IS NOT OLD.luc
BEGIN SELECT RAISE(ABORT, 'niem kiem toan chi them'); END;

CREATE TABLE san_sang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  muc TEXT NOT NULL CHECK (muc IN ('trang', 'api', 'phong')),
  tt TEXT NOT NULL CHECK (tt IN ('tot', 'cham', 'hong')),
  ma INTEGER,
  ms INTEGER NOT NULL DEFAULT 0,
  luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX san_sang_muc ON san_sang (muc, id);
CREATE INDEX san_sang_luc ON san_sang (luc);

CREATE TABLE sao_luu_bam (
  khoa TEXT PRIMARY KEY CHECK (length(khoa) <= 80),
  bam TEXT NOT NULL CHECK (length(bam) = 64),
  co INTEGER NOT NULL,
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  kiem_luc TEXT,
  kiem_boi TEXT,
  kiem_ket_qua TEXT CHECK (kiem_ket_qua IS NULL OR length(kiem_ket_qua) <= 2000)
);

DROP TRIGGER canh_bao_cau_hinh;
CREATE TABLE canh_bao_an_ninh_moi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loai TEXT NOT NULL CHECK (loai IN ('nguong', 'dang-nhap-la', 'cau-hinh', 'san-sang', 'toan-ven')),
  muc TEXT NOT NULL CHECK (muc IN ('thong-tin', 'nghi', 'khach-la', 'chan')),
  so INTEGER NOT NULL DEFAULT 0,
  nguong INTEGER NOT NULL DEFAULT 0,
  cua_so INTEGER NOT NULL DEFAULT 0,
  chi_tiet TEXT CHECK (chi_tiet IS NULL OR length(chi_tiet) <= 1000),
  telegram TEXT NOT NULL DEFAULT 'cho' CHECK (telegram IN ('cho', 'dang-gui', 'da-gui', 'loi', 'tat')),
  gui_luc TEXT,
  xac_nhan_boi TEXT,
  xac_nhan_luc TEXT,
  luc TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO canh_bao_an_ninh_moi (id, loai, muc, so, nguong, cua_so, chi_tiet, telegram, gui_luc, xac_nhan_boi, xac_nhan_luc, luc)
  SELECT id, loai, muc, so, nguong, cua_so, chi_tiet, telegram, gui_luc, xac_nhan_boi, xac_nhan_luc, luc FROM canh_bao_an_ninh;
DROP TABLE canh_bao_an_ninh;
ALTER TABLE canh_bao_an_ninh_moi RENAME TO canh_bao_an_ninh;
CREATE INDEX canh_bao_an_ninh_luc ON canh_bao_an_ninh (luc);
CREATE INDEX canh_bao_an_ninh_loai ON canh_bao_an_ninh (loai, muc, luc);
CREATE INDEX canh_bao_an_ninh_chua ON canh_bao_an_ninh (xac_nhan_luc, luc);
CREATE INDEX canh_bao_an_ninh_telegram ON canh_bao_an_ninh (telegram, luc);

CREATE TRIGGER canh_bao_cau_hinh AFTER INSERT ON kiem_toan
WHEN NEW.hanh_dong IN ('sua-nguong-an-ninh', 'sua-chan-tu-dong', 'dat-vai-tro', 'sua-cho-phep-ip')
  OR (NEW.hanh_dong = 'chan-ip' AND (json_extract(NEW.sau, '$.quocGia') IS NOT NULL OR json_extract(NEW.sau, '$.gio') = 0))
  OR (NEW.hanh_dong = 'sua-han-chan-ip' AND json_extract(NEW.sau, '$.gio') = 0)
BEGIN
  INSERT INTO canh_bao_an_ninh (loai, muc, chi_tiet)
    VALUES ('cau-hinh', 'thong-tin', json_object('hanhDong', NEW.hanh_dong, 'email', NEW.email, 'doiTuong', NEW.doi_tuong));
END;
