# Kế hoạch tổng thể đợt 4 - trò chơi 3D xã Núi Cấm (15/10/2026)

Nguồn: yêu cầu của người dùng ngày 15/10/2026 (12 nhóm việc) + 8 tài liệu gợi ý lưu ở máy người dùng
`C:\Users\devng\Downloads\` (KHÔNG commit, là bản nháp của người dùng):

| Tài liệu gợi ý | Phần được dùng trong kế hoạch này |
|---|---|
| `20261014-ke-hoach-phat-trien-he-thong-tao-hinh-nhan-vat-3d-dac-trung-nguoi-viet-nam.md` | Đợt B |
| `20261014-world-editor-3d-xanuicam.md` | Đợt C, D |
| `20261014-ke-hoach-sso-offline-game-3d-xanuicam.md` | Đợt E |
| `20261014-ke-hoach-photo-cinema-mode.md` | Đợt F |
| `20261014-KE-HOACH-BAO-MAT-WORLD-EDITOR-3D-XANUICAM.md` + `20260912-huong-dan-che-giau-comment-production.md` (gốc repo ubnd) | Đợt G, và cổng bảo mật xuyên suốt |
| `20261016-technical_specification_game_assets_v2.md` (gốc repo ubnd, thêm 16/10/2026) | Đợt R (tái cấu trúc đồ hoạ và tài nguyên) |
| `20261014-KE-HOACH-TONG-THE-GAME-3D-XANUICAM-v4.md`, `20261015-ke-hoach-tong-the-game-3d-xanuicam-v4.md`, `20261015-KE-HOACH-BAO-MAT-WORLD-EDITOR-3D-XANUICAM.md` | Đợt D (NPC, câu hỏi, luật, vi phạm), Đợt E (điểm) |

Tệp này THAY THẾ phần mâu thuẫn của 8 tài liệu trên. Các tài liệu đó viết khi CHƯA xem mã (ai cũng hỏi "Three.js hay Babylon?",
"hiện trạng mã ra sao?"), nên giả định của chúng phải đối chiếu với mục 1 trước khi làm theo.

## 0. Cách làm việc - đọc trước mỗi phiên

Tổng: 38 phase (A8, R5, B5, C4, D6, E4, F2, G4). Mỗi PHASE = MỘT phiên. Phiên mới đọc: **mục 0-3 của tệp này** + `QUYET_DINH.md` + đúng mục phase của mình + phiếu bàn giao
(`./agents.sh inbox agent-tong` ở repo `xanuicam/ubnd`). Phase đụng Blender đọc thêm `tools/blender/README.md`; phép thử trình
duyệt đọc đầu `tools/thu/chung.mjs`. Đừng nạp lại 8 tài liệu gợi ý - phần cần thiết đã chép vào đây.

Cuối mỗi phase, theo đúng thứ tự:
1. `npm run type-check` + `npm test` xanh; phép thử trình duyệt của phase (`tools/thu/dot4-<phase>.mjs`) xanh.
2. Commit (Conventional Commits, gạch nối ASCII), push nhánh, merge vào `main` (đã uỷ quyền - mục 2, Q13).
3. Phát hành: `npm run build && npx wrangler pages deploy dist --project-name ubnd-3d --branch main` (push KHÔNG tự deploy -
   Pages `ubnd-3d` là kiểu tải thẳng). Đo bản đang phục vụ bằng tệp chỉ có ở bản mới, đừng tin mã 200.
4. Ghi một dòng vào bảng **Tiến độ** (mục 6): đã làm gì, gốc rễ lỗi tìm ra, BẪY gặp phải, số phép thử.
5. Tắt mọi tiến trình nền của mình: vite (`fuser -k 3008/tcp`), Blender, Chromium không đầu, Monitor.
6. Nhả lock: `./agents.sh unlock "agent-tong · ban-do-3d · <Phase>"` (mẫu HẸP - lệnh khớp chuỗi con).
7. Ghi PHIẾU BÀN GIAO cho phase kế vào mục 7 của tệp này (nguồn chính, commit cùng mã). Thêm bản sao: `./agents.sh handoff agent-tong agent-tong "ban-do-3d <Phase kế>" "<việc còn lại + bẫy>"`, rồi
   commit `AGENTS_LOG.md` ở repo ubnd ngay (dòng nhật ký chưa commit sẽ mất khi agent khác gộp main).
8. Báo người dùng và gợi ý đóng phiên.

Đầu phiên: `./agents.sh lock "agent-tong · ban-do-3d · <Phase>"`. Phase nào đụng repo ubnd (C4) thì lock ĐÚNG tệp ở ubnd và theo
mọi luật của `CLAUDE.md` bên đó (verify-local, không push thẳng main).

## 1. Hiện trạng thật (đo ngày 15/10/2026)

- **Repo riêng `xanuicam/ban-do-3d`**, nhánh `main` = `319ede3`. Gồm three.js 0.170, Rapier 0.14 (WASM), TypeScript 5.6, Vite 5,
  Vitest. KHÔNG React, KHÔNG monorepo. Hai trang: `index.html` (giới thiệu tĩnh) + `tham-quan.html`. `src/main.ts` 1.774 dòng là vòng lặp + HUD.
- `src/loi/` là lõi thuần (không three.js/DOM), có test chạy trên dữ liệu thật của xã. `src/the-gioi/` là lớp three.js,
  `src/giao-dien/` là HUD/menu.
- Dữ liệu sinh từ nguồn mở bằng script: DEM Copernicus (lưới 590 x 325, bước 30 m, phủ 17,7 x 9,75 km, rộng hơn ranh giới xã),
  Sentinel-2, OSM (đường, nhà, hồ, địa danh, cáp treo). Mô hình dựng bằng Blender chạy ngầm (`tools/blender/`, MPFB2/MakeHuman CC0).
- Đã có: ba mức đồ hoạ, ngày đêm, ba kiểu thời tiết, xe 7 loại (IK người lái), bay tự do + thả dù cơ bản, bơi/lặn, đám đông + giao thông,
  nhiều người chơi (Worker `workers/phong`, Durable Objects SQLite), album IndexedDB, `public/sw.js` bộ đệm ngoại tuyến cơ bản,
  bản đồ lớn thu phóng 1-12 lần, hai ngôn ngữ.
- **Máy chủ dữ liệu đang nằm trong hệ thống điều hành của xã**: `quantri.xanuicam.vn/cms/map-3d` + backend `ubnd`
  (`backend/src/modules/banDo3d/`, migration 223 `dia_danh`, 224 `don_vi_3d`, 227 `cau_hinh_3d`). Trò chơi đọc
  `GET /api/ban-do-3d/public?kem=don-vi` qua Pages Function `functions/api/[[path]].js`. Bảng 224 đọc THẲNG `cms.don_vi_ban_do`
  của `/cms/ban-do`. Đây là chỗ phải tách (đợt C).
- Phát hành: `wrangler pages deploy` lên Pages `ubnd-3d`. GitHub Actions KHÔNG chạy được (billing), nên đừng đặt bước nào sống còn vào CI.
- Lỗi Telex (yêu cầu 1): `src/dieu-khien.ts` đã đọc `e.code` (đúng hướng). Thủ phạm là Unikey/EVKey/bộ gõ của hệ điều hành chặn
  W/A/S/D ở tầng hệ điều hành (W -> "ư", S -> dấu sắc, D -> "đ"), gửi phím thay thế (VK_PACKET, `e.key === 'Process'`,
  `keyCode 229/231`, `e.code` rỗng). Trình duyệt nhận `keyup` sớm hoặc mất `keydown` lặp, nên nhân vật khựng. Sửa ở phase A1.

## 2. Quyết định đã chốt với người dùng (15/10/2026, hỏi đáp)

| # | Câu hỏi | Chốt |
|---|---|---|
| Q1 | Máy chủ + CSDL của trò chơi | **Cloudflare Workers + D1 (SQLite) + R2**, mã nằm trong repo này (`workers/`). Bỏ đề xuất "Supabase thứ hai + Edge Functions" của các tài liệu gợi ý: Supabase miễn phí tự tạm dừng sau 7 ngày, thêm nhà cung cấp; Workers không ngủ đông, đã dùng cho phòng chơi. Đăng nhập tự viết trên Worker. |
| Q2 | Trang quản trị / World Editor / Content Studio | **Tên miền con RIÊNG** (đề xuất `studio3d.xanuicam.vn`, Pages project `ubnd-3d-studio`; người dùng đổi tên được tới trước phase C3) + **Cloudflare Access** (Zero Trust miễn phí tới 50 người, OTP email) chặn ở biên + phân quyền vai trò trong app. Mã editor KHÔNG BAO GIỜ nằm trong gói của trò chơi. |
| Q3 | Chống sao chép / DevTools cho trò chơi | **Mức cân bằng**: xoá comment/console/sourcemap, làm rối mã CÓ CHỌN LỌC, chặn chuột phải/bôi đen/kéo ảnh trên vùng chơi và HUD, watermark ảnh chụp; phát hiện DevTools CHỈ ghi nhận + báo máy chủ, không khoá người chơi. KHÔNG chặn F12, KHÔNG bẫy `debugger` (vượt qua trong 1 phút, báo nhầm, làm nặng máy yếu - chính tài liệu bảo mật mục 0 và 5.5 kết luận vậy). Phím Alt+F, menu trình duyệt KHÔNG chặn được về kỹ thuật. |
| Q4 | Thứ tự | **Lối chơi trước**: A lối chơi -> R tài nguyên (thêm 16/10, đặt trước B để tài nguyên nhân vật v2 sinh ra là đi qua pipeline mới) -> B nhân vật v2 -> C tách máy chủ -> D editor + NPC + vi phạm -> E đăng nhập + điểm + offline -> F chụp ảnh/quay phim -> G bảo mật + giám sát + đóng gói. Ngoại lệ có chủ đích: lớp bảo mật của studio (Access + vai trò + nhật ký) làm NGAY ở C3, không đợi G. |
| Q5 | Đăng nhập | **Google trước** (đợt E1); Zalo + Facebook viết mã sẵn, bật khi người dùng có khoá ứng dụng (E4). Khách luôn chơi được, đăng nhập là tuỳ chọn. |
| Q6 | Trích luật trong câu hỏi / thông báo vi phạm | **Bước duyệt pháp lý BẮT BUỘC**: vai trò "Thẩm định pháp lý" (cán bộ Tư pháp / Công an xã do người dùng chỉ định). Câu nào gắn điều luật thì chưa được người này duyệt sẽ không xuất bản được. Agent chỉ soạn bản nháp. Luật có phiên bản + hiệu lực từ/đến. Lưu ý: NĐ 100/2019 đã bị **NĐ 168/2024** thay thế từ 01/01/2025, mọi ví dụ trong tài liệu gợi ý là minh hoạ chưa thẩm định. |
| Q7 | Giám sát tài khoản / thiết bị / IP | **Đầy đủ, có thông báo và hạn lưu**: IP lưu rõ 30 ngày rồi chỉ giữ bản băm; mã thiết bị NGẪU NHIÊN (không vân tay trình duyệt) + tên tự đặt kiểu "Chrome trên Android #A7F2", người chơi đổi được; tự tạm khoá khi bị nhiều người tố cáo / vượt ngưỡng spam; quản trị viên chặn, khoá, yêu cầu giải trình; có trang Chính sách riêng tư (NĐ 13/2023) + nút kháng nghị. |
| Q8 | Dữ liệu cũ ở `quantri./cms/map-3d` | **Chép một lần rồi cắt hẳn**: chép địa danh, cấu hình 3D, câu CSKV, thông tin đơn vị (tên, địa chỉ, giờ; SĐT chỉ của đơn vị đã bật hiện) sang D1. Từ đó sửa ở studio, không liên quan `/cms/ban-do`. Chạy song song một thời gian, rồi gỡ menu + tuyến + bảng ở ubnd (phase C4). |
| Q9 | Điểm thưởng dùng vào đâu | **Chỉ vật phẩm trong game** (trang phục, loại dù, phương tiện, danh hiệu, xếp hạng chỉ tính điểm đã xác minh). Không có cuộc thi quà thật, nên không cần bộ câu hỏi chỉ-online và quy chế thi. |
| Q10 | Kênh phát hành | **PWA trước** (0 đồng, iPhone qua "Thêm vào Màn hình chính"); APK Android + bộ cài Tauri tải thẳng từ trang của xã ở phase G4. Không lên Google Play / App Store trong đợt này. |
| Q11 | Lưu tài nguyên trên thiết bị | Kho của trình duyệt (Cache Storage + OPFS + IndexedDB, `storage.persist()`, trang quản lý dung lượng) **+ thư mục THẬT khi trình duyệt cho phép** (File System Access trên Chrome/Edge máy tính: chọn thư mục lưu ảnh/video/gói tài nguyên). Safari, Firefox và điện thoại không có API này nên dùng kho trình duyệt. Ảnh/video người chơi KHÔNG tải lên máy chủ. |
| Q12 | Tạo hình nhân vật v2 | **Tiếp tục Blender tự động + CC0** (MPFB2), mở rộng pipeline hiện có. Không dùng MetaHuman (giấy phép gắn Unreal). Người dùng duyệt ảnh "giống người Việt" sau mỗi vòng. |
| Q14 | Engine đồ hoạ (tài liệu tài nguyên v2, 16/10/2026) | **GIỮ three.js**, tái cấu trúc tài nguyên theo đợt R. Đã cân nhắc Babylon.js (framework trọn gói, WebGPU trưởng thành) và PlayCanvas (editor đám mây): không đổi vì (1) chính tài liệu v2 mục 3 khuyên không vừa đổi engine vừa tái cấu trúc tài nguyên; (2) ~12.000 dòng mã + shader tự viết (`onBeforeCompile` cho gió, lúa, nước) phải viết lại; (3) World Editor (đợt D) tự dựng trên chính mã của game, không cần editor của PlayCanvas; (4) PlayCanvas Editor là dịch vụ đám mây có giới hạn gói miễn phí, trái nguyên tắc 0 đồng + mã nằm trong repo. WebGPU (`WebGPURenderer` + TSL) đánh giá lại SAU đợt G, bật theo cờ, giữ WebGL2 làm chính. |
| Q13 | Uỷ quyền commit/push/merge/phát hành | **UỶ QUYỀN TOÀN BỘ đợt 4 (16/10/2026)**: agent tự làm lần lượt mọi phase tới hết kế hoạch, tự commit / push / PR / merge / `wrangler deploy`. Ở repo ubnd (C2, C4) vẫn theo đủ luật `CLAUDE.md` bên đó: nhánh + PR, `verify-local.sh --push` xanh trước khi merge, không push thẳng main. |

## 3. Kiến trúc đích (điều chỉnh tài liệu gợi ý cho đúng hệ thống)

```
3d.xanuicam.vn (Pages ubnd-3d)            studio3d.xanuicam.vn (Pages ubnd-3d-studio)
  trò chơi: apps/game                       World Editor + Content Studio + Giám sát: apps/studio
  /api/* -> Pages Function                  sau Cloudflare Access (OTP email, <= 50 người)
        |  service binding                        |  service binding (JWT của Access + vai trò)
        v                                         v
  workers/api  (Worker, router nhỏ, kiểm schema mọi đầu vào, rate limit)
     |-- D1 `ban-do-3d`: nội dung (địa danh, đơn vị, NPC, câu hỏi, luật), thế giới (lớp sửa đè, bản nháp / xuất bản / ảnh chụp),
     |                   người chơi (tài khoản, thiết bị, phiên), sổ cái điểm, tố cáo, nhật ký quản trị
     |-- R2 `ban-do-3d`: gói thế giới / gói nội dung đã xuất bản (tên có hash), mô hình do studio tải lên
     `-- Cron Trigger: băm IP quá 30 ngày, tổng hợp xếp hạng, sao lưu D1 -> R2
  workers/phong (đã có): phòng nhiều người chơi, Durable Objects
```

Điều chỉnh so với tài liệu gợi ý:
1. **Không đập đi xây lại thành monorepo `apps/packages` một lần.** Chuyển dần sang npm workspaces ở phase D1:
   `packages/loi` (lõi thuần hiện có), `packages/the-gioi` (lớp three.js), `apps/game`, `apps/studio`, `workers/api`, `workers/phong`.
   Studio import CHÍNH mã dựng hình của game, đúng nguyên tắc "một engine" của tài liệu World Editor.
2. **Thế giới = dữ liệu sinh từ nguồn mở + LỚP SỬA ĐÈ.** Đường, nhà, cây, địa hình hiện SINH TỪ OSM/DEM bằng script. Studio không
   thay thế chúng mà lưu lớp sửa đè (đổi tên đường, đổi mặt bê tông, thêm gờ giảm tốc, nâng/hạ ô địa hình, thêm vật thể, vẽ vùng)
   theo ô 256 m, có `draft -> chơi thử -> publish -> rollback`. Chạy lại script OSM không xoá công sức biên tập.
   Định danh đối tượng sinh = OSM id + loại, để lớp sửa đè bám đúng đối tượng sau khi dựng lại.
3. **Không Zod/React cho game.** Game giữ TypeScript thuần (gói tải nhỏ). Studio được dùng UI framework nhẹ (Preact hoặc Lit, chốt ở
   C3), lược đồ kiểm bằng hàm TS thuần dùng chung với Worker. Lý do: mỗi kB thêm vào game là thời gian tải trên điện thoại yếu.
4. **Không GitHub Actions.** Kiểm tra trước phát hành chạy ở máy: `npm run kiem-tra-phat-hanh` (type-check + test + build + quét bản build
   theo mục G1) và ghi dấu như `verify-local` của ubnd.
5. **Agent AI dựng cảnh = CLI tạo đề xuất JSON**, không chạy mã: `tools/studio-cli` kiểm lược đồ rồi gửi vào hàng chờ duyệt của studio
   bằng khoá riêng cho agent (vai trò "Agent", chỉ được ghi vào khu nháp). Người duyệt trong studio mới được áp dụng. Mô hình AI nếu cần thì
   chỉ dùng Gemini bậc miễn phí (quyết định 16/09 ở repo ubnd).
6. **Điểm do máy chủ quyết.** Máy khách chấm tạm để phản hồi ngay (kể cả offline), gửi hành động thô qua Outbox idempotent, Worker
   chấm lại. Gói câu hỏi offline chỉ mang `answerHash` (HMAC theo bản phát hành). Người rành kỹ thuật vẫn dò được đáp án: chấp nhận được vì
   điểm chỉ đổi vật phẩm trong game (Q9).

## 4. Các đợt và phase

Cỡ: S = nửa phiên, M = một phiên, L = phiên dài (có thể tách đôi khi làm). Mỗi phase ghi: VIỆC, CÁCH LÀM, NGHIỆM THU.

### ĐỢT A - Lối chơi, điều khiển, giao diện (chỉ repo này)

**A1 - Nhập liệu chống bộ gõ + khung Cài đặt dạng thẻ (M)**
- Telex/IME: bảng phím đọc `e.code`; khi `e.code` rỗng hoặc `e.key === 'Process'` thì suy từ `e.keyCode` (87/65/83/68...). Bỏ qua
  `keyCode 231` (VK_PACKET), `isComposing`. Nhả phím có độ trễ 90 ms và huỷ nếu `keydown` lặp tới ngay (bộ gõ chèn `keyup` giả giữa chuỗi lặp).
  Xoá hết phím khi `blur` / `visibilitychange`. Canvas luôn giữ tiêu điểm (không để ô nhập nào giữ tiêu điểm khi đang chơi).
  Áp cho MỌI phím chữ (B, C, E, G, H, M, Q, T, V, X cũng bị bộ gõ chặn).
- "Đậm" -> "Ú" (`NHAN_DANG`, bản dịch tiếng Anh giữ "Sturdy" hoặc "Chubby" - chốt khi làm).
- Cài đặt thành hộp có THẺ BÊN TRÁI (điện thoại: thẻ thành dải biểu tượng dọc): Đồ hoạ · Âm thanh · Điều khiển · Nút cảm ứng ·
  Giao diện · Tài khoản (khung trống, dùng ở E1) · Dữ liệu & riêng tư · Ngôn ngữ. Nút Cài đặt dùng biểu tượng BÁNH RĂNG.
- Nghiệm thu: phép thử phát chuỗi sự kiện bộ gõ giả (keydown W -> keyup W giả -> keydown repeat) mà nhân vật đi liên tục; hộp thoại
  thẻ chạy bằng bàn phím + cảm ứng màn dọc/ngang; xin người dùng thử với Unikey/EVKey trên máy thật.

**A2 - Tuỳ biến nút cảm ứng + làm gọn giao diện (M)**
- Thẻ "Nút cảm ứng": màn chỉnh bố cục vẽ hình minh hoạ đúng nút thật (cần điều khiển tròn, kiểu mũi tên, nút Nhảy/Chạy/...), kéo để
  đổi vị trí, thanh trượt cỡ + độ mờ từng nút, nút "Khôi phục mặc định", xem trước bố cục sau khi lưu. Lưu theo thiết bị, tách màn dọc / ngang.
- Thẻ "Giao diện": bật "Làm gọn giao diện" -> các biểu tượng góc trái / góc phải gom vào nút `≡` trái / phải (mở thành dải, bấm ngoài thì đóng).
- Nút theo ngữ cảnh (dùng chung một bảng trạng thái, A4/A5 dùng lại): bay -> "Chạy" thành "Thả dù", "Nhảy" thành "Đáp đất ngay";
  lái xe -> "Chạy nhanh" thành "Đèn cos/pha".
- Nghiệm thu: kéo nút giữa màn hình, lưu, nạp lại vẫn đúng chỗ; làm gọn bật/tắt không mất chức năng nào.

**A3 - HUD toạ độ, giờ trò chơi, bản đồ lớn, tham quan (M)**
- Dưới bản đồ nhỏ: vĩ độ, kinh độ (WGS84, 5 chữ số thập phân) + toạ độ cảnh `x, z` (cho agent / lập trình viên trao đổi); chạm để chép.
  Đổi toạ độ bằng hàm ngược của `tools/geo/reproject.mjs` đưa vào `src/loi/toa-do.ts` (một nguồn, có test hai chiều).
- Bản đồ lớn: rê chuột / chạm giữ hiện toạ độ điểm đó; ô "Đi tới toạ độ". **Chụm hai ngón = thu phóng VÀ di chuyển cùng lúc**
  (bản hiện tại chỉ thu phóng: phải tính tâm hai ngón và dịch theo độ dời của tâm, giữ điểm dưới ngón đứng yên).
- Đồng hồ trò chơi trên HUD (giờ:phút + biểu tượng buổi sáng / trưa / chiều / tối).
- "Tham quan tự động" / "Dừng tham quan": màu và biểu tượng riêng, nổi bật. Màn rộng thì hộp "Điểm .../..." nằm cạnh nút Dừng.
- Nghiệm thu: toạ độ khớp điểm đã biết (trụ sở UBND, đỉnh núi Cấm) sai số < 2 m; chụm kéo bằng `Input.dispatchTouchEvent` hai ngón.

**A4 - Bay tự do, thả dù, các loại dù, chong chóng (L, có Blender)**
- Bay tự do: thân nằm song song mặt đất (camera thấy lưng), tay chân dạng tư thế bay; camera xoay 360 độ quanh nhân vật bằng kéo/chạm.
  Chong chóng tre trên đầu quay khi bay.
- Đang bay: nút "Đi bộ" thành "Thả dù" (phím B giữ nguyên). Bấm thì dù BUNG từ lưng (hoạt ảnh mở ~1 giây), hai tay nắm tay
  điều khiển; người + dù nghiêng theo hướng lái. Đang dù: "Tham quan tự động" thành "Đáp đất ngay" (hạ nhanh có kiểm soát, không dịch chuyển tức thì).
- Dù chân thực: cánh ram-air có ô (cell) + mặt trên/dưới, dây dù theo nhóm A/B/C/brake đúng tỉ lệ, dây điều khiển nối tay, vải phồng theo gió nhẹ.
- Chọn loại dù (thẻ Nhân vật hoặc menu): dù lượn tay (mặc định), dù lượn gắn động cơ (paramotor, có tiếng máy + bay ngang được lâu),
  động cơ đeo lưng (jetpack, bay lên được). Khoá / mở bằng điểm ở đợt E (trước đó mở hết).
- Nghiệm thu: ảnh chụp 4 góc mỗi trạng thái gửi người dùng duyệt; đáp đúng chỗ (lệch < 5 m) khi không lái; nút ngữ cảnh đổi đúng trên PC + điện thoại.

**A5 - Phương tiện: đèn, gọi xe, chống chân, góc nhìn thứ nhất (L, có Blender)**
- Đèn cos/pha: phím **L** (bấm đổi cos <-> pha, giữ để nháy pha); cảm ứng dùng nút ngữ cảnh của A2. Đèn chiếu là `SpotLight` CÓ BÓNG
  cho xe người chơi ở mức Vừa/Cao (bóng ngắn/dài theo khoảng cách vật cản); mức Thấp không bóng. Giữ quy tắc "một đèn chiếu cho cả cảnh"
  (thêm/bớt đèn làm three.js biên dịch lại mọi shader - bẫy đợt 3). Đèn phanh sáng khi phím cách / chân phanh.
- Gọi xe: xe chạy từ phía sau / ngoài tầm nhìn tới đỗ cạnh nhân vật (đi trên mặt đường nếu có), nhân vật đi bộ tới cửa ghế lái, mở cửa,
  ngồi vào (ô tô); đi tới xe máy/xe đạp rồi leo lên. Có nút bỏ qua hoạt cảnh.
- Xe hai bánh đứng yên: chân trái chống đất; LÙI xe: hai chân chống đẩy lùi + quay đầu nhìn sau.
- Góc nhìn thứ nhất: hạ camera vào mắt người lái, thấy tay trên vô lăng / tay lái, mặt đồng hồ trong xe (tốc độ vẽ lên texture); HUD đồng hồ
  tốc độ km/h cho mọi góc nhìn khi lái.
- Nghiệm thu: đo bóng đèn có/không vật cản; ảnh góc nhìn thứ nhất từng loại xe gửi duyệt; gọi xe ở chỗ hẹp không kẹt (có lối dự phòng: xe hiện cạnh).

**A6 - Vượt ranh giới 100 m (M)**
- Cho đi tới 100 m ngoài ranh giới (tường vô hình ở 100 m, camera bay cũng vậy). Dựng thêm đường/nhà OSM trong dải đệm 500 m quanh xã
  (`npm run osm`, `npm run duong` với vùng mở rộng) để cảnh ngoài ranh không trống; cây/nhà ngoài ranh dùng mức chi tiết thấp.
- Thông báo: chạm ranh -> "Bạn đã tới ranh giới xã Núi Cấm" như hiện tại; đi tiếp ra ngoài -> chữ đó THU vào tâm rồi BUNG thành
  "Bạn đang bên ngoài địa bàn xã Núi Cấm" + viền màn hình nhấp nháy đỏ (tôn trọng "giảm chuyển động": chỉ đổi màu, không nhấp nháy).
- Nghiệm thu: test thuần khoảng cách tới đa giác (trong / chạm / ngoài / quá 100 m); bản đồ nhỏ vẫn đúng ngoài ranh.

**A7 - Thời tiết: mưa thật, nắng gắt (L, có Blender)**
- Mưa: hạt rơi theo GPU; tia nước bắn khi chạm, KIỂU theo bề mặt (đường nhựa/bê tông: tia trắng thấp; đất/cỏ: tia đục; mái/nhân vật/cây:
  văng tung toé). Lấy độ cao va chạm từ heightfield + hộp mái nhà (không raycast từng hạt). Mặt đường ướt (roughness giảm, phản chiếu).
  Vũng nước ở chỗ trũng: tính sẵn từ DEM (cực tiểu cục bộ) + mặt đường, lớn dần theo thời gian mưa. Bánh xe / bước chân qua vũng hoặc đường
  ướt thì bắn nước theo tốc độ.
- "Nắng gắt" (kiểu thời tiết mới): ánh sáng gắt, sóng nhiệt mờ xa; nhân vật đổ mồ hôi (lớp bóng da + giọt), sau một lúc ngoài nắng thì
  cử chỉ mệt: lau trán, cúi người thở, quay đầu tìm bóng mát (3 hoạt ảnh Blender mới); đứng dưới bóng cây / mái thì hết.
- Nghiệm thu: lượt vẽ vẫn trong chỉ tiêu (<= 300 Thấp, <= 800 Cao); mức Thấp tắt tia nước và vũng.

**A8 - Gió theo độ cao, màu công trình, vỉa hè cam (M)**
- Gió lùa: cường độ tăng theo độ cao người chơi (âm thanh gió rít Web Audio to dần); cây cao lắc cành/lá mạnh hơn cây thấp (biên độ shader
  theo chiều cao cây + độ cao nền), cùng một trường gió với lúa (đợt 3 Phase 7).
- Trụ sở UBND, văn phòng ấp, công an, Ban Chỉ huy quân sự: màu XÁM hiện đại (sửa mẫu Blender `cong-trinh`).
- Vỉa hè: gạch hoa văn màu cam phổ biến ở Việt Nam (texture thủ tục, lặp theo bề rộng hè).
- Nghiệm thu: ảnh trước/sau gửi duyệt; tam giác không tăng quá 5%.

### ĐỢT R - Tái cấu trúc đồ hoạ và tài nguyên (theo tài liệu tài nguyên v2, đã chỉnh)

Hiện trạng đo 16/10/2026 (khác giả định của tài liệu v2): tài nguyên ĐÃ ở dạng đúng (`.glb` cho mô hình, `.webp` ảnh vệ tinh,
`.bin` địa hình, `.json` dữ liệu) - không có `.ts` nào chứa mảng đỉnh / Base64 (`grep` theo mục 12.1 của tài liệu: 0 kết quả). Đường,
địa hình, mặt nước là hình học SINH bằng mã từ dữ liệu `.json` / `.bin` lúc chạy - đó là mã, không phải dữ liệu nhúng, giữ nguyên. Việc
thật còn thiếu: (1) không nén Meshopt / KTX2 (`public/models` 7,9 MB, hai tệp nhân vật ~3 MB mỗi tệp, phần lớn là kênh hoạt ảnh);
(2) không manifest, không tên tệp có hash (cập nhật mô hình phải dựa vào `sw.js` đoán phiên bản); (3) hai nơi tự `new GLTFLoader()`
riêng, không hàng đợi, không đếm tham chiếu; (4) cả mã nguồn chỉ có 5 lời gọi `dispose()` - rủi ro rò bộ nhớ khi dịch chuyển / đổi
nhân vật / đổi mức đồ hoạ nhiều lần trên điện thoại.

**R1 - Kiểm toán + số liệu gốc (S)**: `docs/kiem-toan-tai-nguyen.md`: bảng tệp (cỡ thô / gzip, số tam giác, số vật liệu, số kênh
hoạt ảnh), phân tích gói JS (`rollup-plugin-visualizer`, chỉ chạy tay), mọi chỗ `new THREE.*Geometry/*Material/*Texture` và có/không
`dispose`; bài đo vào/ra 20 lần (dịch chuyển giữa 5 địa danh + đổi nhân vật + đổi mức) ghi `renderer.info.memory` + heap trước/sau
(`tools/thu/do-ro-ri.mjs`). Đây là số GỐC để đợt R chứng minh cải thiện.

**R2 - Pipeline tài nguyên (M)**: `npm run tai-nguyen` (`tools/tai-nguyen/`): `@gltf-transform/cli` + `@gltf-transform/functions`
(MIT, chỉ là phụ thuộc lúc dựng): dedup, prune, weld, resample + quantize hoạt ảnh, nén **Meshopt** (`EXT_meshopt_compression` - hợp mô
hình có xương / morph, không dùng Draco song song); ảnh trong mô hình -> **KTX2** (UASTC cho normal map, ETC1S cho màu / AO, có mipmap,
sRGB đúng kênh) bằng `toktx` bản di động (không cần sudo, như JDK di động); thiếu công cụ thì lùi về WebP (`EXT_texture_webp`). Kiểm
bằng glTF Validator (Khronos). Sinh `public/models/manifest.json`: id, đường dẫn có HASH nội dung (`nhan-vat-nu.3f9c1b.glb`), cỡ, số tam
giác, phiên bản. Blender (`npm run mo-hinh`) xuất bản thô vào `tools/blender/out/` (không phát hành), pipeline mới ghi vào `public/`.
Nghiệm thu: tổng `public/models` giảm >= 40%, hoạt ảnh nhân vật không lệch (so ảnh chụp 6 tư thế trước/sau).

**R3 - AssetManager (M)**: `src/tai-nguyen/` - MỘT `GLTFLoader` cấu hình sẵn `MeshoptDecoder` + `KTX2Loader` (`detectSupport`,
transcoder Basis chép vào `public/basis/` cùng nguồn - CSP đã có `wasm-unsafe-eval` + `worker-src blob:`); hàng đợi tối đa 6 yêu cầu
song song, mức ưu tiên (nhân vật người chơi > xe gần > công trình > cây xa), gộp yêu cầu trùng (cùng một Promise), đếm tham chiếu
`lay(id)` / `tra(id)`, thử lại có lùi dần, mô hình hình khối dự phòng khi hỏng (giữ hành vi hiện có), tiến trình thật cho màn tải (thay
`__KICH_THUOC__`), `renderer.compileAsync` để vật liệu mới không giật khung đầu. Thay `mo-hinh.ts` + `mo-hinh-xe.ts`.

**R4 - Bộ nhớ + quản lý ô (M)**: `huyDoiTuong()` chuẩn (geometry, vật liệu, mọi texture, skeleton, `AnimationMixer.uncacheRoot`,
`InstancedMesh.dispose`) chỉ gọi qua AssetManager cho tài nguyên dùng chung; rà mọi lớp `the-gioi` (ô địa hình, ô cây, khu dân cư, đám
đông, mưa) cho đủ vòng đời. `QuanLyO` chung cho mọi lớp chia ô: tải trong `R_tai`, huỷ ngoài `R_huy > R_tai` (trễ, chống nhấp nháy), tải
trước theo hướng đi, huỷ yêu cầu đang chờ bằng `AbortController`, giới hạn số việc dựng mỗi khung; dữ liệu ô lớn (lớp sửa đè của đợt D)
phân tích trong Web Worker. Nghiệm thu: bài đo R1 - `geometries` / `textures` về mức gốc (sai số <= 2%), heap không tăng dần.

**R5 - Phân phối + ngân sách (S)**: `_headers`: tệp có hash `Cache-Control: public, max-age=31536000, immutable`, `manifest.json`
`no-cache`, MIME `model/gltf-binary`, `image/ktx2`, `application/wasm`; Brotli do Cloudflare tự bật cho JSON/JS/WASM (không nén lại `.glb`
Meshopt và `.ktx2`). `sw.js` precache theo manifest (nền cho Pack Manager ở E3). Script ngân sách trong `kiem-tra-phat-hanh` (thay CI vì
Actions không chạy): một `.glb` <= 5 MB, ảnh <= 2048 px, gói JS khởi động không chứa dữ liệu, lượt vẽ <= 300 (Thấp) / 800 (Cao), bài đo
rò rỉ đạt. Cập nhật `tools/blender/README.md`: quy ước xuất (mét, Y lên, áp transform, tên ASCII không dấu, `_LOD0/_LOD1`).

### ĐỢT B - Tạo hình nhân vật v2 kiểu người Việt (theo tài liệu tạo hình, đã chỉnh)

Giữ của tài liệu gợi ý: hồ sơ nhân vật là DỮ LIỆU (`CharacterProfile` có số phiên bản để di trú), slot độc lập, biểu cảm tách khỏi
thần thái, ngân sách hiệu năng theo hạng, chỉ nhân vật người lớn. Bỏ / đổi: không React (modal là DOM thuần như HUD hiện tại);
không 54 dân tộc ngay (trang phục dân tộc vẫn CHỜ người am hiểu tư vấn - quyết định đợt 1); thanh trượt mặt ~20 kênh, không phải đủ bộ
điêu khắc; biểu cảm dùng tập con ARKit ~20 shape key.

**B1 - Hồ sơ v2 + danh mục slot (M)**: `CharacterProfile v2` (giới, dáng Gầy/Vừa/Ú, chiều cao, da, mặt[], biểu cảm, thần thái, tóc,
râu, lông mày, áo, quần, toàn thân, giày dép, mũ/nón, phụ kiện, màu + hoa văn từng món). Di trú tự động từ hồ sơ đang lưu (4 bộ đồ cũ
-> áo + quần tương ứng). Bảng tương thích: slot xung đột (áo dài là toàn thân, chặn áo + quần), món theo giới. Mã chia sẻ nhân vật. Test di trú.

**B2 - Khuôn mặt + biểu cảm + thần thái trong Blender (L)**: shape key mặt (mắt: cỡ / độ xếch / mí; mũi: sống / cánh; môi: dày / rộng;
cằm, gò má, hàm, mặt dài/tròn) với giới hạn chống méo; preset khởi đầu kiểu người Việt Bắc / Trung / Nam (người dùng duyệt ảnh).
Biểu cảm: vui vẻ, tức giận, hậm hực, buồn, ngạc nhiên, cuốn hút, xinh đẹp (nụ cười nhẹ + ánh mắt), thông minh, trí tuệ, cao quý.
"Thần thái" = tư thế đầu/vai, ánh nhìn, nhịp chớp mắt, kiểu đứng chờ, không chỉ là gương mặt.

**B3 - Trang phục tách slot + hoa văn (L)**: áo (cộc tay, dài tay, croptop, thun cổ tròn, polo, sơ mi, sơ mi cách điệu, áo bà ba,
áo khoác), quần (dài, tây, thể thao, ống loe, lửng/cộc, đùi, quần bơi), váy/chân váy (nữ), giày dép (dép tổ ong, dép lào, sandal, giày
thể thao, giày da, guốc). Dựng từ lưới thân như hiện nay (không lòi da khi cử động). Hoa văn bằng shader chung: trơn, sọc, caro, kẻ ô,
chấm bi, hoa, rằn; 2-3 màu mỗi món. Tóc tách theo giới (6-8 kiểu mỗi giới).

**B4 - Mũ/nón ôm đầu + modal "Nhân vật của bạn" v2 (M)**: mũ/nón co theo kiểu tóc (shape key "ép tóc" dưới mũ), cỡ theo vòng đầu thật
(nón lá, nón cối, mũ lưỡi trai, mũ bảo hiểm, khăn rằn). Modal: khung xem 3D (máy tính bên trái ~60%, điện thoại phía trên + bảng kéo
dưới), camera tự lia theo thẻ (Mặt = cận mặt), thẻ Cơ bản / Thân / Mặt / Biểu cảm / Tóc / Trang phục / Lưu; hoàn tác/làm lại, ngẫu
nhiên có khoá từng vùng, 5 ô lưu nhân vật.

**B5 - Tích hợp, NPC, hiệu năng (M)**: NPC sinh từ seed bằng cùng hệ thống; ngân sách tam giác/nhân vật (Thấp <= 15k, Vừa <= 25k, Cao <= 40k);
kiểm thử tổ hợp ngẫu nhiên 1.000 hồ sơ không lỗi tải / không xuyên áo rõ; đo dung lượng tệp (gzip) không phình quá 30% so với hiện tại.

### ĐỢT C - Tách máy chủ khỏi hệ thống điều hành của xã

**C1 - Worker API + D1 + R2 (M)**: `workers/api` (router nhỏ không phụ thuộc nặng), D1 lược đồ v1 (địa danh, đơn vị 3D, cấu hình, nhật
ký), tuyến công khai thay `GET /api/ban-do-3d/public`. Pages Function `functions/api/[[path]].js` chuyển sang gọi Worker qua service
binding (không đi qua `api.xanuicam.vn` nữa). Game giữ lối lùi `poi.json` khi máy chủ hỏng. Migration D1 đánh số, BẤT BIẾN như ubnd.

**C2 - Chép dữ liệu một lần (S)**: script ĐỌC ở repo ubnd (`backend/scripts/xuat-du-lieu-3d.ts`, chỉ SELECT, lọc SĐT theo cờ `hien_sdt`,
danh bạ theo `hien_danh_ba` + `cong_khai`) xuất JSON -> `wrangler d1 execute` nhập vào D1. Người dùng chạy bằng `!` vì cần biến CSDL
production (agent không đăng nhập production được). Đối chiếu số dòng hai bên.

**C3 - Studio: khung + bảo mật + chuyển chức năng map-3d (L)**: Pages project `ubnd-3d-studio` + tên miền con (việc của người dùng: DNS,
ứng dụng Cloudflare Access + danh sách email). Worker kiểm JWT của Access (`Cf-Access-Jwt-Assertion`) bằng khoá công khai của Access,
rồi kiểm vai trò trong D1: Quản trị · Biên tập · Thẩm định pháp lý · Xuất bản · Giám sát · Agent. Nhật ký quản trị chỉ-thêm. Chuyển các
màn đang có ở `quantri./cms/map-3d` (địa danh, đơn vị 3D, câu CSKV / câu mẫu) sang studio. CSP riêng cho studio.

**C4 - Cắt khỏi ubnd (S, đụng repo ubnd)**: sau >= 7 ngày studio chạy ổn: PR ở ubnd gỡ menu `/cms/map-3d`, trang, tuyến
`/api/ban-do-3d`, mục trong `banDoTrang.ts`; migration MỚI xoá bảng 223/224/227 (không sửa migration cũ). Theo đủ luật `CLAUDE.md`
của ubnd (verify-local, PR, không push thẳng main). Mở phiếu cho agent-1/agent-2 nếu họ đang giữ lock vùng đó.

### ĐỢT D - World Editor, NPC và câu hỏi, vi phạm giao thông

**D1 - Workspaces + lược đồ thế giới (M)**: tách `packages/loi`, `packages/the-gioi`, `apps/game`, `apps/studio` (npm workspaces). Lược đồ
`WorldPatch` theo ô 256 m: thêm / sửa / ẩn đối tượng (định danh sinh = OSM id + loại), thuộc tính đường, ô chỉnh độ cao, vùng. Phiên bản
lược đồ + hàm di trú. Gói thế giới xuất bản = JSON có hash trên R2; game nạp và áp lớp sửa đè lên dữ liệu sinh.

**D2 - Khung nhìn studio + đặt vật thể (L)**: dùng chính `the-gioi` của game; chọn, kéo, xoay, co giãn (TransformControls), bám lưới / bám
mặt đất; thư viện tài sản (mô hình trong `public/models` + tệp `.glb` tải lên R2, kiểm cỡ + số tam giác); lệnh hoàn tác/làm lại (mọi thao
tác là Command); tự lưu nháp; khoá mềm theo ô khi hai người cùng sửa; "Chơi thử" mở game ở chế độ nháp.

**D3 - Đường + địa hình (L)**: thuộc tính đường (tên, mặt nhựa / bê tông / đất đỏ, bề rộng, vỉa hè, chiều đi, tốc độ tối đa theo đoạn, gờ
giảm tốc, biển báo); bút địa hình (nâng / hạ / san phẳng / làm mượt) lưu ô chênh độ cao; hồ, suối (đa giác + mực nước), vách đá dựng đứng,
vùng cấm đi vào (Rapier dựng tường). Kéo nút đường thì vật gắn theo tham số `s` đi theo.

**D4 - Khoanh vùng + Agent dựng cảnh (M)**: vùng: ruộng lúa, hàng rào, khu dân cư, vườn cây, bãi đỗ, khu cấm. `tools/studio-cli`: agent
ở terminal đọc vùng, sinh đề xuất JSON (đối tượng + tham số), CLI kiểm lược đồ + ngân sách tam giác + không đè đường/nhà, gửi vào hàng
chờ; người duyệt xem trước khác biệt trong studio rồi áp dụng / bác.

**D5 - Content Studio: NPC, câu hỏi, luật (L)**: NPC (vai: CSKV, CSGT, trưởng ấp, hướng dẫn viên...; vị trí đặt trong khung nhìn; lời
thoại theo lượt / cây hội thoại đơn giản); ngân hàng câu hỏi (CRUD, chủ đề ANTT / TTATGT / địa phương, độ khó, giải thích, nhập/xuất CSV
báo đúng dòng lỗi); thư viện luật có phiên bản (số hiệu văn bản, điều/khoản, hiệu lực từ/đến, nguồn); quy trình Soạn -> Duyệt -> Thẩm định
pháp lý (bắt buộc khi gắn luật, Q6) -> Xuất bản -> Rollback; người soạn không tự duyệt; câu gắn luật hết hiệu lực không xuất bản được.
Gói nội dung (JSON, `answerHash`) lên R2.

**D6 - Gameplay NPC + phát hiện vi phạm (L)**: tới gần NPC -> hội thoại -> hộp trắc nghiệm (offline được), điểm tạm tính; bộ phát hiện
thuần dữ liệu trong `packages/loi` chạy 10 lần/giây: leo vỉa hè (điểm-trong-dải hè, ngoại lệ lối vào nhà / vạch qua đường, lọc trễ),
quá tốc độ theo đoạn, đi ngược chiều. Thẻ nhắc hiện trích luật ĐÃ THẨM ĐỊNH + "làm thế nào cho đúng", có nút "Báo thông báo sai"; Sổ
tay luật; chế độ "chỉ nhắc nhở". Nghiệm thu: bộ kịch bản tổng hợp, tỉ lệ báo nhầm < 2%.

### ĐỢT E - Tài khoản, điểm, chơi offline

**E1 - Danh tính + Google (M)**: khách mặc định; mã thiết bị ngẫu nhiên + tên thiết bị (Q7); đăng nhập Google trên Worker (mã ủy quyền +
PKCE + `state`, chỉ xin `openid profile`); cookie phiên HttpOnly trên `3d.xanuicam.vn`; ô Tên nhân vật TỰ ĐIỀN chỉ khi người chơi chưa sửa,
luôn xoá/sửa được; lọc tên ở trình duyệt + máy chủ (dùng chung bộ lọc của `workers/phong`); gộp tiến trình khách -> tài khoản một lần,
idempotent. Nút đăng nhập trong thẻ "Tài khoản" của Cài đặt. Hướng dẫn mở bằng trình duyệt ngoài khi đang trong trình duyệt nhúng của
Zalo/Facebook (Google chặn đăng nhập trong WebView).

**E2 - Sổ cái điểm + cửa hàng (M)**: ba loại số: điểm thưởng (tiêu được), điểm ý thức giao thông (uy tín), XP/cấp. Sổ cái CHỈ-THÊM
trong D1; Outbox ở IndexedDB gửi sự kiện có `event_id` (gửi lại không cộng trùng); Worker chấm lại câu hỏi từ bản gốc; trần theo ngày + theo
quãng đường thật chống cày điểm; xếp hạng chỉ điểm đã xác minh; cửa hàng vật phẩm trong game (trang phục, loại dù, xe, danh hiệu), mua
chỉ khi online.

**E3 - Offline v2 (L)**: manifest có hash cho mọi tệp; Pack Manager: gói Lõi (đủ chơi một vòng) / Khu vực / Chất lượng cao; trang "Dữ liệu
offline" (dung lượng từng gói, tải / xoá / cập nhật, tạm dừng / tiếp tục); `storage.persist()` + `estimate()`; cập nhật nền, áp dụng khi
người chơi về menu (không tráo mã giữa ván); File System Access: chọn thư mục thật trên Chrome/Edge máy tính (Q11); Outbox đồng bộ khi mở
trang / sự kiện `online` / tab hiện lại / định kỳ (Background Sync chỉ là thêm, Safari và Firefox không có). Nghiệm thu: chế độ máy bay vào
được và chơi được trên Chrome, Safari iOS, Firefox; tải đứt giữa chừng tiếp tục được.

**E4 - Zalo + Facebook + riêng tư + góp ý (M, chờ khoá của người dùng)**: OAuth Zalo (PKCE) và Facebook trên Worker; trang Chính sách riêng
tư + Điều khoản (NĐ 13/2023), URL xoá dữ liệu cho Meta, nút "Xoá tài khoản của tôi"; góp ý / báo lỗi (ảnh nhỏ, Turnstile chỉ ở bước
gửi, không chặn chơi) tính điểm đóng góp sau khi người duyệt chấp nhận.

### ĐỢT F - Chụp ảnh và quay phim trong game (theo tài liệu Photo/Cinema, đã chỉnh)

**F1 - Chế độ chụp ảnh (M)**: camera tự do / quỹ đạo 360 độ / bám theo (dùng lại bộ chống xuyên tường đợt 3), tiêu cự 20-120 mm, khẩu độ
(DoF), phơi sáng, bộ lọc màu, khung ngắm 1/3, tỉ lệ khung; ẩn HUD / NPC, đóng băng thế giới; xuất PNG/JPEG/WebP, ảnh 2x/4x bằng RENDER LẠI
theo ô (`camera.setViewOffset`) chứ không phóng ảnh, tự hạ khi vượt `MAX_TEXTURE_SIZE` / giới hạn canvas iOS; watermark "Núi Cấm - An
Giang" (Q3). Hậu kỳ `postprocessing` (pmndrs) nạp lười, không vào gói đầu.

**F2 - Chế độ quay phim (L)**: flycam quỹ đạo 360 độ, đường dolly bằng điểm khoá (spline), mẫu chuyển động (đẩy vào, vòng quanh, cần cẩu).
Ghi bằng WebCodecs + `mp4-muxer` (H.264, phát được trên iPhone), lùi về MediaRecorder; trần 30 giây (Cao/Vừa) / 15 giây (Thấp), tự dừng;
ghi theo khúc xuống OPFS (không giữ cả tệp trong RAM); trộn âm thanh trò chơi; lưu: tải về / Web Share (iOS "Lưu vào Ảnh") / thư mục thật
(Q11). Thư viện gộp với Album hiện có. Không có gì tải lên máy chủ.

### ĐỢT G - Bảo mật, giám sát, đóng gói

**G1 - Vệ sinh bản build + chống sao chép mức cân bằng (M)**: theo `20260912-huong-dan-che-giau-comment-production.md`: esbuild
`drop: ['console','debugger']`, `legalComments: 'none'` (giấy phép thư viện chuyển sang tệp `LICENSES.md` / trang giới thiệu, không xoá
khỏi phân phối), không sourcemap; script quét `dist/` (0 comment, 0 `console.`, 0 `debugger`, 0 `.map`, 0 chuỗi bí mật, 0 đường dẫn máy
dev) chạy trong `kiem-tra-phat-hanh`. Làm rối mã chỉ cho mã của dự án (không cho three.js/Rapier - tốn hiệu năng, vô ích vì mã nguồn mở),
đo FPS trước/sau, bỏ nếu chậm hơn 3%. Chặn chuột phải / bôi đen / kéo ảnh trên canvas + HUD (ô nhập vẫn chọn được), `user-select: none`.
Tín hiệu DevTools / trình duyệt tự động gửi về Worker để GHI NHẬN (Q3), không khoá.

**G2 - Biên Cloudflare (S)**: luật WAF + giới hạn tần suất (gói miễn phí có số luật hạn chế: dồn vào tuyến ghi của API); giới hạn tần suất
trong Worker theo thiết bị + IP (Durable Object đếm); Turnstile cho góp ý / tố cáo; chống hotlink mô hình; tiêu đề bảo mật studio chặt hơn game.

**G3 - Giám sát và kiểm duyệt (L)**: trang trong studio: tài khoản, thiết bị (tên, lần cuối, trình duyệt), IP (băm sau 30 ngày bằng Cron),
lịch sử phiên, tố cáo; người chơi tố cáo người khác trong game (lý do chọn sẵn); tự gắn cờ + tạm khoá theo ngưỡng cấu hình được (ví dụ >= 3
người khác nhau tố cáo trong 24 giờ, spam câu mẫu, tên vi phạm); thao tác chặn / tạm khoá (có hạn) / yêu cầu giải trình; người chơi thấy lý
do + nút kháng nghị; mọi thao tác vào nhật ký quản trị; phòng chơi từ chối thiết bị/tài khoản đang bị khoá.

**G4 - Đóng gói + kiểm tra cuối (M)**: PWA hoàn chỉnh (cài được, offline, biểu tượng); APK (Capacitor hoặc TWA tải thẳng) và Tauri
(Windows/macOS/Linux) đóng sẵn gói Lõi; trang tải bộ cài; bảng kiểm OWASP cho Worker; đo trên thiết bị thật (việc của người dùng);
cập nhật `README.md`, `HUONG_DAN.md`, `LICENSES.md`.

## 5. Việc của người dùng (agent không tự làm được)

| Khi nào | Việc |
|---|---|
| Sau A1 | Thử điều khiển với Unikey/EVKey bật Telex trên máy thật. |
| A4, A5, A7, A8, B2-B4 | Duyệt ảnh chụp (dù, góc nhìn thứ nhất, nắng gắt, màu công trình, khuôn mặt người Việt, trang phục). |
| Trước C3 | Chốt tên miền studio (đề xuất `studio3d.xanuicam.vn`); tạo bản ghi DNS; tạo ứng dụng Cloudflare Access + danh sách email được vào. |
| C2 | Chạy script xuất dữ liệu bằng `!` (cần biến CSDL production). |
| Trước D5 | Chỉ định người "Thẩm định pháp lý"; cung cấp/duyệt danh sách điều luật đợt đầu (NĐ 168/2024...). |
| Trước E1 | Tạo OAuth client Google (Google Cloud Console, màn đồng ý chỉ `openid profile`), gửi Client ID; secret đặt bằng `wrangler secret put`. |
| Trước E4 | Ứng dụng Zalo (developers.zalo.me) + ứng dụng Meta ở chế độ Live; nội dung Chính sách riêng tư do UBND xã chịu trách nhiệm. |
| G4 | Thử trên điện thoại / máy thật theo ma trận thiết bị. |
| Luôn luôn | Ranh giới chính thức + người có thẩm quyền duyệt bản đồ mới gỡ `noindex`; ý kiến Công an xã về NPC công an. |

## 6. Tiến độ

| Phase | Trạng thái | Ghi chú |
|---|---|---|
| Kế hoạch | XONG 15/10 | Tệp này + bảng quyết định đợt 4 ở `QUYET_DINH.md`. |
| A1 | XONG 16/10 | GỐC RỄ: Unikey/EVKey gửi gói ký tự (VK_PACKET: `code` rỗng, mỗi gói keydown + keyup liền nhau, nghỉ ~500 ms sau gói đầu) - trang đọc `e.code` nên nhân vật đi một nhịp rồi đứng. `src/loi/ban-phim.ts`: `maPhim` suy phím từ code / KÝ TỰ bộ gõ gửi (ư ơ ă -> W, đ -> D, dấu thanh -> S F R X J, dấu mũ -> nguyên âm) / keyCode; `BoGiuPhim` giữ phím bộ gõ tới hạn (650 ms gói đầu, 140 ms gói lặp), bỏ keyup giả, phím thật nhả trễ 40 ms; phím tắt chỉ gọi khi phím đổi nhả -> giữ (gói lặp không đổi xe liên tục) nhưng keydown sau keyup THẬT luôn là lần bấm mới. Nhắc chuyển kiểu gõ E một lần. "Đậm" -> "Ú" (en "Chubby"). Cài đặt 9 thẻ dọc (`giao-dien/the-tab.ts`, ARIA tabs, nhớ thẻ), biểu tượng bánh răng; màn thấp/hẹp: thẻ chỉ biểu tượng, nút Đóng lên đầu hộp. 234 phép thử đơn vị; `tools/thu/dot4-a1.mjs` 15/15; hồi quy các nhóm đụng Cài đặt (phase-1 ngon-ngu + diem-vao, phase-7 menu, dot2-p1 gio, dot2-p2 xoay, dot3-p1 gio, dot3-p5-16 am) xanh. BẪY: (a) ô trong thẻ ẩn không bấm được - phép thử cũ phải `moThe(p, ten)` (`chung.mjs`); (b) đặt `position: relative` cho dialog modal phá căn giữa của nó; (c) Chrome cho vùng cuộn nhận tiêu điểm -> viền trắng quanh dải thẻ; (d) độ trễ nhả 40 ms nuốt lần bấm X liên tiếp - đã sửa bằng cờ `daNha`. CHƯA thử Unikey trên máy thật (việc người dùng). |
| A2 | XONG 16/10 | `loi/bo-tri-nut.ts` (lõi thuần: tâm nút theo tỉ lệ vùng chơi, cỡ 0,6-1,6, độ mờ 0,3-1, màn ngang / dọc lưu riêng; `nutNguCanh`), `giao-dien/chinh-nut.ts` (màn chỉnh trên CHÍNH các nút thật, chặn chạm ở pha capture, hai bộ nút đi bộ / lái kiểu nút chỉnh riêng vì khi chơi chúng không bao giờ hiện cùng lúc). Thẻ Nút cảm ứng: hình minh hoạ SVG + Chỉnh + Khôi phục. Làm gọn giao diện (ô ở thẻ Giao diện, nút ≡ trái / phải, chạm cảnh gập lại). Nút ngữ cảnh: bay -> Thả dù + Đáp đất ngay, treo dù -> Đáp đất ngay (`Du.nhanh`, 16 m/giây, không lái ngang). Cụm nút lái thành KHỐI (`#ban-lai { inset: 0 }`). 244 phép thử đơn vị; `tools/thu/dot4-a2.mjs` 20/20; hồi quy dot3-p2 lai, dot2-p2 xoay, dot4-a1 caiDat xanh. BẪY: (a) mặc định cụm mũi tên lái nằm đè cần điều khiển - kéo trúng cụm lái; (b) `[data-nut][hidden]` bị `#vung.cham [data-nut] { display: block }` đè - cần luật `!important` riêng. Lái xe: nút "Chạy nhanh" GIỮ tới A5 (đổi thành Đèn cos/pha cùng lúc làm đèn). |
| A3 | XONG 16/10 | `loi/toa-do.ts`: chiều NGƯỢC Krüger (`tuUtm48`, `sangLonLat` - khớp proj4 < 1 cm trên cả lưới, không kéo proj4 vào gói tải), `chuToaDo` (B/Đ hoặc N/E), `docToaDo` ("vĩ, kinh" kiểu Google Maps, tự đảo nếu gõ ngược, hoặc "x .. z .."), `gioBuoi`. HUD: nút toạ độ (vĩ/kinh độ + x z, bấm để chép) + đồng hồ giờ trò chơi dưới bản đồ nhỏ. Bản đồ lớn: toạ độ dưới con trỏ / ngón, ô "Đi tới toạ độ", CHỤM HAI NGÓN = dời theo tâm hai ngón rồi phóng quanh tâm mới (`chumHaiNgon`; bản cũ chỉ phóng). Nút tham quan: xanh khi chờ, ĐỎ + biểu tượng dừng khi chạy, ô tiến độ cạnh nút (`.o-tour`). 254 phép thử đơn vị; `tools/thu/dot4-a3.mjs` 16/16 (có phép PHÂN BIỆT: hai ngón kéo song song - bản cũ đứng im); hồi quy dot3-p1 bando, phase-1 dich-chuyen, phase-7 dien-thoai, dot2-p2 xanh. BẪY: (a) `chuGio` đã có ở `loi/thoi-gian.ts` - hàm mới tên `gioBuoi`; (b) phép thử cũ đo cả nút `display: none` (hai nút ≡) - lọc bằng `checkVisibility()`; (c) phép thử chụm mà phóng quanh điểm lệch tâm thì tâm cũng dời - không phân biệt được bản cũ / mới, phải thêm phép kéo song song. Ô Đi tới toạ độ còn chặn ngoài ranh giới - mở dải 100 m ở A6. |
| A4 | XONG 16/10 | GỐC RỄ "bay chỉ thấy chân": thân bị xoay DỌC theo hướng nhìn và đặt đầu ngay trước camera - camera luôn nằm sau bàn chân. Nay thân nằm NGANG (đầu theo hướng bay, lưng lên trời, chúc / ngóc tối đa ~12 độ), tâm thân ở điểm camera xoay quanh, vào bay thì camera nâng lên sau lưng; góc thứ nhất đặt mắt ở đầu. Chong chóng tre trên đầu khi bay (`dungChongChong`). `the-gioi/du.ts` viết lại: cánh ram-air 24 ô, sải 9 m, mặt trên / dưới + vách, miệng hút gió, dây A/B/C hội về riser trên vai + dây phanh xuống HAI TAY (vẽ theo vị trí xương thật sau khi đặt tư thế), bung từ lưng 1,1 giây. Ba loại (`LoaiDu`, ô "Loại dù" trong hộp Nhân vật, lưu `ban-do-3d.loai-du`): dù lượn, dù động cơ (lồng + cánh quạt, giữ phím cách lên tới trần 220 m), động cơ đeo lưng (hai bình + lửa). Dù có cánh: người + cánh + camera cùng hướng; A/D xoay, W bay tới, không bấm gì thì hạ thẳng (đáp lệch 0,8 m). Máy tính: đang bay nút chế độ = "Thả dù" (bấm là bung, không mở menu), đang dù nút tham quan = "Đáp đất ngay". Camera khi treo dù lùi >= 15 m, nhắm cao 3,2 m để thấy trọn cánh. 262 phép thử đơn vị; `tools/thu/dot4-a4.mjs` 18/18 + ảnh 4 trạng thái; hồi quy dot3-p2 bay + lui, dot4-a2 nguCanh xanh. BẪY: (a) cánh quay theo hướng mặt CŨ của nhân vật -> nhìn từ hông thành dải dựng đứng: khi dù, hướng nhân vật = `dk.xoay`; (b) cho dù tự bay tới làm đáp lệch 55 m - trái tiêu chí, chỉ bay tới khi bấm W; (c) đặt dây trước khi nhân vật cập nhật tư thế thì dây trễ một khung. |
| A5 | XONG 16/10 | `loi/goi-xe.ts` (thuần): đèn `tu-dong -> cos -> pha` (phím L bấm nhanh, giữ = nháy pha; đo bằng SỰ KIỆN nhấn / nhả qua `khiNhaPhim` - máy 1-3 khung/giây làm lọt phép đo theo khung), `dangPhanh`, gọi xe (`batDauGoi`: xuất hiện 28 m phía SAU, đỗ bên phải, cửa ghế lái bên trái), `tuTheChan`. `den-xe.ts`: đèn PHANH sáng cả ngày (vật liệu riêng + quầng to), SpotLight cos/pha (tầm 48 / 120 m) ĐỔ BÓNG ở mức Vừa/Cao (`castShadow` cố định lúc tạo, `shadow.autoUpdate` theo đèn bật - không biên dịch lại shader). Cảm ứng: nút trên khi lái = Đèn. Gọi xe: chọn ở MENU khi đi bộ -> xe chạy tới chậm dần, người tự đi tới cửa rồi lên; tự đi / X = lên ngay; tắt được ở Cài đặt > Điều khiển. Xe hai bánh đứng: chân trái chống đất; lùi: hai chân chống + ngoái đầu (`TuTheNgoi.quayDau`, chia cổ / đầu). Góc thứ nhất khi lái: GỐC RỄ "chỉ thấy nắp capo / không thấy tay lái" = camera giữ hướng nhìn cũ (nhìn ngang ra cửa sổ) - nay bám mũi xe (trừ lúc vừa kéo), chúc 0,38 rad, mắt lùi 20 cm + cao 15 cm sau đầu, mặt cắt gần 0,32 m cắt cổ (đầu đã ẩn) - thấy ghi-đông, gương, hai tay, vô lăng. Đồng hồ tốc độ km/h + đèn báo COS/PHA. Gợi ý phím lái chuyển sang mép PHẢI (đè cột nút trái). 274 phép thử đơn vị; `tools/thu/dot4-a5.mjs` xanh + ảnh; hồi quy dot3-p2 lai + den, phase-4, phase-7 menu xanh. `chung.mjs` mặc định TẮT hoạt cảnh gọi xe cho phép thử cũ. BẪY: `dot3-phase-3 em` (độ nảy chân khi chạy bộ) là phép đo NHIỄU trên máy dựng hình phần mềm - cùng bản trước đợt 4 lúc 0,033 lúc 0,093 m; đối chứng bằng `GOC=https://<id>.ubnd-3d.pages.dev` (danh sách: `wrangler pages deployment list`) trước khi kết luận hồi quy. |
| A6 | XONG 16/10 | `loi/ranh-gioi.ts`: `kcToiRanh`, `vungRanh` (trong / chạm <= 6 m / ngoài <= 100 m / vượt), `trongVungChoi`. Được đi ra ngoài xã 100 m (đi bộ, xe, bay, dù, Đi tới toạ độ, bấm bản đồ lớn, ghi nhớ vị trí); quá 100 m thì đưa về điểm cuối hợp lệ. Cảnh báo hai bậc: chạm ranh "Bạn đã tới ranh giới xã Núi Cấm."; ra ngoài: chữ THU vào tâm rồi BUNG thành "Bạn đang bên ngoài địa bàn xã Núi Cấm" (Web Animations) + `#vien-do` nhấp nháy đỏ (giảm chuyển động: viền tĩnh). Đường OSM nay lấy cả dải 250 m quanh xã (`dung-duong-nha.mjs`: hộp Overpass nới 0,006 độ, đoạn ngoài xã mang `ngoaiXa`, cắt tại điểm qua ranh): 215 -> 310 đoạn, 97 -> 122 km (23 km ngoài xã); đoạn ngoài xã dựng giản lược (không vỉa hè / bó vỉa / cống) để giữ ngân sách lưới đường < 110 nghìn tam giác. 280 phép thử đơn vị; `tools/thu/dot4-a6.mjs` 6/6 + ảnh. BẪY: (a) dải 500 m làm lưới đường 127 nghìn tam giác, 250 m vẫn 117 nghìn - phải giản lược đoạn ngoài; (b) script đo theo `nui-cam.geojson` GỐC, trò chơi theo `ranh-gioi.json` giản lược - lệch vài chục mét; (c) sửa tệp đang được trang nạp (`ranh-gioi.ts`) trong lúc phép thử chạy làm dev server nạp lại trang - chỉ viết tệp MỚI khi có phép thử đang chạy. README mục 13.1 "Không ra ngoài ranh giới" cần sửa lời ở phase cuối đợt A. |
| A7 | XONG 16/10 | `the-gioi/thoi-tiet.ts` viết lại: hạt mưa trong hệ THẾ GIỚI, độ cao + loại bề mặt chạm (đường / đất / nước / mái - qua `vl.matDuoi` / người chơi) tính MỘT lần lúc sinh hạt; chạm thì bắn tia nước theo bề mặt (`KIEU_TIA`, `MAU_TIA`) + gợn tròn trên nước; vũng nước (`timVungNuoc`: chỗ trũng DEM + lề đường mỗi ~70 m, tối đa 700, tất định) hiện dần theo độ ướt (`buocUot`: 60 giây ướt / 120 giây khô); mặt đường + địa hình tối màu và bóng hơn khi ướt; nước bắn dưới chân / bánh xe theo tốc độ. Kiểu thời tiết mới "Nắng gắt": nắng +40%, chân trời ngả vàng; phơi nắng (tia dò về phía mặt trời - có vật che = bóng mát) > 20 giây đổ mồ hôi (giọt rơi từ đầu), > 40 giây đứng yên thì cử chỉ mệt luân phiên: lau mồ hôi (hoạt ảnh MỚI `lau-mo-hoi`, `HOAT_ANH_DOT_4`, dựng lại hai tệp nhân vật +45 kB) / thở dốc / nhìn quanh. Mức Thấp: 1/3 hạt, không tia, không vũng. 286 phép thử đơn vị; `tools/thu/dot4-a7.mjs` xanh + ảnh; lượt vẽ khi mưa mức Vừa 181. Cây đung đưa theo độ cao và màu công trình ở A8. |
| A8 | XONG 16/10 | Gió mạnh dần theo độ cao người chơi (`heSoGioCao`: +90% khi bay 120 m trên mặt đất, +50% ở độ cao 600 m) cho cả cây, cỏ, lúa; tiếng gió RÍT mới (nhiễu thông dải hẹp 1,2-2,6 kHz, to theo độ cao + bay nhanh) cộng vào tiếng gió cũ. Shader gió: cây cao > 2,5 m lắc theo CHIỀU CAO THẬT (cỡ bản sao x chiều cao hình) và theo cao độ nền. Trụ sở UBND / văn phòng ấp / công an: XÁM HIỆN ĐẠI (ánh xạ bảng màu lúc xuất trong `cong-trinh.py`, tường #a3a8ad, mái #4f565d). Vỉa hè: gạch hoa CAM 40 cm (shader theo toạ độ thế giới trên mặt có màu khoá `MAU.via`, mạch vữa xám, xen tông, hình thoi + chấm). README 13.1 sửa lời (100 m ngoài ranh). 290 phép thử đơn vị; `tools/thu/dot4-a8.mjs` + ảnh; hồi quy phase-6, dot3-p5-16 am, dot3-p3 tuong, dot4-a7 mua xanh. BẪY: (a) màu khoá truyền vào `onBeforeCompile` là biến DÙNG CHUNG `c` - shader biên dịch lúc vẽ khung đầu khi `c` đã bị lưới vạch sơn ghi đè, không mặt nào khớp: phải `clone()` ngay; (b) Blender xuất lại MỌI công trình khác byte dù không đổi - chỉ commit ba tệp công vụ. ĐỢT A XONG 8/8. |
| R1 | XONG 16/10 | `docs/kiem-toan-tai-nguyen.md` (số liệu gốc). Không có `.ts` chứa dữ liệu thô. Tệp nhân vật: JSON 1,2 MB (5.406 kênh hoạt ảnh) - KHÔNG tự xoá kênh đứng yên (xoay xương bằng tay sau bộ trộn sẽ cộng dồn), để đợt B. RÒ THẬT đã sửa: mỗi lần dựng lại nhân vật rò 8 bone texture (Skeleton của SkinnedMesh nhân bản) -> `huy()` dispose skeleton + `uncacheRoot`; bài đo 8 vòng: textures 36 -> 102 TRƯỚC, 28 -> 31 (bão hoà) SAU. Công cụ: `tools/thu/do-ro-ri.mjs` (`SO_VONG=8`), `tools/tai-nguyen/dung.mjs` (`npm run tai-nguyen`, thử: -48% thô, gzip 2,66 -> 1,92 MB), `basisu` 2.0 di động ở `~/tools/basisu` (apt-get download gpu-basis-universal + dpkg -x), devDeps `@gltf-transform/*` 4.1.1 + `meshoptimizer` 0.22. Bỏ theo dõi `tools/blender/__pycache__`. 293 phép thử. BẪY: (a) truyền số làm tham số dòng lệnh cho tệp `tools/thu/*` = `chay()` hiểu là TÊN NHÓM, không chạy gì mà vẫn "Mọi mục đạt"; (b) chờ `doLai` (nhịp đo 1 giây trò chơi) trong vòng lặp dài = hàng giờ trên máy dựng hình phần mềm - chờ theo khung; (c) texture GPU tăng khi đổi tóc lần ĐẦU là tải lười (bình thường) - phải đổi qua lại kiểu ĐÃ dùng mới phân biệt được rò; (d) `prune` của glTF-Transform xoá nút lá rỗng (mốc xe). |
| R2+R3 | XONG 16/10 | Bản thô chuyển sang `tai-nguyen-goc/models/` (`npm run mo-hinh` ghi vào đó rồi tự gọi `npm run tai-nguyen`). Phát hành: `public/models/<id>.<hash8>.glb` + `manifest.json` (dedup, prune giữ nút lá, resample, quantize, Meshopt, ảnh giữ WebP): thô 7,91 -> 3,78 MB (-52%). `src/tai-nguyen/quan-ly.ts`: MỘT GLTFLoader + MeshoptDecoder + KTX2Loader (transcoder ở `public/basis/` cùng nguồn), manifest (kiểm `docManifest` - đường dẫn chỉ trong /models/), hàng đợi 6 + ưu tiên (nhân vật 1, xe 3), gộp yêu cầu trùng, thử lại 3 lần lùi dần, đếm tham chiếu + `huyDoiTuong`, `bienDichTruoc`. `sw.js` v2: manifest hỏi mạng trước, tệp có hash + /basis/ lấy từ bộ đệm. `_headers`: /models/* immutable, manifest no-cache (`! Cache-Control`). Phép thử đọc `.glb` đọc bản THÔ. 302 phép thử; hồi quy phase-4 (35), phase-6 (7), dot4-a5 thuNhat, dot4-a4 du xanh + ảnh giống trước. BẪY: (a) `applyMatrix4` lên thuộc tính ĐÃ LƯỢNG TỬ HOÁ (Int16 chuẩn hoá) ghi số thực vào mảng nguyên -> toạ độ rác -> Rapier bẫy "unreachable", trang treo ở màn tải - `hinhTheGioi()` đổi về Float32 trước; (b) vòng chạy nhiều bộ thử mà chỉ `grep "Mọi mục"` = bộ thử CHẾT SỚM (timeout khởi động) không in gì và trông như xanh - luôn in số ✓ / ❌ + mã thoát.  (c) KTX2 LÀM HỎNG PRODUCTION (bản 16e6ebf6, ~10 phút): bộ giải mã Basis (Emscripten + embind) tạo hàm từ chuỗi trong worker, CSP `script-src 'self' 'wasm-unsafe-eval'` chặn -> trang treo ở màn tải; máy dev KHÔNG có CSP nên mọi phép thử xanh. Đã tắt KTX2 (`TN_KTX2=1` mới bật), KHÔNG nới CSP, giữ WebP (-52% thay vì -48%); khôi phục ở bản a51777c8. Thay đổi bộ nạp / worker / wasm PHẢI thử trên `https://<id>.ubnd-3d.pages.dev` (có `_headers`) trước khi coi là xong. |
| R4 | XONG 16/10 | `src/loi/quan-ly-o.ts`: `taoQuanLyO` (tải trong rTai, huỷ ngoài rHuy > rTai, ưu tiên ô gần + phía trước hướng đi, tối đa `moiKhung` việc mỗi khung, `AbortController` huỷ yêu cầu đang chờ, dữ liệu về muộn tự giải phóng) - nền cho lớp sửa đè thế giới ở đợt D; `hienCoTre` (trễ 15%) cho bật / tắt ô cây, khu dân cư, công trình - hết nhấp nháy ở mép tầm. Rà vòng đời: các lớp hiện có dùng bật / tắt + bể bản sao cố định, không cấp phát khi di chuyển; bài đo 6 vòng: geometries 179 -> 183, textures 28 -> 31, heap ổn định. HỒI QUY TÌM RA + SỬA: từ A6, đường ngoài xã (tuyến dài dọc ranh) giành hết xe tự động, trung tâm xã vắng xe (`phase-5` "có xe đang chạy trong tầm" đỏ từ bản 86e9ff70, chia đôi theo `wrangler pages deployment list`) - xe tự động chỉ chạy đường TRONG xã. 309 phép thử; phase-5 12/12, phase-6 7/7. BẪY: hồi quy này lọt qua A6 vì phase-5 không nằm trong các nhóm hồi quy đã chọn - đổi DỮ LIỆU dùng chung (đường) phải chạy cả các bộ dùng dữ liệu đó (giao thông, đám đông, khu dân cư). |
| R5 | XONG 16/10 | `npm run kiem-tra-phat-hanh` = type-check + test + build + `tools/kiem-tra/ngan-sach.mjs` (cổng ở MÁY thay CI): mọi .glb có hash + manifest khớp, .glb lớn nhất 1,64 MB (<= 5), tổng mô hình gzip 1,59 MB (<= 2,5), gói khởi động gzip 286 kB (<= 300 - sát trần, xem đợt G), không Base64 nhúng, không .map, CSP không `'unsafe-eval'`, ảnh <= 2048 px. Đối chứng âm (gài .glb không hash + .map) -> đỏ đúng 2 mục. Quy ước xuất + pipeline ghi vào `tools/blender/README.md`. ĐỢT R XONG: thô 7,91 -> 3,78 MB, rò bone texture đã sửa, AssetManager + QuanLyO sẵn cho đợt B / D. |
| B1 | XONG 16/10 | `src/loi/nhan-vat-v2.ts`: `HoSoV2` mở rộng v1 không vỡ (slot áo 10 / quần 10 / giày 7 với `theo-bo` = vẽ như cũ, hoa văn 7, màu quần / giày, biểu cảm 11, 11 thanh trượt mặt có giới hạn chống méo), đồ toàn thân (áo dài, Khmer, đồng phục) khoá áo + quần, danh sách theo giới, tóc theo giới, mã chia sẻ `NC2.<base64url>.<kiểm>` (không mang tên hiển thị, kiểm tổng, chống dữ liệu độc). main.ts đọc / lưu v2 (cùng khoá, v1 tự di trú). 55 bản dịch mới. Hồi quy phase-2 18/18, dot2-phase-1 24/24. |
| B2 | XONG 16/10 | Blender: đo độ dời target MakeHuman trong HỆ THẾ GIỚI trước khi nướng, ánh xạ đỉnh qua thuộc tính `cs_goc` (sống qua bộ lọc MASK), dựng 33 khoá hình trên lưới thân (22 khuôn mặt + 10 biểu cảm từ đơn vị biểu cảm châu Á CC0 + `chop-mat`); lông mày 29 / lông mi 21 khoá (đỉnh thân gần nhất - KDTree). Pipeline thêm `sparse`: tệp phát hành 1,82 / 1,90 MB. Trò chơi: `trongSoKhoa` từ hồ sơ, chớp mắt 2,5-5,5 giây, THẦN THÁI = tư thế đầu theo biểu cảm (`THAN_THAI`, xương đầu vào `daChinh` để không cộng dồn). `tools/thu/dot4-b2.mjs` + ảnh 6 khuôn mặt (móc `__nhinMat` đo hướng mặt THẬT từ lưới mắt, `__chieuDau` cắt khung). Sửa sau duyệt ảnh: ngạc nhiên há miệng 0,5 lộ trong miệng vỡ hình -> 0,15; vui vẻ tăng. 321 phép thử. CẦN NGƯỜI DÙNG DUYỆT: nét "giống người Việt", độ rõ của nụ cười, mép tóc răng cưa (có từ trước). |
| B3 | XONG 16/10 | Blender `nhan-vat.py`: 7 lưới áo / quần mới may từ lưới thân (`ao-polo`, `ao-so-mi`, `ao-croptop`, `ao-khoac`, `quan-dui`, `quan-lung`, `quan-boi`; mốc đầu gối `Z_GOI`) + đế `de-dep` / `de-guoc` gắn xương bàn chân. Trò chơi: `AO_LUOI` / `QUAN_LUOI` / `GIAY_LUOI` + `luoiHien` đọc slot v2 (áo / quần của slot THAY phần của bộ, phụ kiện bộ giữ nguyên); `ganHoaVan` = shader 6 hoa văn theo toạ độ TƯ THẾ NGHỈ (hoa văn bám vải khi cử động); màu quần / giày theo v2; dép = giày MPFB BỎ ảnh chất liệu + màu da (nhân màu lên ảnh giày vẫn ra giày xám + tất trắng). Tệp phát hành 1,99 / 2,06 MB (trần 2,2). `dot-4-b3.test.ts` (6) + `tools/thu/dot4-b3.mjs` (15 ✓, ảnh 5 bộ). Hồi quy phase-4 / phase-5 / dot2-phase-1 xanh, 327 phép thử. BẪY: gọi hàm Blender ở cấp module TRƯỚC khi hàm phụ được định nghĩa -> NameError nhưng Blender VẪN thoát 0 và giữ tệp CŨ - phải grep `Traceback` trong log. CÒN LẠI (dời B4): tóc tách theo giới 6-8 kiểu / giới (nay 7 kiểu dùng chung); bàn chân trần vẫn mang hình mũi giày tròn; mép quần bơi răng cưa nhẹ. |
| B4 | XONG 16/10 | MŨ ÔM ĐẦU + ÉP TÓC không đụng hình học: `src/the-gioi/vua-mu.ts` tính lại ĐÚNG công thức Blender (`DAU_*`, `MU_* = max(đầu, MỌI tóc) + 0,012`) trong không gian mô hình lúc nghỉ, cỡ đích theo kiểu tóc đang chọn kẹp `đầu + 0,012 + PHONG(0,018)`; mũ co ngang (0,76-0,88) + hạ tối đa 4,5 cm bằng shader, tóc trên vành lòi khỏi elip lòng mũ bị kéo vào (shader, bật / tắt theo mũ đang hiện - kể cả mũ bảo hiểm động). Nón cối: vành nâng 3,5 cm (hết che mắt). Tóc theo giới: +`ngan-2` (short02 / short04), +`xoan` (afro01), +`troc` (không lưới) -> nam 7, nữ 8 kiểu; kho CC0 MPFB chỉ có 10 kiểu tóc, nay dùng hết. Modal v2: 6 thẻ (Cơ bản / Mặt 11 thanh trượt / Biểu cảm dạng chip / Tóc lọc theo giới + "Hiện cả kiểu của giới kia" / Trang phục đủ slot v2, ô khoá khi mặc bộ toàn thân / Lưu 5 ô + mã chia sẻ), camera tự lia theo thẻ (Mặt, Biểu cảm, Tóc = cận mặt), hoàn tác / làm lại (Ctrl+Z / Ctrl+Y, thanh trượt ghi MỘT bước khi thả tay), ngẫu nhiên có khoá vùng (nhớ trên thiết bị). Phần thuần `src/loi/nhan-vat-modal.ts`. Ô chọn tự vẽ nay phản ánh `disabled`. Trần tệp THÔ 4 -> 4,5 MB, THÊM trần gzip bản phát hành 1,35 MB (đo 1,05 MB); bản phát hành 2,10 / 2,05 MB trước B5 (trần 2,2). `dot-4-b4.test.ts` (11) + `tools/thu/dot4-b4.mjs` (mu / modal / dien-thoai / toc). BẪY: (1) lưới lượng tử hoá: `bindMatrix` là đơn vị, phép giải lượng tử nằm TRONG `skeleton.boneInverses` RIÊNG từng lưới - đổi đỉnh sang không gian mô hình phải dùng `Q = xương đầu lúc nghỉ x boneInverses[đầu]` của CHÍNH lưới đó; (2) Chromium phát sự kiện `close` của dialog ở bước VẼ KHUNG kế tiếp - trình duyệt không đầu ~1 khung/giây nên lưu-khi-close trông như hỏng; nay lưu ngay khi bấm Xong. |
| B5 | XONG 16/10 | Phát hành CHUNG với B4 (một commit, như B1+B2: `public/models` của hai phase đan nhau). NPC: `src/loi/nhan-vat-npc.ts` `hoSoNpc(điểm, thứ tự)` sinh hồ sơ v2 TẤT ĐỊNH (áo / quần / giày / hoa văn / biểu cảm hợp người đi đường / khuôn mặt lệch nhẹ / đủ kiểu tóc theo giới), `nguoi-qua-lai.ts` dùng nó. Ngân sách tam giác MỘT nhân vật (`TRAN_TAM_GIAC_NV` 15k / 25k / 40k): nặng nhất đo trong cảnh 14.085 - dưới cả trần Thấp. 1.000 hồ sơ (500 NPC + 500 ngẫu nhiên của người chơi) + mọi bộ x mọi slot: mọi lưới có trong tệp, đúng MỘT lớp dưới, tối đa một áo. DUNG LƯỢNG: gzip bản nữ trước đợt B (commit `992e79c`) 751 kB, sau B4 1.052 kB (+40%, vượt mục tiêu 30%) -> pipeline đổi Meshopt `medium` -> `high` (bộ lọc pháp tuyến / quaternion / mũ, cùng độ chính xác lượng tử): 847 kB (+12,8%); bản phát hành 1,97 / 1,91 MB; cả bộ mô hình 4,69 -> 4,16 MB. `dot-4-b5.test.ts` (5) + `tools/thu/dot4-b5.mjs`. Phép thử quét chuỗi mã cũ (`dot-13-10`, `dot-3-phase-1`) chuyển sang kiểm hành vi / tệp mới. BẪY: thay `public/models` (mã băm đổi) GIỮA lúc bộ thử trình duyệt đang chạy trên dev server -> hỏng giả "xương chậu không đo được"; `pkill -f tools/thu/` giết luôn chính shell gọi nó. |
| C1 | XONG 16/10 | Worker `ban-do-3d-api` (`workers/api`, `workers_dev = false` - chỉ Pages gọi qua service binding `API`) + D1 `ban-do-3d` (APAC, id `465adca6-...`); migration `0001_luoc_do_v1.sql` (địa danh, đơn vị, nhân sự, cấu hình, nhật ký CHỈ-THÊM bằng trigger) đã áp lên D1; mã băm mỗi migration ghi ở `migrations/MA_BAM.txt`, phép thử chặn sửa tệp đã áp + đánh số liên tục. Phần xử lý thuần `workers/api/src/xu-ly.ts`: CÙNG hình dạng phản hồi với máy chủ UBND (không tham số = mảng; `?kem=don-vi` = `{diaDanh, donVi(+nhanSu), cskv?, cauMau?}`), D1 trống / lỗi -> 503 + `x-nguon: trong`. `functions/api/[[path]].js`: Worker trước, `x-nguon: d1` mới nhận, còn lại LÙI về `api.xanuicam.vn` (`x-nguon: ubnd`); vẫn đúng một tuyến. `wrangler.toml` GỐC repo = cấu hình Pages (binding lấy từ tệp, không từ dashboard). D1 CHỈ giữ bản chiếu công khai. `dot-4-c1.test.ts` (9). Kiểm trên bản xem trước `dot4-c1.ubnd-3d.pages.dev`: 39 địa danh / 23 đơn vị qua lối lùi. |
| C2 | XONG 16/10 | Làm theo PHIẾU C2 (đổi cách): `workers/api/src/dong-bo.ts` + cron `*/15 * * * *` kéo tuyến công khai UBND vào D1 - ba luật: phản hồi hỏng / rỗng thì KHÔNG ghi (không bao giờ xoá trắng D1), `cau_hinh.dong_bo_tu_ubnd = '0'` thì dừng (studio C3 đặt lúc chuyển giao), không đổi (mã băm) thì không ghi; ghi trong MỘT lô D1 (một giao dịch) + một dòng nhật ký. Kiểm đầu-cuối bằng `wrangler dev --test-scheduled` + D1 cục bộ: trống -> 503, cron `da-ghi`, D1 phục vụ 39 địa danh / 23 đơn vị GIỐNG HỆT máy chủ cũ (so JSON), lượt hai `khong-doi`. `dot-4-c2.test.ts` (8). BẪY: workerd của wrangler 4.86 chỉ hỗ trợ tới ngày tương thích 2026-05-03 - chạy cục bộ phải `--compatibility-date 2026-05-01` (bản triển khai thật dùng 2026-09-01 bình thường); `pkill -f '<mẫu>'` lại giết chính shell (mẫu nằm trong dòng lệnh) - dùng `ps | grep '[w]...'`. |
| C3-C4 | CHƯA | |
| D1 | XONG 16/10 | ĐỔI so với kế hoạch (ghi rõ): KHÔNG dời `src/` sang npm workspaces (đụng mọi import / phép thử / công cụ, rủi ro cao, lợi ích như nhau) - studio sẽ là lối vào Vite THỨ HAI dùng chung `src/` (D2). Lược đồ `src/loi/the-gioi-patch.ts`: `WorldPatch` v1 gom ô 256 m, 6 thao tác (ẩn, sửa nhà, sửa đường - tên / rộng / tốc độ / mặt / một chiều, thêm mô hình, chỉnh độ cao, khoanh vùng 6 kiểu), `diTruPatch` (v0 mảng phẳng -> v1; phiên bản lạ hơn -> null, không đoán nghĩa; thao tác hỏng bỏ + đếm), `apPatch` (không đổi mảng gốc, báo `boQua` khi đối tượng sinh không còn). Định danh sinh = loại + băm hình học làm tròn 0,1 m (dữ liệu nhà / đường đã mất mã OSM lúc dựng) - duy nhất trên dữ liệu thật. Gói xuất bản lưu ở D1 (migration `0002_goi_the_gioi.sql`, một dòng / lần xuất bản, đúng MỘT dòng `moi_nhat`) thay R2 (kích hoạt R2 đòi khai thẻ thanh toán). Worker `GET /api/the-gioi` (ETag = mã băm), Pages mở ĐÚNG thêm tuyến này (không lùi về UBND). Game: nạp gói song song, module patch nạp TRỄ chỉ khi có gói (gói khởi động giữ 293 kB), áp lên nhà / đường trước khi dựng, đặt mô hình thêm bám mặt đi; móc `__theGioi`. `dot-4-d1.test.ts` (8) + `tools/thu/dot4-d1.mjs` (4 ✓). |
| D2 | XONG 16/10 (chỉ máy dev) | `studio.html` + `src/studio/main.ts`: khung nhìn quỹ đạo trên CHÍNH `dungDiaHinh` / `dungDuong` / `dungNha` của trò chơi, thư viện 19 mô hình từ manifest (bỏ nhân vật / xe, hiện số tam giác), bấm đặt -> chọn -> gizmo TransformControls (W / E / R; xoay chỉ quanh trục đứng, co giãn đều), thả gizmo thì bám mặt đất, bấm nhà sinh -> chọn (điểm-trong-đa-giác) -> Delete = thao tác `an`, hoàn tác / làm lại (Ctrl+Z / Ctrl+Y), tự lưu nháp `ban-do-3d.studio-nhap` (qua `diTruPatch`), tải JSON, "Chơi thử" = trò chơi `?nhap=1` đọc nháp. Phần thuần `src/studio/trinh-sua.ts` (thao tác bất biến, `LichSu<T>`, mã `them-N` không tái dùng). Studio KHÔNG vào bản phát hành trò chơi (chỉ khi `STUDIO=1`) - đã kiểm `dist/` không có. Bộ thử `moi()` thêm `choGame: false` cho trang không phải trò chơi. `dot-4-d2.test.ts` (6) + `tools/thu/dot4-d2.mjs` (9 ✓). CHƯA làm (cần máy chủ có đăng nhập - C3): thư viện tải `.glb` lên, khoá mềm theo ô khi hai người cùng sửa, xuất bản lên D1. |
| D3 | XONG 16/10 (phần lõi) | Studio thêm thanh Công cụ: Đường (chọn = đoạn gần điểm bấm nhất trong 25 m, form tên / mặt / rộng / tốc độ tối đa / một chiều -> MỘT thao tác `sua-duong` gộp / đường), Địa hình (bút nâng / hạ, bán kính + độ đổi; studio dựng lại đất + đường từ lưới gốc mỗi lần), Vùng (bấm đỉnh, Enter khép, 6 kiểu, vẽ viền màu). Trò chơi: `apDoCao` áp lên lưới độ cao NGAY sau `taoDiaHinh` (trước hồ, lưới đất, Rapier, đường, nhà, cây - cùng một nguồn nên không lệch), vùng `khu-cam` -> `tuongVung` dựng tường vô hình dọc mép (Rapier `themHop`). Đã đo: nâng 16 m đúng chỗ ở cả studio lẫn trò chơi; tia vật lý từ trong vùng chạm tường đúng mép. `tocDo` của đường đã vào dữ liệu trò chơi (D6 dùng). `dot-4-d3.test.ts` (6) + `tools/thu/dot4-d3.mjs` (5 ✓); móc mới `__caoTai`. CHƯA (mở rộng lược đồ v2 khi cần): gờ giảm tốc, biển báo, hồ / suối vẽ tay, vách đá, kéo nút đường. |
| D4 | XONG 16/10 | Hiệu ứng vùng trong trò chơi (`src/the-gioi/vung.ts`, nạp TRỄ chỉ khi gói có vùng): ruộng lúa = mặt lúa bám đất ô 3 m màu lệch nhẹ, bãi đỗ = mặt bê tông, vườn cây = xoài / dừa (tối đa 40), khu dân cư = nhà mẫu theo lưới 20 m tránh đường + nhà sẵn (tối đa 25), hàng rào = cọc 2,5 m + thanh ngang, khu cấm = cọc đỏ 6 m (cùng tường vô hình D3) - TẤT ĐỊNH theo mã vùng (`src/loi/vung-the-gioi.ts`). Cổng đề xuất của agent `kiemDeXuat` (lược đồ, mô hình có trong thư viện, ngân sách tam giác - vượt thì bác CẢ đề xuất, không đè đường / nhà, trùng mã, vùng quá nhỏ) dùng chung cho `tools/studio-cli/main.ts` (`npx vite-node tools/studio-cli/main.ts -- kiem --de-xuat <tệp> [--nhap] [--ra]`, thoát 1 khi có lỗi; `vung` liệt kê vùng cho agent) và ô "Đề xuất của agent" trong studio (Xem trước -> Áp dụng / Bác). `dot-4-d4.test.ts` (6, gồm chạy CLI thật) + `tools/thu/dot4-d4.mjs` (3 ✓, ảnh hàng rào + vườn). |
| D5 | XONG 16/10 (phần không cần đăng nhập) | `src/loi/noi-dung.ts`: lược đồ văn bản luật (số hiệu, điều / khoản, trích, hiệu lực từ / đến, nguồn), câu hỏi (3 chủ đề, độ khó 1-3, 2-6 lựa chọn, giải thích, gắn luật), NPC (5 vai, vị trí, cây hội thoại). Quy trình `chuyenTrangThai` soạn -> chờ duyệt -> (gắn luật: chờ thẩm định) -> đã duyệt -> xuất bản -> lưu trữ, trả lại tăng phiên bản; BA LUẬT CỨNG có phép thử: người soạn không tự duyệt / tự thẩm định; gắn luật bắt buộc thẩm định bởi vai `tham-dinh` (Q6); luật hết / chưa hiệu lực vào ngày xuất bản thì chặn. CSV câu hỏi (RFC 4180, BOM) báo ĐÚNG số dòng tệp, dòng đúng vẫn nhận; xuất - nhập khứ hồi y nguyên. `goiNoiDung` chỉ đóng bản đã xuất bản, KHÔNG có đáp án thô (`answerHash` = che mắt cho chấm tạm offline; điểm chỉ công nhận khi Worker chấm lại - E2), chỉ kèm luật được trỏ. Studio: "Ngân hàng câu hỏi" nhập / tải CSV, nháp máy. `dot-4-d5.test.ts` (9) + `tools/thu/dot4-d5.mjs` (3 ✓). CHỜ: C3 (danh tính + vai để chạy quy trình nhiều người), người thẩm định pháp lý (mục 5). |
| D6 | XONG 16/10 | `src/loi/vi-pham.ts` (thuần, 10 lần/giây khi lái): leo vỉa hè (trong dải hè của đường gần nhất VÀ ngoài lòng đường của MỌI đường - `trongLong` mới của chỉ mục, giao lộ không tính; cắt ngang > 60 độ / gần đứng yên không tính; liên tục 1,5 s), quá tốc độ (`tocDo` từ gói thế giới, mặc định theo cấp; + 5 km/h, 2 s), ngược chiều (`motChieu`, 2 s); nghỉ 20 s / loại. Chỉ mục đường mang thêm `tocDo` / `motChieu`. NGHIỆM THU trên đường THẬT của xã: lái đúng luật dọc mọi đường (làn phải, 80% tốc độ) báo nhầm 0%, rẽ vào nhà / cắt ngang / đỗ trên hè 0%, đi bộ không bao giờ nhắc; bắt đúng >= 90% chạy trên hè, quá tốc độ, ngược chiều. Trò chơi: thẻ nhắc (không chặn điều khiển) chỉ hướng dẫn cách làm đúng - KHÔNG bịa trích luật; "Báo thông báo sai" ghi cục bộ kèm toạ độ; tuỳ chọn tắt trong Cài đặt (mặc định bật, chỉ nhắc không phạt). NPC từ gói nội dung ĐÃ XUẤT BẢN (`/api/noi-dung`, chưa có thì không có NPC): đứng gần -> nút "Trò chuyện với ..." -> cây hội thoại -> trắc nghiệm chấm TẠM offline (`chamTam`), trích luật chỉ từ gói (đã thẩm định), điểm tạm `ban-do-3d.diem-tam`. Module nạp trễ (gói khởi động giữ nguyên). `dot-4-d6.test.ts` (6) + `tools/thu/dot4-d6.mjs` (leo-via-he 4 ✓ + npc 4 ✓). BẪY: thẻ nằm trong `#lop-giao-dien` (`pointer-events: none`) -> canvas nuốt cú bấm - phải đặt `pointer-events: auto` cho phần tử bấm được; id `#hoi-thoai` đã dùng cho hội thoại CSKV cũ. |
| E1 | XONG 16/10 (khách + khung Google; Google CHỜ người dùng) | Worker `workers/api/src/danh-tinh.ts` + migration `0003_danh_tinh.sql` (thiết bị, tài khoản, lượt đăng nhập tạm 10 phút): khách = THIẾT BỊ (mã ngẫu nhiên 128 bit + tên, Q7), cookie `tb` = `<mã>.<HMAC-SHA256>` HttpOnly + Secure + SameSite=Lax + Path=/api (khoá `PHIEN_KHOA` đặt bằng `wrangler secret`, sinh ngẫu nhiên 48 byte, không lưu ra tệp); tuyến ghi kiểm `Origin` (chống CSRF); Google = mã ủy quyền + PKCE S256 + `state` gắn đúng thiết bị, chỉ xin `openid profile`, kiểm `aud` / `iss`. Pages chuyển đúng nhóm tuyến danh tính (giữ cookie / Origin / Set-Cookie / Location). Trò chơi: thẻ Tài khoản (tên thiết bị lưu ở máy chủ, nút Google tắt + giải thích khi chưa cấu hình, đăng xuất, gợi ý mở trình duyệt ngoài khi trong Zalo / Facebook), tên nhân vật TỰ ĐIỀN từ tài khoản chỉ khi người chơi chưa tự sửa. Tên thiết bị lọc riêng (bộ lọc tên người chơi chặn nhầm "Điện thoại" vì từ "dien"). `dot-4-e1.test.ts` (7) + `tools/thu/dot4-e1.mjs` (5 ✓ trên bản xem trước - cookie thật). CHỜ người dùng: OAuth client Google (PHIẾU E1). |
| E2 | XONG 16/10 | Worker `so-cai.ts` (thuần) + `diem.ts` + migration `0004_so_cai_diem.sql`: sổ cái CHỈ-THÊM (trigger chặn sửa / xoá), `su_kien` UNIQUE -> gửi lại không cộng trùng (sự kiện đã có bị bỏ TRƯỚC khi chấm để không ăn trần lần nữa); máy chủ CHẤM LẠI câu trả lời từ `goi_noi_dung.dap_an` (đáp án chỉ máy chủ giữ), mỗi câu thưởng một lần, trần 300 điểm thưởng / ngày (giờ VN); quãng đường kẹp 35 m/s giữa hai sự kiện + trần 50 km / ngày (ghi dòng 0 điểm `qd:<mét đã kẹp>` để giữ mốc), +2 XP / km, lái xe +1 ý thức / 2 km, bị nhắc vi phạm -3 ý thức; cấp từ XP. Tuyến: `POST /api/su-kien`, `GET /api/diem`, `GET /api/xep-hang` (chỉ tài khoản đã đăng nhập, chỉ điểm trong sổ cái), `GET /api/cua-hang`, `POST /api/mua` (một lô: bút toán âm + sở hữu; mua trùng bị khoá chính chặn), `GET /api/noi-dung` (gói KHÔNG đáp án). 3 danh hiệu mẫu (Q9: chỉ vật phẩm trong game, không lấy đồ miễn phí sẵn có ra bán). Trò chơi: Outbox IndexedDB (lùi localStorage) gom trả lời / quãng đường (bỏ bước nhảy > 15 m, không tính bay / tham quan) / vi phạm, gửi khi mở trang, `online`, thẻ hiện lại, mỗi 60 s; thẻ Tài khoản hiện điểm / danh hiệu / cửa hàng / xếp hạng. `dot-4-e2.test.ts` (8) + đầu-cuối `wrangler dev` + D1 cục bộ (đúng tổng, gửi lại không đổi, thiếu điểm bị từ chối, nguồn lạ 403) + `tools/thu/dot4-e2.mjs` (3 ✓ trên bản xem trước). ⚠️ Bản xem trước Pages dùng CHUNG Worker + D1 production và sổ cái không xoá được: `dot4-e2.mjs` để lại vết vĩnh viễn (thiết bị khách, không lên xếp hạng) - chạy dè xẻn. |
| E3 | XONG 16/10 | Plugin build sinh `/offline-manifest.json` (mọi tệp phát hành + cỡ + mã băm 12 ký tự; trang HTML kèm đường dẫn "đẹp" `/tham-quan`, `/`; bỏ bộ giải mã Basis đang tắt). `src/giao-dien/goi-offline.ts`: mỗi tệp một mục Cache API kèm `x-bam` -> tải đứt tiếp được, tạm dừng sau tệp hiện tại, tệp đổi nội dung (tên giữ nguyên) tự tải lại, dọn tệp băm cũ. Bộ đệm RIÊNG `ban-do-3d-goi` (sw.js làm mới `/data/*` mỗi lần mở trang, ghi đè mục bằng bản không `x-bam` -> trông như thiếu tệp; sw.js vẫn phục vụ được vì `caches.match` quét mọi bộ đệm) và sw.js không xoá bộ đệm gói khi đổi phiên bản; trang mất mạng thì bỏ qua tham số URL khi tìm bản lưu. Cài đặt -> Dữ liệu và riêng tư: gói (cỡ, số tệp, Tải / Tạm dừng / Xoá), `storage.estimate()` + `persist()`, chép / nạp gói qua thư mục thật (File System Access, chỉ hiện khi trình duyệt hỗ trợ - Q11); đã cài thì tự cập nhật nền 30 s sau khi vào trang khi bản phát hành đổi. Dữ liệu xã là MỘT bộ tệp nên hiện có đúng một gói "Lõi" (8 MB, đủ chơi); khung đã sẵn cho gói khu vực / chất lượng cao. NGHIỆM THU trên bản xem trước: tải gói 61/61 tệp -> ngắt mạng (Playwright `setOffline`) -> mở `/tham-quan?...` -> trò chơi chạy, mô hình nhân vật thật nạp từ gói. `dot-4-e3.test.ts` (5) + `tools/thu/dot4-e3.mjs` (4 ✓). CHƯA đo trên Safari iOS / Firefox thật (việc của người dùng, mục 5). |
| E4 | CHỜ NGƯỜI DÙNG | Zalo / Facebook cần khoá ứng dụng của người dùng (PHIẾU E4). |
| F1 | XONG 16/10 (DoF bổ sung cùng ngày) | `src/giao-dien/che-do-anh.ts` nạp TRỄ (nút "Chế độ ảnh" cạnh "Chụp ảnh" + phím P; "Chụp ảnh" bấm nhanh giữ nguyên): vòng lặp chính ĐÓNG BĂNG thế giới (đo: đồng hồ trò chơi đứng yên), ẩn giao diện (thuộc tính riêng `data-anh` - `data-nut` là của nút cảm ứng, bị ẩn trên máy tính), tuỳ chọn ẩn người / xe tự động; camera Quỹ đạo (OrbitControls) / Tự do (W A S D, Q E, Shift); tiêu cự 20-120 mm; phơi sáng bằng `brightness()` (renderer không bật tone mapping nên `toneMappingExposure` vô tác dụng); 6 bộ lọc màu (xem trước = CSS filter, ảnh xuất vẽ lại bằng `ctx.filter`); lưới 1/3; tỉ lệ khung gốc / 16:9 / 4:3 / 1:1 / 9:16 (mặt nạ + cắt khi xuất); ảnh 1x / 2x / 4x RENDER LẠI theo ô (`setViewOffset`), `heSoAnToan` hạ hệ số khi vượt MAX_TEXTURE_SIZE / 16,7 triệu điểm ảnh (iOS); PNG / JPEG / WebP, tải về hoặc vào Album; dải chữ "Núi Cấm - An Giang" (Q3). Đo: ảnh 1:1 gấp 2 từ khung 1200x700 = 1400x1400. `dot-4-f1.test.ts` (4) + `tools/thu/dot4-f1.mjs` (5 ✓). BỔ SUNG DoF: thanh "Khẩu độ (mờ hậu cảnh)" nạp TRỄ `EffectComposer` + `BokehPass` + `OutputPass` của three.js (không thêm thư viện), lấy nét vào nhân vật, áp cả xem trước lẫn dựng ảnh theo ô (vòng lặp chính gọi `cheDoAnh.veKhung()`); đo trên bản phát hành có CSP: độ sắc nét nền 6,04 -> 1,81, ảnh đúng cỡ (`dot4-f1.mjs dof` 3 ✓). Lần đầu chạy trên dev server Vite tự nạp lại trang khi tối ưu phụ thuộc mới - chạy lại là qua. Quay phim (F2) chưa áp DoF (giữ khung hình đủ nhanh khi ghi). |
| F2 | XONG 16/10 (ghi tệp cần đo trên trình duyệt thật) | Trước F2: giải toả ngân sách - từ điển tiếng Anh tách `src/loi/tu-dien-en.ts` nạp trễ (`napTuDien` trước khi dịch trang; đổi ngôn ngữ vốn nạp lại trang), giao diện thẻ Tài khoản / Dữ liệu sang `the-tai-khoan.ts` / `the-du-lieu.ts`: gói khởi động 297 -> 284 kB; bố cục tiếng Anh trên điện thoại 57 ✓. Quay phim `src/giao-dien/quay-phim.ts` nạp trễ (phím R, nút "Quay phim" trong chế độ ảnh): thế giới VẪN chạy, camera phim áp ngay trước `ve.render`; 5 đường camera (theo trò chơi, quỹ đạo 360, đẩy vào, cần cẩu, dolly qua điểm khoá Catmull-Rom - `camTai` thuần); MediaRecorder trên canvas (giao diện DOM không lọt vào phim) + âm thanh môi trường (`AmThanh.luongGhi` = MediaStreamDestination); ưu tiên MP4 / H.264 rồi WebM - KHÔNG thêm `mp4-muxer` (trình duyệt ghi MP4 sẵn, giữ 0 phụ thuộc mới); trần 30 s / 15 s (Thấp) tự dừng; ghi khúc 1 s xuống OPFS; tải về / Web Share / thư mục thật; phim rỗng thì báo rõ thay vì đưa tệp 0 byte. `dot-4-f2.test.ts` (5) + `tools/thu/dot4-f2.mjs` (5 ✓; dò môi trường: MediaRecorder của Chromium không đầu ghi 0 byte CẢ với canvas 2D -> bỏ qua có ghi chú phép đo dung lượng). CẦN NGƯỜI DÙNG: quay thử trên Chrome / Safari iPhone thật (mục 5). CHƯA: DoF (cả F1). |
| G2 | XONG 16/10 (phần trong mã) | `workers/api/src/gioi-han.ts` + migration `0006_gioi_han.sql`: đếm theo (khoá, phút) trong D1 bằng MỘT câu UPSERT ... RETURNING (không cần Durable Object), trần mỗi phút theo tuyến ghi (`/api/thiet-bi` 12 / IP, `/api/su-kien` 30 / thiết bị + 120 / IP, `/api/mua` 10 / thiết bị, `/api/tin-hieu` 10 / IP, đăng nhập Google 20 / IP), vượt -> 429 + Retry-After; khoá = IP ĐÃ BĂM (SHA-256 + khoá phiên) - không lưu IP thô (Q7); bộ đếm lỗi thì cho qua; cron dọn dòng cũ hơn 2 giờ. Pages chuyển thêm `cf-connecting-ip` cho nhóm tuyến Worker. Đo trên bản xem trước: lượt 12 của `POST /api/tin-hieu` trả 429. `dot-4-g2.test.ts` (5). KHÔNG làm: chống hotlink mô hình (mô hình là tài nguyên công khai, băng thông Pages miễn phí không giới hạn - không có chi phí để bảo vệ; kiểm Referer dễ chặn nhầm người dùng hợp lệ). VIỆC CỦA NGƯỜI DÙNG (tuỳ chọn): luật WAF / Rate Limiting của Cloudflare cho `3d.xanuicam.vn/api/*` trên dashboard (gói miễn phí có 1 luật rate limiting). Turnstile: gắn khi có tuyến góp ý / tố cáo (E4 / G3). |
| G3 | XONG 16/10 (phần không cần studio) | Vé phòng + mã tố cáo `workers/api/src/ve-phong.ts` (AES-GCM, khoá dẫn xuất từ `PHIEN_KHOA` dùng chung hai Worker; vé sống 10 phút, mã tố cáo 1 giờ, IV ngẫu nhiên - người chơi không đọc / so khớp được mã thiết bị). Worker phòng: có khoá thì BẮT BUỘC vé hợp lệ (không vé -> đóng 4003; đo thật trên bản xem trước), cùng thiết bị vào lại thì đóng kết nối cũ (4001), phát mã tố cáo mã hoá riêng cho từng người nhận. API `to-cao.ts` + migration `0007_to_cao.sql`: `GET /api/ve-phong` (thiết bị đang khoá: 403 + lý do), `POST /api/to-cao` (một người tố một người tối đa một lần / ngày, không tự tố; >= 3 người KHÁC NHAU trong 24 giờ -> tạm khoá 24 giờ `bi_khoa_den` + `ly_do_khoa`), `POST /api/khang-nghi` (>= 10 chữ, chỉ khi đang khoá); `/api/toi` trả trạng thái khoá; giới hạn tần suất cho hai tuyến mới. Trò chơi: xin vé trước khi vào phòng (bị khoá thì chơi một mình), thẻ Tài khoản liệt kê người cùng khu vực + lý do + nút Tố cáo, hiện lý do khoá + ô giải trình. Sửa kèm: so thời gian khoá ở `diem.ts` (chuỗi `datetime` SQLite vs ISO có chữ T -> trong cùng ngày coi như hết khoá). BẪY đo được: (1) cờ chống mở trùng dựa trên MỐC THỜI GIAN 5 s - máy chậm xin vé lâu hơn nên mở kết nối thứ hai, thấy chính mình trong danh sách -> đổi sang cờ `dangXinVe`; (2) `onclose` của kết nối CŨ (bị phòng thay) gán `ws = null` xoá mất kết nối mới -> chỉ dọn khi `ws === w`; (3) người chưa từng gửi vị trí không bao giờ quá hạn trong danh sách -> bỏ sau 30 s im lặng. XOAY `PHIEN_KHOA` (đặt cùng giá trị cho API + phòng; khoá cũ không đọc lại được): cookie thiết bị cũ mất hiệu lực, tự đăng ký lại (lúc xoay chỉ có 1 thiết bị thật, chưa có điểm). `dot-4-g3.test.ts` (6) + `tools/thu/dot4-g3.mjs` (4 ✓ trên bản xem trước) + `dot3-phase-5-16 nhieu` 6 ✓. CHỜ C3: trang giám sát trong studio (duyệt kháng nghị, gỡ / đặt khoá, xem tố cáo, nhật ký quản trị). IP: chưa hề lưu IP thô (chỉ băm cho giới hạn tần suất) nên mục "băm IP sau 30 ngày" không có dữ liệu để băm. |
| G4 | XONG 16/10 (phần làm được không cần SDK / thiết bị) | PWA: manifest thêm `id`, mô tả, `categories`, biểu tượng maskable (sinh từ biểu tượng 512, chừa vùng an toàn), ảnh chụp màn hình rộng, `start_url` = `/tham-quan` (bỏ chuyển hướng 308 mỗi lần mở); nút "Cài ứng dụng" bắt `beforeinstallprompt` (thẻ Dữ liệu và riêng tư), iPhone thì hướng dẫn "Thêm vào Màn hình chính". Kiểm bằng Chrome (CDP `Page.getInstallabilityErrors`): manifest 0 lỗi, chỉ còn "in-incognito" của ngữ cảnh thử. Bảng kiểm OWASP `docs/bao-mat-may-chu.md` (A01-A10, đối chiếu từng mục với mã). `README.md` (triển khai Worker, bí mật, migration bất biến), `HUONG_DAN.md` (nhân vật v2, nhắc giao thông, NPC, tài khoản / điểm / tố cáo, offline, chụp ảnh P, quay phim R). CHƯA (cần công cụ / thiết bị của người dùng): APK (TWA / Capacitor cần Android SDK), Tauri (cần Rust + thư viện hệ thống), trang tải bộ cài, đo trên thiết bị thật. |
| G1 | XONG 16/10 (làm TRƯỚC E3 / F - gói khởi động đã 297 / 300 kB) | esbuild `drop: ['console', 'debugger']` + `legalComments: 'none'` (chỉ khi build), không sourcemap, plugin phát `LICENSES.md` kèm bản build (ghi công không bị xoá khỏi phân phối; bổ sung meshoptimizer, gltf-transform), plugin bỏ chú thích HTML (`index.html` còn ghi chú nội bộ). `tools/kiem-tra/ve-sinh.mjs` trong `kiem-tra-phat-hanh`: 0 console / debugger / chú thích giữ lại / sourcemap / chú thích HTML-CSS / đường dẫn máy dev / chuỗi trông như bí mật + có LICENSES.md - ĐÃ CHẠY ĐỐI CHỨNG DƯƠNG (tệp bẩn bị bắt đủ 5 loại); mẫu khoá kiểu AWS / Google chỉ tính khi trong dấu nháy (khối WASM base64 của Rapier từng cho dương tính giả). Gói khởi động 297 -> 294 kB. Chống sao chép CÂN BẰNG (Q3): chặn menu chuột phải / kéo ảnh / chú thích chạm-giữ iOS trên khung chơi, ô nhập vẫn chọn / dán được; `navigator.webdriver` -> `POST /api/tin-hieu` CHỈ GHI NHẬN (migration `0005_tin_hieu.sql`, một dòng / thiết bị / loại / giờ, không khoá). KHÔNG làm rối mã (obfuscate): tăng cỡ gói (vỡ trần 300 kB) và tốn hiệu năng, trong khi nén + đổi tên biến đã đủ cho mức "cân bằng"; dò DevTools không làm (không tin cậy, dễ báo nhầm). Kiểm trên bản xem trước: dot2-phase-1 24 ✓, dot4-b4 modal 18 ✓, dot4-d6 5 ✓. ⚠️ Mọi phép thử Playwright trên bản phát hành sẽ ghi tín hiệu `webdriver` (đúng thiết kế) - dọn bằng `DELETE FROM tin_hieu` khi cần. |

