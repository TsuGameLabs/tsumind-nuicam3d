# Bản đồ 3D kiểu game - xã Núi Cấm (`3d.xanuicam.vn`)

Webapp độc lập, tách khỏi repo `xanuicam/ubnd`. Đã xong **Giai đoạn 0** và phần lõi của **Giai đoạn 1** (mục 12 của kế hoạch).
Quyết định đã chốt: `QUYET_DINH.md`. **CHƯA được công bố**: ranh giới còn là dữ liệu tạm, mọi trang mang `noindex`.

## Chạy

```bash
npm install
npm run geo        # (tuỳ chọn) dựng lại địa hình từ dữ liệu mở - kết quả đã có sẵn trong public/data/
npm run anh        # (tuỳ chọn) dựng lại ảnh vệ tinh Sentinel-2
npm run osm        # (tuỳ chọn) lấy lại hồ + địa danh từ OpenStreetMap (máy chủ Overpass hay quá tải - script tự thử lại)
npm run dev        # http://localhost:3008  (trang giới thiệu) -> "Vào tham quan 3D"
npm test           # 25 phép thử, phần lớn chạy trên dữ liệu thật của xã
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
- **Ảnh vệ tinh** Sentinel-2 (03/02/2026, 10 m) phủ lên địa hình - `npm run anh`. Còn vài cụm mây nhỏ trên núi.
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
- **Hoạt ảnh** bước đi / chạy / bơi; **ngày đêm** (tự trôi, một ngày = 24 phút, hoặc đặt giờ bằng thanh trượt).
- **Cây tự sinh** theo ảnh vệ tinh (rừng tối xanh -> cây rừng, tre; chân núi -> xoài, dừa; thốt nốt rải trên đồng): 71.600 cây,
  vẽ theo ô 480 m trong tầm của mức đồ hoạ.
- **Đường** (215 đoạn, 97 km) và **nhà** (14 công trình) từ OSM - khối đơn giản. `npm run duong`.
- **Chi tiết mặt đất khi nhìn gần** (hoạ tiết nhiễu nhân vào ảnh vệ tinh), **âm thanh môi trường** tổng hợp (gió, nước; bật ở
  Cài đặt), **chụp ảnh** (lưu PNG).
- **Địa danh từ máy chủ**: danh sách chính thức do cán bộ quản lý ở `quantri./cms/map-3d` (repo `xanuicam/ubnd`, migration 223),
  đọc qua `GET /api/ban-do-3d/public` - Pages Function `functions/api/[[path]].js` chuyển tiếp ĐÚNG một tuyến đó sang
  `api.xanuicam.vn`. Bảng thông tin hiện đoạn giới thiệu + liên kết bài viết. Máy chủ hỏng / rỗng thì lùi về `poi.json`.
- Lỗi đã sửa: khung hình đầu có bước thời gian ÂM trên máy chậm làm nhân vật rơi xuyên mặt đất ở điểm xuất phát.

## Kết quả đo (13/10/2026)

| Chỉ số | Giai đoạn 0 | Giai đoạn 1 | Ghi chú |
|---|---|---|---|
| Tam giác mỗi khung hình | 383.420 | 39.000 - 50.000 (chưa cây); 87.000 - 91.000 có cây, mức Vừa | sát ngân sách ~80 nghìn; mức Thấp vẽ cây gần hơn |
| Gói JS tải đầu | 2,55 MB (889 kB gzip) | 526 kB (137 kB gzip) + Rapier nạp sau | |
| Dữ liệu | 384 kB | 384 kB + ảnh vệ tinh 285 kB + hồ/địa danh 8 kB | chưa tính nén của Pages |
| Tốc độ khung hình | 2-3 | 1-3 | ⚠️ Chromium không đầu dựng hình bằng PHẦN MỀM - KHÔNG đại diện cho máy thật |
| Phép thử | 6 | 25 | trên dữ liệu thật: địa hình, ranh giới, đi/nhảy, khoét hồ, bơi rồi lên bờ, địa danh |

## Việc còn lại

**Còn lại trong phần mã**: đo trên thiết bị THẬT để chỉnh ngưỡng ba mức đồ hoạ; ảnh vệ tinh không mây; cỏ và cây bụi; thời
tiết; phương tiện, NPC, tour tự động; đa ngôn ngữ; tối ưu
và kiểm thử trên nhiều máy; nghiệm thu theo mục 13 của kế hoạch.

**Thay tài nguyên tạm bằng tài nguyên thật** (cần đội dựng mô hình, quy chuẩn mục 6): nhân vật chân thực có khung xương, cây,
nhà, công trình trọng điểm (Tượng Phật Di Lặc, chùa Vạn Linh...).

**Chờ người quản lý dự án**: tệp ranh giới chính thức; duyệt danh sách địa danh + nội dung giới thiệu; kiểm tra pháp lý bay
flycam; đội dựng mô hình (nhân vật chân thực, nhà, cây) theo quy chuẩn mục 6; người có thẩm quyền duyệt bản đồ trước khi công bố.

## Cấu trúc

```
data/boundary/nui-cam.geojson   ranh giới gốc (WGS84) + trạng thái pháp lý
tools/geo/reproject.mjs         MỘT nơi chuyển toạ độ
tools/geo/dung-dia-hinh.mjs     DEM -> public/data/dia-hinh.{bin,json} + ranh-gioi.json
tools/geo/dung-anh-ve-tinh.mjs  Sentinel-2 -> public/data/ve-tinh.webp
tools/geo/dung-osm.mjs          OSM -> public/data/nuoc.json + poi.json
src/loi/                        lõi thuần: dia-hinh, ranh-gioi, nuoc, poi, chat-luong, vat-ly (+ __tests__)
src/the-gioi/                   three.js: cảnh, địa hình chia ô, mặt hồ, cột mốc địa danh, nhân vật tạm
src/ban-do-nho.ts               bản đồ nhỏ (canvas 2D)
src/dieu-khien.ts, src/main.ts  điều khiển + vòng lặp
index.html / tham-quan.html     trang giới thiệu tĩnh / trang tham quan
assets/_placeholder/            tài nguyên TẠM (mục 1.3) - hiện trống, nhân vật tạm dựng bằng mã
```

## Triển khai

Đã có: repo riêng tư `xanuicam/ban-do-3d`; Pages project `ubnd-3d` (kiểu TẢI THẲNG, không nối Git); tên miền `3d.xanuicam.vn`
đã gắn vào project. Phát hành một bản mới:

```bash
npm run build && npx wrangler pages deploy dist --project-name ubnd-3d --branch main
```

1. **CÒN THIẾU (việc người dùng)**: bản ghi DNS `CNAME 3d -> ubnd-3d.pages.dev` (Proxied) trong zone `xanuicam.vn` - thiếu nó
   thì `3d.xanuicam.vn` chưa mở được; trong lúc đó dùng `https://ubnd-3d.pages.dev`.
2. Mọi trang đang mang `noindex` + `robots.txt` chặn. Gỡ CHỈ khi bản đồ đã được người có thẩm quyền duyệt (`QUYET_DINH.md`).
3. Ở repo `xanuicam/ubnd`: thêm mục `3d` vào `assets/app-urls/app-urls.json` khi muốn đặt liên kết sang (chỉ sau khi bản
   đồ được duyệt công bố).

## Nguồn dữ liệu và giấy phép (hiển thị ở trang giới thiệu, mục 3.4)

- Copernicus DEM GLO-30 - © DLR e.V. 2010-2014 và © Airbus Defence and Space GmbH 2014-2018, cung cấp theo chương trình
  COPERNICUS bởi Liên minh châu Âu và ESA; mọi quyền được bảo lưu.
- OpenStreetMap (ranh giới tạm, hồ, địa danh sơ bộ) - © những người đóng góp OpenStreetMap, ODbL 1.0.
- Ảnh vệ tinh: chứa dữ liệu Copernicus Sentinel đã chỉnh sửa (2026), Sentinel-2 L2A.
- three.js (MIT), Rapier (Apache-2.0), proj4js (MIT), geotiff.js (MIT), sharp (Apache-2.0).
