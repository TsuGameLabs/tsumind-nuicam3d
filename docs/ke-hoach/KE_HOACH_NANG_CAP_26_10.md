# Kế hoạch NÂNG CẤP 26/10 (mã H trò chơi, X giao diện, AN an ninh, R rà soát, E editor tiếp) - yêu cầu người dùng 26/10/2026

> Trạng thái: ĐÃ CHỐT 26/10/2026 (ba lượt hỏi, mục 2). Người dùng UỶ QUYỀN agent tự làm và dùng giải pháp chuyên nghiệp nhất (commit /
> push / deploy Pages + studio; merge PR, D1 `--remote`, Worker deploy: người dùng chạy). Tiêu chí 0 ĐỒNG.
> NỐI TIẾP kế hoạch `KE_HOACH_BAO_MAT_GIAM_SAT_STUDIO_23_10.md` (E2c, E3-E5 giữ nội dung ở tệp đó) và `KE_HOACH_NANG_CAP_TOAN_DIEN_22_10.md`
> (O3-O8, M1, M2, N1 giữ nguyên). Mục 3 dưới đây là THỨ TỰ CHUNG DUY NHẤT từ 26/10.
> Nguồn (gốc repo, không commit): `20261026-*An ninh*.md` (tài liệu yêu cầu nâng cấp trang An ninh) (phase AN đọc
> ĐÚNG mục ghi trong dòng phase), `20261019-nang-cap-World-Editor-3D.md` (phase E). `docs/tai-lieu-goc/*` chỉ đọc ở phase R1.

## 0. Cách làm việc (giống kế hoạch 23/10 mục 0)
- MỖI PHASE MỘT PHIÊN. Đầu phiên: `AGENTS_KICKOFF.md` mục 2 -> tệp này mục 0-4 + ĐÚNG phase.
- Nhánh MỚI từ `origin/main` mỗi phase, PR base MAIN. Cuối phase: bài thử của phase + MỘT lượt `npm run kiem-tra-phat-hanh` -> push +
  PR -> phát hành phần bị đụng (Pages trò chơi / studio / Worker do người dùng) -> đo bản phục vụ bằng tệp CHỈ có ở bản mới -> ghi
  mục 6 -> `./agents.sh log` -> tắt tiến trình nền CỦA PHIÊN theo PID -> unlock -> PHIẾU BÀN GIAO phase kế -> ĐÓNG PHIÊN.
- Phase chỉ đụng studio: `build:studio` + deploy studio. Phase đổi `_headers` / Pages Function / `_routes.json` / worker / wasm: thử bản xem
  trước Pages trước khi lên main. Trang / đường dẫn HTML MỚI: thêm vào `_routes.json` (CSP NONCE).
- Logic mới: hàm THUẦN `src/loi/` + vitest; three.js chỉ dựng hình; không cấp phát trong vòng lặp khung. Gói khởi động trò chơi <= 300 kB.
- SemVer: mỗi phase tăng MINOR, sửa nóng PATCH.

## 1. Yêu cầu (26/10, tóm tắt)
1. Trò chơi `/tham-quan`: màn tải trên màn rộng thấp xuống (đáy hộp cách đáy màn 10%); hộp thông tin máy "BẢN THỬ KỸ THUẬT" ở góc dưới phải
   to hơn, chữ rõ (hiện nhỏ, màu loang). Nhãn "BẢN THỬ KỸ THUẬT" + phiên bản trong game dời vào trong 10% từ mép phải, hai dòng căn giữa
   nhau (màn bo góc đang che).
2. Bấm / chạm một chỗ -> biểu tượng mờ + hiệu ứng trên mặt đất, nhân vật tự đi tới; kéo giữ vẫn xoay camera.
3. Bộ con trỏ chuột RIÊNG cho `3d.*` và `studio3d.*` (ngón tay trên nút, tay nắm / kéo, ... theo từng thao tác).
4. Bay tự do: vẫn lắp chong chóng + lên 1 m, rồi hạ được tới SÁT đất khi bay; ở Góc nhìn thứ nhất thì hoạt cảnh lắp giữ NGÔI THỨ NHẤT;
   BỎ HẲN camera xoay vòng 360 độ. Sửa mũi tên vàng kẹt ở chỗ đứng cũ (chỉ hiện khi phóng xa, đúng trên đầu). Vòng điểm đáp = sóng
   ra-đa lan từ tâm + tia quét, mờ dần ra rìa, bị công trình che thì bị che, nằm trên mái thì uốn theo mái; đang ở trên không thì vòng +
   mũi tên luôn hiện. Dáng tay / chân khi bay "Động cơ đeo lưng" thật hơn. Câu chào mặc định 10 s, thanh kéo 10-30 s. Đang bay mà mở
   "Nhân vật" thì camera xoay ra trước mặt nhân vật (hiện bị rơi xuống đất). Thêm hướng dẫn thao tác (vd cạnh đồng hồ tốc độ: cách
   tăng / giảm tốc).
