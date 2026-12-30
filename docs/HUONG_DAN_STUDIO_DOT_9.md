# Hướng dẫn World Editor (studio) - đợt 9

Trang: `https://studio-nuicam3d.tsumind.com/studio.html` (trong lúc chuyển: tên miền cũ trong `GOC_CU` của `src/loi/ten-mien.ts`) (đăng nhập Cloudflare Access bằng email được cấp). Trang quản trị: `/` (cùng tên
miền). Mọi thay đổi trên bản đồ là BẢN NHÁP trên máy bạn cho tới khi Gửi duyệt / Xuất bản. Tài liệu kỹ thuật: `docs/KIEN_TRUC_DOT_9.md`.

## 1. Bố cục

- **Thanh trên**: công cụ Chọn (V), Điểm (1), Đường (2), Vùng (3), Nhà (4), Mô hình (5), Cây, Phương tiện, Địa hình (6), Hạ tầng (7),
  Hư hỏng (8), Công trình (9), Rải (0), Đo (U); Hoàn tác / Làm lại (Ctrl+Z / Ctrl+Shift+Z); Xuất bản (Ctrl+S, kèm số thay đổi).
- **Bảng trái**: tìm (Ctrl+F hoặc /), thống kê (bấm một dòng để mở danh sách lọc sẵn), bảng sửa đối tượng đang chọn hoặc tùy chọn
  của công cụ đang dùng. Kéo mép phải để đổi rộng, nút « để thu gọn (nhớ trên máy).
- **Bảng phải** (nút bên phải): Cây đối tượng (O), Góc nhìn (K), Nền (B), Lớp (L), Vấn đề (I), Thay đổi (C), Lịch sử (H), Phiên
  bản, Nhập / Xuất, Phím (?), Khác.
- **Thanh dưới**: thước tỉ lệ, tọa độ (vĩ / kinh độ, cao độ, x / z), FPS · tam giác · lượt vẽ · số hình / ảnh · bộ nhớ, chú giải
  trạng thái (nháp cam / đã gửi duyệt xanh / đã xuất bản), nhãn NGOẠI TUYẾN khi mất mạng.

## 2. Chọn và sửa

- Bấm đối tượng để chọn; **Shift + bấm** chọn thêm; **Shift + kéo** trên bản đồ = chọn khung; **Ctrl + bấm** bỏ một đối tượng.
- **Thuộc tính chung** (mọi đối tượng): tên, nhóm (thư mục), thẻ; thanh trượt Dời đông / Dời nam / Xoay thêm / Nâng cao độ / Tỉ lệ -
  khi kéo, bản gốc hiện MỜ để so, thả ra = một bước hoàn tác, nhấp đúp = về 0; Mảng thẳng / vòng; Nhân bản (Ctrl+D); Chọn tất cả cùng
  loại; Ẩn; Khóa; Lịch sử đối tượng (trước / sau mỗi lần xuất bản).
- **Nhiều đối tượng**: nhân bản, xóa, dời, xoay quanh tâm, căn (tây / đông / bắc / nam / giữa), phân bố đều, nhóm / rã nhóm. Chọn
  đúng hai VÙNG: Hợp / Giao / Trừ / Phần không chung.
- **Cây đối tượng (O)**: thư mục theo nhóm rồi theo loại; Ẩn / Khóa từng dòng; bấm = chọn + bay tới; nhấp đúp = đổi tên; kéo một
  dòng thả lên tên thư mục để chuyển; Cô lập phần đang chọn / Hiện tất cả.
- Tay cầm mô hình: W / E / R (dời / xoay / co giãn), X bật bắt lưới (1 m, 15 độ, 0,1 lần), trục Thế giới / Cục bộ, **Bám mặt** (thả
  xuống mái, sàn công trình, mặt cầu).
- Bắt điểm khi vẽ (bảng Lớp): đầu đường, đỉnh, trên cạnh, giữa đoạn, giao điểm, vuông góc, thẳng trục X / Z, lưới (m). Giữ Alt =
  tạm tắt. Shift = góc 15 độ.

## 3. Đường và hạ tầng

