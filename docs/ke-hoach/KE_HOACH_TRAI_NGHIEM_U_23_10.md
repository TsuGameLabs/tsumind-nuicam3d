# Kế hoạch TRẢI NGHIỆM NGƯỜI CHƠI (mã U) - yêu cầu người dùng 23/10/2026

> Trạng thái: ĐÃ CHỐT 23/10/2026 (hai lượt hỏi, mục 2). Người dùng UỶ QUYỀN agent tự làm (commit / push / deploy; merge PR: auto mode
> chặn -> mở PR, người dùng merge). Tiêu chí 0 ĐỒNG. CHÈN VÀO thứ tự chung của `KE_HOACH_BAO_MAT_GIAM_SAT_STUDIO_23_10.md` mục 3:
> B1 -> **U1 -> U2 -> U3 -> U4 -> U5** -> B2 -> B3 -> Q1 -> ... (các phase kia GIỮ NGUYÊN nội dung, chỉ lùi lại).

## 0. Cách làm việc (giống kế hoạch B mục 0)
- MỖI PHASE MỘT PHIÊN. Đầu phiên: `AGENTS_KICKOFF.md` mục 2 -> tệp này mục 0-3 + ĐÚNG dòng phase ở mục 4 (không nạp cả kế hoạch B / G).
- ĐIỀU KIỆN ĐẦU U1: PR #4 (B1) đã merge + đã phát hành Worker / Pages / studio theo phiếu HG3D-1023-041731. Chưa merge thì U1 làm trên
  nhánh tách từ `b1-thuy-van` và mở PR với base `b1-thuy-van` (PR xếp chồng), ghi rõ trong PR.
- Cuối phase: `npm run kiem-tra-phat-hanh` xanh + bài thử của phase (`tools/thu/dot-u<N>.mjs`) -> nhánh + PR (người dùng merge) ->
  phát hành main -> đo bản phục vụ bằng tệp / chuỗi CHỈ có ở bản mới -> ghi mục 6 -> `./agents.sh log` -> tắt tiến trình nền CỦA PHIÊN
  (`fuser -k 3010/tcp`, Chromium theo PID) -> unlock -> PHIẾU BÀN GIAO phase kế -> ĐÓNG PHIÊN.
- Tiết kiệm: giữa chừng chỉ `type-check` + `vitest <tệp>`; MỘT lượt `kiem-tra-phat-hanh` cuối phase; U1-U5 KHÔNG đổi bộ nạp / worker /
  wasm / CSP nên KHÔNG cần bản xem trước Pages (trừ U2 nếu sửa `_headers`). Không phase nào đụng Worker (U1 chỉ GỌI tuyến B1 sẵn có).
- Logic mới: hàm THUẦN `src/loi/` + vitest; lớp three.js chỉ dựng hình; không cấp phát trong vòng lặp khung hình. `src/main.ts` lớn:
  grep trước, đọc theo đoạn. Gói khởi động <= 300 kB gzip (U1 thêm vào gói đầu nên phải nhỏ - đo `ngan-sach.mjs`).
- SemVer: mỗi phase tăng MINOR (`package.json`). Gạch nối CHỈ ASCII.

## 1. Yêu cầu (23/10, rút gọn)
1. **Màn tải** `/tham-quan` ("Đang tải tài nguyên / địa hình xã Núi Cấm"): khối tiến độ NHỎ GỌN, sạch, trẻ trung; căn giữa, đặt CAO hơn
   tâm một chút. Thuỷ vân "BẢN THỬ KỸ THUẬT" + phiên bản + trình duyệt / HĐH + thông tin thiết bị NGAY trên màn tải (chống chụp / quay).
2. **NPC mượt**: mọi nhân vật / phương tiện NPC; lỗi chính: xe tự động gặp vật cản / người chơi đứng chắn -> nhảy khung, giật, quay
   góc cạnh.
3. **Bay tự do có hoạt cảnh**: lấy chong chóng từ túi -> lắp ráp trước mặt -> gắn lên đầu -> bay lên 1 m; camera bay một vòng quanh nhân
   vật trong lúc lắp. Đang góc nhìn thứ nhất thì tạm chuyển thứ ba để bay vòng rồi trở lại thứ nhất.
4. **Lỗi góc nhìn (PC)**: góc thứ ba, giữ chuột trái kéo camera ra sau / trước nhân vật, rồi bấm Góc nhìn thứ nhất hoặc Bay tự do ->
   hướng nhìn bị bật về sau lưng nhân vật. Phải giữ ĐÚNG hướng camera đang nhìn (chốt mục 2).
