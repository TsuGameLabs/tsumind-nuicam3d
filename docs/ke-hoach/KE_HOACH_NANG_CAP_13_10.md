# Kế hoạch nâng cấp bản đồ 3D - đợt 13/10/2026

Nguồn: yêu cầu của người dùng 13/10/2026 (6 nhóm việc + 4 ảnh chụp `3d.xanuicam.vn`). Mỗi PHASE = MỘT phiên làm việc. Cuối
phase: test xanh -> commit + push -> phát hành -> ghi kết quả vào bảng "Tiến độ" bên dưới -> mở phiếu bàn giao -> đóng phiên.
Phiên sau đọc: tệp này + `tools/blender/README.md` + `./agents.sh find "BAN DO 3D 13/10"` ở repo `xanuicam/ubnd`.

## Quyết định đã chốt với người dùng (13/10/2026)

| Mục | Chốt |
|---|---|
| Trang phục Khmer | Làm bản GIẢN LƯỢC ngay: xà rông (sampot) + áo + khăn krama rằn, màu trầm, KHÔNG hoa văn tôn giáo; ghi rõ là minh hoạ, sửa khi có người am hiểu góp ý. Người chơi chọn được; một phần nhân vật tự động mặc. |
| Thông tin liên lạc trên 3D | Mặc định CHỈ tên, địa chỉ, giờ làm việc. Số điện thoại đơn vị và danh bạ cán bộ mặc định ẨN; cán bộ bật riêng từng đơn vị ở `quantri./cms/map-3d`. Tên / chức vụ / số cá nhân chỉ hiện khi VỪA bật ở map-3d VỪA đã tích "công khai" ở `/cms/ban-do`. |
| Phương tiện | Thêm: xe điện du lịch chở khách, xe máy điện, xe đạp điện, các loại xe nhiều chỗ (ô tô 4-7 chỗ, xe khách). Xe và người tự động có nhiều loại, màu ngẫu nhiên. |
| Hình tham khảo trụ sở / chùa | Agent tự tra ảnh CÔNG KHAI trên mạng chỉ để NHÌN kiểu dáng rồi tự dựng mẫu chung (trụ sở hành chính, chùa Khmer Nam Bộ, chùa Bắc tông). Không chép hình, không trích dịch vụ bản đồ thương mại. Giống KIỂU, không cam kết giống từng công trình. |
| Nguồn dữ liệu cơ quan | Bản đồ 3D đọc THẲNG bảng `cms.don_vi_ban_do` của `/cms/ban-do` (một nguồn). `cms.dia_danh_3d` giữ cho địa danh du lịch. Không nhập hai lần. |
| Nhà sàn | Bỏ hẳn khỏi bộ nhà mẫu. |
| Điểm xuất phát | Lần đầu trên thiết bị: trụ sở UBND xã Núi Cấm. Các lần sau: vị trí + nhân vật gần nhất của thiết bị. |
| Chi phí | 0 đồng. Vẫn `noindex` + nhãn CHƯA DUYỆT tới khi được duyệt công bố. |

Số đo của người dùng (máy tính, Edge): 60 khung/giây ở 165-183 nghìn tam giác. Điện thoại CHƯA đo.

## Các phase

### Phase 1 - Lỗi và ghi nhớ (repo `ban-do-3d`) - nhỏ, làm trước
1. TÁI HIỆN rồi sửa: đổi ngôn ngữ trong Cài đặt không đổi giao diện (kể cả sau khi nạp lại). Phép thử trình duyệt hiện chỉ đi đường
   `?lang=en`, CHƯA BAO GIỜ bấm ô chọn - viết kịch bản bấm thật. Nghi vấn: URL chia sẻ / bộ đệm / thứ tự ưu tiên URL-so-với-đã-lưu.
2. TÁI HIỆN rồi sửa: chọn địa danh hoặc bấm bản đồ lớn thì mũi tên bản đồ nhỏ nhảy tới nhưng cảnh 3D không đổi. Kiểm ở cả ba
   chế độ camera (nghi camera bay giữ `viTriBay` cũ) và khi có nhân vật thật.
3. Ghi nhớ vị trí (x, z, hướng, phương tiện, camera) vào localStorage mỗi vài giây và lúc rời trang; thứ tự ưu tiên lúc vào:
   liên kết chia sẻ `?x=&z=` -> vị trí đã lưu -> trụ sở UBND (tìm trong dữ liệu theo tên) -> cổng khu du lịch.
