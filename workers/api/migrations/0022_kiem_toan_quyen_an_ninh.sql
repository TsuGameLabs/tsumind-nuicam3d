-- Phase AN1 (27/10/2026): NEN TANG API AN NINH. Migration BAT BIEN (xem 0001) - da ap dung thi tao tep moi, khong sua.
--  * vai tro An ninh tach theo hanh dong: `an-ninh-xem` (chi doc), `an-ninh-chan` (chan / go chan / sua han), `an-ninh-nguong` (doi nguong).
--    Dung lai bang vai tro vi rang buoc CHECK cu khong co (cung cach 0014). Quan tri van du ca ba (kiem o Worker).
--  * NHAT KY KIEM TOAN `kiem_toan`: thao tac nhay cam (chan, go chan, sua han, doi nguong, dat vai tro) - truoc / sau, IP + UA nguoi thao tac.
--    CHI THEM: trigger chan UPDATE; DELETE chi duoc voi dong qua 365 ngay (cron don) - API khong co tuyen sua / xoa.
CREATE TABLE studio_vai_tro_moi (
  email TEXT NOT NULL CHECK (email = lower(email) AND length(email) BETWEEN 3 AND 200),
  vai_tro TEXT NOT NULL CHECK (vai_tro IN ('quan-tri', 'bien-tap', 'tham-dinh', 'xuat-ban', 'giam-sat', 'agent', 'nguoi-xem', 'an-ninh-xem', 'an-ninh-chan', 'an-ninh-nguong')),
  them_boi TEXT NOT NULL,
  them_luc TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (email, vai_tro)
);
INSERT INTO studio_vai_tro_moi (email, vai_tro, them_boi, them_luc) SELECT email, vai_tro, them_boi, them_luc FROM studio_vai_tro;
DROP TABLE studio_vai_tro;
ALTER TABLE studio_vai_tro_moi RENAME TO studio_vai_tro;

CREATE TABLE kiem_toan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  luc TEXT NOT NULL DEFAULT (datetime('now')),
  email TEXT NOT NULL CHECK (length(email) BETWEEN 3 AND 200),
  hanh_dong TEXT NOT NULL CHECK (length(hanh_dong) BETWEEN 1 AND 60),
  doi_tuong TEXT CHECK (doi_tuong IS NULL OR length(doi_tuong) <= 200),
  truoc TEXT CHECK (truoc IS NULL OR length(truoc) <= 4000),
  sau TEXT CHECK (sau IS NULL OR length(sau) <= 4000),
  ip TEXT CHECK (ip IS NULL OR length(ip) <= 64),
  ua TEXT CHECK (ua IS NULL OR length(ua) <= 300)
);
CREATE INDEX kiem_toan_luc ON kiem_toan (luc);
CREATE INDEX kiem_toan_email ON kiem_toan (email, id);
CREATE TRIGGER kiem_toan_khong_sua BEFORE UPDATE ON kiem_toan BEGIN SELECT RAISE(ABORT, 'kiem toan chi them'); END;
CREATE TRIGGER kiem_toan_khong_xoa BEFORE DELETE ON kiem_toan WHEN old.luc > datetime('now', '-365 days') BEGIN SELECT RAISE(ABORT, 'kiem toan chi them'); END;
