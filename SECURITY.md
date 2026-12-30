# Chính sách bảo mật

Repo này thuộc hệ sinh thái [TsuMIND](https://tsumind.com) và tuân theo chính sách chung tại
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
- Token Cloudflare ở kho Bitwarden, lấy bằng `tsu-kv chay` (ADR-0058 bộ quy ước) - KHÔNG trong repo.
- Phụ thuộc npm ghim bằng lockfile, cài bằng `npm ci`; `npm audit` trước phát hành.
- Chuỗi cung ứng (phase SEC5, 23/11/2026) - `npm run kiem-tra-phat-hanh` bước cuối `tools/kiem-tra/chuoi-cung-ung.mjs`:
  - gitleaks phải ĐÚNG mã băm ghim ở `tools/kiem-tra/cong-cu.json` (sha256 của CẢ tarball và binary, trùng với
    `.github/workflows/standards.yml`) rồi quét cây làm việc (`gitleaks-cay-lam-viec.toml` - bỏ `node_modules` /
    bản dựng / tài nguyên nhị phân: 7 giây thay vì 2 phút 20). Nâng phiên bản = đổi cả bốn chỗ.
  - `osv-scanner --lockfile package-lock.json`: lỗ hổng Critical / High là CHẶN; chưa cài thì cổng chỉ cảnh báo.
  - SBOM CycloneDX 1.5 -> `dist/sbom.cdx.json` (sinh từ lockfile, `src/loi/sbom.ts`).
  - Quét TAY trước phát hành lớn: `npm run sast` (Semgrep) và `npm run dast [URL]` (OWASP ZAP baseline - KHÔNG quét
    production, dùng bản xem trước Pages hoặc máy dev).
  - Trạng thái 10 tiêu chí nghiệm thu của SPEC-SEC-2026-V2: `docs/20261123-SEC5-bao-cao-nghiem-thu-SPEC-muc-9.md`.
- Tuyến BẪY (SEC5): `/wp-login.php`, `/api/admin`, `/x.php`... (`src/loi/tuyen-bay.ts`) - gọi một lượt là bị chặn bậc 2
  (1 giờ). Phản hồi phải giống hệt đường không tồn tại; thêm đường bẫy dạng trang thì PHẢI khai trong
  `public/_routes.json`.
