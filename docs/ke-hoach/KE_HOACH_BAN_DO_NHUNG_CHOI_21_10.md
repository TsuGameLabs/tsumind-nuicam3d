# Kế hoạch BẢN ĐỒ NHÚNG ĐẦY ĐỦ + THẢ NHÂN VẬT (mã P) - yêu cầu người dùng 21/10/2026

> Trạng thái: ĐÃ CHỐT 21/10/2026 (ba lượt hỏi - mục 2). Làm theo PHASE, MỖI PHASE MỘT PHIÊN. Hết phase: tắt mọi Monitor / tác vụ nền
> của phiên, nhả lock, cập nhật mục 7 Tiến độ, ghi nhật ký, commit, viết phiếu (`./agents.sh handoff agent-game agent-game ...`), đóng phiên.
> Phiên sau: `./agents.sh brief` -> `./agents.sh inbox agent-game` -> đọc mục 2 + mục 3 + ĐÚNG mục phase của mình. KHÔNG hỏi lại điều đã chốt.
> Kế hoạch trước: `KE_HOACH_BAN_DO_NANG_CAP_21_10.md` (mã N - khung sạch, 2D MapLibre, lớp thế giới tĩnh N3, ubnd PR #1086).

## 1. Yêu cầu (nguyên ý)
- P-A: 3D ở các trang tích hợp (trungtamdieuhanh.xanuicam.vn/*) hiện ĐẦY ĐỦ mô hình / công trình / hạ tầng biên tập viên sửa ở studio,
  KHÔNG có nhân vật / phương tiện di chuyển; thêm nhãn tên + cột ánh sáng địa danh / trụ sở để người dùng hình dung, tìm mục tiêu.
- P-B: tùy chọn bật / tắt VIỀN và MÀU NỀN ranh giới giữa các ấp (viền ranh xã LUÔN hiện).
- P-C: THẢ NHÂN VẬT vào vị trí bất kỳ của bản đồ 3D -> góc nhìn thứ nhất / thứ ba, thao tác như `3d.xanuicam.vn/tham-quan`; chỉ nhân
  vật người dùng + mọi mô hình + NPC câu hỏi biên tập viên đặt; KHÔNG nhân vật / xe tự động; màn cảm ứng có đủ nút như tham-quan.
- Studio `studio3d.xanuicam.vn/studio` đồng bộ; tối ưu tốc độ, mượt nhất; 0 đồng; mỗi phase một phiên, có phiếu bàn giao.

## 2. Người dùng chốt (21/10/2026)
| Câu hỏi | Chốt |
|---|---|
| Kiến trúc thả nhân vật | **Nạp CHÍNH trò chơi trong khung** ở chế độ nhúng (không viết lại nhân vật trong bản đồ). Nút "Về bản đồ" trả đúng khung nhìn. |
| 3D (xem bản đồ) hiện gì | **Như trò chơi, bỏ thứ di chuyển**: nhà, công trình, cây rừng tự sinh, mặt đường, đèn đường, cột điện, biển báo, ruộng lúa, sông nước, cáp treo, quán chợ... Bỏ người / xe chạy tự động. (Thay chốt N3 "chỉ nhà + công trình + cây".) |
| Nhãn + cột sáng | Như trò chơi; bấm mở THẺ thông tin (tên, loại, mô tả, nút "Thả nhân vật tại đây") + sự kiện postMessage; **CÓ ô tìm kiếm**. |
| Ô tìm kiếm tìm gì | **Tất cả**: địa danh + trụ sở + 7 ấp; công trình / mô hình / điểm có tên ở studio; tọa độ (vĩ độ / kinh độ, VN-2000); tên đường OSM. |
| Ranh ấp | Nút **Lớp** trong khung, hai công tắc riêng "Viền ranh ấp" / "Màu nền ấp", áp dụng **2D + 3D + khi đang chơi**, nhớ trên máy; thêm lệnh postMessage (chỉ THÊM, v1 giữ). Ranh xã luôn hiện. |
| Phương tiện khi chơi | **Có, giống hệt trò chơi** (gọi xe + tự lái, cáp treo). Chỉ bỏ xe / người do máy điều khiển và người chơi khác. |
| Menu khi chơi nhúng | **Rút gọn** (mục 3.3). Người dùng cho phép bỏ thêm nút / tính năng nâng cao để ưu tiên trải nghiệm địa hình và tốc độ. |
| Kích thước khi chơi | Điện thoại / máy tính bảng **tự toàn màn hình** (xoay ngang nếu được); máy tính chơi trong khung + nút toàn màn hình. |
| Phạm vi | **Mọi nơi có bản đồ 3D** (trang chủ, /ban-do, /bang/dat-dai, studio Chia sẻ); trang nhúng tắt được bằng `?choi=0`. |
| NPC ở chế độ xem bản đồ | **Hiện hình đứng yên + dấu "?"** trên đầu; hỏi đáp chỉ khi đang chơi. |
| Cách thả | Nút "Thả nhân vật" ở **cả 2D và 3D** -> chạm / bấm một điểm (hình nhân vật xem trước); điểm không đứng được tự dời tới chỗ an toàn gần nhất; vào ở **góc nhìn thứ ba**, có nút đổi góc nhìn thứ nhất. |
| Studio | Người dùng giao agent chọn: **đồng bộ + xem trước nhúng** (mục 4 P5), không thêm công cụ biên tập mới; ưu tiên tốc độ. |
| Con lăn chuột (bổ sung 21/10) | Con trỏ ở TRONG vùng bản đồ (2D + 3D) -> lăn là phóng / thu bản đồ, **KHÔNG cần giữ Ctrl**; Ctrl + lăn và chụm bàn di chuột cũng phóng BẢN ĐỒ, không phóng trình duyệt. Chấp nhận: trang chủ không cuộn khi con trỏ nằm trên bản đồ. |
| Chụm hai ngón (bổ sung 21/10) | Chụm hai ngón trên bản đồ = phóng / thu BẢN ĐỒ mượt, trình duyệt / trang chủ KHÔNG phóng theo (hiện đang phóng cả trang - thiếu chuyên nghiệp). |
| Bấm ấp ở 3D (bổ sung 21/10) | 3D KHÔNG mở "HỒ SƠ ẤP": bấm vùng ấp không gửi `chonAp`; 3D ưu tiên xem ranh giới và bấm chọn công trình / trụ sở / địa danh (P3). 2D giữ như cũ. |

## 3. Kiến trúc đích
```
iframe 3d.xanuicam.vn/nhung   (giao thức postMessage v1 GIỮ NGUYÊN - chỉ THÊM lệnh / sự kiện)
 ├─ 2D MapLibre (mặc định) ──┐
 ├─ 3D xem bản đồ ───────────┤  + nút Lớp (viền ấp / nền ấp), ô Tìm kiếm, nút "Thả nhân vật"
 │    địa hình + lớp ấp + THẾ GIỚI TĨNH ĐẦY ĐỦ (cùng mô-đun dựng với trò chơi) + nhãn / cột sáng + NPC đứng yên
 └─ LỚP CHƠI (khi thả): iframe CON cùng nguồn `/nhung-choi?x&z&huong&lop=...` phủ lên khung
      = CHÍNH src/main.ts ở chế độ `nhung` (tắt người / xe tự động, không phòng nhiều người, menu rút gọn)
      khởi động SẴN (ẩn) ngay khi bấm "Thả nhân vật" -> người dùng chọn điểm xong chỉ còn gửi điểm qua postMessage cùng nguồn
```
Lý do chọn iframe con (không chuyển trang): trang bản đồ GIỮ NGUYÊN trạng thái + kênh postMessage với trang chủ (tô màu số liệu, ấp
chọn) -> "Về bản đồ" tức thì, SDK ubnd không phải phát lại lệnh; trò chơi chạy đúng mã tham-quan (không lệch hành vi). Khi đang chơi, trang
bản đồ DỪNG vẽ; máy yếu (mức Thấp / deviceMemory <= 4) thả luôn lớp thế giới tĩnh (dựng lại khi về) để không giữ hai bộ GPU.

### 3.1 Dùng chung dựng thế giới (một nguồn sự thật)
- Hiện `src/main.ts` dựng thế giới tĩnh NỘI TUYẾN (~dòng 300-900: mặt đường, ven đường đèn / cột / biển, cây rừng, ruộng, nước, rác, quán
  chợ, cáp treo, khu dân cư, sơn đất, dù / chong chóng, địa danh), còn `src/ban-do/the-gioi-tinh.ts` (N3) chỉ ghép một phần.
- P2 TÁCH thành `src/the-gioi/dung-the-gioi.ts`: `dungTheGioi(dauVao, { dong: false })` trả về các lớp (nhóm three.js + bộ cập nhật theo
  vị trí neo + vật cản cho vật lý + số đo). Trò chơi gọi với neo = nhân vật; bản đồ gọi với neo = tâm camera. `the-gioi-tinh.ts` trở thành
  lớp mỏng gọi mô-đun này. Tách KHÔNG đổi hành vi trò chơi: bài thử trò chơi hiện có + `__venDuong` / số đo `window.__tg` phải khớp trước / sau.
- Người / xe tự động / người chơi khác / mảnh vỡ / phá hủy KHÔNG nằm trong mô-đun (vẫn ở main.ts).

### 3.2 Tốc độ (0 đồng, không thư viện trả phí)
- Vẽ THEO YÊU CẦU ở chế độ xem bản đồ: chỉ render khi camera / lớp / dữ liệu đổi hoặc có hoạt ảnh (nước, cột sáng nhấp nháy giới hạn
  ~20 khung/giây) -> máy đứng yên gần 0% GPU, pin điện thoại không tụt.
- Nạp theo ô quanh tâm camera (dùng `src/loi/quan-ly-o.ts`), xa thì LOD / bỏ chi tiết nhỏ (biển báo, thùng rác chỉ trong ~400 m),
  `InstancedMesh` / `BatchedMesh` (three 0.170 có sẵn) cho mẫu lặp, frustum culling sẵn có, bộ hạ chất lượng tự động (`src/loi/chat-luong.ts`).
- Dựng nặng (hợp nhất hình học, sinh cây rừng) chia nhỏ theo khung (`requestIdleCallback` / cắt lát) - không đứng hình khi bấm 3D.
- Lớp chơi: `<link rel="modulepreload">` + khởi động ẩn khi bấm "Thả nhân vật"; dữ liệu địa hình / mô hình dùng chung bộ nhớ đệm HTTP +
  `sw.js` (cùng nguồn) nên lần nạp thứ hai gần như tức thì; Rapier WASM tải song song khi người dùng còn đang chọn điểm.
- Ngân sách: gói khởi động trò chơi <= 300 kB gzip (giữ); gói nhúng khởi động <= 250 kB; chunk dựng thế giới dùng chung đo trong cổng.

### 3.3 Chế độ chơi nhúng (`/nhung-choi`, cờ `CHE_DO = 'nhung'` trong `src/loi/`)
- GIỮ: đi / chạy / nhảy / tương tác, góc nhìn thứ ba <-> thứ nhất, gọi xe + tự lái, cáp treo, NPC hỏi đáp (KHÔNG tính điểm, KHÔNG đăng
  nhập), bản đồ nhỏ, chất lượng đồ họa, âm thanh bật / tắt, toàn màn hình, nút cảm ứng như tham-quan, nút **"Về bản đồ"**, công tắc ranh ấp.
- BỎ: người / xe tự động (`dong=0`), phòng nhiều người + `wss`, đăng nhập / tài khoản / điểm / khiếu nại, album, chế độ ảnh, quay phim,
  tour, gói ngoại tuyến, tải ngầm (`taiNgam`), hộp thư đi, chọn thời tiết / giờ (cố định BAN NGÀY quang - ưu tiên nhìn địa hình), lưu vị trí.
- Điểm vào: hàm THUẦN `diemThaAnToan(x, z, ...)` trong `src/loi/` (trên cạn, ngoài nhà / khuôn viên kín, độ dốc đứng được, trong xã) + test.
- CSP `/nhung-choi`: như `/tham-quan` NHƯNG `frame-ancestors 'self'` + các nguồn của `/nhung` (frame-ancestors xét MỌI tổ tiên); không `wss`.
- Toàn màn hình: trang `/nhung` gọi `requestFullscreen` trên khung chứa ngay trong cú bấm chọn điểm (cử chỉ người dùng) khi `pointer: coarse`;
  thử `screen.orientation.lock('landscape')`, lỗi thì thôi. ubnd thêm `allow="fullscreen; gyroscope; accelerometer; autoplay; gamepad"`.

### 3.4 Giao thức nhúng (chỉ THÊM - v1 giữ)
- Lệnh: `datLop { vienAp?: boolean, nenAp?: boolean }`, `timKiem { q }` (tùy chọn), `thaNhanVat { kinhDo, viDo }` (tùy chọn), `veBanDo`.
- Sự kiện: `lop { vienAp, nenAp }`, `chonDiaDanh { ma, ten, loai }`, `choi { dang: boolean }` (trang chủ biết để tạm ẩn chú giải nếu muốn).
- Tham số URL: `choi=0` (tắt thả nhân vật), `vien-ap=0`, `nen-ap=0`. `ranh-ap` cũ = cả viền + nền (tương thích).

## 4. Các phase (MỖI PHASE MỘT PHIÊN)

### P1 - Cử chỉ phóng không cần Ctrl + chụm hai ngón + bỏ hồ sơ ấp ở 3D + lớp ranh ấp tách viền / nền

#### P1.0 Cử chỉ (bổ sung 21/10 - làm TRƯỚC)
- Bỏ mặc định "cử chỉ hợp tác" kiểu Ctrl + cuộn (`khung-nhin.ts` dòng ~189-200, `ban-do-2d.ts` ~80-95, `cuChiHopTac` ở `main.ts`):
  - Con lăn: listener `wheel` KHÔNG thụ động trên khung bản đồ, luôn `preventDefault()` (kể cả `ctrlKey` - Chrome / Edge / Firefox coi
    Ctrl + lăn và chụm bàn di chuột là `wheel` có `ctrlKey`, chặn được phóng trình duyệt khi ta preventDefault) rồi phóng bản đồ theo con
    trỏ. Chuẩn hóa `deltaMode` (dòng / trang -> px) + gộp theo khung hình (rAF) để phóng mượt, chụm bàn di chuột (ctrlKey) dùng hệ số
    nhạy riêng. 2D: MapLibre `scrollZoom` bật, `cooperativeGestures` tắt; 3D: `khung-nhin` phóng mượt có quán tính (lerp tầm nhìn).
  - Chạm: HAI ngón = phóng / xoay / dời bản đồ NGAY (không phải chạm kích hoạt trước); chặn phóng trình duyệt bằng `touchstart` /
    `touchmove` không thụ động `preventDefault()` khi `touches.length >= 2`, `gesturestart` / `gesturechange` / `gestureend` (Safari iOS)
    `preventDefault()`, CSS `touch-action: pan-y` trên khung bản đồ (trình duyệt chỉ còn quyền cuộn dọc, KHÔNG phóng), `none` khi đã kích hoạt.
    MỘT ngón chưa kích hoạt: cuộn trang chủ như cũ (không bẫy người dùng trong khung); chạm một lần / hai ngón -> kích hoạt dời một ngón.
  - Chạm đúp một ngón: phóng vào (như Google Maps); chạm hai ngón: thu ra. `nhung.html` viewport thêm `maximum-scale=1, user-scalable=no`
    (chỉ trong khung - không ảnh hưởng trang chủ) để Android không phóng tài liệu trong iframe.
  - Lời nhắc: bỏ "Ctrl + cuộn để phóng bản đồ"; cảm ứng giữ một dòng "Dùng hai ngón để phóng / dời bản đồ" thoáng hiện khi kéo một ngón.
  - Tham số cũ `hop-tac=1` vẫn nhận (bật lại Ctrl + cuộn cho trang nào cần) - chỉ đổi MẶC ĐỊNH.
  - Lý do không làm phía ubnd: sự kiện chạm / lăn trong iframe đi vào tài liệu của iframe; chặn đúng ở đây là đủ. ubnd KHÔNG được đặt
    `pointer-events: none` hay lớp phủ trên iframe (ghi vào phiếu P6).
- Kiểm: `tools/thu/nhung.mjs` - `page.mouse.wheel` không Ctrl đổi tầm nhìn (2D zoom tăng / 3D khoảng cách giảm) và `window.scrollY` trang
  cha KHÔNG đổi; Ctrl + wheel đổi tầm nhìn bản đồ, `visualViewport.scale` trang cha = 1; giả cảm ứng CDP `Input.dispatchTouchEvent` hai điểm
  chụm -> tầm nhìn đổi, `visualViewport.scale` = 1. Thử tay trên điện thoại thật nhờ người dùng (Safari iOS + Chrome Android) sau phát hành.

#### P1.1 Bấm ấp ở 3D không mở hồ sơ ấp (bổ sung 21/10)
- `src/nhung/ban-do-3d.ts` (pointerup dòng ~83): 3D bấm vùng ấp KHÔNG gọi `o.chonAp` -> không gửi sự kiện `chonAp` -> trang chủ không mở
  "HỒ SƠ ẤP". Rê chuột vẫn tô sáng viền ấp + ô tên ấp nhỏ (không số liệu chi tiết). Lệnh `chonAp` TỪ trang chủ vẫn tô viền vàng (giữ v1).
- Bấm trong 3D dành cho công trình / trụ sở / địa danh / NPC (thẻ thông tin P3); tới P3 thì bấm chỗ trống không làm gì.
- Phòng hờ phía ubnd (ghi vào P6): `BanDoXa` bỏ qua `chonAp` khi `cheDo === '3d'` (khung cũ trong bộ nhớ đệm vẫn gửi).
- Kiểm: nhung.mjs - 3D bấm giữa ấp: KHÔNG có tin `chonAp` lên cha; 2D bấm ấp: vẫn có.

#### P1.2 Lớp ranh ấp tách viền / nền + nút Lớp
- `src/ban-do/lop-ap.ts`: tách `ranhAp` thành `vienAp` + `nenAp` (giữ `ranhAp` = cả hai); 2D `ban-do-2d.ts`: `ap-to` theo nền, `ap-vien` theo
  viền; `xa-vien` luôn hiện (bỏ khỏi công tắc người dùng; lệnh cũ `ranh-xa` vẫn nhận nhưng mặc định bật).
- Nút **Lớp** (biểu tượng) trong khung: hai công tắc, nhớ `localStorage` (try/catch), áp cả 2D / 3D; lệnh `datLop` + sự kiện `lop`
  (`src/loi/nhung.ts` + test); tham số `vien-ap` / `nen-ap`. Khi tắt nền mà có số liệu tô màu: chú giải ẩn theo.
- Kiểm: vitest, `tools/thu/nhung.mjs` (bật / tắt cả hai chế độ), nhung-that xem trước Pages; phát hành.

### P2 - Tách dựng thế giới dùng chung + 3D xem bản đồ đầy đủ (lớn; 1-2 phiên)
- Tạo `src/the-gioi/dung-the-gioi.ts` (mục 3.1); `src/main.ts` chuyển sang gọi nó TỪNG LỚP một, chạy bài thử trò chơi sau mỗi lớp lớn.
- `the-gioi-tinh.ts` gọi mô-đun mới với `dong: false`; thêm vẽ theo yêu cầu + nạp theo ô + chia khung (mục 3.2).
- Kiểm: bài thử trò chơi cũ xanh (số đo `__tg` / `__venDuong` khớp trước / sau), nhúng 3D đếm từng lớp > 0 (`data-tinh`), đo khung hình
  + thời gian tới hình đầu trên máy không card (ghi số trước / sau vào mục 7), ngân sách; xem trước Pages; phát hành.
- Nếu 2 phiên: P2a = tách mô-đun + trò chơi dùng (phát hành, nhúng chưa đổi); P2b = nhúng dùng + tối ưu.

### P3 - Nhãn + cột sáng, NPC đứng yên, ô tìm kiếm
- Nhãn / cột sáng: dùng `src/the-gioi/dia-danh.ts` (cùng hình trò chơi), tầm hiện theo độ cao camera + chống chồng chữ (`gom-cum.ts`).
- Bấm nhãn: thẻ thông tin (tên, loại, mô tả / địa chỉ từ `/api/ban-do-3d/public?kem=don-vi`), nút "Thả nhân vật tại đây" (chỗ trống
  tới P4), sự kiện `chonDiaDanh`. Ở 2D: điểm + nhãn MapLibre cùng dữ liệu, bấm cũng mở thẻ.
- NPC: hình đứng yên (`dungNhanVat` như trò chơi, dùng chung nhóm bản thể) + dấu "?" sprite; dữ liệu `/api/noi-dung` (không đáp án).
- Tìm kiếm: chỉ mục THUẦN `src/loi/tim-kiem-ban-do.ts` (bỏ dấu, khớp tiền tố + mờ đơn giản, xếp hạng theo loại; nhận dạng tọa độ
  vĩ / kinh độ và VN-2000 qua `vn2000.ts`) + test; nguồn: địa danh, trụ sở, 7 ấp, công trình / mô hình / điểm có tên trong gói thế giới,
  tên đường OSM (đã có trong dữ liệu sinh). Ô tìm có gợi ý, phím mũi tên / Enter; kết quả -> bay tới (2D / 3D) + nháy dấu.
- Kiểm: vitest, nhung.mjs (tìm "UBND", tọa độ, tên đường), xem trước; phát hành.

### P4 - Chế độ chơi nhúng (1-2 phiên)
- P4a: trang `nhung-choi.html` (vào `rollupOptions.input`) + cờ chế độ trong main.ts (mục 3.3), `diemThaAnToan` + test, khởi động ẩn chờ
  lệnh `vaoDiem` cùng nguồn, nút "Về bản đồ" (postMessage lên cha), góc nhìn thứ ba mặc định, công tắc ranh ấp trong menu rút gọn; luật
  `_headers` cho `/nhung-choi` + `/assets/*` worker nếu cần (bẫy WORKER CSP). Bài thử `tools/thu/nhung-choi.mjs` (vào, đi, gọi xe, NPC, về).
- P4b: phía `/nhung`: nút "Thả nhân vật" (2D + 3D), chế độ chọn điểm có bóng nhân vật xem trước, thẻ địa danh nối nút; iframe con phủ,
  dừng vẽ bản đồ khi chơi, thả lớp tĩnh trên máy yếu; toàn màn hình + xoay ngang trên cảm ứng; sự kiện `choi`; `?choi=0`.
- Kiểm: thử trình duyệt giả cảm ứng (đủ nút như tham-quan), nhung-that trên xem trước Pages (CSP thật: iframe con, wasm, worker) với giả
  nguồn trungtamdieuhanh; phát hành.

### P5 - Studio đồng bộ + xem trước nhúng + tinh chỉnh tốc độ
- World Editor: nút "Xem như bản đồ nhúng" (mở `/nhung?che-do=3d` của bản nháp đang sửa nếu được, không thì bản đã xuất bản) + công tắc
  viền / nền ấp giống khung nhúng; trang Chia sẻ: thêm tùy chọn `choi`, `vien-ap`, `nen-ap` vào mã nhúng.
- Bài thử đối chiếu TỪNG LOẠI đối tượng studio (nhà vẽ, sửa cao, công trình 9 mẫu + khuôn viên, tham số, mô hình đặt thêm, rải, vùng,
  điểm, NPC) -> có trong nhúng 3D và trong chế độ chơi.
- Tinh chỉnh theo số đo P2-P4 (Lighthouse trang nhúng, khung hình máy yếu, bộ nhớ khi chơi); phát hành Pages + studio.

### P6 - Đồng bộ ubnd + kiểm production (ngắn)
- PR ubnd (worktree riêng, không `git add -A`): SDK mới (lệnh / sự kiện mục 3.4), iframe `allow` (mục 3.3), nút / chú giải phản ứng sự kiện
  `choi` nếu cần, `BanDoXa` bỏ qua `chonAp` khi đang 3D (P1.1), không lớp phủ / `pointer-events: none` trên iframe (P1.0); phiếu cho agent
  ubnd; NGƯỜI DÙNG merge (auto mode chặn merge).
- Nếu P1 đã phát hành mà trang chủ vẫn phóng khi chụm: kiểm ubnd có lớp phủ trên iframe hoặc iframe quá nhỏ (ngón tay chạm ra ngoài khung).
- Đo production từ ngoài (tệp chỉ có ở bản mới, CSP / frame-ancestors `/nhung-choi`, nhung-that production); nhờ người dùng xem phần sau SSO.
  Đóng kế hoạch P.

## 5. Ước lượng phiên
P1 (1; nếu dài thì P1.0 + P1.1 một phiên, P1.2 phiên sau) · P2 (1-2) · P3 (1) · P4 (1-2) · P5 (1) · P6 (1) = 6-8 phiên.

## 6. Rủi ro / bẫy biết trước
- Tách dựng thế giới khỏi main.ts (P2) dễ hồi quy trò chơi: tách từng lớp, đo số trước / sau, phát hành tham-quan riêng trước khi nhúng dùng.
- Hai ngữ cảnh WebGL khi chơi trên điện thoại: dừng vẽ + thả lớp tĩnh bản đồ; đo bộ nhớ trên máy yếu.
- frame-ancestors của iframe con xét MỌI tổ tiên; worker / wasm theo CSP của chính tệp (bẫy WORKER CSP, KTX2) -> BẮT BUỘC thử bản xem trước Pages.
- Toàn màn hình / khóa xoay / con quay hồi chuyển trong iframe cần `allow` phía ubnd - thiếu thì vẫn chơi được trong khung (không lỗi).
- Pointer lock (góc nhìn thứ nhất trên máy tính) trong iframe không sandbox: được phép mặc định; kiểm lại khi ubnd đổi thuộc tính iframe.
- Gói khởi động trò chơi sát trần 300 kB: cờ chế độ nhúng không được kéo thêm mã; phần riêng nhúng nạp trễ.
- Máy dùng chung với agent ubnd: KHÔNG `pkill` theo tên; không chạy build / trình duyệt khi ubnd báo đang chạy cổng.

## 7. Tiến độ
| Phase | Trạng thái |
|---|---|
| P1 | XONG 21/10/2026 - production `2a0603b4` (xem trước `512a34ca`: nhung-that đạt dưới CSP thật), studio `3ad4ab2e`. Cử chỉ mặc định `cuChi: 'nhung'` (`src/loi/nhung.ts`): lăn / Ctrl + lăn / chụm bàn di chuột phóng BẢN ĐỒ (3D tự phóng mượt theo con trỏ, có quán tính - `khung-nhin.ts`; 2D MapLibre `cooperativeGestures` CHỈ cho chạm, bỏ yêu cầu Ctrl của con lăn), hai ngón phóng / dời ngay (3D: phát lại pointerdown ngón đầu cho MapControls, hai ngón = DOLLY_PAN), chạm đúp phóng vào, chạm hai ngón thu ra; tài liệu khung chặn touch >= 2 ngón / gesture* / wheel + viewport `user-scalable=no`; `?hop-tac=1` = kiểu cũ, `?cuon=tu-do` giữ. 3D bấm vùng / nhãn ấp KHÔNG gửi chonAp (nhãn = bay tới), ô rê chỉ tên ấp. `vien-ap` / `nen-ap` tách (`chuanLop`, `ranh-ap` = cả hai), nút Lớp (#nut-lop, hai công tắc, nhớ `localStorage` khóa `nhung-lop-ap`), lệnh `datLop { vienAp, nenAp }`, sự kiện `lop`, `sanSang.lop`; 2D lớp bắt chuột trong suốt `ap-cham` + viền rê; chú giải ẩn khi tắt nền. SDK: `datRanhAp`, `urlNhung({ hopTac, vienAp, nenAp })`, sự kiện `lop` (CHÉP sang ubnd ở P6). Bài thử `tools/thu/nhung.mjs` nhóm nhung / 3d-cu-chi / cham / lop / hop-tac / cap-nhat xanh. Chưa thử tay trên điện thoại thật - nhờ người dùng (Safari iOS + Chrome Android). |
| P2 | XONG 22/10/2026 - production `f571ce4e` (xem trước `39ecd06a`: nhung-that đạt - 20 công trình, 804 nhà mẫu, 648 đèn dưới CSP thật; trò chơi 895 nhà mẫu, 0 vi phạm). BẪY gặp ở xem trước: chunk `mo-hinh` (nạp trễ) phụ thuộc chunk ĐIỂM VÀO `tham-quan` (Rollup gom mô-đun nhân vật dùng chung vào đó) -> trang nhúng nạp = chạy main.ts trò chơi -> mô hình không hiện, máy dev không thấy. Sửa `manualChunks` -> `nhan-vat-chung`; cổng `ngan-sach.mjs` kiểm không trang nào nạp chunk điểm vào của trang khác. Một phiên, P2a + P2b gộp. `src/the-gioi/dung-the-gioi.ts`: `chuanBiTheGioi` (nước studio, công trình tham số, chỉ mục đường, khoét lòng hồ, địa danh) + `dungTheGioi` (mọi lớp tĩnh - mã CHUYỂN NGUYÊN VĂN từ main.ts bằng script theo khoảng dòng, ~380 dòng). Trò chơi: số đo `__quetLanDuong` / `__venDuong` / `__theGioi` / `__do` (790 nhà mẫu, 613 đèn, 71.678 cây, 806 vật cản, 112 hình) KHỚP TUYỆT ĐỐI trước / sau; khoi-dong-an-toan + dot9-q11 + dot9-q13 xanh; nhân vật / xe nạp SONG SONG với lớp thế giới như cũ. Nhúng 3D: `the-gioi-tinh.ts` gọi chính mô-đun (`dong: false`, `giuThem = laMoHinhTinh`, `ranhDo: false`) - đường + vạch + hè, cột điện + dây, đèn, nhà mẫu, cây rừng, công trình, cột sáng + nhãn địa danh, cáp treo, nước, ruộng / cỏ / rác khi nhìn gần; neo = tâm nhìn, tầm cây / nhà theo khoảng cách camera (trần theo mức đồ họa); lòng hồ khoét -> dựng lại lưới đất; VẼ THEO YÊU CẦU (đứng yên: 20 khung/giây khi có hoạt ảnh nước / cáp, bộ Tự động chỉ đo khi vẽ liên tục); nhường luồng giữa các lớp nặng (`nghi`). Đo máy không card: sẵn sàng 2,6 giây (không đổi), lớp đầy đủ xong ~28 giây sau (trước: lớp N3 ~10 giây) - máy thật nhanh hơn nhiều; cần đo lại trên điện thoại (P5). |
| P3 | XONG 22/10/2026 - production (xem nhật ký; xem trước `75a7f721`: nhung-that đạt, 39 địa danh + chỉ mục 81 mục trên dữ liệu thật, 0 vi phạm CSP). KHÁC kế hoạch: nhãn + cột sáng là DOM cỡ cố định (`src/ban-do/nhan-dia-danh.ts`, kiểu nhãn trò chơi) dùng chung 2D + 3D thay cho sprite của `dia-danh.ts` (sprite tính theo mét - nhìn từ vài km biến mất; sprite vẫn trong lớp tĩnh nhưng ẩn ở bản đồ); tránh đè bằng `nhanKhongChong` với bề rộng đo thật; chỉ hộp tên nhận bấm (cột sáng không che nhãn dưới). Thẻ thông tin + `chonDiaDanh`; nút "Thả nhân vật tại đây" có sẵn, ẩn tới P4. NPC (gói `/api/noi-dung`): hình đứng yên + dấu "?" chỉ ở 3D (2D không). Tìm kiếm `src/loi/tim-kiem-ban-do.ts`: không dấu, khớp đầu / đủ từ / chuỗi con / mờ, xếp theo loại, bỏ trùng; tọa độ vĩ / kinh độ (hai thứ tự, dấu phẩy thập phân) + VN-2000 An Giang đổi ngược bằng Newton (< 1 mm); nguồn: địa danh + trụ sở, 7 ấp, đường OSM + đường / công trình tham số / mô hình / hạ tầng có tên trong gói studio (chỉ mục dựng lần đầu dùng). Lệnh `timKiem { q }` (trả JSON), SDK `timKiem`. Bài thử nhung.mjs nhóm `p3` (2D + 3D, NPC giả bằng route). |
| P4 | XONG 22/10/2026 (P4a + P4b một phiên) - production `6238c34b` (xem trước `6b321e9f`: nhung-that đạt cả bước thả nhân vật - trò chơi chạy trong khung con 3 tầng dưới CSP thật). KHÁC kế hoạch: KHÔNG thêm `nhung-choi.html` (trùng 461 dòng, tách chunk điểm vào) - `/nhung-choi` là VIẾT LẠI sang trang trò chơi (Pages `_redirects` `/nhung-choi /tham-quan 200`, Vite plugin ở máy dev), `main.ts` nhận chế độ theo đường dẫn (`laCheDoNhung`). BẪY: đích `/tham-quan.html` bị Pages chuẩn hóa thành 308 -> trình duyệt sang `/tham-quan` (CSP frame-ancestors 'none') -> khung trắng; máy dev không thấy. Chế độ chơi: không người / xe / quán có người, không phòng nhiều người, 10:30 cố định + trời quang, không lưu / đọc vị trí, không màn hướng dẫn / tạo nhân vật, menu rút gọn (CSS `data-che-do`), nút "Về bản đồ"; `diemThaAnToan` (xoắn ốc 3 m tới 400 m: trong xã, không nước, dốc < 0,55, không trên mái). Bản đồ: nút "Thả nhân vật" (2D + 3D), chọn điểm (bóng nhân vật theo chuột, chạm không kéo), khung con khởi động sẵn (hủy = gỡ), bản đồ dừng vẽ khi chơi, về thì gỡ khung con (trả GPU) và giữ khung nhìn; cảm ứng: toàn màn hình + khóa ngang (lỗi thì thôi). Chưa làm: thả lớp tĩnh bản đồ trên máy yếu khi đang chơi (bản đồ đã dừng vẽ; theo dõi bộ nhớ ở máy thật), công tắc ranh ấp trong trò chơi (trò chơi chưa có lớp ranh ấp). |
| P5 | XONG 22/10/2026 - studio `00698caf`: World Editor "Xem như bản đồ nhúng" (bản đã xuất bản - nháp chỉ ở máy biên tập); trang Chia sẻ thêm "Xã lân cận", "Cho thả nhân vật", `allow` iframe đủ quyền chơi, mã React truyền các tùy chọn, mô tả giao thức mới. Bài thử nhung.mjs nhóm `studio`: công trình tham số / rải / vùng / hạ tầng tuyến / mô hình đặt thêm / tên công trình (tìm kiếm) có mặt ở CẢ nhúng 3D lẫn chế độ chơi. Tốc độ: vẽ theo yêu cầu + nhường luồng (P2), nạp trễ vành (R3); đo máy thật (Lighthouse, điện thoại) còn chờ người dùng / R5. |
| P6 | MÃ XONG 22/10/2026, CHỜ NGƯỜI DÙNG MERGE - PR ubnd #1090 (`feat/ban-do-xa-p6`, worktree riêng): `banDoXa.ts` chép nguyên SDK mới (sha256 trong dòng đầu), `BanDoXa` bỏ qua `chonAp` khi khung 3D, `allow` iframe thêm gamepad / autoplay / gyroscope / accelerometer (KHÔNG nới Permissions-Policy của trungtamdieuhanh - cảm biến / autoplay vẫn bị trang chủ chặn, toàn màn hình + tay cầm dùng được), test mới; `verify-local.sh --push` xanh (backend chạy lại sau khi liên kết `.env` vào worktree - lỗi đầu là thiếu `.env`, không do mã). `gh pr merge` bị auto mode chặn -> người dùng merge. Không lớp phủ / `pointer-events: none` trên iframe. |
