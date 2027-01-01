# Nhật ký thay đổi

Website: ghi theo đợt thay đổi, mới nhất trên cùng (`.standards/docs/VERSIONING.md` mục 3). Nhật ký kỹ thuật từng phase
(trước 12/11/2026 và về sau) ở `AGENTS_LOG.md`; số phiên bản trong `package.json`.

## 01/01/2027

- Trò chơi, app Android (v0.94.1, chưa phát hành) > **Vào cảnh nhanh hơn và khó bị đứng hơn**: phần dựng cây lúc tải được tính gọn lại.
  Gặp lỗi giữa chừng thì trò chơi chạy tiếp; không chạy tiếp được thì hiện nút "Mở lại", và nếu do máy thiếu bộ nhớ thì lần mở sau dùng đồ họa
  Thấp. Trời bắt đầu mưa không còn dồn việc vào một khung hình.
- Trò chơi, bản đồ nhúng > **Nhẹ hơn nhiều trên điện thoại**: đường, cánh đồng pin mặt trời, cây rải và nhà dân chỉ vẽ phần đang nhìn thấy, thay vì vẽ cả xã
  ở mỗi khung hình. Ở xa, tấm pin bỏ chân cột; vạch sơn và cây rải ẩn theo mức đồ họa.
- Trang giới thiệu > Viết lại lời giới thiệu và phần quyền riêng tư cho gọn, bỏ giá khỏi dữ liệu gửi máy tìm kiếm.
- Trò chơi, app Android > Phần quyền riêng tư viết gọn lại: tiến độ lưu ở đâu, kết nối mạng để làm gì.
- Nội bộ > CI có thêm bản app chơi thử cài là chơi được, và công cụ đo tốc độ trên điện thoại thật.

## 31/12/2026

- App Android (v0.94.0, chưa phát hành) > **Núi Cấm 3D thành ứng dụng cài trên điện thoại**: toàn bộ xã Núi Cấm nằm sẵn trong app nên chơi
  được khi không có mạng. Màn chính có nút Chơi, Cách chơi, Cài đặt; phím Quay lại của máy mở Cài đặt của trò chơi; ảnh và phim chụp
  trong trò chơi lưu thẳng vào thư viện của máy. App không có phòng nhiều người và không gửi dữ liệu người chơi đi đâu.

## 30/12/2026

- Trò chơi > **Sửa chế độ nhiều người và báo lỗi ở địa chỉ mới**: từ khi `nuicam3d.tsudev.com` chuyển hướng sang `nuicam3d.tsumind.com`
  (04/12/2026), máy chủ phòng và API vẫn chỉ nhận yêu cầu từ địa chỉ cũ nên từ chối người chơi ở địa chỉ mới. Nay địa chỉ chính là
  `nuicam3d.tsumind.com`, phòng nhiều người ở `phong-nuicam3d.tsumind.com`; trang mở từ trước ở địa chỉ cũ cần tải lại một lần.
- Trang giới thiệu, trò chơi > **Tên hệ sinh thái nay là TsuMIND**: tiêu đề trang, chân trang, ảnh khi chia sẻ liên kết và thư báo lỗ hổng
  bảo mật đều trỏ về `tsumind.com`.
- Studio > biểu đồ An ninh không còn bỏ sót sự kiện vừa ghi trong giây đầu của mỗi khung 5 phút.
- Nội bộ > mã gói app Android đổi thành `com.tsumind.nuicam3d` (chưa phát hành bản nào nên không ảnh hưởng ai); cổng DAST chặn quét
  production ở cả hai tên miền.

## 01/12/2026

