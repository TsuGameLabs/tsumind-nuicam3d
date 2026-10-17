# Kế hoạch nâng cấp bản đồ 3D - đợt 2 ngày 13/10/2026

Nguồn: yêu cầu của người dùng chiều 13/10/2026 (10 nhóm việc cho `3d.xanuicam.vn` + `quantri./cms/map-3d`). Đợt 1 cùng ngày
(`KE_HOACH_NANG_CAP_13_10.md`, 8 phase) ĐÃ XONG - tệp này nối tiếp, không thay thế.

Mỗi PHASE = MỘT phiên làm việc. Cuối phase: test xanh -> commit + push -> phát hành lên `3d.xanuicam.vn` -> ghi bảng "Tiến độ"
-> tắt mọi tiến trình nền (vite, Blender, trình duyệt không đầu) -> nhả lock -> mở phiếu bàn giao cho phase kế -> đóng phiên.
Phiên sau đọc: tệp này + `QUYET_DINH.md` + `./agents.sh inbox agent-tong` ở repo `xanuicam/ubnd`. Phase đụng Blender đọc thêm
`tools/blender/README.md`.

## Quyết định đã chốt với người dùng (13/10/2026, đợt 2)

| Mục | Chốt |
|---|---|
| Nhiều người chơi | Thấy nhau + thấy tên; chạm mặt thì trao đổi bằng CÂU MẪU + cử chỉ. KHÔNG có chữ tự gõ trong hội thoại. |
| Vượt hạn mức miễn phí | Tự lui về chơi một mình (vẫn có nhân vật tự động). 0 đồng tuyệt đối, không bật gói trả tiền. |
| Tên hiển thị | Tự gõ, tối đa ~20 ký tự, lọc ở CẢ trình duyệt lẫn máy chủ phòng chơi; tên bị chặn thành "Du khách" + số. |
| Đường, nhà còn thiếu | NGƯỜI DÙNG (hoặc cán bộ địa bàn) tự vẽ trên OpenStreetMap; agent chỉ chạy lại `npm run osm` / `npm run duong`. Agent KHÔNG vẽ lại từ Google Maps (điều khoản cấm); ảnh / video trên mạng chỉ để NHÌN kiểu dáng. |
| Cảnh sát khu vực | Đồng phục Công an nhân dân ĐẦY ĐỦ: công an hiệu, cấp hiệu Đại úy (4 sao trên cầu vai), bảng tên "CSKV". |
| Âm thanh | Kết hợp: còi, pô, tiếng thở, bước chân TỔNG HỢP bằng Web Audio; chợ, chuông mõ, nhạc nền là bản ghi CC0 nén Opus, tải khi tới gần. |
| Nhãn bản thử | "BẢN THỬ KỸ THUẬT (đang phát triển)"; mọi chỗ "ranh giới chưa duyệt" thành "Vị trí địa lý đang được xây dựng và phát triển". ĐẢO quyết định 3.1 về CHỮ trên nhãn; `noindex` + `robots.txt` (mục 11.1) VẪN GIỮ. |
| Cáp treo | LÀM (đảo mục 2.2): OSM đã có way 1189688529 "Cáp treo Núi Cấm", 2 ga (Ga Lâm Viên, Ga Ông Bướm), 13 trụ. |
| Phát hành | Sau MỖI phase. |

## Gốc rễ đã xác định khi rà mã (trước khi thi công)

| Triệu chứng | Gốc rễ | Phase |
|---|---|---|
| Ô tìm địa danh không gõ được dấu cách | `src/dieu-khien.ts:28` gọi `preventDefault` cho Space trên toàn trang, kể cả khi tiêu điểm ở ô nhập | 1 |
| Lăn chuột không cuộn bảng thông tin | `src/dieu-khien.ts:55` chặn mọi `wheel` trên vùng phủ để thu phóng camera | 1 |
| Đi xuyên nhà / vật cản | `src/loi/vat-ly.ts` chỉ có heightfield + viên nang; nhà, công trình, rào không có collider | 3 |
| Trang phục nào cũng giống nhau; áo dài có ô vuông rời | `src/loi/nhan-vat-that.ts`: 4/5 bộ dùng chung lưới `ao-dai-tay`, chỉ khác màu quần; `ta-ao-dai` là tấm rời | 4 |
| Thiếu đường cạnh chợ An Hảo | Đường / nhà chỉ từ OSM; chợ An Hảo không có trên OSM (toạ độ chỉ ở CSDL xã) | 6 + việc người dùng |
| CHƯA tái hiện: đầu ngước / quay ngược / cắm xuống, thân cong khi ngồi xe, tay run, bánh xe chìm dưới mặt đường | Nghi: xương đầu bám hướng camera không kẹp góc; IK hai xương đổi nghiệm giữa hai khung; đường vẽ phẳng theo lưới thô hơn địa hình | 3, 4 |