5. **Đang trên xe bấm Bay tự do** -> thông báo yêu cầu chuyển sang Đi bộ trước (không tự xuống xe).
6. **"Báo cảnh báo sai" -> "Góp ý cảnh báo sai"** ở mọi nơi; nút Hủy / Gửi kích thước + kiểu hiện đại.
7. **Favicon** = ảnh vệ tinh trong ranh giới xã, sắc nét mọi thiết bị / nền tảng.
8. **Tên thống nhất "Núi Cấm 3D"** + ảnh xem trước link (Zalo / Messenger / Telegram / Facebook...): ảnh vệ tinh xã + chữ "Núi Cấm" cách
   điệu + "3D" khác màu / kiểu.

### 1.1 Hiện trạng đã rà (23/10)
- Màn tải: `#tai` (`tham-quan.html:449`, CSS `src/tham-quan.css:92-104`, `.tai-ten` = "Núi Cấm 3D"), `manTai` trong `src/main.ts`.
  Thuỷ vân B1 (`src/giao-dien/thuy-van.ts`, lõi `src/loi/thuy-van.ts`) chỉ nạp 1,2 giây SAU `manTai.xong()` (`src/main.ts:3479`) ->
  màn tải chưa có thuỷ vân. `#nhan-thu` (BẢN THỬ KỸ THUẬT + `#nhan-ban`) là nhãn góc trong trò chơi.
- Camera: `dk.xoay` = góc camera quanh nhân vật (thứ ba) / hướng nhìn (thứ nhất, bay); hướng thân = `nv.rotation.y`. Thứ nhất + đi bộ:
  CHỈ hình `nvThat.nhom` quay theo `dk.xoay` (`src/main.ts:2831`), `nv.rotation.y` KHÔNG đổi khi đứng yên (`huongNv` dòng 2572 trả
  `nv.rotation.y`). Bay: `nvThat.nhom.rotation` = `dk.xoay` (dòng 2822). `batBay` ép `dk.ngang90 >= 0.45` (dòng 1701) và
  `batChuyenCanh` khi đổi góc. NGHI VẤN gốc lỗi (U3 phải TÁI HIỆN bằng bài thử trước khi sửa): hướng thân thật và hướng hình lệch nhau,
  về thứ ba / đi tiếp thì bật về `nv.rotation.y` cũ; hoặc `batChuyenCanh` / `xoayMo` đặt lại `dk.xoay` theo hướng thân.
- Bay trên xe: `batBay` gọi `xuongXe()` rồi bay luôn (`src/main.ts:1691`). Chong chóng: `dungChongChong` (`src/the-gioi/du.ts:248`,
  nạp trễ): mũ + trục + `canhQ` (cánh) - đã tách được mảnh. Nhân vật GLB có `AnimationMixer` + IK (`src/loi/ik.ts`).
- Xe NPC (`src/the-gioi/xe-co.ts`, lõi `src/loi/ne-vat-can.ts` + `giao-thong.ts`): (a) hướng xe = tiếp tuyến đoạn đường TỨC THỜI +
  bẻ cố định ±0,22 rad khi `|lechDich - lech| > 0,05` (dòng 176) -> giật góc khi bắt đầu / thôi lách; không làm mượt hướng; góc đường
  gấp khúc cũng bẻ ngay. (b) `vatChan` không có vùng trễ -> người chơi đứng sát mép vùng phanh làm `chan` bật / tắt từng khung ->
  dừng-chạy-dừng. (c) Tốc độ đích nhảy 0 / 0,8 / 2,6 / null giữa các pha. (d) Lệch ngang tuyến tính (không êm đầu / cuối).
  Người đi bộ NPC: `src/the-gioi/nguoi-qua-lai.ts` (đã có nhớ bên né - đợt 8 P3) - kiểm cùng tiêu chí.
- "Báo cảnh báo sai": `tham-quan.html:95` (tiêu đề hộp), `src/loi/tu-dien-en.ts:114`, studio `src/studio/quan-tri.ts:321` (+ thẻ
  "Báo sai" dòng 477, chuỗi "báo sai #id"), chú thích CSS `src/tham-quan.css:676`. Nút: `#bs-huy` / `#bs-gui` trong `.hang-nut`.
  Tuyến `/api/bao-sai` + bảng D1 GIỮ NGUYÊN tên (chỉ đổi chữ hiển thị).
