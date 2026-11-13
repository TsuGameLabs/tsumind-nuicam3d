# Công viên nước Thanh Long - khảo sát video (CT2a, 13/11/2026)

Nguồn: hai video tham khảo người dùng để ở gốc repo `cong-vien-nuoc-thanh-long/` (KHÔNG commit video / khung hình):

| Mã | Video | Dài | Nội dung chính |
| --- | --- | --- | --- |
| V1 | "CÔNG VIÊN NƯỚC THANH LONG - GIẢI NHIỆT CÙNG NHIỀU TRÒ CHƠI THÚ VỊ" | 1:06 | flycam: cổng KDL, bãi xe, toàn cảnh, núi đá + thác, tháp máng xoắn, khu trẻ em, hồ tạo sóng |
| V2 | "Công viên nước Thanh Long Núi Cấm lớn nhất Miền Tây" | 4:02 | 0:00-2:40 công viên nước (bãi xe, khu trẻ em, hồ tạo sóng cận cảnh, máng trượt); 2:40 trở đi là đỉnh núi (hồ Thủy Liêm, tượng Phật Di Lặc) - KHÔNG thuộc khu |

Cách trích: `ffmpeg` bản tĩnh 7.0.2 (thư mục tạm riêng), 1 khung / 3 s, ghép 4 x 3 khung / ảnh để xem
(`fps=1/3,scale=480:-1,tile=4x3`) - 103 khung. Số đo dưới đây là ƯỚC LƯỢNG từ phối cảnh flycam (so với người đứng ~1,65 m, ô tô
~4,5 m, cây dừa ~8-10 m); sai số +/- 20%.

## 1. Vị trí trong thế giới

- Địa danh gốc OSM `osm-n11046777432` "KDL Lâm Viên Núi Cấm" (x -1919, z -2491, cao 24 m) - cổng nằm mép đường nội bộ từ ĐT948 vào
  ga cáp treo "Ga Lâm Viên" (x -2397, z -2379). Video V1 khung đầu: cổng ghi "KHU DU LỊCH LÂM VIÊN NÚI CẤM - KÍNH CHÀO QUÝ KHÁCH",
  "PHÒNG VÉ" ngay dưới cổng -> công viên nước nằm TRONG khu Lâm Viên, cùng cổng.
- CT2a đổi tên địa danh này thành **"Công viên nước Thanh Long"** (D1, qua studio). Cổng chào tự sinh + điểm xuất phát của trò chơi
  vẫn nhận ra địa danh (`laCongKhu` ở `src/loi/cong-trinh.ts`).
- Địa hình khu (DEM 30 m): 24-39 m, dốc thoải lên phía tây nam ~5% -> san nền cả khu một cao độ (bờ chuyển tiếp 20 m).

## 2. Hạng mục (kích thước ước lượng, màu theo video)