## 7. Phiếu bàn giao

**TỔNG KẾT 16/10/2026 - TRẠNG THÁI SAU KHI CHẠY HẾT CÁC PHASE LÀM ĐƯỢC** - Đã xong (lên production `3d.xanuicam.vn`): A1-A8, R1-R5, B1-B5, C1-C2, D1-D6 (D5 phần không cần đăng nhập), E1 (khách; Google chờ khoá), E2, E3, F1 (gồm DoF), F2, G1, G2, G3 (trừ trang studio), G4 (trừ APK / Tauri). CÒN MỞ, ĐỀU CHỜ NGƯỜI DÙNG: C3 (tên miền studio + DNS + Cloudflare Access + chạy script đọc CSDL ubnd bằng `!`) -> rồi C4 (cắt khỏi ubnd sau >= 7 ngày studio ổn, PR ở repo ubnd) + trang giám sát G3 + quy trình duyệt nội dung D5 + tuyến ghi gói thế giới D2; E1 Google (OAuth client); E4 Zalo / Facebook (khoá ứng dụng + trang chính sách); người thẩm định pháp lý (D5 / D6 trích luật); đo trên thiết bị thật (Safari iOS, Firefox, quay phim); APK / Tauri (SDK). CÒN MỞ, LÀM ĐƯỢC KHI CẦN: DoF khi quay phim, gói offline theo khu vực (khi dữ liệu chia ô), mở rộng lược đồ thế giới v2 (gờ giảm tốc, biển báo, hồ / suối vẽ tay).