- Trò chơi (v0.92.0) > **Đi cáp treo Núi Cấm**: ga, trụ và cabin của tuyến cáp treo giờ là mô hình dựng theo video thật (cabin ba
  màu xanh lá / đỏ / vàng treo dưới cáp, trụ một ống thuôn có cụm puly, nhà ga có sàn lên cabin ngang sàn cabin). Tới gần ga,
  giữa phía trên hiện nút "Đi cáp treo?": hộp thoại nói rõ cabin chỉ để ngắm cảnh - lên cabin là khoá điều khiển, nhân vật không
  tự di chuyển, tới ga đích mới bước ra - rồi chọn vé Một chiều / Khứ hồi ở ga chân núi (Ga Lâm Viên) hoặc Cáp treo xuống núi ở
  ga trên núi (Ga Ông Bướm); vé khứ hồi giữ lại lượt về. Giá và ngày áp dụng lấy từ trang Giá dịch vụ của studio, kèm dòng "Giá
  niêm yết tham khảo tại ngày ..." - trò chơi không thu tiền. Trong cabin có thanh tiến độ và thời gian còn lại của chuyến.
- Nội bộ (v0.93.0) > **Đo và giữ độ mượt theo THỜI GIAN TỪNG KHUNG**: trước đây trò chơi chỉ nhìn số khung/giây trung bình mỗi
  giây - cách đó bỏ sót đúng thứ tay người chơi cảm thấy, vì một khung dài lẫn trong ba mươi khung nhanh vẫn ra số đẹp. Nay có bộ
  đo thời gian từng khung (p95 / p99) và bộ hạ / nâng độ phân giải chạy theo ngân sách thời gian khung của đúng hạng máy, cộng bộ
  giữ nhịp khung mới: nhịp cũ trừ cứng 1,5 ms nên trên máy có nhịp vẽ dao động thì cứ vài giây lại bỏ khung - nhịp mới đo nhịp
  màn hình thật nên vẽ đủ khung mà vẫn không vượt mức đã khóa. Trong bộ cài native bật được texture nén (giảm bộ nhớ đồ họa, nạp
  nhanh hơn trên điện thoại) và mô hình 3D đọc thẳng từ gói mã hóa trong máy; bản web KHÔNG đổi gì, lại bớt được một bộ giải mã
  ảnh mà trước đây tải về nhưng không bao giờ dùng tới.

## 30/11/2026

- Nội bộ (v0.91.0) > **Tài nguyên trong bộ cài được mã hóa**: mô hình 3D và dữ liệu địa hình trong tệp cài không còn nằm rõ -
  chúng được gộp vào một gói mã hóa, chỉ giải mã trong lõi của ứng dụng khi cần dùng, và nếu gói bị sửa một byte thì ứng dụng từ
  chối phục vụ thay vì nạp dữ liệu lạ. Đã kiểm trên tệp cài thật: không còn tệp mô hình nào đọc được bằng cách giải nén.
- Nội bộ (v0.90.0) > **Vỏ ứng dụng cài được (Android trước)**: dựng vỏ Tauri 2 dùng chung cho Android / Windows / iOS / macOS và
  đã ra được tệp cài Android thử nghiệm đầu tiên trên máy dựng - đúng tên ứng dụng, chỉ xin duy nhất quyền truy cập mạng, có kiểm
  thiết bị trước khi vào game (máy thiếu WebGL2 hoặc WebView quá cũ thì báo rõ cách cập nhật thay vì để trắng màn). Chưa phát hành
  cho người chơi.
- Nội bộ (v0.89.0) > **Lớp nền tảng cho bộ cài native**: tách một lớp trung gian để trò chơi không cần biết nó đang chạy trong
  trình duyệt hay trong ứng dụng cài trên máy (nguồn tài nguyên, lưu trữ, mạng, chứng thực thiết bị, cập nhật), kèm bảng hạng máy
  làm MỘT nguồn cho ngưỡng thiết bị tối thiểu công bố và chỉ tiêu khung hình từng hạng. Người chơi web chưa thấy gì đổi - gói
  khởi động vẫn 223 kB trong hạn 300 kB và không chứa một byte nào của phần native.
