# Kế hoạch đợt 9 - yêu cầu người dùng 19/10/2026 GỘP với phần còn lại của đợt 8

Nguồn: (1) yêu cầu người dùng 19/10/2026 (chép gọn ở mục 1, mã Z); (2) phần CHƯA làm của `KE_HOACH_DOT_8.md` (P6-P13, mã Y - đọc
mục 1 + mục 3 của tệp đó khi phase trỏ tới). Đợt 8 P1-P5 đã xong, không làm lại.
Ủy quyền như đợt 8: agent tự làm hết, tự commit / merge / phát hành (Pages + Worker + D1 + phòng).

## 0. Cách làm việc (người dùng chốt 19/10)
- MỖI PHASE MỘT PHIÊN. Cuối phase: `npm run kiem-tra-phat-hanh` xanh + bài thử `tools/thu/dot9-<phase>.mjs` -> commit -> merge
  `main` -> phát hành -> ghi mục 4 -> `./agents.sh log` -> tắt Monitor / tiến trình nền (`fuser -k 3010/tcp`, Chromium) -> unlock ->
  PHIẾU BÀN GIAO trỏ phase kế -> ĐÓNG PHIÊN.
- Đầu phiên: `AGENTS_KICKOFF.md` mục 2; đọc tệp này mục 0-3 + đúng phase; phase nào trỏ "đợt 8 Pn" thì đọc dòng đó ở `KE_HOACH_DOT_8.md`.
- 0 ĐỒNG: chỉ dịch vụ miễn phí (Cloudflare Workers / D1 / Pages / Durable Objects / R2 hạn mức miễn phí). Không thư viện trả phí.
- Logic mới: hàm THUẦN `src/loi/` + vitest. Gói khởi động trò chơi 278 / 300 kB gzip (sau đợt 8 P4) -> mọi phần mới nặng `import()` trễ.
- KHÔNG sửa `src/` / `public/` khi bài thử trình duyệt đang chạy (19/10 làm hỏng giả một lượt). Máy thử SwiftShader rất chậm khi có
  shader phủ màn hình (vòm trời): bài thử chờ theo `__tg` với mốc ngắn, chụp ảnh `timeout: 180000`.

## 1. Yêu cầu người dùng 19/10 (mã Z)