5. Studio `studio3d.*`: giao diện chuyên nghiệp, tươi sáng; World Editor thẻ / công cụ xếp trên cùng kiểu phần mềm đồ hoạ; công cụ kiểu
   Rhino / AutoCAD / SketchUp (chọn mặt / cạnh / đường, kéo / lật / co giãn; tách tuyến pin mặt trời). Lỗi DÁN: dán được nhưng KHÔNG đúng
   chỗ con trỏ -> chuẩn hoá: sau Ctrl+C có BÓNG MỜ đi theo chuột để đặt chính xác. Lỗi: bấm địa danh / đơn vị (vd "Phòng Kinh tế")
   không thấy mô hình / đối tượng của nó.
6. Thẻ An ninh theo tài liệu 20261026 (thời gian thực, biểu đồ, URL sạch, siết bảo mật API, quản lý chặn IP, kiểm toán).
7. Rà sâu kiến trúc toàn codebase + đối chiếu `docs/tai-lieu-goc/*` để bổ sung phần còn thiếu.

## 2. Chốt
| Câu hỏi | Chốt 26/10/2026 |
|---|---|
| Thứ tự | Sửa nhanh trò chơi TRƯỚC (H1), rồi E2c + lỗi dán, rồi xen kẽ (mục 3). |
| Màu studio | SÁNG tươi mặc định + nút Tối (nhớ theo máy, theo `prefers-color-scheme` lần đầu). Design tokens CHUNG cho trang quản trị + World Editor + trang giới thiệu; vùng bản đồ 3D giữ nền trung tính. |
| Thời gian thực An ninh | WebSocket NGỦ ĐÔNG qua Durable Object (đặt ở `workers/phong`, Service Binding sẵn có) - đẩy khi CÓ sự kiện, gộp 1-3 s; mất kết nối -> lùi về hỏi định kỳ 15 s + backoff có jitter 1 -> 30 s. |
| Biểu đồ | uPlot (~20 kB, chỉ nạp ở thẻ An ninh); tự viết cột xếp chồng, chú giải bấm ẩn / hiện, đường ngưỡng, thu phóng kéo chọn, xuất PNG (canvas). |
| URL studio | Tiếng Việt không dấu, history routing: `/an-ninh`, `/an-ninh/su-kien`, `/an-ninh/nguong`, `/an-ninh/chan-ip`, `/an-ninh/kiem-toan`, `/nguoi-choi`, ... (mọi thẻ); `/#<the>` cũ tự chuyển; đường dẫn lạ -> 404 thật; `noindex`. API giữ không gian `/api/studio/an-ninh/*` (đã có), ghi trong `docs/openapi-studio.yaml`. |
| Bấm để đi | CHỈ ở Góc nhìn thứ nhất. Đi bộ: tìm đường vòng vật cản (A* trên lưới quanh nhân vật, lõi thuần). Đang bay (ngôi thứ nhất): bay thẳng tới trên điểm bấm, giữ độ cao, rồi lơ lửng. Lái xe: không. |
| Phạm vi "CAD" | Khối tham số + đẩy / kéo mặt kiểu SketchUp, nhập số chính xác kiểu AutoCAD, offset, chia đoạn trên đối tượng TẠO TRONG STUDIO (nhà, công trình, vùng, tuyến, khối hộp / trụ / đa giác đùn mới). `.glb` nhập: chỉ biến đổi cả khối. |
| Trang giới thiệu `3d.` | LÀM LẠI bố cục toàn trang (phase G4) - đầu phase hỏi người dùng mô tả / ảnh mẫu. |
| An ninh P1 / P2 | BẬT cả: báo Telegram khi vượt ngưỡng (bot miễn phí, bí mật Worker do người dùng đặt); 2 lớp + xác nhận lại qua Cloudflare Access (Google 2 bước; thao tác chặn quốc gia / vĩnh viễn đòi phiên Access <= 5 phút - người dùng chỉnh bảng Cloudflare theo hướng dẫn); xuất PNG / CSV; ước tính ảnh hưởng trước khi chặn. |