- Studio (v0.88.0) > **Nhập số chính xác kiểu AutoCAD và chia đều tuyến**: đang vẽ mà gõ một con số là mở ngay ô nhập cạnh con
  trỏ - gõ `35` để đi 35 m theo hướng con trỏ, `35<120` để đi 35 m theo góc 120 độ, `1200,-350` để nhảy tới toạ độ, `@30,-10` để
  dịch tương đối; Enter đặt điểm và ô vẫn mở cho đoạn tiếp theo, Esc đóng ô mà không huỷ hình đang vẽ. Bảng Đường và Hạ tầng có
  thêm "Chia đều" - chia tuyến thành N đoạn bằng nhau hoặc mỗi d mét, chèn điểm chia mà giữ nguyên hình, để đặt cột đèn / cây /
  biển đúng khoảng cách.
- Studio (v0.87.0) > **Thả nước theo mực và so sánh hai phiên bản**: bảng Địa hình có thêm "Thả nước theo mực" - đặt độ sâu
  rồi bấm một lần là nước tự lan ra khắp vùng thấp hơn mực đó theo đúng địa hình, đảo nhô lên thành lỗ của vùng, nước chảy tới biên
  bản đồ thì báo để hạ độ sâu chứ không tạo hồ nửa vời. Bảng Phiên bản cho tích HAI bản bất kỳ để so trực tiếp (trước đây chỉ so
  được với bản nháp hoặc bản đang dùng), luôn đọc theo thứ tự thời gian cũ - mới, và mở được từng đối tượng để xem giá trị TRƯỚC /
  SAU của đúng những trường đã đổi.
- Studio (v0.86.0) > **Nhập bản vẽ CAD đầy đủ hơn**: tệp DXF từ AutoCAD nay đọc thêm mặt 3DFACE (mái / sàn, mang theo cao độ) và
  INSERT - tức là các cụm "block" lặp lại như cột đèn, trụ, ghế đá được bung ra thành từng đối tượng đúng vị trí, tỉ lệ và góc
  xoay thay vì bị bỏ qua. Bảng Nhập có thêm lựa chọn "Nhà (cao = cao độ của mặt 3DFACE)" nên nhập mái nhà từ bản vẽ ra đúng chiều
  cao thật, không còn mặc định 6 m. Chữ hướng dẫn ghi rõ thực thể đọc được và cách đưa bản vẽ DWG / SketchUp về định dạng nhập được.
- Nội bộ (v0.85.0) > **Kế hoạch bộ cài native**: chốt công nghệ và lộ trình đưa trò chơi thành ứng dụng cài được (Android trước,
  rồi Windows, rồi iOS / macOS), kèm chỉ tiêu đo được về tốc độ và bảo mật của từng giai đoạn. Chưa có gì đổi với người chơi.
## 24/11/2026

- Nội bộ (v0.84.0) > **Mô hình Công viên nước Thanh Long**: dựng xong mười mô hình 3D theo hai video tham khảo - tháp trượt thép
  18 m có mái nón, ống trượt xoắn, máng phao bốn làn, máng rơi, núi đá nhân tạo có hang và khe thác, cụm nhà chơi trẻ em có thùng
  đổ nước, tường bao cột đá bazan, dù, ghế tắm nắng và phao bơi. Mô hình mới chỉ nằm trong kho tài nguyên (thêm 126 kB), chưa
  xuất hiện trong trò chơi - đợt sau mới ghép vào khu, kèm sóng hồ, thác và vòi phun nhạc nước.

## 23/11/2026

- Máy chủ (v0.83.0) > **Chặn máy quét lỗ hổng**: những đường mà trò chơi không bao giờ có (`/wp-login.php`, `/api/admin`, đường
  đuôi `.php`...) nay là BẪY - phần mềm nào gọi tới là bị tạm dừng truy cập một giờ ngay từ lượt đầu, trong khi trang vẫn trả lời
  đúng như một đường không tồn tại. Người chơi thật không bao giờ đi vào các đường đó nên không ai bị chặn oan; thiết bị bị chặn
  vẫn thấy mã thiết bị và giờ tự mở lại như trước.
- Nội bộ (v0.83.0) > cổng phát hành thêm bước **chuỗi cung ứng**: khóa quét bí mật phải đúng mã băm đã ghim, kiểm lỗ hổng của thư
  viện, và kèm bản kê thành phần (SBOM) vào mỗi bản phát hành.