4. Bỏ `nha-san` (kịch bản Blender, `CAC_MAU_NHA`, bảng chọn mẫu, phép thử).
5. Người tự động chỉ dùng tông da 0-2; xem lại bảng `MAU_DA` cho hợp người Việt.
6. Mặt đất gần trắng bệch trong ảnh của người dùng: kiểm lớp chi tiết mặt đất / sương ở mức Cao.

### Phase 2 - Dữ liệu cơ quan từ `/cms/ban-do` (repo `ubnd` + `ban-do-3d`) - cần chạy cổng đầy đủ ~40 phút
1. Migration mới (224+): bảng `cms.don_vi_3d (don_vi_id PK/FK, hien_3d, hien_sdt, hien_danh_ba, kieu_cong_trinh, mo_ta, updated_at)` -
   KHÔNG sửa migration 131. `kieu_cong_trinh`: tru-so, cong-an, y-te, truong-hoc, cho, chua-khmer, chua, khac.
2. `GET /api/ban-do-3d/public` trả thêm mảng đơn vị đã lọc ĐÚNG theo các công tắc (lọc ở SQL, không ở giao diện); phép thử
   khẳng định số điện thoại / danh bạ KHÔNG rò khi công tắc tắt hoặc `cong_khai = false`.
3. `quantri./cms/map-3d`: thêm thẻ "Cơ quan, đơn vị (từ Bản đồ)" - danh sách đơn vị, công tắc hiện trên 3D / hiện số điện thoại /
   hiện danh bạ, chọn kiểu công trình, liên kết sang `/cms/ban-do` để sửa toạ độ. Ghi audit log.
4. `ban-do-3d`: loại địa danh mới (cơ quan, y tế, trường học, chợ...), bảng thông tin hiện địa chỉ / giờ làm việc / liên lạc được phép;
   Pages Function vẫn chỉ chuyển tiếp đúng một tuyến. Gỡ các dòng người dùng đã nhập tay trùng với đơn vị (hỏi người dùng trước khi xoá).

### Phase 3 - Nhân vật (repo `ban-do-3d`, Blender)
1. Vóc dáng và màu da người Việt: chỉnh macro MPFB (chiều cao, tỉ lệ, cân nặng), bảng tông da.
2. Sửa TAY CONG: tư thế nghỉ của khung xương là tay dang chéo; đặt lại tư thế đứng (tay xuôi sát thân, khuỷu gần thẳng), giảm vung
   khuỷu khi đi; kiểm bằng ảnh kết xuất chính diện + ngang.
3. Trang phục Khmer giản lược (xà rông = dải váy quấn dựng từ lưới chân, khăn krama quàng vai) cho nam và nữ; thêm vào màn tạo
   nhân vật, từ điển Việt / Anh, `nhan-vat-that.ts`, phép thử.
4. Bộ cử chỉ: gãi đầu, giật mình (bất ngờ), vẫy tay, nhìn quanh (khó hiểu), bước vội (hối hả), đứng nói chuyện.

### Phase 4 - Phương tiện (Blender + mã)
1. Mô hình: xe đạp, xe đạp điện, xe máy, xe máy điện, ô tô 4-7 chỗ, xe điện du lịch, xe khách 16 chỗ - màu sơn nhân theo bản sao.
2. Tay đặt lên tay lái: mỗi xe khai báo vị trí hai tay nắm + yên; tư thế ngồi tính theo đó (hoạt ảnh riêng từng nhóm xe hoặc IK hai xương).
   Ô tô / xe điện: nhân vật ngồi ghế lái thay vì bị ẩn.
3. Nút phương tiện thành menu thả xuống (làm chung với Phase 7 nếu tiện).

### Phase 5 - Giao thông và đám đông
1. Nhiều người và xe tự động hơn, loại + màu ngẫu nhiên tất định; bể đối tượng theo khoảng cách và mức đồ hoạ để giữ ngân sách.
2. Tránh va chạm: xe gặp người / xe khác thì dừng; người chạm mặt nhau thì dừng, làm một cử chỉ ngẫu nhiên (Phase 3) rồi đi tiếp.
   Người chơi đâm xe vào người / xe: xe dừng, người tự động phản ứng.

### Phase 6 - Công trình và cảnh quan
1. Tra ảnh công khai để lấy kiểu dáng; dựng bằng Blender: trụ sở UBND (cổng, sân, cột cờ, quốc huy dạng khối KHÔNG chữ), công an, trạm y tế,
   trường học, chợ, chùa Khmer (mái nhiều tầng), chùa Bắc tông (mái ngói cong), cổng chào khu du lịch.
