# Kế hoạch đợt 5 - trò chơi 3D xã Núi Cấm (17/10/2026)

Nguồn: yêu cầu của người dùng ngày 17/10/2026 (8 nhóm việc). Đợt 4 đã xong và phát hành (`KE_HOACH_TONG_THE_DOT_4.md` mục 6-7).
Uỷ quyền: như đợt 4 (Q13) - agent tự commit / merge / phát hành khi cổng xanh.

## 0. Cách làm việc
- Đầu phiên: `AGENTS_KICKOFF.md` mục 2. Cuối mỗi phase: `npm run kiem-tra-phat-hanh` xanh + bài thử trình duyệt
  `tools/thu/dot5-<phase>.mjs` -> commit -> merge `main` -> phát hành -> một dòng ở mục 3 (Tiến độ).
- Logic mới viết THUẦN trong `src/loi/` (test được); lớp three.js chỉ dựng hình.

## 1. Hiện trạng đo được 17/10 và GỐC RỄ đã tìm ra

| # | Triệu chứng người dùng báo | Gốc rễ (dòng mã) |
|---|---|---|
| G1 | Góc nhìn thứ nhất khi lái: bẻ lái thì khung hình xoay giật "theo góc cạnh" | Camera đặt ở XƯƠNG ĐẦU người lái (`main.ts` nhánh `thu-nhat`, `dauNl`) - đầu lắc theo IK, ngả lưng, nghiêng cua (xe hai bánh tới 26 độ, đầu dời 35-40 cm ngang); hướng nhìn đuổi theo mũi xe bằng hệ số cố định `dt * 6` (trễ / vọt theo khung hình). |
| G2 | Lùi xe đạp / xe máy: đầu xoay tròn, thân nghiêng một bên | `mo-hinh.ts` ngoái đầu xoay xương `head` MỖI KHUNG nhưng không đưa vào `daChinh` -> góc CỘNG DỒN (bộ trộn không ghi lại xương đứng yên - cùng lớp lỗi đã sửa 13/10 cho cổ). Thân nghiêng: `nghiengXe` tính cả khi LÙI (toc² không phân biệt chiều). |
| G3 | Có thêm một nhân vật "tạo hình cơ bản" đi theo / đứng tại chỗ người chơi | `the-gioi/nguoi-choi-khac.ts` vẽ MỌI mục trong danh sách phòng kể cả chính mình (`danhSach()` có lọc `toiId` nhưng `capNhat` thì không); và máy chủ đóng kết nối cũ của cùng thiết bị bằng `close(4001)` - đóng phía máy chủ KHÔNG gọi `webSocketClose` nên tin `ra` không phát -> bóng ma của chính mình còn trong phòng (cùng vị trí, hình khối). |
| G4 | Hai người chơi gặp nhau chỉ thấy nhau là hình khối | `nguoi-choi-khac.ts` luôn dùng `dungNhanVat` (hình khối) - chưa bao giờ dùng mô hình thật; hồ sơ gửi qua phòng bị `locHinh` cắt còn trường v1. |
| G5 | NPC giật khi va vào công trình, đi xuyên tường bê tông | Người qua lại đi theo vỉa hè đã sinh, KHÔNG có va chạm với nhà / công trình; né người chơi bằng đẩy tức thời (giật). |
| G6 | Cột đèn: cần chữ L quay vào vỉa hè | `loi/cap-treo.ts datDoc`: `huong = atan2(tz*ben, -tx*ben)` -> mũi cần (-sin, -cos) trùng PHÁP TUYẾN ra ngoài đường. |
| G7 | Đèn đường không chiếu sáng thật | Chỉ có sprite quầng; không có vùng sáng trên mặt đất, không đổ bóng, cột cao như nhau mọi đường. |
| G8 | Đèn hậu khi lùi / giữ phanh không sáng liên tục | `dangPhanh` chỉ đúng khi ĐẢO chiều lúc đang chạy; lùi bình thường (ga < 0, toc < 0) không sáng. Không có đèn lùi. |
| G9 | Đèn / còi / phanh "không nhạy" | Phím L đổi đèn lúc NHẢ phím (đo 300 ms để phân biệt giữ); áp dụng ở khung kế tiếp (máy yếu 1-3 khung/giây = trễ 0,3-1 s). |
| G10 | Bảng tên địa danh xoay theo nhân vật | `ha-tang.ts dungBangTen`: `rotation.y = atan2(tam - bảng)` mỗi khung. |
| G11 | Điện thoại: bảng địa danh bị đồng hồ tốc độ che, nằm dưới nhãn "BẢN THỬ KỸ THUẬT" | CSS bố cục gọn; đồng hồ hiện cả với xe đạp. |
| G12 | Bay tự do: dáng nằm ngang | Đợt 4 A4 chọn thân NẰM NGANG; người dùng muốn THẲNG ĐỨNG co một chân, chong chóng kéo lên, lơ lửng >= 1 m. |

