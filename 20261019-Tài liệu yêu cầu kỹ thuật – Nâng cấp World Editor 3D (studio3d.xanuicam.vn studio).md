# Tài liệu yêu cầu kỹ thuật (Technical Requirements Document)

**Dự án:** Nâng cấp World Editor 3D chuyên nghiệp – studio3d.xanuicam.vn/studio **Phiên bản:** 1.0 – ngày 19/10/2026 **Đối tượng đọc:** Lập trình viên / nhóm phát triển

## 1. Tổng quan và mục tiêu

### 1.1. Bối cảnh

Trang studio3d.xanuicam.vn/studio hiện là một trình biên tập bản đồ 3D (World Editor) chạy trên trình duyệt, cho phép xem địa hình, vẽ đường, nhà, vùng, ghim địa danh và đặt mô hình. Chủ dự án muốn nâng cấp thành một **nền tảng biên tập không gian 3D, bản đồ và mô phỏng chuyên nghiệp**, đạt chuẩn của công cụ biên tập game và GIS trên nền web, đồng thời có khả năng tiếp nhận tài nguyên từ các phần mềm thiết kế chuyên nghiệp như Rhino, AutoCAD, SketchUp.

### 1.2. Mục tiêu

1. Thực hiện đầy đủ thao tác **Tạo mới – Chỉnh sửa – Xóa – Quản lý (CRUD)** đối với: địa hình, đường xá, sông ngòi, khu vực (vùng), công trình (nhà), cây cối, phương tiện và các mô hình 3D tùy chỉnh.
2. Có bộ công cụ biên tập địa hình (sculpt, paint texture, heightmap/DEM) và công cụ vẽ vector (điểm, đường, vùng) với snapping, đo đạc tự động.
3. Có thư viện tài nguyên phân loại, nhập mô hình từ các định dạng phổ biến và từ phần mềm CAD/3D chuyên nghiệp.
4. Có giao diện chuyên nghiệp: toolbar, outliner, inspector, layers, hotkeys, undo/redo.
5. Vận hành mượt với bản đồ lớn (hàng chục nghìn đối tượng), lưu tự động, quản lý phiên bản, phân quyền, đồng bộ nhiều người dùng.

### 1.3. Ngoài phạm vi (giai đoạn này)

- Không yêu cầu thay thế hoàn toàn Rhino/AutoCAD/SketchUp về mô hình hóa chi tiết (NURBS, BIM đầy đủ). Hệ thống **nhập/xuất và hiển thị** dữ liệu từ các phần mềm đó, không tái tạo toàn bộ công cụ mô hình hóa của chúng.
- Không bao gồm ứng dụng di động riêng (chỉ yêu cầu giao diện xem được trên trình duyệt di động).

## 2. Hiện trạng hệ thống (theo ảnh chụp màn hình)

Nhà phát triển cần giữ lại các thành phần đang hoạt động tốt và nâng cấp theo yêu cầu bên dưới.

| Thành phần | Hiện trạng ghi nhận |
| --- | --- |
| Thanh trên | Nút: Chọn, Điểm, Đường, Vùng, Nhà, Mô hình, Địa hình; Hoàn tác, Làm lại, Xuất bản (kèm số thay đổi) |
| Thanh trái | Ô tìm kiếm địa danh/đường/tọa độ; bảng thống kê (Đường, Nhà, Vùng, Mô hình đặt thêm, Địa danh/đơn vị, Thay đổi chưa xuất bản, Vấn đề); hiển thị vai trò (quản trị) |
| Thanh phải | Phóng to/thu nhỏ, la bàn, 2D, Mặt đất, Nền, Lớp, Vấn đề, Thay đổi, Lịch sử, Phím tắt, Khác |
| Khung 3D | Địa hình 3D có ảnh vệ tinh, đường, nhà, ghim địa danh, minimap, thước tỷ lệ |
| Thanh trạng thái | Tọa độ (vĩ/kinh độ, cao độ, x/z), FPS, số tam giác, số lượt vẽ (draw calls), trạng thái nháp/đã gửi duyệt/đã xuất bản |
| Quy mô dữ liệu | Khoảng 318 đường, 14 nhà, 15 vùng, 3 mô hình đặt thêm, 39 địa danh, 23 đơn vị |
| Quy trình | Có luồng nháp → gửi duyệt → xuất bản; có phát hiện lỗi/cảnh báo (0 lỗi, 34 cảnh báo) |

