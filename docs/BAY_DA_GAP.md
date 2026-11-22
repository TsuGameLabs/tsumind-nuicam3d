# Bẫy đã gặp (chép từ bộ nhớ agent của repo ubnd, 17/10/2026 - chỉ phần thuộc trò chơi)

Mỗi mục: triệu chứng -> gốc rễ -> cách làm đúng. Tra bằng `./agents.sh find "<từ khoá>"`.

## KHONG DEPLOY - push main không phát hành
Pages `ubnd-3d` kiểu TẢI THẲNG, không nối Git: push `main` xong production vẫn bản cũ mãi (15/10: chờ 15 phút, không có lượt
deploy nào). Phát hành bằng `wrangler pages deploy`. Trước commit kiểm `git branch --show-current` (cây hay đứng ở nhánh phase).

## KTX2 - CSP thật chỉ có ở Pages
16/10: bộ giải mã Basis (Emscripten) tạo hàm từ chuỗi trong worker; CSP `script-src 'self' 'wasm-unsafe-eval'` chặn -> trang treo
màn tải ~10 phút trên production; máy dev không có CSP nên mọi phép thử xanh. KTX2 tắt (bật bằng `TN_KTX2=1`), KHÔNG nới CSP.

## DO DEPLOY - đo đúng bản đang phục vụ
- `wrangler pages deployment list` cột "Active" có thể còn đang xếp hàng: hỏi API `latest_stage` = deploy/success.
- Đo HTML bằng `curl -sL -H 'Accept: */*'` (WAF chặn trình duyệt không đầu / curl mặc định bằng trang "Chờ một chút...").
- Cache-buster CẢ trang lẫn bundle; chuỗi phân biệt phải VẮNG ở bản cũ; mốc đo phải lấy TRƯỚC khi deploy.
- Deploy báo Failure ở bước upload: build đã xong - chạy lại lệnh deploy.

## CONG 3010 - dev server và bài thử trình duyệt
- Dev server Vite :3010 (trước 17/10 là :3008 - trùng app `trungtamdieuhanh.` của ubnd, hai bên giành cổng).
- Sửa `src/` / `public/models` khi bài thử Playwright đang chạy -> Vite nạp lại trang -> hỏng giả ("xương chậu không đo được").
- Hai lượt Chromium phần mềm cùng lúc -> tải ~10, `page.goto` quá 30 giây. Việc nặng song song (Blender, verify-local của ubnd)
  cũng làm bài thử quá giờ. Kiểm `./agents.sh runners` trước.
- Chromium không đầu chạy được không cần sudo (bản ở `~/.cache/ms-playwright/chromium-1243`); playwright-core mượn từ
  `~/projects/ubnd/backend/node_modules`.
- Lần đầu gặp module mới (vd `postprocessing`) Vite tối ưu phụ thuộc rồi TỰ NẠP LẠI trang - chạy lại bài thử.

## PHIEN_KHOA - bí mật dùng chung hai Worker
`workers/api` (cookie thiết bị, vé phòng) và `workers/phong` (đọc vé) cùng một khoá. Xoay thì đặt lại cả hai.

## NGAN SACH - gói khởi động
Gzip trần 300 kB (cuối đợt 4: 284 kB). Module mới nặng (DoF, phim, ảnh, tiếng Anh) nạp trễ bằng `import()`.

## PHONG MA - kết nối cũ của cùng thiết bị
Máy chủ đóng kết nối cũ bằng `close(4001)`: với WebSocket hibernation, đóng PHÍA MÁY CHỦ không gọi `webSocketClose`, nên tin
`ra` không được phát - người khác (và chính mình qua danh sách `chao-mung`) giữ một "người chơi ma". Đợt 5 P4 sửa.

## ĐỢT 9 (Q10-Q19) - bẫy mới
- **`git add -A` gom tài liệu / video người dùng** thả ở gốc repo (90 MB video, bản đặc tả). Luôn stage đường dẫn rõ ràng; tệp người
  dùng mới thì thêm vào `.gitignore`.
- **Bài thử chính tả Z31** (`dot-9-q1.test.ts`) chỉ quét tệp ĐÃ THEO DÕI: nhánh chưa commit thì xanh, gộp vào `main` mới đỏ. Chạy bộ
  sửa kiểu bỏ dấu (uỷ -> ủy, hoá -> hóa...) cho tệp mới TRƯỚC khi gộp.
