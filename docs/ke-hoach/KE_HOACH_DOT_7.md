# Kế hoạch đợt 7 - công cụ đường + biên tập khuôn viên (17-18/10/2026)

Yêu cầu người dùng 17/10/2026 (đã uỷ quyền làm hết + phát hành):
1. Vẽ đường bắt / nối điểm logic và chính xác với đường có sẵn (vd thêm hai làn xe máy một chiều nối vào đường nhựa lớn); vỉa hè tự áp
   theo mặt đường đang có; công cụ chiều ngang / chiều sâu cống với thềm vỉa hè; nhấp đúp / chạm vào đường để thêm / xoá điểm; đủ công
   cụ chuyên nghiệp khác cho đường và công trình.
2. Bấm vào công trình (vd "Đảng ủy - HĐND - UBND - UBMTTQVN xã Núi Cấm") thì thấy ĐẦY ĐỦ như trong trò chơi và sửa được từng bộ phận
   (nhà, cây, hàng rào... bên trong khuôn viên).

## Gốc rễ đo được
- Nút giao trong trò chơi chỉ hình thành ở ĐỈNH CHUNG (`hinh-duong.ts` khoá điểm làm tròn 0,1 m) - nối vào GIỮA một đường phải CHÈN
  đỉnh vào đường đó. Đường sinh (OSM) không sửa hình được -> thao tác mới `chen-dinh`.
- Vỉa hè bị ĐÈ CỨNG 2,5 m theo cấp ở `chuanBiDuong`; rãnh cố định 0,4 m, miệng cống cố định 24 m.
- Khuôn viên là MỘT lưới gộp từ Blender (1 nút, 5.918 tam giác) - không tách bộ phận được ở phía trò chơi; studio không dựng công trình.

## Đã làm
| Phần | Nội dung |
|---|---|
| Blender | `Luoi.phan('ten')` (chung.py) + 43 điểm chia bộ phận trong `cong-trinh.py`: tệp xuất mỗi bộ phận một lưới `<mẫu>\|<bộ phận>` (trụ sở 21 bộ phận: nền, nhà chính, cầu thang, nội thất tầng 1 / 2, cửa sổ, mái, sảnh, huy hiệu, hai nhà phụ, hàng rào, trụ cổng, biển cổng, cột cờ, 6 cây). Số tam giác KHÔNG đổi. |
| Gói thế giới | `MatCat` (viaHe, ranh, sauRanh, cachCong) cho `sua-duong` + `them-duong`; `chen-dinh`; `cong-trinh` (sửa từng bộ phận: dời / xoay / co / ẩn / đổi màu từng mảng + dời / xoay cả khuôn viên). |
| Trò chơi | `napHinh` gộp MỌI lưới (trước chỉ lấy lưới đầu); `napPhan`; `the-gioi/sua-cong-trinh.ts` (dùng chung với studio); `datCongTrinh` tách khỏi `main.ts`; mặt cắt tuỳ chỉnh trong `hinh-duong.ts` / `mat-duong.ts` (`matCatCua`). Gói khởi động 293 / 300 kB. |
| Studio - đường | Bắt điểm ưu tiên đầu > đỉnh > thân (chèn đỉnh = nút giao thật) > góc 15° (Shift), vòng chỉ báo + tên đường; độ dài / hướng đoạn khi vẽ; mặt cắt tự chép theo đường được nối; khối Mặt cắt ngang (sơ đồ + 4 trường + "Lấy theo đường đang nối" + "Mặc định theo cấp"); Đường song song (bên, cấp, bề rộng, dải phân cách, vát nối đúng đỉnh đầu / cuối đường gốc, một chiều theo luật đi bên phải) + nút "Hai làn xe máy một chiều"; nhấp / chạm đúp: thêm đỉnh trên cạnh, xoá đỉnh, thêm điểm nối vào đường sinh; Tách tại đỉnh, Nối với đường kế, Làm mượt, Giản lược, Làm thẳng, Di chuyển (M), Xoay, Sao chép / Dán (Ctrl+C / Ctrl+V). |
| Studio - khuôn viên | Lớp Công trình dựng bằng chính hàm trò chơi; bấm khuôn viên -> dời / xoay cả khuôn viên, "Biên tập khuôn viên": danh sách bộ phận (ẩn / hiện), chọn trên mô hình, tay cầm di chuyển / xoay / co giãn, trường số, đổi màu từng mảng, cắt ngang xem nội thất, khôi phục bộ phận. |
| Thử | `dot-7-p1.test.ts` (20), `tools/thu/dot7.mjs` (19 mục trình duyệt: nối thân đường, mặt cắt theo gốc, đỉnh gốc +1, nhấp đúp, hai làn xe máy, mặt cắt, khuôn viên 21 bộ phận, hoàn tác, trò chơi nạp gói). |

Không làm (có chủ đích): nhân bản bộ phận khuôn viên (lược đồ chỉ sửa bộ phận có sẵn - thêm vật thì dùng công cụ Mô hình); sửa nội
thất từng bàn ghế (nội thất là MỘT bộ phận mỗi tầng); cây tự sinh theo ảnh vệ tinh không hiện ở studio.