**Điểm cần cải thiện nhận thấy từ ảnh chụp:** kết cấu nền (texture) vệ tinh bị mờ/nhòe ở khoảng cách trung bình; nhà đang ở dạng khối đơn giản; chưa có công cụ sculpt địa hình, scatter cây, thư viện phương tiện, outliner dạng cây; chưa thấy công cụ đo đạc và quản lý nhiều lớp bản đồ ở mức chuyên nghiệp.

## 3. Lộ trình triển khai đề xuất

| Giai đoạn | Nội dung chính | Kết quả bàn giao |
| --- | --- | --- |
| Giai đoạn 0 – Khảo sát (1–2 tuần) | Rà soát mã nguồn, dữ liệu, hạ tầng hiện có; chốt công nghệ | Tài liệu thiết kế kiến trúc (TDD), kế hoạch chi tiết |
| Giai đoạn 1 – Nền tảng (4–6 tuần) | Tái cấu trúc module, mô hình dữ liệu, lệnh (command) + undo/redo, outliner, inspector, phân quyền | Lõi editor ổn định |
| Giai đoạn 2 – Địa hình và vector (4–6 tuần) | Sculpt, paint texture, heightmap/DEM; điểm/đường/vùng với snapping và đo đạc | Bộ công cụ bản đồ |
| Giai đoạn 3 – Đối tượng và tài nguyên (4–6 tuần) | Thư viện, import mô hình, gizmo, scatter, LOD, vật liệu | Bộ công cụ đối tượng 3D |
| Giai đoạn 4 – Hiệu năng và cộng tác (3–4 tuần) | Culling, instancing, streaming, auto-save, phiên bản, đồng bộ thời gian thực | Bản đạt chỉ tiêu hiệu năng |
| Giai đoạn 5 – Nhập/xuất chuyên nghiệp và hoàn thiện (3–4 tuần) | CAD/Rhino/SketchUp pipeline, QA/QC, tài liệu, đào tạo | Bản nghiệm thu |

Thời gian trên là ước tính tham khảo; lập trình viên cần điều chỉnh sau giai đoạn khảo sát.

## 4. Yêu cầu chức năng

Mức ưu tiên: **P0** = bắt buộc; **P1** = quan trọng; **P2** = nên có.

### 4.1. Biên tập địa hình và bản đồ

| Mã | Chức năng | Mô tả chi tiết | Ưu tiên |
| --- | --- | --- | --- |
| TER-01 | Sculpt: Raise / Lower | Cọ nâng/hạ địa hình; chỉnh bán kính, cường độ, độ mờ biên (falloff: tuyến tính, mượt, hằng) | P0 |
| TER-02 | Sculpt: Smooth / Flatten | Làm mịn; san phẳng theo cao độ chọn trước hoặc cao độ điểm bấm đầu tiên | P0 |
| TER-03 | Cọ nâng cao | Tạo đồi, thung lũng, hố vực bằng cọ; hỗ trợ cọ theo hình (brush stamp) và áp lực bút (pen pressure) | P1 |
| TER-04 | Nhập Heightmap/DEM | Nhập GeoTIFF, PNG 16-bit, RAW, ASC; chọn hệ tọa độ, khoảng cao độ, độ phân giải; xem trước trước khi áp | P0 |
| TER-05 | Xuất Heightmap/DEM | Xuất GeoTIFF/PNG 16-bit kèm file tọa độ (world file) | P1 |
| TER-06 | Vật liệu bề mặt (splat map) | Vẽ lớp Grass, Rock, Dirt, Road asphalt, Sand, Water… bằng cọ; tối thiểu 8 lớp; có blend theo độ dốc/cao độ | P0 |
| TER-07 | Tự động hóa | San nền theo vùng/đường (terrain conforming): địa hình tự điều chỉnh dưới nhà, đường, vùng | P1 |
| TER-08 | Chia ô (tiling/chunk) | Địa hình chia chunk, có LOD, nạp/giải phóng theo camera; chỉnh sửa theo chunk để tiết kiệm bộ nhớ | P0 |
| TER-09 | Mặt nước | Sông, hồ, biển có mực nước chỉnh được; tự cắt theo địa hình | P1 |
| TER-10 | Nền bản đồ | Chuyển đổi ảnh vệ tinh, bản đồ nền, không nền; chỉnh độ trong suốt; hỗ trợ nguồn XYZ/WMTS/WMS; sửa lỗi mờ/nhòe texture (mipmap, anisotropic filtering, chọn mức zoom phù hợp) | P0 |

### 4.2. Công cụ vẽ Vector (Điểm – Đường – Vùng)

**Điểm (Points)**

