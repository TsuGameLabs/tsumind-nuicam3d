# Chuyển tên miền sang tsudev - việc của người dùng (phiếu 20261112-01 bước 5)

Mã nguồn đã sẵn sàng chạy SONG SONG hai thế hệ tên miền. Mọi tên miền / tên project chỉ ở `src/loi/ten-mien.ts`:

| | Mới (gốc chính) | Cũ (chỉ chuyển tiếp - `GOC_CU`) |
| --- | --- | --- |
| Trò chơi | `https://ban-do-3d.tsudev.com` | tên miền game cũ |
| Studio | `https://studio-ban-do-3d.tsudev.com` | tên miền studio cũ |
| Pages project | `tsudev-ban-do-3d`, `tsudev-ban-do-3d-studio` | project cũ (`DU_AN_DANG_PHUC_VU` hiện trỏ vào đây) |

Từ bản phát hành 12/11/2026: thẻ `canonical` / `og:*` trỏ tên miền mới; Worker, Pages Function, CSP (`frame-ancestors`,
`frame-src`), CORS và Origin nhận CẢ HAI thế hệ; đăng nhập Google chuyển hướng về đúng tên miền người chơi đang dùng.

## Các bước (theo thứ tự - không bỏ bước 3 cho studio)

Vùng `tsudev.com` nằm ở tài khoản Cloudflare KHÁC tài khoản đang giữ Pages / Worker / D1 của trò chơi (khác cặp nameserver),
nên các bước dưới cần bạn thao tác trên dashboard.

1. **Trò chơi - Pages project mới** (tài khoản đang giữ D1): `npx wrangler pages project create tsudev-ban-do-3d
   --production-branch main`, rồi trong dashboard project mới: bản deploy đầu qua `wrangler.toml` ở gốc repo tự gắn
   service binding `API` -> Worker `ban-do-3d-api` (kiểm lại ở Settings -> Bindings).
2. **Tên miền trò chơi**: project `tsudev-ban-do-3d` -> Custom domains -> `ban-do-3d.tsudev.com`; ở tài khoản giữ vùng
   `tsudev.com` thêm `CNAME ban-do-3d -> tsudev-ban-do-3d.pages.dev` (Cloudflare chỉ dẫn đúng bản ghi khi gắn).
3. **Studio - Access TRƯỚC, deploy SAU**: tạo project `tsudev-ban-do-3d-studio`, rồi Zero Trust -> Access -> Applications ->
   ứng dụng studio ĐANG CÓ -> thêm tên miền `studio-ban-do-3d.tsudev.com`, `tsudev-ban-do-3d-studio.pages.dev` và
   `*.tsudev-ban-do-3d-studio.pages.dev` vào CÙNG ứng dụng (giữ nguyên AUD -> Worker không phải đổi `ACCESS_AUD`, vốn chỉ nhận
   một giá trị - `workers/api/src/access.ts`). Access cho tên miền riêng chỉ làm được khi vùng `tsudev.com` cùng tài khoản với
   Zero Trust - nếu không, chuyển vùng hoặc chuyển cả project sang tài khoản tsudev (Q3).
4. **Đổi project đang phục vụ**: sửa `DU_AN_DANG_PHUC_VU` trong `src/loi/ten-mien.ts` sang phần tử đầu của `DU_AN_PAGES` +
   `name` trong `wrangler.toml` / `studio-pages/wrangler.toml` (cổng `tools/kiem-tra/dau-vet.mjs` biết hai dòng này) -> PR ->
   `./agents.sh phat-hanh game` + `phat-hanh studio`. Đo bằng tệp CHỈ có ở bản mới, đừng tin mã 200.
5. **Đăng nhập Google** (nếu bật): Google Cloud Console -> OAuth client -> thêm Redirect URI
   `https://ban-do-3d.tsudev.com/api/dang-nhap/google/ve` (giữ URI cũ tới bước 7).
6. **Worker**: `cd workers/api && npx wrangler deploy` và `cd workers/phong && npx wrangler deploy` (nguồn được phép mới).
7. **Bản cũ chỉ chuyển hướng**: project cũ -> Bulk Redirects / `_redirects` 301 về tên miền mới một thời gian (nếu phía khách
   nhúng đồng ý), rồi gỡ tên miền cũ khỏi project cũ. Cuối cùng xóa `GOC_CU` và phần tử cũ của `DU_AN_PAGES` trong
   `src/loi/ten-mien.ts` (cổng dấu vết sẽ đòi xóa các dòng miễn trừ tương ứng).
8. **Khách nhúng ngoài**: `NGUON_NHUNG_NGOAI` hiện giữ khách nhúng cũ (Q2 = giữ như khách ngoài). Khách đổi `iframe.src` sang
   `https://ban-do-3d.tsudev.com/nhung` (hoặc truyền `goc` cho SDK) trước bước 7.

## Dữ liệu D1 + Cloudflare Access (rà khi chuyển)

- Tài khoản studio / nhật ký kiểm toán có email người quản trị cũ: rà ở trang Người dùng của studio, gỡ người không còn quản
  trị. Không xóa thẳng bằng SQL - nhật ký kiểm toán là hồ sơ; cần xóa hàng loạt thì viết migration mới `000N_...sql` + mã băm.
- Chính sách Access của nhóm người quản trị cũ -> thay bằng danh sách email / danh tính tsudev.
