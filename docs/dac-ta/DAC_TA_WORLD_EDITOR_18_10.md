# TÀI LIỆU KỸ THUẬT: NÂNG CẤP TRANG CHỈNH SỬA MÔ HÌNH 3D (WORLD EDITOR / STUDIO 3D)

| Mục | Nội dung |
|---|---|
| Trang áp dụng | `studio3d.xanuicam.vn/studio` (World Editor) và toàn bộ giao diện trò chơi |
| Phiên bản tài liệu | 1.0 |
| Ngày lập | 18/10/2026 |
| Người nhận | Lập trình viên / nhóm kỹ thuật |
| Mục tiêu | Biến World Editor thành công cụ dựng công trình 3D chuyên nghiệp: chọn chính xác từng mặt/chi tiết, khoan cắt đục lỗ, dựng cầu thang, vẽ công trình, điều chỉnh vị trí bằng thanh trượt, và nâng cấp giao diện chuẩn game |

---

## 1. TÓM TẮT ĐIỀU HÀNH

Qua video thao tác thực tế, trang chỉnh sửa hiện có 3 nhóm vấn đề lớn:

1. **Chọn đối tượng quá thô**: bấm vào mặt bê tông sàn tầng 2 thì hệ thống chọn luôn cả cụm kiến trúc khác của tầng 2 (không chọn được riêng sàn/tường/vách).
2. **Thiếu công cụ dựng hình**: không có công cụ khoan/cắt/đục lỗ (boolean), không có công cụ tạo cầu thang, không có công cụ vẽ tường/sàn/cột/mái/cửa.
3. **Điều chỉnh vị trí chưa tiện**: các trường "Dời đông (m)", "Dời nam (m)", "Xoay thêm (độ)" chỉ nhập số, chưa có thanh trượt kéo thả; giao diện (modal, chat, giới thiệu, quảng bá) chưa đạt chuẩn giao diện game.

Tài liệu này mô tả đầy đủ yêu cầu chức năng, kiến trúc kỹ thuật, tiêu chí nghiệm thu và lộ trình triển khai.

---

## 2. HIỆN TRẠNG (QUAN SÁT TỪ VIDEO)

### 2.1. Bố cục hiện tại của World Editor

- **Thanh công cụ trên cùng**: `Chọn`, `Điểm`, `Đường`, `Vùng`, `Nhà`, `Mô hình`, `Địa hình`; góc phải có `Hoàn tác`, `Làm lại`, `Xuất bản`.
- **Panel trái**: ô tìm địa danh, thông tin trụ sở (khuôn viên 40 x 32 m), nút `Xong` / `Bay tới`, thanh trượt **"Cắt ngang để xem bên trong (0 = tắt)"**, danh sách **"Bộ phận"** (Nền sân, Nhà chính, Cầu thang, Nội thất tầng 1, Nội thất tầng 2, Cửa sổ/gờ chỉ, Mái nhà chính, Sảnh/bậc tam cấp, Huy hiệu, Nhà phụ trái/phải, Hàng rào, Trụ cổng, Biển cổng, Cột cờ, Cây...) mỗi mục có nút `Ẩn`.
- **Panel phải**: "Thay đổi" (so với bản đang phát hành), Bản nháp JSON (tải/nạp), `Nạp bản đang phát hành`, `Chơi thử bản nháp`.
- **Nút điều khiển góc phải viewport**: `+`, `-`, `2D`, `Mặt đất`, `Nền`, `Lớp`, `Vấn đề`, `Thay đổi`, `Phím`, `Khác`; minimap góc dưới trái; thanh trạng thái hiển thị tọa độ (vĩ độ/kinh độ, cao, x/z).
- **Khi bấm chọn công trình**: hiện nhóm "Dời / xoay cả khuôn viên" với `Dời đông (m)`, `Dời nam (m)`, `Xoay thêm (độ)` (chỉ ô nhập số).

### 2.2. Lỗi / thiếu sót chính

| # | Vấn đề | Mức độ | Hệ quả |
|---|---|---|---|
| P1 | Chọn đối tượng ở mức "cụm" (group), không chọn được mesh/mặt riêng (sàn, tường, vách, cột...) | Nghiêm trọng | Không thể thao tác trên đúng mặt bê tông sàn tầng 2 |
| P2 | Không có công cụ khoan/cắt/đục lỗ (boolean subtract) | Nghiêm trọng | Không tạo được lỗ thông tầng cho cầu thang |
| P3 | Không có công cụ tạo cầu thang | Nghiêm trọng | Không nối được tầng trệt với tầng 2 |
| P4 | Không có công cụ vẽ tường/sàn/cột/mái/cửa/lan can | Cao | Không bổ sung được công trình mới |
| P5 | Không có thanh trượt cho dời/xoay | Trung bình | Chỉnh vị trí khó, chậm, thiếu trực quan |
| P6 | Giao diện modal, chat, giới thiệu, quảng bá chưa đồng bộ phong cách game | Trung bình | Thiếu chuyên nghiệp, thiếu hiệu ứng, hoa văn, bóng đổ |
| P7 | Thanh trượt "Cắt ngang" chỉ cắt xem (clipping plane) chứ không chỉnh sửa hình học | Thấp | Dễ nhầm với công cụ cắt thật |

---

## 3. PHẠM VI CÔNG VIỆC