## 21/11/2026

- Trò chơi (v0.80.0) > **Kết cấu dựng từ studio**: nền móng + sàn, cầu thang và thảm cỏ rải mà biên tập viên vẽ trong World
  Editor nay hiện ngay trong trò chơi, đúng như bản xem trước của studio. Sàn nền móng là mặt đi THẬT (đứng, đi, đỗ xe trên sàn
  được); mỗi bậc thang, chiếu nghỉ, thanh lan can và cột chống dưới gầm sàn đều có va chạm, nên bạn ĐI BỘ lên thang được và không
  đi xuyên lan can hay cột. Thảm cỏ lắc ngọn theo gió và thời tiết như lúa và tán cây, không mọc đè lên nền, thang, lòng đường,
  nhà hay mô hình đã đặt, và tránh các vách quá dốc.

## 17/11/2026

- Trò chơi (v0.75.0) > **Nhiều người chơi**: người khác di chuyển mượt và đúng chỗ hơn - vị trí gửi bằng gói nhị phân gọn tới 20
  lần / giây khi có người ở gần, mọi máy cùng theo một đồng hồ chung và vẽ người khác trễ 100 ms để không giật. Người đang đứng yên
  hiện ngay khi bạn vào khu vực. Xe của người khác bật đèn cos / pha, sáng đèn hậu khi phanh, và bạn nghe tiếng còi của họ khi ở
  gần. Chấm **Mạng** trên HUD đo độ trễ liên tục. Người ở xa vẫn thấy nhau nhưng cập nhật thưa hơn để tiết kiệm.

## 16/11/2026

- Trò chơi (v0.74.0) > **Nhân vật**: thẻ Cơ bản có thanh **Khoảng cách hai chân** - mặc định đứng khép gọn hơn trước, kéo về
  hết là hai mắt cá vừa chạm (không bao giờ chồng nhau), áp cho cả lúc đứng, đi và chạy. Ô "Áo" / "Quần" có thêm **Không áo
  ngoài** / **Không quần ngoài**: lộ lớp nội y nền màu trung tính (nam quần đùi bó; nữ áo ngực ngắn + quần bikini) - trang phục
  mặc định không đổi. Có thể tự khai **tuổi, "Bạn là"** (khách du lịch, khách hành hương, người dân địa phương, học sinh - sinh
  viên...) và **quê quán** (để trống nếu không muốn). Nút mới **Người chơi** mở bảng "Người đang chơi" cùng khu vực: tên, giới
  tính, tuổi, loại hình, quê quán, khoảng cách và nút **Bay tới**; không hiện IP hay mã thiết bị.
- Trò chơi (v0.73.0) > **NPC câu hỏi**: người có câu hỏi mang dấu "?" vàng nhún nhẹ trên đầu, thấy từ xa 40 m. Tới gần chỉ hiện
  gợi ý - muốn trò chuyện thì bấm / chạm vào chính người đó hoặc bấm phím E; hộp hội thoại mở giữa màn và không chồng lên hộp
  khác. Khung tên vàng của mọi NPC (cả cảnh sát khu vực) có thêm đuôi bong bóng chat ở góc dưới trái.
- Máy chủ (v0.81.2): sửa lỗi bản v0.72.0 không đăng ký được lịch chạy thứ hai (gói miễn phí chỉ cho 5 lịch / tài khoản) làm sao lưu hằng
  ngày tạm ngừng. Nay dùng chung một lịch: niêm phong kiểm toán, theo dõi sẵn sàng và sao lưu chạy mỗi 30 phút xen kẽ với việc dọn dẹp.