- **Vite tối ưu phụ thuộc giữa chừng** khi `import()` lần đầu một thư viện chưa gặp (gltf-transform, meshoptimizer, proj4, rhino3dm):
  nạp lại cả trang -> hộp thoại biến mất, bài thử treo. Thêm vào `optimizeDeps.include` của `vite.config.ts`.
- **`typeof x` với `const` chưa tới dòng khai báo (TDZ) vẫn ném lỗi** - hàm gọi sớm phải dùng biến `let` khai báo trước, gán sau.
- **`visibilitychange` bắn ở `document`** (sự kiện tự tạo không `bubbles` thì `window` không nhận) - nghe ở `document` + `pagehide`.
- **`page.route` của Playwright vẫn trả lời khi `context.setOffline(true)`** - giả lập mất mạng bằng `route.abort('internetdisconnected')`.
- **polygon-clipping lỗi "Unable to find segment"** khi hợp nhiều mảnh chạm nhau (đệm vùng): làm tròn tọa độ 1e-4, xoay lệch đa giác
  đỉnh, hợp dần có bắt lỗi.
- **Lưới tam giác dải dọc** (`tamGiacHoa`): bỏ tam giác suy biến - không thì mặt có hướng ngược làm sai kiểm pháp tuyến / vật cản.
- **Viền trạng thái mỗi thao tác một `Line`**: 10.000 đối tượng nháp = 10.000 lượt vẽ. Gom theo màu thành một `LineSegments`.
- **Cloudflare tự chèn script nội tuyến** (JavaScript detections của Bot Fight Mode) vào trang giới thiệu -> CSP chặn, Lighthouse báo
  lỗi console. Không nới CSP; tắt "JavaScript detections" trong bảng Cloudflare nếu muốn sạch.

## 20/10/2026 - production không mở được ("Maximum call stack size exceeded")
- **Trải mảng vào đối số = tràn ngăn xếp**: `vt.push(...r.vt)` với lưới dải bồn hoa hai bên tuyến 520 m (~156.000 số) làm cả trò chơi
  không mở được; thông báo cũ lại đổ cho WebGL 2. V8 sập quanh 100.000 - 120.000 đối số, Safari iOS sớm hơn. Cấm `push(...a)`,
  `Math.min/max/hypot(...a)`, `fromCharCode(...a)`, `.apply(` - dùng `src/loi/mang.ts`; cổng `tools/kiem-tra/mau-nguy-hiem.mjs`
  (trong `kiem-tra-phat-hanh`) chặn. Bộ ba tọa độ viết rõ `a[0], a[1], a[2]`.
- **Dữ liệu studio không được làm sập khởi động**: mỗi lớp dựng từ gói thế giới chạy trong `thuLop` / `.catch(baoLop)` của `main.ts`;
  lỗi ngoài các lớp đó mà có gói -> tự nạp lại `?an-toan=1` (bỏ gói) một lần mỗi phiên. Lỗi gửi `POST /api/bao-loi` (D1 `bao_loi`,
  trang quản trị "Lỗi trò chơi") - đọc ở đó trước khi đoán. Thử: `tools/thu/khoi-dong-an-toan.mjs`.
- **Debugger CDP KHÔNG dừng ở lỗi tràn ngăn xếp** (`setPauseOnExceptions` bỏ qua RangeError này): tái hiện bằng máy dev + chuyển
  `/api/*` sang production (`page.route`) rồi đọc `e.stack`.
- **Chữ màn tải mỗi chữ cái một inline-block** + khoảng trắng không ngắt -> xuống dòng giữa từ ("si ze"). Nay gom theo từ; câu lỗi là
  chữ thường.

## NHUNG FRAME-ANCESTORS - trang duy nhất được nhúng (kế hoạch M, 20/10/2026)
`/nhung` là trang DUY NHẤT được đặt trong iframe, chỉ từ nguồn trong `frame-ancestors` (khớp `NGUON_NHUNG` ở `src/loi/nhung.ts`).
Pages GỘP tiêu đề của mọi luật `_headers` khớp đường: luật `/nhung` phải THÁO (`! Content-Security-Policy`, `! X-Frame-Options`) rồi đặt
lại, không thì `frame-ancestors 'none'` + `DENY` của `/*` vẫn thắng. Cổng `ngan-sach.mjs` kiểm điều này; thử thật bằng
`NHUNG=https://<id>.ubnd-3d.pages.dev node tools/thu/nhung-that.mjs` (giả nguồn trungtamdieuhanh. bằng Playwright route).