**PHIẾU G4 (ĐÃ XONG phần làm được)** - Việc: PWA hoàn chỉnh (manifest đủ biểu tượng / `display` / `start_url` / `screenshots`, nút "Cài ứng dụng" bắt `beforeinstallprompt`, offline đã có từ E3); bảng kiểm OWASP cho Worker (ghi vào `docs/`): xác thực / phiên, CSRF, giới hạn tần suất, kiểm đầu vào, lộ thông tin lỗi, tiêu đề bảo mật, phụ thuộc; cập nhật `README.md`, `HUONG_DAN.md`, `LICENSES.md`. APK (TWA tải thẳng / Capacitor) + Tauri: cần công cụ dựng (Android SDK, Rust) - dựng được ở máy có SDK; trang tải bộ cài khi có bản dựng. Đo trên thiết bị thật là việc của người dùng.

**PHIẾU G3 (ĐÃ XONG phần không cần studio)** - Việc: giám sát + kiểm duyệt. PHẦN LÀM ĐƯỢC NGAY: người chơi tố cáo người khác trong phòng chơi nhiều người (lý do chọn sẵn) -> `POST /api/to-cao` (giới hạn tần suất G2, Turnstile khi có khoá); bảng `to_cao` + tự gắn cờ / tạm khoá theo ngưỡng cấu hình (>= 3 người khác nhau trong 24 giờ, spam câu mẫu, tên vi phạm) -> `thiet_bi.bi_khoa_den` / `tai_khoan.bi_khoa_den` (cột đã có từ 0003); người chơi thấy lý do + nút kháng nghị; phòng chơi (`workers/phong`) từ chối thiết bị đang bị khoá; cron băm IP sau 30 ngày (hiện chưa lưu IP thô nào - chỉ băm cho giới hạn tần suất). PHẦN CHỜ C3: trang giám sát trong studio (tài khoản, thiết bị, lịch sử phiên, tố cáo, thao tác chặn / tạm khoá / yêu cầu giải trình, nhật ký quản trị).