- **Trong phạm vi**: toàn bộ các mục 4 đến 11.
- **Ngoài phạm vi**: thay đổi nội dung kịch bản game, hệ thống tài khoản/thanh toán.
- **Nguyên tắc chung**: mọi thao tác chỉnh sửa phải **không phá hủy** (non-destructive), **hoàn tác/làm lại được**, **lưu được vào bản nháp JSON** và **xuất bản được** theo quy trình hiện có.

---

## 4. KIẾN TRÚC KỸ THUẬT ĐỀ XUẤT

### 4.1. Công nghệ

| Thành phần | Đề xuất | Ghi chú |
|---|---|---|
| Render 3D | **Three.js** (r16x trở lên) hoặc Babylon.js (nếu đã chọn ở tài liệu tái cấu trúc tài nguyên) | Giữ thống nhất với engine của game |
| Gizmo biến đổi | `TransformControls` (Three.js) / `GizmoManager` (Babylon) | Dời, xoay, co giãn |
| Chọn đối tượng | GPU picking (ID màu) hoặc `Raycaster` + BVH | Dùng `three-mesh-bvh` để chọn nhanh với mô hình lớn |
| Boolean (cắt/đục) | `three-bvh-csg` (khuyến nghị) hoặc `manifold-3d` (WASM, rất nhanh và ổn định) | Chạy trong Web Worker |
| Outline/highlight | `OutlinePass` / `SelectiveBloom` | Viền chọn rõ ràng |
| Quản lý trạng thái | Store tập trung (Zustand/Redux/Pinia) + **Command Pattern** | Phục vụ Hoàn tác/Làm lại |
| Định dạng dữ liệu | JSON cảnh (scene graph) + tài nguyên `glb/webp/ktx2` | Tương thích tài liệu tái cấu trúc tài nguyên |
| UI | Framework hiện tại + thư viện thành phần thống nhất | Xem mục 9 |

### 4.2. Mô hình dữ liệu cảnh (scene graph) phân cấp

Thay vì "cụm" phẳng như hiện nay, mỗi công trình phải được tổ chức phân cấp, **mỗi phần tử có ID duy nhất và loại (type)**:

```
Khuôn viên (Site)
└── Công trình (Building)           ex: Nhà chính
    ├── Tầng (Level)                ex: Tầng trệt, Tầng 2, Mái
    │   ├── Sàn (Slab)              ← chọn riêng được
    │   ├── Tường / Vách (Wall)     ← chọn riêng được
    │   ├── Cột / Dầm (Column/Beam)
    │   ├── Cửa đi / Cửa sổ (Opening)
    │   ├── Cầu thang (Stair)
    │   ├── Lan can (Railing)
    │   └── Nội thất (Furniture)
    └── Mái (Roof)
```

Ví dụ schema JSON cho một phần tử có thể đục lỗ:

```json
{
  "id": "slab_L2_001",
  "type": "slab",
  "level": "L2",
  "geometry": { "kind": "polygon_extrude", "points": [[0,0],[20,0],[20,12],[0,12]], "thickness": 0.2 },
  "material": "concrete_01",
  "transform": { "position": [0,3.3,0], "rotation": [0,0,0], "scale": [1,1,1] },
  "cutouts": [
    { "id": "cut_001", "shape": "polygon", "points": [[5,2],[7.5,2],[7.5,6],[5,6]], "linkedTo": "stair_001" }
  ],
  "locked": false,
  "visible": true
}
```

> **Yêu cầu bắt buộc**: lỗ đục lưu dưới dạng **tham số (cutouts)**, không "nướng" cứng vào lưới. Nhờ vậy có thể sửa/xóa lỗ về sau và hoàn tác chính xác.

---

## 5. CHỨC NĂNG 1: CHỌN ĐỐI TƯỢNG CHÍNH XÁC (KHẮC PHỤC P1)

### 5.1. Chế độ chọn (Selection Modes)

Thêm thanh chọn chế độ (phím tắt `1` đến `5`):

| Chế độ | Phím | Mô tả |
|---|---|---|
| Chọn cụm (Group) | 1 | Chọn cả công trình (hành vi hiện tại) |
| Chọn phần tử (Element) | 2 | Chọn riêng một sàn / tường / cột / cửa / cầu thang |
| Chọn mặt (Face) | 3 | Chọn một mặt phẳng của phần tử (ví dụ mặt trên sàn bê tông) |
| Chọn cạnh (Edge) | 4 | Chọn cạnh để vát/bo/di chuyển |
| Chọn đỉnh (Vertex) | 5 | Chọn đỉnh để kéo chỉnh |

### 5.2. Hành vi chọn

- **Bấm 1 lần**: chọn phần tử nhỏ nhất dưới con trỏ ở chế độ hiện hành (ví dụ ở chế độ Phần tử, bấm sàn tầng 2 chỉ chọn **sàn**, không chọn tường/nội thất).
- **Bấm đúp**: đi vào bên trong cụm (isolate/enter group).
- **Alt + bấm**: xuyên qua đối tượng đang chọn, chọn đối tượng phía sau (select-through).
- **Ctrl/Shift + bấm**: thêm/bớt vào vùng chọn. **Kéo khung (marquee)**: chọn nhiều.
- **Chọn theo loại**: bấm phải, chọn "Chọn tất cả cùng loại/cùng vật liệu/cùng tầng".
- **Tab**: luân phiên giữa các đối tượng chồng lên nhau tại vị trí con trỏ.
- **Hover highlight**: viền sáng khi rê chuột, hiển thị nhãn (tên, loại, kích thước) cạnh con trỏ.

