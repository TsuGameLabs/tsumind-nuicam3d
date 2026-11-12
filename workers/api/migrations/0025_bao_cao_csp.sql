-- Phase SEC1 (13/11/2026): BAO CAO CSP (SPEC-SEC CLI-01 / CLI-03). Migration BAT BIEN (xem 0001) - chi THEM bang.
-- Trinh duyet gui vi pham CSP (dang chan) + Trusted Types (Report-Only) qua Reporting API -> Pages Function -> Worker
-- (workers/api/src/bao-cao-csp.ts, loi src/loi/bao-cao-csp.ts). GOM theo khoa SHA-256 cua (che do, chi thi, nguon bi chan, trang,
-- tep, dong, mau): mot kieu vi pham mot dong + so lan. TRAN 2000 dong (day thi chi tang dem dong da co).
-- Khong IP, khong cookie, khong du lieu ca nhan: nguon bi chan chi giu scheme + host, trang chi giu duong dan. Cron xoa dong
-- khong lap lai qua 30 ngay.
CREATE TABLE bao_cao_csp (
  khoa TEXT PRIMARY KEY CHECK (length(khoa) = 32),
  che_do TEXT NOT NULL CHECK (che_do IN ('chan', 'theo-doi')),
  chi_thi TEXT NOT NULL CHECK (length(chi_thi) <= 40),
  chan TEXT NOT NULL CHECK (length(chan) <= 120),
  trang TEXT NOT NULL CHECK (length(trang) <= 120),
  tep TEXT NOT NULL DEFAULT '' CHECK (length(tep) <= 120),
  dong INTEGER NOT NULL DEFAULT 0,
  mau TEXT NOT NULL DEFAULT '' CHECK (length(mau) <= 40),
  so_lan INTEGER NOT NULL DEFAULT 1,
  lan_dau TEXT NOT NULL DEFAULT (datetime('now')),
  lan_cuoi TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX bao_cao_csp_cuoi ON bao_cao_csp (lan_cuoi);