**PHIẾU G2 (ĐÃ XONG phần trong mã)** - Việc: giới hạn tần suất trong Worker theo thiết bị + IP cho các tuyến GHI (`/api/thiet-bi`, `/api/su-kien`, `/api/mua`, `/api/tin-hieu`) - dùng Durable Object đếm (đã có tiền lệ `workers/phong`, gói miễn phí) hoặc bảng D1 đếm theo phút; luật WAF / Rate Limiting của Cloudflare (gói miễn phí có giới hạn số luật - CẦN người dùng bật trên dashboard nếu muốn); chống hotlink mô hình (`_headers` / kiểm Referer ở Pages Function nếu cần); Turnstile cho góp ý / tố cáo khi có (E4 / G3). Tiêu đề bảo mật của studio chặt hơn trò chơi (khi có Pages project studio - C3).

**PHIẾU F2 (ĐÃ XONG trừ DoF)** - Việc: chế độ quay phim - dùng lại khung của chế độ ảnh (đóng băng / camera / bộ lọc) nhưng THẾ GIỚI CHẠY; flycam quỹ đạo 360 độ, đường dolly bằng điểm khoá (CatmullRom), mẫu chuyển động (đẩy vào, vòng quanh, cần cẩu); ghi bằng WebCodecs + `mp4-muxer` (H.264 - phát được trên iPhone; kiểm giấy phép thư viện trước khi thêm, ghi vào LICENSES.md), lùi về MediaRecorder; trần 30 s (Cao / Vừa) / 15 s (Thấp), tự dừng; ghi theo khúc xuống OPFS; trộn âm thanh trò chơi (WebAudio MediaStreamDestination); lưu: tải về / Web Share (iOS "Lưu vào Ảnh") / thư mục thật; thư viện gộp Album. Kèm phần còn thiếu của F1: DoF. Không có gì tải lên máy chủ.