## Các phase

### Phase 1 - Lỗi nhập liệu, chữ, màn tải, Cài đặt (chỉ mã, không Blender)
1. Space và `wheel`: bỏ qua khi tiêu điểm / con trỏ nằm trong `input`, `textarea`, `dialog`, vùng có thanh cuộn. Phép thử trình duyệt gõ
   "cho an hao" thật và lăn chuột thật trên bảng thông tin.
2. Tìm kiếm bỏ dấu: chuẩn hoá NFD + gỡ dấu + `đ` -> `d` ở cả từ khoá lẫn tên; khớp theo TỪNG từ, không cần đúng thứ tự.
3. Đổi nhãn: `tham-quan.html`, `index.html`, `src/loi/ngon-ngu.ts` (cả bản Anh), chữ trên ảnh chụp (`src/main.ts:838`), phép thử
   `loi.test.ts`; cập nhật `QUYET_DINH.md`.
4. Màn tải: chữ "Đang tải tài nguyên..." xen kẽ "Đang tải địa hình xã Núi Cấm...", hiệu ứng gợn sóng từng chữ (tôn trọng
   `prefers-reduced-motion`), thanh tiến độ có % THẬT (tổng byte các tệp phải tải, không phải thanh giả); "Đang khởi động...".
5. Giờ trong ngày: mặc định THEO GIỜ THIẾT BỊ; kéo thanh thì giữ giờ đã kéo; ô "Thời gian tự trôi (một ngày = 24 phút)" giữ nguyên;
   thêm nút "Về giờ thật". Hộp Cài đặt rộng hơn.
6. Bảng thông tin đơn vị / địa danh: nút thu gọn - mở lại, nhớ trạng thái.
7. Kiểm lại menu thả xuống "Chọn phương tiện" (đã làm ở Phase 7 đợt 1) - người dùng vẫn thấy dạng nút rời: tái hiện trên bản
   đang phục vụ (nghi bộ đệm `sw.js` giữ bản cũ) rồi mới sửa.

### Phase 2 - Điện thoại và bố cục mọi thiết bị
1. Xoay ngang: `screen.orientation.lock('landscape')` sau khi vào toàn màn hình (Android). iOS Safari KHÔNG cho khoá hướng ->
   xoay cả giao diện 90 độ bằng CSS khi màn hình dọc + đổi trục toạ độ chạm; có nút "Giữ màn hình dọc" để thoát.
2. Cần điều khiển: giữ rồi vuốt lên quá ngưỡng thì KHOÁ chạy tự động (có dấu khoá), chạm lại để nhả; vùng chết, rung nhẹ nếu máy hỗ trợ.
3. Rà chồng lấn: kịch bản trình duyệt chụp ma trận khung nhìn (360x640, 390x844, 844x390, 768x1024, 1280x720, 1920x1080, 2560x1080)
   x (Việt, Anh) và ĐO hộp bao của mọi nút / nhãn - phép thử đỏ khi hai hộp tương tác giao nhau. `env(safe-area-inset-*)` cho tai thỏ.
4. Hộp "Nhân vật của bạn" trên điện thoại: khung xem trước nhân vật Ở TRÊN các ô chọn.
5. Ô chọn có TÊN: "Tông da trắng / vàng / sạm...", "Màu áo xanh / tím / vàng..." (kèm chấm màu), cả Việt lẫn Anh.

