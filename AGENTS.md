# AGENTS.md - tsumind-nuicam3d

> **ĐỌC FILE NÀY ĐẦU TIÊN trong mọi phiên làm việc mới.**

## Phần A - Quy ước chung của hệ sinh thái (KHÔNG SỬA Ở ĐÂY)

Toàn bộ quy ước chung nằm trong bản sao chỉ-đọc tại
[`.standards/AGENTS.md`](.standards/AGENTS.md). `MUST` đọc file đó trước.

Bản quy ước repo này đang dùng: xem [`.standards-version`](.standards-version).

| Cần gì | Đọc file nào |
| --- | --- |
| Điểm vào, nguyên tắc chung | `.standards/AGENTS.md` |
| Quy trình phiên, khóa file, bàn giao | `.standards/docs/AGENT_PROTOCOL.md` |
| Bảo mật bắt buộc | `.standards/docs/SECURITY_BASELINE.md` |
| Quy tắc `.gitignore` | `.standards/docs/GITIGNORE_POLICY.md` |
| Nhánh, commit, PR, phát hành | `.standards/docs/GIT_WORKFLOW.md` |
| Đăng nhập, đăng ký, xác minh tài khoản | `.standards/docs/AUTH_AND_ACCOUNT.md` |
| Giao diện và token | `.standards/docs/DESIGN_SYSTEM.md` |
| Logo, favicon, icon ứng dụng | `.standards/docs/BRAND_ASSETS.md` |
| tsumind.com, siêu dữ liệu, chân trang | `.standards/docs/ECOSYSTEM_IDENTITY.md` |
| Cấu trúc thư mục | `.standards/docs/PROJECT_STRUCTURE.md` |
| Hạ tầng 0 đồng | `.standards/docs/FREE_TIER_STACK.md` |
| Kiểm thử và chất lượng mã | `.standards/docs/TESTING_QUALITY.md` |
| Khả năng truy cập | `.standards/docs/ACCESSIBILITY.md` |
| Phiên bản và CHANGELOG | `.standards/docs/VERSIONING.md` |

`MUST NOT` sửa bất kỳ file nào trong `.standards/`. Cần đổi quy ước thì mở đề
xuất tại repo `tsumind-standards` theo `.standards/docs/SYNC.md` mục 1.

## Phần B - Riêng của repo này

### B.1. Repo này là gì

- **Sản phẩm**: Núi Cấm 3D - trò chơi khám phá thế giới 3D dựng từ địa hình thật (DEM, OpenStreetMap, ảnh vệ
  tinh), chạy trong trình duyệt, có studio World Editor để sửa thế giới. Repo private `TsuGameLabs/tsumind-nuicam3d`
  (đổi tên từ `TsuGameLabs/ban-do-3d` rồi `TsuGameLabs/tsudev-ban-do-3d` ngày 12/11/2026; KHÔNG BAO GIỜ tạo lại repo mang
  một trong hai tên cũ - GitHub bỏ chuyển hướng). Slug sản phẩm: `nuicam3d` (thư mục `~/projects/TsuGameLabs/tsumind-nuicam3d`).
- **Loại**: app Android (`app/`: vỏ Flutter, trò chơi là bản web đóng trong APK; `QUYET_DINH.md` 31/12/2026) + studio quản trị web +
  Worker máy chủ. Trang web còn chơi được cho tới khi APK tải được.
- **Hạng sản phẩm**: A - có studio đăng nhập (xem B.4 về danh tính). **Mức phân loại dữ liệu cao nhất**: D2 (nhật ký
  truy cập theo thiết bị: IP, quốc gia, nhà mạng - hiện ở trang Riêng tư của trò chơi).
- **Tên miền**: MỘT nguồn `src/loi/ten-mien.ts` (mọi nơi khác đọc từ đó, cổng `tools/kiem-tra/dau-vet.mjs` chặn chuỗi rải).
- **Người liên hệ khi có sự cố**: chủ project TsuMIND.
- Từ 17/10/2026 trò chơi KHÔNG dùng dữ liệu / tài nguyên của hệ thống khác: nội dung (địa danh, đơn vị, câu nói, gói thế
  giới) chỉ ở D1 của Worker `ban-do-3d-api`, sửa ở studio. Không cron kéo từ nơi khác, bài thử trình duyệt dùng
  `playwright-core` của chính repo này. ĐỪNG nối sang hệ thống khác.

**Stack**
- three.js 0.170 · Rapier 0.14 (WASM) · TypeScript 5.6 thuần (KHÔNG React trong game) · Vite 5 · Vitest. Gói khởi động gzip
  trần 300 kB (`tools/kiem-tra/ngan-sach.mjs`) - mỗi kB là thời gian tải trên điện thoại yếu; module mới nặng thì `import()` trễ.