### 5.3. Hỗ trợ chọn khi bị che khuất

- **Lọc loại (Filter)**: bật/tắt khả năng chọn theo loại (sàn, tường, nội thất, cây...).
- **Khóa lớp (Lock)**: khóa Nền sân/Cây/Hàng rào để không bấm nhầm.
- **Cô lập (Isolate, phím `I`)**: chỉ hiện đối tượng đang chọn; **Ẩn (`H`)**; **Hiện tất cả (`Alt+H`)**.
- **Chọn theo tầng**: chọn "Tầng 2" ở panel, chỉ các phần tử của tầng đó chọn được (các tầng khác mờ đi).
- Panel "Bộ phận" chuyển thành **cây phân cấp** (Outliner) có mở/thu gọn, ẩn/hiện, khóa, đổi tên, kéo thả sắp xếp, tìm kiếm.

### 5.4. Tiêu chí nghiệm thu

- [ ] Bấm vào mặt sàn bê tông tầng 2 chỉ chọn đúng sàn đó (tô viền xanh), không chọn đối tượng khác.
- [ ] Chọn được riêng từng vách tường, từng cột, từng cửa.
- [ ] Độ trễ chọn dưới 16 ms với cảnh khoảng 500.000 tam giác.
- [ ] Hoạt động tốt trên cả chuột và màn hình cảm ứng.

---

## 6. CHỨC NĂNG 2: CÔNG CỤ KHOAN / CẮT / ĐỤC LỖ (KHẮC PHỤC P2)

### 6.1. Các công cụ

| Công cụ | Mô tả | Ví dụ sử dụng |
|---|---|---|
| **Đục lỗ theo hình (Cutout Shape)** | Vẽ hình chữ nhật / đa giác / tròn trên mặt đang chọn, nhập độ sâu hoặc "xuyên suốt" | Đục lỗ thông tầng ở sàn tầng 2 để làm cầu thang |
| **Khoan lỗ tròn (Drill)** | Bấm vào mặt, chọn đường kính và độ sâu | Lỗ ống, lỗ thông gió |
| **Cắt theo đường (Slice/Knife)** | Vẽ đường cắt, chia phần tử thành hai | Chia sàn, cắt tường |
| **Cắt bằng khối (Boolean)** | Chọn khối B để trừ/giao/hợp vào khối A (`Subtract/Intersect/Union`) | Đục cửa sổ, cửa đi trên tường |
| **Đục theo tham chiếu cầu thang** | Tự động sinh lỗ thông tầng theo hình chiếu cầu thang | Xem mục 7 |
| **Tạo cửa/cửa sổ** | Bấm lên tường, chọn mẫu cửa, tự đục lỗ và gắn khung | Cửa đi, cửa sổ, cửa cuốn |

### 6.2. Quy trình thao tác mẫu (đúng nhu cầu trong video)

1. Chọn chế độ **Phần tử**, bấm vào **sàn bê tông tầng 2**.
2. Chọn công cụ **Đục lỗ theo hình**, chọn hình **chữ nhật**.
3. Rê chuột trên mặt sàn: hiện **khung xem trước (ghost)** màu đỏ trong suốt, bắt điểm (snap) vào cạnh/góc sàn/tường.
4. Kéo để vẽ, có thể gõ số chính xác (ví dụ 1,2 m x 4,0 m).
5. Nhấn `Enter`: hệ thống đục lỗ **xuyên suốt độ dày sàn**, tự cập nhật bóng đổ và va chạm (collision).
6. Lỗ vẫn có tay cầm (handle) để kéo dời/đổi kích thước/xóa sau này.

### 6.3. Yêu cầu kỹ thuật

- Dùng **CSG/Manifold** chạy trong **Web Worker** để không làm đứng giao diện; hiển thị thanh tiến trình nếu quá 200 ms.
- Giữ **lưới gốc** và danh sách `cutouts`, dựng lại lưới khi cutouts thay đổi (non-destructive).
- Sau khi đục: tự **cập nhật UV, pháp tuyến (normal), mặt cắt có vật liệu bê tông** (không để lộ mặt rỗng).
- Cập nhật **collider** để nhân vật trong game có thể đi qua lỗ/rơi xuống đúng.
- Cập nhật **navmesh** (lưới đường đi AI) nếu game có dùng.
- Tối ưu: tự gộp tam giác, giữ kích thước file `glb` hợp lý.

### 6.4. Tiêu chí nghiệm thu

- [ ] Đục được lỗ hình chữ nhật/đa giác/tròn trên sàn, tường, mái.
- [ ] Có thể sửa/xóa lỗ sau đó mà không hỏng hình học.
- [ ] Hoàn tác/làm lại hoạt động chính xác với mọi thao tác đục.
- [ ] Không xuất hiện khe hở (z-fighting, lỗ đen) sau khi đục.

---

## 7. CHỨC NĂNG 3: CÔNG CỤ TẠO CẦU THANG (KHẮC PHỤC P3)

### 7.1. Các kiểu cầu thang