| Mã | Yêu cầu |
|---|---|
| Z1 | Studio `/studio`: thêm / sửa / xoá CẦU (sắt, bê tông), CỐNG, BỜ ĐẤT, ĐƯỜNG RUỘNG / lối lên xuống ruộng, RÃNH, MƯƠNG. |
| Z2 | Studio: thêm / sửa / xoá hư hỏng mặt đường - ổ gà, ổ voi, sụt lún, sạt lở (trò chơi vẽ + xe xóc / chậm qua). |
| Z3 | Nhấp đúp / chạm hai lần vào đường line của tuyến -> vào "Sửa hình dạng". |
| Z4 | Mặt cắt ngang: thêm kiểu DẢI BỒN HOA chạy suốt tuyến (ngăn hai làn xe máy một chiều hai bên) - đối chiếu Y20 (dải phân cách 4 kiểu). |
| Z5 | Shift + bấm tuyến kế = chọn thêm; lệnh GỘP hai tuyến liền kề (cách nhau tới ~3 m) theo định dạng tuyến chọn ĐẦU; Ctrl + bấm tuyến đang chọn = bỏ chọn. |
| Z6 | "Mặt đường" thêm: Đường đất cứng, Đất sét, Đất lầy, Cát, Bê tông đúc (khe nhựa ngang mỗi ~10 m; rộng >= 10 m thêm khe dọc giữa), Bê tông (không khe), Đang thi công (chọn mặt nền đang làm: nhựa / bê tông / đá dăm... + biển cảnh báo thi công) và các loại phổ biến khác (đá dăm, cấp phối, gạch...). |
| Z7 | "Loại đường": thêm Cao tốc, Hương lộ; đổi "Đường huyện / xã" -> "Đường xã"; BỎ "Đường đất" (dữ liệu cũ TỰ CHUYỂN thành Đường xã + Đường đất cứng, liệt kê ở bảng "Vấn đề" để rà - người dùng chốt). |
| Z8 | Studio chế độ 3D: bay tới vị trí cần sửa, sửa hình dạng đường / mô hình và nối chúng với nhau ngay trong 3D. |
| Z9 | Studio phân biệt trạng thái bằng MÀU + ĐỘ MỜ: nháp chưa gửi / đã gửi duyệt / đã xuất bản (hiện tại xuất bản xong vẫn y như nháp). |
| Z10 | Ruộng lúa: vùng ruộng KHÔNG có cây / mô hình khác; trong ruộng có MỰC NƯỚC. |
| Z11 | Studio: đặt / thay cột điện, cột đèn HÀNG LOẠT dọc tuyến (chọn kiểu, khoảng cách, bên); đặt biển báo / biển tốc độ. |
| Z12 | Giới hạn tốc độ TỐI ĐA / TỐI THIỂU theo tuyến (studio, có biểu tượng biển) -> trò chơi: đồng hồ tốc độ hiện biển giới hạn của tuyến đang chạy; nhắc vi phạm dùng giới hạn này. |
| Z13 | Rà sâu lỗi trò chơi: xuyên vật thể / tường, NPC chìm dưới đất / công trình, CẦU THANG (rơi, đứng, vướng chân), nhân vật / xe giật lùi / đơ / kẹt, xuyên mô hình đặt từ studio - sửa tận gốc. |
| Z14 | Bỏ màu VIỀN TRÁI ở mọi modal / popup (hội thoại CSKV, tên địa danh / trụ sở, ...). |
| Z15 | Tên địa danh tại chỗ: chữ nổi rõ trên MỌI nền (trời, vách núi, mặt đất); hiệu ứng xuất hiện TỪ TÂM KÉO RA hai bên. |
| Z16 | Dòng "35 khung/giây · 641.665 tam giác · cao 11 m" tái cấu trúc cho hợp trò chơi; BỘ BIỂU TƯỢNG mới (chân phanh, chân ga, đèn cos / pha / tắt, ... mọi nút) có hoạt ảnh khi chạm đúng hành động; cấu hình nút cảm ứng: chỉnh khoảng cách / kích thước kéo của biểu tượng KHOÁ CHẠY. |
| Z17 | Nút "Thoát trò chơi" chuyển vào modal Cài đặt, căn phải cùng hàng nút "Đóng". |
| Z18 | Cài đặt: công tắc bật / tắt tên địa danh TRÊN KHÔNG; đồ hoạ "Thấp" thì tự tắt. |
| Z19 | Chọn phương tiện: xe tới -> nhân vật BƯỚC TỚI, mở cửa / leo lên -> camera xoay TỪ TỪ ra sau xe (hết "biến" lên xe, giật màn hình). |
| Z20 | Đi NHỜ xe người chơi khác: tới gần có nút "Xin đi cùng"; Cài đặt có công tắc "Cho người khác tự lên xe"; tắt thì chủ xe thấy "<tên> xin đi cùng" + Chấp nhận / Từ chối. |
| Z21 | Tên người chơi LUÔN trên đầu, bám theo động tác / khoảng cách. |
| Z22 | Câu chào hiện LÂU hơn; thẻ "Câu chào" có THANH KÉO thời gian hiện từ mặc định tới tối đa 10 giây. |
| Z23 | "Bay tự do" CHẬM hơn, đồng bộ với tốc độ chung. |
| Z24 | Xe tông thùng rác / vật nhỏ -> văng hoặc vỡ theo tốc độ; tông cột đèn / cột mốc đủ mạnh -> CONG theo lực; xe cán / đi sát rác -> rác xê dịch / bay; sau một lúc NPC công nhân (xe + người) tới DỰNG LẠI. ĐỒNG BỘ qua phòng chơi cho mọi người (người dùng chốt). |
| Z25 | Vi phạm thêm: chạy SAI LÀN, LẤN LÀN, VƯỢT ẨU. |
| Z26 | Tối ưu tải + mọi thiết bị: TỰ TẢI NGẦM toàn bộ tài nguyên vào bộ nhớ thiết bị không hiện hộp thoại - CHỈ khi Wi-Fi / mạng không đo lưu lượng, 4G / Tiết kiệm dữ liệu thì chỉ tải phần đang cần (người dùng chốt); tự áp cấu hình theo thiết bị; điện thoại tự xoay ngang: lần chạm đầu vào TOÀN MÀN HÌNH + KHOÁ NGANG (Android), iPhone giữ xoay bằng CSS (người dùng chốt); hết chớp / nhấp nháy lúc chuyển. |
| Z27 | Thêm nhiều xe NPC + hành vi tự nhiên (đậu đỗ, kiểm tra lốp, vào quán nước / quán ăn); loại xe theo loại đường (tỉnh lộ có ô tô, hẻm / đường nhỏ chỉ xe máy / xe đạp); xe mới: xe tải, xe ben, máy cày (ruộng), máy ủi (đường đang thi công), máy xúc, cần cẩu (kênh); kích thước / ngoại hình mọi xe như thật. |
| Z28 | Đèn đường: ánh sáng toả tự nhiên - hết vệt chia đôi mặt đường nhựa thành "hai màu". |
| Z29 | Động tác tự nhiên có CHUYỂN TIẾP (vd "Ngắm sao": chống tay, hạ eo, duỗi chân rồi mới nằm ngửa); làm lại Múa võ, Nhảy hiện đại... |
| Z30 | Góc thứ nhất khi lái: mắt ĐÚNG vị trí mắt (thấy từ cùi chỏ tới bàn tay, hiện chỉ thấy từ ngực); chuyển thứ ba -> thứ nhất: camera bay XUYÊN qua đầu, đầu không biến mất trước khi tới. |
| Z31 | Rà chính tả toàn bộ: "Uỷ" -> "Ủy" (Ủy ban nhân dân...) và lỗi khác. |
| Z32 | Màn tải: thanh tiến độ có ÁNH SÁNG QUÉT liên tục; HÌNH NỀN = ảnh kết xuất từ chính trò chơi (vài cảnh đẹp, WebP ~60 kB, xoay vòng - người dùng chốt). |
| Z33 | "Tham quan tự động": nút "Dừng tham quan" LUÔN hiện ngoài (kể cả chế độ gom nút ≡). |
| Z34 | "BẢN THỬ KỸ THUẬT" chuyển xuống GIỮA DƯỚI, ngay dưới đồng hồ tốc độ. |
| Z35 | Chế độ gom nút ≡: mở ≡ bên này thì ≡ bên kia tự thu; bản đồ nhỏ lên sát góc trên phải, ≡ phải nằm BÊN TRÁI bản đồ nhỏ. |
| Z36 | Hộp "Xem chi tiết" có màu nền như các hộp khác. |
| Z37 | Rà toàn bộ studio (`studio3d.xanuicam.vn`): giao diện / modal / nút / màu - vd `#noi-dung` các hộp "Câu nói của Cảnh sát khu vực", "Bảng câu mẫu (chat nhanh)" sai cỡ, màu thiếu chuyên nghiệp. |