### 2.1 Sự thật kỹ thuật (đừng hứa khác)
- Con trỏ CSS: ảnh tối đa 128 px (khuyên 32 px), không động; thiết bị cảm ứng không có con trỏ -> bấm để đi trên điện thoại chỉ có hiệu ứng
  điểm đến. Con trỏ tuỳ biến tắt khi `forced-colors` / người dùng bật con trỏ to của hệ điều hành thì để mặc định.
- Vòng ra-đa "bị che + uốn theo mái": làm bằng chiếu trong SHADER của địa hình + công trình (`onBeforeCompile` thêm hàm vòng theo toạ độ
  thế giới XZ, đồng phục `uRadar`) - tự đúng che khuất, 0 hình học mới, KHÔNG dùng DecalGeometry dựng lại mỗi khung. Mô hình dùng vật
  liệu riêng (cây, xe) không nhận vòng - chấp nhận.
- WebSocket ngủ đông + DO: tính theo gói miễn phí (yêu cầu DO 100k/ngày); vượt thì hạ về hỏi định kỳ, không tự trả phí.

### 2.2 Hiện trạng đã rà 26/10 (điểm bắt đầu)
- DÁN (`src/studio/main.ts` `dan` ~2861): dán tại `conTro` khi `troTrenKhung`, không thì giữa khung nhìn; KHÔNG có xem trước; `TS.danNhieu`
  đặt TÂM NHÓM vào điểm -> người dùng thấy "không đúng chỗ". Còn nghi: `conTro` chỉ cập nhật khi rê trên địa hình (bấm nút ribbon "Dán"
  thì con trỏ đã rời khung -> dán giữa khung); phím đã đổi (`phimRieng`) trùng `v` / `c` làm mất Ctrl+V.
- Địa danh / đơn vị: là GHIM điểm (`kieu === 'don-vi'`), không gắn với nhà / mô hình nào -> bấm chỉ thấy ghim; toạ độ ghim có thể lệch
  khỏi khối nhà trụ sở (ảnh người dùng 26/10: ghim "Phòng Kinh tế" trên bãi trống cạnh khu UBND).
- Hoạt cảnh lắp chong chóng `src/loi/lap-chong-chong.ts` có camera bay vòng 360 độ; mũi tên `src/loi/mui-ten-dinh-vi.ts` (`KC_HIEN` 24 m).
- Câu chào: thanh `#nv-bong-giay` (`src/main.ts` ~1464) nấc đầu = mặc định theo độ dài câu, rồi 5-10 s.
- Nhãn `#nhan-thu` (`tham-quan.html`, CSS `src/tham-quan.css` ~801); hộp thông tin máy ở màn tải: `src/giao-dien/thuy-van-tai.ts` (vẽ canvas).

## 3. Thứ tự CHUNG (từ 26/10)
S1 (xong) -> **H1** -> **H2** -> **H3** -> **E2c** (+ dán bóng mờ + địa danh) -> **R1** -> **X1** -> **X2** -> **X3** -> **AN1** -> **AN2** ->
**AN3** -> **AN4** -> **G4** -> **E3** -> **E4** -> **E5** -> **E6** -> **E7** -> O3 -> O4 -> O5? -> O6 -> O7 -> M1 -> M2 -> O8 -> N1 (tuỳ chọn).
R1 được phép đề xuất chèn / tách phase sau nó (ghi vào mục 3 + báo người dùng).