| Kiểu | Tham số chính |
|---|---|
| Thang thẳng (Straight) | Chiều rộng, số bậc, chiều cao bậc, chiều sâu mặt bậc |
| Thang chữ L (L-shape) | Thêm chiếu nghỉ (landing) ở góc, hướng rẽ trái/phải |
| Thang chữ U (U-shape) | Hai vế, chiếu nghỉ giữa |
| Thang xoắn / cong (Spiral/Curved) | Bán kính trong/ngoài, góc xoay tổng |
| Thang có chiếu nghỉ tùy biến | Chèn chiếu nghỉ tại bậc bất kỳ |
| Bậc tam cấp / dốc (Ramp) | Dốc cho xe lăn/xe đẩy |

### 7.2. Tính năng tự động nối tầng

1. Người dùng chọn **tầng xuất phát** (tầng trệt) và **tầng đến** (tầng 2).
2. Hệ thống **tự tính chiều cao** = cao độ sàn tầng 2 - cao độ sàn tầng trệt.
3. Tự tính **số bậc** theo công thức bậc thang: `2 x chiều cao bậc + chiều sâu bậc = 600 đến 630 mm` (cho phép chỉnh tay). Mặc định: cao bậc 160 đến 180 mm, sâu bậc 250 đến 280 mm, rộng tối thiểu 900 mm.
4. Kéo cầu thang trên mặt sàn tầng trệt, bắt điểm vào tường/cột.
5. Nút **"Đục lỗ thông tầng tự động"**: tạo lỗ ở sàn tầng 2 đúng theo hình chiếu cầu thang + khoảng trống đầu (headroom tối thiểu 2,0 m), liên kết `linkedTo` để khi dời cầu thang thì lỗ dời theo.
6. Tùy chọn **tự thêm lan can** hai bên và tay vịn.
7. Cảnh báo (mục "Vấn đề"): thiếu headroom, bậc quá cao/thấp, cầu thang va tường.

### 7.3. Tham số hiệu chỉnh (panel)

- Vị trí (X, Y, Z) và xoay, có thanh trượt (xem mục 8).
- Chiều rộng, số bậc, cao bậc, sâu bậc, độ dày bản thang.
- Kiểu cạnh bậc (mũi bậc bo tròn/vuông), vật liệu bậc / bản thang / lan can.
- Có/không có chiếu nghỉ, vị trí, kích thước.
- Chế độ "bậc rời (floating)" hoặc "bản thang liền khối".

### 7.4. Tích hợp với game

- Gắn **collider dạng dốc** (hoặc từng bậc) để nhân vật leo lên/xuống mượt.
- Hoạt ảnh nhân vật lên/xuống cầu thang (nếu có).
- Cập nhật **navmesh**/đường đi.

### 7.5. Tiêu chí nghiệm thu

- [ ] Tạo được thang thẳng nối tầng trệt và tầng 2 trong dưới 1 phút.
- [ ] Lỗ thông tầng tự sinh và khớp với cầu thang; dời cầu thang thì lỗ dời theo.
- [ ] Nhân vật đi lên/xuống mượt, không xuyên tường.
- [ ] Thang có sẵn trong danh sách "Cầu thang" hiện tại có thể **nạp lại thành đối tượng tham số** để chỉnh sửa.

---

## 8. CHỨC NĂNG 4: THANH TRƯỢT DỜI / XOAY (YÊU CẦU RIÊNG)

### 8.1. Yêu cầu giao diện

Tại trang `studio3d.xanuicam.vn/studio`, khi bấm chọn công trình, nhóm **"Dời / xoay cả khuôn viên"** phải có, **ngay bên dưới mỗi trường nhập số**, một **thanh trượt (slider)** tương ứng:

| Trường nhập | Thanh trượt | Khoảng | Bước | Ghi chú |
|---|---|---|---|---|
| Dời đông (m) | Có | -50 đến +50 m (cấu hình được) | 0,01 m | Số dương = sang đông |
| Dời nam (m) | Có | -50 đến +50 m | 0,01 m | Số dương = sang nam |
| Xoay thêm (độ) | Có | -180 đến +180 độ | 0,1 độ | Có nút nhanh 0/90/180/-90 |
| (Mới) Cao độ (m) | Có | -5 đến +20 m | 0,01 m | Dời lên/xuống |
| (Mới) Tỉ lệ (%) | Có | 10 đến 500 % | 1 % | Có khóa tỉ lệ đồng nhất |

### 8.2. Hành vi

- **Đồng bộ hai chiều**: kéo thanh trượt thì ô số đổi; gõ ô số thì thanh trượt đổi.
- **Xem trước thời gian thực**: kéo thanh trượt, mô hình di chuyển ngay trong viewport (không cần nhả chuột).
- **Mỗi lần kéo = 1 bước hoàn tác** (gộp thao tác, ghi lệnh khi nhả chuột).
- **Giữ `Shift`** khi kéo: chính xác cao (bước nhỏ 10 lần); **giữ `Ctrl`**: bước thô (snap theo 0,5 m / 15 độ).
- **Phím mũi tên** khi thanh trượt đang focus: tinh chỉnh từng bước.
- **Nút đặt lại (↺)** cạnh mỗi thanh trượt về giá trị gốc; **nút khóa trục**.
- **Nhấp đúp** vào thanh trượt: đưa về 0.
- Hiển thị giá trị hiện tại dạng nhãn nổi khi kéo; thanh trượt có **vạch giữa (0)** nổi bật.
- Có thể mở rộng thanh trượt **phạm vi**: ô nhỏ cho phép nhập "min/max" riêng.
- Áp dụng thống nhất cho **mọi đối tượng** (không chỉ khuôn viên): công trình, mô hình, cây, hàng rào, cầu thang...