## 2. Các phase

| Phase | Việc | Tệp chính |
|---|---|---|
| P1 | TÁCH + CHUẨN HOÁ REPO: chuyển 11 tài liệu / video trò chơi khỏi gốc repo ubnd -> `docs/tai-lieu-goc/` (không commit); kế hoạch cũ -> `docs/ke-hoach/`; `src/` gom tệp lẻ vào `am-thanh/`, `dieu-khien/`, `giao-dien/`; `CLAUDE.md` + `AGENTS.md` (bản sao, cổng đồng bộ) + `AGENTS_KICKOFF.md` + `AGENTS_BOARD.md` + `AGENTS_LOG.md` (chép 20 dòng trò chơi từ ubnd) + `agents.sh` rút gọn + `docs/BAY_DA_GAP.md`; dev server 3008 -> 3010 (trùng `trungtamdieuhanh.` của ubnd). | gốc repo, `vite.config.ts`, `tools/` |
| P2 | CAMERA: (a) góc thứ nhất khi lái = giá camera GẮN KHUNG XE (mốc yên + chiều cao mắt trong hệ xe), hướng = mũi xe + độ lệch nhìn quanh tự trả về, làm mượt bằng LÒ XO TẮT DẦN TỚI HẠN không phụ thuộc tốc độ khung, nghiêng cua chỉ 35%; (b) CHUYỂN CẢNH: camera bay từ vị trí hiện tại tới đích (vị trí + hướng, nội suy cầu, dễ vào / dễ ra) rồi mới mở giao diện đích - áp cho "Nhân vật của bạn" (tới trước mặt) và đổi góc nhìn; (c) sửa G2. | `loi/camera-ray.ts` (mới), `main.ts`, `the-gioi/mo-hinh.ts`, `loi/lai-xe.ts` |
| P3 | BAY TỰ DO + PHƯƠNG TIỆN: dáng bay thẳng đứng, co một chân, hai tay nắm dây, chong chóng to hơn và nghiêng theo hướng bay kéo người; lơ lửng tối thiểu 1 m trên mặt dưới chân; phím / nút đèn - còi - phanh áp dụng NGAY ở sự kiện; chế độ đèn `tắt -> cos -> pha` (bỏ "tự động"); đèn hậu sáng khi phanh / lùi / giữ phím cách, đèn lùi trắng; GIỮ TỐC ĐỘ (cruise) + GIỚI HẠN TỐC ĐỘ theo biển đường + TĂNG TỐC theo loại xe (phím + nút cảm ứng). | `loi/goi-xe.ts`, `loi/lai-xe.ts`, `loi/toc-do.ts` (mới), `the-gioi/den-xe.ts`, `main.ts`, `tham-quan.html` |
| P4 | NGƯỜI CHƠI KHÁC + NPC: lọc chính mình + bóng ma (máy chủ phát `ra` khi thay kết nối; máy khách bỏ mã của mình); người chơi khác dùng MÔ HÌNH THẬT ở mức Vừa / Cao (Cao: mọi người trong 120 m; Vừa: 8 người gần nhất; xa hơn hình khối) theo hồ sơ v2 họ gửi; NPC né nhà / công trình bằng lưới chiếm chỗ (không xuyên tường), né người chơi mượt (lực tránh có làm mượt thay đẩy tức thời). | `workers/phong`, `giao-dien/nhieu-nguoi.ts`, `the-gioi/nguoi-choi-khac.ts`, `loi/dam-dong.ts`, `the-gioi/nguoi-qua-lai.ts` |
| P5 | ÁNH SÁNG + BẢN ĐỒ: cần đèn quay ra lòng đường; cột cao theo bề rộng đường (8 / 10 / 12 m), cần dài vươn tới làn; vùng sáng trên mặt đất (đĩa cộng màu, bán kính theo chiều cao) + chóp sáng mờ + N đèn chiếu THẬT gần nhất có bóng (Cao 4, Vừa 2, Thấp 0); bóng trưa ngắn đúng hướng mặt trời; quét bản đồ tìm nhà / công trình / vật thể lấn lòng đường hoặc vỉa hè và dời / bỏ. | `the-gioi/ha-tang.ts`, `loi/cap-treo.ts`, `loi/khu-dan-cu.ts`, `loi/cong-trinh.ts`, `the-gioi/canh.ts` |
| P6 | GIAO DIỆN: bảng tên địa danh cố định (hướng ra đường gần nhất); điện thoại: bảng địa danh nổi trên nhãn "BẢN THỬ", đồng hồ tốc độ không che; bỏ đồng hồ trên xe đạp; khung chat có viền, bóng, nền; Cài đặt: gộp "Nút cảm ứng" vào thẻ "Điều khiển", hình minh hoạ đổi theo kiểu lái (cần / nút mũi tên + ga, phanh). | `tham-quan.html`, `src/tham-quan.css`, `main.ts` |
| P7 | CHECKIN + ALBUM: nhân vật giơ máy -> chớp loé -> chụp GÓC NHÌN THỨ NHẤT -> ảnh bay vào Album; nút "Tải về" -> "Xem": hộp xem ảnh nổi có nút X đóng + nút "Tải về". | `main.ts`, `giao-dien/album.ts`, `tham-quan.html` |
| P8 | PHÁT HÀNH + TÀI LIỆU: cổng, deploy Pages + Worker phòng, đo bản đang phục vụ, `HUONG_DAN.md`, `README.md`, nhật ký hai repo. | |