- Biểu tượng: `public/favicon.svg`, `apple-touch-icon.png`, `icon-192/512.png`, `icon-maskable-512.png`, `manifest.webmanifest`
  (name "Núi Cấm 3D - tham quan xã Núi Cấm (bản thử)"). KHÔNG có thẻ `og:` / `twitter:` nào. Tiêu đề: index "Xin chào Nhà khám phá -
  Bản đồ 3D xã Núi Cấm", tham-quan "Tham quan 3D - xã Núi Cấm (bản thử)", nhung "Bản đồ xã Núi Cấm - bản nhúng". Nguồn ảnh:
  `public/data/ve-tinh.webp` + `ve-tinh.json` (khung toạ độ) + `ranh-gioi.json`; `sharp` có sẵn; Chromium của `playwright-core` có sẵn.

## 2. Chốt (23/10/2026)
| Câu hỏi | Chốt |
|---|---|
| Thứ tự | Ngay SAU B1, trước B2 (mục đầu tệp). |
| Thuỷ vân màn tải | LUÔN HIỆN, không phụ thuộc công tắc studio. Nội dung: BẢN THỬ KỸ THUẬT · `v0.x.y build YYMMDD.sha` · trình duyệt + phiên bản · HĐH + phiên bản · loại máy / mẫu máy (UA-CH nếu có) · màn hình `WxH @DPR` · GPU (WEBGL_debug_renderer_info, rút gọn) · ngôn ngữ / múi giờ · giờ hiện tại (chạy) · mã truy vết B1 (`#----` tới khi máy chủ trả). KHÔNG hiện IP. Lặp chéo mờ + một khối thông tin rõ ở góc. |
| Đổi góc nhìn / bật bay | GIỮ HƯỚNG CAMERA: camera giữ nguyên hướng đang nhìn; nhân vật XOAY NGƯỜI MƯỢT (lò xo góc, không giật) cho mặt nhìn đúng hướng camera. Không được bật lại hướng cũ khi chuyển tiếp / đi tiếp. Tình huống mẫu: NV nhìn BẮC, kéo camera ra trước mặt (camera nhìn NAM), bấm Thứ nhất / Bay -> màn hình nhìn NAM, NV xoay mặt về NAM. |
| Hoạt cảnh chong chóng | DỰNG BẰNG MÃ (dáng khung + IK hai tay, 0 đồng, không tăng .glb), ~4 giây; camera bay một vòng quanh NV, kết thúc đúng hướng camera lúc bấm (theo dòng trên). BỎ QUA được: phím di chuyển / B / Esc / chạm cần điều khiển -> lắp xong ngay và bay. Giảm chuyển động: không bay vòng, rút ~1,5 giây. Đang thứ nhất -> tạm thứ ba, xong trở về thứ nhất. |
| Bay khi trên xe | Thông báo "Bạn đang đi xe. Chuyển sang Đi bộ rồi mới Bay tự do." + nút "Chuyển sang Đi bộ"; KHÔNG tự xuống xe, không bay. Áp cho nút, menu, phím B. (Agent tự chốt chi tiết chữ.) |
| Favicon | Ô vuông bo góc nền xanh đậm, ranh giới xã cắt từ ảnh vệ tinh, viền trắng mảnh. Bộ đủ: `favicon.svg` (raster nhúng nhỏ), `favicon.ico` 16/32/48, `favicon-32.png`, `apple-touch-icon.png` 180, `icon-192/512`, `icon-maskable-512` (vùng an toàn 80%). Cỡ 16-32 px tăng tương phản / làm đậm viền. |
| Ảnh xem trước | 1200x630 JPEG (<= 300 kB, `og-nui-cam-3d.jpg`): nền ảnh vệ tinh xã viền sáng, chữ "Núi Cấm" Be Vietnam Pro Black trắng có bóng, "3D" trong khối chuyển màu xanh lá - vàng, dòng phụ "Tham quan xã Núi Cấm, An Giang", `3d.xanuicam.vn`. |
| Phạm vi tên | Trò chơi + giới thiệu + nhúng + studio ("Núi Cấm 3D Studio"); tiêu đề tab, manifest, og / twitter, JSON-LD, màn tải, hộp Giới thiệu, bản EN. "Bản đồ 3D xã Núi Cấm" chỉ còn là mô tả phụ. |
| Nút Hủy / Gửi | (agent tự chốt) Hai nút cao 44 px (chuẩn chạm), bo 10 px, cùng bề rộng tối thiểu 7.5rem, căn phải; Hủy = viền mờ (ghost), Gửi = nút chính có biểu tượng gửi; màn hẹp < 420 px: hai nút chia đôi hàng. Dùng token chung của dialog. |

