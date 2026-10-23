-- Ke hoach B1 (23/10/2026): THUY VAN + MA TRUY VET + CAU HINH BAO MAT. Migration BAT BIEN (xem 0001).
-- cau_hinh (0001) da co (khoa, gia_tri, cap_nhat_luc): them nguoi sua; khoa moi 'bao_mat' (JSON, studio the Bao mat).
ALTER TABLE cau_hinh ADD COLUMN sua_boi TEXT;

-- Moi PHIEN choi (moi lan mo trang) mot ma 8 ky tu Crockford base32 in tren thuy van. Studio tra nguoc ra thiet bi / tai khoan / IP.
-- IP THO la du lieu ca nhan: chi vai tro quan-tri / giam-sat xem; cron xoa dong > 90 ngay (QUYET_DINH 23/10).
CREATE TABLE truy_vet (
  ma TEXT PRIMARY KEY,
  thiet_bi_id TEXT,
  tai_khoan_id TEXT,
  ip TEXT,
  quoc_gia TEXT,
  asn TEXT,
  ua TEXT,
  he_dieu_hanh TEXT,
  trinh_duyet TEXT,
  trang TEXT NOT NULL,
  tao_luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX truy_vet_thiet_bi ON truy_vet (thiet_bi_id, tao_luc);
CREATE INDEX truy_vet_tao_luc ON truy_vet (tao_luc);