- Hai trang: `index.html` (giới thiệu tĩnh) + `tham-quan.html` (trò chơi), thêm `nhung.html` (bản đồ nhúng cho khách ngoài).
  STUDIO là bản build RIÊNG (`npm run build:studio` -> `dist-studio/`: `quan-tri.html` ở `/` + `studio.html` World Editor),
  Pages project riêng sau Cloudflare Access; tuyến `/api/studio/*` của Worker kiểm JWT Access + vai trò D1, THIẾU cấu hình là
  503 (đóng khi lỗi). Dựng: `docs/HUONG_DAN_STUDIO_C3.md`.
- Máy chủ: `workers/api` (Worker + D1 `ban-do-3d` + cron) · `workers/phong` (phòng nhiều người, Durable Objects) · Pages
  Function `functions/api/[[path]].js` (CHỈ chuyển các tuyến đã liệt kê - không mở thành proxy chung).

**Cấu trúc thư mục**
```
src/main.ts          vòng lặp + nối các lớp (lớn - đọc theo đoạn, grep trước)
src/loi/             LÕI THUẦN (không three.js / DOM) + __tests__/ - logic mới đặt ở đây để test được
src/the-gioi/        lớp three.js: cảnh, nhân vật, xe, đèn, hạ tầng, thời tiết
src/giao-dien/       HUD, hộp thoại, menu, bản đồ nhỏ, album, chế độ ảnh / phim
src/dieu-khien/      bàn phím (chống bộ gõ Telex), cảm ứng, cần điều khiển
src/am-thanh/        âm thanh môi trường (co-ban) + nhạc / bước chân / máy (mo-rong)
src/tai-nguyen/      AssetManager (Meshopt, KTX2 tắt mặc định)
src/studio/          World Editor + trang quản trị studio (không vào gói game)
studio-pages/        wrangler.toml + Pages Function + _headers của studio (deploy TỪ thư mục này)
public/              data/ (địa hình, OSM), models/ (.glb có mã băm + manifest), sw.js, _headers (CSP)
tools/               geo/ (DEM, OSM, vệ tinh) · blender/ (dựng mô hình) · tai-nguyen/ · kiem-tra/ (cổng) · thu/ (thử trình duyệt)
workers/             api/ + phong/ (wrangler riêng từng thư mục)
docs/ke-hoach/       kế hoạch từng đợt · docs/tai-lieu-goc/ bản nháp người dùng (không commit)
logs/                STATE.md, LOCKS.md, handover/ theo bộ quy ước (xem B.4 về điều phối nhiều máy)
```

### B.2. Chạy trong 5 phút

```bash
npm ci && npm run prepare       # cài + bật hook pre-commit (gitleaks + check-standards)
npm run dev                     # http://localhost:3010 (3008 là cổng của app khác trên máy dùng chung)
npm run type-check && npm test
npm run kiem-tra-phat-hanh      # CỔNG DUY NHẤT trước phát hành: tsc + vitest + build + ngân sách + vệ sinh + dấu vết
./scripts/check-standards.sh && ./scripts/sync-standards.sh --check
```

- Thử trình duyệt: `CHROME=~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome node tools/thu/<bai>.mjs` (cần dev
  server). Máy không card đồ hoạ: 1-3 khung/giây - chờ theo `window.__tg` (đồng hồ trò chơi), không theo đồng hồ thật. KHÔNG
  sửa `src/` / `public/` khi bài thử đang chạy (Vite nạp lại trang = hỏng giả); KHÔNG chạy chồng hai lượt thử
  (`./agents.sh runners`).

**Phát hành (đã uỷ quyền agent tự làm khi cổng xanh)**
- Push `main` KHÔNG deploy (Pages kiểu tải thẳng). Production: `./agents.sh phat-hanh game` (= cổng + `wrangler pages deploy`
  CHỈ từ đúng `origin/main` sau merge). Xem trước: `phat-hanh game --xem-truoc` -> `https://<id>.<du-an>.pages.dev` TRƯỚC khi
  lên main nếu đổi bộ nạp / worker / wasm (CSP thật chỉ có ở Pages - máy dev không có).
- Đo bản đang phục vụ bằng tệp CHỈ có ở bản mới (`curl -sL -H 'Accept: */*' <gốc trò chơi>/tham-quan`), đừng tin mã 200.
- Studio: `./agents.sh phat-hanh studio`. Tên Pages project của game / studio: `DU_AN_DANG_PHUC_VU` ở `src/loi/ten-mien.ts`.
- TÀI KHOẢN CLOUDFLARE: mọi hạ tầng (Pages, Worker, D1, R2, Access) ở tài khoản TsuMIND (phiếu 20261112-02). Lệnh wrangler
  Pages (`phat-hanh`, tự lấy từ kho + ghim account) dùng bó `cloudflare-tsumind-pages` qua `tsu-kv chay` (TK1, CHỈ Pages Edit; ADR-0058). Worker/D1/R2 dùng bó `cloudflare-tsumind-workers`: `tsu-kv --tai-khoan may-agent-ghi chay cloudflare-tsumind-workers -- npx wrangler ...` - phiên `wrangler login` trên máy là
  tài khoản khác, KHÔNG đăng nhập lại.