## 2. Gốc rễ / bẫy đã biết (bổ sung dần)

| # | Nội dung |
|---|---|
| G1 | `anhSangLuc().huong` là hướng NGUỒN SÁNG (đêm = trăng, y luôn > 0) - dùng cho sao thì sao không bao giờ hiện. Bầu trời dùng `huongMatTroiThat` (`loi/bau-troi.ts`, đợt 8 P5). |
| G2 | Đèn đường chia đôi mặt đường (Z28): nghi do SpotLight thật (2-4 đèn gần) + vùng sáng giả theo `tamVungSang` lệch tim đường - kiểm ở `the-gioi/ha-tang.ts` (`datThat`, `tamThat`). |
| G3 | Góc thứ nhất khi lái thấy từ ngực (Z30): `matNguoiLai` lùi mắt 0,2 m sau đầu + `tranTrong - 0,14` (đợt 8 P3) kẹp mắt thấp ở ô tô - đo lại theo xương `head` thật. |

## 3. Các phase (thứ tự người dùng chốt: trò chơi trước, rồi studio, rồi tài nguyên lớn)

| Phase | Việc | Ghi chú kỹ thuật |
|---|---|---|
| Q1 | GIAO DIỆN TRÒ CHƠI C: Z14, Z15, Z16, Z17, Z18, Z22, Z31, Z32, Z33, Z34, Z35, Z36. | Bộ biểu tượng SVG một tệp sprite (`public/bieu-tuong.svg`, `<use>`), hoạt ảnh CSS theo `data-viec`; HUD mới nạp trễ; tên địa danh: chữ trắng viền tối + quầng (đọc được mọi nền), `clip-path: inset(0 50%)` -> `inset(0)`; ảnh nền màn tải chụp bằng Playwright từ game (`tools/thu/chup-nen.mjs`) + cwebp. |
| Q2 | CAMERA + NHÂN VẬT: Z19, Z21, Z23, Z29, Z30. | Hoạt cảnh lên xe: tái dùng `goi-xe.ts` (đi tới cửa) + hoạt ảnh `mo-cua` / `leo-len` mới (Blender) + `xoayMo`-kiểu quay vòng camera ra sau; chuyển góc nhìn: nội suy camera xuyên đầu, `anDau` chỉ bật khi camera đã vào trong hộp đầu. |
| Q3 | RÀ LỖI VẬT LÝ (Z13 + phần còn của Y18): bot tự đi khắp bản đồ (`tools/thu/rong-bien.mjs`) ghi chỗ kẹt / chìm / xuyên / giật -> sửa; cầu thang (bậc <= 0,2 m: `autostep` Rapier, dốc tối đa); mô hình studio có va chạm đúng. | Rapier `KinematicCharacterController.enableAutostep`, `snapToGround`; NPC: bám mặt trên cùng (`matDuoi`) thay cho `caoTai`. |
| Q4 | THIẾT BỊ + TẢI (Z26): service worker tải ngầm theo `navigator.connection` (`saveData`, `type`, `effectiveType`), không hộp thoại; toàn màn hình + `screen.orientation.lock('landscape')` ở lần chạm đầu (Android), iPhone giữ CSS; chống nhấp nháy (đặt lớp `xoay` TRƯỚC khi vẽ khung đầu, `color-scheme`, nền canvas); tự chọn mức đồ hoạ theo GPU (`WEBGL_debug_renderer_info`) + đo FPS 5 giây đầu. | Đối chiếu đợt 4 E3 (gói offline đang có ở thẻ "Dữ liệu và riêng tư"). Thử trên bản xem trước Pages (CSP). |
| Q5 | NHIỀU NGƯỜI (đợt 8 P6 - Y16) + Z20 + giao thức đồ vật bị tông của Z24. | Worker `phong` (DO) thêm tin `xin-di`, `tra-loi-di`, `do-vat`; deploy phòng TRƯỚC Pages. |
| Q6 | VA CHẠM PHÁ HUỶ + VI PHẠM: Z24 (thùng rác văng / vỡ, cột cong, rác bay, NPC công nhân dựng lại, đồng bộ qua Q5) + Z25 + Z12 phía trò chơi (biển giới hạn trên đồng hồ; vi phạm dùng giới hạn của tuyến). | Thân động Rapier tạm thời cho vật văng (bể dựng sẵn); cột cong = xoay quanh chân theo xung lực, tất định để đồng bộ. |
| Q7 | XE + GIAO THÔNG NPC: Z27 (Blender: xe tải, xe ben, máy cày, máy ủi, máy xúc, cần cẩu; luật loại xe theo loại đường; đậu đỗ, kiểm tra lốp, vào quán) + Z28. | Ngân sách tam giác mỗi xe <= 2.000; xe công trình chỉ ở vùng gắn nhãn (ruộng, đường thi công, kênh). |
| Q8 | ĐƠN VỊ + CỔNG = đợt 8 P7 (Y8, Y21 gán địa danh). | R2 bucket miễn phí. |
| Q9 | STUDIO NỀN TẢNG = đợt 8 P8 + Z9 (màu / mờ theo trạng thái nháp - gửi duyệt - xuất bản) + Z37 (rà giao diện studio) + Z8 (chế độ 3D: bay tới, sửa đường / mô hình trong 3D). | Hệ thiết kế studio chung với trò chơi (token màu). |
| Q10 | STUDIO ĐƯỜNG A = đợt 8 P11 (Y20, Y21, Y13 gạch vỉa hè) + Z3, Z4, Z5, Z6, Z7 (+ chuyển dữ liệu cũ), Z11, Z12 phía studio. | Thêm loại thao tác WorldPatch -> deploy Worker TRƯỚC Pages. Bê tông đúc: khe co giãn vẽ trong shader mặt đường theo quãng dọc tuyến. |
| Q11 | STUDIO ĐƯỜNG B + HẠ TẦNG NƯỚC: Z1 (cầu sắt / bê tông tham số, cống, bờ đất, đường ruộng, rãnh, mương), Z2 (ổ gà, ổ voi, sụt lún, sạt lở - khoét lưới mặt đường + va chạm), Z10 (ruộng lúa không cây / mô hình + mực nước). | Cầu tự đặt khi đường cắt sông / mương (gặp Y13 của đợt 8 P12). |
| Q12 | THƯ VIỆN TÀI NGUYÊN = đợt 8 P9 (Y9, Y12 thẻ phân loại, Y13 lớp dữ liệu). | |
| Q13 | CÔNG TRÌNH THAM SỐ + CẦU THANG = đợt 8 P10. | Cầu thang đi được kiểm lại bằng bot Q3. |
| Q14 | ĐỊA HÌNH + MẪU KIẾN TRÚC = đợt 8 P12. | |
| Q15 | HOÀN THIỆN = đợt 8 P13 + đo 60 FPS máy trung bình, Lighthouse trang giới thiệu >= 85, tài liệu biên tập viên `docs/HUONG_DAN_STUDIO_DOT_9.md`, đóng đợt. | |

