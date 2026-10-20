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