## 4. Các phase
| Phase | Nội dung | Kiểm / phát hành |
|---|---|---|
| **S1** | (phiên 26/10) Rà hiện trạng + ba lượt hỏi + kế hoạch này + QUYET_DINH. | không phát hành |
| **H1** | SỬA NHANH GIAO DIỆN TRÒ CHƠI. (a) Màn tải: màn rộng (>= 900 px ngang và ngang > dọc) đáy hộp "Núi Cấm 3D" cách đáy màn 10% (`bottom: 10vh`, không còn tâm 42%); khổ hẹp giữ như cũ. (b) Hộp thông tin máy góc dưới phải ở màn tải (`thuy-van-tai.ts`): cỡ chữ >= 14 px CSS (nhân DPR khi vẽ canvas), nền tối đặc ~0.78, chữ trắng ngà, bỏ viền mờ / bóng chữ gây "loang", tương phản >= 4.5:1, rộng tối đa `min(26rem, 46vw)`; thuỷ vân chéo (nếu bật) KHÔNG đè lên hộp. (c) `#nhan-thu` trong game: `right: 10vw` (+ `env(safe-area-inset-right)`), hai dòng `text-align: center` / `align-items: center`, không đè đồng hồ tốc độ / nút. (d) Câu chào: mặc định 10 s, thanh 10-30 s (bước 1 s), giá trị cũ < 10 trong kho máy nâng lên 10; Worker / phòng kẹp cùng khoảng (kiểm `workers/phong` đang kẹp bao nhiêu - nếu kẹp 10 thì sửa CẢ phòng, người dùng deploy). (e) Mở modal "Nhân vật" khi đang bay: KHÔNG đổi trạng thái bay (giữ độ cao, tắt trọng lực trong lúc mở), camera xoay mượt ra TRƯỚC MẶT nhân vật; đóng modal -> trả camera + tiếp tục bay. Tái hiện bằng bài thử trước khi sửa. (f) GỢI Ý THAO TÁC: lõi thuần `src/loi/goi-y-thao-tac.ts` (theo trạng thái: đi bộ / lái xe / bay / góc nhìn, theo thiết bị: phím / cảm ứng / tay cầm) -> chip mờ cạnh đồng hồ tốc độ ("W / ↑ tăng ga · S / ↓ phanh · Space phanh tay" / cảm ứng: "giữ nút ga..."), chip khi bay ("Space lên · C xuống"), `title` + `aria-label` cho mọi nút HUD còn thiếu; nút "?" bật / tắt gợi ý (nhớ theo máy), tự ẩn sau 3 lần dùng. | vitest + `dot-h1.mjs` (ảnh 1920x1080 + 390x844) -> Pages (+ Worker phòng nếu (d) cần) |
| **H2** | BAY TỰ DO. (a) Bỏ hẳn camera bay vòng trong `lap-chong-chong.ts` (cả bản đầy đủ lẫn giảm chuyển động); ngôi thứ nhất: hoạt cảnh lắp nhìn từ mắt (thấy hai tay + chong chóng trước ngực rồi đưa lên), KHÔNG chuyển sang ngôi thứ ba. (b) Độ cao: sau khi lên 1 m, phím xuống (C / nút xuống) hạ tới SÁT mặt đất / mái (khoảng hở 0.05 m, không tự đáp; muốn đáp = tắt bay như cũ) - lõi `dap-dat.ts` / `vat-ly` kẹp theo tia xuống. (c) Mũi tên vàng: bám vị trí THẬT của nhân vật mỗi khung (kể cả khi bay - tìm chỗ đang lấy vị trí đứng cũ), chỉ hiện khi camera xa > `KC_HIEN`. (d) VÒNG RA-ĐA điểm đáp: lõi thuần `src/loi/vong-ra-da.ts` (pha sóng, góc tia quét, độ mờ theo bán kính) + chunk shader dùng chung `src/the-gioi/chieu-ra-da.ts` vá vật liệu địa hình + nhà / công trình bằng `onBeforeCompile` (đồng phục tâm XZ, bán kính, thời gian, bật); 2-3 sóng lan liên tục, tia quét quay, mờ dần ra rìa, uốn theo mái, bị che đúng chiều sâu. Đang ở trên không (bay hoặc rơi) -> vòng + mũi tên LUÔN hiện. Bản giảm chuyển động: vòng tĩnh, không quét. Đo lượt vẽ / FPS trước-sau (không thêm lượt vẽ). (e) Dáng "Động cơ đeo lưng" (và chong chóng): lõi `dong-tac.ts` thêm dáng bay theo vận tốc - nghiêng thân theo hướng bay, hai tay nắm quai đeo khi bay thẳng / dang nhẹ giữ thăng bằng khi rẽ, chân khép hơi gập kéo sau thân, đung đưa nhỏ theo nhiễu; lơ lửng: chân thả lỏng đạp nhẹ. | vitest + `dot-h2.mjs` (ảnh ngôi 1 / 3, mái nhà, che khuất) -> Pages |
| **H3** | BẤM / CHẠM ĐỂ ĐI (chỉ Góc nhìn thứ nhất). Lõi thuần: `src/loi/bam-de-di.ts` (phân biệt BẤM với KÉO: dời < 6 px CSS và < 350 ms, một ngón; bỏ khi trúng nút / HUD; bấm-giữ-kéo vẫn xoay) + `src/loi/tim-duong.ts` (A* lưới 1 m trong ô 160 x 160 m quanh nhân vật, ô cấm từ hình chiếu va chạm tĩnh nhà / hàng rào / nước, nới 0.4 m bán kính người; làm mượt đường bằng nhìn thẳng; đích trong ô cấm -> điểm đi được gần nhất; hết đường -> báo nhẹ). Ngân sách: tìm đường trải nhiều khung (<= 2 ms / khung), không cấp phát trong vòng lặp. Đi theo đường bằng chính bộ điều khiển đi bộ (giả lập trục tiến + hướng), phím / cần điều khiển chạm vào là HUỶ ngay. Bay: bay thẳng tới trên điểm bấm, giữ độ cao. Hiệu ứng: biểu tượng điểm đến mờ (~45%) + vòng lan (dùng lại `chieu-ra-da` chế độ "đích", màu khác), biến mất khi tới / huỷ; đường đi chấm mờ tuỳ chọn (tắt mặc định). Phòng nhiều người: chỉ gửi vị trí như đi tay (không thêm tin). | vitest (A* bảng ca: vòng nhà, ngõ cụt, đích trong tường) + `dot-h3.mjs` -> Pages |
| **E2c** | (kế hoạch 23/10 mục 4 dòng E2 + mục 6 dòng E2c) MẶT: đẩy mặt bằng / mặt đứng nhà mới + công trình tham số (`dayCanh`), lật theo đường tự vẽ, xoay quanh điểm bấm. THÊM 26/10: (1) DÁN CHUẨN HOÁ: Ctrl+C rồi rê chuột trên bản đồ = BÓNG MỜ (hình chiếu mờ ~40% của cả nhóm, dời theo con trỏ, bắt điểm như vẽ) neo theo ĐIỂM GỐC = điểm con trỏ lúc Ctrl+C nếu nó nằm trên phần chọn, không thì tâm nhóm; Ctrl+V / bấm = đặt, Esc huỷ, R xoay 90 độ trước khi đặt, có thể dán liên tiếp; nút ribbon "Dán" vào chế độ đặt (không dán giữa khung). Tìm thêm gốc lệch (đối chiếu `danNhieu` + `conTro` cập nhật trên địa hình / mái, xung đột `phimRieng`) - vitest khoá. (2) ĐỊA DANH / ĐƠN VỊ: thêm liên kết ghim -> nhà / công trình (`gan` trong patch, tương thích ngược); bấm đơn vị / "Bay tới" thì bay tới + tô sáng khối nhà gắn; chưa gắn thì gợi ý "Gắn vào toà nhà" (bấm chọn nhà) + công cụ "Đặt ghim vào giữa toà nhà"; bảng Vấn đề thêm "Đơn vị chưa gắn toà nhà". Tra trước: dữ liệu "Phòng Kinh tế" ở D1 (đơn vị nằm trong trụ sở UBND?) - hỏi người dùng nếu nhiều đơn vị chung một toà. | vitest + `dot-e2 c` -> studio (+ Pages nếu trò chơi đọc liên kết) |
| **R1** | RÀ KIẾN TRÚC + KHOẢNG TRỐNG (không sửa mã, không phát hành). (a) Đọc lướt `docs/tai-lieu-goc/*` (mục lục + mục yêu cầu) đối chiếu `docs/ke-hoach/*` Tiến độ -> bảng "đã làm / còn thiếu / bỏ có lý do". (b) Rà codebase: kích thước / độ rối (`src/main.ts` 3.7k dòng, `src/studio/main.ts` 3k dòng -> kế hoạch tách module theo miền), trùng lặp, lõi thiếu test, ngân sách gói, phụ thuộc lỗi thời (three 0.170 -> N1), bảo mật (OWASP cho Worker), khả năng truy cập. (c) Ra `docs/BAO_CAO_RA_SOAT_26_10.md` + đề xuất chèn / tách phase vào mục 3, HỎI người dùng chốt trước khi đổi thứ tự. | báo cáo + hỏi |
| **X1** | HỆ THIẾT KẾ + BỘ CON TRỎ. (a) `src/chung/thiet-ke.css` (tokens màu sáng / tối, khoảng cách, bo góc, bóng, cỡ chữ; màu chủ xanh ngọc + cam nhấn, tương phản AA) dùng chung game HUD (chỉ token, không đổi bố cục) + quản trị + studio + giới thiệu; nút chuyển Sáng / Tối ở studio. (b) BỘ CON TRỎ SVG 32 px (+ `image-set` 2x 64 px, điểm nóng đúng, dự phòng từ khoá CSS): mặc định (mũi tên bo, viền trắng + bóng), chỉ (ngón tay - nút / liên kết), nắm (tay mở - kéo được), nắm chặt (đang kéo / xoay camera), đi tới (mũi tên + vòng mặt đất - game ngôi thứ nhất trên mặt đất đi được), không được (vòng gạch), chữ, vẽ (chữ thập nhỏ có tâm - studio), di chuyển (4 mũi tên), co giãn (2 chiều ngang / dọc / chéo), xoay (cung tròn), ống nhỏ giọt / cọ (studio Địa hình). Nguồn `tools/tai-nguyen/con-tro/*.svg` -> `public/con-tro/` (băm tên); `src/chung/con-tro.css` khai báo lớp; game đổi lớp theo trạng thái (rê trên mặt đất / đang kéo). Tôn trọng `forced-colors`. | vitest (bảng trạng thái -> con trỏ) + ảnh -> Pages + studio |
| **X2** | TRANG QUẢN TRỊ STUDIO. (a) ROUTER history `src/studio/dinh-tuyen.ts` (lõi thuần khớp đường dẫn -> thẻ / thẻ con, tiêu đề `<title>` theo khu vực, Back / Forward, `/#<the>` cũ -> `replaceState`); `studio-pages/_routes.json` + middleware trả `quan-tri.html` (có nonce) cho đường dẫn ĐÃ LIỆT KÊ, 404 thật cho đường lạ; `X-Robots-Tag: noindex` + meta; chưa có Access -> Access tự chặn (giữ). (b) Bố cục mới sáng: thanh trên (logo, tìm, chuyển sáng / tối, tài khoản), thanh bên nhóm thẻ (Nội dung / Người chơi / An ninh / Hệ thống) thu gọn được, thẻ KPI, bảng chuẩn (tìm, sắp xếp, phân trang dùng chung `src/studio/bang.ts`), toast, hộp xác nhận, responsive 3 mốc (>= 1280 / 768-1279 / < 768, nút >= 44 px). Không đổi nghiệp vụ / API. | vitest router + `dot-x2.mjs` (mọi đường dẫn, Back, 404) -> xem trước studio -> studio |
| **X3** | WORLD EDITOR GIAO DIỆN. Ribbon kiểu phần mềm đồ hoạ: thẻ trên cùng + nhóm có nhãn + biểu tượng SVG (bộ riêng `src/studio/bieu-tuong.ts`, nét 1.75, 20 px) + nút lớn / nhỏ, thanh truy cập nhanh (Lưu / Hoàn tác / Làm lại / Xuất bản) ở góc, thu gọn ribbon (Ctrl+F1), gợi ý phím trong tooltip; bảng THUỘC TÍNH bên phải theo đối tượng chọn (thay phần chữ ở bảng trái), dải công cụ dọc bản đồ gọn lại; thanh trạng thái (toạ độ, bắt điểm, chế độ thành phần, FPS) có nút bật / tắt bắt điểm; chủ đề sáng theo X1, khung bản đồ trung tính. Giữ mọi `data-cc` / phím; registry `ribbon-ds.ts` thêm trường biểu tượng. | vitest registry + hồi quy `dot-e1/e2` + ảnh -> studio |
| **AN1** | AN NINH - NỀN TẢNG API (đọc 20261026 mục 5, 6). Worker api: mọi tuyến ghi `/api/studio/*` đòi header `X-Studio-Csrf` (giá trị = mã băm phiên Access, lấy từ `GET /api/studio/toi`) + kiểm `Origin` đúng studio -> 403; giới hạn tần suất theo email + IP (đọc 60 / phút, ghi 10 / phút) -> 429 + `Retry-After`; kiểm đầu vào theo lược đồ (lõi thuần `src/loi/kiem-dau-vao.ts`), lỗi dạng `{ code, message }` không lộ chi tiết; RBAC tách quyền Xem An ninh / Chặn / Đổi ngưỡng (bảng vai trò D1 sẵn có, thêm quyền); NHẬT KÝ KIỂM TOÁN: migration bảng `kiem_toan` (lúc, email, hành động, đối tượng, trước, sau, ip, ua) chỉ thêm, không sửa / xoá qua API. Cập nhật `docs/openapi-studio.yaml`. | vitest + `dot-an1.mjs` (401 / 403 / 429 qua curl có / không header) -> NGƯỜI DÙNG: D1 + deploy api -> studio |
| **AN2** | AN NINH - THỜI GIAN THỰC + BIỂU ĐỒ (mục 3.A-3.D, 7). (a) Tổng hợp sẵn: migration bảng `an_ninh_gio` (giờ, nguồn máy chủ / máy khách, loại -> đếm) cộng dồn khi ghi sự kiện (upsert trong `waitUntil`) + bản theo 5 phút giữ 48 h; tuyến `an-ninh/tong-hop?tu=&den=&buoc=&nguon=` (độ phân giải tự động). (b) DO `TramAnNinh` trong `workers/phong` (WebSocket NGỦ ĐÔNG, xác thực khi bắt tay bằng vé ngắn hạn do api cấp sau kiểm Access, kiểm Origin, giới hạn 3 kết nối / tài khoản, nhịp tim 20 s); api đẩy lô sự kiện mới qua Service Binding (gộp 2 s); khách: backoff 1 -> 30 s + jitter, mất WS -> hỏi 15 s chỉ lấy phần mới (con trỏ), dừng khi ẩn tab + bù khi quay lại, nút Tạm dừng / Tiếp tục, trạng thái Trực tiếp / Đang nối lại / Mất kết nối + giờ cập nhật cuối. (c) uPlot nạp trễ: cột xếp chồng 4 loại, tooltip đủ 4 số + tổng, chú giải bấm ẩn / hiện + trục Y tự co, đường ngưỡng, kéo chọn thu phóng + đặt lại, giờ Asia/Ho_Chi_Minh, ký hiệu + nét khác nhau (không chỉ màu), skeleton / rỗng / lỗi + thử lại, hoạt cảnh 300 ms tôn trọng giảm chuyển động. (d) Bộ lọc 1 giờ / 24 giờ / Hôm nay / 7 ngày / 30 ngày / Tuỳ chỉnh + nguồn + loại + quốc gia + IP, phản ánh query URL. (e) Hàng KPI 60 phút (so ngưỡng, vàng >= 80%, đỏ >= 100%), số IP đang chặn, lượt bị chặn 24 h. | vitest (tổng hợp, backoff) + `dot-an2.mjs` (sự kiện giả hiện <= 5 s, rớt mạng) -> NGƯỜI DÙNG: D1 + deploy phong TRƯỚC rồi api -> studio |
| **AN3** | AN NINH - CẢNH BÁO + CHẶN (mục 3.E, 3.F). Ngưỡng thêm "Thông tin" + cửa sổ phút cấu hình được + cooldown (mặc định 15 phút, hoặc tăng >= 50%); vượt ngưỡng -> banner đỏ + toast giữ tới khi xác nhận, số trên thẻ "An ninh" + `(n) An ninh` ở tiêu đề, âm báo tuỳ chọn (tắt mặc định), `aria-live`; kiểm 0-100000 tại chỗ, ghi kiểm toán cũ -> mới. Danh sách chặn: bảng tìm / sắp xếp / phân trang 25 / lọc loại + trạng thái, cột số lần bị từ chối + mã CB-n, Huỷ chặn (xác nhận) + chọn nhiều huỷ hàng loạt, gia hạn nhanh; form: kiểm IPv4 / IPv6 / CIDR / ISO alpha-2 (lõi `khach-la.ts` sẵn có), nút nhanh 1 giờ / 24 giờ / 7 ngày / 30 ngày / vĩnh viễn, lý do BẮT BUỘC + mẫu (Tấn công / Gian lận / Spam / Khác); CHỐNG CHẶN NHẦM: không chặn IP của chính quản trị đang thao tác, dải riêng / loopback, DANH SÁCH CHO PHÉP (khoá `cau_hinh`), CIDR rộng hơn /16 v4 hoặc /48 v6 và chặn quốc gia / vĩnh viễn = xác nhận lần hai + phiên Access <= 5 phút; ƯỚC TÍNH ẢNH HƯỞNG (số thiết bị trực tuyến + 24 h cùng IP / dải / quốc gia). Hiệu lực <= 5 s: bộ đệm `chan_ip` 60 s -> kiểm "phiên bản danh sách chặn" (một dòng D1, TTL 5 s) rồi mới nạp lại. | vitest + `dot-an3.mjs` -> NGƯỜI DÙNG: D1 + deploy phong + api -> studio |
| **AN4** | AN NINH - HOÀN THIỆN (mục 3.D, 3.G, 11). Bảng sự kiện trực tiếp (thêm dòng đẩy qua WS, IP che theo quyền, bấm xem chi tiết; bấm cột biểu đồ -> lọc đúng mốc), màn Nhật ký kiểm toán (lọc / tìm, chỉ đọc), xuất PNG biểu đồ + CSV sự kiện (cảnh báo dữ liệu cá nhân), BÁO TELEGRAM (bí mật `TELEGRAM_TOKEN` + `TELEGRAM_CHAT` do người dùng `wrangler secret put`; gửi khi vượt ngưỡng theo cooldown, không kèm IP thô), hướng dẫn bật Google 2 bước + chính sách Access phiên ngắn cho tuyến nhạy cảm. Tài liệu bàn giao `docs/HUONG_DAN_AN_NINH.md` (cấu hình, vận hành, chặn nhầm, quay lui) + ảnh. Đo: tab mở 2 giờ không rò bộ nhớ (heap ổn định), CPU nền thấp. | vitest + `dot-an4.mjs` + đo 2 h rút gọn -> NGƯỜI DÙNG: secret + deploy api -> studio |
| **G4** | TRANG GIỚI THIỆU `3d.` LÀM LẠI BỐ CỤC. Đầu phase HỎI người dùng mô tả / ảnh mẫu / mục cần có; dùng tokens X1 + con trỏ; giữ song ngữ, 7 nền tảng, Cài như ứng dụng, nhận tin phát hành (G2), CSP / nonce, Lighthouse >= 90 di động. | `dot-g4.mjs` + Lighthouse -> Pages |
| **E3-E5** | Theo kế hoạch 23/10 mục 4 (outliner + lớp + nhóm; nhập CAD / GIS; địa hình nâng cao). E3 dùng bảng thuộc tính X3. | như kế hoạch 23/10 |
| **E6** | CHÍNH XÁC KIỂU AUTOCAD: ô nhập số động cạnh con trỏ khi vẽ / dời / xoay (chiều dài, góc, toạ độ tuyệt đối / tương đối `@dx,dz`), bắt điểm nâng cao (đầu mút, giữa, giao, vuông góc, song song, kéo dài - bật / tắt từng loại ở thanh trạng thái), OFFSET đường / vùng, CHIA đoạn đều (N phần / mỗi d m), căn / phân bố theo khung. Lõi thuần `src/loi/hinh-hoc-cad.ts`. | vitest + `dot-e6.mjs` -> studio |
| **E7** | KHỐI THAM SỐ + ĐẨY / KÉO kiểu SketchUp: loại tạo mới `khoi` (hộp / trụ / đa giác đùn, màu / vật liệu từ thư viện) trong patch (tương thích ngược, trò chơi dựng bằng cùng hàm thuần), chọn mặt -> kéo theo pháp tuyến (đổi chiều cao / đùn thêm tầng), chọn cạnh -> vát / dời; gộp vào cảnh trò chơi (một lượt vẽ / vật liệu). | vitest + `dot-e7.mjs` -> studio + Pages |