## 3. Bẫy đã biết
- Màn tải chạy TRƯỚC khi WebGL / trò chơi sẵn sàng: lấy GPU từ renderer đã tạo nếu có, không tạo thêm ngữ cảnh WebGL thứ hai trên máy
  yếu (mất ngữ cảnh). UA-CH `getHighEntropyValues` là Promise và chỉ có ở Chromium -> hiện dần, có lối lùi phân tích UA.
- Thuỷ vân màn tải là DOM: phải `pointer-events: none`, `aria-hidden`, không che chữ tiến độ, tự vẽ lại (dùng lại cơ chế MutationObserver
  của B1, đừng viết lần hai). Ảnh nền màn tải (`src/anh/nen-tai`) không sửa.
- Mã truy vết B1 gắn PHIÊN: màn tải gọi sớm thì lớp thuỷ vân B1 sau đó DÙNG LẠI mã đó (không xin hai mã một phiên).
- Zalo / Facebook LƯU ĐỆM ảnh xem trước lâu: tên tệp ảnh có mã băm hoặc `?v=`; `og:image` phải URL TUYỆT ĐỐI https + `og:image:width/
  height/type/alt`; Zalo đọc `og:` từ HTML tĩnh (không chạy JS) -> thẻ phải nằm sẵn trong `index.html` / `tham-quan.html`. Sau phát
  hành: Facebook Sharing Debugger "Scrape again"; Telegram gửi link cho @WebpageBot để làm mới.
- Studio sau Cloudflare Access: không cần og (bot không vào được), chỉ đổi `<title>`.
- `sw.js` có danh sách tệp đệm: thêm / đổi tên biểu tượng thì cập nhật + tăng phiên bản bộ đệm.
- Phông Be Vietnam Pro (OFL): CHỈ dùng lúc DỰNG ẢNH (tools), không nạp vào trang (ngân sách 300 kB); ghi giấy phép vào `LICENSES.md`.
- Đổi hướng thân khi đổi góc: các chỗ đang đọc `nv.rotation.y` (gửi phòng nhiều người dòng 2693, lưu vị trí 1055, gọi xe 1534, đi cùng)
  phải thấy hướng MỚI ngay sau khi xoay xong - một nguồn sự thật cho hướng thân.
- Hoạt cảnh chong chóng: trong lúc lắp KHÔNG được lên xe / gọi xe / mở động tác / dịch chuyển (hoặc các thao tác đó huỷ hoạt cảnh sạch);
  người chơi khác (phòng) thấy NV đứng rồi bay - không cần đồng bộ từng khung (ghi rõ trong PR).
- Xe NPC: sửa phải giữ luật "KHÔNG BAO GIỜ xuyên người chơi / xe khác" của đợt 8 P3 (`ne-vat-can.ts` đầu tệp) và các test cũ
  (`dot-8-p3*`, `dot-4-b5`, `dot-9-q7`) - đổi kỳ vọng test cũ phải nêu lý do trong PR.