- Worker: từ `workers/api` `npx wrangler d1 migrations apply ban-do-3d --remote && npx wrangler deploy`; `workers/phong`
  `npx wrangler deploy` (deploy `phong` TRƯỚC `api`). Bí mật `PHIEN_KHOA` dùng CHUNG hai Worker.

### B.3. Ranh giới sở hữu file

Điều phối nhiều máy / terminal bằng LÀN (khoá toàn cục trên origin): bảng làn ở `docs/LAM_VIEC_SONG_SONG.md` mục 2.

| Vùng | Chủ sở hữu |
| --- | --- |
| `src/tro-choi/`, `src/the-gioi/`, `src/giao-dien/`, `src/dieu-khien/`, `src/am-thanh/`, `src/main.ts`, trang HTML game, `public/` | làn `tro-choi` |
| `app/` (trừ `app/goi/`: bản chép ghim của game-kit, không sửa tay), `src/nen-tang/`, `vite.app.config.ts` | làn `tro-choi` |
| `src/studio/`, `studio.html`, `quan-tri.html`, `studio-pages/`, `vite.studio.config.ts` | làn `studio` |
| `workers/api/`, `functions/`, `public/_headers`, `public/_routes.json` | làn `api` |
| `workers/phong/` | làn `phong` |
| `tools/blender/`, `tools/tai-nguyen/`, `public/models/` | làn `tai-nguyen` |
| `docs/`, `tools/kiem-tra/`, `agents.sh`, `logs/` | làn `tai-lieu` |
| `.standards/`, `scripts/*-standards.sh`, `.standards-version` | `tsumind-org/tsumind-standards` - chỉ đồng bộ |
| `.githooks/pre-commit`, `.github/workflows/standards.yml` | mẫu từ `TsuGameLabs/tsumind-game-kit` (khung/) - phần riêng repo ghi chú trong tệp |
| `public/favicon.ico`, `public/favicon-*x*.png`, `public/apple-touch-icon.png`, `public/android-chrome-*`, `public/og-image.png`, `public/tsumind-logo-64.webp` | sinh bởi `tsumind-game-kit/tools/sinh-thuong-hieu.mjs nuicam3d --dich public` (id danh mục; trước 12/11/2026 là `ban-do-3d`) - không sửa tay. Kiểm: thêm `--check` (chỉ báo thiếu `site.webmanifest` - đúng, repo dùng `manifest.webmanifest`). Sinh lại: chạy KHÔNG `--check` rồi xóa `public/site.webmanifest` (giữ `manifest.webmanifest`) |
| `public/manifest.webmanifest` | của repo (PWA toàn màn hình nằm ngang) - tên + bộ icon theo TsuMIND |

### B.4. Điểm lệch chuẩn đã biết