2. Gắn mô hình theo `kieu_cong_trinh` của Phase 2 tại toạ độ đơn vị; chùa theo địa danh loại tín ngưỡng. Hàng rào, sân, cây cảnh quanh trụ sở.
3. Tượng Phật Di Lặc: vẫn KHÔNG dựng phỏng đoán - cột mốc + chờ quét tại chỗ.

### Phase 7 - Giao diện
1. Bộ biến thiết kế (màu, bo góc, bóng, cỡ chữ) + biểu tượng SVG nội tuyến (CSP không cho tải ngoài); nút, menu thả xuống, hộp thoại, thanh trượt đồng bộ.
2. Menu phương tiện / camera / thời tiết dạng thả xuống; Cài đặt chia nhóm; bảng địa danh; bản đồ lớn; màn tạo nhân vật có xem trước.
3. Bố cục điện thoại; bàn phím (Tab, Esc, mũi tên trong menu); tương phản.
4. `quantri./cms/map-3d` rà theo hệ thống giao diện của repo `ubnd` (đã theo sẵn; chỉ bổ sung phần Phase 2).

### Phase 8 - Kiểm thử, đo, tài liệu
Phép thử trình duyệt cho toàn bộ luồng mới, đo tam giác / lượt vẽ / bộ nhớ ba mức, cập nhật README, HUONG_DAN, LICENSES, bảng nghiệm thu.

## Tiến độ