- Loại điểm: địa danh, mốc, vị trí camera, trạm kiểm soát, đơn vị; mỗi loại có biểu tượng và thuộc tính riêng. (P0)
- Thuộc tính tùy biến (schema do quản trị định nghĩa): tên, mô tả, ảnh, liên kết, nhãn. (P1)
- Hiển thị nhãn có tránh chồng lấn (label collision), gom cụm khi thu nhỏ (clustering). (P1)

**Đường (Lines)**

- Loại đường: giao thông (nhiều cấp), sông ngòi, đường dây điện, ranh giới. Mỗi loại có mặt cắt (profile) và vật liệu riêng; đường giao thông tự dán theo địa hình. (P0)
- Snapping: bắt điểm đầu/cuối, điểm giữa, đỉnh, giao điểm, vuông góc, trục X/Z, lưới; bật/tắt từng loại. (P0)
- Đỉnh (vertex): thêm, xóa, kéo, chèn trên đoạn; đường cong Bezier/spline. (P0)
- Tự động tính: chiều dài, độ dốc từng đoạn và trung bình, chênh cao; cảnh báo vượt ngưỡng độ dốc cấu hình được. (P0)
- Giao lộ: tự phát hiện và tạo mặt giao lộ; nối đường vào nhau (topology). (P1)

**Vùng (Polygons/Zones)**

- Loại vùng: khu dân cư, quy hoạch, vùng cấm, nông nghiệp, rừng, mặt nước… Có màu, họa tiết, độ trong suốt cấu hình được. (P0)
- Tự động tính diện tích và chu vi; hỗ trợ lỗ (hole) bên trong vùng; kiểm tra tự cắt (self-intersection) và chồng lấn giữa các vùng. (P0)
- Phép toán hình học: hợp, cắt, trừ, tách, gộp vùng; đệm (buffer). (P1)
- Vùng có thể tác động địa hình (san phẳng) hoặc là nơi thả tự động cây/đối tượng (scatter theo vùng). (P1)

**Công cụ đo đạc chung (P1):** đo khoảng cách, diện tích, góc, cao độ, tiết diện địa hình (profile line); hiển thị đơn vị mét/km/ha.

### 4.3. Quản lý đối tượng 3D và tài nguyên

**Thư viện tài nguyên (Asset Library)**

| Nhóm | Nội dung | Ghi chú |
| --- | --- | --- |
| Buildings | Nhà dân, công trình công cộng, hạ tầng đô thị | Có biến thể (số tầng, kiểu mái, màu) |
| Nature / Vegetation | Cây đơn lẻ, thảm thực vật, đá, mặt nước | Có biến thể ngẫu nhiên, gió nhẹ (tùy chọn) |
| Vehicles | Ô tô, xe máy, xe tải, xe buýt… | Chế độ tĩnh hoặc chạy theo tuyến (path animation) |
| Props / Street furniture | Cột đèn, biển báo, hàng rào… | Đặt theo đường (đều khoảng cách) |
| Custom Models | Mô hình người dùng tải lên | Quản lý theo thư mục, thẻ (tag), tìm kiếm, xem trước 3D |

Yêu cầu chung: tìm kiếm, lọc theo thẻ, kéo thả vào khung 3D, xem trước thumbnail, quản lý phiên bản tài nguyên, thống kê dung lượng và số lần sử dụng. (P0)

**Nhập mô hình (Import)**

| Định dạng | Cách xử lý | Ưu tiên |
| --- | --- | --- |
| GLB / glTF | Hỗ trợ trực tiếp, định dạng chuẩn của hệ thống | P0 |
| OBJ (kèm MTL) | Chuyển đổi sang GLB phía máy chủ hoặc trình duyệt | P0 |
| FBX | Chuyển đổi sang GLB (FBX2glTF hoặc tương đương) | P0 |
| DXF | Đọc đường/đa giác/khối 3D đơn giản; ánh xạ lớp (layer) sang lớp bản đồ | P1 |
| DWG (AutoCAD) | Chuyển DWG sang DXF/GLB bằng dịch vụ chuyển đổi phía máy chủ (ví dụ thư viện hoặc dịch vụ được cấp phép); cần đánh giá bản quyền | P1 |
| 3DM (Rhino) | Đọc bằng rhino3dm hoặc chuyển đổi; mesh hóa NURBS với dung sai cấu hình được | P1 |
| SKP (SketchUp) | Chuyển đổi sang GLB (SketchUp SDK/Collada); hoặc yêu cầu người dùng xuất DAE/GLB từ SketchUp | P1 |
| IFC (BIM) | Đọc bằng web-ifc; hiển thị và giữ thuộc tính; chỉ xem, chưa chỉnh sửa | P2 |
| GeoJSON / KML / Shapefile / GPKG | Nhập dữ liệu vector bản đồ; chọn hệ tọa độ (EPSG) | P0 (GeoJSON), P1 (còn lại) |