## LAM TRON RANH AP - 0,1 mm, không 0,1 m
Gán vùng / thêm đỉnh trên cạnh dài (ranh xã 1 km): điểm cắt bị làm tròn 0,1 m lệch khỏi cạnh vài cm -> dải mỏng hàng chục m², kiểm
báo hở / tràn ngoài xã / tự cắt (14/40 phép thử ngẫu nhiên). Làm tròn 1e-4 m (`tron` trong `src/loi/ranh-ap.ts`). Đỉnh ấp trên ranh xã
đều là GÓC ranh xã (cùng nút OSM) -> trang Ranh giới KHÓA khi kéo (Alt mở).

## WORKER CSP - worker từ tệp riêng dùng CSP của CHÍNH tệp đó (kế hoạch N2, 21/10/2026)
Bản đồ 2D MapLibre trên bản xem trước Pages treo ở vòng xoay, máy dev + `vite preview` đều xanh. Gốc rễ: worker MapLibre nạp từ
`/assets/maplibre-gl-worker-*.js` (cùng nguồn) -> trình duyệt áp CSP của PHẢN HỒI tệp worker (luật `/*`: `connect-src` không có
`tiles.openfreemap.org`), KHÔNG phải CSP của trang `/nhung` -> worker không tải được ô vector, `load` không bao giờ tới. Cách đúng:
luật `_headers` riêng cho tệp worker (`/assets/maplibre-gl-worker-*`, tháo `! Content-Security-Policy` rồi đặt `connect-src` cần
thiết); cổng `ngan-sach.mjs` kiểm luật này. Worker `blob:` thì ngược lại - kế thừa CSP của trang tạo ra nó.
Thêm: Vite `?worker&url` đóng gói worker (bỏ console, đặt mã băm); MapLibre 6 tự tìm worker cạnh `import.meta.url` - sau đóng gói
không còn, phải `setWorkerUrl`. Shader MapLibre có chú thích `/**` trong chuỗi GLSL - plugin `bo-chu-thich-glsl` gỡ (không nới cổng).
Ở tên miền thật `3d.xanuicam.vn` Cloudflare chèn script NỘI TUYẾN phát hiện bot (`window.__CF$cv$...`) vào mọi trang - CSP chặn
(báo "Executing inline script violates..."), vô hại; `*.pages.dev` không có. Đừng thêm `unsafe-inline` / hash để "chữa".

## CHUNK DIEM VAO - trang nhúng nạp nhầm main.ts của trò chơi (kế hoạch P2, 22/10/2026)
Bản đồ nhúng 3D trên bản xem trước Pages không có công trình / nhà mẫu (máy dev đủ). Gốc rễ: chunk nạp trễ `mo-hinh` dùng chung mô-đun
nhân vật với trò chơi -> Rollup gom chúng vào chunk ĐIỂM VÀO `tham-quan`; `/nhung` nạp `mo-hinh` = nạp + CHẠY cả `main.ts` trò chơi ->
`import()` hỏng, `.catch(() => null)` nuốt lỗi. Máy dev không đóng gói nên không thấy. Sửa: `manualChunks` -> `nhan-vat-chung` trong
`vite.config.ts`; cổng `ngan-sach.mjs` dò đệ quy mọi chunk mỗi trang nạp được, cấm chứa chunk điểm vào của trang khác. Thêm mô-đun dùng
chung giữa trò chơi và bản đồ nhúng -> xem cổng này trước khi phát hành.

## VIET LAI PAGES - /nhung-choi thành 308 (kế hoạch P4, 22/10/2026)
`_redirects` `/nhung-choi /tham-quan.html 200` trên Pages KHÔNG phục vụ tại chỗ: đích `.html` bị chuẩn hóa thành 308 sang `/tham-quan`
-> trình duyệt đổi đường, nhận CSP `frame-ancestors 'none'` của trang trò chơi -> khung chơi trắng. Đích phải là đường SẠCH:
`/nhung-choi /tham-quan 200` (giữ URL `/nhung-choi`, `_headers` khớp theo đường yêu cầu). Cổng `ngan-sach.mjs` kiểm dòng này.

## PR XEP CHONG - merge vào nhánh cơ sở cũ, `main` thiếu code (U1-U5, 23/10/2026)
- PR #5-#9 xếp chồng (base = nhánh phase trước). Người dùng merge #4 rồi #5... trong vài giây: GitHub CHƯA kịp đổi base, nên #5-#9
  merge vào `b1-thuy-van`, `u1-man-tai`... (nhánh đã chết) - `main` chỉ có B1. Phát hiện: `git log origin/main` thiếu commit phase.