- Studio (v0.72.0) > **An ninh**: bấm một cột biểu đồ để lọc nhật ký đúng mốc đó; nút "Chi tiết" ở từng dòng sự kiện / kiểm
  toán mở toàn bộ nội dung; "Tải PNG" lưu ảnh biểu đồ; "Tải CSV" (nhật ký an ninh, kiểm toán) hỏi xác nhận trước vì có dữ liệu cá
  nhân. Kiểm toán lọc được theo ngày và tìm chữ. **Nhật ký kiểm toán được niêm phong** mỗi 15 phút bằng chuỗi băm + bản sao không
  sửa được - nút "Xác minh toàn vẹn" phát hiện dòng bị sửa / xóa; máy chủ tự xác minh mỗi đêm. Trang mới **Sẵn sàng**: tỷ lệ chạy
  được của trang, API và phòng chơi (24 giờ / 7 / 30 ngày), báo đỏ + Telegram khi hỏng hai lần liền. **Sao lưu** có mã băm và nút
  "Kiểm" (diễn tập khôi phục). Thêm sổ tay ứng phó sự cố và hướng dẫn an ninh cho người vận hành.
- Studio (v0.71.0) > **An ninh**: cảnh báo vượt ngưỡng nay lưu lại và giữ tới khi có người xác nhận - banner đỏ, thông báo nổi,
  số trên thẻ "An ninh" và "(n) An ninh" ở tiêu đề tab, âm báo tùy chọn (tắt sẵn). Ngưỡng thêm mức "Thông tin", cửa sổ đếm theo
  phút, thời gian chờ giữa hai lần báo (mặc định 15 phút, báo sớm khi tăng từ 50 %), bật / tắt gửi Telegram. Báo thêm khi có
  đăng nhập studio từ quốc gia mới và khi có thay đổi nhạy cảm (ngưỡng, vai trò, chặn quốc gia / vĩnh viễn).
- **Chặn IP / quốc gia** làm lại: tìm, lọc theo loại + trạng thái, sắp xếp, 25 dòng / trang, cột số lượt bị từ chối; chọn nhiều
  để hủy chặn (bắt buộc ghi lý do), gia hạn nhanh. Form chặn kiểm ngay khi gõ, nút hạn nhanh 1 giờ / 24 giờ / 7 ngày / 30 ngày /
  vĩnh viễn, mẫu lý do (Tấn công / Gian lận / Spam / Khác), ước tính số thiết bị bị ảnh hưởng. Không chặn được IP của chính mình,
  mạng nội bộ hay mục trong **danh sách cho phép** mới; chặn mạng rộng, cả quốc gia hoặc vĩnh viễn cần xác nhận lần hai và phiên
  đăng nhập trong 5 phút. Lệnh chặn có hiệu lực trong khoảng 5 giây.

## 14/11/2026

- Studio (v0.69.0) > World Editor > Đối tượng > **Dựng mô hình**: trình dựng mô hình 3D ngay trong studio. Thêm hộp, trụ, nón,
  cầu, đa giác đùn hoặc một mẫu thư viện; bấm một mặt rồi kéo để đẩy / kéo (mặt đối diện đứng yên, bắt lưới 5 cm - 1 m); đặt
  khối thành "Khoét" hoặc "Giao" để đục lỗ / giữ phần chung; sơn vật liệu (màu, độ nhám, kim loại, độ cũ với vết mài mòn, phát
  sáng; tám vật liệu mẫu); dây LED nhiều màu (sáng đều, nhấp nháy, chạy đuổi, cầu vồng) vẽ bằng cách bấm lên bề mặt; nhóm / tách,
  nhân bản, hoàn tác. Lưu vào thư viện theo thư mục (Nhà, Hạ tầng, Trang trí, Tiện ích, Đèn / LED) - mô hình được tối ưu (3 mức
  chi tiết, nén) và hiện ngay trong "Đặt mô hình 3D"; hoặc tải tệp .glb về máy. Quản trị: **Đổi kiểu dáng** một mẫu thư viện mở
  lại đúng các khối đã dựng, lưu thành phiên bản mới - mọi bản đã đặt dùng phiên bản đó.

## 13/11/2026