Quy trình nhập bắt buộc: **kiểm tra (validate) → chuẩn hóa → tối ưu → lưu**. Bao gồm: kiểm tra giới hạn dung lượng và số tam giác; chuẩn hóa đơn vị và trục (Y-up); tính lại pháp tuyến; nén Draco hoặc Meshopt; nén texture sang KTX2/WebP; tự tạo LOD (tối thiểu 3 mức) và bounding volume; báo cáo kết quả (số tam giác trước/sau, dung lượng, cảnh báo) cho người dùng. (P0)

**Xuất (Export):** GLB, GeoJSON, DXF (đường/vùng), PNG/JPG ảnh chụp bản đồ, PDF bản vẽ có tỷ lệ và chú giải (P1), heightmap (xem TER-05).

**Công cụ tương tác không gian (Gizmo)**

- Translate / Rotate / Scale theo trục X, Y, Z và theo mặt phẳng; chuyển đổi hệ tọa độ Local / World. (P0)
- Surface Snapping (bám địa hình/mặt công trình, có tùy chọn căn theo pháp tuyến bề mặt) và Grid Snapping (bước lưới, bước góc, bước tỷ lệ cấu hình được). (P0)
- Chọn: bấm, kéo khung, chọn nhiều (Shift/Ctrl), chọn theo loại/lớp, chọn tất cả cùng loại. (P0)
- Clone (Ctrl+D), nhân bản hàng loạt (mảng tuyến tính/vòng tròn), xóa (Delete), nhóm/rã nhóm. (P0)
- Căn chỉnh và phân bố đều (align/distribute). (P1)
- **Scatter Tool:** rải cây/đá theo cọ hoặc theo vùng; tham số mật độ, ngẫu nhiên hóa xoay/tỷ lệ/biến thể, độ dốc tối đa, khoảng cách tối thiểu, tránh đường và nhà; kết xuất bằng GPU instancing. (P0)
- Khóa đối tượng, ẩn/hiện, cô lập (isolate). (P0)

**Thuộc tính đối tượng (Inspector):** tọa độ, xoay, tỷ lệ, kích thước, vật liệu, lớp, thẻ, thuộc tính tùy biến, siêu dữ liệu nguồn (tệp gốc, người tạo, thời gian). (P0)

### 4.4. Giao diện và trải nghiệm (UI/UX)

**Thanh công cụ trên (Top Toolbar)**

- Giữ các nút: Chọn, Điểm, Đường, Vùng, Nhà, Mô hình, Địa hình; bổ sung Cây/Thiên nhiên, Phương tiện, Đo đạc. (P0)
- Hiển thị phím tắt trong tooltip; chế độ công cụ đang hoạt động nổi bật rõ ràng; thanh tùy chọn công cụ (tool options bar) thay đổi theo công cụ. (P0)

**Bảng trái (Sidebar)**

- Giữ ô tìm kiếm; mở rộng tìm theo tên, thuộc tính, tọa độ, loại đối tượng. (P0)
- **Outliner (cây phân cấp):** nhóm theo loại/lớp/thư mục; kéo thả sắp xếp; biểu tượng ẩn/hiện, khóa; bấm để chọn và bay camera tới đối tượng; đổi tên tại chỗ. (P0)
- Bảng thống kê: đường, nhà, vùng, mô hình đặt thêm, địa danh/đơn vị, thay đổi chưa xuất bản, lỗi/cảnh báo; bấm vào số liệu để lọc danh sách hoặc xem chi tiết lỗi. (P0)
- Có thể thu gọn, kéo đổi độ rộng; ghi nhớ bố cục theo người dùng. (P1)

**Bảng phải (Right Toolbar) và Inspector**

