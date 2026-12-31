# Quyết định đã chốt

Nguồn yêu cầu: `20261011-ke-hoach-ban-do-3d-game-nui-cam.md` (ở repo `xanuicam/ubnd`, gốc repo, không commit). Mục nào ghi
**[CẦN CHỐT]** trong tài liệu đó đã được người quản lý dự án trả lời ngày 12/10/2026 như dưới đây. Đổi một quyết định =
sửa dòng tương ứng ở đây kèm ngày, đừng sửa im lặng trong mã.

| Mục | Câu hỏi | Chốt 12/10/2026 |
|---|---|---|
| 4.3 | Vị trí đặt trang | Webapp ĐỘC LẬP, repo riêng, tên miền `3d.xanuicam.vn` (quyết định Q7 của đợt 12/10 ở repo ubnd). |
| 3.1 | Ranh giới xã | Dùng TẠM OpenStreetMap (relation 14719015), KHÔNG công bố (chữ trên nhãn đổi 13/10 - xem bảng đợt 2). Thay bằng tệp chính thức của UBND xã/Sở khi có (nguyên tắc N6). |
| 5.4 | Phong cách nhân vật | **Chân thực** (làm một phong cách trước). Mô hình do đội dựng mô hình giao; trong lúc chờ dùng nhân vật tạm dựng bằng khối. |
| 7.2 | Nước sâu | **Bơi được** (cần hoạt ảnh bơi + lớp mặt nước - Giai đoạn 1-2). |
| 2.2 | Cáp treo | CHƯA làm - chưa có dữ liệu tuyến. |
| 5.3 | Bộ trang phục | Làm 4 bộ trước: du khách hiện đại, trekking, áo bà ba, áo dài. Trang phục dân tộc CHỜ người am hiểu tư vấn. |
| 6.3 | Danh sách cây | Theo gợi ý: xoài, thốt nốt, tre, dừa, cây rừng núi, cây bụi, cỏ. |
| 9.1 | Menu quản trị | `quantri./cms/map-3d` (làm ở repo ubnd, Giai đoạn 2). |
| 11.1 | Pháp lý bản đồ | CHỈ công bố sau khi người có thẩm quyền duyệt bản đồ. Tới lúc đó mọi trang mang `noindex` + `robots.txt` chặn. |
| 3.5 | Flycam | CHỈ dùng khi đã có phép bay. Giai đoạn 0-2 không dùng dữ liệu flycam. |

## Quyết định đợt 2 ngày 13/10/2026 (người quản lý dự án chốt qua hỏi đáp)

| Mục | Chốt 13/10/2026 | Ghi chú |
|---|---|---|
| 3.1 (ĐỔI CHỮ) | Nhãn trên trang: "BẢN THỬ KỸ THUẬT (đang phát triển)"; mọi chỗ hiện "ranh giới chưa duyệt" thành "Vị trí địa lý đang được xây dựng và phát triển". | Chỉ đổi CHỮ hiển thị. Dữ liệu ranh giới vẫn là bản tạm từ OpenStreetMap. |
| 11.1 (GIỮ) | `noindex` + `robots.txt` + `X-Robots-Tag` VẪN GIỮ tới khi bản đồ được duyệt công bố. | Đổi nhãn không phải là gỡ `noindex`. |
| 2.2 (ĐẢO) | Cáp treo: LÀM, theo dữ liệu OpenStreetMap (way 1189688529, 2 ga, 13 trụ). | |
| Nhiều người chơi | Thấy nhau + thấy tên; trao đổi bằng CÂU MẪU + cử chỉ, KHÔNG có chữ tự gõ. Vượt hạn mức miễn phí thì tự lui về chơi một mình. | 0 đồng tuyệt đối. |
| Tên hiển thị | Tự gõ, có bộ lọc ở cả trình duyệt lẫn máy chủ phòng chơi. | |
| Đường / nhà còn thiếu | Người dùng tự vẽ trên OpenStreetMap; agent chạy lại script. KHÔNG vẽ lại từ Google Maps. | |
| Cảnh sát khu vực | Đồng phục Công an nhân dân đầy đủ: cấp hiệu Đại úy (4 sao), bảng tên "CSKV". | Nên xin ý kiến Công an xã trước khi gỡ `noindex`. |
| Âm thanh | Còi, pô, tiếng thở tổng hợp bằng Web Audio; chợ, chuông mõ, nhạc nền là bản ghi CC0. | |
| Giờ trong ngày | Mặc định THEO GIỜ THIẾT BỊ; kéo thanh thì giờ đứng yên; "Thời gian tự trôi" vẫn giữ. | Đèn bật từ 18:00. |
| Phát hành | Sau mỗi phase; người dùng uỷ quyền agent tự commit / push / merge / phát hành cả đợt. | |