**PHIẾU F1 (ĐÃ XONG trừ DoF)** - Việc: chế độ chụp ảnh - camera tự do / quỹ đạo / bám theo (dùng lại chống xuyên tường), tiêu cự 20-120 mm, khẩu độ (DoF), phơi sáng, bộ lọc màu, khung 1/3, tỉ lệ khung; ẩn HUD / NPC, đóng băng thế giới; xuất PNG / JPEG / WebP; ảnh 2x / 4x RENDER LẠI theo ô (`camera.setViewOffset`), tự hạ khi vượt `MAX_TEXTURE_SIZE` / giới hạn canvas iOS; watermark "Núi Cấm - An Giang" (Q3). Hậu kỳ nạp lười - KHÔNG vào gói khởi động (đang 294-297 / 300 kB). Nút "Chụp ảnh" hiện có (Album) - mở rộng từ đó.

**PHIẾU E4 (CHỜ NGƯỜI DÙNG)** - Zalo: tạo ứng dụng tại developers.zalo.me (Đăng nhập với Zalo, PKCE), URI chuyển hướng `https://3d.xanuicam.vn/api/dang-nhap/zalo/ve`; Facebook: developers.facebook.com (Facebook Login, chỉ `public_profile`), cần URL chính sách riêng tư + URL xoá dữ liệu (sẽ dựng cùng E4). Đặt `ZALO_APP_ID` / `ZALO_APP_SECRET` / `FB_APP_ID` / `FB_APP_SECRET` bằng `npx wrangler secret put` ở `workers/api`.