- Camera: xoay/di chuyển/phóng (orbit/pan/zoom), bay tới đối tượng, lưu và gọi lại góc nhìn (bookmark), chế độ ngang tầm mắt (walk/first-person). (P0)
- Chuyển 2D/3D, bật/tắt lưới, la bàn, minimap, thước tỷ lệ. (P0)
- Quản lý lớp bản đồ (Layers): bật/tắt, độ trong suốt, thứ tự, khóa, kiểu hiển thị; nhóm lớp. (P0)
- Lịch sử thao tác: Undo/Redo không giới hạn hợp lý (tối thiểu 200 bước), danh sách lịch sử có thể nhảy tới một bước. (P0)
- Chế độ cinematic: tạo đường bay camera (keyframe), xem trước, xuất video/chuỗi ảnh; ẩn toàn bộ giao diện. (P2)
- Chế độ ánh sáng/thời gian trong ngày, sương mù, bóng đổ (có bật/tắt để giữ hiệu năng). (P2)

**Phím tắt (Hotkeys) – đề xuất mặc định, cho phép tùy chỉnh**

| Phím | Chức năng | Phím | Chức năng |
| --- | --- | --- | --- |
| V | Chọn | G / R / S | Di chuyển / Xoay / Tỷ lệ |
| P | Điểm | L | Đường |
| Z | Vùng | H | Nhà |
| M | Mô hình | T | Địa hình |
| Ctrl+Z / Ctrl+Y | Hoàn tác / Làm lại | Ctrl+D | Nhân bản |
| Delete | Xóa | Ctrl+S | Lưu |
| F | Bay tới đối tượng | Esc | Hủy thao tác / bỏ chọn |
| Shift (giữ) | Chọn thêm / ràng buộc | Alt (giữ) | Tạm tắt snapping |

Có bảng “Phím tắt” (đã có nút Phím) liệt kê đầy đủ và cho phép đổi phím.

**Yêu cầu giao diện chung:** nền tối nhất quán với hiện tại; hỗ trợ tiếng Việt và sẵn sàng đa ngôn ngữ (i18n); phản hồi trực quan khi thao tác (preview khi vẽ, tooltip đo đạc); thông báo lỗi dễ hiểu; có hướng dẫn nhanh (onboarding) cho người mới. (P0)

### 4.5. Quản lý dữ liệu, phiên bản và phân quyền

- **Auto-save:** tự lưu bản nháp định kỳ (mặc định 30 giây) và sau mỗi thay đổi lớn; lưu ngoại tuyến tạm (IndexedDB) khi mất mạng và đồng bộ lại khi có mạng. (P0)
- **Version Control / History Log:** mỗi lần xuất bản tạo một phiên bản có đánh số, ghi chú, người thực hiện, thời gian; so sánh (diff) hai phiên bản ở mức đối tượng; khôi phục phiên bản cũ; nhật ký chi tiết từng thay đổi (ai, khi nào, đối tượng nào, trước/sau). (P0)
- **Quy trình duyệt:** giữ luồng Nháp → Gửi duyệt → Xuất bản; người duyệt xem danh sách thay đổi và có thể trả về/yêu cầu sửa. (P0)
- **Kiểm tra chất lượng dữ liệu (validation):** phát hiện lỗi/cảnh báo (đường tự cắt, vùng chồng lấn, nhà đè lên đường, đối tượng ngoài ranh giới, thiếu thuộc tính bắt buộc…); danh sách “Vấn đề” bấm để tới vị trí; chặn xuất bản khi còn lỗi mức nghiêm trọng. (P0)
- **Đồng bộ thời gian thực:** nhiều người cùng chỉnh sửa; hiển thị con trỏ/đối tượng người khác đang chọn; khóa mềm đối tượng đang sửa; xử lý xung đột (CRDT hoặc cơ chế khóa theo đối tượng). (P1)

**Phân quyền (RBAC)**

| Quyền | Quản trị viên | Biên tập viên | Người xem |
| --- | --- | --- | --- |
| Xem bản đồ và đối tượng | Có | Có | Có |
| Tạo/sửa/xóa đối tượng | Có | Có (trong phạm vi được giao) | Không |
| Sửa địa hình | Có | Theo cấp quyền | Không |
| Nhập/xóa tài nguyên thư viện | Có | Nhập được; xóa theo cấp quyền | Không |
| Gửi duyệt | Có | Có | Không |
| Duyệt và xuất bản | Có | Không (hoặc theo cấp quyền) | Không |
| Khôi phục phiên bản | Có | Không | Không |
| Quản lý người dùng, vai trò, cấu hình | Có | Không | Không |
| Xem nhật ký hoạt động | Có | Chỉ của mình | Không |

Hệ thống cần hỗ trợ phân quyền theo **khu vực/lớp** (ví dụ biên tập viên chỉ sửa một xã/khu), và có thể mở rộng vai trò mới.

## 5. Kiến trúc hệ thống

### 5.1. Nguyên tắc