## Quyết định kỹ thuật của Dev (mục 4.1 cho phép, có giải trình)

- **three.js 0.170 + Rapier 0.14 (WASM) + TypeScript + Vite**, không React Three Fiber: vòng lặp game tự quản dễ đo và dễ
  tối ưu hơn; HUD là HTML/CSS phủ lên canvas đúng như tài liệu đề xuất.
- **Một nguồn chuyển toạ độ** `tools/geo/reproject.mjs` (WGS84 -> UTM 48N -> cảnh), đúng mục 3.2.
- **Lõi thuần** (`src/loi/`: lưới độ cao, ranh giới, vật lý) không phụ thuộc three.js/DOM để test được trong Node trên chính
  dữ liệu thật của xã.

## Quyết định đợt 3 ngày 14/10/2026 (người quản lý dự án chốt qua hỏi đáp)

Bảng đầy đủ và kế hoạch 17 phase: `KE_HOACH_NANG_CAP_14_10_DOT_3.md`.

| Mục | Chốt 14/10/2026 | Ghi chú |
|---|---|---|
| Phím nằm trườn | C | Không dùng Ctrl: Ctrl+W đóng thẻ trình duyệt, trang không chặn được. |
| Xe dáng VinFast | Dáng giống, KHÔNG logo, KHÔNG tên hãng / tên mẫu | Nhãn hiệu đã đăng ký; trang của UBND gắn logo dễ bị hiểu là quảng cáo / tài trợ. |
| Nguồn mô hình | CC0 (Poly Haven, Quaternius, Kenney, ambientCG) + Blender | Đảo một phần mục 5.4 đợt 1 ("do đội dựng mô hình giao"): agent được dùng CC0. Ghi nguồn ở `LICENSES.md`. |
| Nội thất, cầu thang | Trụ sở UBND xã trước, đánh giá rồi mới nhân rộng | |
| Camera chạm vách | Trượt sát nhân vật, vẫn xoay 360 độ | Không dừng xoay ở vách. |
| Toàn màn hình iPhone | Chỉ được qua "Thêm vào Màn hình chính" (manifest `display: fullscreen`) | Giới hạn của Safari, không phải của trang. |

## Quyết định đợt 4 ngày 15/10/2026 (người quản lý dự án chốt qua hỏi đáp)

Bảng đầy đủ (Q1-Q14), kiến trúc đích và 38 phase: `KE_HOACH_TONG_THE_DOT_4.md` mục 2-4. Tóm tắt:

| Mục | Chốt 15/10/2026 |
|---|---|
| Máy chủ trò chơi | Cloudflare Workers + D1 + R2 trong repo này; TÁCH khỏi backend ubnd (không dùng Supabase thứ hai). |
| Studio (World Editor + nội dung + giám sát) | Tên miền con riêng (đề xuất `studio3d.xanuicam.vn`) sau Cloudflare Access + vai trò trong app. |
| Chống sao chép | ~~Mức cân bằng (15/10)~~ -> 23/10: MẠNH CÓ CÔNG TẮC - chặn chuột phải / bôi đen / phím lưu-xem nguồn-in mọi trang, DevTools -> màn đen + ghi log, thuỷ vân + mã truy vết; quản trị bật/tắt từng lớp ở studio (`KE_HOACH_BAO_MAT_GIAM_SAT_STUDIO_23_10.md` mục 2). |
| Engine (16/10) | GIỮ three.js; tái cấu trúc tài nguyên (Meshopt, KTX2, manifest có hash, AssetManager đếm tham chiếu) ở đợt R. Không đổi sang Babylon.js / PlayCanvas. |
| Thứ tự | A lối chơi -> R tài nguyên -> B nhân vật v2 -> C tách máy chủ -> D editor/NPC/vi phạm -> E tài khoản/điểm/offline -> F chụp/quay -> G bảo mật/giám sát/đóng gói. |
| Đăng nhập | Google trước; Zalo + Facebook khi có khoá. Khách luôn chơi được. |
| Trích luật | Bắt buộc duyệt bởi vai trò "Thẩm định pháp lý" trước khi xuất bản. |
| Giám sát | IP lưu ~~30~~ 90 ngày (23/10) rồi băm; mã thiết bị ngẫu nhiên + tên tự đặt; tự tạm khoá theo ngưỡng; có kháng nghị + Chính sách riêng tư. |
| Dữ liệu cms/map-3d | Chép một lần sang D1 rồi cắt khỏi ubnd. |
| Điểm thưởng | Chỉ vật phẩm trong game, không quà thật. |
| Phát hành | PWA trước; APK + Tauri tải thẳng ở cuối; không lên cửa hàng ứng dụng. |
| Lưu cục bộ | Kho trình duyệt + thư mục thật (File System Access) khi trình duyệt hỗ trợ. |
| Nhân vật v2 | Blender tự động + CC0 (MPFB2); người dùng duyệt ảnh từng vòng. |
| Tên trò chơi | 23/10: "Núi Cấm 3D" ở mọi trang (studio: "Núi Cấm 3D Studio"); favicon = ảnh vệ tinh trong ranh giới xã trên ô bo góc nền xanh đậm; ảnh xem trước 1200x630 Be Vietnam Pro Black + khối "3D" (`KE_HOACH_TRAI_NGHIEM_U_23_10.md` mục 2). |
| Đổi góc nhìn / bật bay | 23/10: GIỮ HƯỚNG CAMERA - nhân vật xoay người mượt theo hướng camera; bay tự do có hoạt cảnh lắp chong chóng (bỏ qua được); trên xe phải chuyển Đi bộ trước. Màn tải LUÔN có thuỷ vân + thông tin thiết bị (không IP). |
| Giao diện studio | 26/10: SÁNG tươi mặc định + nút Tối; design tokens chung studio / quản trị / trang giới thiệu; bộ con trỏ chuột SVG riêng cho `3d.` + `studio3d.` (`KE_HOACH_NANG_CAP_26_10.md` mục 2). |
| URL studio | 26/10: history routing tiếng Việt không dấu (`/an-ninh/su-kien`, `/nguoi-choi`...), `/#the` cũ tự chuyển, đường lạ 404, noindex. |
| Bấm để đi | 26/10: CHỈ ở Góc nhìn thứ nhất; đi bộ tìm đường A* vòng vật cản, đang bay thì bay thẳng giữ độ cao; lái xe không áp dụng; kéo giữ vẫn xoay camera. |
| Phạm vi CAD editor | 26/10: khối tham số + đẩy / kéo mặt + nhập số chính xác cho đối tượng tạo trong studio; `.glb` nhập chỉ biến đổi cả khối. |
| An ninh thời gian thực | 26/10: WebSocket ngủ đông qua Durable Object (workers/phong), lùi về hỏi 15 s; biểu đồ uPlot; bật Telegram, 2 lớp qua Access, xuất PNG / CSV, ước tính ảnh hưởng. |
| Rà soát R1 | 27/10: chèn T1 (tách `src/studio/main.ts`) + T2 (tách `src/main.ts`, sửa localhost ở CSP production) trước X1; ND1 + ND2 Content Studio (luật / câu hỏi / NPC lên D1, trích luật khi nhắc vi phạm) sau AN4 trước G4; N1 tách N1a (công cụ build) / N1b (three + Rapier không-compat) giữ cuối. `docs/BAO_CAO_RA_SOAT_26_10.md`. |
| Gói khởi động sau T2 | 27/10: CHẤP NHẬN 184 kB gzip làm MỐC MỚI (179 trước T2, trần 300). +5 kB là chi phí cố hữu của getter `nc` (plugin `thu-gon-nc` đã kéo từ 191). KHÔNG gộp module lại vào main lúc build (production chạy mã khác dev), KHÔNG nạp trễ hộp Nhân vật (đổi trải nghiệm + phép thử). Từ X1: module mới nặng thì `import()` trễ; không truy cập `nc` động. |
| Bảo vệ API studio (AN1) | 27/10: CSRF = HMAC phiên Access (`iat`) qua header `X-Studio-Csrf` + Origin đúng studio cho MỌI tuyến ghi; trần 60 đọc / 10 ghi mỗi phút theo email + IP CHỈ cho nhóm An ninh (trần chung 120 ghi / phút giữ - World Editor cần); vai trò An ninh tách Xem / Chặn / Đổi ngưỡng; kiểm toán chỉ thêm, giữ 365 ngày. |
| Kế hoạch 11/11 | 11/11: `docs/ke-hoach/KE_HOACH_NANG_CAP_11_11.md` mục 5 là THỨ TỰ CHUNG duy nhất; hàng đợi cũ gộp vào (AN2-4 = SEC2-4, ND1+2 = ST6, E3 vào ST2, E7 = ST11). |
| Repo GitHub | 11/11: chuyển `xanuicam/ban-do-3d` sang Org `TsuGameLabs`, giữ Private (phase GH1, cần `tsudev-tsudev` chấp nhận lời mời Org trước). |
| Mã thiết bị + chặn | 11/11: mã LAI do Worker tính (HMAC tín hiệu phần cứng chung trình duyệt + tiền tố IP), chặn leo thang theo mã 15 phút -> 1 giờ -> 7 ngày -> 30 ngày (quản trị mở); theo IP chỉ khi > 10x ngưỡng (CGNAT). Thông báo quyền riêng tư NĐ 13/2023. |
| URL ký | 11/11: ký HMAC + hạn cho link mời / chia sẻ, API động + gói thế giới, thao tác quản trị; tài nguyên tĩnh mã băm giữ công khai (không đốt hạn mức Function), chống hotlink bằng WAF. |
| Quản trị tài nguyên / nhiệm vụ | 11/11: đặt trong studio3d (sau Access), không mở trên 3d. |
| Cấu hình trường | 11/11: trình dựng FORM ĐẦY ĐỦ (cả trường lõi + bố cục), lược đồ có phiên bản, đổi trường lõi qua xem trước di trú + chặn khi trò chơi còn đọc. |
| Bấm để đi | 11/11: ĐẢO quyết định H3 - chỉ Góc nhìn thứ BA (phase CAM1). ĐÃ LÀM 12/11 (`bamDiDuoc` trong `tro-choi/bang-dia-danh.ts`, cổng hủy trong `vong-lap.ts`, con trỏ "đi tới" đi theo). Lý do đảo: ở ngôi thứ nhất người chơi không thấy chân mình nên bấm xuống đất là đoán mò; ở ngôi thứ ba thấy rõ chỗ sẽ tới. |
| Tiết kiệm pin | 11/11: Wake Lock khi tải; rảnh 15 phút phủ tối + giảm khung; 30 phút dừng vẽ + nhả Wake Lock (trình duyệt không đổi được độ sáng / khoá máy). |
| Làm song song (K1) | 11/11: khoá làn TOÀN CỤC = nhánh `khoa/<làn>` trên origin (commit mồ côi, push không force = nguyên tử); làn `tro-choi` / `studio` / `api` / `phong` / `tai-nguyen` / `tai-lieu` / `tep-*`; production CHỈ deploy từ `origin/main` sau merge (`./agents.sh phat-hanh`); phase chéo làn tách phần studio / trò chơi (`g`) / mô hình (`m`). Người dùng uỷ quyền agent tự merge PR. |