## 5. Bẫy đã biết
- Con trỏ tuỳ biến trên `canvas` game: đổi lớp CSS, KHÔNG đổi `style.cursor` mỗi khung (gây vẽ lại); chỉ đổi khi trạng thái đổi.
- Bấm để đi: `pointerup` sau kéo xoay KHÔNG được tính là bấm (đã có bài học U3 về kéo chuột trái); chạm hai ngón = thu phóng, bỏ qua.
- Vá shader địa hình / nhà: vật liệu dùng chung -> MỘT lần `onBeforeCompile` + `customProgramCacheKey`; quên khoá bộ đệm = biên dịch lại.
- History routing studio: đường dẫn mới PHẢI vào `studio-pages/_routes.json` (CSP NONCE), đừng đổi thành `/*`.
- DO WebSocket: deploy `workers/phong` TRƯỚC `workers/api` (Service Binding). Vé bắt tay ngắn hạn (60 s), không đưa JWT Access vào URL.
- uPlot không có cột xếp chồng sẵn: cộng dồn dữ liệu + `bands`/`paths.bars`; đừng kéo thêm thư viện.
- Câu chào 30 s: kiểm giới hạn chống spam ở phòng (bong bóng dài = chiếm màn người khác lâu hơn).

## 6. Tiến độ
| Phase | Trạng thái | Ghi chú |
|---|---|---|
| S1 | XONG 26/10 | Kế hoạch này; QUYET_DINH thêm dòng Giao diện studio, URL studio, Bấm để đi, Phạm vi CAD, An ninh thời gian thực. |
| H1 | CHƯA | |
| H2 | CHƯA | |
| H3 | CHƯA | |
| E2c | CHƯA | (+ dán bóng mờ, liên kết địa danh -> toà nhà) |
| R1 | CHƯA | |
| X1-X3 | CHƯA | |
| AN1-AN4 | CHƯA | |
| G4 | CHƯA | |
| E3-E7 | CHƯA | |