- Bảng đường: loại đường (Cao tốc, Quốc lộ, Tỉnh lộ, Hương lộ, Đường xã...), bề rộng, 12 MẶT ĐƯỜNG (nhựa, bê tông, bê tông đúc khe
  10 m, đất đỏ, đất cứng, đất sét, đất lầy, cát, đá dăm, cấp phối, gạch, đang thi công + mặt nền), tốc độ tối đa / tối thiểu, một
  chiều, mặt cắt ngang (vỉa hè, rãnh, cống), dải phân cách 5 kiểu, cột đèn / cột điện dọc tuyến, vạch kẻ (tim đứt / liền / đôi, màu,
  vạch mép, vạch dừng), gạch vỉa hè 5 kiểu (cả tuyến hoặc từng đoạn), biển báo đầu / cuối tuyến, độ dốc + cảnh báo dốc (ngưỡng đặt
  được), Uốn cong (spline), Làm mượt, Giản lược, Đảo chiều, Gộp hai tuyến (Shift chọn tuyến thứ hai).
- Nhấp đúp đường sinh từ OpenStreetMap = sửa hình (bản gốc ẩn, bản sao sửa được); Shift + nhấp đúp = chèn điểm nối.
- **Hạ tầng (7)**: cầu bê tông / sắt, cống, bờ đất, đường ruộng, rãnh, mương, sông / kênh (mặt nước bơi được, mực nước chỉnh được),
  đường dây điện, cột mốc ranh giới, hàng pin mặt trời. **Hư hỏng (8)**: ổ gà, ổ voi, sụt lún, sạt lở (xe xóc + chậm lại).
- Bấm vào HỒ (OSM) để chỉnh mực nước.

## 4. Vùng, điểm, đo đạc

- Vùng: ruộng lúa (mực nước ruộng; cây / nhà không mọc trong ruộng), mặt nước (mực tuyệt đối), khu dân cư, vườn cây, bãi đỗ, hàng
  rào, khu cấm. Vẽ lỗ, Tách bằng đường vẽ, Đệm (dương nới ra, âm co vào), San nền dưới vùng. Bảng Vấn đề báo vùng TỰ CẮT (lỗi) và
  CHỒNG LẤN (cảnh báo).
- Điểm (địa danh, lưu thẳng máy chủ): loại tham quan, tín ngưỡng, đỉnh núi, điểm ngắm, di tích, mốc, trạm kiểm soát, vị trí camera
  (chỉ studio); ảnh, nhãn, thuộc tính tùy biến theo LƯỢC ĐỒ do quản trị đặt (nút "Sửa lược đồ thuộc tính điểm"). Thu nhỏ bản đồ thì
  ghim gom cụm (bấm cụm để phóng tới).
- **Đo (U)**: bấm các điểm -> khoảng cách từng đoạn + tổng, góc, cao độ, tiết diện địa hình; "Khép thành vùng" để đo diện tích.

## 5. Địa hình, công trình, mô hình

- **Địa hình (6)**: nét tròn (cũ) hoặc cọ Nâng / Hạ / San phẳng / Làm mịn (bán kính, cường độ, mờ biên, áp lực bút) - kéo giữ chuột
  để vẽ; Sơn mặt đất 8 lớp (tự động theo dốc); Heightmap: nhập .asc / .tif (GeoTIFF UTM 48N) / .png 16-bit / .raw, xuất PNG 16-bit +
  .pgw và .asc. Lưới độ cao 30 m mỗi ô.
- **Công trình (9)**: nhà tham số (rộng, sâu, số tầng, kiểu mái, kiểu cầu thang) - sau khi đặt sửa từng tầng, mái, màu, cầu thang
  (thẳng / L / U / xoắn / dốc - tự tính bậc 2h + b = 600-630 mm, tự khoét lỗ thông tầng), lỗ sàn, cửa; "Xem tới tầng" để nhìn bên
  trong. Mẫu nhanh: vòng xoay, công viên, cụm pin mặt trời, cổng chào.
