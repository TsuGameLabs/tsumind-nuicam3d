# Kế hoạch nâng cấp bản đồ 3D - đợt 3 ngày 14/10/2026

Nguồn: yêu cầu của người dùng sáng 14/10/2026 (19 nhóm việc cho `3d.xanuicam.vn` + `quantri./cms/map-3d`). Đợt này GỘP luôn
Phase 5-10 còn dở của đợt 2 (`KE_HOACH_NANG_CAP_13_10_DOT_2.md`), xếp theo rủi ro: lỗi người chơi đang gặp trước, tính năng lớn
(nhiều người chơi) sau cùng. Bảng "Tiến độ" của đợt 2 dừng ở Phase 4; từ nay chỉ ghi tiến độ ở tệp này.

Mỗi PHASE = MỘT phiên. Cuối phase: test xanh -> commit + push -> phát hành `3d.xanuicam.vn` -> ghi bảng "Tiến độ" -> tắt mọi tiến
trình nền (vite, Blender, trình duyệt không đầu, monitor) -> nhả lock -> mở phiếu bàn giao cho phase kế -> đóng phiên.
Phiên sau đọc: tệp này + `QUYET_DINH.md` + `./agents.sh inbox agent-tong` ở repo `xanuicam/ubnd`. Phase đụng Blender đọc thêm
`tools/blender/README.md`. Cách chạy phép thử trình duyệt: đầu tệp `tools/thu/chung.mjs`.

## Quyết định đã chốt với người dùng (14/10/2026, đợt 3)

| Mục | Chốt |
|---|---|
| Phím nằm trườn | **C** (không dùng Ctrl: Ctrl+W đóng thẻ trình duyệt, trang không chặn được). |
| Xe dáng VinFast | Dáng thân / đèn chữ V / nội thất / vô lăng theo VF3, VF5, VF6, Evo200, Feliz - **KHÔNG gắn logo, KHÔNG ghi tên hãng / tên mẫu**. |
| Nguồn mô hình | Được dùng thư viện **CC0** (Poly Haven, Quaternius, Kenney, ambientCG) + Blender để chỉnh, giảm đỉnh, gộp. Ghi nguồn từng tệp ở `LICENSES.md`. Chỉ CC0 - không CC-BY-NC, không "free for personal use". |
| Thứ tự | Gộp đợt 2 còn dở, xếp theo rủi ro (bảng Phase dưới). |
| Nội thất + cầu thang | Làm TRỌN cho **trụ sở UBND xã trước** (phòng mở cửa, bàn ghế, cầu thang lên lầu, bậc tam cấp + dốc cho xe). Đánh giá xong mới nhân rộng. |
| Camera chạm vách | Camera **trượt lại sát nhân vật** (không bao giờ nhìn xuyên tường), vẫn xoay 360 độ, thoáng thì tự lùi về khoảng cũ. |
| Toàn màn hình điện thoại | Android: Fullscreen API + khoá ngang (đã có). iPhone Safari KHÔNG cho trang web ẩn thanh địa chỉ - lời giải duy nhất là "Thêm vào Màn hình chính" (manifest `display: fullscreen`), trang hiện gợi ý một lần. Ghi rõ với người dùng, đừng hứa ẩn được trong Safari. |
| Màn hình không tắt | Screen Wake Lock API (Chrome/Edge/Safari 16.4+); trình duyệt không hỗ trợ thì thôi, không dùng mẹo video ẩn. |
| 0 đồng | Giữ nguyên quyết định đợt 2: không bật gói trả tiền nào. |

## Các phase (xếp theo rủi ro)

### Phase 1 - Giao diện, điện thoại, màn tải (chỉ mã)
Modal cuộn được và nút Xong / Đóng / Lưu luôn chạm tới trên điện thoại; ô chọn thả xuống TỰ VẼ (ô `select` gốc của hệ điều hành
không quay theo giao diện đã xoay ngang); ô "Theo giờ của thiết bị" / "Thời gian tự trôi" thành nút radio; "Bản đồ xã Núi Cấm"
thu phóng + kéo, không tràn màn hình; ảnh chụp không chồng chữ; nút khoá chạy tự động đặt xa cần điều khiển; màn tải gợn sóng MỘT
lượt từ chữ đầu tới "..." rồi nghỉ 2 giây, phần trăm chạy từng 1%; "Kéo để xem toàn cảnh nhân vật"; Wake Lock; manifest toàn màn
hình + gợi ý iPhone; lỗi MẤT NÓN LÁ khi tới gần; phép thử đo hộp bao mọi hộp thoại trên ma trận khung nhìn.