- Tách bạch lớp: **Giao diện (UI)** – **Lõi editor (editor core)** – **Engine 3D** – **Dữ liệu/dịch vụ (backend)**.
- Mọi thay đổi trạng thái đi qua **Command Pattern** (mỗi lệnh có execute/undo/redo, có thể tuần tự hóa) để phục vụ undo/redo, lịch sử, đồng bộ thời gian thực và tự động lưu.
- Dữ liệu cảnh (scene) là nguồn sự thật duy nhất (single source of truth); engine chỉ hiển thị dữ liệu này.
- Mã nguồn module hóa, dùng TypeScript, có kiểm tra kiểu nghiêm ngặt, có kiểm thử đơn vị.

### 5.2. Công nghệ gợi ý (lập trình viên có thể đề xuất phương án tương đương, kèm lý do)

| Tầng | Gợi ý |
| --- | --- |
| Engine 3D | Three.js (kèm three-mesh-bvh, TransformControls) hoặc Babylon.js; ưu tiên WebGL2, chuẩn bị đường nâng cấp WebGPU |
| Giao diện | React/Vue + TypeScript; thư viện quản lý trạng thái (Zustand/Pinia hoặc tương đương) |
| Tính toán nặng | Web Workers + OffscreenCanvas; WASM cho hình học (ví dụ clipper2, earcut, geometry boolean) |
| Định dạng tài nguyên | glTF/GLB, nén Meshopt/Draco, texture KTX2 (Basis) hoặc WebP; heightmap 16-bit |
| Cơ sở dữ liệu | PostgreSQL + PostGIS (không gian, hệ tọa độ, truy vấn theo vùng); lưu thuộc tính linh hoạt bằng JSONB |
| Lưu trữ tệp | Object storage tương thích S3 (mô hình, texture, tile địa hình) + CDN |
| API | REST/GraphQL cho CRUD; WebSocket cho thời gian thực |
| Đồng bộ | Yjs/Automerge (CRDT) hoặc cơ chế khóa đối tượng + sắp xếp thao tác theo máy chủ |
| Xác thực | OAuth2/OIDC hoặc JWT có làm mới token; RBAC kiểm tra ở cả backend |
| Dịch vụ chuyển đổi | Worker/queue phía máy chủ cho DWG/3DM/SKP/FBX → GLB, tạo LOD, tạo thumbnail |
| Vận hành | Docker, CI/CD, giám sát (log, lỗi, hiệu năng), sao lưu tự động |

### 5.3. Cấu trúc module đề xuất

- `core/` – scene graph, command bus, undo/redo, selection, event, serialization
- `engine/` – renderer, camera, culling, instancing, LOD, material, picking
- `terrain/` – chunk, sculpt, splat, heightmap I/O
- `vector/` – point/line/polygon, snapping, topology, measurement
- `assets/` – thư viện, importer, optimizer, thumbnail
- `tools/` – mỗi công cụ một module (select, sculpt, scatter, gizmo…), đăng ký qua plugin API
- `ui/` – toolbar, outliner, inspector, layers, dialogs, hotkeys
- `sync/` – auto-save, realtime, version
- `api/` – client API, xác thực, phân quyền
- `validation/` – bộ quy tắc kiểm tra dữ liệu

Các công cụ và loại đối tượng phải đăng ký qua **plugin/registry** để thêm tính năng mới không phải sửa lõi.

### 5.4. Luồng xử lý tương tác 3D (tóm tắt)

1. Sự kiện chuột/bàn phím/cảm ứng → bộ điều phối công cụ (tool manager) → công cụ đang hoạt động.
2. Công cụ dùng picking (raycast có BVH hoặc GPU picking) để xác định đối tượng/điểm trên địa hình, áp dụng snapping.
3. Công cụ phát ra **lệnh** (command) → command bus thực thi → cập nhật scene data → engine cập nhật hiển thị (chỉ phần thay đổi).
4. Lệnh được ghi vào lịch sử (undo stack) và hàng đợi đồng bộ → auto-save/WebSocket → backend.
5. Bộ kiểm tra dữ liệu chạy nền sau thay đổi, cập nhật danh sách “Vấn đề”.

### 5.5. Mô hình dữ liệu (cốt lõi)

