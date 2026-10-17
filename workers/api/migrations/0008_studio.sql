-- Studio (dot 4, Phase C3): vai tro cua nguoi quan tri. Migration BAT BIEN (xem 0001) - da ap dung thi tao tep moi, khong sua.
-- Danh tinh = email do Cloudflare Access xac nhan (OTP); vai tro kiem o Worker. Mot nguoi co the giu nhieu vai tro.
-- Chu so huu (bien `STUDIO_CHU` cua Worker) luon la quan-tri, KHONG nam trong bang nay - de khong ai tu khoa minh ra ngoai.
CREATE TABLE studio_vai_tro (
  email TEXT NOT NULL CHECK (email = lower(email) AND length(email) BETWEEN 3 AND 200),
  vai_tro TEXT NOT NULL CHECK (vai_tro IN ('quan-tri', 'bien-tap', 'tham-dinh', 'xuat-ban', 'giam-sat', 'agent')),
  them_boi TEXT NOT NULL,
  them_luc TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (email, vai_tro)
);
CREATE INDEX nhat_ky_luc ON nhat_ky (luc);