- Sửa: một PR gộp nhánh đầu chuỗi -> `main` (#10). Phòng: phase sau mở PR base `main` (diff gồm cả phase trước tới khi phase trước
  vào `main`), hoặc nhắc người dùng chờ base đổi rồi mới merge PR kế. Sau merge luôn kiểm `git log origin/main`.

## DEVTOOLS + PLAYWRIGHT - CDP làm console chậm như DevTools mở (B2, 23/10/2026)
- Phát hiện DevTools đo `console.table` / `console.log`; trình duyệt tự động nối CDP (`Runtime.enable`) -> dương tính. Lớp bảo vệ BỎ QUA
  khi `navigator.webdriver` (bài đo KPI không bị màn đen; bot đã có tín hiệu `webdriver` riêng). Bài thử bật lại bằng `?thu-devtools`
  (chỉ tín hiệu kích thước). Máy dev (Vite) cũng không đo.

## CF CHALLENGE INLINE - script Cloudflare chèn ở 3d.xanuicam.vn bị CSP chặn (23/10/2026)
- Tên miền thật (không có ở `*.pages.dev`) nhận `<script>(function(){function c(){var b=a.contentDocument...` = challenge platform của
  Cloudflare (Bot Fight Mode / JavaScript Detections cấp zone). CSP `script-src 'self'` chặn -> 1 lỗi console mỗi trang, trang vẫn chạy.
  KHÔNG nới CSP (không `unsafe-inline`). Muốn dùng phát hiện bot JS của Cloudflare thì cần nonce / hash - xét ở B3 `docs/BAO_MAT.md`.
## DEVTOOLS GIA LAP THIET BI - lọt phát hiện (B2, người dùng thử 23/10/2026, sửa v0.19.1)
- Bản v0.19.0 BỎ ĐO hẳn trên thiết bị cảm ứng; chế độ giả lập điện thoại của DevTools giả cả cảm ứng + UA Android -> lọt. Sửa: cảm ứng
  chỉ bỏ tín hiệu KÍCH THƯỚC, vẫn đo console. Dữ liệu đo 50 x 100 (12 cột chỉ chậm 3,6-14 lần, sát ngưỡng); ngưỡng > 10 lần và >= 5 ms.
## LAM ROI IMPORT 404 - chunk rối gọi tệp có mã băm giả (studio, phát hiện 23/10/2026, sửa v0.21.2)
- `renderChunk` (javascript-obfuscator) chạy TRƯỚC khi Rollup thay chỗ giữ mã băm `!~{NNN}~` -> chuỗi đường dẫn vào mảng base64 ->
  `import()` gọi `/assets/bao-ve-!~{005}~.js` (404 -> HTML, lỗi MIME). Sửa: `reservedStrings` trong `LAM_ROI` (vite.config.ts); cổng
  `ve-sinh.mjs <thư mục>` kiểm mọi import tương đối có tệp thật (`build:studio` tự chạy trên `dist-studio`).

## CHUYEN REPO - TsuGameLabs (11/11/2026)
- Repo Private gói Free KHÔNG có ruleset / nhánh bảo vệ / secret scanning / CodeQL (API trả 403 "Upgrade to GitHub Pro") - không có gì để bật lại sau khi chuyển; gitleaks chạy cục bộ ở SEC5.
- Chuyển sang Org làm MẤT quyền cộng tác viên trực tiếp cũ (chỉ còn người chuyển). Mời lại bằng tay; auto mode CHẶN agent cấp quyền (`PUT collaborators`).
- URL cũ `github.com/xanuicam/ban-do-3d` được GitHub chuyển hướng - KHÔNG tạo repo trùng tên dưới `xanuicam` (gãy chuyển hướng im lặng). Remote mới: `https://github.com/TsuGameLabs/ban-do-3d.git`.
- Pages `ubnd-3d` / `ubnd-3d-studio` tải thẳng, không nối Git - chuyển repo không ảnh hưởng phát hành.