| Bảng/thực thể | Trường chính |
| --- | --- |
| `projects` (bản đồ/thế giới) | id, tên, hệ tọa độ (EPSG), phạm vi (bbox), cài đặt, ngày tạo |
| `users`, `roles`, `memberships` | id, email, vai trò, phạm vi quyền (dự án/khu vực/lớp) |
| `layers` | id, project\_id, tên, loại, thứ tự, hiển thị, khóa, kiểu |
| `features` (điểm/đường/vùng) | id, layer\_id, loại, hình học PostGIS (có Z), thuộc tính JSONB, trạng thái (nháp/chờ duyệt/đã xuất bản), version, người tạo/sửa, thời gian |
| `objects3d` (mô hình đặt trên bản đồ) | id, asset\_id, vị trí (x,y,z), xoay (quaternion), tỷ lệ, layer\_id, nhóm cha, thuộc tính, trạng thái |
| `assets` | id, tên, nhóm, thẻ, tệp gốc, tệp GLB tối ưu, LOD, thumbnail, số tam giác, dung lượng, đơn vị, phiên bản, người tải |
| `terrain_chunks` | id, project\_id, tọa độ chunk, độ phân giải, heightmap (tệp), splat map (tệp), version |
| `scenes_versions` | id, project\_id, số phiên bản, ghi chú, snapshot hoặc tham chiếu, người xuất bản, thời gian |
| `change_log` | id, project\_id, user\_id, loại thao tác, đối tượng, dữ liệu trước/sau (diff), thời gian |
| `issues` | id, đối tượng, mã quy tắc, mức độ (lỗi/cảnh báo), trạng thái xử lý |

Lập trình viên phải bàn giao **sơ đồ ERD** và mô tả chỉ mục (đặc biệt chỉ mục không gian GiST) trong tài liệu thiết kế.

## 6. Yêu cầu hiệu năng

Tối ưu đồ họa WebGL/3D để vận hành mượt các bản đồ lớn.

| Chỉ tiêu | Mục tiêu tối thiểu |
| --- | --- |
| Tốc độ khung hình | ≥ 60 FPS trên máy tầm trung (GPU tích hợp mới, 8 GB RAM) với cảnh 10.000 đối tượng hiển thị; ≥ 30 FPS trên máy yếu hơn nhờ chế độ chất lượng thấp |
| Quy mô dữ liệu | Hỗ trợ ≥ 50.000 đối tượng trong một dự án nhờ chia ô không gian và nạp theo vùng |
| Draw calls | Giữ dưới khoảng 300 lượt vẽ/khung hình trong cảnh điển hình (dùng instancing, gộp batch, atlas texture) |
| Số tam giác | Ngân sách tam giác theo khoảng cách (LOD); mặc định dưới khoảng 2 triệu tam giác/khung hình |
| Thời gian nạp ban đầu | Hiển thị được địa hình thô trong ≤ 3 giây (mạng thường), nạp dần chi tiết (progressive loading) |
| Độ trễ thao tác | Phản hồi chọn/kéo/vẽ < 100 ms; sculpt trơn tru, không giật |
| Bộ nhớ | Quản lý RAM/VRAM có ngân sách; giải phóng geometry, texture, material khi không dùng; không rò rỉ sau thao tác lặp |

Biện pháp bắt buộc: frustum culling; occlusion culling (P1); LOD tự động; GPU instancing cho cây/đá/xe; gộp geometry tĩnh; texture nén KTX2 và mipmap; cache mô hình đã nạp (đếm tham chiếu); nạp bất đồng bộ không chặn giao diện; giới hạn pixel ratio theo thiết bị; bảng thông số hiệu năng (FPS, tam giác, draw calls, bộ nhớ) ngay trên thanh trạng thái (đã có một phần).

## 7. Bảo mật và tin cậy

- Kiểm tra quyền ở **backend** cho mọi thao tác, không chỉ ẩn nút trên giao diện.
- Kiểm tra và quét tệp tải lên (định dạng, dung lượng, mã độc), xử lý chuyển đổi trong môi trường cô lập (sandbox).
- Mã hóa kết nối (HTTPS/WSS), bảo vệ chống CSRF/XSS, giới hạn tốc độ (rate limit), ghi nhật ký truy cập.
- Sao lưu dữ liệu tự động hằng ngày, có quy trình khôi phục đã kiểm tra; lưu giữ phiên bản theo chính sách cấu hình được.
- Tuân thủ quy định về dữ liệu bản đồ và thông tin địa phương theo pháp luật hiện hành (do chủ dự án xác nhận).

## 8. Kiểm thử và nghiệm thu (QA/QC)