| Lệch ở đâu | Vì sao | Kế hoạch |
| --- | --- | --- |
| Tên NỘI BỘ còn `ban-do-3d` sau khi đổi slug sang `nuicam3d` (12/11/2026): khóa `localStorage` `ban-do-3d.*`, Worker `ban-do-3d-api` / `ban-do-3d-phong`, D1 `ban-do-3d`, R2 `ban-do-3d-tep`, bộ đệm service worker | Người dùng không thấy; đổi khóa làm người chơi mất cài đặt / tiến độ, đổi Worker / D1 / R2 phải chuyển dữ liệu + secret lần nữa | Giữ. Tên CÔNG KHAI (repo, thư mục, Pages, tên miền, tên hiển thị) đều là `nuicam3d` / "Núi Cấm 3D" |
| Repo ở org `TsuGameLabs`, không ở `tsumind-org` (`.standards/AGENTS.md` mục 4) | Chủ project chọn org riêng cho mảng game (12/11/2026) | Giữ; ghi nhận ở `tsumind-game-kit/README.md` |
| Điều phối dùng `agents.sh` + `AGENTS_LOG.md` / `AGENTS_BOARD.md` / `AGENTS_KICKOFF.md` (khoá làn trên origin) song song `logs/` | Nhiều máy chạy phase song song; khoá theo tệp trong `logs/LOCKS.md` không nguyên tử giữa các máy | `logs/STATE.md` tóm tắt + trỏ; chuyển hẳn khi `tsumind-standards` có giao thức nhiều máy |
| Kế hoạch / nhật ký cũ (`docs/ke-hoach/*`, `AGENTS_LOG.md`, `QUYET_DINH.md`) còn ngày `YYYY-MM-DD` và nhắc hệ thống cũ | Hồ sơ lịch sử, không phải văn bản hiển thị | Giữ nguyên (cổng dấu vết miễn trừ đúng các tệp hồ sơ, danh sách trong `tools/kiem-tra/dau-vet.mjs`) |
| Migration D1 đã áp dụng còn chuỗi cũ / gạch dài | Migration BẤT BIẾN (mã băm `MA_BAM.txt`) | Giữ; thay đổi chỉ bằng migration mới |
| Tên miền cũ còn trả 301 về tên miền tsudev | Liên kết / dấu trang cũ ngoài Internet | Hai Pages project cũ ở tài khoản Cloudflare cũ CHỈ chứa `_redirects` (không binding, không dữ liệu); mã nhận origin `tsumind.com` và origin `tsudev.com` liền trước (`GOC_CU` ở `src/loi/ten-mien.ts`). Worker / D1 / R2 cũ đã gỡ 12/11/2026 |
| Studio dùng Cloudflare Access (OTP) + vai trò D1, chưa dùng danh tính TsuMIND (`AUTH_AND_ACCOUNT.md`) | Danh tính TsuMIND chưa có cổng cho Pages / Worker ngoài | Giữ Access (không hạ bảo mật); chuyển khi danh tính TsuMIND có SSO cho sản phẩm hạng A |
| Tên địa danh công khai "UBND xã ..." / "Ủy ban nhân dân ..." (trụ sở xã) trong dữ liệu, lõi tìm trụ sở, bài thử; từ cấm đặt tên `ubnd` ở `workers/phong/src/loc.ts` | Trụ sở xã là một ĐỊA ĐIỂM trên bản đồ (OSM / studio), không phải dữ liệu tổ chức; từ cấm chống mạo danh | Giữ; cổng `dau-vet.mjs` chỉ chặn tên miền / project / nhắc hệ thống cũ |
| Giao diện game dùng màu riêng, không token tsumind; chưa có bộ chọn Sáng / Ấm / Tối | Trò chơi 3D có HUD riêng; trang giới thiệu dùng chân trang TsuMIND | Chuyển dần khi làm lại giao diện |
| CI GitHub Actions chỉ chạy quy ước + gitleaks + kiểu + vitest (không build / ngân sách / thẻ chia sẻ) | Build cần dữ liệu địa hình + thời gian dài; đo 12/11/2026: Actions ở org `TsuGameLabs` CHẠY ĐƯỢC (PR #53 đạt) | `kiem-tra-phat-hanh` trên máy vẫn là cổng phát hành; thêm job build khi cần |

### B.5. Việc riêng của repo cần biết trước khi sửa

- Gạch nối CHỈ ASCII `-` (không em/en dash) ở mọi nơi. Conventional Commits; tiêu đề <= 95 ký tự. Ngày hiển thị `DD/MM/YYYY`.
- Migration D1 BẤT BIẾN: tệp mới `000N_...sql` + dòng mã băm trong `workers/api/migrations/MA_BAM.txt`.
- CSP: không `unsafe-eval`, không nới CSP để chữa lỗi (KTX2 từng làm treo production 16/10/2026). Không console / sourcemap ở
  bản build.
- Logic mới: hàm THUẦN trong `src/loi/` + test vitest; lớp three.js chỉ dựng hình. Không cấp phát trong vòng lặp khung hình.
- Không dữ liệu cá nhân trong repo; ảnh / video người chơi KHÔNG tải lên máy chủ.
- Tên miền / nguồn được phép: CHỈ sửa ở `src/loi/ten-mien.ts`. KHÔNG có khách nhúng ngoài: `/nhung`
  chỉ cho studio nhúng, `NGUON_NHUNG_NGOAI` rỗng - thêm website nào là quyết định của chủ project (12/11/2026).
- Đầu phiên: `./agents.sh brief` -> `./agents.sh inbox agent-game` -> `./agents.sh runners` -> `./agents.sh claims` ->
  `git log --oneline -10` -> `git status --short`. Chi tiết: `AGENTS_KICKOFF.md`. Bẫy đã gặp: `docs/BAY_DA_GAP.md`. NHIỀU MÁY /
  TERMINAL: `docs/LAM_VIEC_SONG_SONG.md`. Người dùng gõ `/luong <A|B|C> [phase]` hoặc viết "Làm luồng A ..." = làm ĐÚNG quy
  trình `.claude/commands/luong.md` (`./agents.sh tiep` chọn phase kế / phase dở; không tự chọn phase, không làm lại phase đã XONG).
- GitHub: trước `gh` / push chạy `gh api user -q .login` (tài khoản `gh` dùng chung giữa các phiên).
