# CLAUDE.md - trò chơi 3D xã Núi Cấm (`3d.xanuicam.vn`)

Repo ĐỘC LẬP `TsuGameLabs/ban-do-3d` (private; chuyển từ `xanuicam/ban-do-3d` ngày 11/11/2026), tách hẳn khỏi codebase điều hành `xanuicam/ubnd` (`~/projects/ubnd`).
Mọi mã, tài nguyên, công cụ dựng, kế hoạch và nhật ký của trò chơi nằm Ở ĐÂY. Từ 17/10/2026 (phase C4) hai repo KHÔNG dùng dữ liệu
/ tài nguyên của nhau: nội dung (địa danh, đơn vị, câu nói, gói thế giới) chỉ ở D1 của Worker `ban-do-3d-api`, sửa ở studio
`studio3d.xanuicam.vn`; không còn cron kéo từ ubnd, không còn lối lùi về `api.xanuicam.vn`, bài thử trình duyệt dùng
`playwright-core` của chính repo này. ĐỪNG nối lại sang ubnd.

> Tệp này là NGỮ CẢNH TĨNH, nạp đầu mọi phiên. Đừng sửa giữa phiên. `AGENTS.md` là BẢN SAO cho công cụ agent khác - sửa tệp
> này rồi chạy `node tools/kiem-tra/dong-bo-agents-md.mjs --apply` (cổng phát hành chạy `--check`).

## Stack
- three.js 0.170 · Rapier 0.14 (WASM) · TypeScript 5.6 thuần (KHÔNG React trong game) · Vite 5 · Vitest. Gói khởi động gzip
  trần 300 kB (`tools/kiem-tra/ngan-sach.mjs`) - mỗi kB là thời gian tải trên điện thoại yếu; module mới nặng thì `import()` trễ.
- Hai trang: `index.html` (giới thiệu tĩnh) + `tham-quan.html` (trò chơi). STUDIO là bản build RIÊNG (`npm run build:studio` ->
  `dist-studio/`: `quan-tri.html` ở `/` + `studio.html` World Editor), Pages project `ubnd-3d-studio` sau Cloudflare Access; tuyến
  `/api/studio/*` của Worker kiểm JWT Access + vai trò D1, THIẾU cấu hình là 503 (đóng khi lỗi). Dựng: `docs/HUONG_DAN_STUDIO_C3.md`.
- Máy chủ: `workers/api` (Worker + D1 `ban-do-3d` + cron) · `workers/phong` (phòng nhiều người, Durable Objects) · Pages
  Function `functions/api/[[path]].js` (CHỈ chuyển các tuyến đã liệt kê - không mở thành proxy chung).

## Cấu trúc thư mục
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
docs/ke-hoach/       kế hoạch từng đợt (đợt mới nhất: KE_HOACH_DOT_5.md) · docs/tai-lieu-goc/ bản nháp người dùng (không commit)
```

## Chạy và kiểm
- `npm run dev` -> http://localhost:3010 (ĐỔI từ 3008 ngày 17/10/2026: 3008 là app `trungtamdieuhanh.` của ubnd).
- `npm run type-check` · `npm test` · `npm run kiem-tra-phat-hanh` (tsc + vitest + build + ngân sách + vệ sinh bản build +
  đồng bộ AGENTS.md) = cổng DUY NHẤT trước phát hành (không có CI - GitHub Actions không chạy được vì billing).
- Thử trình duyệt: `CHROME=~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome node tools/thu/<bai>.mjs` (cần dev server). Máy không card đồ hoạ: 1-3 khung/giây - chờ theo `window.__tg` (đồng hồ trò
  chơi), không theo đồng hồ thật. KHÔNG sửa `src/` / `public/` khi bài thử đang chạy (Vite nạp lại trang = hỏng giả); KHÔNG chạy
  chồng hai lượt thử (`./agents.sh runners`).

## Phát hành (đã uỷ quyền agent tự làm khi cổng xanh)
- Push `main` KHÔNG deploy (Pages `ubnd-3d` kiểu tải thẳng). Phát hành production: `./agents.sh phat-hanh game` (= cổng + `wrangler pages
  deploy dist --project-name ubnd-3d --branch main`, CHỈ từ đúng `origin/main` sau merge). Xem trước: `phat-hanh game --xem-truoc` -> `https://<id>.ubnd-3d.pages.dev`
  TRƯỚC khi lên main nếu đổi bộ nạp / worker / wasm (CSP thật chỉ có ở Pages - máy dev không có).
- Đo bản đang phục vụ bằng tệp CHỈ có ở bản mới (`curl -sL -H 'Accept: */*' https://3d.xanuicam.vn/tham-quan`), đừng tin mã 200.
- Studio: `./agents.sh phat-hanh studio` (= `npm run build:studio && cd studio-pages && npx wrangler pages deploy ../dist-studio --project-name ubnd-3d-studio --branch main`).
- Worker: từ `workers/api` `npx wrangler d1 migrations apply ban-do-3d --remote && npx wrangler deploy`; `workers/phong`
  `npx wrangler deploy`. Bí mật `PHIEN_KHOA` dùng CHUNG hai Worker.

## Luật
- Gạch nối CHỈ ASCII `-` (không em/en dash) ở mọi nơi. Conventional Commits; tiêu đề <= 95 ký tự.
- Migration D1 BẤT BIẾN: tệp mới `000N_...sql` + dòng mã băm trong `workers/api/migrations/MA_BAM.txt`.
- CSP: không `unsafe-eval`, không nới CSP để chữa lỗi (KTX2 từng làm treo production 16/10). Không console / sourcemap ở bản build.
- Logic mới: hàm THUẦN trong `src/loi/` + test vitest; lớp three.js chỉ dựng hình. Không cấp phát trong vòng lặp khung hình.
- Không dữ liệu cá nhân trong repo; ảnh / video người chơi KHÔNG tải lên máy chủ.

## Điều phối (một repo, có thể nhiều agent)
Đầu phiên: `./agents.sh brief` -> `./agents.sh inbox agent-game` -> `./agents.sh runners` -> `./agents.sh claims` -> `git log --oneline -10` ->
`git status --short`. Chi tiết: `AGENTS_KICKOFF.md`. Bẫy đã gặp: `docs/BAY_DA_GAP.md`. NHIỀU MÁY / TERMINAL: `docs/LAM_VIEC_SONG_SONG.md`.
Người dùng gõ `/luong <A|B|C> [phase]` hoặc viết "Làm luồng A ..." = làm ĐÚNG quy trình `.claude/commands/luong.md`
(`./agents.sh tiep` chọn phase kế / phase dở; không tự chọn phase, không làm lại phase đã XONG).
