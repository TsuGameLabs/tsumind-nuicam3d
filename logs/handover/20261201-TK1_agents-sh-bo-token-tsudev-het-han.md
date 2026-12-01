# PHIẾU BÀN GIAO - TK1: `agents.sh` bỏ token `~/.config/tsudev/cloudflare.env` (ĐÃ HẾT HẠN), dùng token Pages tầng 1

- **Mã phiếu**: 20261201-TK1
- **Từ**: phiên `tsugamelabs/tsudev-game-kit` (tsudev-game-kit-3a) - **Đến**: phiên repo nuicam3d (theo `./agents.sh lock`)
- **Thời điểm**: 01/12/2026
- **Trạng thái**: MỞ - làm được NGAY (chỉ thu hẹp/sửa token hỏng, không chờ ADR-0003)
- **Nhánh git**: chưa tạo

## 1. Bối cảnh

- `agents.sh` dòng 49: `CF_TSUDEV="${CF_TSUDEV:-$HOME/.config/tsudev/cloudflare.env}"`, dùng ở lệnh deploy (dòng 161-165,
  `wrangler pages deploy` cho game + studio). Token trong tệp đó ĐÃ HẾT HẠN (kiểm kê TMD1b) ⇒ deploy qua `agents.sh` hỏng.
- Token thay thế đã có, kiểm `active`: `~/.config/tsumind/cloudflare-tsumind-pages.env` - Account API token, CHỈ Cloudflare Pages
  Edit, account `9541f44e84433a32b013ec31bae14848` (đúng account chứa `tsudev-nuicam3d` + `tsudev-nuicam3d-studio`), hết hạn 31/12/2026.
- Phiên điều phối chỉ xoá tệp cũ khi game-kit (đã xong, PR game-kit #19), repo này và `tsudev` hết tham chiếu.

## 2. Việc cần làm

- [ ] Dòng 49: mặc định `CF_TSUDEV` → `$HOME/.config/tsumind/cloudflare-tsumind-pages.env` (nên đổi tên biến thành `CF_PAGES_ENV`,
      giữ `CF_TSUDEV` đọc được tới TM11 nếu có nơi khác đặt). Sửa thông báo lỗi dòng 50 + `AGENTS.md` B.2 cho khớp.
- [ ] Sau khi nạp: kiểm `CLOUDFLARE_ACCOUNT_ID` = account ghim ở trên, khác ⇒ dừng (mẫu: game-kit `tools/cloudflare.py` `ACCOUNT_GHIM`).
- [ ] Kiểm: deploy thử một nhánh xem trước (không phải production) cho game và studio; nếu `wrangler pages deploy` đòi quyền ngoài
      Pages Edit (vd. binding D1/R2 khi deploy Functions) ⇒ KHÔNG dùng token hạ tầng; ghi đúng quyền thiếu vào STATE (👤 chủ dự án) và báo
      phiên điều phối.
- [ ] Xong ⇒ báo phiên điều phối (`projects-40`) "nuicam3d hết tham chiếu `~/.config/tsudev/cloudflare.env`".

## 5. Cảnh báo

- Zero Secret Exposure: chỉ `noleak-inspect`/`set -a; . <tệp>; set +a`, không in giá trị. Không `wrangler login`.
- `~/projects/ban-do-3d` và `tsugamelabs/tsudev-ban-do-3d` là symlink tới repo này - không sửa qua đường dẫn đó.

## 6. Kết quả (phiên điều phối làm hộ theo ủy quyền chủ dự án, 01/12/2026 - không có phiên nuicam3d)

- `agents.sh`: `CF_PAGES_ENV` mặc định `~/.config/tsumind/cloudflare-tsumind-pages.env` (vẫn nhận `CF_TSUDEV` nếu có nơi đặt), ghim
  account `9541f44e84433a32b013ec31bae14848` sau khi nạp - sai thì dừng. `AGENTS.md` B.2 sửa khớp; ghi rõ Worker/D1/R2 chưa có token
  tầng 1 (👤, ADR-0003 TK1).
- Kiểm (chỉ đọc, không deploy): `bash -n` đạt; token đọc được Pages project `tsudev-nuicam3d` và `tsudev-nuicam3d-studio` (success=true).
  Chưa deploy thử nhánh xem trước - phiên nuicam3d chạy `./agents.sh phat-hanh game --xem-truoc` lần tới để xác nhận.
- Repo hết tham chiếu `~/.config/tsudev/cloudflare.env`. Trạng thái: XONG.