**PHIẾU E3 (ĐÃ XONG)** - Việc: offline v2 - manifest có hash cho MỌI tệp (dữ liệu, mô hình, mã), Pack Manager: gói Lõi (đủ chơi một vòng) / Khu vực / Chất lượng cao; trang "Dữ liệu offline" (dung lượng từng gói, tải / xoá / cập nhật, tạm dừng / tiếp tục - Cache API theo từng tệp nên tải đứt tiếp tục được); `navigator.storage.persist()` + `estimate()`; cập nhật nền, áp dụng khi người chơi về menu; File System Access (chọn thư mục thật) chỉ trên Chrome / Edge máy tính (Q11). Hiện có `sw.js` (R2/R3) - mở rộng từ đó.

**PHIẾU E2 (ĐÃ XONG)** - Việc: sổ cái điểm CHỈ-THÊM trong D1 (migration 0004: `so_cai` - sự kiện có `event_id` duy nhất, loại điểm thưởng / ý thức giao thông / XP, thiết bị, tài khoản), Worker `POST /api/su-kien` nhận lô sự kiện từ Outbox (IndexedDB) - gửi lại không cộng trùng (UNIQUE event_id), CHẤM LẠI câu hỏi từ bản gốc (gói nội dung lưu ở D1 kèm đáp án), trần theo ngày + theo quãng đường thật; xếp hạng chỉ điểm đã xác minh; cửa hàng vật phẩm trong game (chỉ đổi khi online). Danh tính đã có (cookie thiết bị E1).