### Phase 2 - Điều khiển, camera, chế độ
Gộp "Bay tự do / Đi bộ" thành MỘT nút chế độ; góc nhìn thứ nhất / thứ ba dùng được cho CẢ hai chế độ; đổi từ bay sang đi bộ = thả dù
tới khi chạm đất (lúc đang dù khoá nút bay); thoát bay thì nhân vật Ở NGAY vị trí camera đang bay; bay lùi camera tự lùi xa thấy
toàn thân; camera trượt sát chống xuyên tường; trườn phím C; khi lái xe: phím Q còi, nút "Đi bộ", bảng gợi ý phím mờ dọc mép trái
(chỉ màn rộng có bàn phím); điện thoại khi lái: nút Còi thay nút Nhảy, "Chạy" thành "Chạy nhanh"; kiểu điều khiển thứ hai cho ô tô
(mũi tên tiến / lùi / trái / phải + chân ga / chân phanh), chọn trong Cài đặt; đèn xe tự bật 18:00-06:00 cho MỌI xe có người lái.

### Phase 3 - Đường, vỉa hè, xe chạm vật
Đo và sửa đường chồng lấn; "Đường lên Núi Cấm - Chùa Vạn Linh" rộng gấp đôi; vỉa hè CAO hơn mặt đường có bó vỉa + rãnh / miệng
cống dọc đường lớn; vạch giữa VÀNG nét đứt NGẮN ở đường rộng, vạch ngã tư (vạch dừng, vạch người đi bộ); mặt đường làm PHẲNG theo
mặt cắt ngang (không gồ theo địa hình thô) -> hết nảy; taluy / ụ đất nối mép đường với đất; đất không còn cắt ngang đường; xe
nghiêng theo dốc (bốn điểm bánh), bánh quay tới / lùi theo tốc độ thật, hết hở bánh trên không; xe lùi không xuyên xe / người; xe
chạm nhà không lấn vào tường (thân xe là hộp, không phải viên nang).

### Phase 4 - Nhân vật: dáng, trang phục, bàn tay (Blender)
Vai và mông gọn, hai chân sát hơn; áo dài ôm thân; ba lô trekking to hơn, ôm lưng, không xuyên thân; thêm NÓN CỐI vào "Mũ, nón";
bàn tay có ngón cong NẮM tay lái / vô lăng (hết xoè 5 ngón); sửa tay người lái TỰ ĐỘNG bị vặn ra sau lưng (đo bằng
`tools/thu/do-tu-the.mjs` trên đúng nhánh mã của xe tự động).

### Phase 5 - Hoạt ảnh và động tác (Blender + mã)
Trườn; nhảy co chân; lấy đà + vượt chướng ngại; bơi đánh tay chân + nước văng; lặn; thả dù (có mô hình dù); bảng ĐỘNG TÁC tại chỗ:
ngắm sao (nam: hai tay gối đầu, gác chân; nữ: một tay gối đầu, tay kia cầm hoa, bắt chéo chân), võ, nhảy hiện đại, nhảy dây, thể
dục, yoga, ngồi thiền; cử chỉ hội thoại (hai tay kể chuyện, bất ngờ, cười ha hả, vẫy tay từ xa).

### Phase 6 - Xe dáng VinFast (Blender)
Ô tô (VF3, VF5/VF6), xe máy điện (Evo200, Feliz): thân, đèn, la-zăng, nội thất (taplo, ghế, màn hình giữa), không logo. Góc nhìn
thứ nhất trong ô tô: thấy hai tay trên vô lăng, vô lăng XOAY theo góc lái.

