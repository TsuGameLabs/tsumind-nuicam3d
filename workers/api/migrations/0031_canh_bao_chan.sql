-- Phase SEC3 (15/11/2026): CANH BAO + CHAN (= AN3 + SPEC MON-03 / MON-04 / IAM-08). Migration BAT BIEN (xem 0001).
--  * chan_ip: dem so lan bi tu choi (Worker gom 30 s / isolate, KHONG ghi D1 moi yeu cau), mau ly do, HUY CHAN MEM (giu dong +
--    nguoi huy + ly do - khong xoa dau vet). Trang thai: hieu luc / het han / da huy (huy_luc khac NULL).
--  * phien_ban_chan: MOT dong, trigger tang moi khi danh sach chan / danh sach cho phep doi. Worker kiem dong nay 5 s mot lan / isolate
--    (thay vi doc lai ca bang 60 s) -> hieu luc <= 5 s o moi isolate. Cot so_tu_choi KHONG lam tang phien ban.
--  * canh_bao_an_ninh: lich su canh bao (vuot nguong / dang nhap studio la / doi cau hinh nhay cam) + HANG DOI gui Telegram
--    (telegram: cho -> dang-gui -> da-gui | loi | tat). Chong lap giua cac isolate bang INSERT ... WHERE NOT EXISTS (D1 ghi tuan tu).
--    Khong IP trong bang nay (chi so dem / ma quoc gia / email can bo). Cron xoa dong > 90 ngay.
ALTER TABLE chan_ip ADD COLUMN so_tu_choi INTEGER NOT NULL DEFAULT 0;
ALTER TABLE chan_ip ADD COLUMN tu_choi_cuoi TEXT;
ALTER TABLE chan_ip ADD COLUMN mau TEXT CHECK (mau IS NULL OR mau IN ('tan-cong', 'gian-lan', 'spam', 'khac', 'tu-dong'));
ALTER TABLE chan_ip ADD COLUMN huy_boi TEXT;
ALTER TABLE chan_ip ADD COLUMN huy_ly_do TEXT;
ALTER TABLE chan_ip ADD COLUMN huy_luc TEXT;
UPDATE chan_ip SET mau = 'tu-dong' WHERE boi = 'tu-dong';
CREATE INDEX chan_ip_tao ON chan_ip (tao_luc);

CREATE TABLE phien_ban_chan (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  so INTEGER NOT NULL DEFAULT 1,
  luc TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO phien_ban_chan (id, so) VALUES (1, 1);

CREATE TRIGGER phien_ban_chan_them AFTER INSERT ON chan_ip
BEGIN UPDATE phien_ban_chan SET so = so + 1, luc = datetime('now') WHERE id = 1; END;
CREATE TRIGGER phien_ban_chan_sua AFTER UPDATE OF cidr, quoc_gia, het_han, huy_luc ON chan_ip
BEGIN UPDATE phien_ban_chan SET so = so + 1, luc = datetime('now') WHERE id = 1; END;
CREATE TRIGGER phien_ban_chan_xoa AFTER DELETE ON chan_ip
BEGIN UPDATE phien_ban_chan SET so = so + 1, luc = datetime('now') WHERE id = 1; END;
CREATE TRIGGER phien_ban_cho_phep_them AFTER INSERT ON cau_hinh WHEN NEW.khoa = 'cho_phep_ip'
BEGIN UPDATE phien_ban_chan SET so = so + 1, luc = datetime('now') WHERE id = 1; END;
CREATE TRIGGER phien_ban_cho_phep_sua AFTER UPDATE ON cau_hinh WHEN NEW.khoa = 'cho_phep_ip'
BEGIN UPDATE phien_ban_chan SET so = so + 1, luc = datetime('now') WHERE id = 1; END;

CREATE TABLE canh_bao_an_ninh (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loai TEXT NOT NULL CHECK (loai IN ('nguong', 'dang-nhap-la', 'cau-hinh')),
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
CREATE INDEX canh_bao_an_ninh_luc ON canh_bao_an_ninh (luc);
CREATE INDEX canh_bao_an_ninh_loai ON canh_bao_an_ninh (loai, muc, luc);
CREATE INDEX canh_bao_an_ninh_chua ON canh_bao_an_ninh (xac_nhan_luc, luc);
CREATE INDEX canh_bao_an_ninh_telegram ON canh_bao_an_ninh (telegram, luc);

-- Doi cau hinh nhay cam (kiem toan AN1) -> mot canh bao "thong tin" CUNG GIAO DICH voi dong kiem toan (khong sua tung tuyen).
CREATE TRIGGER canh_bao_cau_hinh AFTER INSERT ON kiem_toan
WHEN NEW.hanh_dong IN ('sua-nguong-an-ninh', 'sua-chan-tu-dong', 'dat-vai-tro', 'sua-cho-phep-ip')
  OR (NEW.hanh_dong = 'chan-ip' AND (json_extract(NEW.sau, '$.quocGia') IS NOT NULL OR json_extract(NEW.sau, '$.gio') = 0))
  OR (NEW.hanh_dong = 'sua-han-chan-ip' AND json_extract(NEW.sau, '$.gio') = 0)
BEGIN
  INSERT INTO canh_bao_an_ninh (loai, muc, chi_tiet)
    VALUES ('cau-hinh', 'thong-tin', json_object('hanhDong', NEW.hanh_dong, 'email', NEW.email, 'doiTuong', NEW.doi_tuong));
END;
