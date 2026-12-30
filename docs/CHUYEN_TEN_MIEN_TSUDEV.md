# Chuyển tên miền + tài khoản Cloudflare sang TsuDEV (phiếu 20261112-01 bước 5, phiếu 20261112-02)

> **30/12/2026 - gốc hiện hành là `tsumind.com`** (phiếu HD-0007, PR #166): trò chơi `https://nuicam3d.tsumind.com`, studio
> `https://studio-nuicam3d.tsumind.com`, phòng `wss://phong-nuicam3d.tsumind.com`. `nuicam3d.tsudev.com` trả 301 từ 04/12/2026; phòng
> và studio còn mở ở tên cũ. Tường lửa ở zone `tsumind.com` đã chặn đường quét (đo `/.env`, `/.git/config`: 403). Từ đây trở xuống là hồ sơ.
>
> **12/11/2026 tối - đổi slug sang `nuicam3d`**: gốc lúc đó là `https://nuicam3d.tsudev.com`, studio
> `https://studio-nuicam3d.tsudev.com`, phòng `wss://phong-nuicam3d.tsudev.com`, Pages `tsudev-nuicam3d(-studio)` (cùng tài
> khoản TsuDEV, cùng ứng dụng Access). Thế hệ `ban-do-3d.tsudev.com` chỉ còn trả 301. Phần dưới là hồ sơ lần chuyển trước.

Mọi tên miền / tên project chỉ ở `src/loi/ten-mien.ts`:

| | Mới (duy nhất) | Cũ (chỉ trả 301, ngoài mã) |
| --- | --- | --- |
| Trò chơi | `https://ban-do-3d.tsudev.com` | tên miền game cũ |
| Studio | `https://studio-ban-do-3d.tsudev.com` | tên miền studio cũ |
| Phòng nhiều người | `wss://phong-ban-do-3d.tsudev.com` (Custom Domain của Worker `ban-do-3d-phong`) | `workers.dev` của tài khoản cũ |
| Pages project | `tsudev-ban-do-3d`, `tsudev-ban-do-3d-studio` (`DU_AN_DANG_PHUC_VU`) | project cũ ở tài khoản cũ |

Từ 12/11/2026 việc chuyển ĐÃ XONG (phiếu 20261112-02 mục 5): mã chỉ nhận tên miền TsuDEV; tên miền cũ trả 301 nhờ hai Pages
project cũ chỉ chứa `_redirects`. Các bước dưới là hồ sơ.

## Tài khoản Cloudflare (phiếu 20261112-02)

Toàn bộ hạ tầng (Pages, Worker `ban-do-3d-api` + `ban-do-3d-phong`, D1 `ban-do-3d`, R2 `ban-do-3d-tep`, Access của studio) ở
tài khoản Cloudflare giữ vùng `tsudev.com`. Mọi lệnh wrangler chạy với `set -a; . ~/.config/tsudev/cloudflare.env; set +a`
(`./agents.sh phat-hanh` tự nạp). Phiên `wrangler login` trên máy là tài khoản khác - KHÔNG đăng nhập lại.

## Thứ tự chuyển

1. Phía tài khoản (phiên giữ `tsudev-game-kit`): tạo D1 + R2 + 2 Pages project + ứng dụng Access studio
   (`studio-ban-do-3d.tsudev.com`, `tsudev-ban-do-3d-studio.pages.dev`, `*.tsudev-ban-do-3d-studio.pages.dev`), nhập thử D1.
2. Repo: `database_id` mới, `PHONG_WSS`, Custom Domain Worker phòng, `DU_AN_DANG_PHUC_VU` + `name` hai `wrangler.toml` (PR).
3. Deploy Worker ở tài khoản mới: `workers/phong` TRƯỚC, rồi `workers/api`; đặt secret `PHIEN_KHOA` (sinh mới, CHUNG hai
   Worker), `STUDIO_CHU`, `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`. Kiểm `npx wrangler d1 migrations list ban-do-3d --remote` không
   còn migration chờ.
4. ĐÓNG BĂNG ghi: xuất D1 cũ lần cuối, nhập đè vào D1 mới, đối chiếu số dòng từng bảng (+ chép lại R2 nếu đổi).
5. Merge PR -> `./agents.sh phat-hanh game` + `phat-hanh studio` (Access đã có từ bước 1). Gắn tên miền
   `ban-do-3d.tsudev.com`, `studio-ban-do-3d.tsudev.com` vào project mới. Đo bằng tệp CHỈ có ở bản mới, đừng tin mã 200.
6. Bản cũ chỉ chuyển hướng: deploy vào project cũ một thư mục chỉ có `_redirects` (`/* <gốc mới>/:splat 301`) - nếu không,
   bản cũ vẫn ghi vào D1 cũ. Khách nhúng ngoài (`NGUON_NHUNG_NGOAI`) phải nhận origin mới TRƯỚC bước này.
7. Gỡ Worker / D1 / R2 ở tài khoản cũ (giữ bản xuất D1), xóa thế hệ tên miền cũ khỏi `src/loi/ten-mien.ts`. Hai Pages
   project cũ giữ lại làm chuyển hướng 301.

Mất khi chuyển (chấp nhận): phiên đăng nhập người chơi (`PHIEN_KHOA` mới), IP băm cũ, phòng chơi đang mở và bộ đếm của
Durable Object (`SoDanh`) - Durable Object không chuyển dữ liệu giữa tài khoản.

## Dữ liệu D1 + Cloudflare Access (rà khi chuyển)

- Tài khoản studio / nhật ký kiểm toán có email người quản trị cũ: rà ở trang Người dùng của studio, gỡ người không còn quản
  trị. Không xóa thẳng bằng SQL - nhật ký kiểm toán là hồ sơ; cần xóa hàng loạt thì viết migration mới `000N_...sql` + mã băm.
- Chính sách Access mới chỉ gồm email chủ project chỉ định.
