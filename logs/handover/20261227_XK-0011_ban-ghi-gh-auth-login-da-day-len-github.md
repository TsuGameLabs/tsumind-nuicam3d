# PHIẾU XOAY KHOÁ - Bản ghi terminal `gh auth login` đã bị đẩy lên GitHub

> Mẫu `SECURITY_BASELINE.md` 12.3. KHÔNG ghi giá trị bí mật vào phiếu.

- **Mã phiếu**: XK-0011 (mã cũ 20261222-XK1) · **Trạng thái**: ĐÓNG (22/12/2026) · **Mức độ**: Cao cho tới khi thu hồi
- **Nguyên nhân**: phiên `qlld` (22/12/2026 ~20:40) chụp thay đổi chưa commit lên nhánh `luu/20261222-may` của `TsuGameLabs/tsumind-nuicam3d`
  (riêng tư), gồm tệp `log` ở gốc repo (5.989 byte). gitleaks không báo, agent rà danh sách tên tệp đã bỏ sót. Phiên `ubnd` phát hiện đó là bản
  ghi terminal `gh auth login`, đã xoá nhánh trên GitHub và xoá tệp ở máy. `noleak-inspect` trên bản trong commit `4dffa72`: MIXED_RAW ⇒ HARD
  STOP, agent dừng đọc, không biết có token hay chỉ mã thiết bị một lần.

## Lộ ở đâu

- Commit `4dffa72` từng nằm trên nhánh `luu/20261222-may` (đã xoá) của repo RIÊNG TƯ `TsuGameLabs/tsumind-nuicam3d`; commit bị xoá nhánh vẫn có thể
  truy theo SHA một thời gian (chỉ người có quyền đọc repo). Bản trong kho git ở máy còn (object treo) tới khi `git gc`.

## Việc của chủ dự án

- [x] Coi token GitHub CLI của tài khoản đã đăng nhập trong bản ghi đó là đã lộ: GitHub ⇒ Settings ⇒ Applications ⇒ Authorized OAuth Apps ⇒
      **GitHub CLI** ⇒ Revoke (với từng tài khoản đã đăng nhập trên máy đó), rồi `gh auth login` lại; theo ADR-0005 sau đó
      `gh auth switch --user tsumind-tsudev`
- [ ] (Tuỳ chọn) GitHub Support xoá commit treo khỏi bộ nhớ đệm của repo
- [x] Ghi kết quả, đổi Trạng thái -> ĐÓNG

## Kết quả

- 22/12/2026 22:36 - chủ dự án thu hồi token GitHub CLI (Authorized OAuth Apps) và `gh auth login` lại `nguyentrangtinhsu`, `tsudev-tsudev`,
  `dieuhanhcongviecxanuicam`, `tsumind-tsudev`; `gh auth switch --user tsumind-tsudev`. Agent kiểm: `tsumind-tsudev` active, token mới hợp lệ
  (hạn đổi mốc); `kiem-tai-khoan-may.sh` OK. Token cũ trong bản ghi đã vô hiệu ⇒ ĐÓNG. Còn tuỳ chọn: GitHub Support xoá commit treo.

## Bài học rút ra

Tệp không đuôi ở gốc repo (`log`, `out`, `nohup.out`) phải coi như có thể chứa bí mật: lọc trước khi chụp/đẩy, kể cả khi gitleaks sạch.