## Quyết định ngày 31/12/2026 - app Android (chủ dự án uỷ quyền agent chọn phương án)

| Mục | Chốt 31/12/2026 |
|---|---|
| Phát hành (THAY dòng "PWA trước; APK + Tauri" và phần TWA của phiếu HD-TZZDR) | Giai đoạn đầu CHỈ có app Android `com.tsumind.nuicam3d` ở `app/`: vỏ Flutter dùng khung chung `tsumind_game_kit` (cổng cập nhật ký, kiểm chứng chỉ, màn Cài đặt / Giới thiệu), trò chơi là bản web đóng sẵn trong APK, chạy trong WebView gốc. |
| Vì sao không TWA | TWA là trình duyệt mở trang web thật, nên trái yêu cầu bỏ chơi trên website, cần mạng, và không đặt được cổng cập nhật bắt buộc trước trò chơi. |
| Vì sao không viết lại (Godot / Flame) | Lõi 3D, địa hình và studio đã chạy; viết lại là nhiều tháng cho cùng một kết quả. Điều kiện xét lại: đo trên điện thoại thật không đạt mức của phiếu HD-TZZDR mục 2.3. |
| Dữ liệu trong app | `app/du-lieu/` là bản chụp dữ liệu công khai đã xuất bản từ Studio (`tools/dong-goi/chup-du-lieu-app.mjs`). Sửa thế giới ở Studio thì chụp lại và phát hành bản app mới. |
| Studio | GIỮ là trang web sau Cloudflare Access: công cụ của người quản trị, luôn đúng bản mới, không phải cài. |
| Chơi trên website | BỎ, nhưng chỉ gỡ đường chơi khi APK đã tải được, để không có lúc nào người chơi mất cả hai. |
| Số phiên bản | Một số cho cả `package.json`, `app/pubspec.yaml` và màn Giới thiệu (có test giữ khớp). |
