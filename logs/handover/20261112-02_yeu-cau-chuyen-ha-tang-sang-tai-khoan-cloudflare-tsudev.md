# Phiếu 20261112-02 - Chuyển hạ tầng Cloudflare của ban-do-3d sang tài khoản tsudev

- Trạng thái: XONG 12/11/2026 (chỉ còn gia hạn token - mục 5)
- Người gửi: phiên tsugamelabs (giữ `tsudev-game-kit`), 12/11/2026
- Người nhận: phiên đang giữ repo `tsudev-ban-do-3d`
- Liên quan: phiếu 20261112-01 (Q3), `docs/CHUYEN_TEN_MIEN_TSUDEV.md`

## 1. Quyết định của chủ project (12/11/2026) - thay Q3 của phiếu 01

Chủ project chọn **chuyển toàn bộ hạ tầng của ban-do-3d sang tài khoản Cloudflare giữ vùng `tsudev.com`**, không giữ ở tài
khoản Cloudflare của UBND. Lý do:

- Mục tiêu của phiếu 01 là tách game khỏi UBND. Nhưng Pages, Worker, D1, R2 và Access của game đang nằm chung tài khoản với
  toàn bộ hệ thống UBND (dieuhanh, kiosk, quantri, portal, ...).
- Access cho `studio-ban-do-3d.tsudev.com` chỉ làm được khi vùng `tsudev.com` cùng tài khoản với Zero Trust
  (`CHUYEN_TEN_MIEN_TSUDEV.md` bước 3).

Quyền truy cập: chủ project tạo API token riêng cho tài khoản tsudev, lưu ở `~/.config/tsudev/cloudflare.env` (chmod 600,
ngoài mọi repo, gồm `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`). KHÔNG `wrangler login` lại: phiên wrangler OAuth
trên máy đang là tài khoản UBND, các phiên ubnd đang dùng.

## 2. Kiểm kê ở tài khoản UBND (12/11/2026)

| Loại | Tên | Ghi chú |
| --- | --- | --- |
| Pages | `ubnd-3d` (3d.xanuicam.vn), `ubnd-3d-studio` (studio3d.xanuicam.vn) | binding `API` -> `ban-do-3d-api` |
| Worker | `ban-do-3d-api` | D1 `DB`, R2 `TEP`, service `PHONG` -> `ban-do-3d-phong` (entrypoint `NoiBo`), cron `*/15 * * * *` |
| Worker | `ban-do-3d-phong` | Durable Object `PhongChoi`, `SoDanh` (v1, v2 sqlite), D1 `DB` |
| D1 | `ban-do-3d` (465adca6-...), 1,9 MB | dữ liệu người chơi, studio, nhật ký kiểm toán |
| R2 | `ban-do-3d-tep`, 25 tệp, 1,95 MB | |
| Secret | api: `ACCESS_AUD`, `ACCESS_TEAM_DOMAIN`, `PHIEN_KHOA`, `STUDIO_CHU`; phong: `PHIEN_KHOA` | Không đọc lại được giá trị |
| Access | ứng dụng studio hiện có | |

Repo không ghi cứng `account_id`: wrangler lấy tài khoản từ biến môi trường, nên mã chỉ phải đổi `database_id`.

## 3. Chia việc

### Phiên tsugamelabs làm (phía tài khoản, không sửa repo này)

1. Tạo D1 `ban-do-3d` ở tài khoản tsudev; xuất D1 cũ (`wrangler d1 export --remote`) rồi nhập vào D1 mới; đối chiếu số
   dòng từng bảng.
2. Tạo R2 `ban-do-3d-tep`, chép 25 đối tượng, đối chiếu kích thước/etag.
3. Tạo Pages `tsudev-ban-do-3d`, `tsudev-ban-do-3d-studio` (production branch `main`).
4. Zero Trust: tạo ứng dụng Access cho studio (`studio-ban-do-3d.tsudev.com`, `tsudev-ban-do-3d-studio.pages.dev`,
   `*.tsudev-ban-do-3d-studio.pages.dev`), chính sách theo email chủ project chỉ định; báo AUD + team domain mới.
5. Gửi phiên này `database_id` mới + AUD/team domain qua SendMessage. Không ghi giá trị secret vào repo hay phiếu.

### Phiên ban-do-3d làm (repo này)

6. Đổi `database_id` trong `workers/api/wrangler.toml`, `workers/phong/wrangler.toml`; xem lại mọi chỗ khác phụ thuộc
   tài khoản (nếu có).
7. Với `source ~/.config/tsudev/cloudflare.env`: deploy `workers/phong` rồi `workers/api` sang tài khoản tsudev; đặt secret
   mới (`PHIEN_KHOA` sinh mới - phiên đăng nhập người chơi cũ hết hạn, IP băm cũ không còn khớp: chấp nhận; `STUDIO_CHU` lấy
   danh sách chủ sở hữu hiện tại; `ACCESS_*` theo bước 5). Durable Object không chuyển được dữ liệu: phòng chơi đang mở mất,
   `SoDanh` đếm lại từ đầu - ghi rõ trong CHANGELOG nếu `SoDanh` có ý nghĩa lâu dài.
   Lưu ý B.2 ghi "Worker - NGƯỜI DÙNG chạy": 12/11/2026 chủ project nói với phiên tsugamelabs là uỷ quyền agent làm toàn bộ
   các bước còn lại; phiên này tự xác nhận lại với chủ project nếu quy trình repo đòi.
