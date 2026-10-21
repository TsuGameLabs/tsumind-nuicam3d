# Kế hoạch BẢN ĐỒ CHIA SẺ + RANH GIỚI 7 ẤP (mã M) - yêu cầu người dùng 20/10/2026

> Trạng thái: ĐÃ CHỐT 20/10/2026 (người dùng trả lời mục 9) - M0-M7 làm xong cùng ngày, M8 giao agent repo ubnd qua phiếu (mục 10).

## 1. Yêu cầu (nguyên ý người dùng)
- M-A: Bản đồ địa hình của `studio3d.xanuicam.vn/studio` có một PHIÊN BẢN / API để dự án web khác trong cùng hệ thống dùng lại.
  Ví dụ đầu tiên: `trungtamdieuhanh.xanuicam.vn/bang/dat-dai` (ubnd, React 18 + Vite 6) nhúng bản đồ vào giao diện.
- M-B: Trên trang nhúng, chuột / phím / kéo / thả / chạm hoạt động GIỐNG HỆT studio (kéo trái dời, kéo phải xoay, cuộn phóng theo
  con trỏ, hai ngón dời + phóng, 2D / 3D / Mặt đất).
- M-C: Studio có thêm một TRANG MỚI để tạo / vẽ / sửa ranh giới 7 ấp, vẽ được trên 2D và 3D.
- M-D: Trang mới có đủ cơ chế chia sẻ "bản đồ địa hình theo ranh giới 2D / 3D" cho web khác tích hợp.

## 2. Hiện trạng (đã đọc mã 20/10)
| Thành phần | Có sẵn | Thiếu cho mục tiêu |
|---|---|---|
| Khung nhìn `src/studio/khung-nhin.ts` | `MapControls`, 2D / 3D / Mặt đất, bay tới, phóng theo con trỏ | Nằm trong studio, chưa tách thành lõi dùng chung |
| Địa hình `public/data/dia-hinh.*` | DEM Copernicus 30 m, 590 x 325 ô, 383 kB; gốc UTM 48N (EPSG:32648) | Chưa có ô lát (tile), chưa có bản WGS84 / VN-2000 công khai |
| Ảnh nền `ve-tinh.webp` | Sentinel-2 10 m, 297 kB | Độ phân giải thấp để nhìn ranh ấp (10 m / điểm ảnh) |
| Ranh giới `ranh-gioi.json` | Ranh XÃ từ OSM, trạng thái CHUA_DUYET (nguyên tắc N6: không công bố) | Không có ranh ẤP; không có quy trình duyệt ranh |
| Công cụ "Vùng" của studio | Vẽ đa giác độc lập, kiểm diện tích | Không có TOPOLOGY: hai ấp kề nhau vẽ riêng sẽ hở / chồng |
| GIS `src/loi/nhap-gis.ts`, `xuat-gis.ts` | Nhập GeoJSON / KML / SHP / DXF, xuất GeoJSON / DXF / PDF | Không có bảng ánh xạ VN-2000 An Giang |
| Worker `ban-do-3d-api` | D1, gửi duyệt / duyệt gói thế giới, nhật ký, giới hạn tần suất | Không có tuyến công khai đọc bản đồ có CORS cho web khác |
| CSP 3d. và studio | `frame-ancestors 'none'`, `X-Frame-Options: DENY` | Không cho nhúng ở đâu cả |
| CSP trungtamdieuhanh. | `frame-src https://view.officeapps.live.com` | Chưa cho khung từ 3d.xanuicam.vn |

## 3. Nguyên tắc thiết kế (không đổi)
1. MỘT CHIỀU: ubnd DÙNG hợp đồng công khai của ban-do-3d; ban-do-3d KHÔNG đọc dữ liệu, KHÔNG gọi API của ubnd (giữ luật CLAUDE.md
   "ĐỪNG nối lại sang ubnd"). Số liệu đất đai (Google Sheet LAM_SACH) Ở LẠI phía ubnd, được ĐẨY vào khung nhúng qua postMessage để
   tô màu - ban-do-3d không lưu, không ghi nhật ký giá trị đó.