| Phase | Trạng thái | Ghi chú |
|---|---|---|
| 1 | XONG, ĐÃ PHÁT HÀNH 13/10 (commit f77aba0; `tools/thu/phase-1.mjs` chạy lại trên bản phát hành: 33/33 đạt) | (1) Ngôn ngữ: TÁI HIỆN được - vào bằng liên kết `?lang=en` (nút "English version" ở trang giới thiệu) rồi chọn Tiếng Việt thì `reload()` giữ nguyên URL, tham số URL thắng lựa chọn đã lưu; sửa: mở lại trang với `lang=` đã gỡ. (2) Dịch chuyển: TÁI HIỆN được CHỈ ở camera bay (`viTriBay` đứng yên); thứ ba / thứ nhất vốn đúng; sửa: mọi lượt dịch chuyển qua `denNoi`. (3) `src/loi/vi-tri.ts`: ghi mỗi 5 giây + `pagehide` + chuyển thẻ; Thoát kẹt nay về trụ sở (không về điểm vào - điểm vào có thể chính là chỗ kẹt đã lưu); kiosk không đọc / ghi. Trụ sở tìm theo tên - production ĐANG có dòng "UBND xã Núi Cấm" người dùng nhập tay (Phase 2 sẽ thay bằng `don_vi_ban_do`, giữ cho `timTruSo` vẫn khớp). (4) Bỏ nhà sàn + tệp `.glb`. (5) Người tự động tông da 0-2; bảng `MAU_DA` thu hẹp dải sẫm, tông thứ hai GIỮ (màu gốc ảnh chất liệu). (6) Mặt đất trắng: KHÔNG do mức Cao hay sương - điểm ảnh vệ tinh mái tôn / sân (192, 208, 225 tại trụ sở) phóng to thành mặt đất, cộng lớp chi tiết có trung bình 1,14 làm sáng thêm; sửa trong shader (kéo điểm sáng ít màu ở gần về màu sân, hệ số chi tiết trung bình = 1). Phép thử: 67 đơn vị + `tools/thu/phase-1.mjs` 33 mục bấm thật. |
| 2 | XONG, ĐÃ PHÁT HÀNH 13/10 (ubnd PR #1056, main 066ae0231; ban-do-3d 67015fb) | Migration 224 `cms.don_vi_3d`; `GET /api/ban-do-3d/public?kem=don-vi` trả `{ diaDanh, donVi }` (không tham số vẫn là mảng cũ - bản trang trong bộ đệm ngoại tuyến không vỡ); ba hàng rào lọc ở SQL; thẻ "Cơ quan, đơn vị (từ Bản đồ)" ở `quantri./cms/map-3d` có hỏi xác nhận khi bật liên lạc + audit log. Đo trên production sau phát hành: 23 đơn vị, 0 số điện thoại, 0 danh bạ (mặc định ẩn). Phía 3D: đơn vị chung toà nhà gộp một điểm; dòng nhập tay trùng đơn vị NHƯỜNG CHỖ ở trình duyệt - KHÔNG xoá gì ở máy chủ (người dùng tự xoá nếu muốn gọn); `timTruSo` khớp "Đảng ủy - HĐND - UBND - UBMTTQVN xã Núi Cấm". Phép thử: `banDo3d.real.test.ts` (rò liên lạc), `tools/thu/phase-2.mjs`. |
| 3 | XONG (ban-do-3d 4af2bf7) | GỐC RỄ "tay cong": `create_human(detailed_helpers=False)` bỏ các mốc `joint-*` nên khung xương đứng ở cỡ mặc định 1,67 m trong lưới thấp hơn ~12% (khớp vai ngang tầm mắt). Sửa cờ + `xoay_tay` tính từ tư thế xuôi sát thân. Vóc dáng: macro chiều cao / tỉ lệ hạ xuống. Trang phục Khmer giản lược (xà rông thay quần, áo ngà, khăn krama ca-rô) - người chơi chọn được, ~20% người tự động mặc. 6 cử chỉ. Phép thử đọc thẳng `.glb` so khớp xương với lưới. |
| 4 | XONG (ban-do-3d 6d33f0d) | 7 mô hình xe (`tools/blender/xe.py`, 330-1.120 tam giác) có mốc yên / tay lái / chỗ để chân; IK hai xương (`src/loi/ik.ts`) + ngả lưng khi ghi-đông xa; ô tô, xe điện, xe khách: người lái ngồi ghế trái, không còn bị ẩn. Đo bằng trình duyệt: xương chậu trùng yên, tay cách tay lái dưới 2 cm, chân dưới 6 cm ở cả 7 xe. Menu thả xuống làm ở Phase 7. |
| 5 | XONG (ban-do-3d d5193a6) | `loi/giao-thong.ts` (vùng phanh, đi bên phải, chống kẹt) + `loi/dam-dong.ts` (máy trạng thái: gặp nhau chào, giật mình khi xe tới, vẫy tay với người chơi). Ngân sách: Vừa 80 người / 5 mô hình thật / 18 xe; Cao 140 / 9 / 30; Thấp 0. Xe của người chơi dừng trước người / xe tự động. Đo ở trụ sở: lớp này thêm ~30 nghìn (Vừa) / ~57 nghìn (Cao) tam giác. |
| 6 | XONG (ban-do-3d 70aa8fb) | 9 mẫu (`tools/blender/cong-trinh.py`, 240-1.910 tam giác): trụ sở, văn phòng ấp, công an, trạm y tế, trường, chợ, chùa Khmer, chùa Bắc tông, cổng chào. ⚠️ KHÔNG tra ảnh từng công trình - dựng theo hiểu biết chung về kiểu dáng, biển tên để trống; giống KIỂU, không giống công trình thật. Đặt theo `kieu` của đơn vị / tên địa danh, quay mặt ra đường; các phòng ban cùng khuôn viên chỉ dựng một trụ sở; nhà OSM và nhà mẫu trong khuôn viên bị bỏ. Chưa có va chạm với tường (đi xuyên được, như nhà mẫu). Tượng Di Lặc vẫn là cột mốc. |
| 7 | XONG (ban-do-3d 5608b10) | Bộ biến ở `:root`, 10 biểu tượng SVG nội tuyến, `src/giao-dien/menu.ts` (menu button ARIA + bàn phím), thời tiết có menu nhanh đồng bộ với Cài đặt, Cài đặt 5 nhóm, bố cục điện thoại. `quantri./cms/map-3d` đã theo hệ thống giao diện của `ubnd` từ Phase 2. Màn tạo nhân vật có xem trước: nhân vật thật quay mặt về camera khi hộp mở (có từ trước) - chưa làm khung xem trước riêng. |
| 8 | XONG | 102 phép thử đơn vị; 6 tệp phép thử trình duyệt (`tools/thu/phase-1, 2, 4, 5, 6, 7.mjs` + `chung.mjs`) chạy lại toàn bộ sau Phase 7: đạt hết. Đo ba mức tại trụ sở: Thấp 89.920 tam giác / 91 lượt vẽ; Vừa 181.528 / 185; Cao 339.223 / 350; bộ nhớ JS không tăng dần (64-71 MB). README, HUONG_DAN (mục 3: thẻ Cơ quan, đơn vị), LICENSES (xe, công trình, trang phục Khmer), `tools/blender/README.md` đã cập nhật. CHƯA làm được từ mã: đo trên điện thoại / máy thật sau đợt này; người am hiểu văn hoá Khmer góp ý trang phục và mẫu chùa; đối chiếu công trình với thực địa. |