### 8.3. Gizmo trong viewport (bổ sung)

- Thêm **gizmo 3 trục** (mũi tên dời, vòng xoay, hộp co giãn) trực tiếp trên mô hình.
- Hỗ trợ **snap lưới** (0,1 / 0,5 / 1 m), **snap góc** (5 / 15 / 45 / 90 độ), **snap đối tượng** (đỉnh, cạnh, tâm, trung điểm, vuông góc).
- Chuyển hệ tọa độ **Thế giới (World) / Cục bộ (Local)**; phím tắt `W` dời, `E` xoay, `R` co giãn.
- Hiển thị **đường dóng kích thước (dimension)** và khoảng cách khi di chuyển.

### 8.4. Mã mẫu tham khảo (HTML/JS thuần)

```html
<div class="field">
  <label for="dx">Dời đông (m)</label>
  <input id="dx" type="number" step="0.01" value="0">
  <input id="dx-range" type="range" min="-50" max="50" step="0.01" value="0">
  <button class="reset" data-target="dx" title="Đặt lại">↺</button>
</div>
<script>
  const num = document.getElementById('dx');
  const rng = document.getElementById('dx-range');
  const sync = (src, dst) => src.addEventListener('input', () => {
    dst.value = src.value;
    applyTransform({ dx: parseFloat(num.value) });   // cập nhật tức thời trong viewport
  });
  sync(num, rng); sync(rng, num);
  rng.addEventListener('change', () => commitUndoStep()); // ghi một bước hoàn tác khi nhả chuột
</script>
```

### 8.5. Tiêu chí nghiệm thu

- [ ] Mỗi trường "Dời đông", "Dời nam", "Xoay thêm" có thanh trượt ngay bên dưới.
- [ ] Kéo thanh trượt, mô hình cập nhật tức thì và mượt (từ 60 FPS với cảnh chuẩn).
- [ ] Gõ số và kéo thanh trượt luôn đồng bộ, không lệch.
- [ ] Hoàn tác/làm lại đúng theo từng lần kéo.
- [ ] Hoạt động trên màn hình cảm ứng (kéo bằng ngón tay).

---

## 9. CHỨC NĂNG 5: BỘ CÔNG CỤ VẼ / DỰNG CÔNG TRÌNH (KHẮC PHỤC P4)

### 9.1. Công cụ dựng kiến trúc

| Nhóm | Công cụ | Chi tiết |
|---|---|---|
| Kết cấu | Vẽ tường, vách | Vẽ theo đường, nhập độ dày/chiều cao, tự nối góc, tường cong |
| | Vẽ sàn / trần | Vẽ đa giác khép kín, nhập độ dày, chọn tầng |
| | Cột, dầm | Đặt theo lưới trục, chọn tiết diện (vuông/tròn/chữ I) |
| | Mái | Mái bằng, mái dốc 2/4 mái, mái chữ Z; nhập độ dốc; mái ngói |
| Lỗ mở | Cửa đi, cửa sổ, cửa vòm | Thư viện mẫu, tự đục lỗ trên tường |
| Giao thông | Cầu thang, dốc, bậc tam cấp, lan can | Xem mục 7 |
| Ngoại thất | Hàng rào, cổng, trụ cổng, cột cờ, biển hiệu | Dựng theo đường dẫn, lặp mô-đun |
| | Đường, vỉa hè, sân | Công cụ "Đường"/"Vùng" hiện có, bổ sung dải biên |
| | Cây, thảm cỏ, đèn | **Rải hàng loạt** bằng cọ (scatter brush) |
| Tự do | Khối cơ bản (hộp, trụ, cầu, nêm) | Kéo đùn (extrude), vát cạnh (bevel), bo (fillet) |
| | Vẽ đường viền → đùn | Vẽ polyline 2D rồi đùn thành 3D |

### 9.2. Thao tác biên tập hình học

- **Đùn mặt (Push/Pull)**: kéo mặt để thêm/bớt thể tích.
- **Vát/bo cạnh**, **chia mặt**, **hợp nhất**.
- **Mảng (Array)**: nhân bản theo đường thẳng/tròn (ví dụ dãy cột, hàng cây).
- **Phản chiếu (Mirror)**, **căn thẳng hàng (Align)**, **phân phối đều (Distribute)**.
- **Đo khoảng cách / diện tích / góc**.
- **Lưới trục & mặt phẳng làm việc (grid / work plane)**: tự chuyển theo tầng đang chọn.
- **Snap thông minh**: điểm cuối, trung điểm, tâm, giao điểm, vuông góc, song song, theo trục.

### 9.3. Thư viện tài nguyên (Asset Library)