### Phase 7 - Mặt trời, bóng, nước, lúa, cây (CC0 + shader)
Mặt trời / mặt trăng chạy theo giờ trong trò chơi, bóng đổ theo hướng nắng (bóng tầng - cascaded shadow, ba mức đồ hoạ); đèn xe /
đèn đường chiếu sáng thật (số đèn giới hạn theo mức); nước gợn sóng, phản chiếu bầu trời; ruộng lúa có bông, gió lùa, mưa làm rạp
lúa; cây lớn có cành + tán + bóng; cỏ, bụi, thảm thực vật chuyển động theo gió; khử răng cưa + pháp tuyến mượt (không thấy góc cạnh).

### Phase 8 - Dưới nước, cá, rác
Đáy sông / hồ có đá to nhỏ; cảnh dưới nước (sương xanh, tia nắng); cá nước ngọt An Giang (chép, rô phi, lóc dẫn đàn con...), Hồ Thuỷ
Liêm nhiều cá chép to nhỏ; rác, giấy, bọc ni lông, thùng rác rải theo mật độ (instancing).

### Phase 9 - Nhà cửa và trụ sở UBND
Nhà 2 tầng màu vàng -> nhà cấp bốn màu xám, mái tôn lượn sóng, cửa kéo; vài nhà có ghế đá trước sân; mọi mái bít kín với tường (đo
khe hở bằng tia); trụ sở UBND: phòng mở cửa có bàn ghế / tủ / máy tính, cầu thang lên lầu, bậc tam cấp + dốc cho xe; vật dụng trong
các địa danh khác (bàn ghế, bảng, chậu cây).

### Phase 10 - Nhân vật tự động: đi lại, tránh vật, hội thoại
NPC chỉ đi trên vỉa hè / công viên / lối đi bộ / sân trong hàng rào, sang đường ở vạch; tránh vật cản và tránh nhau (lái né kiểu
steering, không xuyên); tụ họp nói chuyện, gọi nhau + vẫy tay từ xa rồi chạy lại; chạy bộ, đạp xe thể thao (đợt 2 P5.1).

### Phase 11 - Chợ, quán, buôn bán, đậu xe
Sạp hàng có hàng hoá / trái cây; người bán mời chào; khách lựa hàng; quán nước có bàn ghế, ly; khách tới ngồi, nhân viên mang nước;
NPC lái xe tới quán / cửa hàng đậu sát lề rồi đi bộ vào.

### Phase 12 - CSKV, Checkin, Album (đợt 2 P5.2-5.3)

### Phase 13 - Cáp treo, cột điện, đèn đường, bảng tên, lan can (đợt 2 P6)
Vẫn chờ người dùng vẽ bổ sung OSM quanh chợ An Hảo cho mục đường / nhà; cáp treo làm được ngay vì OSM đã có tuyến.

### Phase 14 - Âm thanh (đợt 2 P7; còi đã có từ Phase 2)

### Phase 15 - `quantri./cms/map-3d` (repo `ubnd`, cần `verify-local.sh --push`)
Chỉ thêm thứ trò chơi thật sự đọc: CSKV theo đơn vị + nội dung hội thoại, bảng câu mẫu, kiểu bảng tên / cổng, quán / sạp theo địa
danh, công tắc âm thanh nền. `GET /api/ban-do-3d/public` chỉ THÊM trường.

### Phase 16 - Tên + nhiều người chơi (đợt 2 P8)

### Phase 17 - Kiểm thử tổng, đo hiệu năng ba mức, tài liệu, bảng nghiệm thu

## Việc của người dùng
1. Vẽ đường / nhà còn thiếu quanh chợ An Hảo trên openstreetmap.org (trước Phase 13).
2. Thử trên điện thoại thật sau Phase 1 và Phase 2 (iPhone: thử "Thêm vào Màn hình chính").
3. Ý kiến Công an xã về nhân vật CSKV (trước khi gỡ `noindex`).

## Tiến độ