### Phase 3 - Va chạm, lái xe, đường
1. Collider: hộp cho nhà OSM / nhà mẫu / công trình, trụ cho cây lớn và cột; chỉ nạp quanh người chơi (theo ô lưới) để giữ bộ nhớ.
2. Lái xe: thay "quay tại chỗ" bằng mô hình xe đạp động học (góc lái có giới hạn + làm mượt, bán kính quay theo chiều dài cơ sở,
   tiến / lùi có số, phanh); xe hai bánh nghiêng theo cua. Phím S / kéo xuống = lùi khi đang ngồi xe.
3. Đường sát đất: ĐO trước (chênh giữa mặt đường và độ cao địa hình dưới bánh xe). Hướng sửa: lưới đường lấy mẫu độ cao dày hơn
   + xe bám độ cao MẶT ĐƯỜNG thay vì địa hình thô.
4. Bề rộng theo cấp đường; Tỉnh lộ 948 gấp đôi hiện tại. Nhà / cây nằm trong hành lang đường bị loại; nhà chồng nhau bị loại theo diện tích giao.

### Phase 4 - Nhân vật (Blender + mã)
1. TÁI HIỆN rồi sửa: đầu ngước trời / quay ngược / cắm đất; thân bẻ cong khi ngồi xe; tay run. Phép thử đọc góc xương trên 600 khung
   liên tiếp ở mọi tư thế - không khung nào vượt giới hạn khớp, không đổi dấu đột ngột.
2. Trang phục: mỗi bộ MỘT lưới riêng (áo thun, áo trekking có túi, áo bà ba cổ tim, áo dài liền tà có xẻ, Khmer); phép thử khẳng định
   hai bộ khác nhau bật tập lưới khác nhau.
3. Khuôn mặt, vóc dáng người Việt: macro chủng tộc của MPFB2 + chỉnh mắt / mũi / gò má / môi; 4-6 khuôn mặt; kiểu tóc thêm.
   Phụ kiện bật / tắt: nón lá, mũ lưỡi trai, mũ bảo hiểm (tự đội khi lên xe máy), khẩu trang, khăn che mặt chống nắng.
4. Hoạt ảnh mới dùng cho phase sau: giơ máy ảnh chụp, chạy bộ thể dục, đạp xe thể thao, bám - vượt lan can, đứng nghiêm (CSKV), thở dốc.
5. Tay ở góc nhìn thứ nhất và bay tự do: lưới tay riêng gắn camera, đung đưa theo bước, nắm tay lái khi ngồi xe.
6. Đồng phục CSKV (lưới riêng + mũ kê-pi + cấp hiệu Đại úy + bảng tên "CSKV").

### Phase 5 - Nhân vật tự động và tương tác
1. Người chạy bộ, người đạp xe thể thao (sáng sớm / chiều theo giờ trong trò chơi), trong ngân sách của `loi/dam-dong.ts`.
2. CSKV đứng ở trụ sở UBND, ban ấp, công an: người chơi tới gần thì bị giữ ở khoảng cách trò chuyện (~1,6 m), hiện hộp hội thoại hướng
   dẫn thủ tục hành chính + tuyên truyền pháp luật + dòng "Tính năng này đang được xây dựng và phát triển.".
3. Checkin: nút -> cử chỉ giơ máy ảnh -> loé trắng -> hộp nổi chứa ảnh -> bay thu nhỏ vào "Album" góc dưới phải -> Album xem / tải / xoá.
   Lưu IndexedDB trên thiết bị (giới hạn số ảnh), không tải lên máy chủ.

### Phase 6 - Hạ tầng và cảnh quan
1. Chạy lại `npm run osm` + `npm run duong` sau khi người dùng vẽ bổ sung; thêm truy vấn `aerialway`, `amenity=marketplace`, `power`.
   So toạ độ Chợ An Hảo giữa `cms.dia_danh_3d` / `cms.don_vi_ban_do` và trò chơi (cùng một phép chiếu `tools/geo/reproject.mjs`).
2. Cáp treo: 2 nhà ga, 13 trụ đúng toạ độ OSM, cáp võng, cabin chạy vòng; lên cabin đi được giữa hai ga.
3. Lan can quanh hồ (dựng theo đa giác hồ, có collider) + bám tay leo / phóng qua (hoạt ảnh Phase 4).
4. Cột điện lớn + dây + đèn đường dọc đường lớn; cột nhỏ + đèn năng lượng mặt trời dọc đường nhỏ (instancing, dây là đường cong ít đỉnh).
5. Từ 18:00 giờ trong trò chơi: đèn đường, đèn công trình, đèn pha xe bật (vật liệu phát sáng + số đèn thật giới hạn theo mức đồ hoạ).
6. Tới gần địa danh: cột tên chuyển thành BẢNG TÊN / CỔNG có chữ tên địa danh (chữ vẽ lên canvas texture).