## 4. Tiến độ

| Phase | Trạng thái | Ghi chú |
|---|---|---|
| Kế hoạch | XONG 19/10 | Tệp này. Người dùng chốt: gộp thành đợt 9; tải ngầm chỉ Wi-Fi / không đo lưu lượng; toàn màn hình + khoá ngang (Android); nền màn tải = ảnh kết xuất từ game; đồ vật bị tông ĐỒNG BỘ qua phòng; "Đường đất" cũ tự chuyển. |
| Q1 | XONG 19/10 | main b0c9093; phong 4dfe9c59 (b <= 1099), api 6069ead2, Pages ba70ac39, studio 460a90a2. Z14 bỏ viền trái (hội thoại + nhãn 3D); Z15 tên địa danh viền tối tám hướng + quầng, mở từ tâm (`.mo-ten` tự gỡ 0,9 giây); Z16 HUD hai ô (FPS đèn màu, độ cao), bộ biểu tượng `giao-dien/bieu-tuong.ts` (SVG NỘI TUYẾN - `<use>` không cho CSS chọn phần trong để hoạt ảnh), dấu khoá chạy chỉnh khoảng cách / cỡ (`ban-do-3d.khoa-chay`); Z17 Thoát trong Cài đặt; Z18 `tamNhanTrenKhong`; Z22 mã bong bóng = giây * 100 + kiểu * 10 + màu; Z31 505 chỗ bỏ dấu kiểu mới (Ủy, hủy, khóa, tọa...) - D1 chưa đổi (dữ liệu biên tập viên); Z32 4 ảnh nền `src/anh/nen-tai/` (`tools/thu/chup-nen.mjs`, WebP mã hoá trong trình duyệt); Z33-Z36. Thử: `tools/thu/dot9-q1.mjs` 25/25. BẪY: luật ẩn ≡ có 3 id - luật hiện lại phải thêm `:not(#id)` mới thắng; cảnh núi / chùa bị cây che khi chụp nền - chọn chỗ thoáng, camera cao. |
| Q2 | XONG 19/10 | Z19 pha `len` ở `loi/goi-xe.ts` (`phaLen`: quay mặt vào xe -> bước / vắt chân tới chỗ ngồi đo từ mốc `yen`, hông hạ dần về mặt yên) + camera quay dần ra sau xe (`xoayLen`) + chuyển cảnh mượt lúc đổi sang lái; Z21 bảng tên bám xương đầu (`viTriDau`, không cấp phát) + to dần theo khoảng cách (`loi/nhan-ten.ts`); Z23 bay 12 / 36 m/giây (trước 45 / 160); Z29 hoạt ảnh `ngam-sao-vao` / `thien-vao` TUA theo pha (`capNhat(..., phaClip)`), thân dời theo hình học chân (`datThanChuyen`: xổm -> ngồi -> ngả quanh hông), thôi = đứng dậy tua ngược (chưa đi được); Múa võ (6 giây liên hoàn: đấm, đá, chém, ôm quyền) + Nhảy hiện đại (4 đoạn) làm lại, Blender BÁM CHÂN xuống đất (khóa `_dat` dời xương chậu); Z30 / G3 mắt người lái theo xương đầu trong hệ xe (lọc lò xo, `matTheoDau`), đầu chỉ thu khi camera đã vào < 0,3 m (`nenAnDau`). Thử: `tools/thu/dot9-q2.mjs` 16/16. BẪY: bộ xuất glTF NLA ghi translation cho MỌI xương ở mọi clip - dời xương chậu trong một clip không ảnh hưởng clip khác. |
| Q3 | XONG 19/10 | Rà bằng Rapier trong Node (dữ liệu thật) + bot `tools/thu/rong-bien.mjs` (12 điểm đường x đi bộ / ô tô / xe máy: kẹt, chìm, giật lùi, rung + đi bộ từ chân cầu thang vào sân mọi công trình). GỐC RỄ tìm ra: (1) mặt đứng bậc cổng quay pháp tuyến VÀO công trình - `FIX_INTERNAL_EDGES` coi lưới có hướng nên đi bộ kẹt lơ lửng ở bậc 3-4 (chỉ chạy mới lên) -> đảo chiều; (2) bó vỉa MỘT bên đường ngược hướng (1.845 / 3.700 mặt) - 20 / 40 chỗ không bước lên hè được -> 40 / 40; (3) cầu thang trên sườn tính số bậc theo một điểm nên lơ lửng (chùa trên núi sân cao 6-14 m) -> bậc chạy tới khi chạm đất thật, dốc hơn (<= 0,19 m) khi đất đổ nhanh, thành hai bên xuống tới đất, bỏ dốc xe khi chênh > 2,5 m; (4) mô hình THÊM từ studio không có va chạm -> lưới tam giác của chính hình (`the-gioi/va-cham.ts`); (5) NPC đặt chân ở mặt đường / địa hình nên chìm ở bậc / sân -> bám mặt trên cùng của Rapier (`loi/bam-mat.ts`, bước lên <= 0,45 m, rơi mượt). Bot: 0 kẹt / chìm / giật lùi / rung trên đường. BẪY: lưới Rapier có `FIX_INTERNAL_EDGES` là CÓ HƯỚNG - mọi mặt đứng phải quay về phía người đi tới; chân cầu thang chùa Vạn Linh nằm ngoài ranh xã (dịch tới bị kẹp). |
| Q4 | XONG 19/10 | `loi/thiet-bi.ts`: `nenTaiNgam` (Wi-Fi / mạng dây tải; 4G, Tiết kiệm dữ liệu, tắt công tắc: không; không khai loại mạng: máy tính tải, điện thoại không) -> tải ngầm MỌI gói offline 20 giây sau khi vào, không hộp thoại, dừng ngay khi đổi mạng (công tắc ở thẻ Dữ liệu); `nenToanManHinh` -> lượt chạm đầu trên Android luôn vào toàn màn hình + khóa ngang (trước: chỉ khi cầm dọc), iPhone giữ CSS; `mucTheoGpu` (tên GPU qua ngữ cảnh WebGL tạm, trả lại ngay) + `mucSauDoDau` (bỏ 2 giây đầu, đo 5 giây: < 22 hạ một bậc, < 12 về Thấp); chống chớp: `color-scheme: dark`, nền canvas, vẽ lại ngay sau `setSize`, đổi bố cục theo `(orientation: portrait)`. Thử trên bản xem trước Pages: `tools/thu/dot9-q4.mjs` 8/8 (80 tệp tải ngầm). BẪY: `addInitScript` nhận CHUỖI - hàm bao đóng mất biến ngoài. |
| Q5 | XONG 19/10 | phong a2e33cc4 (deploy TRƯỚC Pages). Y16: `loi/npc-tat-dinh.ts` - người tự động theo LỊCH TẤT ĐỊNH (lượt 24 giây, điểm đi chọn bằng băm (hạt giống, lượt) trong bộ điểm dò TĨNH - `tiaTuongTinh` bỏ bể trụ thân cây) + ĐỒNG HỒ CHUNG (`chao-mung.tg`, `lechDongHo`); phản ứng với người chơi chỉ quay mặt + hoạt ảnh rồi rảo bước về lịch; NPC có tên quay sang người ĐẾN SAU (`nguoiDuocNhin`), hội thoại đang mở không đóng. Z20: `loi/di-cung.ts` + tin `xin-di` / `tra-loi-di` (phòng chỉ chuyển tới đúng người), công tắc "Cho người khác tự lên xe", lời xin Chấp nhận / Từ chối (tự từ chối sau 20 giây), khách ngồi ghế khách (`pt = cung-<chủ>`, mọi máy vẽ đúng), E xuống. Z24 (giao thức): tin `do-vat` phát cả phòng (`guiDoVat` / `nghe.doVat`) cho Q6. LỖI CŨ tìm ra: đổi phương tiện mà đứng yên không gửi tin; người đứng yên quá 20 giây biến mất khỏi máy khác (nhịp gửi theo `dt` bị kẹp ở máy chậm) -> gửi khi đổi `pt` + nhịp sống 5 giây theo GIỜ THẬT. Thử: `tools/thu/dot9-q5.mjs` 9/9 hai người chơi thật trên bản xem trước. BẪY: trang đồ họa Vừa trên SwiftShader quá chậm để mở hai trang cùng lúc. |
| Q6 | XONG 19/10 | Z24: `loi/pha-huy.ts` (thùng rác xê dịch < 2,5 / văng / vỡ > 11 m/giây theo quỹ đạo tất định; cột đèn / cột điện cong > 6 m/giây, đèn tắt; tổ công nhân sau 75 giây chạy xe tới, xuống dựng lại rồi đi) + `the-gioi/pha-huy.ts` NẠP TRỄ; vật đổ tắt khỏi lưới vật cản (`LuoiVatCan.tat`); đồng bộ qua tin `do-vat`; rác bị xe hất bay. Z25: `vi-pham.ts` thêm sai làn, lấn làn, vượt ẩu (vượt khi có xe ngược chiều 50 m / quá tốc độ), chạy chậm hơn tối thiểu. Z12 (trò chơi): `tocMin` trong gói thế giới, đồng hồ LUÔN hiện biển tối đa + biển tối thiểu xanh. LỖI GỐC tìm ra: bể trụ thân cây / cột / thùng khởi tạo `NaN` nên CHƯA BAO GIỜ có va chạm Rapier (người đi xuyên cây) -> sửa; tia "mũi xe không lấn tường" bỏ qua trụ ven đường (`tiaTuong(.., boVen)`). Thử: `tools/thu/dot9-q6.mjs` 7/7, bot `rong-bien` lại sạch. BẪY: gói khởi động 293 / 300 kB - phase sau phải dồn module sang `import()` trễ. |
| Q7 | XONG 19/10 | Z27: 6 xe chỉ có ở giao thông tự động (`tools/blender/xe.py`: xe tải 980, xe ben 1.348, máy cày tay kéo rơ-moóc 920, máy ủi 206, máy xúc 204, xe cẩu 1.388 tam giác; `CHI_XE=...` dựng riêng) + `loaiXeTheoDuong` (đường lớn: xe tải / xe ben / xe cẩu; đường ruộng - xét bằng `laRuong` như lớp lúa: máy cày là chính, ít máy xúc / ủi; đường mặt "thi-cong": máy công trình); máy công trình < 20 km/h; ô tô / xe tải mỗi 400 m 10% TẤP LỀ KIỂM TRA LỐP 18 giây (người lái đứng cạnh bánh trước). Z28 / G2 - GỐC RỄ "đèn chia đôi mặt đường": vùng sáng giả là ĐĨA PHẲNG ở độ cao tâm đèn, mặt đường dốc dọc tuyến nên nửa đĩa chìm dưới mặt đường -> vệt sáng cắt thẳng ngang đường. Nay đĩa ôm mặt đất (6 vòng x 32 nan, một lưới gộp, 64 đèn GẦN nhất) + độ lệch decal 0,8 m trong shader; đèn thật dịu hơn (24 cd), mép nón mềm. Thử: `tools/thu/dot9-q7.mjs` 3/3. BẪY: gói khởi động 294 / 300 kB. |
| Q8 | XONG 19/10 | Y8: migration `0010_cong_don_vi` (`ten_cong`, `logo`); R2 `ban-do-3d-tep` + `workers/api/src/tep.ts` (POST `/api/studio/tep` base64 -> kiểm BYTE ĐẦU PNG / JPEG / WebP, <= 300 kB, khóa `logo/<sha256>.<đuôi>`; GET `/api/tep/<khóa>` cache 1 năm) + tuyến Pages / studio chỉ đúng dạng khóa; studio `#don-vi` "Tên trên cổng" + tải logo (thu về WebP <= 512 px trong trình duyệt); trò chơi IN tên + logo lên tấm biển TRỐNG có sẵn của mô hình (`loi/bien-cong.ts` `MAT_BIEN`, lớp `the-gioi/bien-cong.ts` nạp trễ 2,5 giây), kiểu biển theo loại công trình (cơ quan đỏ / vàng, trường xanh, công an xanh lá, y tế trắng / đỏ, hoặc bỏ). Bảng tên dưới đất của cơ quan KHÔNG có khuôn viên: cắm ở mép đường gần nhất (bản cũ cách cột mốc 3 m - kẹt trong tường nhà). Y21 (phần gán địa danh): studio khuôn viên "Gán địa danh cho công trình" + chữ riêng + kiểu biển (op `cong-trinh` thêm `diaDanh`, `tenCong`, `kieuBien`). BẪY: gói khởi động 295 / 300 kB. |