Không làm trong đợt này (có chủ đích): `quantri./cms/map-3d` ở repo ubnd KHÔNG đổi - mọi yêu cầu đợt 5 nằm ở trò chơi; cắt CMS khỏi
ubnd (C4) vẫn chờ studio (C3 - việc người dùng: tên miền + Cloudflare Access).

## 3. Tiến độ

| Phase | Trạng thái | Ghi chú |
|---|---|---|
| Kế hoạch | XONG 17/10 | Tệp này. |
| P1 | XONG 17/10 | Repo tách: 11 tài liệu / video trò chơi (33 MB) rời gốc ubnd -> `docs/tai-lieu-goc/`; `src/` gom thư mục; bộ tệp agent + `agents.sh` + cổng đồng bộ AGENTS.md; cổng dev 3010. |
| P2 | XONG 17/10 | Giá camera gắn khung xe + lò xo tới hạn (đo: 0 gai / 51 khung khi bẻ lái liên tục). Chuyển cảnh `batChuyenCanh` (đổi góc nhìn, mở / đóng "Nhân vật của bạn" - hộp hiện SAU khi camera tới). G2: xương đầu vào `daChinh` (lùi xe: đầu ngoái 66 độ, ổn định), lùi không nghiêng (lệch 2 cm). |
| P3 | XONG 17/10 | Bay thẳng đứng co chân trái (chân chênh 0,34 m), lơ lửng >= 1 m (đo 1,15 m), chong chóng to + đĩa mờ. Đèn tắt / cos / pha đổi lúc NHẤN; đèn hậu khi phanh / lùi / phím cách; `loi/toc-do.ts`: giới hạn theo biển (mặc định bật), giữ tốc độ C / = / -, tăng tốc theo loại xe; xe đạp không đồng hồ. |
| P4 | XONG 17/10 | G3: máy chủ phát `ra` khi thay kết nối cùng thiết bị + máy khách bỏ mọi tin mang mã của mình. G4: mã nhân vật v2 qua phòng (`maNv`, tin `hinh` khi đổi), mô hình thật Cao 12 người / 150 m, Vừa 6 / 90 m, ngồi đúng loại xe. G5: tia dò tường (Rapier) + khuôn viên công trình trong vùng cấm, tách nhau không đẩy vào tường, quay thân theo lò xo. |
| P5 | XONG 17/10 | `loi/den-duong.ts`: cần ra lòng đường (0 / 613 sai), cột 8 / 10 / 12 m theo bề rộng, vùng sáng + chóp sáng shader mềm, đèn chiếu thật gần nhất (Cao 4 có bóng, Vừa 2). Bóng trưa: normalBias theo cỡ điểm ảnh + độ cao mặt trời (cũ 0,6 m làm mất bóng). Quét lấn đường: 0 / 790 nhà mẫu, 0 khối OSM, 5 công trình đã dời (chùa: tìm chỗ trống xoắn ốc), bỏ 3 cột ở giao lộ. |
| P6 | XONG 17/10 | Bảng tên cố định quay ra đường, hai mặt. Màn hẹp: bảng địa danh lên cột giữa đè nhãn BẢN THỬ (đo: đỉnh 59 / 360 px). Khung hội thoại nền / viền / bóng; nhãn trên đầu người chơi có viền. Cài đặt 8 thẻ - "Nút cảm ứng" vào "Điều khiển", hình minh hoạ theo kiểu lái. |
| P7 | XONG 17/10 | Checkin: giơ máy -> đèn flash thật + loé -> ảnh GÓC NHÌN THỨ NHẤT -> bay vào Album. Album "Xem" -> hộp ảnh (X + Tải về). |
| P8 | XONG 17/10 | Cổng phát hành xanh (483 vitest, gói khởi động 292 / 300 kB - SÁT TRẦN, module mới phải nạp trễ), `tools/thu/dot5.mjs` 9 nhóm xanh, phát hành Pages + Worker phòng. |