### Phase 7 - Âm thanh
Tổng hợp: còi từng loại xe (khi gặp vật cản), pô theo tốc độ, tiếng thở khi chạy lâu, bước chân. Bản ghi CC0 (ghi nguồn vào
`LICENSES.md`): chợ An Hảo, chuông + mõ chùa, nhạc nền nhẹ. Âm thanh theo VỊ TRÍ (PannerNode), tải lười khi tới gần, thanh âm lượng
riêng nhạc / hiệu ứng, mặc định vẫn TẮT tới khi người chơi bật. `_headers` (CSP `media-src`) + `sw.js` phải khai tệp mới.

### Phase 8 - Tên, nhiều người chơi, chịu tải
1. Lần đầu vào: màn đặt tên + tạo hình TRƯỚC khi vào cảnh; tên hiện trên đầu nhân vật.
2. Phòng chơi: Cloudflare Durable Objects (WebSocket Hibernation), chia phòng theo ô khu vực, tối đa ~30-40 người / phòng; gửi vị trí
   2-4 lần/giây CHỈ khi di chuyển, phía nhận nội suy. Chạm mặt: bảng câu mẫu + cử chỉ. Máy chủ lọc tên, giới hạn tần suất, không lưu gì.
3. Lui về chơi một mình khi phòng đầy / hết hạn mức / mất kết nối - không báo lỗi chặn màn hình.
4. Chịu tải phần tĩnh: `GET /api/ban-do-3d/public` đang đi qua Pages Function về Render -> đệm tại biên (Cache API, vài phút) + bản
   chụp tĩnh dự phòng trong bản build, để Render ngủ / quá tải thì trò chơi vẫn vào được. Tệp mô hình: tên có mã băm + `immutable`.
5. ĐO hạn mức thật của bậc miễn phí ở đầu phase (số lượt gọi / ngày, cách tính tin nhắn WebSocket) rồi mới chốt tần suất gửi.
   Ước tính CHƯA kiểm chứng: bậc miễn phí đủ cho vài chục tới vài trăm người cùng lúc, KHÔNG đủ cho hàng nghìn. Hàng triệu người cùng
   lúc thấy nhau không có lời giải 0 đồng; phần chơi một mình thì chịu được vì hoàn toàn tĩnh trên CDN.

### Phase 9 - `quantri./cms/map-3d` (repo `ubnd`, cần `verify-local.sh --push` ~40 phút)
Chỉ thêm thứ trò chơi thật sự cần quản trị: bật / tắt CSKV theo đơn vị, sửa nội dung hội thoại CSKV và bảng câu mẫu, chọn kiểu bảng
tên / cổng cho địa danh, công tắc âm thanh nền theo địa danh. Mở rộng `GET /api/ban-do-3d/public` theo kiểu THÊM trường (bản trang
trong bộ đệm ngoại tuyến không được vỡ). Phạm vi chốt lại ở đầu phase theo những gì Phase 5-8 thật sự đã dùng.

### Phase 10 - Kiểm thử tổng, đo, tài liệu
Chạy lại toàn bộ phép thử trình duyệt; đo tam giác / lượt vẽ / bộ nhớ ba mức sau khi thêm cột điện, lan can, cáp treo; README,
HUONG_DAN, LICENSES; bảng nghiệm thu cho người dùng thử trên máy thật.

## Việc của người dùng (không chặn Phase 1-5)
1. Vẽ đường / nhà còn thiếu quanh chợ An Hảo và nơi khác trên openstreetmap.org (trình sửa iD) - cần xong TRƯỚC Phase 6.
2. Nên xin ý kiến Công an xã về nhân vật CSKV mang đầy đủ cấp hiệu trước khi gỡ `noindex`.
3. Thử trên điện thoại thật sau Phase 2 (xoay ngang trên iPhone là phần rủi ro nhất).

