# Kế hoạch TINH CHỈNH BẢN ĐỒ NHÚNG + STUDIO (mã T) - yêu cầu người dùng 22/10/2026

> Trạng thái: ĐÃ CHỐT 22/10/2026 (người dùng giao agent chọn phương án "chuyên nghiệp và mạnh mẽ nhất" - mục 2 do agent quyết, KHÔNG hỏi
> lại). Làm NGAY SAU P2 (kế hoạch P), TRƯỚC P3. Hết phase: tắt tác vụ nền, nhả lock, cập nhật mục 6, ghi nhật ký, commit, phát hành.
> Liên quan: kế hoạch R (`KE_HOACH_VANH_DAI_LAN_CAN_21_10.md` - R1 giới hạn khung nhìn + sương, la bàn), kế hoạch P.

## 1. Yêu cầu (nguyên ý)
- T-A: nút "Toàn màn hình" trong khung bản đồ 2D / 3D: khi đang toàn màn hình thì nút phải đổi TÊN + BIỂU TƯỢNG thành "Thu nhỏ màn hình"
  (hiện bấm xong vẫn là tên / biểu tượng "Toàn màn hình").
- T-B: "Viền ranh ấp" (2D + 3D, các trang tích hợp trungtamdieuhanh.xanuicam.vn/*) đổi thành ĐỎ MỜ (trong suốt) NÉT ĐỨT - viền trắng hiện
  khó thấy trên nền 2D sáng.
- T-C: 3D (studio `studio3d.xanuicam.vn/studio` + trang tích hợp): bấm phím / lăn chuột để đi tới / lui / trái / phải phải MƯỢT (hiện giật,
  nhảy khung). Phóng to / thu nhỏ hiện quá nhanh, khó dừng đúng chỗ -> mượt + kiểm soát được như ở studio. Dùng phương án chuyên nghiệp
  nhất cho xem / lăn / cuộn / chạm / kéo.
- T-D: BỎ sương mù ở 3D để hiển thị đầy đủ, rõ ràng.
- T-E: hai nút xoay cạnh la bàn (2D + 3D): bấm thì bản đồ TỰ THU NHỎ về toàn xã sao cho xoay góc nào ranh xã Núi Cấm cũng không mất góc /
  bị che. Lúc mở trang vẫn như hiện tại.
- T-F: la bàn bỏ chữ "B" trong biểu tượng.

## 2. Agent chốt phương án (22/10/2026)
| Việc | Phương án |
|---|---|
| T-A nút toàn màn hình | Nghe `fullscreenchange` (+ `webkitfullscreenchange`, Safari iOS dùng `webkitRequestFullscreen` / `webkitExitFullscreen` khi có): đang toàn màn hình -> biểu tượng "thu vào" (bốn góc hướng vào), `title` / `aria-label` "Thu nhỏ màn hình", `aria-pressed="true"`; thoát (kể cả bằng Esc) -> trở lại "Toàn màn hình". |
| T-B viền ấp | Đỏ `#dc2626` độ mờ ~0,55, nét đứt (2D: `line-dasharray` [2, 1.5], rộng 1,2 -> 2,4 px theo mức phóng; 3D: `LineDashedMaterial` cùng màu / độ mờ, đứt 25 / 15 m theo khoảng cách nhìn). Ranh XÃ giữ đỏ ĐẶC, đậm hơn (phân biệt: xã liền + đậm, ấp đứt + mờ). Ấp đang chọn / rê giữ vàng như cũ. Nền tối (`nen=toi`) dùng cùng màu. |
| T-C chuyển động mượt | MỘT bộ chuyển động có giảm chấn tới hạn (kiểu `SmoothDamp` - cùng nguyên lý thư viện camera-controls / Google Maps): mọi lệnh dời / phóng / xoay / nghiêng đặt ĐÍCH, camera tiến tới đích theo `thoiGianMuot` (~0,18 giây dời, ~0,25 giây phóng), không bao giờ nhảy. Hàm THUẦN `src/loi/chuyen-dong-muot.ts` (+ test: không vượt đích, hội tụ, độc lập tốc độ khung hình) dùng chung `khung-nhin.ts` (studio + Ranh giới + nhúng). |
| T-C bàn phím | Giữ phím mũi tên / W A S D = VẬN TỐC liên tục (tăng tốc 0,15 giây, nhả thì trượt dừng mềm), tốc độ theo khoảng cách camera (~45% bề ngang khung mỗi giây); Shift + mũi tên = xoay / nghiêng mượt; + / - = phóng mượt từng nấc. Áp cho studio (World Editor, Ranh giới) và bản nhúng. Không còn bước 12% tức thì. |
| T-C con lăn / chụm | Một nấc con lăn = x 1,2 (~ studio: MapControls 5%/nấc quá chậm, bản nhúng hiện ~41%/nấc quá nhanh); chuẩn hóa `deltaMode`; dồn nấc vào ĐÍCH (log2), camera tiến tới đích mượt quanh điểm dưới con trỏ (điểm đó đứng yên trên màn); chụm bàn di chuột tỉ lệ theo delta thật; giới hạn tốc độ 3 nấc / khung. Studio: thay phóng của MapControls bằng cùng lõi (zoomToCursor giữ), để studio + nhúng một cảm giác. |
| T-C kéo / vuốt / chạm | Giữ "nắm mặt đất" (điểm dưới tay luôn theo tay - đã đúng), quán tính khi buông dùng cùng giảm chấn; vuốt bàn di chuột dồn vào đích (không nhảy theo từng sự kiện thưa trên máy chậm). |
| T-D bỏ sương | Tắt `THREE.Fog` ở 3D nhúng (địa hình lõi + vành luôn nét). Giới hạn R1 đổi điều kiện: tia trên đường chân trời = trời (được phép), tia chạm đất NGOÀI vành chỉ được rơi vào dải trên cùng 7,5% khung (bỏ `XA_SUONG` cắt theo sương; nghiêng tối đa theo độ xa tự giảm thêm cho đúng). Dải "đồng bằng xa" ngoài vành tô màu đất xa (xanh xám nhạt, KHÔNG phải màu sương) + mép mềm vào vòm trời; vòm trời giữ. Bài thử `gioi-han` đo lại: phủ >= 90% (đất + trời), không phần "trống". |
| T-E nút xoay tự thu | Bấm (hoặc bắt đầu giữ) nút xoay: nếu khung nhìn hiện KHÔNG chứa trọn hình tròn ngoại tiếp ranh xã thì bay mượt về tâm xã với tầm nhìn sao cho đường tròn đó lọt khung (lề 6%) - rồi mới xoay. 2D: `easeTo({ center, zoom })` theo bán kính / cạnh ngắn khung; 3D: nhìn thẳng / nghiêng nhẹ, khoảng cách theo vết nhìn (`gioi-han-nhin.ts`) chứa đường tròn. Kéo la bàn / vặn hai ngón KHÔNG tự thu (người dùng tự điều khiển). Hàm thuần `khungChuaTron(...)` + test. |
| T-F la bàn | Bỏ chữ "B" trong SVG; kim đỏ chỉ Bắc + vạch chia; `aria-label` giữ "La bàn - bấm để quay về hướng Bắc". |

## 3. Kiến trúc
```
src/loi/chuyen-dong-muot.ts   smoothDamp(gia tri, dich, van toc, thoiGian, dt) thuan + test
src/loi/gioi-han-nhin.ts      + khungChuaTron (T-E); bo cat theo suong, them dieu kien chan troi (T-D)
src/ban-do/khung-nhin.ts      "dich" (tam, khoang cach, phuong vi, nghieng) + buoc() tien toi dich; ban phim van toc; lan -> dich
src/nhung/main.ts / nhung.html  nut toan man hinh doi trang thai, la ban khong chu, nut xoay goi "thu ve toan xa" truoc
src/ban-do/lop-ap.ts + ban-do-2d.ts   vien ap do mo net dut
src/studio/main.ts            phim mui ten -> van toc (khung-nhin), lan -> cung loi
```

## 4. Phase
### T1 (một phiên) - toàn bộ T-A .. T-F
- Kiểm: vitest (chuyen-dong-muot, khungChuaTron, giới hạn chân trời); `tools/thu/nhung.mjs` nhóm mới `muot` (giữ phím 1 giây: tâm đi liên tục, không bước nhảy > 3% khung giữa hai khung hình; một nấc lăn: tầm nhìn đổi ~x1,2 và đi dần qua >= 4 khung), `toan-man` (đổi tên / biểu tượng khi vào / ra), `la-ban` (không chữ, nút xoay tự thu - đủ 4 góc hộp ranh xã trong khung ở 0 / 45 / 90 / 135 độ), `gioi-han` (không sương, phủ khung); bài thử studio (phím mượt, lăn); ảnh chụp 2D viền ấp đỏ đứt; xem trước Pages (nhung-that); phát hành Pages + studio.

## 5. Rủi ro
- Bỏ sương làm lộ mép vành khi nghiêng xa: điều kiện chân trời phải đi qua MỌI đường vào như R1 (nắm kéo, quán tính, lăn, bay tới, `datTamNhin`).
- Đổi phóng của studio (MapControls) có thể lệch thói quen biên tập viên: giữ zoomToCursor + hệ số gần studio cũ, thử bài studio hiện có.
- Toàn màn hình trong iframe cần `allow="fullscreen"` phía ubnd (đã ghi P6) - thiếu thì nút báo, không đổi trạng thái.

## 6. Tiến độ
| Phase | Trạng thái |
|---|---|
| T1 | XONG 22/10/2026 - production `ba3c61a3` (xem trước `ae2bb99f`: nhung-that + trò chơi đạt dưới CSP thật), studio `feb266b3`. Thực tế khác mục 2: (1) studio GIỮ con lăn của MapControls (người dùng lấy studio làm chuẩn "mượt"), chỉ đổi phím / nút; bản nhúng: nấc x1,2 + tiêu dần hằng thời gian 0,11 giây (`buocPhong`), nút + / - cũng đi đường này. (2) Phím giữ: `khung-nhin.nhanPhim` (dời ~45% bề ngang / giây, Shift = xoay 1,2 rad/s / nghiêng 0,7 rad/s, tăng tốc 0,15 s / hãm 0,22 s - `vanTocPhim`); `dich()` từng bước nay tiêu mượt (`dichCho`). (3) Bỏ sương: `XA_SUONG` thành 1000 (chỉ để tính toán), tia dưới dải 7,5% trên cùng phải chạm đất trong vành; ở 300 m nghiêng tối đa còn ~68 độ (trước 84 độ - đổi lấy không có khoảng trống). (4) Nút xoay: `xoayTronXa` (2D: kiểm đường tròn ngoại tiếp ranh trong khung lề 6% -> `easeTo` tâm + mức phóng + hướng một lượt; 3D: chiếu 16 điểm đường tròn, ngoài khung -> `moRongXa` tạm nới giới hạn xa nhất + bay nhìn thẳng xuống kèm xoay; tự bỏ nới khi người dùng kéo / lăn / bấm phím); giữ nút: xoay liên tục sau 600 ms, theo đồng hồ. (5) Viền ấp đỏ mờ đứt cả trang Ranh giới của studio (dùng chung `lop-ap.ts`). Bài thử: vitest `t1-chuyen-dong-muot`, nhung.mjs `muot` (giữ phím: mỗi khung <= vận tốc x thời gian khung; một nấc = x1,200 qua 8 bước; toàn màn hình đổi tên / biểu tượng), `la-ban` (không chữ; 4 lần xoay ranh xã trọn khung 2D + 3D), `gioi-han` (không tính sương). |