- **Mô hình (5)**: thư viện 10 nhóm, tìm, thẻ, ảnh xem trước; kéo thả ô mẫu vào bản đồ. "Nhập mô hình..." nhận GLB / glTF / OBJ + MTL /
  FBX / DAE / Rhino .3dm: chọn đơn vị + trục Z lên, xem báo cáo (tam giác 3 mức chi tiết, dung lượng Meshopt, cảnh báo) rồi tải lên.
  Bản đặt có "Đổi mẫu", "Chạy theo tuyến đường gần nhất" (phương tiện).
- **Rải (0)**: theo nét cọ hoặc trong vùng; mật độ, cỡ, dốc tối đa, khoảng cách tối thiểu, tránh đường / nhà, nhiều mẫu.

## 6. Nháp, gửi duyệt, xuất bản, phiên bản

- Nháp lưu tự động trên máy (localStorage mỗi thay đổi + IndexedDB 30 giây). Mất nháp (xóa dữ liệu trình duyệt) -> mở lại sẽ có
  thanh "Khôi phục bản tự lưu". Mất mạng: vẫn soạn được; Gửi duyệt sẽ xếp hàng và tự gửi khi có mạng.
- **Gửi duyệt** (Biên tập): người có quyền Xuất bản duyệt / trả lại ở bảng Thay đổi. **Xuất bản** bị chặn khi bảng Vấn đề còn LỖI.
  Biên tập viên được giao PHẠM VI chỉ gửi được thay đổi trong khu vực đó (viền tím trên bản đồ).
- **Phiên bản**: mỗi lần xuất bản có số; so sánh một phiên bản với nháp / với bản đang dùng (theo đối tượng, bấm để tới); Khôi phục
  (chỉ quản trị).
- Nhiều người cùng mở studio: đối tượng người khác đang chọn có viền cam; chọn trùng sẽ được nhắc (khóa mềm).

## 7. Nhập / Xuất

- Nhập GeoJSON, KML, GPX, Shapefile (.shp + .dbf + .prj), DXF: chọn hệ tọa độ (WGS84, UTM 48N, VN-2000 UTM 48N, VN-2000 kinh tuyến
  trục 104°45' An Giang), ánh xạ từng lớp sang đường / hạ tầng / vùng / nhà / mô hình / biển hoặc bỏ qua. AutoCAD DWG: lưu DXF trước;
  GPKG: xuất GeoJSON từ QGIS; SketchUp: xuất DAE / GLB.
- Xuất GeoJSON (WGS84), DXF (UTM 48N, mét), GLB (các lớp đang thấy), ảnh PNG, PDF A4 / A3 có tỉ lệ + thước + chú giải + hướng Bắc
  (nên chuyển 2D - phím D - trước khi in).
- Đường bay camera: thêm khung hình khóa ở các góc nhìn -> Xem trước / Quay video WebM; "Ẩn toàn bộ giao diện" để chụp sạch (Esc hiện
  lại). Bảng Nền: giờ trong ngày, sương mù, nền Bản đồ / ảnh vệ tinh + độ đậm.

## 8. Quản trị (trang `/`)

- Người dùng: cấp vai trò (Quản trị, Biên tập, Thẩm định, Xuất bản, Giám sát, Agent, Người xem); cột Phạm vi (giao ở World Editor:
  chọn vùng -> "Giao phạm vi"; bỏ ở đây). Người đó còn phải có trong danh sách email của ứng dụng Cloudflare Access.
- Sao lưu: tải bản sao lưu nội dung; danh sách SAO LƯU TỰ ĐỘNG hằng ngày (giữ 30 bản, tải về, "Sao lưu ngay"); Khôi phục từ tệp.
  Khôi phục gói thế giới từ bản sao lưu: lấy trường `theGioi.patch` của tệp, nạp vào studio (bảng Khác - nhập JSON) rồi Xuất bản.
- Thế giới: các phiên bản đã xuất bản, Dùng lại bản cũ.
- Nhật ký: quản trị / giám sát xem tất cả; vai trò khác chỉ thấy của mình.

## 9. Phím tắt

Xem bảng Phím (?) - có ô ĐỔI PHÍM cho công cụ và lệnh thường dùng (nhớ trên máy). Alt + 1..9 gọi góc nhìn đã lưu.
