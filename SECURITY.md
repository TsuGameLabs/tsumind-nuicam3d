# Chính sách bảo mật

Repo này thuộc hệ sinh thái [TsuDEV](https://tsudev.com) và tuân theo chính sách chung tại
[`.standards/SECURITY.md`](.standards/SECURITY.md) cùng chuẩn
[`.standards/docs/SECURITY_BASELINE.md`](.standards/docs/SECURITY_BASELINE.md).

## Báo lỗ hổng

KHÔNG mở issue công khai. Báo riêng qua GitHub Security Advisory của repo (tab Security -> Report a vulnerability),
hoặc kênh nêu trong `.standards/SECURITY.md`. Kèm mô tả, bước tái hiện, phạm vi ảnh hưởng.

## Riêng repo này

- Hạng A (studio đăng nhập), dữ liệu cao nhất D2: nhật ký truy cập theo thiết bị (IP, quốc gia, nhà mạng) ở D1, công
  bố trong trang Riêng tư của trò chơi. Ảnh / video người chơi KHÔNG tải lên máy chủ.
- Studio đứng sau Cloudflare Access (kể cả tên miền `*.pages.dev`); Worker kiểm JWT Access + vai trò D1, thiếu cấu
  hình thì trả 503 (đóng khi lỗi). Không bao giờ deploy studio vào Pages project chưa có Access.
- CSP nghiêm ở `public/_headers` và `studio-pages/_headers`: không `unsafe-eval` (chỉ `wasm-unsafe-eval` cho Rapier /
  Meshopt), không nới CSP để chữa lỗi. Không console / sourcemap ở bản build (`tools/kiem-tra/ve-sinh.mjs`).
- Bí mật (`PHIEN_KHOA`, khoá Access) chỉ ở `wrangler secret`, không bao giờ vào repo. Org gói Free nên repo private
  KHÔNG có secret scanning / push protection phía GitHub: lớp chặn là hook `.githooks/pre-commit` (gitleaks
  `--staged --ignore-gitleaks-allow`) + CI (gitleaks binary ghim sha256). Bật hook: `npm run prepare`.
- Phụ thuộc npm ghim bằng lockfile, cài bằng `npm ci`; `npm audit` trước phát hành.