| Hạng mục | Nội dung kiểm thử |
| --- | --- |
| Chức năng | Kịch bản CRUD đầy đủ cho từng loại đối tượng; undo/redo qua chuỗi thao tác dài; snapping, đo đạc cho kết quả đúng (đối chiếu số liệu mẫu) |
| Nhập/xuất | Bộ tệp mẫu GLB/OBJ/FBX/DXF/DWG/3DM/SKP/GeoJSON; kiểm tra đơn vị, trục, vật liệu, số tam giác |
| Hiệu năng | Kiểm thử tải với 10.000 và 50.000 đối tượng; đo FPS, thời gian nạp, bộ nhớ |
| Rò rỉ bộ nhớ | Nạp/giải phóng mô hình lớn lặp ≥ 100 lần; bộ nhớ heap và VRAM không tăng liên tục (kiểm bằng công cụ DevTools/Performance) |
| Trình duyệt | Chrome, Edge, Safari bản mới (bao gồm macOS/iOS Safari ở mức xem); Firefox ở mức tương thích tốt nhất có thể |
| Phân quyền | Kiểm thử từng vai trò trên từng API và từng thao tác giao diện |
| Đồng bộ | Hai người cùng sửa một đối tượng; mất mạng giữa chừng; khôi phục phiên bản |
| Bảo mật | Kiểm thử xâm nhập cơ bản, kiểm tra tải tệp độc hại |
| Trải nghiệm | Kiểm thử với người dùng thực (ít nhất 3 kịch bản làm việc điển hình), đo thời gian hoàn thành |

**Tiêu chí nghiệm thu:** hoàn thành toàn bộ hạng mục P0; ≥ 90% hạng mục P1; không còn lỗi nghiêm trọng (crash, mất dữ liệu, rò rỉ bộ nhớ); đạt các chỉ tiêu hiệu năng ở mục 6; tài liệu bàn giao đầy đủ.

## 9. Yêu cầu bàn giao từ lập trình viên

1. **Tài liệu thiết kế kiến trúc (Technical Design Document):** sơ đồ kiến trúc tổng thể, ERD cơ sở dữ liệu, sơ đồ luồng xử lý tương tác 3D, đặc tả API (OpenAPI/Swagger), định dạng dữ liệu cảnh và tệp trao đổi.
2. **Mã nguồn hoàn chỉnh:** quản lý bằng Git, tổ chức module sạch, có chú thích, quy ước mã (lint/format), dễ bảo trì và mở rộng; kèm kịch bản build/triển khai.
3. **Kiểm thử:** bộ kiểm thử tự động (đơn vị, tích hợp, E2E cho luồng chính) và báo cáo QA/QC.
4. **Tài liệu sử dụng và vận hành:** hướng dẫn người dùng (tiếng Việt), hướng dẫn triển khai, sao lưu/khôi phục, quy trình thêm công cụ/loại đối tượng mới.
5. **Đào tạo và hỗ trợ:** buổi hướng dẫn cho quản trị viên; thời gian bảo hành, sửa lỗi sau bàn giao (đề xuất tối thiểu 3 tháng).
6. **Quyền sở hữu:** toàn bộ mã nguồn, dữ liệu và tài liệu thuộc chủ dự án; liệt kê rõ các thư viện bên thứ ba và giấy phép đi kèm (đặc biệt các thành phần có phí bản quyền như chuyển đổi DWG).

## 10. Các điểm cần lập trình viên xác nhận trong báo giá/khảo sát

1. Công nghệ và mã nguồn hiện có của trang /studio: giữ lại phần nào, viết lại phần nào, vì sao.
2. Phương án nhập DWG, 3DM, SKP: dùng thư viện/dịch vụ nào, chi phí bản quyền, giới hạn độ chính xác.
3. Phương án đồng bộ thời gian thực (CRDT hay khóa đối tượng) và số người dùng đồng thời tối đa dự kiến.
4. Hạ tầng máy chủ yêu cầu (cấu hình, dung lượng lưu trữ, băng thông) và chi phí vận hành hằng tháng.
5. Nguồn dữ liệu nền (ảnh vệ tinh, DEM): nguồn nào, giấy phép sử dụng, độ phân giải khả dụng cho khu vực.
6. Kế hoạch di chuyển dữ liệu hiện tại (đường, nhà, vùng, địa danh, mô hình) sang cấu trúc mới mà không mất dữ liệu.
7. Báo giá theo từng giai đoạn ở mục 3, kèm danh sách rủi ro và phương án giảm thiểu.

---

*Ghi chú cho chủ dự án: các ưu tiên P0/P1/P2, chỉ tiêu hiệu năng và lộ trình thời gian là đề xuất ban đầu; có thể điều chỉnh theo ngân sách và kết quả khảo sát của lập trình viên.*
