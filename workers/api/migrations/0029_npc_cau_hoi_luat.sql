-- Phase ST6 (13/11/2026): NPC STUDIO (gop ND1 + ND2). Migration BAT BIEN (xem 0001) - chi THEM bang. Loi thuan: src/loi/npc-studio.ts
-- + src/loi/noi-dung.ts (quy trinh duyet, ba luat cung); tuyen: workers/api/src/noi-dung-studio.ts. Khong chen du lieu mau.
-- van_ban_luat: thu vien trich luat (chi vai tham-dinh / quan-tri sua). Xoa = da_xoa 1 (goi cu van doi chieu duoc).
-- cau_hoi / npc: noi_dung = BAN NHAP dang soan / duyet (JSON; cau hoi co dap an - CHI may chu va studio doc), ban_xuat_ban = anh chup
--   ban dang chay trong tro choi (NULL = chua / da go). Goi noi dung (goi_noi_dung, 0004) luon dung tu ban_xuat_ban - sua ban nhap khong
--   go ban dang chay. lich_su = JSON [{luc, nguoi, hanhDong, ghiChu?}] (50 muc gan nhat; kiem toan day du o nhat ky studio).
-- npc.id = npc-<12 hex> (may chu sinh); toa do canh x / z trong noi_dung (NULL = chua dat trong World Editor).
CREATE TABLE van_ban_luat (
  id TEXT PRIMARY KEY CHECK (length(id) <= 64),
  so_hieu TEXT NOT NULL CHECK (length(so_hieu) <= 60),
  ten TEXT NOT NULL CHECK (length(ten) <= 300),
  dieu_khoan TEXT NOT NULL DEFAULT '' CHECK (length(dieu_khoan) <= 120),
  trich TEXT NOT NULL CHECK (length(trich) <= 2000),
  hieu_luc_tu TEXT NOT NULL CHECK (length(hieu_luc_tu) = 10),
  hieu_luc_den TEXT CHECK (hieu_luc_den IS NULL OR length(hieu_luc_den) = 10),
  nguon TEXT NOT NULL CHECK (length(nguon) <= 500),
  da_xoa INTEGER NOT NULL DEFAULT 0 CHECK (da_xoa IN (0, 1)),
  nguoi TEXT NOT NULL,
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE cau_hoi (
  id TEXT PRIMARY KEY CHECK (length(id) <= 64),
  noi_dung TEXT NOT NULL CHECK (length(noi_dung) <= 16384),
  trang_thai TEXT NOT NULL DEFAULT 'soan' CHECK (trang_thai IN ('soan', 'cho-duyet', 'cho-tham-dinh', 'da-duyet', 'xuat-ban', 'luu-tru')),
  phien_ban INTEGER NOT NULL DEFAULT 1,
  nguoi_soan TEXT NOT NULL,
  nguoi_duyet TEXT,
  nguoi_tham_dinh TEXT,
  lich_su TEXT NOT NULL DEFAULT '[]' CHECK (length(lich_su) <= 32768),
  ban_xuat_ban TEXT CHECK (ban_xuat_ban IS NULL OR length(ban_xuat_ban) <= 16384),
  phien_ban_xuat_ban INTEGER,
  da_xoa INTEGER NOT NULL DEFAULT 0 CHECK (da_xoa IN (0, 1)),
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE npc (
  id TEXT PRIMARY KEY CHECK (length(id) <= 40),
  noi_dung TEXT NOT NULL CHECK (length(noi_dung) <= 65536),
  trang_thai TEXT NOT NULL DEFAULT 'soan' CHECK (trang_thai IN ('soan', 'cho-duyet', 'cho-tham-dinh', 'da-duyet', 'xuat-ban', 'luu-tru')),
  phien_ban INTEGER NOT NULL DEFAULT 1,
  nguoi_soan TEXT NOT NULL,
  nguoi_duyet TEXT,
  nguoi_tham_dinh TEXT,
  lich_su TEXT NOT NULL DEFAULT '[]' CHECK (length(lich_su) <= 32768),
  ban_xuat_ban TEXT CHECK (ban_xuat_ban IS NULL OR length(ban_xuat_ban) <= 65536),
  phien_ban_xuat_ban INTEGER,
  da_xoa INTEGER NOT NULL DEFAULT 0 CHECK (da_xoa IN (0, 1)),
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX cau_hoi_trang_thai ON cau_hoi (trang_thai) WHERE da_xoa = 0;
CREATE INDEX npc_trang_thai ON npc (trang_thai) WHERE da_xoa = 0;
