<img src="public/tsumind-logo-64.webp" alt="" width="32" height="32" />

# Núi Cấm 3D

Trò chơi khám phá xã Núi Cấm, An Giang trong thế giới 3D dựng từ địa hình thật (DEM, OpenStreetMap, ảnh vệ tinh), chạy ngay trong trình duyệt.

Một sản phẩm của [TsuMIND](https://tsumind.com).

- **Hạng sản phẩm**: A - web có tài khoản (studio quản trị đăng nhập; người chơi không cần đăng ký) - `AUTH_AND_ACCOUNT.md` mục 1.
- **Tên miền**: `https://nuicam3d.tsumind.com` (trò chơi), `https://studio-nuicam3d.tsumind.com` (studio) - nguồn duy nhất
  `src/loi/ten-mien.ts`; chuyển đổi từ tên miền cũ: `docs/CHUYEN_TEN_MIEN_TSUDEV.md`.
- Luật cho agent / người phát triển: `AGENTS.md`. Quyết định đã chốt: `QUYET_DINH.md`. **CHƯA được công bố**: ranh giới còn là dữ
  liệu tạm, mọi trang mang `noindex`.

## App Android

`app/` là vỏ Flutter; trò chơi là bản web đóng sẵn trong APK. Dựng thử:

```bash
npm ci && npm run build:app                     # bản web -> app/goi-web/web
cd app && flutter pub get && flutter test
flutter build apk --release --split-per-abi --target-platform android-arm,android-arm64
```

Trước mỗi bản phát hành, nếu Studio vừa xuất bản: `CHROME=<chrome> node tools/dong-goi/chup-du-lieu-app.mjs`.

## Chạy

```bash
npm install
npm run geo        # (tuỳ chọn) dựng lại địa hình từ dữ liệu mở - kết quả đã có sẵn trong public/data/
npm run anh        # (tuỳ chọn) dựng lại ảnh vệ tinh Sentinel-2
npm run osm        # (tuỳ chọn) lấy lại hồ + địa danh từ OpenStreetMap (máy chủ Overpass hay quá tải - script tự thử lại)
npm run dev        # http://localhost:3010  (trang giới thiệu) -> "Vào tham quan 3D"
npm test           # 102 phép thử, phần lớn chạy trên dữ liệu thật của xã
npm run build      # tsc + vite build -> dist/
```

## Đã có

**Giai đoạn 0**
- Địa hình thật toàn xã từ Copernicus DEM GLO-30: lưới 590 x 325 điểm, bước 30 m, hệ UTM 48N, đỉnh núi Cấm 703 m.
- Ranh giới (tạm, OSM): viền đỏ nét đứt bám địa hình; nhân vật không ra khỏi xã, có cảnh báo.
- Nhân vật mẫu (tạm, dựng bằng khối) điều khiển bằng Rapier: đi, chạy, nhảy, leo dốc tới 45 độ, trượt khi dốc hơn 50 độ.
- Điều khiển bàn phím + chuột; cần điều khiển ảo và nút Nhảy / Chạy trên màn cảm ứng.
- Trang giới thiệu tĩnh có chữ + JSON-LD; tiêu đề bảo mật `public/_headers`.

**Giai đoạn 1 (12/10/2026 đêm)**
- **Ảnh vệ tinh** Sentinel-2 (03/02/2026, 10 m) phủ lên địa hình - `npm run anh`. (Mây đã vá ở Giai đoạn 3.)
- **Địa hình chia ô + 4 mức chi tiết** (ô 1,9 km, có váy che khe): 383 nghìn -> 39-50 nghìn tam giác mỗi khung hình.
- **Rapier nạp động**, tách khỏi gói đầu: gói chính 526 kB (137 kB gzip), Rapier 2,06 MB (762 kB gzip) nạp song song.
- **Hồ nước + BƠI**: Hồ Thuỷ Liêm (OSM, mực 511,5 m lấy từ trung vị DEM bên trong hồ). Lòng hồ GIẢ ĐỊNH (không có dữ liệu đo
  sâu mở): sâu dần từ bờ, tối đa 4 m. Nước sâu hơn 1,3 m thì nhân vật nổi và bơi; lên bờ tự đứng lại.
- **26 địa danh SƠ BỘ từ OSM** (Tượng Phật Di Lặc, Chùa Vạn Linh, Thiền viện Trúc Lâm, các vồ...) - `npm run osm`: cột mốc +
  nhãn tên, bảng thông tin khi tới gần 30 m, hộp "Địa danh" để dịch chuyển nhanh. ⚠️ Danh sách TẠM, chưa ai duyệt.
- **Bản đồ nhỏ** tự vẽ từ dữ liệu của dự án (độ cao tô bóng, ranh giới, hồ, địa danh, mũi tên vị trí).
- Bắt đầu ở cổng KDL Lâm Viên Núi Cấm, nhìn về phía núi.
- **Mức đồ hoạ** Thấp / Vừa / Cao / Tự động (hộp "Cài đặt", lưu ở máy người dùng). Tự động đoán theo cấu hình máy rồi tự hạ
  một bậc khi dưới 24 khung/giây suốt 4 giây. Mức quyết định tỉ lệ điểm ảnh, khoảng cách đổi mức chi tiết, tầm nhìn, tầm nhãn.
- **Bản đồ lớn**: bấm bản đồ nhỏ để mở; bấm một điểm trong ranh giới để dịch chuyển tới đó.
- **Phương án dự phòng** (mục 10.3): trình duyệt không có WebGL 2 thì hiện bản đồ 2D + danh sách địa danh, không để trang trắng.
- Lỗi đã sửa trong lúc thử: bộ kéo-xoay camera giành quyền con trỏ trên cả màn hình nên mọi nút giao diện bấm không ăn.

**Giai đoạn 2 (13/10/2026)**
- **Tạo nhân vật** (mở tự động ở lần đầu, nút "Nhân vật" về sau): nam/nữ, dáng, chiều cao, màu da, kiểu và màu tóc, 4 bộ trang
  phục đã chốt (du khách, trekking, áo bà ba, áo dài) + màu. Lưu trên thiết bị. Hình là bản dựng TẠM bằng khối.
- **Hoạt ảnh** bước đi / chạy / bơi; **ngày đêm** (mặc định theo giờ của thiết bị; kéo thanh trượt để đặt giờ; hoặc tự trôi, một ngày = 24 phút; `?gio=18.5` ép giờ).
- **Cây tự sinh** theo ảnh vệ tinh (rừng tối xanh -> cây rừng, tre; chân núi -> xoài, dừa; thốt nốt rải trên đồng): 71.600 cây,
  vẽ theo ô 480 m trong tầm của mức đồ hoạ.
- **Đường** (215 đoạn, 97 km) và **nhà** (14 công trình) từ OSM - khối đơn giản. `npm run duong`.
- **Chi tiết mặt đất khi nhìn gần** (hoạ tiết nhiễu nhân vào ảnh vệ tinh), **âm thanh môi trường** tổng hợp (gió, nước; bật ở
  Cài đặt), **chụp ảnh** (lưu PNG).
- **Địa danh từ máy chủ**: danh sách chính thức (từ 17/10/2026 sửa ở studio, D1 của Worker riêng), đọc qua
  `GET /api/ban-do-3d/public` - Pages Function `functions/api/[[path]].js` chuyển ĐÚNG các tuyến đã liệt kê sang Worker. Bảng thông tin hiện đoạn giới thiệu + liên kết bài viết. Máy chủ hỏng / rỗng thì lùi về `poi.json`.
- Lỗi đã sửa: khung hình đầu có bước thời gian ÂM trên máy chậm làm nhân vật rơi xuyên mặt đất ở điểm xuất phát.

**Giai đoạn 3 (13/10/2026)**
- **Phương tiện**: đi bộ, xe đạp, xe máy, ô tô du lịch (phím X) - mô hình tạm bằng khối, đổi tốc độ và tư thế; xuống nước sâu tự
  xuống xe. Cáp treo chưa làm (chưa có dữ liệu tuyến - quyết định 12/10).
- **Camera** thứ ba / thứ nhất / bay tự do (phím V); **tay cầm game** (Gamepad API); phím tắt M, Tab, H, F, Esc.
- **Thời tiết** trời quang / sương mù / mưa; **người qua lại** (24 nhân vật quanh các địa danh) và **xe chạy trên đường** (12
  xe trên các tuyến OSM dài nhất); **cỏ và cây bụi** quanh người chơi (tất định theo ô 5 m). Mức Thấp tắt cả ba lớp này.
- **Tham quan tự động** qua các địa danh theo thứ tự gần nhất kế tiếp; **chế độ kiosk** `?kiosk=1` tự chạy tour khi không ai chạm.
- **Sổ tay**: địa danh đã ghé (điểm danh + danh hiệu), yêu thích, ô tìm không dấu; **chia sẻ vị trí** bằng liên kết `?x=&z=`.
- **Thuyết minh** bằng giọng đọc của trình duyệt; **chụp ảnh có khung** "Núi Cấm - An Giang"; **ẩn giao diện** (phím F).
- **Hai ngôn ngữ** Việt / Anh (`?lang=en` hoặc Cài đặt); phép thử soát mọi chuỗi đều có bản dịch. Chọn trong Cài đặt thì trang
  mở lại với `lang=` đã gỡ khỏi URL - tham số URL thắng lựa chọn đã lưu, nên nạp lại nguyên URL là kẹt ở ngôn ngữ cũ.
- **Ghi nhớ vị trí** (13/10/2026): vị trí, hướng, phương tiện, góc nhìn ghi vào máy mỗi 5 giây và lúc rời trang. Lúc vào: liên
  kết chia sẻ `?x=&z=` -> vị trí đã lưu -> trụ sở UBND xã (tìm theo tên trong dữ liệu) -> cổng khu du lịch. Kiosk không đọc, không ghi.
- **Ảnh vệ tinh không mây**: nền 03/02/2026, 9,7% điểm ảnh (mây + bóng mây) vá bằng mẫu trung vị của 8 lượt bay khác.
- **Riêng tư và trợ năng**: hướng dẫn nhanh lần đầu, nút Thoát kẹt, nút Xoá dữ liệu của tôi, tôn trọng "giảm chuyển động".
- **Bộ đệm ngoại tuyến** (`public/sw.js`): lần vào thứ hai không tải lại dữ liệu; mất mạng vẫn mở được.

**Mô hình thật dựng bằng Blender chạy ngầm (13/10/2026)** - `tools/blender/`, `npm run mo-hinh`, không ai phải mở Blender
- **Nhân vật nam / nữ có khung xương** (MakeHuman qua MPFB2, tài nguyên CC0): nối với màn tạo nhân vật - giới tính, chiều cao,
  dáng, 5 tông da, 4 kiểu tóc + màu, 4 trang phục (áo thun, trekking, áo bà ba, áo dài có tà) + màu. Quần áo dựng từ chính lưới
  thân nên không lòi da khi cử động. Hoạt ảnh viết bằng mã: đứng, đi, chạy, bơi, ngồi xe. Người qua lại cũng dùng bộ này.
- **Cây**: thốt nốt, dừa, xoài, tre, cây rừng (460-830 tam giác). Chỉ cây quanh người chơi (Vừa 70 m, Cao 130 m) là mô hình thật;
  cây xa và mức Thấp vẫn là hình khối - vẽ mô hình thật cho mọi cây trong tầm là 818 nghìn tam giác mỗi khung hình.
- **Khu dân cư**: 900 nhà mẫu (nhà phố, nhà cấp 4, nhà tôn, quán ven đường; nhà sàn đã bỏ 13/10/2026) đặt dọc đường OSM ở chỗ ảnh vệ
  tinh cho thấy đất xây dựng, quay mặt ra đường, mỗi căn một màu sơn. ⚠️ Là MINH HOẠ khu dân cư, không phải bản đồ nhà thật.
- Tệp nào nạp hỏng thì thứ đó dùng lại hình khối; `?mau-moi=0` tắt hẳn để so sánh. Tam giác mức Vừa: 94 -> 145 nghìn.
- CHƯA có mô hình thật: tượng Phật Di Lặc, điện thờ, tháp (cần quét tại chỗ - không dựng tượng thờ bằng phỏng đoán). Xe, chùa, cổng
  chào đã có mẫu chung từ đợt 13/10 (xem dưới).

**Đợt nâng cấp 13/10/2026 (8 phase - `KE_HOACH_NANG_CAP_13_10.md`)**
- **Cơ quan, đơn vị** (Phase 2; nay sửa ở studio): bản đồ đọc thẳng danh sách đơn vị của bản đồ
  2D qua `GET /api/ban-do-3d/public?kem=don-vi`. Mặc định CHỈ tên, địa chỉ, giờ làm việc; số điện thoại và danh bạ chỉ có khi cán bộ
  bật riêng từng đơn vị ở studio (máy chủ lọc ở SQL - trang không nhận rồi tự giấu). Đơn vị chung toà nhà gộp một
  điểm; dòng địa danh nhập tay trùng với một đơn vị tự nhường chỗ (không xoá gì ở máy chủ). Loại mới: cơ quan, công an, y tế,
  trường học, chợ.
- **Nhân vật** (Phase 3): tìm ra gốc rễ của "tay cong" - khung xương là cỡ người mặc định 1,67 m gắn vào lưới người Việt thấp hơn
  ~12% (`detailed_helpers=False` của MPFB bỏ luôn các mốc đặt khớp): khớp vai nằm ngang tầm mắt. Nay khung xương khớp lưới; mọi
  hoạt ảnh tính tay từ tư thế xuôi sát thân. Thêm **trang phục Khmer giản lược** (xà rông, áo, khăn krama rằn - MINH HOẠ, sửa khi có
  người am hiểu góp ý) và **6 cử chỉ** (gãi đầu, giật mình, vẫy tay, nhìn quanh, bước vội, trò chuyện).
- **Phương tiện** (Phase 4): 7 mô hình xe (xe đạp, xe đạp điện, xe máy, xe máy điện, ô tô 7 chỗ, xe điện du lịch, xe khách 16 chỗ),
  mỗi xe khai mốc yên / tay lái / chỗ để chân; người lái được đặt bằng **IK hai xương** - xương chậu vào yên, tay lên tay lái (ngả
  lưng khi ghi-đông xa), chân lên gác, xe đạp thì chân quay theo bàn đạp. Ngồi ô tô không còn bị ẩn.
- **Đám đông và giao thông** (Phase 5): tới 140 người + 30 xe tự động (theo mức đồ hoạ), loại và màu ngẫu nhiên tất định. Xe đi bên
  phải, **nhường** người và xe khác; người gặp nhau thì dừng chào / trò chuyện, thấy xe người chơi lao tới thì giật mình rồi bước
  vội tránh; người chơi lái xe gặp người / xe phía trước thì xe dừng. Mô hình thật chỉ cho 5-9 người gần nhất, còn lại là hình khối.
  `?dong=0` tắt lớp này (đo hiệu năng).
- **Công trình công cộng** (Phase 6): trụ sở UBND, văn phòng ấp, công an, trạm y tế, trường học, chợ, chùa Khmer, chùa Bắc tông,
  cổng chào - đặt theo kiểu của đơn vị / tên địa danh, quay mặt ra đường gần nhất. ⚠️ Là MẪU CHUNG theo kiểu thường gặp, dựng từ
  hiểu biết chung về kiểu dáng (chưa đối chiếu ảnh thực địa từng công trình); biển tên để trống. Tượng, điện thờ, tháp vẫn là cột
  mốc - không dựng phỏng đoán.
- **Giao diện** (Phase 7): bộ biến thiết kế ở `:root`, biểu tượng SVG nội tuyến, **menu thả xuống** cho phương tiện / góc nhìn / thời
  tiết (bàn phím: mũi tên, Home, End, Enter, Esc), Cài đặt chia 5 nhóm, bố cục điện thoại (thanh trên chỉ còn biểu tượng, vùng bấm
  từ 39 px).

## Kết quả đo (13/10/2026)

| Chỉ số | Giai đoạn 0 | Giai đoạn 1-2 | Giai đoạn 3 | Chỉ tiêu (mục 10.1) |
|---|---|---|---|---|
| Tam giác mỗi khung hình | 383.420 | 87.000 - 91.000 (Vừa) | 38.000 (Thấp) · 94.000 (Vừa) · tới 287.000 (Cao, giữa rừng) | - |
| Lượt vẽ mỗi khung hình | - | - | 52 (Thấp) · 87 (Vừa) | <= 300 (Thấp), <= 800 (Cao): ĐẠT |
| Tải ban đầu | 2,55 MB | 526 kB + Rapier 2,06 MB | toàn bộ `dist/` 3,4 MB (JS 578 kB + Rapier 2,06 MB + dữ liệu 0,75 MB) | <= 15 MB: ĐẠT |
| Bộ nhớ JS sau 4 vòng (32 lần dịch chuyển, 24 lần đổi nhân vật, đổi mức + thời tiết) | - | - | 44 -> 46 MB, không tăng dần | không rò rỉ: ĐẠT trên máy thử |
| Tốc độ khung hình | 2-3 | 1-3 | 2-9 | ⚠️ Chromium không đầu dựng hình bằng PHẦN MỀM - KHÔNG đại diện; phải đo máy thật |
| Phép thử tự động | 6 | 29 | 49 | - |

**Sau đợt 13/10 (đo tại trụ sở UBND - khu đông công trình, người, xe nhất; Chromium không đầu):**

| Mức | Tam giác | Lượt vẽ | Người hiện (mô hình thật) | Bộ nhớ JS trước -> sau 12 lượt dịch chuyển + đổi xe |
|---|---|---|---|---|
| Thấp | 89.920 | 91 | 0 | 64 -> 65 MB |
| Vừa | 181.528 | 185 | 6 (2) | 66 -> 69 MB |
| Cao | 339.223 | 350 | 11 (4) | 69 -> 71 MB |

Lượt vẽ vẫn trong chỉ tiêu (<= 300 Thấp, <= 800 Cao). Lớp người + xe tự động chiếm ~30 nghìn (Vừa) / ~57 nghìn (Cao) tam giác
(`?dong=0` để so). Máy của người quản lý dự án đo 60 khung/giây ở 165-183 nghìn tam giác TRƯỚC đợt này; mức Cao nay nặng hơn rõ -
"Tự động" sẽ tự hạ nếu dưới 24 khung/giây. ⚠️ Điện thoại và máy thật SAU đợt này CHƯA đo. Phép thử: 102 đơn vị + 6 tệp trình duyệt.

**Sau đợt 3 (15/10/2026, `tools/thu/do-hieu-nang.mjs`; Chromium không đầu, đứng yên 4 giây trò chơi):**

| Mức | Chỗ | Tam giác | Lượt vẽ | Bóng | Khóm lúa | Sẵn sàng (s) | Bộ nhớ JS |
|---|---|---|---|---|---|---|---|
| Thấp | trụ sở / ruộng / ga cáp treo | 171.632 / 194.503 / 155.847 | 151 / 134 / 130 | - | 0 | 18 | 98 MB |
| Vừa | trụ sở / ruộng / ga cáp treo | 394.663 / 415.029 / 384.646 | 233 / 190 / 217 | 1024 | 426 | 21 | 99-102 MB |
| Cao | trụ sở / ruộng / ga cáp treo | 599.846 / 613.897 / 591.477 | 339 / 338 / 318 | 2048 | 1.091 | 21-22 | 99-102 MB |

Lượt vẽ trong chỉ tiêu (<= 300 Thấp, <= 800 Cao). Số tam giác Vừa / Cao gồm cả lượt vẽ bản đồ bóng (vẽ cảnh lần hai từ phía mặt
trời). Lớp nặng nhất ở mức Thấp là lưới đường (89 nghìn, toàn xã) và khu dân cư (41 nghìn) - `tools/thu/do-lop.mjs <mức>` in bảng
tam giác theo lớp. Đèn đường + cột điện + lan can chỉ vẽ trong 200 / 320 / 480 m quanh người chơi. ⚠️ Máy thật / điện thoại sau
đợt 3 CHƯA đo.

## Nghiệm thu theo mục 13 của kế hoạch

| Tiêu chí | Trạng thái |
|---|---|
| 13.1 Tạo nhân vật nam / nữ, lưu và nạp lại | ĐẠT (phép thử + trình duyệt) |
| 13.1 Đi / chạy / nhảy, bám địa hình, không kẹt vĩnh viễn | ĐẠT (có nút Thoát kẹt) |
| 13.1 Không ra ngoài ranh giới (từ đợt 4: tối đa 100 m ngoài ranh, có cảnh báo hai bậc) | ĐẠT (kể cả camera bay, dù và liên kết chia sẻ) |
| 13.1 Địa danh đúng vị trí, mở đúng thông tin, liên kết bài viết | Mã ĐẠT; NỘI DUNG chờ cán bộ rà soát 26 địa danh |
| 13.1 Dịch chuyển nhanh, bản đồ nhỏ / lớn, tìm kiếm | ĐẠT |
| 13.1 Ngày đêm, thời tiết, âm thanh, bật tắt từng thứ | ĐẠT |
| 13.1 Chế độ nhẹ và phương án dự phòng | ĐẠT |
| 13.1 quantri.: thêm / sửa / xoá / ẩn địa danh, nhật ký, phân quyền | ĐẠT cho địa danh; tuyến tham quan soạn tay và vùng cấm CHƯA có (tour hiện tự xếp) |
| 13.1 Trang giới thiệu có SEO; liên kết từ thongtin. | Chữ + JSON-LD có; liên kết và gỡ `noindex` CHỜ duyệt công bố |
| 13.2 Tốc độ khung hình trên bộ thiết bị thử | CHƯA ĐO - cần thiết bị thật (mục 13.5) |
| 13.2 Không rò rỉ bộ nhớ; lần hai nhanh nhờ bộ đệm | ĐẠT trên máy thử; iOS Safari chưa đo |
| 13.3 Ảnh chụp 10 góc do người quản lý duyệt | CHỜ người quản lý; hình còn là khối tạm |
| 13.4 `LICENSES.md` + ghi nguồn trên trang; không dữ liệu thương mại | ĐẠT |
| 13.4 Ranh giới và nội dung được người có thẩm quyền duyệt | CHỜ - vì vậy mọi trang còn `noindex` + nhãn "BẢN THỬ KỸ THUẬT (đang phát triển)" |

## Việc còn lại

**Đợt 4 (từ 16/10/2026): kế hoạch tổng thể 38 phase ở `KE_HOACH_TONG_THE_DOT_4.md` - bảng Tiến độ (mục 6) ghi từng phase đã xong,
phần còn mở và việc CHỜ NGƯỜI DÙNG (mục 5: tên miền + Cloudflare Access cho studio, OAuth Google / Zalo / Facebook, người thẩm định
pháp lý, đo trên thiết bị thật).** Máy chủ riêng của trò chơi: `workers/api` (Worker + D1 `ban-do-3d`) và `workers/phong`
(phòng chơi nhiều người); bảng kiểm bảo mật `docs/bao-mat-may-chu.md`.

**Phần mã đã xong tới hết Giai đoạn 4 + đợt 3 (15/10/2026: động tác, bóng, lúa, cá, đời sống, quán chợ, Checkin / Album, cáp treo,
âm thanh, nhiều người chơi - chi tiết `KE_HOACH_NANG_CAP_14_10_DOT_3.md`).** Chưa làm, có chủ đích: dựng khu trọng điểm bằng flycam (chờ phép bay), thanh thể lực (tuỳ chọn), tuyến
tham quan soạn tay và vùng cấm ở quantri. (tour đang tự xếp theo khoảng cách).

**Chờ người quản lý dự án** (không tự làm được từ mã):
1. Trỏ DNS + gắn tên miền TsuMIND (`docs/CHUYEN_TEN_MIEN_TSUDEV.md`).
2. Rà soát 26 địa danh và viết giới thiệu ở studio.
3. Tệp ranh giới chính thức + người có thẩm quyền duyệt bản đồ -> mới gỡ `noindex` (HUONG_DAN.md mục 5).
4. Đo trên thiết bị thật (mục 13.5) để chỉnh ngưỡng ba mức đồ hoạ.
5. Quét 3D tại chỗ các công trình trọng điểm (Tượng Phật Di Lặc, chùa Vạn Linh, cổng khu du lịch) bằng điện thoại để thay cột mốc.
   Nhân vật, cây, nhà đã có mô hình dựng bằng Blender.
6. Tư vấn trang phục dân tộc; kiểm tra pháp lý bay flycam.

Phép thử trình duyệt BẤM THẬT: `tools/thu/phase-N.mjs` (N = 1, 2, 4, 5, 6, 7; phần chung và cách chạy ở `tools/thu/chung.mjs`) -
đổi ngôn ngữ, dịch chuyển, ghi nhớ vị trí, cơ quan đơn vị, tư thế người lái từng loại xe, đám đông và giao thông, công trình, menu
và bố cục điện thoại. Kho này không cài playwright nên mượn bản đã cài ở kho khác. ⚠️ Chromium không đầu dựng hình bằng phần mềm
(1-3 khung/giây, mỗi khung mô phỏng tối đa 0,1 giây): phép thử chờ theo NHỊP ĐO, không theo đồng hồ.

Hướng dẫn sử dụng, kiosk, quản trị, phát hành: `HUONG_DAN.md`. Nguồn và giấy phép: `LICENSES.md`.

## Cấu trúc

```
data/boundary/nui-cam.geojson   ranh giới gốc (WGS84) + trạng thái pháp lý
tools/geo/reproject.mjs         MỘT nơi chuyển toạ độ
tools/geo/dung-dia-hinh.mjs     DEM -> public/data/dia-hinh.{bin,json} + ranh-gioi.json
tools/geo/dung-anh-ve-tinh.mjs  Sentinel-2 -> public/data/ve-tinh.webp
tools/geo/dung-osm.mjs          OSM -> public/data/nuoc.json + poi.json
src/loi/                        lõi thuần: dia-hinh, ranh-gioi, nuoc, poi, chat-luong, vat-ly (+ __tests__)
src/the-gioi/                   three.js: cảnh, địa hình chia ô, mặt hồ, cột mốc địa danh, nhân vật tạm
src/giao-dien/                  HUD, hộp thoại, bản đồ nhỏ (ban-do-nho.ts), album, chế độ ảnh / phim
src/dieu-khien/, src/am-thanh/  điều khiển (bàn phím chống bộ gõ, cảm ứng) / âm thanh; src/main.ts vòng lặp
docs/ke-hoach/                  kế hoạch các đợt (mới nhất KE_HOACH_DOT_5.md); CLAUDE.md / AGENTS*.md = luật cho agent
index.html / tham-quan.html     trang giới thiệu tĩnh / trang tham quan
assets/_placeholder/            tài nguyên TẠM (mục 1.3) - hiện trống, nhân vật tạm dựng bằng mã
```

## Triển khai

Repo riêng tư `TsuGameLabs/tsumind-nuicam3d`. Pages kiểu TẢI THẲNG (không nối Git) - tên project đang phục vụ: `DU_AN_DANG_PHUC_VU`
trong `src/loi/ten-mien.ts`. Phát hành một bản mới:

```bash
./agents.sh phat-hanh game            # = npm run kiem-tra-phat-hanh + wrangler pages deploy, CHỈ từ origin/main
./agents.sh phat-hanh studio          # studio (sau Cloudflare Access)
# Máy chủ (khi đổi workers/api hoặc migration): từ workers/api
npx wrangler d1 migrations apply ban-do-3d --remote && npx wrangler deploy
# Phòng chơi (khi đổi workers/phong): từ workers/phong
npx wrangler deploy
```

Bí mật Worker (KHÔNG có trong repo, đặt bằng `npx wrangler secret put <TÊN>`): `PHIEN_KHOA` (CÙNG giá trị ở `workers/api` và
`workers/phong` - xoay thì đặt lại cả hai, cookie thiết bị cũ mất hiệu lực), `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (khi có).
Migration D1 BẤT BIẾN: thêm tệp `000N_...sql` mới + một dòng mã băm vào `workers/api/migrations/MA_BAM.txt`.

1. Chuyển tên miền sang TsuMIND (việc người dùng): `docs/CHUYEN_TEN_MIEN_TSUDEV.md`.
2. Mọi trang đang mang `noindex` + `robots.txt` chặn. Gỡ CHỈ khi bản đồ đã được người có thẩm quyền duyệt (`QUYET_DINH.md`).

## Nguồn dữ liệu và giấy phép (hiển thị ở trang giới thiệu, mục 3.4)

- Copernicus DEM GLO-30 - © DLR e.V. 2010-2014 và © Airbus Defence and Space GmbH 2014-2018, cung cấp theo chương trình
  COPERNICUS bởi Liên minh châu Âu và ESA; mọi quyền được bảo lưu.
- OpenStreetMap (ranh giới tạm, hồ, địa danh sơ bộ) - © những người đóng góp OpenStreetMap, ODbL 1.0.
- Ảnh vệ tinh: chứa dữ liệu Copernicus Sentinel đã chỉnh sửa (2026), Sentinel-2 L2A.
- three.js (MIT), Rapier (Apache-2.0), proj4js (MIT), geotiff.js (MIT), sharp (Apache-2.0).