**PHIẾU E1 (ĐÃ XONG phần khách; Google chờ người dùng)** - OAuth client Google: Google Cloud Console -> APIs & Services -> Credentials -> OAuth client ID (Web), Authorized redirect URI `https://3d.xanuicam.vn/api/dang-nhap/google/ve`, màn đồng ý chỉ `openid profile`; rồi ở `workers/api`: `npx wrangler secret put GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` (nút đăng nhập tự bật). (Nội dung cũ:): danh tính khách (mã thiết bị ngẫu nhiên + tên thiết bị, Q7) + phiên trên Worker làm được ngay; đăng nhập Google CẦN người dùng tạo OAuth client (Google Cloud Console, loại Web, URI chuyển hướng `https://3d.xanuicam.vn/api/dang-nhap/google/ve`, chỉ xin `openid profile`) rồi đặt `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` bằng `npx wrangler secret put` ở `workers/api`. Trong lúc chờ: làm E3 (offline v2), F1 / F2 (chụp ảnh, quay phim), G1 (vệ sinh bản build) - không phụ thuộc người dùng.

**PHIẾU D6 (ĐÃ XONG)** - Việc: bộ phát hiện vi phạm THUẦN (`src/loi/vi-pham.ts`, chạy 10 lần/giây trong trò chơi): leo vỉa hè (điểm trong dải hè từ `taoChiMucDuong` - `ngoai` vs `rong`; ngoại lệ lối vào nhà / vạch qua đường; lọc trễ >= 1,5 s), quá tốc độ theo đoạn (`tocDo` của đường từ gói thế giới, mặc định theo cấp đường), đi ngược chiều (đường `motChieu`). Thẻ nhắc CHỈ hiện trích luật khi gói nội dung có văn bản ĐÃ THẨM ĐỊNH, còn không thì câu nhắc chung "làm thế nào cho đúng" (không bịa trích dẫn); nút "Báo thông báo sai" (ghi cục bộ, E2 gửi lên); chế độ "chỉ nhắc nhở" mặc định; tới gần NPC -> hội thoại -> trắc nghiệm offline chấm bằng `chamTam`. Nghiệm thu: bộ kịch bản tổng hợp (đường thẳng, rẽ, lối vào nhà, qua đường, dừng đỗ) tỉ lệ báo nhầm < 2%.

**PHIẾU D5 (ĐÃ XONG phần không cần đăng nhập)** - Việc: Content Studio phần làm được KHÔNG cần máy chủ có đăng nhập: lược đồ + bộ kiểm thuần cho NPC (vai, vị trí, lời thoại theo lượt / cây hội thoại), ngân hàng câu hỏi (chủ đề ANTT / TTATGT / địa phương, độ khó, giải thích, nhập / xuất CSV báo ĐÚNG DÒNG lỗi), thư viện luật có phiên bản (số hiệu, điều / khoản, hiệu lực từ / đến, nguồn); trạng thái Soạn -> Duyệt -> Thẩm định pháp lý -> Xuất bản -> Rollback với luật "người soạn không tự duyệt" + "câu gắn luật hết hiệu lực không xuất bản được" + "gắn luật BẮT BUỘC qua thẩm định" (Q6) viết thành hàm thuần có phép thử; màn soạn trong studio (lưu nháp máy). Gói nội dung JSON + `answerHash` (băm đáp án, máy khách không thấy đáp án thô). Phần CẦN người dùng: chỉ định người thẩm định pháp lý (mục 5) + C3 cho tuyến ghi.