## DONG HO GIA VITEST + WORKER QUA SO LOI - cổng gãy ở tệp không liên quan (18-22/11/2026)
`npm run kiem-tra-phat-hanh` gãy HAI lượt liền ở `src/loi/__tests__/sec2-an-ninh-truc-tiep.test.ts` với
`[vitest-worker]: Timeout calling "onTaskUpdate"` (1903/1913, 4 errors) dù mã đúng; chạy RIÊNG tệp đó thì xanh 24/24 và một lượt
`npm test` trên máy rảnh cũng xanh 1913/1913. Mất thời gian vì trông như lỗi hạ tầng ngẫu nhiên.
- Gốc rễ: tệp đó là tệp DUY NHẤT trong repo gọi `vi.useFakeTimers({ toFake: ['setTimeout', 'Date'] })`. Đồng hồ giả thay
  `setTimeout` TOÀN CỤC của worker, mà kênh RPC worker -> tiến trình chính của vitest cũng hẹn chờ bằng `setTimeout`. Máy tải
  nặng (dev server, nhiều lượt) thì RPC chậm; `advanceTimersByTimeAsync(2100)` tua luôn hẹn chờ RPC đang treo -> vitest tưởng
  worker chết, cả TỆP mất báo cáo. Vì vậy nó chỉ hiện khi máy tải - không bao giờ hiện lúc chạy một tệp.
- Cách làm đúng: CẮM bộ hẹn / đồng hồ vào mã, đừng giả toàn cục. `taoBoGom(gui, choMs, toiDa, hen)` đã có tham số `hen`;
  `truc-tiep.ts` thêm `datHenTrucTiep()` + `choTrucTiep()`, `dayTrucTiep(d, bayGio)` đã nhận thời điểm. Phép thử chờ đủ dòng
  vào lô bằng `vi.waitUntil(() => choTrucTiep() === 2)` rồi bắn hẹn bằng tay - không đua theo số nhịp của D1, nhanh hơn (534 ms
  thay vì tua 4,2 s giả).
- Cổng chống tái diễn: vitest `vệ sinh phép thử - không đồng hồ giả toàn cục` (trong tệp sec2) quét mọi `*.test.ts` của
  `src/loi/__tests__`, chặn LỜI GỌI `vi.useFakeTimers` / `advanceTimersByTime(Async)` / `setSystemTime`. Đã thử đối chứng: thêm
  một tệp gọi `vi.useFakeTimers()` thì cổng nêu đúng tên tệp.
- Nếu cổng gãy kiểu này ở chỗ khác: tắt dev server trước (`ss -ltnp | grep :3010` - `npm run dev` để lại tiến trình con KHÁC PID)
  rồi chạy lại; nhưng tìm `useFakeTimers` trước đã.
- **GỐC RỄ THẬT, đo 22/11/2026**: bỏ đồng hồ giả KHÔNG hết bệnh - lượt cổng ngày 22/11 lại đổ 7 lỗi cùng kiểu nhưng ở
  `an1-nen-tang-api.test.ts` (1945/1952 xanh, 158/159 tệp). Hạn chờ của kênh RPC worker -> tiến trình chính là **60 s**
  (`DEFAULT_TIMEOUT` của birpc nhúng trong `vitest/dist/chunks/index.*.js`, KHÔNG khai báo được qua cấu hình). Máy này **4 lõi**,
  vitest mặc định mở worker bằng số lõi, lại có nhóm phép thử gọi `python3` + SQLite thật (một tệp `dot-9-q18` mất 69 s) và
  thường có phiên agent khác chạy song song -> tiến trình CHÍNH bị bỏ đói hơn 60 s -> `onTaskUpdate` hết hạn -> cả TỆP đang chạy
  đổ "Unhandled Rejection" dù mọi phép thử trong đó đã xanh. Đồng hồ giả chỉ là chất xúc tác (nó tua luôn hẹn chờ RPC).
- **Cách sửa đã áp**: thêm `vitest.config.ts` (gộp `vite.config.ts` bằng `mergeConfig`) đặt `maxWorkers = số lõi - 2` -
  chừa một lõi cho tiến trình chính của vitest và một cho tiến trình con `python3`. Đổi cấu hình, KHÔNG đổi phép thử, nên áp
  cho MỌI tệp chứ không riêng tệp nào. Chạy `npx vitest run` tay cũng được bảo vệ (vitest ưu tiên `vitest.config.ts`).
- Dấu hiệu nhận ra NHANH lần sau: thông báo lỗi là `Timeout calling "onTaskUpdate"` / `onCollected` / `onUnhandledError`
  (hạ tầng báo cáo), KHÔNG phải `expect` nào sai, và dòng `Tests  N passed` vẫn đẹp - chỉ có `Errors  N errors`. Đó là bỏ đói
  tiến trình chính: giảm `maxWorkers` hoặc chờ máy rảnh, đừng đi sửa phép thử.
