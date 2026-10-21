# Kế hoạch NÂNG CẤP BẢN ĐỒ NHÚNG (mã N) - yêu cầu người dùng 21/10/2026

> Trạng thái: ĐÃ CHỐT 21/10/2026 (hai lượt hỏi - mục 2). Làm theo PHASE, MỖI PHASE MỘT PHIÊN (tiết kiệm ngữ cảnh). Hết phase: tắt mọi Monitor
> / tác vụ nền của phiên, nhả lock, viết phiếu bàn giao (`./agents.sh handoff agent-game agent-game ...`), ghi nhật ký, commit, đóng phiên.
> Phiên sau: `./agents.sh brief` -> `./agents.sh inbox agent-game` -> đọc ĐÚNG mục phase của mình ở tệp này.
> Kế hoạch trước (đã xong): `KE_HOACH_BAN_DO_CHIA_SE.md` (mã M - trang nhúng `/nhung`, SDK, API ranh ấp, trang Ranh giới, tự cập nhật theo studio).

## 1. Yêu cầu (nguyên ý)
- N-A: Khung bản đồ nhúng (trungtamdieuhanh.xanuicam.vn/*) SẠCH: bỏ dải "Ranh giới TẠM...", bỏ dòng "Địa hình: Copernicus DEM · Ảnh...",
  bỏ mọi chữ / thông báo không cần thiết - chỉ còn bản đồ + số liệu của trang tích hợp.
- N-B: 3D nhúng hiện NGUYÊN VẸN công trình / nhà / cây biên tập viên sửa / thêm ở studio, phóng tới bất kỳ chỗ nào, điều khiển như studio.
- N-C: 2D nhúng chuyên nghiệp kiểu video `20261021-2026-10-21 13-04-28.mp4` (IOC An Giang: nền bản đồ nhạt phủ TOÀN THẾ GIỚI, kéo /
  phóng tự do, tô màu đơn vị theo số liệu, chú giải chia lớp góc trái dưới, rê chuột hiện số, bấm mở hộp chi tiết).
- Nguyên tắc 0 đồng; mỗi phase một phiên, có phiếu bàn giao.

## 2. Người dùng chốt (21/10/2026)
| Câu hỏi | Chốt |
|---|---|
| Ghi nguồn dữ liệu (OSM, Copernicus, nền bản đồ) | **Bỏ khỏi khung, KHÔNG ghi ở đâu cả** - người dùng chấp nhận rủi ro giấy phép (ODbL / Copernicus / OpenFreeMap yêu cầu ghi nguồn). API vẫn giữ `nguon` / `giayPhep` trong dữ liệu (không hiện). Đã nêu rủi ro 2 lần - KHÔNG hỏi lại. |
| Dải "Ranh giới TẠM" | Bỏ khỏi khung (yêu cầu N-A). `trangThai` vẫn có trong API + `sanSang` để bên nhúng tự quyết. |
| Ảnh vệ tinh ở 2D | **Không cần** - 2D là bản đồ màu (vector) toàn thế giới; ảnh vệ tinh + địa hình là việc của 3D. |
| 3D hiện gì | **Nhà + công trình + cây** (do biên tập viên đặt / rải / sửa ở studio). KHÔNG xe, KHÔNG người, KHÔNG NPC. |
| Phạm vi 2D | **Chỉ xã Núi Cấm + 7 ấp**; ngoài xã là nền bản đồ thế giới. |
| Chế độ mở đầu | **Mọi nơi mở 2D**, nút chuyển 2D <-> 3D. |
| Chú giải | **Chia lớp như video** (5 lớp màu rời có khoảng giá trị). |

## 3. Kiến trúc đích
```
iframe 3d.xanuicam.vn/nhung  (giao thức postMessage v1 GIỮ NGUYÊN - lệnh / sự kiện chỉ THÊM, không đổi)
 ├─ chế độ 2D (MẶC ĐỊNH): MapLibre GL JS (BSD, 0 đồng) + kiểu nền OpenFreeMap (miễn phí, không khóa API, không hạn mức)
 │     nạp TRỄ (import()) - lớp: ranh xã, 7 ấp tô màu chia lớp (GeoJSON WGS84 từ /api/ban-do/v1/ap), nhãn ấp
 └─ chế độ 3D (nạp trễ khi bấm 3D): three.js hiện có + LỚP THẾ GIỚI TĨNH dùng chung với World Editor
       (`src/ban-do/the-gioi-tinh.ts` - TÁCH từ src/studio/main.ts: nhà OSM + nhà vẽ, công trình 9 mẫu + sửa khuôn viên,
        công trình tham số, mô hình đặt thêm, rải cây / đá; nạp theo khoảng cách, tự hạ chất lượng trên máy yếu)
```
- 0 đồng: MapLibre (mã nguồn mở, đóng gói vào bản build - không CDN); OpenFreeMap `https://tiles.openfreemap.org` (vector OSM, không
  khóa, không giới hạn, không thẻ). Dự phòng nếu OpenFreeMap sập: kiểu nền tối giản tự vẽ (nền + ranh xã / ấp), không phụ thuộc mạng ngoài.
- CSP `/nhung` (public/_headers): thêm `connect-src https://tiles.openfreemap.org` (kiểu, ô vector, phông chữ, sprite). MapLibre chạy worker
  từ `blob:` (đã có `worker-src blob:`), KHÔNG được cần `unsafe-eval` - PHẢI thử trên bản xem trước Pages (bẫy KTX2 16/10).
- Ngân sách: gói nhúng khởi động <= 250 kB gzip giữ nguyên; MapLibre là chunk trễ (~220 kB gzip) - thêm dòng ngân sách riêng <= 300 kB.

## 4. Các phase (MỖI PHASE MỘT PHIÊN)

### N1 - Làm sạch khung nhúng (nhỏ; ~1 phiên ngắn)
- `nhung.html` / `src/nhung/*`: bỏ `#dau-tam`, bỏ `.ghi-cong`; màn tải chỉ còn vòng xoay (không chữ); lời nhắc cử chỉ hợp tác GIỮ (chỉ
  hiện thoáng khi người dùng cuộn - là hướng dẫn thao tác, không phải thông báo) nhưng thu gọn một dòng ngắn; nút điều khiển giữ (biểu tượng).
- `?gon=1` KHÔNG cần: sạch là mặc định. `trangThaiRanh` vẫn gửi qua `sanSang`.
- Test: `tools/thu/nhung.mjs` đổi kỳ vọng (không còn dải TẠM / ghi nguồn); nhung-that trên bản xem trước; phát hành.
- Phiếu nhỏ cho ubnd: khung đã sạch, KHÔNG phải sửa gì.

### N2 - Bản đồ 2D chuyên nghiệp (MapLibre + OpenFreeMap) (~1 phiên)
- Thêm `maplibre-gl` (bản cố định, kiểm giấy phép BSD-3) vào `dependencies`; `src/nhung/ban-do-2d.ts` nạp trễ.
- Nền: kiểu `positron` (nhạt, như video) - cân nhắc `liberty` cho nút "Bản đồ màu"; nhãn tiếng Việt (`name:vi` / `name`).
- Lớp: ranh xã (đường đỏ mảnh), 7 ấp (fill + viền trắng), nhãn ấp; ấp đang chọn viền vàng; rê chuột: ô thông tin (tên, diện tích, số).
- Tô màu `toMau`: CHIA 5 LỚP (ngắt tự nhiên / lượng tử - hàm THUẦN trong `src/loi/nhung.ts`, test), chú giải lớp góc trái dưới như video;
  thêm tùy chọn `thang.kieu: 'lop' | 'lien-tuc'` (mặc định `lop`) - thêm trường, KHÔNG phá v1.
- Điều khiển: kéo, cuộn (cử chỉ hợp tác như 3D), hai ngón, nút +/-, la bàn, toàn màn hình, "Về xã"; phóng ra tới toàn thế giới (zoom 1),
  phóng vào tới zoom 19.
- Mặc định `che-do=2d` (đổi `docCauHinhUrl`); nút 2D/3D chuyển động cơ (3D nạp trễ, giữ khung nhìn tương ứng tâm / tầm).
- SDK: không đổi bắt buộc; bản SDK mới chỉ thêm kiểu `thang.kieu`. Studio "Chia sẻ" cập nhật mặc định 2D.
- Kiểm: unit (chia lớp), `tools/thu/nhung.mjs` (2D: sẵn sàng, tô màu lớp, chonAp, cuộn trang chủ), nhung-that trên bản xem trước Pages
  (CSP thật: worker blob, ô OpenFreeMap), đo gói; phát hành.

### N3 - 3D nguyên vẹn công trình / nhà / cây (~1-2 phiên)
- TÁCH lớp dựng thế giới tĩnh khỏi `src/studio/main.ts` (và đối chiếu `src/main.ts`) thành `src/ban-do/the-gioi-tinh.ts`: đầu vào = dữ liệu
  sinh + gói thế giới + địa danh công khai (`/api/ban-do-3d/public?kem=don-vi` cho vị trí 9 mẫu công trình); đầu ra = nhóm three.js + hủy.
  World Editor chuyển sang dùng mô-đun đó (KHÔNG đổi hành vi - bài thử studio phải xanh) -> 3D nhúng và studio CÙNG một mã.
- Gồm: nhà OSM + nhà vẽ (cao theo sửa), công trình 9 mẫu (+ sửa khuôn viên `cong-trinh`), công trình tham số, mô hình đặt thêm (nhóm nhà
  / công trình / cây; bỏ phương tiện), rải cây / đá, nhà mẫu khu dân cư (vùng `khu-dan-cu`). KHÔNG: xe, người, NPC, cây rừng sinh tự động
  từ ảnh vệ tinh (không phải do biên tập viên đặt - cân nhắc bật sau nếu người dùng muốn).
- Hiệu năng: nạp mô hình theo ô quanh camera (hàng đợi ưu tiên của `quan-ly.ts`), InstancedMesh cho mẫu lặp, LOD sẵn có, hạ chất lượng khi
  khung hình chậm (`src/loi/chat-luong.ts`); chỉ vẽ khi khung trong tầm nhìn (đã có).
- Tự cập nhật: khi gói thế giới đổi (đã có cơ chế 3 phút) -> dựng lại lớp tĩnh.
- Kiểm: bài thử studio + nhúng 3D (đếm đối tượng = số trong gói), đo khung hình máy yếu, nhung-that; phát hành.

### N4 - Đồng bộ ubnd + kiểm production (~1 phiên ngắn)
- Phiếu cho ubnd: `BanDoXa` mặc định `cheDo = '2d'` (hiện mặc định '3d'); `/ban-do` cũng 2D theo chốt; gửi `thang.kieu: 'lop'` (hoặc để mặc
  định); hồ sơ ấp làm mới SVG khi `sanSang` lần hai; bỏ mọi chữ ghi nguồn bản đồ phía ubnd nếu có (theo chốt "không ghi").
- Kiểm production phần đo được từ ngoài; nhờ người dùng xem phần sau SSO.

## 5. Rủi ro / bẫy biết trước
- MapLibre + CSP thật (worker blob, không eval) chỉ thử được trên Pages - xem trước bắt buộc.
- OpenFreeMap là dịch vụ cộng đồng (không SLA): có kiểu nền dự phòng tự vẽ; không tự host ô thế giới (hàng trăm GB, trái 0 đồng).
- 3D đầy đủ trên điện thoại yếu: nạp theo khoảng cách + hạ chất lượng; đo trước / sau.
- Tách mã studio (N3) dễ gây hồi quy World Editor: tách KHÔNG đổi hành vi, bài thử studio cũ phải xanh trước khi nối vào nhúng.
- Máy dùng chung với agent ubnd: KHÔNG `pkill` theo tên (bộ nhớ agent), chỉ dừng PID / tác vụ của chính phiên; không chạy build / trình duyệt
  khi ubnd báo đang chạy cổng.

## 6. Tiến độ
| Phase | Trạng thái |
|---|---|
| N1 | XONG 21/10 - khung sạch (bỏ dải TẠM, ghi nguồn; tải = vòng xoay; nhắc cử chỉ một dòng); nhung.mjs + nhung-that (xem trước 0d24a3f7) xanh; production 885aafc5. ubnd KHÔNG phải sửa gì. |
| N2 | XONG 21/10 - `/nhung` mở 2D MapLibre 6.13.0 + OpenFreeMap positron (nhãn tiếng Việt, không ghi nguồn), 3D nạp trễ (giữ tâm / tầm nhìn khi chuyển); `thang.kieu` lop (Jenks 5 lớp, mặc định) / lien-tuc; ấp không số liệu xám. BẪY: worker từ tệp riêng dùng CSP của tệp worker -> luật `_headers` riêng (`docs/BAY_DA_GAP.md` WORKER CSP). Chunk 2D 281 kB gzip, worker 143 kB. nhung.mjs + nhung-that (xem trước cd825082 + production) xanh; production 0fce79d1. |
| N3 | XONG 21/10 - `src/ban-do/the-gioi-tinh.ts` ghép ĐÚNG các hàm dựng của trò chơi / studio (apPatch, dungNha, datCongTrinh + dungCongTrinh + sửa khuôn viên, dungLopCongTrinhTs, lay/banSaoMau + InstancedMesh >= 40, dungLopRai, dungVung khu dân cư / vườn / hàng rào); bỏ phương tiện / người / vật chạy tuyến (`laMoHinhTinh`); nạp sau khi địa hình hiện, dựng lại khi gói đổi; tự hạ tỉ lệ điểm ảnh (taoBoTuDong), mức Thấp ẩn rải + vùng; lớp `nha` mặc định BẬT. LỆCH kế hoạch có chủ ý: World Editor KHÔNG chuyển sang mô-đun (lối vẽ của nó gắn chọn / tay cầm / trạng thái duyệt) - hai bên dùng chung HÀM DỰNG nên không lệch hình. CSP /nhung thêm 'wasm-unsafe-eval' (Meshopt) + connect-src blob:. Sửa kèm: `nhomCuaMau` xếp `nhan-vat-*` vào nhóm nhà; cổng ngân sách đo cả chunk tĩnh dùng chung (157 kB thật). Production 2b4787f7: nha=11, cong-trinh=20, mo-hinh=3, rai=426. |
| N4 | GẦN XONG 21/10 - ubnd PR #1086 (`feat/ban-do-nhung-n4`, worktree riêng, 5 tệp): SDK chép mới (mã băm 92270e63...), `BanDoXa` mặc định 2D + `onCheDo` (nút trang theo nút trong khung - trước đó `/ban-do` sáng "3D" mà khung mở 2D) + `lamMoiRanhAp` khi `sanSang` lần hai, `/ban-do` mở 2D; vitest / tsc / verify-local (Quality) / build xanh. CÒN: NGƯỜI DÙNG merge PR #1086 (auto mode chặn merge không review), phiếu ubnd HG-1021-150603 -> agent-tong kiểm sau deploy. Đo ngoài: frame-src trungtamdieuhanh có 3d.xanuicam.vn, CORS /api/ban-do/v1/ap đúng nguồn, nhung-that production xanh. Phía ubnd không có chữ ghi nguồn bản đồ nào phải bỏ. |