| Phase | Trạng thái | Ghi chú |
|---|---|---|
| 1 | XONG, ĐÃ PHÁT HÀNH 14/10 | GỐC RỄ đo bằng trình duyệt không đầu: (1) hộp thoại không cuộn trên điện thoại cầm DỌC - vùng chơi quay 90 độ nên vuốt "lên" là vuốt NGANG màn hình, `touch-action: pan-y` chặn; mở `pan-x` thì vuốt qua đáy hộp thành cử chỉ "quay lại trang trước" của Chrome (người chơi bị đá ra khỏi trò chơi, `overscroll-behavior` KHÔNG chặn được) -> khi quay: `touch-action: none` + `giao-dien/cuon-xoay.ts` tự cuộn theo trục trò chơi, có quán tính, nuốt cú click sau khi kéo; màn ngang giữ `pan-y`. (2) Nón lá mất khi lại gần: hình khối ở xa suy nón từ TRANG PHỤC, mô hình thật ở gần đọc `mu` mà người tự động không bao giờ đặt -> `muTuDong`, cả hai mức đọc `c.mu`. (3) Bản đồ lớn mở ra đã cuộn xuống đáy (tiêu điểm nhảy tới nút Đóng) -> `moHop` về đầu hộp, ảnh bản đồ giới hạn theo chiều cao còn lại. SỬA THÊM: ô chọn tự vẽ `giao-dien/o-chon.ts` (select gốc vẫn là kho giá trị; danh sách `position: fixed` trong hộp thoại nên quay theo vùng chơi); radio giờ (thêm "Đứng yên ở giờ đã kéo"); bản đồ lớn thu phóng 1-12 lần (nút, lăn chuột, chụm hai ngón, kéo; tên địa danh khi k >= 2); dải chữ ảnh chụp ĐO bề rộng, không vừa thì hai hàng (`loi/anh-chup.ts`); màn tải một lượt sóng + nghỉ 2 giây (Web Animations), số % tăng từng 1; khoá chạy tự động 2,3 bán kính kèm đường chấm; Wake Lock + manifest `fullscreen` + gợi ý iPhone một lần (`giao-dien/toan-man-hinh.ts`). 165 phép thử đơn vị (đối chứng mã cũ: 12/17 phép mới đỏ); `tools/thu/dot3-phase-1.mjs` 53/53; dot2-phase-1, dot2-phase-2, phase-1, phase-7 đạt. BẪY: (a) đặt `display` cho `#ban-do-lon` trần trụi đè luật ẩn hộp thoại đang ĐÓNG - chỉ đặt cho `[open]`; (b) `overscroll-behavior` trên `dialog *` làm chữ `overflow: hidden` trong nút thành hộp cuộn nuốt cú vuốt; (c) `Input.synthesizeScrollGesture` không cuộn gì trong bản không đầu - dùng `vuot()` ở `chung.mjs`; (d) `pkill -f "vite ..."` tự giết chính shell - tắt bằng `fuser -k 3008/tcp`. CHƯA đo trên điện thoại thật. |
| 2 | XONG 14/10 (phát hành cùng Phase 3) | GÓC NHÌN và CHẾ ĐỘ là hai trục (`loi/camera.ts` `tachCheDo` / `gopCheDo` - bản lưu cũ `camera: 'bay'` đọc thành bay + thứ nhất): nút "Đi bộ / Bay tự do" riêng (phím B), menu góc nhìn còn thứ ba / thứ nhất dùng cho cả hai. Thôi bay ở trên cao = THẢ DÙ (`buocDu`: bung rồi hạ đều 4,5 m/giây, lái ngang 5 m/giây; chạm đất / nước / mái nhà qua `vl.matDuoi`), lúc đang dù mục "Bay tự do" khoá, không lên xe được; đáp đúng chỗ đang bay (đo: lệch 3,9 m, chỗ cất cánh cách 67 m). Bay lùi ở góc thứ nhất: camera lùi ra sau 5,5 m thấy toàn thân (`buocLui`), đầu không thu nữa. Camera KHÔNG XUYÊN TƯỜNG: `vl.tia` từ nhân vật tới chỗ camera, dừng trước vật 0,3 m, ra xa thì lùi dần (`kcAnToan` / `lamMuotKc`); đo: đứng sát nhà xoay 12 hướng, camera bị kéo còn 1,55 m, 0/12 lần nằm trong nhà. Trườn: giữ C (KHÔNG dùng Ctrl), 0,3 lần tốc độ, nằm sấp (tạm dùng dáng bơi - hoạt ảnh thật ở Phase 5). Lái xe: còi phím Q / nút Còi (Web Audio: ô tô 415+520 Hz, xe máy 620+780 Hz, xe đạp chuông), nút "Đi bộ" + phím E xuống xe, cảm ứng: Còi thay Nhảy, "Chạy" -> "Chạy nhanh"; gợi ý phím mờ dọc mép trái khi có bàn phím; kiểu lái thứ hai trong Cài đặt: mũi tên tiến / lùi / trái / phải + chân ga / chân phanh (`docNutLai`). Đèn xe 18:00-06:00 (`laGioBatDenXe`) cho mọi xe tự động + xe người chơi; MỘT đèn chiếu cho cả cảnh (`taoDenChieu`) - thêm / bớt đèn làm three.js biên dịch lại mọi shader. `tools/thu/dot3-phase-2.mjs` 24/24. BẪY: (a) vị trí người bay phải cập nhật TRƯỚC khi đặt thân + camera, không thì thân trễ một khung; (b) `capNhatPhim()` gọi từ nút Còi xoá hướng đi của cần điều khiển - nút Còi chỉ đổi `coi`. |
| 3 | XONG 14/10 | GỐC RỄ đo bằng tia của Rapier: `caoTai` nội suy SONG TUYẾN trong khi lưới hiển thị và heightfield của Rapier chia ô theo đường chéo (c+1, r)-(c, r+1) - lệch tới 0,25-0,45 m ở ô gồ ghề. Mặt đường, xe, người tự động, độ nâng chân đều đặt theo con số lệch đó => đất trồi xuyên mặt đường, xe hở bánh, chân lún / nổi, nảy. Sửa `caoTai` theo đúng tam giác (khớp tia Rapier < 1 cm). ĐƯỜNG DỰNG LẠI (`loi/hinh-duong.ts`, thuần, thử trên dữ liệu thật): mặt cắt PHẲNG đặt theo đỉnh địa hình dưới cả bề rộng + làm mượt dọc tuyến (mặt đi luôn cao hơn đất >= 10 cm); ta luy 1:1,5, sườn dốc hơn thì KÈ ĐÁ đứng; vỉa hè 2,5 m + bó vỉa 15 cm + rãnh + miệng cống mỗi 24 m cho đường cấp tỉnh / huyện; 224 nút giao chung một độ cao + mặt nhựa tròn chung, không vạch trong lòng nút, vạch dừng làn tới + vạch người đi bộ trên đường rộng, cắt ta luy trong vùng nút; tim VÀNG nét đứt ngắn 2 m / 4 m trên đường >= 10 m, trắng 3 m / 5 m trên đường vừa; gộp mặt cắt thẳng hàng (25.650 -> ~7.800). "Đường lên Núi Cấm - Chùa Vạn Linh": OSM KHÔNG có tên tuyến này - `tuyenNganNhat` tìm đường ngắn nhất từ đường tỉnh lên chùa (6 đoạn, 9,1 km - bản trước ghi nhầm 5,5 km), rộng gấp đôi (12-13 m), mang tên tuyến - người dùng XÁC NHẬN 15/10 (xem dòng cuối mục Tiến độ). Lưới đường là VẬT CẢN THẬT trong Rapier (bước lên bó vỉa, kè chặn), bỏ cách "đứng trên đất rồi cộng độ nâng". Xe: chặn cả khi LÙI (trước chỉ khi tiến), ba tia dò tường ở mũi / đuôi (mặt dốc đứng) - đo: mũi ô tô dừng ngoài tường 12 cm; nghiêng theo dốc bốn điểm (xe người chơi) / hai điểm (xe tự động). DỜI sang Phase 6: bánh xe quay tới / lùi - lưới bánh đang gộp chung với thân xe, cần mô hình xe mới có bánh tách. `tools/thu/dot3-phase-3.mjs`: đi bộ dọc đường lệch mặt đi 1,7-4,2 cm, giật 2,3 cm; ô tô 1,9-8,4 cm. BẪY: (a) đi CẮT NGANG đường thì bước lên bó vỉa (+17 cm) và xuống mép hè là hình học đúng, không phải nảy - đo nảy phải đi DỌC đường; (b) tâm hộp va chạm nhà là `gocNha()[0]`, KHÔNG phải `n.x` (gốc mô hình lệch ~0,6 m). |
| 4 | XONG, ĐÃ PHÁT HÀNH 15/10 (cùng Phase 2-3, commit 0184e8f) | Dáng gọn (mục tiêu hình vai / hông / mông / đùi / valgus + khép đùi `KHEP` 0,06 rad ở mọi tư thế đi đứng), áo dài thân ôm 1,7 cm + tà rủ thẳng đo từ lưới QUẦN (quần trắng lộ qua đường xẻ tà là đúng), áo bà ba 4,6 cm, ba lô làm lại bám đường cong lưng từng hàng (to 36 x 21 x 52 cm), NÓN CỐI (`non-coi`, đủ TS + dịch + hình khối), bàn tay NẮM khi ngồi lái (`nam_tay`, kênh xoay đủ đốt ngón trong `ngoi`), GỐC RỄ tay người lái tự động ra sau lưng = dấu góc âm ở hình khối (`GOC_TAY_NGOI`/`GOC_CHAN_NGOI` dương), người lái xe máy tự động đội mũ bảo hiểm. `PHIEN_BAN_NHAN_VAT` = d3p4. 196 phép thử đơn vị xanh. |
| 5 | XONG 15/10 | 15 hoạt ảnh mới trong `tools/blender/nhan-vat.py` (`HOAT_ANH_DOT_3`): trườn, nhảy co chân, vượt, treo dù, ngắm sao, võ, nhảy hiện đại, nhảy dây, thể dục, yoga, thiền, kể chuyện, bất ngờ, cười lớn, vẫy gọi từ xa + lưới `hoa` (cầm hoa). Menu "Động tác" (phím G, `loi/dong-tac.ts`): bước đi / nhảy / trườn / lên xe / bay là tự thôi. Tệp nữ 2,86 MB thô / 1,16 MB gzip (trước 2,25 / 1,11) - phần phình là JSON kênh hoạt ảnh; phép thử nay canh cả dung lượng gzip. |
| 6 | XONG 15/10 | `xe.py`: ô tô dáng hiện đại dựng theo mặt cắt, xe máy điện kiểu tay ga, KHÔNG logo / tên hãng; bánh `banh-truoc-N` / `banh-sau-N` và `vo-lang` tách nút - bánh quay theo tốc độ (cả lùi), vô lăng xoay theo lái (`dongXe`, `xoayTheoVoLang`). |
| 7 | XONG 15/10 | Bóng đổ theo mức (`the-gioi/mat-troi.ts`: Thấp không bóng, Vừa 1024, Cao 2048, khung bóng khớp ô theo người chơi kẻo bóng "bơi"), nước gợn sóng + ruộng lúa theo gió (`loi/ruong-lua.ts`, tất định), mưa làm lúa rạp; cây đung đưa theo cùng một trường gió. |
| 8 | XONG 15/10 | Lặn (đang bơi giữ C thì lặn, phím cách thì nổi), nước văng, sương dưới nước; cá chép Hồ Thuỷ Liêm (> 60% đàn, cỡ to nhỏ), cá lóc mẹ dẫn đàn con ở hồ khác, đá đáy, rác + thùng rác dọc vỉa hè (319 thùng). |
| 9 | XONG 15/10 | Nhà cấp bốn xám mái tôn cửa kéo + mẫu có ghế đá (`nha-pho-ghe`), bậc cổng (<= 15 cm mỗi bậc) + dốc là VẬT CẢN thật (`loi/bac-cong.ts`); trụ sở UBND có nội thất + cầu thang 20 bậc + tam cấp. |
| 10 | XONG 15/10 | `loi/doi-song.ts`: người tự động lái né (không xuyên nước / lòng đường / nhà), tách nhau (>= khoảng tối thiểu), tụ họp kể chuyện / cười, gọi nhau từ xa - vẫy rồi rảo bước tới. |
| 11 | XONG 15/10 | Quán nước (bàn ghế quay mặt vào bàn, người phục vụ), chợ 6 sạp, xe tự động ghé quán (đậu, khách xuống ngồi rồi đi). |
| 12 | XONG 15/10 | CSKV đứng ở cơ quan + công an (tối đa 8 điểm) nói câu theo lượt (`loi/cskv.ts`, câu từ CMS nếu có), Checkin (tạo dáng + chụp) và Album trong IndexedDB (tối đa 40, đầy xoá ảnh cũ nhất). |
| 13 | XONG 15/10 | Cáp treo theo OSM way 1189688529 (`tools/geo/dung-cap-treo.mjs`, 2 ga + trụ 20 m, cáp võng, cabin chạy vòng), nút "Lên cáp treo" ở ga; đèn đường + cột điện + dây, bảng tên địa danh, lan can Thuỷ Liêm (vật cản). |
| 14 | XONG 15/10 | `src/am-thanh-2.ts`: bước chân, tiếng máy xe theo tốc độ, thở dốc sau khi chạy lâu, chợ / chùa theo vị trí (PannerNode), nhạc nền ngũ cung; hai thanh âm lượng. Không tải tệp âm thanh nào. |
| 15 | XONG, ĐÃ PHÁT HÀNH 15/10 (ubnd PR #1063) | Repo `ubnd`: migration 227 `cms.cau_hinh_3d`, GET/PUT `/ban-do-3d/cau-hinh[/:khoa]`, public `?kem=don-vi` thêm `cskv` / `cauMau`, thẻ "Nội dung trò chơi" ở quantri./cms/map-3d. Phép thử backend 17 + quantri 7 xanh. |
| 16 | XONG 15/10 | Worker `workers/phong` (Durable Objects SQLite, gói miễn phí) tại `wss://ban-do-3d-phong.dieuhanhcongviecxanuicam.workers.dev`: một phòng mỗi ô 600 m, chặn nguồn lạ (403), lọc tên ở máy chủ (`loc.ts`), chỉ câu mẫu (phím T). Trình duyệt gửi 3 lần / giây khi có đổi, nội suy người khác, phòng đầy / mất mạng tự chơi một mình 2 phút. Máy dev (localhost) không tự nối - `?nhieu=1` mới nối. Phép thử dùng máy chủ GIẢ (`routeWebSocket`). |
| 17 | XONG 15/10 | Hồi quy 13 bộ trình duyệt xanh. Đo ba mức (`tools/thu/do-hieu-nang.mjs`, `do-lop.mjs`): đèn + cột toàn xã tốn 38.760 tam giác ở mức Thấp, lan can Thuỷ Liêm 9.456 dù cách vài km => nay chỉ vẽ trong 200 / 320 / 480 m quanh người chơi (Thấp 219k -> 172k). Bảng số ở README "Kết quả đo (15/10/2026)". |

## TRẠNG THÁI CUỐI ĐỢT 3 (15/10/2026)
- Production `3d.xanuicam.vn`: Phase 1-14, 16, 17 (nhánh `dot3-phase-5-16` đã vào main).
- Phase 15: ubnd PR #1063 đã merge, Render đã boot (tuyến `/api/ban-do-3d/cau-hinh` trả 401 khi chưa đăng nhập). BẪY đã sửa: câu CMS nằm TRONG vỏ `{ data }` - đọc `dlMayChu.cskv` thẳng thì luôn rỗng (`noiDungTroChoi`).
- ĐÃ XÁC NHẬN 15/10: tuyến "Đường lên Núi Cấm - Chùa Vạn Linh" (6 đoạn OSM, 9,1 km từ ĐT 948) rộng gấp đôi; người dùng bổ sung: phía TRONG là
  vách đá dựng đứng, mặt đường BÊ TÔNG. Đã làm (`loi/hinh-duong.ts`): `laNhua` trả sai cho đường `nui` (mặt bê tông, không vạch sơn, khe co
  giãn mỗi 5 m); bên có đất cao hơn (đo cách mép 12 m, làm mượt +-5 mặt cắt, chênh >= 1,2 m) dựng vách đá cao 3,5-16 m sát mép thay ta luy,
  gờ đá trên đỉnh + lưng màu cỏ cắm vào sườn; phía ngoài giữ ta luy / kè. Vách phủ ~7,2 km. Vách nằm trong lưới mặt đi => là vật cản thật.
- CHƯA ĐO trên máy thật / điện thoại sau đợt 3: mức Vừa nay có bóng đổ (tam giác x2 vì lượt vẽ bóng). "Tự động" tự hạ khi < 24 khung/giây.
- Lưới đường (89 nghìn tam giác toàn xã, từ Phase 3) là lớp nặng nhất ở mức Thấp - ứng viên LOD nếu điện thoại yếu.