- Studio (v0.67.0) > bảng địa danh "KDL Lâm Viên Núi Cấm": khối **Bố cục mẫu: Công viên nước**. Một lượt bấm đổi tên địa danh thành
  "Công viên nước Thanh Long" và đưa vào bản nháp bố cục mặt bằng theo video khảo sát: quảng trường cổng, nhà vé, bãi xe có mái pin
  mặt trời, nhà xe máy, lối đi, nhà hàng, nhà thay đồ, hồ tạo sóng hình quạt + bãi cát + tòa nhà tạo sóng 5 tầng, khu trẻ em, bể bơi,
  khu trượt, quảng trường nhạc nước và chỗ dành cho núi đá + thác; san nền cả khu; nhà cũ trong khu chỉ bị ẩn (dữ liệu gốc giữ
  nguyên). Hoàn tác được, áp lại không nhân đôi, gửi duyệt / xuất bản như mọi thay đổi. Kéo ghim địa danh không còn làm mất ảnh, nhãn,
  thuộc tính. Trò chơi: đổi tên vẫn giữ cổng chào và điểm xuất phát.
- Studio (v0.66.0) > World Editor > Đối tượng > Kết cấu: **Cầu thang**, **Nền móng**, **Rải cỏ**. Cầu thang vẽ theo tuyến gấp khúc,
  mỗi đoạn có cao bậc, sâu bậc, chiếu nghỉ và chênh cao riêng: dốc thoải tự ra bậc dài thưa, dốc đứng ra bậc ngắn dày, báo khi cuối
  thang lệch địa hình; bốn vật liệu (đá, bê tông, gạch, gỗ), lan can hai bên tùy chọn. Nền móng: đa giác với tường gạch, đá hộc lớn,
  bê tông hoặc cột chống (bê tông, gỗ, thép, thân cây) - nhập số cột hoặc kéo thanh độ thưa; sàn phẳng tự đặt trên điểm đất cao
  nhất, móng cao dần về phía đất thấp; sàn gạch men, xi măng, bê tông, gỗ ván có khe chỉnh được, cát, đất. Cọ rải thảm cỏ (cỏ thấp,
  cỏ lẫn hoa dại, cỏ cao) chỉnh bán kính và mật độ, bám mặt đất, tự né nhà, đường, mặt bằng, nền móng, cầu thang và chân mô hình; tô
  lại chỗ cũ không dày thêm. Trò chơi hiển thị ở bản kế tiếp (ST5g).
- Studio (v0.65.0) > World Editor > Đối tượng > **Mặt bằng** và **Vạch kẻ**: vẽ mặt bằng bãi xe, sân, lối đi với tám vật liệu
  (nhựa, bê tông, gạch, đá, đất, cát, sỏi, cỏ nhân tạo), bó vỉa, độ dốc thoát nước và cao độ cố định; kẻ vạch trên mặt đường /
  bãi xe: nét liền / đứt / đôi, cung, vòng tròn, chữ nhật, dãy ô đỗ xe 90 / 60 / 45 độ, ô xe lăn, làn xe buýt, bảy kiểu mũi tên,
  vạch người đi bộ, chữ STOP / BUS, vạch dừng, đảo giao thông sơn kẻ. Điểm vẽ bắt vào mép đường, nhà, mặt bằng và vạch đã có; xem
  trước hình vạch theo con trỏ; chọn, sửa, xóa, hoàn tác như đối tượng khác. Trò chơi hiển thị ở bản kế tiếp (ST4g).
- Studio (v0.64.0) > Nội dung trò chơi > **NPC**, **Câu hỏi**, **Văn bản luật**, **Chờ duyệt & xuất bản**: soạn NPC (tên, vai,
  tạo hình nhân vật, văn bản luật trích dẫn) với trình soạn cây hội thoại (câu nói, câu hỏi, rẽ nhánh; báo ngay nút mồ côi, lựa
  chọn trỏ hỏng, vòng lặp không lối ra) và nút "Chơi thử NPC" mở đúng hộp hội thoại của trò chơi. Ngân hàng câu hỏi lưu trên máy
  chủ (nhập / xuất CSV), thư viện văn bản luật do người thẩm định pháp lý quản lý. Mọi nội dung qua quy trình: gửi duyệt, người
  khác duyệt, nội dung gắn luật phải thẩm định, văn bản hết hiệu lực chặn xuất bản; xuất bản / gỡ ghi ngay vào gói nội dung (giữ
  phần Tài sản & Nhiệm vụ). Sửa NPC đang chạy tạo bản nháp mới, người chơi vẫn thấy bản cũ tới khi xuất bản lại. World Editor:
  ghim tím cho NPC, kéo để dời, xoay theo bước 15 độ, chơi thử ngay trên bản đồ; "Đặt trong World Editor" từ trang NPC.
