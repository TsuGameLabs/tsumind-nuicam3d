# Bản đồ 3D kiểu game - xã Núi Cấm (`3d.xanuicam.vn`)

Webapp độc lập, tách khỏi repo `xanuicam/ubnd`. Hiện ở **Giai đoạn 0 - thử nghiệm kỹ thuật** (mục 12 của kế hoạch).
Quyết định đã chốt: `QUYET_DINH.md`. **CHƯA được công bố**: ranh giới còn là dữ liệu tạm, mọi trang mang `noindex`.

## Chạy

```bash
npm install
npm run geo        # (tuỳ chọn) dựng lại địa hình từ dữ liệu mở - kết quả đã có sẵn trong public/data/
npm run dev        # http://localhost:3008  (trang giới thiệu) -> "Vào tham quan 3D"
npm test           # 6 phép thử trên dữ liệu thật: lưới độ cao, ranh giới, nhân vật đứng/đi/nhảy trên địa hình
npm run build      # tsc + vite build -> dist/
```

## Đã có (Giai đoạn 0)

- **Địa hình thật** toàn xã từ Copernicus DEM GLO-30: lưới 590 x 325 điểm, bước 30 m, hệ UTM 48N, đỉnh núi Cấm 703 m.
- **Ranh giới** (tạm, OSM): viền đỏ nét đứt bám địa hình; nhân vật không ra khỏi xã, có cảnh báo.
- **Nhân vật mẫu** (tạm, dựng bằng khối) điều khiển bằng Rapier: đi, chạy, nhảy, leo dốc tới 45 độ, trượt khi dốc hơn 50 độ.
- **Điều khiển** bàn phím + chuột; cần điều khiển ảo và nút Nhảy / Chạy trên màn cảm ứng.
- **Trang giới thiệu tĩnh** có chữ + JSON-LD (mục 4.3); tiêu đề bảo mật `public/_headers`.

## Kết quả đo Giai đoạn 0 (12/10/2026)

| Chỉ số | Giá trị | Ghi chú |
|---|---|---|
| Dữ liệu địa hình | 375 kB (`dia-hinh.bin`, Int16) + 9 kB ranh giới | chưa nén; nén của Pages còn giảm nữa |
| Gói JS trang tham quan | 2,55 MB (889 kB gzip) | phần lớn là Rapier WASM nhúng base64 (~1,5 MB) + three.js |
| Tam giác mỗi khung hình | 383.420 | MỘT lưới cho cả xã, chưa có LOD |
| Tốc độ khung hình | 2-3 khung/giây | ⚠️ đo bằng Chromium không đầu, dựng hình bằng PHẦN MỀM (SwiftShader) - KHÔNG đại diện cho máy thật |
| Vật lý | nhân vật đứng đúng mặt đất (lệch < 0,6 m), đi/nhảy đúng | `npm test`, Rapier heightfield khớp lưới hiển thị |

### Báo cáo khả thi

1. **Khả thi về kỹ thuật**: toàn bộ thế giới là tệp tĩnh, chi phí vận hành 0 đồng; dữ liệu mở đủ dựng hình thể thật của xã.
2. **Việc PHẢI làm đầu Giai đoạn 1** (con số trên chỉ ra):
   - **LOD + chia ô địa hình**: 383 nghìn tam giác cho một lưới là quá nặng với điện thoại yếu (nguyên tắc N4). Mục tiêu
     dưới ~80 nghìn tam giác trong tầm nhìn.
   - **Tách Rapier khỏi gói chính** (bản không nhúng base64, nạp `.wasm` riêng, có nén) để giảm ~1 MB tải ban đầu.
   - **Đo trên thiết bị THẬT** (một máy tính văn phòng, một điện thoại tầm trung, một điện thoại cũ) - con số 2-3 khung/giây
     ở trên là dựng hình phần mềm, không dùng để kết luận.
3. **Chưa có ở Giai đoạn 0** (tài liệu xếp vào giai đoạn sau): ảnh vệ tinh Sentinel-2 phủ lên địa hình (hiện tô màu theo độ
   cao + độ dốc), mặt nước và bơi, cây cỏ, đường/nhà từ OSM, điểm tham quan, bản đồ nhỏ, âm thanh, tạo nhân vật.
4. **Chờ người quản lý dự án**: tệp ranh giới chính thức; danh sách điểm tham quan sơ bộ; kiểm tra pháp lý bay flycam;
   đội dựng mô hình (nhân vật chân thực, nhà, cây) theo quy chuẩn mục 6 của kế hoạch.

## Cấu trúc

```
data/boundary/nui-cam.geojson   ranh giới gốc (WGS84) + trạng thái pháp lý
tools/geo/reproject.mjs         MỘT nơi chuyển toạ độ
tools/geo/dung-dia-hinh.mjs     DEM -> public/data/dia-hinh.{bin,json} + ranh-gioi.json
src/loi/                        lõi thuần: dia-hinh, ranh-gioi, vat-ly (+ __tests__)
src/the-gioi/                   three.js: cảnh, địa hình, viền ranh giới, nhân vật tạm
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
- OpenStreetMap - © những người đóng góp OpenStreetMap, ODbL 1.0.
- three.js (MIT), Rapier (Apache-2.0), proj4js (MIT), geotiff.js (MIT).
