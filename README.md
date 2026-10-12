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
npm test           # 14 phép thử (11 trên dữ liệu thật + 3 cho mức đồ hoạ)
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

## Kết quả đo (12/10/2026)

| Chỉ số | Giai đoạn 0 | Giai đoạn 1 | Ghi chú |
|---|---|---|---|
| Tam giác mỗi khung hình | 383.420 | 39.000 - 50.000 | đạt mục tiêu dưới ~80 nghìn |
| Gói JS tải đầu | 2,55 MB (889 kB gzip) | 526 kB (137 kB gzip) + Rapier nạp sau | |
| Dữ liệu | 384 kB | 384 kB + ảnh vệ tinh 285 kB + hồ/địa danh 8 kB | chưa tính nén của Pages |
| Tốc độ khung hình | 2-3 | 1-3 | ⚠️ Chromium không đầu dựng hình bằng PHẦN MỀM - KHÔNG đại diện cho máy thật |
| Phép thử | 6 | 14 | trên dữ liệu thật: địa hình, ranh giới, đi/nhảy, khoét hồ, bơi rồi lên bờ, địa danh |

## Việc còn lại

**Giai đoạn 1 chưa làm**: đo trên thiết bị THẬT (một máy văn phòng, một điện thoại tầm trung, một điện thoại cũ) để chỉnh
ngưỡng của ba mức đồ hoạ; đường và nhà từ OSM; ảnh vệ tinh không mây (ghép nhiều ngày).

**Giai đoạn 2-4** (theo kế hoạch): tạo nhân vật nam/nữ + tủ đồ; chất liệu mặt đất chi tiết khi nhìn gần (ảnh 10 m bị nhoè ở
cự ly gần), cỏ cây tự sinh, ngày/đêm, thời tiết, âm thanh; module `quantri./cms/map-3d` để quản lý địa danh thay cho danh sách
tạm; tài nguyên thật từ đội dựng mô hình; phương tiện, NPC, tour tự động, chụp ảnh; tối ưu, kiểm thử nhiều máy, nghiệm thu.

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

## Triển khai (việc người dùng, chưa làm)

1. Tạo repo riêng tư `xanuicam/ban-do-3d` trên GitHub rồi đẩy thư mục này lên.
2. Cloudflare Pages: project `ubnd-3d`, build `npm ci && npm run build`, output `dist`, `NODE_VERSION=20`; gắn tên miền
   `3d.xanuicam.vn` + bản ghi `CNAME 3d -> ubnd-3d.pages.dev` (proxied).
3. Ở repo `xanuicam/ubnd`: thêm mục `3d` vào `assets/app-urls/app-urls.json` khi muốn đặt liên kết sang (chỉ sau khi bản
   đồ được duyệt công bố).

## Nguồn dữ liệu và giấy phép (hiển thị ở trang giới thiệu, mục 3.4)

- Copernicus DEM GLO-30 - © DLR e.V. 2010-2014 và © Airbus Defence and Space GmbH 2014-2018, cung cấp theo chương trình
  COPERNICUS bởi Liên minh châu Âu và ESA; mọi quyền được bảo lưu.
- OpenStreetMap (ranh giới tạm, hồ, địa danh sơ bộ) - © những người đóng góp OpenStreetMap, ODbL 1.0.
- Ảnh vệ tinh: chứa dữ liệu Copernicus Sentinel đã chỉnh sửa (2026), Sentinel-2 L2A.
- three.js (MIT), Rapier (Apache-2.0), proj4js (MIT), geotiff.js (MIT), sharp (Apache-2.0).