## 4. Các phase
| Phase | Nội dung | Kiểm / phát hành |
|---|---|---|
| **U0** | (phiên 23/10) Rà hiện trạng + hai lượt hỏi + kế hoạch này + QUYET_DINH + thứ tự chung. | không phát hành |
| **U1** | MÀN TẢI + THUỶ VÂN MÀN TẢI + GÓP Ý CẢNH BÁO SAI. (a) `#tai`: khối kính mờ nhỏ gọn `min(22rem, 86vw)`, đặt ở ~42% chiều cao (cao hơn tâm), tên "Núi Cấm 3D" (chữ "3D" khối màu như ảnh xem trước - CSS thuần, không phông mới), dòng trạng thái 1 dòng cắt `...`, thanh mảnh 6 px bo tròn có ánh chạy, % + MB cùng một hàng nhỏ; giữ `role` / `aria-*` + `#tai-chu` / `#tai-pt` / `#tai-mb` (bài thử cũ dựa vào id). Tôn trọng `prefers-reduced-motion`. (b) Lõi THUẦN `src/loi/thong-tin-may.ts`: `docThongTinMay(ua, uaData?, man, gpu?, ngonNgu, muiGio)` -> {trinhDuyet, heDieuHanh, loaiMay, mauMay, man, gpu (rút gọn chuỗi ANGLE), ...} + `dongThuyVanTai(...)` -> các dòng chữ; test bảng UA (Chrome / Edge / Firefox / Safari iOS / Samsung / Cốc Cốc / Zalo trong ứng dụng / Android WebView). (c) Lớp `src/giao-dien/thuy-van-tai.ts` (NHẸ, trong gói đầu; đo ngân sách): lặp chéo mờ + khối thông tin góc dưới, đồng hồ chạy, gọi `POST /api/truy-vet` sớm và CHIA SẺ mã cho lớp B1 (sửa `ganThuyVan` nhận mã có sẵn); tự vẽ lại theo cơ chế B1; gỡ khi `manTai.xong()`. (d) Đổi chữ "Báo cảnh báo sai" -> "Góp ý cảnh báo sai" (tiêu đề hộp, nút / mục mở hộp, thông báo gửi xong / lỗi, `tu-dien-en` -> "Feedback on a wrong warning", studio "Người chơi góp ý cảnh báo sai" + thẻ "Góp ý cảnh báo" + "góp ý #id"); grep hết "báo sai" chữ HIỂN THỊ (không đổi tuyến / bảng / id DOM). (e) Nút Hủy / Gửi theo mục 2. vitest + `tools/thu/dot-u1.mjs` (ảnh màn tải ở 3 khổ 1366x768 / 390x844 / 844x390, thuỷ vân có mặt + đủ dòng, hộp Góp ý mở được, nút đúng cỡ). | kiem-tra-phat-hanh, Pages main + studio main (chữ studio) |
| **U2** | TÊN + FAVICON + ẢNH XEM TRƯỚC. (a) `tools/tai-nguyen/dung-bieu-tuong.mjs` (sharp): cắt `ve-tinh.webp` theo `ranh-gioi.json` (chiếu bằng khung `ve-tinh.json`), nền ô bo góc xanh đậm + viền trắng, xuất đủ bộ mục 2 vào `public/` (ghi đè bộ cũ - xem tận mắt trước khi ghi đè); cỡ nhỏ làm đậm viền. `favicon.svg` = raster WebP nhúng <= 6 kB + `rect` bo góc. (b) `tools/tai-nguyen/dung-anh-xem-truoc.mjs`: dựng HTML 1200x630 + `@font-face` Be Vietnam Pro Black (tệp phông trong `tools/tai-nguyen/nguon/phong/` + OFL) -> chụp bằng Chromium `playwright-core` -> JPEG `public/og-nui-cam-3d.<băm>.jpg` (<= 300 kB). (c) Thẻ trong `index.html` / `tham-quan.html` / `nhung.html`: `<title>` "Núi Cấm 3D - Tham quan xã Núi Cấm, An Giang" (trang chơi: "Núi Cấm 3D"), `description`, `og:type/site_name/title/description/url/image(+width/height/type/alt)/locale vi_VN`, `twitter:card summary_large_image`, `theme-color`, `link rel=icon` đủ cỡ + `mask-icon`; JSON-LD `VideoGame` / `WebApplication` name "Núi Cấm 3D". (d) Đồng bộ tên: manifest (`name` "Núi Cấm 3D", `short_name` "Núi Cấm 3D"), `.tai-ten`, hộp Giới thiệu, `gioi-thieu-chu.ts` (EN "Nui Cam 3D"), studio `<title>` "Núi Cấm 3D Studio"; grep "Bản đồ 3D xã Núi Cấm" / "Tham quan 3D" chữ hiển thị. (e) `sw.js` danh sách + phiên bản bộ đệm. Test: cổng mới `tools/kiem-tra/the-chia-se.mjs` (trong `kiem-tra-phat-hanh`): dist có đủ og / twitter, URL ảnh tuyệt đối tồn tại trong dist, kích thước ảnh đúng. Sau phát hành: `curl` HTML production thấy `og:image`, mở ảnh 200; nhờ người dùng thử gửi link Zalo / Messenger / Telegram. | kiem-tra-phat-hanh, Pages main + studio main |
| **U3** | GÓC NHÌN + BAY KHI TRÊN XE. (a) TÁI HIỆN trước: `tools/thu/dot-u3.mjs` dựng đúng tình huống mục 2 (mô phỏng kéo chuột trái thật bằng Playwright, đọc hướng qua móc thử `window.__camera` thêm mới nếu chưa có), ghi hướng camera + hướng thân trước / sau chuyển thứ nhất, bay, quay lại thứ ba, đi tiếp 1 giây -> xác định gốc lỗi, ghi vào mục 6. (b) Lõi THUẦN `src/loi/huong-than.ts`: một nguồn sự thật hướng thân (`huongThanDich(goc, cheDo, dk.xoay, dangDi, ...)`) + xoay mượt bằng `buocLoXoGoc` / `tronGoc` sẵn có (không bẻ tức thời > 0,3 rad / khung); khi đổi góc / bật bay: camera GIỮ `dk.xoay`, thân xoay về hướng camera nhìn, `nv.rotation.y` cập nhật theo (lưu / phòng / gọi xe thấy hướng mới). Bỏ chỗ ép / đặt lại `dk.xoay` sai trong `batChuyenCanh` / `batBay` (giữ `ngang90` tối thiểu khi bay nếu không làm đổi hướng NGANG). (c) Bay khi trên xe: `batBay` khi `phuongTien !== 'di-bo'` hoặc `diCung` -> thông báo + nút "Chuyển sang Đi bộ" (dùng hộp / `bao` có nút sẵn có), không bay; menu chế độ hiện mục "Bay tự do" kèm gợi ý. vitest bảng tình huống (thứ ba trước mặt -> thứ nhất / bay / về thứ ba; đang đi; đang lái; đang dù) + `dot-u3.mjs` đạt. | kiem-tra-phat-hanh, Pages main |
| **U4** | NPC MƯỢT. (a) Đo trước bằng `tools/thu/dot-u4.mjs` (dùng `soDo().gan`): người chơi đứng chắn giữa làn, đứng sát mép vùng phanh, xe NPC nối đuôi xe dừng, khúc cua gấp; chỉ số: đạo hàm góc hướng (rad/s, rad/s^2), số lần đổi dấu gia tốc / giây, khoảng dừng tối thiểu. (b) Lõi THUẦN: hướng xe theo `buocLoXoGoc` tới hướng ĐÍCH = tiếp tuyến tại điểm NHÌN TRƯỚC (pure pursuit, nhìn trước ~ `max(3, 0,8 * toc)` m trên đường) + góc trượt ngang liên tục `atan2(vNgang, vDoc)` (thay ±0,22 cố định); lệch ngang bằng lò xo bậc hai (êm đầu / cuối); `vatChan` có VÙNG TRỄ (vào chặn ở d, thôi chặn khi > d + 1,5 m liên tục 0,4 giây); tốc độ đích theo khoảng cách tới vật cản kiểu IDM (giảm tốc êm, dừng cách 2 m) thay cho nhảy 0 / 0,8 / 2,6; giới hạn giật (jerk) tốc độ. (c) Người đi bộ NPC + người lái NPC xuống xe: cùng xoay mượt hướng thân, không lắc tại chỗ. (d) Không cấp phát trong vòng lặp (dời đối tượng tạm `dangGan` / `ve` ra ngoài vòng). vitest mô phỏng (chạy 20 s bước 1/60 và 1/3 - máy yếu) với ngưỡng mượt + KHÔNG xuyên; test cũ đợt 8 P3 / 4 B5 / 9 Q7 xanh. | kiem-tra-phat-hanh, Pages main |
| **U5** | HOẠT CẢNH CHONG CHÓNG. (a) Lõi THUẦN `src/loi/lap-chong-chong.ts`: dòng thời gian ~4 giây - lấy từ túi quần phải (0-0,8) -> đưa ra trước ngực (0,8-1,4) -> lắp cánh vào trục, hai tay trước mặt, cánh xoay khớp "cạch" (1,4-2,6) -> giơ lên gắn đỉnh đầu (2,6-3,3) -> cánh quay nhanh dần, NV bay lên 1 m (3,3-4,2); trả về đích IK hai tay (hệ toạ độ NV), vị trí / hướng từng mảnh (mũ+trục, cánh), góc camera bay vòng 360 độ (dễ vào / ra, kết thúc ĐÚNG hướng camera lúc bấm), cờ âm thanh. `boQua()` -> trạng thái cuối. (b) `src/main.ts`: `batBay` -> pha `lap` (chặn lên xe / gọi xe / động tác / dịch chuyển hoặc huỷ sạch), thứ nhất -> tạm thứ ba rồi trả; đầu vào di chuyển / B / Esc / cần -> bỏ qua; dùng IK `src/loi/ik.ts`; mảnh chong chóng nạp trễ như cũ (`du.ts`, tách `canhQ` thành mảnh rời được). (c) Âm thanh: tiếng lách cách + vù quay (tổng hợp WebAudio sẵn có ở `am-thanh/`, không tệp mới). (d) `prefers-reduced-motion` / cài đặt giảm chuyển động: không bay vòng, ~1,5 giây. vitest dòng thời gian (liên tục, đích IK trong tầm tay, kết thúc đúng hướng) + `dot-u5.mjs` (chụp 6 khung hoạt cảnh, bỏ qua giữa chừng, thứ nhất trở về thứ nhất). | kiem-tra-phat-hanh, Pages main |