- Panel thư viện có **tìm kiếm, thẻ (tag), ảnh xem trước**, kéo thả vào cảnh.
- Nhóm: kiến trúc, nội thất (bàn, ghế, tủ, máy tính...), cây cối, biển báo, xe, nhân vật, hiệu ứng.
- **Nhập mô hình** từ `glb/gltf` (kéo thả), tự tối ưu (nén `meshopt/draco`, texture `webp/ktx2`).
- **Thư viện vật liệu (PBR)**: bê tông, gạch, sơn, kính, gỗ, kim loại; chỉnh màu, độ nhám, độ kim loại, **tỉ lệ lặp texture (tiling)**.
- **Đổi vật liệu hàng loạt** theo tầng/loại phần tử.

### 9.4. Quản lý tầng (Levels)

- Thêm/xóa/đổi tên tầng, nhập cao độ tầng, chiều cao tầng.
- Chế độ xem: **một tầng**, **tầng đang chọn và dưới**, **tất cả**, **mặt cắt đứng/ngang** (nâng cấp từ thanh "Cắt ngang để xem bên trong" hiện có, cho phép cắt theo 3 trục, kéo mặt phẳng cắt trực tiếp).
- Chế độ **xem mặt bằng (2D)** từng tầng, có thể vẽ trực tiếp ở 2D và đồng bộ sang 3D.

---

## 10. CHỨC NĂNG 6: HỆ THỐNG CHỈNH SỬA CHUYÊN NGHIỆP (NỀN TẢNG)

### 10.1. Hoàn tác / Làm lại (Undo/Redo)

- Dùng **Command Pattern**, lịch sử tối thiểu **200 bước**, hiển thị **danh sách lịch sử** (History panel) có thể nhảy tới bất kỳ bước.
- Nhóm thao tác kéo thả thành một bước.

### 10.2. Bản nháp / Phiên bản

- **Tự động lưu** bản nháp mỗi 30 giây (localStorage/IndexedDB) và lên máy chủ.
- **Lịch sử phiên bản**: xem, so sánh (diff), khôi phục bản cũ; hiển thị "Thay đổi" so với bản phát hành (nâng cấp panel "Thay đổi" hiện có thành danh sách chi tiết từng phần tử thêm/sửa/xóa).
- Hỗ trợ **nhiều biên tập viên** (tùy chọn giai đoạn 2): khóa đối tượng đang sửa, hiển thị con trỏ người khác (WebSocket/CRDT).

### 10.3. Kiểm tra lỗi (nâng cấp nút "Vấn đề")

Tự động phát hiện và cảnh báo: phần tử chồng lấn, lỗ hở hình học, vật liệu thiếu, cầu thang sai tiêu chuẩn, đối tượng ngoài ranh khuôn viên, model quá nặng, thiếu collider.

### 10.4. Hiệu năng

- Đích: **60 FPS** trên máy trung bình, **30 FPS** trên điện thoại tầm trung.
- Kỹ thuật: instancing (cây, cột), LOD, frustum/occlusion culling, gộp mesh tĩnh, nén texture `ktx2`, tải trễ (lazy load), Web Worker cho CSG.
- Trình bày chỉ số: **FPS, số tam giác, số draw call, bộ nhớ** ở thanh trạng thái (bật/tắt bằng phím tắt).

### 10.5. Phím tắt (nâng cấp nút "Phím")

| Phím | Chức năng | Phím | Chức năng |
|---|---|---|---|
| `Ctrl+Z` / `Ctrl+Y` | Hoàn tác / Làm lại | `W` / `E` / `R` | Dời / Xoay / Co giãn |
| `Ctrl+C/V/D` | Sao chép / Dán / Nhân đôi | `1`-`5` | Chế độ chọn |
| `Delete` | Xóa | `I` / `H` | Cô lập / Ẩn |
| `F` | Đưa camera tới đối tượng | `G` | Bật/tắt lưới snap |
| `Ctrl+S` | Lưu nháp | `Esc` | Thoát công cụ |

---

## 11. CHỨC NĂNG 7: NÂNG CẤP GIAO DIỆN TOÀN BỘ TRÒ CHƠI (CHUẨN GAME UI)

### 11.1. Hệ thống thiết kế (Design System)

Xây dựng một **bộ thiết kế thống nhất** dùng cho cả trang chỉnh sửa lẫn game:

- **Design tokens** (biến CSS): màu, khoảng cách, bo góc, bóng đổ, hiệu ứng, phông chữ.
- **Chủ đề (theme)**: sáng/tối, chủ đề chính theo bản sắc địa phương (xanh lá/vàng/đỏ cờ), cho phép đổi.
- **Phông chữ**: tiêu đề kiểu game (có chân/hiển thị mạnh) + phông nội dung dễ đọc, hỗ trợ **đầy đủ tiếng Việt có dấu**.
- **Biểu tượng**: bộ icon SVG đồng bộ (không dùng emoji lẫn lộn).

Ví dụ biến CSS:

```css
:root {
  --c-bg: #0f1722;
  --c-panel: #1a2433;
  --c-accent: #f2b84b;
  --c-accent-2: #3fb68b;
  --radius-md: 12px;
  --shadow-panel: 0 10px 30px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.06);
  --shadow-glow: 0 0 18px rgba(242,184,75,.35);
  --ease-out: cubic-bezier(.2,.8,.2,1);
}
```

### 11.2. Hoa văn, khung viền, bóng đổ cho modal

Áp dụng cho: **modal cài đặt, modal chỉnh sửa, giao diện trò chuyện, giao diện giới thiệu, trang quảng bá, hộp thoại xác nhận, thông báo (toast), tooltip**.