8. `PHONG_WSS` ở `src/loi/ten-mien.ts`: tên `workers.dev` đổi theo tài khoản - trỏ sang tuyến riêng dưới tên miền tsudev
   (vd `phong-ban-do-3d.tsudev.com`, phiên tsugamelabs gắn DNS) hoặc `workers.dev` mới của tài khoản tsudev.
8b. `CHUYEN_TEN_MIEN_TSUDEV.md` bước 4: đổi `DU_AN_DANG_PHUC_VU` + `name` trong `wrangler.toml` / `studio-pages/wrangler.toml`,
   PR, phát hành game + studio vào project mới. Kiểm bằng tệp CHỈ có ở bản mới.
9. Báo phiên tsugamelabs để gắn tên miền: `ban-do-3d.tsudev.com`, `studio-ban-do-3d.tsudev.com` (CNAME + custom domain).
10. Bước 7-8 của `CHUYEN_TEN_MIEN_TSUDEV.md` (301 từ bản cũ, khách nhúng đổi `iframe.src`), rồi đề nghị gỡ tài nguyên cũ ở tài
    khoản UBND. Gỡ tài nguyên cũ chỉ làm sau khi bản mới chạy ổn và chủ project đồng ý; giữ bản xuất D1 làm bản lưu.

## 4. Cửa sổ ngừng ghi

Giữa bước 1 (xuất D1) và bước 8 (chuyển project phục vụ), dữ liệu ghi vào D1 cũ sẽ không sang D1 mới. Phiên ban-do-3d báo
lúc nào có thể đóng băng ghi (hoặc chấp nhận xuất lại ngay trước bước 8 - phiên tsugamelabs làm lại bước 1).

## 5. Kết quả (bên nhận ghi, 12/11/2026)

- Bước 6, 8, 8b: PR #59 (main `2c9efa3`, v0.51.0). `database_id` 1401277c-...; `PHONG_WSS` = `wss://phong-ban-do-3d.tsudev.com`
  (Custom Domain trong `workers/phong/wrangler.toml`, `workers_dev = false`); `DU_AN_DANG_PHUC_VU` + `name` hai `wrangler.toml`
  -> `tsudev-ban-do-3d(-studio)`; `./agents.sh phat-hanh` tự nạp `~/.config/tsudev/cloudflare.env`.
- Bước 7: deploy ở tài khoản tsudev - `ban-do-3d-phong` (73c08381), `ban-do-3d-api` (a23b8fa1); secret `PHIEN_KHOA` sinh mới
  (chung hai Worker), `ACCESS_AUD`, `ACCESS_TEAM_DOMAIN`. `migrations list --remote`: không còn migration chờ.
- Mục 4: không đóng băng sớm; phiên tsugamelabs nhập lượt cuối 15:16 (2016 dòng + trigger, lệch 0) ngay trước khi merge.
- Phát hành: game bản `52122840` - `ban-do-3d.tsudev.com` phục vụ `tham-quan-BE9dZ1mq.js` (khớp build), `/api/xep-hang` 200,
  WebSocket phòng 101; studio bản `883a7d96` - tên miền riêng, `pages.dev` và bản xem trước đều 302 về Access mới.
- Phiên tsugamelabs kiểm Access studio: ĐẠT (mọi đường dẫn / phương thức / bản xem trước 302 về Access mới; `/api/studio/*` qua
  tên miền game trả 404).
- Bước 10: project cũ (trò chơi + studio) deploy bản CHỈ có `_redirects` 301 -> mọi đường dẫn (kể cả `/nhung`, `/api`, query)
  về tên miền mới; D1 cũ không còn nhận ghi. Phiên ubnd xác nhận không còn nhúng / gọi bản đồ 3D.
- Bước 10 (gỡ cũ, chủ project giao 12/11/2026):
  - R2: phiên tsugamelabs chép 25/25; phiên này đối chiếu lại kích thước + etag - lệch 0.
  - PR #62 (v0.52.0): gỡ thế hệ tên miền cũ khỏi `src/loi/ten-mien.ts`; đã phát hành game `2b7284c3`, studio `5fc32b32`, Worker
    phong `55b7af3a`, api `5fe22a18`. WebSocket từ origin cũ: 403.
  - Xuất D1 cũ thêm lần nữa sau khi bật 301 (`d1-ban-do-3d-ubnd-sau-301.sql`): khớp từng dòng bản xuất cuối - không mất ghi.
  - Tài khoản cũ: đã xóa Worker `ban-do-3d-api`, `ban-do-3d-phong`, D1 `ban-do-3d`, R2 `ban-do-3d-tep`. GIỮ hai Pages project cũ
    (chỉ `_redirects` 301) và ứng dụng Access cũ che studio cũ.
  - Bản lưu: `~/backup-ban-do-3d-20261112/` (4 bản xuất D1 + `r2/` 25 tệp).
- Còn lại (NGƯỜI DÙNG): token tsudev hết hạn 19/11/2026 - token không có quyền tự sửa, gia hạn trên dashboard (API Tokens ->
  sửa TTL) hoặc tạo token mới cùng quyền rồi thay trong `~/.config/tsudev/cloudflare.env`.