## 5. Ngoài phạm vi
- Ảnh xem trước riêng cho từng địa danh (og động theo `?dd=`) - cần Pages Function sinh HTML; ghi ý tưởng, không làm ở U2.
- Đồng bộ hoạt cảnh lắp chong chóng qua phòng nhiều người.
- Thuỷ vân không chặn được ứng dụng quay màn hình (trình duyệt không cho biết) - chỉ làm ảnh / video mang dấu (kế hoạch B mục 1.1).

## 6. Tiến độ
| Phase | Trạng thái | Ghi chú |
|---|---|---|
| U0 | XONG 23/10 | Kế hoạch này; QUYET_DINH thêm dòng Tên trò chơi + Đổi góc nhìn; thứ tự chung kế hoạch B mục 3 chèn U1-U5 sau B1. |
| U1 | XONG 23/10 (PR xếp chồng trên `b1-thuy-van`) | Màn tải = khối kính `min(22rem, 86vw)` tâm ở 42% (khổ thấp 38%), "3D" khối chuyển màu CSS, thanh 6 px. Lõi `src/loi/thong-tin-may.ts` (bảng 11 UA + UA-CH + rút gọn GPU ANGLE). Lớp `src/giao-dien/thuy-van-tai.ts` (chữ chéo + khối góc dưới trái, đồng hồ, mã) - cơ chế giữ lớp TÁCH ra `src/giao-dien/ve-thuy-van.ts` (`giuLop` / `dungLai` / `veThuyVan` / `xinMaCongKhai`) dùng chung với B1; `ganThuyVan({ maSan })` dùng lại mã màn tải (một phiên một mã); GPU lấy từ ngữ cảnh của bộ dựng hình (`docTenGpu(ve.getContext())`, không tạo ngữ cảnh thứ hai). "Báo sai" -> "Góp ý" / "Góp ý cảnh báo sai" (trò chơi, giới thiệu, studio "Góp ý cảnh báo", EN). Hàng nút `.hang-gui` (44 px, bo 10, 7.5rem, Hủy viền mờ, Gửi có biểu tượng, < 420 px chia đôi). Trò chơi thu phóng giao diện (rem 14 px + zoom) nên bài thử kiểm KIỂU tính toán, không px vẽ ra. v0.14.0. |
| U2 | XONG 23/10 (PR xếp chồng trên `u1-man-tai`) | `tools/tai-nguyen/dung-bieu-tuong.mjs` (ảnh vệ tinh cắt theo ranh, nền xanh đậm bo góc, viền trắng; cỡ <= 48 hình gần tràn ô + tương phản cao; ICO = PNG 16/32/48; SVG 3,3 kB) + `dung-anh-xem-truoc.mjs` (Chromium chụp HTML, `og-nui-cam-3d.98585639.jpg` 176 kB). Thẻ og / twitter / description / icon đủ cỡ ở `index.html`, `tham-quan.html`, `nhung.html`; JSON-LD `VideoGame` + `WebApplication` "Núi Cấm 3D"; manifest `name` "Núi Cấm 3D"; studio "Núi Cấm 3D Studio"; `sw.js` bộ đệm v3. Cổng mới `tools/kiem-tra/the-chia-se.mjs`. PHÁT HIỆN: `robots.txt` `Disallow: /` cho MỌI bot -> Facebook / Messenger không đọc được og; sửa: cho riêng bot xem trước link (facebookexternalhit, TelegramBot, Zalo, Twitterbot...) đọc `/`, `/tham-quan`, ảnh og - máy tìm kiếm vẫn chặn + noindex. Không đổi `_headers` -> không cần bản xem trước. v0.15.0. |
| U3 | XONG 23/10 (PR xếp chồng trên `u2-ten-favicon`) | GỐC LỖI (tái hiện `tools/thu/dot-u3.mjs`, kéo chuột trái thật + menu, móc `window.__camera`): camera KHÔNG đổi hướng khi đổi góc (đo: nhìn -3,14 trước / sau), nhưng Thứ nhất + đi bộ và Bay chỉ quay HÌNH người theo `dk.xoay` (giật tức thời) còn `nv.rotation.y` giữ hướng cũ (thân 0,00, hình -3,14) -> về Thứ ba / thôi bay hình bật lại hướng cũ, quay mặt vào camera; lưu / phòng / gọi xe đọc hướng cũ. Sửa: lõi `src/loi/huong-than.ts` (`buocThan`: theo camera = lò xo góc ω 12, trần 0,3 rad/khung; Thứ ba đang đi = tức thời như cũ; đứng yên = giữ) là NGUỒN DUY NHẤT, hình người đọc `nv.rotation.y`. `batBay` chỉ nâng góc dọc. Bay khi trên xe / đi nhờ: hộp `#loi-bay-xe` "Bạn đang đi xe. Chuyển sang Đi bộ rồi mới Bay tự do." + "Để sau" / "Chuyển sang Đi bộ" (nút, menu, phím B), không tự xuống xe. v0.16.0. |
| U4 | XONG 23/10 (PR xếp chồng trên `u3-goc-nhin`) | ĐO (`tools/thu/dot-u4.mjs`, ghi mỗi khung bằng requestAnimationFrame + `window.__xeCo`; mức Vừa vì Thấp TẮT NPC, KHÔNG dùng `?dong=0` = tắt đám đông; khung 400x260, 12 giây trò chơi - máy không GPU chạy ~0,1 lần thời gian thật): người chơi chắn giữa làn TRƯỚC gia tốc đổi dấu 3,27 lần/giây, dừng<->chạy 10 lần / 12 giây (pha chay,cho,lui); SAU 0,34 lần/giây, 4 lần, đi đủ chay,cho,lui,lach, quay hướng tối đa 1,17 rad/giây, không xuyên. Lõi `src/loi/lai-npc.ts` (`buocXeNpc`: IDM có vận tốc xe trước + giới hạn giật 6 m/giây^3, phanh khẩn cấp bỏ giới hạn; hướng = lò xo góc tới dây cung nhìn trước `max(3, 0,8 toc)` m + góc trượt liên tục), `ne-vat-can.ts` (lệch ngang lò xo bậc hai `buocLechNgang`, vùng trễ `chanNoi` +1,5 m / 0,4 giây), `vatChan(..., them)`, `VatCan.vx/vz`. `xe-co.ts`: mảng / đối tượng dùng lại (`vatCanKhung`, `veTam`, `dvTam`, `x.vatCan`, `diemTrenTuyen` / `quangQuaLai` nhận đối tượng ra), tấp lề trượt dần, người lái xuống xem lốp chuyển dần 0,7 giây. Người đi bộ: `xoayMuot` (ω 9, trần 0,3 rad/khung) thay `dt * 7`. Tình huống "sát mép vùng phanh" chỉ kiểm bằng vitest (trình duyệt hết thời gian chờ xe). v0.17.0. |
| U5 | XONG 23/10 (PR xếp chồng trên `u4-npc-muot`) | Lõi `src/loi/lap-chong-chong.ts` (`khungLap` 4,2 giây / giảm chuyển động 1,5 giây, mảnh BÁM tay đang cầm + trao tay qua đoạn trộn nên liên tục; đích IK trong tầm với; camera 1 vòng `deMem`, kết thúc lệch đúng 2pi; `amGiua` sự kiện lay / cach / vu; `thanRaTheGioi`). `mo-hinh.ts` tham số mới `tayDung` (IK hai tay khi đứng, trộn theo độ bám, xương vào `daChinh`). `du.ts` `ChongChong.datCanh` (cánh rời) + `quay(dt, toc)` (đĩa mờ khi > 20 rad/giây). `main.ts`: `batBay` -> `batDauLap` (chong chóng chưa nạp / tham quan tự động thì bay ngay), bỏ qua = phím đi / cần / nhảy / B / Esc, huỷ sạch khi chọn xe / động tác / dịch chuyển / tạo nhân vật (`huyLap` khai báo hàm - được nâng, tránh TDZ), thứ nhất tạm thứ ba rồi trả, thân giữ hướng camera lúc bấm, cuối nhấc 1 m rồi `batBayNgay(nang)`. Âm thanh `amThanh2.amLap` (WebAudio, không tệp). Phòng nhiều người: người khác thấy đứng rồi bay. `dot-u5.mjs` đạt (6 khung, bỏ qua W / Esc, thứ nhất về thứ nhất, huỷ khi lên xe). v0.18.0. |