| Thành phần | Yêu cầu |
|---|---|
| Khung modal | Viền kép (viền ngoài + viền trong mảnh), **góc trang trí** (corner ornament) ở bốn góc, đường kẻ phân cách có họa tiết |
| Hoa văn nền | Họa tiết lặp mờ (pattern) theo chủ đề: hoa văn truyền thống, trống đồng, lưỡi mác, đường vân gỗ/đá; độ mờ 4 đến 8 % |
| Bóng đổ | Bóng nhiều lớp (layered shadow) tạo chiều sâu; **bóng trong (inner shadow)** cho khung; bóng **phát sáng (glow)** cho phần tử đang chọn |
| Hiệu ứng nền | Làm mờ nền phía sau (`backdrop-filter: blur`), tối nền (overlay gradient) khi mở modal |
| Tiêu đề modal | Dải ruy-băng/biển tiêu đề có icon, chữ có viền/bóng nhẹ |
| Nút bấm | 3 trạng thái (hover/active/disabled), hiệu ứng nhấn, phát sáng viền, **âm thanh nhẹ** (tắt được) |
| Thanh cuộn | Tùy biến theo chủ đề |

### 11.3. Hoạt ảnh & hiệu ứng chuyển động

- Mở/đóng modal: **phóng to nhẹ + mờ dần** (150 đến 250 ms, đường cong `--ease-out`).
- Chuyển trang/tab: trượt/mờ; danh sách xuất hiện lần lượt (stagger).
- Nút/thẻ: nhấp nhô nhẹ khi rê chuột; ánh sáng quét (shine sweep) cho nút chính.
- Hiệu ứng hạt (particles) nhẹ ở trang giới thiệu/quảng bá (có thể tắt để tiết kiệm pin).
- Tôn trọng `prefers-reduced-motion`.

### 11.4. Giao diện cụ thể cần thiết kế lại

1. **Modal cài đặt**: nhóm theo thẻ (Đồ họa, Âm thanh, Điều khiển, Ngôn ngữ, Tài khoản); thanh trượt âm lượng/độ sáng/chất lượng đồ họa; nút "Khôi phục mặc định".
2. **Modal chỉnh sửa**: bố cục thống nhất với panel Studio (mục 8), có tiêu đề, nút Hủy/Áp dụng, phím tắt hiển thị.
3. **Giao diện trò chuyện (chat)**: bong bóng thoại có đuôi, avatar tròn viền, nhãn tên/giờ, hiệu ứng gõ (typing), tab kênh (chung/nhóm/riêng), biểu tượng cảm xúc, thu gọn/mở rộng.
4. **Giao diện giới thiệu**: bố cục kiểu "màn hình chọn nhân vật/nhiệm vụ", ảnh nền động nhẹ, tiêu đề lớn, thẻ nội dung có hoa văn, nút "Bắt đầu".
5. **Trang quảng bá trò chơi (landing page)**: hero lớn (video/hình), phần tính năng, thư viện ảnh, đoạn trailer, nút kêu gọi hành động (CTA), chân trang; tối ưu SEO và chia sẻ mạng xã hội (Open Graph).
6. **HUD trong game**: thanh nhiệm vụ, bản đồ nhỏ (minimap) có viền, thông báo (toast), thanh tương tác, tooltip.
7. **Trang chỉnh sửa Studio**: đồng bộ theo Design System (panel trái/phải, thanh công cụ có icon, nhóm công cụ thu gọn, chế độ tối).

### 11.5. Khả năng tiếp cận, đáp ứng và hiệu năng

- **Responsive**: máy tính, máy tính bảng, điện thoại (Studio ưu tiên máy tính, game hỗ trợ cả cảm ứng).
- **Tiếp cận (a11y)**: tương phản chữ tối thiểu 4,5:1, điều hướng bàn phím, nhãn ARIA, `focus-visible` rõ ràng.
- **Đa ngôn ngữ (i18n)**: tách chuỗi văn bản, ưu tiên tiếng Việt, dễ thêm ngôn ngữ khác.
- **Hiệu năng UI**: hoa văn dùng **SVG/CSS** hoặc ảnh `webp` nhẹ; tránh bóng đổ quá nặng trên di động (có cấu hình "Giảm hiệu ứng").

### 11.6. Tiêu chí nghiệm thu

- [ ] Toàn bộ modal/chat/giới thiệu/quảng bá có cùng ngôn ngữ thiết kế, có hoa văn và bóng đổ.
- [ ] Có chế độ "Giảm hiệu ứng" và tôn trọng `prefers-reduced-motion`.
- [ ] Điểm Lighthouse (hiệu năng, tiếp cận) từ 85 trở lên cho trang quảng bá.
- [ ] Không vỡ giao diện ở độ rộng 360 px đến 2560 px.

---

## 12. YÊU CẦU PHI CHỨC NĂNG