- Studio (v0.63.0) > Nội dung > **Tài sản & Nhiệm vụ**: quản lý vật phẩm đặt trong thế giới (mô tả, ảnh, mô hình 3D, đặt
  cố định hoặc rơi ngẫu nhiên trong một vùng - đổi chỗ mỗi ngày, ẩn / hiện, lịch bật / tắt), sản phẩm và dịch vụ địa phương
  (OCOP theo số sao, đặc sản, thủ công, dịch vụ du lịch; giá lấy từ trang Giá dịch vụ) và nhiệm vụ gồm nhiều bước (tới điểm,
  nói chuyện với NPC, trả lời câu hỏi, nhặt vật phẩm, chụp ảnh tại điểm) với phần thưởng là điểm thưởng, điểm kinh nghiệm và
  danh hiệu sẵn có. Thẻ **Xuất bản** cho xem trước thay đổi, chặn khi nhiệm vụ trỏ vật phẩm đang ẩn, rồi ghi tất cả vào gói nội
  dung của trò chơi (đáp án câu hỏi chỉ máy chủ giữ). Danh mục mới "Loại sản phẩm địa phương" và "Loại hình người chơi".
- Studio (v0.62.0) > Nội dung > **Giá dịch vụ**: danh sách dịch vụ (cáp treo lên núi Một chiều / Khứ hồi, cáp treo xuống núi,
  vé Công viên nước Thanh Long và mục quản trị tự thêm) với giá đang áp dụng, ngày áp dụng, lần đổi giá sắp tới. Mỗi lần đặt
  giá ghi kèm ngày áp dụng và ghi chú thời điểm (dòng chữ hiện cùng nút chọn trong trò chơi, xem trước ngay khi gõ); lịch sử giá
  không bị sửa, giá ngày tương lai hủy được trước ngày đó. Thẻ **Nhân sự dịch vụ**: số thợ điện, thợ nước, kỹ thuật viên, công
  nhân, kỹ sư điện, xe CSGT, xe Công an xã cho đội dịch vụ trong trò chơi. Trò chơi đọc giá đang áp dụng qua tuyến công khai
  (cập nhật sau tối đa 5 phút).
- Studio (v0.61.0) > Nội dung > **Lược đồ & Danh mục**: quản trị tự thêm / sửa / sắp xếp / ẩn các mục chọn (vd thêm loại địa
  danh "Trụ sở hành chính") và thiết kế form nhập liệu cho từng loại nội dung - thêm trường, kéo thả đổi thứ tự / nhóm, xem
  trước form ngay khi sửa. Mỗi lần xuất bản có phiên bản, xem trước ảnh hưởng tới dữ liệu đang có trước khi áp dụng, và hoàn
  tác được; trường trò chơi đang dùng được bảo vệ khỏi đổi tên / đổi kiểu. Form Địa danh, Cơ quan đơn vị (trang quản trị và
  World Editor) nay sinh theo lược đồ này; sửa ở trang quản trị không còn làm mất ảnh / nhãn / thuộc tính thêm của địa danh.
- Bảo mật tầng biên (v0.59.0): trình duyệt luôn dùng HTTPS cho trò chơi và studio (HSTS 2 năm, sẵn sàng danh sách preload),
  trang tắt hẳn quyền camera, micro, vị trí, cảm biến, USB / Bluetooth... (chỉ giữ toàn màn hình và giữ màn sáng), tài nguyên
  của trò chơi không nhúng được vào trang web khác. Có kênh báo cáo lỗ hổng chuẩn tại `/.well-known/security.txt`.
