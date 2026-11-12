-- Phase AN-B (12/11/2026): URL KY. Migration BAT BIEN (xem 0001) - chi THEM bang.
-- lien_ket_ky: token ky do Worker cap (loi thuan src/loi/url-ky.ts). Token = <ma 26 Crockford, 128 bit ngau nhien>.<han base36>.<HMAC>;
-- D1 chi luu MA (khong luu chu ky) de THU HOI / danh dau DA DUNG. Kiem chu ky + han truoc, D1 sau (token gia khong cham D1).
-- loai: vi-tri (link chia se vi tri = link moi phong o do, mac dinh 7 ngay, toi da 30), thao-tac (ve thao tac MOT LAN cua studio, 10 phut).
-- du_lieu: JSON nho - vi-tri {x, z, huong?}; thao-tac {hanhDong, doiTuong}.
-- ma_tb: ma thiet bi tao link (cookie __Host-tb, NULL neu chua co) - chinh thiet bi do thu hoi duoc. boi: email studio (thao-tac).
-- Khong IP, khong du lieu ca nhan. Cron xoa dong het han qua 90 ngay.
CREATE TABLE lien_ket_ky (
  ma TEXT PRIMARY KEY CHECK (length(ma) = 26),
  loai TEXT NOT NULL CHECK (loai IN ('vi-tri', 'thao-tac')),
  du_lieu TEXT NOT NULL CHECK (length(du_lieu) <= 1000),
  ma_tb TEXT CHECK (ma_tb IS NULL OR length(ma_tb) = 8),
  boi TEXT CHECK (boi IS NULL OR length(boi) <= 200),
  het_han TEXT NOT NULL,
  tao_luc TEXT NOT NULL DEFAULT (datetime('now')),
  luot_mo INTEGER NOT NULL DEFAULT 0,
  dung_luc TEXT,
  thu_hoi_luc TEXT,
  thu_hoi_boi TEXT CHECK (thu_hoi_boi IS NULL OR length(thu_hoi_boi) <= 200),
  thu_hoi_ly_do TEXT CHECK (thu_hoi_ly_do IS NULL OR length(thu_hoi_ly_do) <= 200)
);
CREATE INDEX lien_ket_ky_tb ON lien_ket_ky (ma_tb, tao_luc);
CREATE INDEX lien_ket_ky_tao ON lien_ket_ky (tao_luc);
CREATE INDEX lien_ket_ky_het ON lien_ket_ky (het_han);