| Hạng mục | Yêu cầu |
|---|---|
| Hiệu năng | 60 FPS với cảnh chuẩn; đục lỗ CSG dưới 500 ms với phần tử thông thường |
| Tương thích | Chrome, Edge, Firefox, Safari bản mới; hỗ trợ WebGL2 (ưu tiên WebGPU nếu engine hỗ trợ) |
| Tin cậy | Không mất dữ liệu: tự lưu, khôi phục sau sự cố, kiểm tra schema khi nạp JSON |
| Bảo mật | Phân quyền biên tập viên/quản trị; kiểm tra tệp tải lên (loại, kích thước, quét nội dung); chống tải lên mô hình độc hại |
| Khả năng mở rộng | Kiến trúc plugin cho công cụ mới; schema JSON có số phiên bản (`schemaVersion`) và trình chuyển đổi (migration) |
| Tương thích ngược | Nạp được bản nháp JSON và bản phát hành hiện có; tự chuyển đổi "cụm" cũ sang cấu trúc phân cấp mới |
| Kiểm thử | Kiểm thử đơn vị (hình học, snap, CSG), kiểm thử tích hợp (Undo/Redo, xuất bản), kiểm thử giao diện (Playwright), kiểm thử hiệu năng |
| Ghi nhật ký | Ghi log thao tác của biên tập viên (ai, khi nào, thay đổi gì) |

---

## 13. LỘ TRÌNH TRIỂN KHAI ĐỀ XUẤT

| Giai đoạn | Nội dung | Ưu tiên | Ước lượng* |
|---|---|---|---|
| **GĐ 1: Khẩn cấp** | Chọn phần tử/mặt chính xác (mục 5); thanh trượt dời/xoay (mục 8) | Cao nhất | 2 đến 3 tuần |
| **GĐ 2: Cốt lõi** | Công cụ đục lỗ/khoan/cắt (mục 6); công cụ cầu thang + lỗ thông tầng (mục 7); quản lý tầng | Cao | 4 đến 6 tuần |
| **GĐ 3: Mở rộng** | Bộ công cụ dựng công trình (mục 9), thư viện tài nguyên/vật liệu, gizmo + snap, nền tảng chỉnh sửa (mục 10) | Trung bình | 6 đến 8 tuần |
| **GĐ 4: Giao diện** | Design System, nâng cấp toàn bộ giao diện game (mục 11) | Trung bình | 4 đến 6 tuần (có thể song song GĐ 2/3) |
| **GĐ 5: Hoàn thiện** | Tối ưu hiệu năng, kiểm thử, tài liệu hướng dẫn, đào tạo biên tập viên; (tùy chọn) cộng tác thời gian thực | Thấp | 3 đến 4 tuần |

\* Ước lượng chỉ mang tính tham khảo, lập trình viên cần đánh giá lại theo mã nguồn thực tế.

---

## 14. TỔNG HỢP TIÊU CHÍ NGHIỆM THU (CHECKLIST CUỐI)

**Chọn đối tượng**
- [ ] Chọn riêng sàn/tường/vách/cột/cửa/cầu thang; chọn được mặt (face).
- [ ] Có Outliner phân cấp, ẩn/hiện/khóa/cô lập.

**Cắt, khoan, đục lỗ**
- [ ] Đục lỗ hình chữ nhật/đa giác/tròn xuyên sàn tầng 2.
- [ ] Lỗ chỉnh sửa/xóa được; hoàn tác chính xác.

**Cầu thang**
- [ ] Tạo thang thẳng/L/U/xoắn; tự tính bậc; tự đục lỗ thông tầng.
- [ ] Nhân vật di chuyển lên/xuống đúng.

**Dời/xoay**
- [ ] Thanh trượt dưới "Dời đông (m)", "Dời nam (m)", "Xoay thêm (độ)"; đồng bộ với ô số; xem trước tức thì.

**Công cụ dựng**
- [ ] Vẽ tường/sàn/cột/mái/cửa/lan can; thư viện tài nguyên và vật liệu.

**Nền tảng**
- [ ] Undo/Redo, tự lưu, phiên bản, kiểm tra lỗi, phím tắt, chỉ số hiệu năng.

**Giao diện**
- [ ] Design System; modal/chat/giới thiệu/quảng bá có hoa văn, bóng đổ, hiệu ứng; responsive; a11y.

---

## 15. TÀI LIỆU / THƯ VIỆN THAM KHẢO

- Three.js: `TransformControls`, `Raycaster`, `OutlinePass`.
- `three-mesh-bvh` (tăng tốc chọn/va chạm) và `three-bvh-csg` (boolean).
- `manifold-3d` (boolean hình học bền vững, WASM).
- glTF 2.0, Draco/Meshopt, KTX2/Basis Universal.
- Tài liệu nội bộ liên quan: `technical_specification_document.md` (tái cấu trúc tài nguyên `.ts` sang `glb/webp/ktx2/json`).

---

## 16. CÂU HỎI CẦN LẬP TRÌNH VIÊN XÁC NHẬN

1. Engine hiện tại của game/Studio là gì (Three.js, Babylon.js, PlayCanvas)? Phiên bản nào?
2. Mô hình công trình hiện tại được lưu thế nào (file `.ts`, `.json`, `.glb`)? Có thể tách "Cầu thang", "Nội thất tầng 2", sàn tầng 2... thành phần tử riêng không?
3. Sàn tầng 2 hiện là mesh riêng hay gộp chung trong "Nhà chính"? (nguyên nhân khiến bấm chọn bị chọn cả cụm).
4. Game có sử dụng collider/navmesh nào cần cập nhật khi đục lỗ và dựng cầu thang?
5. Quy trình "Xuất bản" hiện tại ghi dữ liệu ở đâu và cần giữ tương thích ra sao?

---

*Hết tài liệu.*