- Studio > An ninh > **Báo cáo CSP**: trình duyệt của người chơi (một phần lượt tải) và của studio gửi về các lần chính sách
  nội dung chặn mã lạ, cùng các chỗ cần dọn trước khi bật Trusted Types; gom theo kiểu, không lưu IP.

## 12/11/2026

- Đường dẫn an toàn hơn: "Chép liên kết vị trí" tạo liên kết có mã ngẫu nhiên và chữ ký của máy chủ (không làm giả được),
  hiệu lực 7 ngày, quản trị thu hồi được ở studio > An ninh > Liên kết ký; người mở liên kết đứng đúng chỗ đó và vào cùng
  phòng chơi nhiều người ở đó. Dữ liệu thế giới / địa danh của trò chơi chỉ trả cho trang trò chơi đang mở (chữ ký 10 phút gắn
  mã thiết bị), yêu cầu giả mạo lặp lại bị chặn theo bậc như trên.
- Chống lạm dụng máy chủ: mỗi thiết bị có một mã thiết bị (#XXXX-XXXX, hiện trên thủy vân). Thiết bị gửi quá nhiều yêu cầu
  (mặc định 300 yêu cầu hoặc 30 lượt tải trang mỗi phút) bị tạm chặn theo bậc 15 phút, 1 giờ, 7 ngày, 30 ngày, kèm trang báo
  chặn ghi rõ mã và giờ mở lại. Quản trị xem danh sách chặn, chỉnh ngưỡng và mở chặn (bắt buộc ghi lý do) ở studio > An ninh.
  Trang giới thiệu có mục giải thích mã thiết bị và cách khiếu nại khi bị chặn nhầm.
- Ảnh chia sẻ và biểu tượng trang mang tên mới "Núi Cấm 3D".
- Trò chơi đổi tên thành **Núi Cấm 3D**: địa chỉ mới https://nuicam3d.tsudev.com (studio: studio-nuicam3d.tsudev.com).
  Địa chỉ cũ tự chuyển hướng; cài đặt và tiến độ trên máy người chơi được giữ nguyên.
- Studio bỏ mục "Chia sẻ bản đồ" (mã nhúng cho web khác) và bỏ bộ thư viện nhúng dành cho bên ngoài - bản đồ chỉ dùng trong hệ
  thống của trò chơi.
- Bản đồ nhúng chỉ còn dùng được trong studio của trò chơi: không website bên ngoài nào được nhúng bản đồ hay gọi dữ liệu
  ranh giới nữa.
- Kết thúc giai đoạn chạy song song: trò chơi và studio chỉ nhận địa chỉ tsudev; địa chỉ cũ vẫn tự chuyển hướng.
- Máy chủ của trò chơi (trang, dữ liệu, phòng chơi nhiều người, studio) chuyển sang hạ tầng tsudev. Người chơi cần đăng
  nhập lại một lần; phòng chơi đang mở lúc chuyển bị đóng. Địa chỉ cũ tự chuyển hướng về địa chỉ mới.
- Nhận diện tsudev: tiêu đề trang, thẻ chia sẻ, canonical, bộ biểu tượng và ảnh chia sẻ mới; chân trang tsudev ở trang
  giới thiệu. Lời "liên hệ" trong trang Riêng tư và màn bị chặn nay trỏ tsudev.com.
- Tên miền `ban-do-3d.tsudev.com` (trò chơi) và `studio-ban-do-3d.tsudev.com` (studio) chạy song song tên miền cũ trong lúc
  chuyển; mọi tên miền gom về một tệp cấu hình, có cổng kiểm chặn dấu vết hệ thống cũ.
- Trò chơi trở thành sản phẩm của hệ sinh thái [tsudev](https://tsudev.com): repo đổi tên thành
  `TsuGameLabs/tsudev-ban-do-3d`, áp bộ quy ước tsudev v3.5.0 (cổng kiểm quy ước, hook quét bí mật trước commit, CI).
- Studio dựng sông, kênh, vùng ruộng, ổ voi, biển báo bằng chính bộ dựng của trò chơi; đặt mô hình chồng lên nhau.
