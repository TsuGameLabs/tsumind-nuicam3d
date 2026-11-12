# Chuyển tên miền + tài khoản Cloudflare sang tsudev (phiếu 20261112-01 bước 5, phiếu 20261112-02)

Mọi tên miền / tên project chỉ ở `src/loi/ten-mien.ts`:

| | Mới (gốc chính) | Cũ (chỉ chuyển hướng - `GOC_CU`) |
| --- | --- | --- |
| Trò chơi | `https://ban-do-3d.tsudev.com` | tên miền game cũ |
| Studio | `https://studio-ban-do-3d.tsudev.com` | tên miền studio cũ |
| Phòng nhiều người | `wss://phong-ban-do-3d.tsudev.com` (Custom Domain của Worker `ban-do-3d-phong`) | `workers.dev` của tài khoản cũ |
| Pages project | `tsudev-ban-do-3d`, `tsudev-ban-do-3d-studio` (`DU_AN_DANG_PHUC_VU`) | project cũ ở tài khoản cũ |

Thẻ `canonical` / `og:*` trỏ tên miền mới; Worker, Pages Function, CSP (`frame-ancestors`, `frame-src`), CORS và Origin nhận
CẢ HAI thế hệ tới khi xóa `GOC_CU`.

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
7. Khi chủ project đồng ý: gỡ Worker / D1 / R2 / project cũ ở tài khoản cũ (giữ bản xuất D1), xóa `GOC_CU` + phần tử [1] của
   `DU_AN_PAGES`.

Mất khi chuyển (chấp nhận): phiên đăng nhập người chơi (`PHIEN_KHOA` mới), IP băm cũ, phòng chơi đang mở và bộ đếm của
Durable Object (`SoDanh`) - Durable Object không chuyển dữ liệu giữa tài khoản.

## Dữ liệu D1 + Cloudflare Access (rà khi chuyển)

- Tài khoản studio / nhật ký kiểm toán có email người quản trị cũ: rà ở trang Người dùng của studio, gỡ người không còn quản
  trị. Không xóa thẳng bằng SQL - nhật ký kiểm toán là hồ sơ; cần xóa hàng loạt thì viết migration mới `000N_...sql` + mã băm.
- Chính sách Access mới chỉ gồm email chủ project chỉ định.
