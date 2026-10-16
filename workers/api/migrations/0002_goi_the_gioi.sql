-- Goi the gioi xuat ban (dot 4, Phase D1): WorldPatch da kiem, kem ma bam. Migration BAT BIEN (xem 0001).
-- Moi lan xuat ban them MOT dong (khong sua dong cu) - rollback = danh dau lai dong cu la moi nhat.
CREATE TABLE goi_the_gioi (
  bam TEXT PRIMARY KEY,
  noi_dung TEXT NOT NULL,
  xuat_ban_luc TEXT NOT NULL DEFAULT (datetime('now')),
  nguoi TEXT NOT NULL,
  ghi_chu TEXT,
  moi_nhat INTEGER NOT NULL DEFAULT 0 CHECK (moi_nhat IN (0, 1))
);
CREATE UNIQUE INDEX goi_the_gioi_mot_moi_nhat ON goi_the_gioi (moi_nhat) WHERE moi_nhat = 1;