## Tiến độ

| Phase | Trạng thái | Ghi chú |
|---|---|---|
| 1 | XONG, ĐÃ PHÁT HÀNH 13/10 | Space: `dangGoChu` bỏ qua trước khi chặn phím; wheel chỉ chặn khi đích là `#canh`. Tìm theo từng từ (đã không dấu sẵn từ trước - lỗi thật là dấu cách). Màn tải: `__KICH_THUOC__` (Vite ghi lúc dựng) + bọc `fetch` đếm byte; chờ cả hai mô hình nhân vật rồi mới mở cảnh. Giờ: ba chế độ `thiet-bi` / `tu-troi` / `co-dinh`, `?gio=` ép giờ. Bảng thông tin thu gọn được (nhớ ở máy). Menu có dòng tiêu đề "Chọn phương tiện" - menu thả xuống VỐN đã có từ Phase 7 đợt 1, không tái hiện được dạng nút rời. 114 phép thử đơn vị; `tools/thu/dot2-phase-1.mjs` 24/24, chạy đối chứng trên mã cũ thì đỏ đúng 5 mục. BẪY: cuộn bằng lăn chuột chạy ở khung hình kế - máy không card đồ hoạ phải CHỜ theo kết quả, chờ 300 ms là đỏ giả. |
| 2 | XONG, ĐÃ PHÁT HÀNH 13/10 | ĐO TRƯỚC: 16/18 cỡ màn hình có khối chồng nhau (mọi khối tự `position: absolute` với toạ độ gõ tay). SỬA: mọi thứ nổi nằm trong MỘT cột flex `#lop-giao-dien` (hàng nút -> hàng thông tin 3 cột -> bảng địa danh) nên không thể chồng theo cấu trúc; bốn lớp `cham / gon / thap / xoay` trên `#vung` do `src/loi/bo-cuc.ts` tính (KHÔNG dùng media query bề rộng - khi quay thì bề rộng cửa sổ không còn là bề rộng trò chơi; đơn vị `cqw / cqh`). Tự xoay: điện thoại cầm dọc thì quay `#vung` 90 độ bằng CSS + đổi trục con trỏ (`doiTruc`), hộp thoại mở KHÔNG modal (hộp modal ở lớp trên cùng, không quay theo), bản đồ lớn dùng `offsetX`; Android khoá ngang thật sau lượt chạm đầu; ô tích tắt được, `?xoay=0`. Cần điều khiển: vuốt lên quá 1,45 bán kính rồi nhả = chạy tự động, chạm lại = dừng. Hộp nhân vật phủ kín màn hình, có khung xem trước (camera `setViewOffset` vào giữa khung; màn dọc khung ở TRÊN), kéo để xoay. Ô chọn hiện tên màu. Bảng địa danh mặc định THU GỌN trên màn nhỏ. 118 phép thử đơn vị; `tools/thu/dot2-phase-2.mjs` 75/75; 7 tệp cũ đạt hết. CHƯA đo trên điện thoại thật (đặc biệt iPhone). |
| 3 | XONG, ĐÃ PHÁT HÀNH 13/10 | VA CHẠM: `vat-ly.ts` thêm `themHop` (830 nhà mẫu, theo hộp bao của .glb), `themLuoi` (công trình + nhà OSM = lưới tam giác của chính hình vẽ: đi qua cổng được, tường chặn), `datTru` (bể 48 trụ thân cây quanh người chơi), `datBanKinh` (thân to theo bề ngang xe), `dichChuyen` thả tia tìm mặt trên cùng; `?va=0` tắt. LÁI XE: `loi/lai-xe.ts` mô hình xe đạp động học (ga / phanh / lùi, góc lái đổi dần và nhỏ lại khi nhanh, đứng yên không quay tại chỗ, hai bánh nghiêng vào cua), camera tự về sau xe. BÁNH XE CHÌM - GỐC RỄ: dải đường vẽ nhô 0,35 m còn người chơi đứng trên địa hình. Sửa: `loi/mat-duong.ts` - mỗi đỉnh bám địa hình + 0,15 m, chia mịn theo địa hình, NÂNG ô nào bị đất gồ đâm xuyên (đo thật: tới 39 cm ở bờ kênh trùng đường lưới 30 m); `taoMatDi` tra độ cao của CHÍNH lưới đường cho người chơi / xe / người tự động. Đường tỉnh 16 m (trước 8), có vạch sơn; 35 nghìn tam giác. Nhà: `locNhaChong` bỏ 67/897 căn đè đường hoặc đè nhau; cây không mọc trên đường / trong nhà. BẪY: (1) vật lý kẹp bước ở 1/20 giây trong khi vòng lặp cho tới 0,1 giây -> máy dưới 20 khung/giây đi chậm một nửa; nay chia bước con; (2) phép thử trình duyệt chờ theo đồng hồ thật là sai trên máy không card đồ hoạ - chờ theo `window.__tg`. 135 phép thử đơn vị; `dot2-phase-3.mjs` 14/14 (đối chứng `?va=0` đi xuyên 24 m). |
| 4 | XONG, ĐÃ PHÁT HÀNH 13/10 | ĐẦU NGƯỚC TRỜI / QUAY NGƯỢC / THÂN CONG / TAY RUN - TÁI HIỆN được (`tools/thu/do-tu-the.mjs`: đầu lệch 172-180 độ trên CẢ 7 xe) và GỐC RỄ: bộ trộn hoạt ảnh của three.js chỉ ghi lại một xương khi giá trị hoạt ảnh của nó ĐỔI; hoạt ảnh `ngoi` gần như đứng yên nên phép ngả lưng / ngửa cổ / IK của khung trước còn nguyên và khung sau cộng thêm lên. Sửa ở `the-gioi/mo-hinh.ts`: trả các xương đã chỉnh tay về giá trị hoạt ảnh TRƯỚC khi cập nhật bộ trộn; góc ngả liên tục thay cho nấc 0,1 rad; ngả / khuỷu / gối tính trong hệ ĐÃ NGHIÊNG của xe (vào cua không còn bẻ thân). TRANG PHỤC: mỗi bộ một tập lưới riêng (`BO` trong `loi/nhan-vat-that.ts`): áo thun; áo tay dài + ba lô; áo bà ba rộng + quần ống rộng; ÁO DÀI MỘT LƯỚI liền tà có xẻ hông (bỏ `ta-ao-dai`); Khmer; CSKV (kê-pi, cấp hiệu Đại uý 4 sao 1 vạch, thắt lưng, bảng tên "CSKV" - chỉ nhân vật tự động, `chuanHoa` không nhận). KHUÔN MẶT: mục tiêu hình của MakeHuman (mí lót, sống mũi thấp, gò má, cằm gọn, khoé miệng) + lông mày + lông mi. 3 kiểu tóc mới (tết, bob dài, cắt cao). PHỤ KIỆN: nón lá, mũ lưỡi trai, tai bèo, bảo hiểm (TỰ đội khi lên xe máy / xe đạp điện), khẩu trang, khăn che nắng. 7 hoạt ảnh mới: `chay-bo`, `chup-anh`, `nghiem`, `chao`, `leo-rao`, `tho-doc`, `bay` + đạo cụ `may-anh` (CHƯA nối vào trò chơi - việc của Phase 5 / 6). GÓC NHÌN THỨ NHẤT + BAY: vẫn vẽ nhân vật, thu xương đầu về một điểm - thấy hai tay vung, nắm tay lái, vươn về trước khi bay. BẪY: (1) không `im.pack()` sau khi thu nhỏ ảnh thì lần kết xuất ảnh xem thử nạp lại ảnh gốc từ đĩa, tệp 4,3-4,9 MB thay vì 2,3 MB; (2) `Box3.setFromObject` tính cả lưới đang ẩn - nón lá làm nhân vật lùn đi, đo trên lưới thân; (3) tệp nhân vật mang `?v=` (`PHIEN_BAN_NHAN_VAT`) vì `sw.js` trả bản cũ của `/models/*` trước - đổi tên lưới mà không đổi `v` là áo dài mất thân áo ở lượt mở đầu. CHƯA đo trên điện thoại thật. |
| 5 | CHƯA | |
| 6 | CHƯA - chờ người dùng vẽ OSM | |
| 7 | CHƯA | |
| 8 | CHƯA | |
| 9 | CHƯA | |
| 10 | CHƯA | |