2. MỘT ĐỘNG CƠ: studio, trang ranh giới và bản nhúng dùng CÙNG lõi three.js (`src/ban-do/`) - đó là cách duy nhất bảo đảm "kéo / chạm
   giống hệt studio" (M-B). Không thêm MapLibre / Cesium song song.
3. CHỈ BẢN ĐÃ DUYỆT ra ngoài: ranh ấp có vòng đời Nháp -> Gửi duyệt -> Đã duyệt -> Công bố; API công khai chỉ trả bản Đã duyệt; bản
   chưa duyệt chỉ xem được với khóa nhúng nội bộ có hạn dùng, kèm dấu "TẠM - không có giá trị pháp lý".
4. HỆ TOẠ ĐỘ CHUẨN khi ra ngoài: GeoJSON WGS84 (EPSG:4326, RFC 7946); kèm VN-2000 (kinh tuyến trục An Giang 104°45', múi 3°, k = 0,9999)
   cho địa chính. Tọa độ cảnh (x, z mét) chỉ dùng nội bộ.
5. Logic mới là hàm THUẦN trong `src/loi/` + vitest; không cấp phát trong vòng lặp khung hình; CSP không nới `unsafe-eval`.

## 4. So sánh phương án chia sẻ (đề xuất: A + C)
| Phương án | Cách làm | Ưu | Nhược | Kết luận |
|---|---|---|---|---|
| A. Khung nhúng (iframe) + giao thức postMessage có phiên bản | Trang `3d.xanuicam.vn/nhung` + SDK TypeScript ~3 kB cho bên nhúng | Cô lập CSP / WASM / bộ nhớ GPU khỏi app React; nâng cấp bản đồ không phải phát hành lại ubnd; điều khiển giống studio 100% | Phải mở `frame-ancestors` có danh sách; giao tiếp bất đồng bộ | CHỌN - kênh chính |
| B. Web Component / gói npm `<ban-do-xa>` chạy trong trang chủ | three.js + Rapier tải vào ubnd | Truy cập DOM trực tiếp | ubnd phải nới `script-src` + `wasm-unsafe-eval`; khóa chặt phiên bản hai repo; nặng gói ubnd | KHÔNG |
| C. API dữ liệu mở (GeoJSON, ô địa hình, ảnh nền) | `GET /api/ban-do/v1/...` có ETag + CORS danh sách | Web khác tự vẽ 2D (bảng, biểu đồ, Leaflet có sẵn ở quantri.), phân tích, in ấn | Bên dùng tự lo hiển thị 3D | CHỌN - kênh phụ |
| D. Cesium / 3D Tiles | Chuyển cả bản đồ sang Cesium | Chuẩn OGC, quả địa cầu | Gói > 3 MB, viết lại studio, ngược mục tiêu "giống studio" | KHÔNG (xem lại khi có mô hình flycam lớn) |

## 5. Kiến trúc đích
```
studio3d.xanuicam.vn (Access)                 3d.xanuicam.vn (công khai, noindex)            trungtamdieuhanh.xanuicam.vn
 /studio        World Editor  ─┐               /nhung?k=<khóa>&ap=..&che-do=3d   <── iframe ──  /bang/dat-dai  <BanDoXa/>
 /ranh-gioi     Trang ranh ấp ─┼─ src/ban-do/ ─ (cùng lõi, không game, không Rapier)  ◄─ postMessage v1 ─►  SDK ban-do-xa.ts
 /chia-se       Khóa nhúng    ─┘      │                                                         │ số liệu Sheet (ở lại ubnd)
                                      ▼                                                         ▼
                       Worker ban-do-3d-api + D1  ── GET /api/ban-do/v1/* (CORS danh sách, ETag) ──► bảng, biểu đồ, in
```

### 5.1 Lõi dùng chung `src/ban-do/` (tách từ studio)
- `khung-nhin.ts` (chuyển từ `src/studio/`), `dia-hinh-luoi.ts` (lưới DEM + ảnh nền), `lop-ranh.ts` (vẽ ranh lên địa hình: dải viền bám
  DEM + "rèm" dựng đứng ở 3D, đường mảnh ở 2D, tô vùng bán trong suốt), `nhan-ap.ts` (nhãn tên ấp chống chồng), `chon.ts` (raycast
  chọn ấp, rê chuột).
- Thêm vào khung nhìn: "cử chỉ hợp tác" khi NHÚNG (cuộn trang không bị bản đồ nuốt: Ctrl + cuộn để phóng, một ngón trên điện thoại
  cuộn trang - hai ngón mới dời, kèm lời nhắc) bật bằng cờ; phím chỉ nhận khi khung có tiêu điểm; nút toàn màn hình.
- Gói nhúng KHÔNG chứa Rapier, nhân vật, âm thanh -> mục tiêu <= 250 kB gzip, thêm cổng ngân sách riêng trong `ngan-sach.mjs`.

### 5.2 Mô hình ranh giới ấp - TOPOLOGY, không phải 7 đa giác rời
- Lưu theo kiểu TopoJSON: tập CUNG (arc) dùng chung; mỗi ấp = danh sách cung có hướng. Sửa đường ranh giữa ấp A và B một lần, cả
  hai cùng đổi -> không bao giờ hở / chồng.
- Cách dựng chuẩn: bắt đầu từ đa giác XÃ rồi CẮT bằng đường ranh (thường theo kênh, đường, bờ ruộng) -> phân hoạch luôn phủ kín xã.
- Lõi thuần mới `src/loi/topo-ranh.ts`: cắt đa giác bằng đường gấp khúc, gộp / tách ấp, di đỉnh trên cung chung, bắt dính (đỉnh,
  cạnh, đường OSM, kênh, ranh xã) với dung sai theo mét, đơn giản hóa Douglas-Peucker có giữ topology.
- `src/loi/kiem-ranh.ts` (cổng kiểm): tự cắt, hở / chồng giữa ấp, tổng diện tích = diện tích xã (sai số < 0,1 %), mỗi ấp có mã + tên,
  ấp liền một khối (cảnh báo nếu nhiều mảnh), đỉnh quá dày / quá thưa. Lỗi chặn gửi duyệt, cảnh báo thì cho qua kèm ghi chú.
- Đổi hệ tọa độ thuần `src/loi/he-toa-do.ts`: cảnh <-> UTM 48N <-> WGS84 <-> VN-2000 An Giang (tham số 7 điểm Bộ TN-MT, test bằng
  điểm khống chế đã biết).

### 5.3 D1 + Worker
- Migration mới `0016_ranh_gioi_ap.sql` (+ dòng mã băm `MA_BAM.txt`):
  - `ap` (ma, ten, thu_tu, mau, an) - danh mục 7 ấp.
  - `ranh_ap_ban` (id, bam, topo_json, trang_thai NHAP | CHO_DUYET | DA_DUYET | THU_HOI, nguon, can_cu_phap_ly, tao_boi, tao_luc,
    duyet_boi, duyet_luc, ghi_chu) - mỗi bản là bất biến, có mã băm nội dung; một dòng `cong_bo = 1` duy nhất (chỉ mục duy nhất có
    điều kiện như `goi_the_gioi`).
  - `khoa_nhung` (khoa_bam, ten, nguon_cho_phep JSON, quyen 'cong-bo' | 'noi-bo', lop JSON, het_han, tao_boi, thu_hoi_luc) - chỉ lưu
    BĂM của khóa.
- Tuyến studio (Access + vai trò): `GET/POST /api/studio/ranh-ap`, `POST /:id/gui-duyet | /duyet | /tra-lai | /cong-bo`,
  `GET/POST/DELETE /api/studio/khoa-nhung`. Ghi nhật ký như các tuyến hiện có.
- Tuyến công khai (đọc, giới hạn tần suất, CORS theo `nguon_cho_phep` của khóa, `ETag` = mã băm, `Cache-Control` ngắn):
  - `GET /api/ban-do/v1/ap` -> GeoJSON FeatureCollection 7 ấp (WGS84, thuộc tính ma, ten, dienTichHa, phienBan, trangThai).
  - `GET /api/ban-do/v1/ap?crs=vn2000` · `?dang=topojson` · `GET /api/ban-do/v1/xa` · `GET /api/ban-do/v1/the-gioi/meta`.
  - Pages Function `functions/api/[[path]].js`: THÊM đúng các tuyến trên vào danh sách (không mở proxy chung).
- Cập nhật `docs/openapi-studio.yaml` + tạo `docs/openapi-ban-do-v1.yaml` (hợp đồng công khai có phiên bản; đổi phá vỡ = v2).

### 5.4 Trang mới `studio3d.xanuicam.vn/ranh-gioi` (bản build studio, sau Access)
Bố cục như World Editor (thanh công cụ trên, bảng trái, khung nhìn, nút phải) để người dùng không phải học lại.
- Công cụ: Chọn · Cắt (vẽ đường cắt qua một ấp / cả xã) · Vẽ ấp mới · Sửa đỉnh (kéo đỉnh / thêm đỉnh giữa cạnh / xóa đỉnh, kéo cung
  chung) · Gộp · Tách · Bắt dính (bật / tắt từng nguồn: đỉnh, ranh xã, đường, kênh, lưới) · Đo (dài, diện tích) · Đơn giản hóa.
- 2D: nhìn thẳng (ortho) ảnh vệ tinh, đường mảnh, nhãn, thước tỉ lệ; 3D: ranh bám địa hình + rèm cao tùy chỉnh, nghiêng / xoay như
  studio; hai chế độ dùng CHUNG một dữ liệu, chuyển qua lại không mất thao tác.
- Bảng trái: danh mục 7 ấp (tên, mã, màu, diện tích, số đỉnh, trạng thái kiểm), danh sách lỗi / cảnh báo bấm để bay tới.
- Hoàn tác / Làm lại theo thao tác topology; lưu nháp tự động (như `luu-tu-dong.ts`).
- Nhập: GeoJSON / SHP / DXF / KML (dùng `nhap-gis.ts`) có chọn hệ tọa độ (VN-2000 / UTM / WGS84) + dựng topology tự động từ đa giác
  rời (gộp cạnh trùng trong dung sai). Xuất: GeoJSON, TopoJSON, DXF VN-2000, PDF in khổ A3/A4 có chú giải.
- So sánh phiên bản: chồng hai bản, tô vùng thay đổi, bảng chênh diện tích từng ấp.
- Vòng đời: Lưu nháp -> Gửi duyệt -> Duyệt / Trả lại (vai trò `xuat-ban`, `quan-tri`) -> Công bố. Trường bắt buộc khi công bố:
  "căn cứ pháp lý" (số quyết định / nguồn bản đồ).

### 5.5 Trang `studio3d.xanuicam.vn/chia-se` - cơ chế chia sẻ
- Tạo khóa nhúng: tên dự án dùng, danh sách nguồn được phép (vd `https://trungtamdieuhanh.xanuicam.vn`), quyền (công bố / nội bộ có
  hạn dùng), lớp mặc định (ranh ấp, ranh xã, đường, nhà, địa danh), chế độ mặc định (2D / 3D), khung nhìn ban đầu, giao diện (sáng /
  tối, ẩn / hiện nút).
- Xem trước trực tiếp + sinh sẵn: mã iframe, mã React dùng SDK, ví dụ gọi API dữ liệu (curl / fetch).
- Thống kê dùng theo khóa (số lượt nạp / ngày), thu hồi khóa tức thì.

### 5.6 Trang nhúng `3d.xanuicam.vn/nhung` + giao thức postMessage v1
- Lối vào Vite mới `nhung.html` trong bản build GAME (công khai), không phải studio (studio sau Access, không nhúng được).
- `_headers` riêng đường `/nhung*`: `frame-ancestors` = danh sách nguồn (tĩnh, cập nhật khi thêm dự án) và gỡ `X-Frame-Options`
  bằng cú pháp `! X-Frame-Options` của Pages (BẪY: Pages GHÉP giá trị trùng tên bằng dấu phẩy -> CSP hỏng; phải thử trên bản xem
  trước `--branch` trước khi lên main). Kiểm `event.origin` mọi tin ở cả hai phía.
- Tin bên nhúng -> bản đồ: `khoiTao {khoa, cheDo, lop}`, `datCheDo '2d'|'3d'|'mat-dat'`, `bayToiAp {ma}`, `chonAp {ma|null}`,
  `toMau {theo: 'ap', giaTri: {maAp: so}, thang: {kieu, tu, den, mau[]}, chuGiai}`, `datLop {...}`, `chupAnh` -> PNG.
- Tin bản đồ -> bên nhúng: `sanSang {phienBanGiaoThuc, phienBanRanh, dsAp[]}`, `chonAp {ma}`, `reChuot {ma}`, `doiKhungNhin`, `loi {ma}`.
- SDK `sdk/ban-do-xa.ts` (không phụ thuộc, có kiểu, Promise cho lệnh có trả lời) - phát hành kèm số phiên bản, bên ubnd chép vào
  repo của họ (không tải script từ 3d. -> ubnd không phải nới `script-src`).
- Truy cập: phím Tab vào khung, mũi tên dời, +/- phóng, `aria-label` theo ấp đang chọn; `prefers-reduced-motion` tắt bay.

### 5.7 Tích hợp `/bang/dat-dai` (việc của repo ubnd - giao phiếu cho agent ubnd, không sửa từ repo này)
- Thêm khối "Bản đồ theo ấp" phía trên bảng: thành phần `<BanDoXa khoa=... />` dùng SDK; CSP `frame-src` thêm `https://3d.xanuicam.vn`.
- Liên kết hai chiều: bấm dòng bảng (cột ẤP) -> `bayToiAp`; bấm ấp trên bản đồ -> lọc bảng; chọn cột số liệu (Đã làm sạch, Cần làm
  sạch, Diện tích...) -> `toMau` choropleth + chú giải. Chế độ "Trình chiếu" dùng 3D tự xoay chậm.
- Mã ấp trong Google Sheet phải KHỚP danh mục `ap.ma` - đề xuất chuẩn mã ở câu hỏi 9.2.

## 6. Bảo mật / pháp lý
- Ranh ấp chưa duyệt: không vào API công khai, không vào bản nhúng quyền "công bố"; bản nội bộ in dấu "TẠM" trên khung.
- Khóa nhúng KHÔNG phải bí mật thật (nằm trong HTML bên nhúng) - lớp bảo vệ thật là `frame-ancestors` + CORS + kiểm `origin`; khóa
  chỉ để thống kê / thu hồi / chọn cấu hình.
- Không dữ liệu cá nhân (không thửa đất, không chủ sử dụng) trong ban-do-3d. Nếu sau này cần lớp THỬA ĐẤT -> dữ liệu đó ở hệ địa
  chính / ubnd, chỉ đẩy qua postMessage, không lưu ở đây.
- Giữ `noindex` cho 3d. đến khi ranh xã + ranh ấp được duyệt.

## 7. Các phase (đề xuất thứ tự)
| Phase | Nội dung | Kết quả kiểm được |
|---|---|---|
| M0 | Chốt câu hỏi mục 9; lấy danh mục 7 ấp + nguồn ranh (nếu có) | Mục 9 có câu trả lời, ghi vào tệp này |
| M1 | Tách lõi `src/ban-do/` từ studio (không đổi hành vi) + cờ cử chỉ hợp tác | Studio y như cũ; bài thử trình duyệt studio xanh |
| M2 | Lõi thuần `topo-ranh`, `kiem-ranh`, `he-toa-do` + vitest (cắt, gộp, tách, bắt dính, VN-2000) | >= 60 test, gồm ca biên (cắt qua đỉnh, cung trùng) |
| M3 | Migration 0016 + tuyến studio ranh ấp + vòng đời duyệt | Test Worker; OpenAPI cập nhật |
| M4 | Trang `/ranh-gioi`: công cụ, 2D / 3D, nhập / xuất, so sánh, gửi duyệt | Vẽ đủ 7 ấp phủ kín xã, 0 lỗi kiểm |
| M5 | API công khai v1 + Pages Function + ETag / CORS / giới hạn | curl từ nguồn lạ bị chặn, nguồn đúng lấy được GeoJSON |
| M6 | Trang `/nhung` + giao thức v1 + SDK + trang `/chia-se` | Trang chủ giả `tools/thu/nhung-chu.html` điều khiển được mọi lệnh |
| M7 | Thử bản xem trước Pages (CSP thật, frame-ancestors), đo điện thoại yếu, rồi phát hành | Nhúng được từ nguồn đúng, bị chặn từ nguồn sai |
| M8 | Phiếu giao agent ubnd: `<BanDoXa/>` ở `/bang/dat-dai` + choropleth theo Sheet | Bấm dòng <-> bay tới ấp hoạt động trên production |
| M9 (tùy) | Ảnh trực giao flycam / DEM phân giải cao dạng ô lát để nhìn rõ ranh ấp | Ảnh nền <= 0,5 m / điểm ảnh ở vùng dân cư |

## 8. Rủi ro đã biết
- Ảnh Sentinel 10 m quá thô để vẽ ranh ấp chính xác -> vẽ theo đường / kênh OSM + bắt dính; M9 nếu có ảnh flycam của xã.
- Pages ghép tiêu đề trùng tên (CSP, X-Frame-Options) - chỉ lộ trên Pages thật (bẫy giống KTX2 16/10).
- WebGL trong iframe trên điện thoại yếu: hai ngữ cảnh WebGL (nếu ubnd có biểu đồ WebGL) - giữ một khung nhúng mỗi trang, tạm dừng
  vẽ khi khung khuất (`IntersectionObserver`) và khi tab ẩn.
- Lệch tọa độ VN-2000 <-> WGS84 vài mét nếu sai tham số -> test bằng điểm khống chế thật trước khi công bố.

## 9. Câu hỏi cần người dùng chốt
1. Nguồn ranh 7 ấp: có tệp chính thức (bản đồ địa chính, quyết định thành lập ấp, tệp VN-2000 của Sở / UBND) hay vẽ tay theo ảnh +
   đường / kênh rồi trình duyệt?
2. Danh mục 7 ấp: tên chính xác + mã thống nhất (đề xuất mã ASCII ngắn, vd `an-hoa`) - mã này dùng chung cho Google Sheet bên ubnd.
3. Bản nhúng ở `/bang/dat-dai` là trang cần đăng nhập (nội bộ) - có chấp nhận hiển thị ranh TẠM có dấu "chưa duyệt" ở đó trong lúc chờ
   duyệt không?
4. Ngoài `trungtamdieuhanh.`, còn dự án nào sẽ nhúng (quantri., kiosk, cổng công khai)? -> danh sách `frame-ancestors` ban đầu.
5. Đồng ý giao phần M8 cho agent repo ubnd qua phiếu (repo này không sửa ubnd)?

### Người dùng trả lời (20/10/2026)
1. Cho vẽ TẠM theo ảnh rồi trình duyệt; sau này người dùng tự chỉnh ranh giữa các ấp cho chính xác ở studio.
2. Chưa có tên / mã chính thức -> agent tự dựng, KHỚP cột ẤP của Google Sheet bên ubnd, và viết tệp markdown hướng dẫn agent ubnd.
3. Trang `/bang/dat-dai` (cần đăng nhập) ĐƯỢC hiện ranh TẠM kèm dấu "chưa duyệt" - agent tự chọn phương án.
4. Hiện chỉ nhúng vào `trungtamdieuhanh.xanuicam.vn/*` (mọi trang con).
5. Đồng ý giao phần sửa ubnd (M8) cho agent repo ubnd qua phiếu.

## 10. Quyết định khi làm (20/10/2026)
- **Nguồn ranh 7 ấp**: OSM ĐÃ CÓ 7 relation `admin_level=9` (21494579..21494585) đúng tên 7 ấp, phủ KÍN xã (tổng 8.418,7 ha = diện tích
  xã, 0 hở / 0 chồng sau khi cắt theo ranh xã) -> dùng làm bản TẠM thay vì vẽ tay từ đầu (`tools/geo/dung-ranh-ap.mjs`, nguồn tải sẵn
  `data/boundary/ap-osm.json`, ra `public/data/ranh-ap.json`). Vẫn là TẠM (ODbL, chưa ai duyệt).
- **Danh mục + mã**: lấy từ bảng `ap_so_lieu` của ubnd (migration 231: thu_tu 1..7) -> `an-hoa, an-thanh, an-loi, thien-tue, vo-dau,
  tan-thanh, tan-dinh`. `maAp()` nhận mọi cách viết trong Sheet ("Ấp An Hòa", "AN HOÀ", "an hoa", "1"); "Toàn xã" -> null.
- **Ranh TẠM ở `/bang/dat-dai`**: API công khai trả bản `cong_bo = 1` (DA_DUYET hoặc TAM) hoặc lùi về bản OSM trong gói; trang nhúng LUÔN
  hiện dải "Ranh giới TẠM - chưa được UBND xã duyệt" khi chưa DA_DUYET, nằm TRONG iframe (bên nhúng không gỡ được). Không cần mã
  thông báo giữa hai máy chủ (giữ nguyên tắc một chiều, không chia sẻ bí mật với ubnd).
- **Bỏ bảng `khoa_nhung`** (mục 5.3 / 5.5 cũ): `frame-ancestors` là tệp tĩnh `_headers` nên khóa trong D1 không chặn được gì; trang Chia
  sẻ chỉ dựng URL cấu hình + mã nhúng + xem trước. Thêm nguồn nhúng = sửa `NGUON_NHUNG` + `frame-ancestors` của `/nhung` rồi phát hành.
- **Topology**: không lưu TopoJSON; mỗi ấp là MultiPolygon, hai ấp kề nhau DÙNG CHUNG đỉnh, mọi phép sửa (`dichDinh`, `themDinh`,
  `xoaDinh`, `ganVung`) giữ điều đó - đơn giản hơn mà vẫn không hở / chồng (kiểm bằng `kiemRanh`, dò ngẫu nhiên trên dữ liệu thật).
- **Làm tròn 0,1 mm, không 0,1 m** (bẫy thật, dò ra lúc làm): điểm cắt mới trên cạnh dài bị đẩy lệch vài cm sinh dải mỏng hàng chục m²
  -> 14/40 phép "Gán vùng" ngẫu nhiên hỏng. Nay 0/40.
- **Đỉnh trên ranh xã**: mọi đỉnh ấp nằm trên ranh xã đều trùng GÓC ranh xã (cùng nút OSM) -> KHÓA khi kéo (dời là mất đất); đỉnh người
  dùng thêm vào giữa cạnh ranh xã chỉ trượt trên cạnh đó. Alt bỏ ràng buộc.
- **Cử chỉ hợp tác** ở bản nhúng: con lăn không Ctrl cuộn TRANG CHỦ (bản đồ nhắc); bấm vào bản đồ thì con lăn phóng tới khi chuột rời /
  bấm ra ngoài; cảm ứng chạm một lần để bật (rồi y như studio). `?cuon=tu-do` tắt.

## 11. Tiến độ (20/10/2026)
| Phase | Kết quả |
|---|---|
| M1 | `src/studio/khung-nhin.ts` -> `src/ban-do/khung-nhin.ts` (+ cử chỉ hợp tác); `src/ban-do/lop-ap.ts` (tô vùng vào ảnh nền, viền hình học, rèm 3D), `src/ban-do/nen.ts` (nạp nền, nhãn DOM, tia chạm địa hình `src/loi/tia-dia-hinh.ts`) |
| M2 | `src/loi/ranh-ap.ts`, `src/loi/vn2000.ts` (khớp proj4 < 1 cm), `src/loi/nhung.ts` (giao thức v1, thang màu) - `ranh-ap.test.ts` 34 test |
| M3 | Migration `0016_ranh_gioi_ap.sql`; `workers/api/src/ranh-ap.ts` (tuyến studio + công khai) - `ranh-ap-may-chu.test.ts` trên SQLite thật |
| M4 | `ranh-gioi.html` + `src/studio/ranh-gioi.ts` (studio build); bài thử `tools/thu/ranh-gioi.mjs` (kéo đỉnh chung, góc xã khóa, gán vùng, máy chủ giả: duyệt cần căn cứ) |
| M5 | `GET /api/ban-do/v1/ap[?crs=vn2000]`, `/ap/canh`, `/xa` qua Pages Function (đúng 3 đường); `docs/openapi-ban-do-v1.yaml` |
| M6 | `nhung.html` + `src/nhung/*` (12 kB gzip riêng), `sdk/ban-do-xa.ts`; Chia sẻ ở trang Ranh giới; bài thử `tools/thu/nhung.mjs` (khác nguồn, mọi lệnh SDK, cuộn trang chủ) |
| M7 | Cổng `ngan-sach.mjs` thêm: `/nhung` tháo + đặt lại CSP / XFO, frame-ancestors đúng danh sách, mọi trang khác `'none'`, gói nhúng <= 250 kB |
| M8 | XONG 21/10 07:10: phiếu `~/projects/ubnd/20261020-tich-hop-ban-do-3d-dat-dai.md` -> ubnd PR #1082 (trang chủ 2D dưới ra-đa, `/ban-do`, mọi trang tính có cột Ấp, hộp hồ sơ ấp SVG), Pages `bae705c0`; CSP + gói đo từ ngoài đạt, trong trang cần SSO - người dùng xem |

## 12. Sửa ở studio -> web nhúng cập nhật theo (người dùng chốt 21/10/2026)
- Trước: bản đồ nhúng chỉ vẽ dữ liệu SINH trong gói phát hành; chỉ ranh ấp (khi công bố) tới web nhúng, sửa ở World Editor thì không.
- Nay `src/ban-do/nen.ts` đọc CÙNG gói thế giới đã xuất bản mà trò chơi đọc (`GET /api/the-gioi`) và áp bằng chính `apPatch` + `apSuaDat`
  (`src/loi/nen-nhung.ts`): đường (ẩn / sửa / vẽ mới / chèn đỉnh), nhà (sửa / vẽ mới), vùng (ruộng, vườn, khu dân cư, bãi đỗ, khu cấm,
  mặt nước...), hạ tầng tuyến (sông, mương, cầu, dây điện...), mô hình đặt thêm (chấm), công trình tham số (khối mặt bằng), địa hình
  (bút, san nền, lưới nhập - lưới đất dựng lại). Không nạp mô hình `.glb` (bản đồ nhẹ).
- Trang nhúng hỏi lại ranh ấp + gói thế giới mỗi 3 phút khi đang hiện và khi tab hiện lại; đổi thì vẽ lại TẠI CHỖ (giữ khung nhìn, ấp
  chọn, màu số liệu bên nhúng đã gửi) và gửi `sanSang` mới. Độ trễ thực tế: <= 3 phút + bộ đệm API (60 s).
- Trang studio `/ranh-gioi` cũng vẽ gói thế giới (người sửa ranh thấy đường / kênh vừa vẽ ở World Editor để bắt theo).
- Kiểm: `nen-nhung.test.ts`; `tools/thu/nhung.mjs cap-nhat` (gói g1 -> g2 có sửa địa hình + ranh DA_DUYET, không tải lại trang).