**PHIẾU D4 (ĐÃ XONG)** - Việc: vùng kiểu ruộng lúa / vườn cây / hàng rào / khu dân cư / bãi đỗ có HIỆU ỨNG trong trò chơi (ruộng: lớp lúa instanced trong đa giác; vườn: cây xoài / dừa rải đều; hàng rào: cọc dọc viền; khu dân cư: nhà mẫu theo lưới tránh đường; bãi đỗ: mặt bê tông) - toàn bộ sinh TẤT ĐỊNH từ đa giác (seed = mã vùng). `tools/studio-cli` (Node, không cần máy chủ): đọc nháp JSON, nhận đề xuất JSON của agent (thao tác `them` / `vung`), kiểm lược đồ (`diTruPatch`) + ngân sách tam giác (manifest) + không đè đường (`taoChiMucDuong`) / nhà, xuất bản nháp mới + báo khác biệt; studio có ô "Nhập đề xuất" xem trước rồi Áp dụng / Bác.

**PHIẾU D3 (ĐÃ XONG phần lõi)** - Việc: thuộc tính đường trong studio (chọn đường = đoạn gần điểm bấm nhất; form tên / mặt / rộng / tốc độ tối đa / một chiều -> thao tác `sua-duong` đã có trong lược đồ; trò chơi đọc `tocDo` cho D6), bút địa hình (thao tác `do-cao` đã có trong lược đồ: trò chơi áp vào `DiaHinh` TRƯỚC khi dựng lưới đất + Rapier), vùng cấm đi vào (thao tác `vung` kiểu `khu-cam` -> Rapier dựng tường). Gờ giảm tốc / biển báo / hồ suối / vách đá: mở rộng lược đồ bằng phiên bản 2 + `diTruPatch`.

**PHIẾU D2 (ĐÃ XONG)** - Việc: khung nhìn studio (`studio.html` = lối vào Vite thứ hai, dùng chung `src/the-gioi`), chọn / kéo / xoay / co giãn (TransformControls), bám mặt đất, thư viện mô hình từ `public/models/manifest.json`, Command + hoàn tác / làm lại, tự lưu nháp (IndexedDB / localStorage), xuất `WorldPatch` qua `diTruPatch` (kiểm trước khi lưu), "Chơi thử" = mở game với gói nháp. ⛔ CHƯA được phát hành studio công khai trước C3 (Cloudflare Access) - chỉ chạy ở máy dev / bản xem trước không có quyền ghi; tuyến GHI gói thế giới lên D1 chỉ mở sau C3.

**PHIẾU C3 (mở 16/10/2026 sau C2) - CHỜ NGƯỜI DÙNG**: cần (1) tên miền con studio (đề xuất `studio3d.xanuicam.vn`) + bản ghi DNS, (2) ứng dụng Cloudflare Access (Zero Trust, gói miễn phí tới 50 người) bảo vệ tên miền đó + danh sách email được vào, (3) chạy bằng `!` script đọc CSDL ubnd cho địa danh ĐANG ẨN + toàn bộ danh bạ (agent không đăng nhập production được). Khi có: Pages project `ubnd-3d-studio`, Worker kiểm `Cf-Access-Jwt-Assertion` bằng khoá công khai của Access (`https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`) rồi kiểm vai trò trong D1 (bảng mới - migration 0002), chuyển các màn của `quantri./cms/map-3d`, lúc chuyển giao đặt `cau_hinh.dong_bo_tu_ubnd = '0'` để cron C2 thôi ghi đè. Trong lúc chờ: làm tiếp đợt D (không phụ thuộc C3 - World Editor chạy trên dữ liệu cục bộ trước).

**PHIẾU C2 (ĐÃ XONG)** - ĐỔI CÁCH LÀM so với mục 4 (lý do: chép MỘT lần bây giờ thì D1 lệch dần, vì cán bộ vẫn sửa ở `quantri./cms/map-3d` tới khi studio C3 thay; và tuyến công khai cũ đã trả ĐÚNG bản chiếu công khai cần chép - SĐT / danh bạ lọc sẵn ở SQL phía ubnd): Worker thêm `scheduled` (cron, miễn phí) kéo `api.xanuicam.vn/api/ban-do-3d/public?kem=don-vi` mỗi 15 phút, ghi D1 trong MỘT lô (xoá + chèn), chỉ khi `cau_hinh.dong_bo_tu_ubnd` khác `'0'` (studio C3 đặt `'0'` lúc chuyển giao) và chỉ khi phản hồi hợp lệ + không rỗng (không bao giờ xoá trắng D1 vì máy chủ cũ hỏng). Ghi một dòng nhật ký mỗi lượt có thay đổi. Phần script đọc CSDL ubnd (địa danh ĐANG ẨN + toàn bộ danh bạ cho studio) dời sang C3 - lúc đó mới cần, và cần người dùng chạy bằng `!`.

**PHIẾU C1 (ĐÃ XONG)** - Việc: phase C1 mục 4 (`workers/api`: router nhỏ, D1 lược đồ v1 - địa danh, đơn vị 3D, cấu hình, nhật ký; migration D1 đánh số BẤT BIẾN; tuyến công khai thay `GET /api/ban-do-3d/public` với CÙNG hình dạng phản hồi `?kem=don-vi`; `functions/api/[[path]].js` gọi Worker qua service binding, lùi về `api.xanuicam.vn` khi D1 chưa có dữ liệu (C2 chưa chạy) - KHÔNG được làm trống địa danh; game giữ lối lùi `poi.json`). Mẫu cấu hình Worker: `workers/phong/wrangler.toml`. Gói miễn phí: D1 5 GB / 5 triệu lượt đọc ngày. ⚠️ Gói khởi động đã 293 / 300 kB gzip sau B4 (modal v2 nằm trong `main.ts`): mã mới của trò chơi nên nạp trễ (`import()`), đừng nhồi vào gói khởi động.

**PHIẾU B5 (ĐÃ XONG)** - Việc: phase B5 mục 4 (NPC sinh từ SEED bằng cùng hệ thống hồ sơ v2 - có thể dùng `ngauNhienNv` với bộ sinh số tất định thay `Math.random`; ngân sách tam giác / nhân vật theo mức đồ hoạ: Thấp <= 15k, Vừa <= 25k, Cao <= 40k; kiểm 1.000 hồ sơ ngẫu nhiên không lỗi tải / không xuyên áo rõ; dung lượng gzip không phình quá 30% so với trước đợt B - mốc trước B1: bản phát hành nữ 1,90 MB). Đám đông hiện ở `src/the-gioi/dam-dong*.ts` (mô hình thật cho người gần, `tools/thu/phase-5.mjs` đo ngân sách). Móc kiểm có sẵn: `__nvHoSo`, `__nhinMat`, `__chieuDau`, `nhom.userData.vuaMu`.

**PHIẾU B4 (ĐÃ XONG)** - Việc: phase B4 mục 4 (mũ / nón ôm đầu co theo kiểu tóc - khoá hình "ép tóc" dưới mũ; modal "Nhân vật của bạn" v2: khung xem 3D, thẻ Cơ bản / Thân / Mặt / Biểu cảm / Tóc / Trang phục / Lưu, hoàn tác / làm lại, ngẫu nhiên có khoá từng vùng, 5 ô lưu, ô mã chia sẻ `maChiaSe` / `docMaChiaSe`, chọn slot + hoa văn + thanh trượt mặt). KÈM phần dời từ B3: tóc tách theo giới 6-8 kiểu / giới (tài sản tóc CC0 của MPFB; tệp đang 2,06 MB / trần 2,2 MB - nâng trần phải có lý do + đo gzip). Hồ sơ v2: `src/loi/nhan-vat-v2.ts`; lưới slot: `src/loi/nhan-vat-that.ts`; màu / hoa văn: `src/the-gioi/mo-hinh.ts`.

**PHIẾU B3 (ĐÃ XONG)** - Việc: phase B3 mục 4 (dựng lưới áo / quần / giày dép tách slot TỪ LƯỚI THÂN như cách dựng quần áo hiện có trong `tools/blender/nhan-vat.py`, tên lưới là hợp đồng mới `ao-<kieu>`, `quan-<kieu>`, `giay-<kieu>`; hoa văn bằng shader chung theo UV / toạ độ; `luoiHien` đọc slot v2 khi khác `theo-bo`). Hồ sơ v2 đã sẵn (`nhan-vat-v2.ts`). Tệp thô nay ~3,5 MB, phát hành ~1,9 MB - trần phát hành 2,2 MB (`dot-2-phase-4.test.ts`): lưới mới phải gọn.

**PHIẾU B1 (ĐÃ XONG)** - Việc: phase B1 mục 4 (`CharacterProfile v2` + di trú từ hồ sơ đang lưu, danh mục slot áo / quần / toàn thân / giày dép / mũ, xung đột slot, mã chia sẻ). Hồ sơ hiện tại: `src/loi/nhan-vat.ts` (`CauHinhNhanVat`, `chuanHoa`, `docNhanVat`, `luuNhanVat`); lưới theo tên ở `src/loi/nhan-vat-that.ts` (`luoiHien`). Tài nguyên mới đi qua `npm run mo-hinh` -> `tai-nguyen-goc/` -> `npm run tai-nguyen`.

**PHIẾU R5 (ĐÃ XONG)** - Việc: phase R5 mục 4 (ngân sách tài nguyên trong `npm run kiem-tra-phat-hanh`: .glb <= 5 MB, gói khởi động không chứa dữ liệu, lượt vẽ, đo rò rỉ; README Blender: quy ước xuất; sw.js precache theo manifest đã có nền ở R2+R3). Cache headers + MIME đã xong ở R2+R3 (đo: `model/gltf-binary`, immutable / no-cache đúng).

**PHIẾU R4 (ĐÃ XONG)** - Việc: phase R4 mục 4 (`QuanLyO` chung cho lớp chia ô: tải trong R_tai / huỷ ngoài R_huy, tải trước theo hướng đi, AbortController, giới hạn việc dựng mỗi khung; rà vòng đời các lớp `the-gioi` dựng lại theo ô: cây gần, cỏ, đám đông, khu dân cư). Đo bằng `SO_VONG=8 node tools/thu/do-ro-ri.mjs` (gốc sau R1: geometries 179 -> 183, textures 28 -> 31). `huyDoiTuong` ở `src/tai-nguyen/quan-ly.ts` dùng lại được.

**PHIẾU R2+R3 (ĐÃ XONG)** - Gộp R2 + R3 vào MỘT lần phát hành (tệp nén Meshopt / KTX2 cần bộ nạp mới ngay): (1) chuyển bản thô sang `tai-nguyen-goc/models/` (Blender `npm run mo-hinh` ghi vào đó), `npm run tai-nguyen` sinh `public/models/<id>.<hash>.glb` + `manifest.json`; (2) `src/tai-nguyen/` AssetManager: MỘT GLTFLoader + MeshoptDecoder + KTX2Loader (transcoder `three/examples/jsm/libs/basis/` chép vào `public/basis/`), đọc manifest, hàng đợi 6, gộp trùng, đếm tham chiếu, thử lại, `compileAsync`; thay `mo-hinh.ts` + `mo-hinh-xe.ts` + `__KICH_THUOC__` (vite.config) + `sw.js`; (3) phép thử đọc `.glb` (dot-13-10, dot-2-phase-4...) chuyển sang đọc bản THÔ `tai-nguyen-goc/models/` (bản nén Meshopt không đọc được bằng JSON thường). Kiểm ảnh chụp nhân vật / xe trước-sau.

**PHIẾU R1 (ĐÃ XONG)** - Việc: phase R1 mục 4 (kiểm toán tài nguyên + số liệu gốc: bảng tệp thô / gzip / tam giác / kênh hoạt ảnh, phân tích gói JS, chỗ tạo hình học / vật liệu / texture thiếu `dispose`, bài đo vào/ra 20 lần `tools/thu/do-ro-ri.mjs`) -> `docs/kiem-toan-tai-nguyen.md`. Móc đo đã có: `window.__ve` (renderer, `info.memory`), `__den`, `__canh`.

**PHIẾU A8 (ĐÃ XONG)** - Việc: phase A8 mục 4 (gió mạnh dần theo độ cao người chơi + tiếng gió rít; cây CAO lắc mạnh hơn; trụ sở UBND / văn phòng ấp / công an / Ban CHQS màu XÁM hiện đại; vỉa hè gạch hoa văn CAM). Bắt đầu: `datGio` + `ganGio` ở `src/the-gioi/gio-nuoc.ts` (biên độ theo chiều cao hình), âm thanh gió ở `src/am-thanh.ts` / `am-thanh-2.ts`, mẫu công trình `tools/blender/cong-trinh.py`, vật liệu vỉa hè trong `src/loi/hinh-duong.ts` (`MAU`) + `the-gioi/duong-nha.ts`. Sau A8: sửa README mục 13.1 ("Không ra ngoài ranh giới" -> "tối đa 100 m ngoài ranh") rồi sang đợt R.

**PHIẾU A7 (ĐÃ XONG)** - Việc: phase A7 mục 4 (mưa: tia nước theo bề mặt, mặt đường ướt, vũng nước chỗ trũng, nước bắn dưới chân / bánh xe; kiểu thời tiết mới "Nắng gắt" + mồ hôi + 3 cử chỉ mệt). Bắt đầu: `src/the-gioi/thoi-tiet.ts` (mưa hiện có), `NHAN_THOI_TIET` + `gioTheoThoiTiet`, hoạt ảnh ở `tools/blender/nhan-vat.py` (`HOAT_ANH_DOT_3`) và hợp đồng tên ở `src/loi/nhan-vat-that.ts`.

**PHIẾU A6 (ĐÃ XONG)** - Việc: phase A6 mục 4. ĐÃ VIẾT SẴN (chưa nối): `kcToiRanh`, `vungRanh`, `trongVungChoi`, `VUOT_RANH = 100` cuối `src/loi/ranh-gioi.ts`. Còn: thay chặn `trongXa` ở main.ts (đẩy ngược ~1455, bay ~1332, dù ~1432, ghiViTri, Đi tới toạ độ, bấm bản đồ lớn) bằng vùng chơi; thông báo hai bậc + viền đỏ; `tools/geo/dung-duong-nha.mjs` giữ đường trong dải 500 m quanh xã (hộp Overpass nới ~0,005 độ, cắt theo khoảng cách thay vì `trongXa`).

**PHIẾU A5 (ĐÃ XONG)** - Việc: phase A5 mục 4 (đèn cos/pha phím L có bóng, đèn phanh, cảm ứng: nút trên khi lái = Đèn, gọi xe chạy tới rồi lên xe, chân chống khi đứng, lùi xe chống hai chân + quay đầu, góc nhìn thứ nhất thấy tay lái + đồng hồ tốc độ). Đã đọc: `the-gioi/den-xe.ts` (MỘT SpotLight `taoDenChieu`, `ganDenXe` theo hộp bao), main.ts ~1470-1490 (`tuTheNgoi.chan` là đích IK bàn chân - đặt xuống đất khi đứng), `mo-hinh.ts` capNhat ~198-245 (chưa có xoay đầu - thêm `ngoi.quayDau`), `nutNguCanh` (đổi `chay-nhanh` -> đèn khi lái).

**PHIẾU A4 (ĐÃ XONG)** - Việc: phase A4 mục 4 (bay nằm ngang thấy lưng, camera 360, chong chóng, Thả dù bung từ lưng + tay nắm, dù ram-air thật, ba loại dù, "Tham quan" -> "Đáp đất ngay" khi đang dù trên PC). Đã có từ A2: nút cảm ứng Thả dù / Đáp đất ngay, `Du.nhanh`. Bắt đầu: `src/the-gioi/du.ts` (tán vòm cũ), `src/main.ts` ~1527-1590 (tư thế `treo-du`, camera khi bay), `nvThat.soDo()` cho vị trí tay. Hoạt ảnh tư thế bay nằm ngang: thêm vào `tools/blender/nhan-vat.py` (`HOAT_ANH_DOT_3`) hoặc xoay cả thân bằng mã + dùng dáng bơi.

**PHIẾU A3 (ĐÃ XONG)** - Việc: phase A3 mục 4 (toạ độ dưới bản đồ nhỏ, giờ trò chơi, chụm kéo bản đồ lớn, nút tham quan nổi bật). Bắt đầu: `src/ban-do-nho.ts`, bản đồ lớn ở `src/main.ts` (tìm `kepKhung`, `bd-phong-to`), `tools/geo/reproject.mjs` để viết hàm ngược trong `src/loi/toa-do.ts`. Bẫy: bản đồ lớn trong hộp thoại xoay 90 độ khi cầm dọc - mọi độ dời con trỏ qua `doiTruc`.

**PHIẾU A2 (ĐÃ XONG)** - Việc: phase A2 mục 4. ĐÃ SOẠN SẴN (chưa nối, chưa commit ở nhánh dot4-a1): `src/loi/bo-tri-nut.ts` (lõi thuần), `src/giao-dien/chinh-nut.ts` (màn chỉnh kéo thả), `src/loi/__tests__/dot-4-a2.test.ts`. Còn: HTML thẻ Nút cảm ứng (`mo-chinh-nut`, `khoi-phuc-nut`, `minh-hoa-nut`), ô `lam-gon` + nút `gon-trai` / `gon-phai`, CSS cụm `.ban-lai-trai/.ban-lai-phai` thành khối + `#ban-lai { inset: 0 }`, nối `nutNguCanh` vào vòng lặp (thay đoạn đổi nhãn nút Chạy ở main.ts ~1539), hành động Thả dù / Đáp đất ngay (thêm cờ nhanh cho `Du`).

**PHIẾU A1 (ĐÃ XONG)** - Việc: phase A1 ở mục 4. Bắt đầu từ `src/dieu-khien.ts` (bảng `phim`, dòng ~63-73)
và `src/loi/nhan-vat.ts` (`NHAN_DANG`), bản dịch `src/loi/ngon-ngu.ts` dòng ~75; hộp Cài đặt hiện chia 5 nhóm ở `tham-quan.html` +
`src/main.ts`. Bẫy đã biết: (a) mọi phím chữ đều bị bộ gõ chặn, không riêng WASD; (b) chưa tái hiện được Unikey trên máy dev (Linux/WSL) -
phải dựng chuỗi sự kiện giả trong phép thử và xin người dùng thử máy thật; (c) đổi bố cục hộp thoại phải giữ cơ chế cuộn khi màn quay 90 độ
(`giao-dien/cuon-xoay.ts`, bẫy đợt 3 Phase 1); (d) phím còn trống cho phase sau: I, J, K, L (dành cho đèn ở A5), N, O, P, R, U, Y, Z.