| Hạng mục | Kích thước | Màu / vật liệu | Vị trí tương đối (từ cổng nhìn vào) | Trong bố cục CT2a |
| --- | --- | --- | --- | --- |
| Cổng khu | khung lục giác thép ~14 m rộng, ~9 m cao | khung đỏ cam, ô panel tôn sóng pastel (hồng, xanh ngọc, vàng, xám), chữ trắng trên nền đỏ | mép đường, giữa | cổng chào tự sinh của địa danh (giữ) + quảng trường gạch 44 x 30 m |
| Nhà vé | ~12 x 7 m, 1 tầng | tường kem, mái xanh lá | ngay sau cổng, bên trái | công trình tham số |
| Bãi xe ô tô | ~70 x 60 m | nhựa đường, vạch trắng; MÁI PIN MẶT TRỜI theo hàng | trước / cạnh cổng | mặt bằng nhựa + bó vỉa + 4 hàng pin mặt trời |
| Nhà xe máy | ~32 x 9 m | mái tôn xanh dương | cạnh bãi xe | công trình tham số |
| Nhà hàng | ~30 x 12 m, 1 tầng cao | tường kem, mái xanh lá bốn mái | bên phải trục chính | công trình tham số |
| Lối đi | 4-8 m | bê tông trắng xám, viền cỏ nhân tạo xanh | trục chính + nhánh cong | mặt bằng bê tông (trục 8 m, ngang 8 m) |
| Quảng trường nhạc nước | tròn ~30 m, bể giữa ~14 m | gạch xám hoa văn sao; vòi phun giữa | cuối trục từ cổng | mặt bằng gạch + bể nước |
| Núi đá nhân tạo + thác | ~36 m rộng, cao ~15-18 m | đá xám tím phân lớp, thác trắng nhiều dòng, hang tối hai bên | sau quảng trường nhạc nước | CHỪA chỗ (mặt bằng đá) - mô hình CT2b |
| Hồ tạo sóng | ~90 m dài, loe 26 -> 72 m (~4.000 m2) | nước xanh ngọc, đáy có hình cá heo; bờ đá cột xám | nửa trái, sâu nhất ở cuối khu | mặt nước hình quạt |
| Tòa nhà tạo sóng | ~24 x 12 m, 5 tầng (~19 m) | tường vàng, mặt đứng nâu đỏ sọc dọc, chân đá giả | đầu hẹp hồ tạo sóng | công trình tham số 5 tầng |
| Bãi cát | viền 8-12 m quanh hồ | cát trắng ngà, cây dừa trồng thưa, dù | hai bên + đầu cạn hồ tạo sóng | mặt bằng cát |
| Khu trẻ em (thủy cung) | bể tròn ~32 m, sàn ~44 m | nước xanh lam, đáy vòng tròn nhiều màu; cụm nhà chơi + máng trượt nhỏ (đỏ, vàng, xanh lá), thùng đổ nước | giữa khu, sau lối ngang | bể tròn + sàn gạch; cụm nhà chơi CT2b |
| Bể bơi | ~50 x 16 m | nước xanh, sàn gạch | bên phải, sau nhà hàng | mặt nước + sàn |
| Khu trượt | tháp thép ~18 m + 4-5 ống xoắn; bể đón bầu dục ~28 x 18 m | ống xanh ngọc / xanh lá / vàng / đỏ-vàng sọc; mái che dù đỏ-vàng trên đỉnh; đáy bể đón sọc màu | góc phải phía sau | bể đón + chân tháp (bê tông) - tháp + máng CT2b |
| Máng trượt phao nhiều làn | ~40 m dài | vàng, cam, đỏ, xanh | đổ vào hồ tạo sóng | CT2b |
| Thảm cỏ | khắp khu | cỏ nhân tạo xanh tươi | nền giữa các hạng mục | mặt bằng cỏ nhân tạo nền khu |
| Tường bao | cao ~3-4 m | cột đá bazan xám giả | quanh khu | CT2b (vùng hàng rào sẽ chặn lối cổng) |

## 3. Bố cục mặt bằng (hệ riêng, mét)

Gốc (0, 0) = cổng (địa danh), `v` đi sâu vào khu (hướng từ đường tới cổng), `u` sang phải. Ranh khu u -125..100, v -2..236 (~5,3 ha).
Nguồn duy nhất: `src/loi/cong-vien-nuoc.ts` (`MAT_BANG_CVN`, `NUOC_CVN`, `NHA_CVN`, `PIN_CVN`).

```
 v
236 +-------------------------------------------------------------+
    |        [Tòa nhà tạo sóng]                                    |
212 |      \~~~~~~~~~~~/                          [chân tháp trượt]|
    |   cát \  HỒ    /  cát                          (bể đón)      |
    |        \ TẠO  /          ( bể trẻ em )                       |
    |         \SÓNG/                                  [ bể bơi ]   |
124 |          \__/                                                |
118 |=========================== lối ngang ========================|
110 |  [thay đồ]              ||                  [ nhà hàng ]     |
 80 |                  [ núi đá + thác ]       ||  [ nhà xe máy ]  |
 52 |                  ( quảng trường nhạc nước )                  |
 30 |                    +---------------+       +--------------+  |
    |       [nhà vé]     |  sân cổng     |       | bãi xe (pin) |  |
  0 +--------------------+---- CỔNG ----+-------+--------------+--+
       -125                    0                                 100 u
```

## 4. Cách dùng (studio)

Chọn ghim địa danh "KDL Lâm Viên Núi Cấm" (hoặc "Công viên nước Thanh Long") -> bảng trái có khối **Bố cục mẫu: Công viên nước** ->
"Áp bố cục mẫu": đổi tên địa danh (tùy chọn, lưu thẳng máy chủ), đưa 27 thao tác `cvn-*` (+ thao tác ẩn nhà cũ) vào bản nháp (nhóm Outliner "Công viên nước
Thanh Long"), ẩn nhà OSM cũ trong ranh, bay tới khu. Hoàn tác Ctrl+Z; áp lại thay đúng bộ `cvn-*`. Sau đó gửi duyệt / xuất bản như
mọi thay đổi. Đối tượng đã vẽ trước nằm trong khu chỉ được báo số lượng, không bị xóa.

## 5. Để lại cho CT2b / CT2m

Mô hình Blender (CT2m): tháp + ống máng xoắn (4 màu theo bảng trên), máng phao nhiều làn, cụm nhà chơi thủy cung, núi đá nhân tạo +
thác, cổng lục giác panel màu (nếu thay cổng chào chung), dù / ghế / phao. CT2b: sóng hồ (shader nước + biên độ), vòi phun nhạc nước
(tắt ở Thấp), va chạm lối đi / bậc, tường bao đá cột (chừa cổng).
