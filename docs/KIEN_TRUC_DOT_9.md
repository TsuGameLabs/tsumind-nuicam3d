# Tài liệu thiết kế kiến trúc - trò chơi 3D + World Editor xã Núi Cấm (đợt 9)

Trả lời mục 9.1 của "Tài liệu yêu cầu kỹ thuật - Nâng cấp World Editor 3D" (19/10/2026). Hướng dẫn người dùng: `HUONG_DAN_STUDIO_DOT_9.md`.
Đặc tả API: `openapi-studio.yaml`. Thư viện + giấy phép: `../LICENSES.md`. Bẫy đã gặp: `BAY_DA_GAP.md`.

## 1. Kiến trúc tổng thể

```mermaid
flowchart LR
  subgraph Trinh_duyet["Trình duyệt (0 đồng, chạy máy người dùng)"]
    G["Trò chơi tham-quan.html<br/>three.js + Rapier WASM"]
    S["World Editor studio.html<br/>three.js, TypeScript thuần"]
    Q["Trang quản trị /"]
  end
  subgraph Cloudflare["Cloudflare (gói miễn phí)"]
    P1["Pages ubnd-3d<br/>3d.xanuicam.vn + Pages Function (chỉ chuyển tuyến đã liệt kê)"]
    P2["Pages ubnd-3d-studio<br/>sau Cloudflare Access (OTP email)"]
    W["Worker ban-do-3d-api<br/>kiểm JWT Access + vai trò, cron 15 phút"]
    D[("D1 ban-do-3d")]
    R[("R2 ban-do-3d-tep<br/>logo, mô hình, ảnh, sao lưu")]
    PH["Worker phong (Durable Objects)<br/>nhiều người chơi"]
  end
  G --> P1 --> W
  S --> P2 --> W
  Q --> P2
  W --> D
  W --> R
  G -. WebSocket .-> PH
```

- **Tách lớp**: giao diện (`src/giao-dien`, `src/studio/*.ts` phần DOM) - LÕI THUẦN (`src/loi`, không three.js / DOM, có vitest) - lớp
  dựng hình three.js (`src/the-gioi`) - máy chủ (`workers/api`). Logic mới luôn ở `src/loi` + test; Worker dùng LẠI đúng các hàm lõi
  (kiểm gói thế giới `diTruPatch`, so sánh phiên bản `soSanhPhienBan`, phạm vi `ngoaiPhamVi`, kiểm tài nguyên...).
- **Nguồn sự thật duy nhất**: gói thế giới (WorldPatch) = danh sách THAO TÁC bất biến; mọi thứ studio và trò chơi vẽ đều suy ra từ
  danh sách đó + dữ liệu mở (OSM, DEM). Lệnh = thay danh sách -> lịch sử hoàn tác 200 bước (mẫu Command: mỗi bước là ảnh chụp danh sách).
- **Không thư viện UI** (React / Vue): trò chơi giữ gói khởi động <= 300 kB gzip (hiện 296 kB); studio dùng cùng ngôn ngữ, hàm DOM nhỏ
  `src/studio/dom.ts`. Phần nặng của studio (nhập mô hình, GIS, Rhino) nạp TRỄ.

## 2. Cơ sở dữ liệu D1 (ERD)

```mermaid
erDiagram
  dia_danh { TEXT ma PK; TEXT ten; TEXT loai; REAL vi_do; REAL kinh_do; TEXT mo_ta; TEXT lien_ket; INT hien_thi; INT thu_tu; TEXT anh; TEXT nhan; TEXT thuoc_tinh }
  don_vi ||--o{ nhan_su : "co"
  don_vi { TEXT ma PK; TEXT ten; TEXT kieu; REAL vi_do; REAL kinh_do; TEXT ten_cong; TEXT logo }
  nhan_su { INT id PK; TEXT don_vi_ma FK; TEXT ho_ten; TEXT chuc_vu; TEXT sdt }
  cau_hinh { TEXT khoa PK; TEXT gia_tri }
  goi_the_gioi { TEXT bam PK; INT so; TEXT noi_dung; TEXT nguoi; TEXT ghi_chu; INT moi_nhat }
  goi_the_gioi ||--o{ nhat_ky_doi_tuong : "ghi khi xuat ban"
  nhat_ky_doi_tuong { INT id PK; TEXT bam FK; INT so; TEXT ma; TEXT loai; TEXT kieu; TEXT truoc; TEXT sau; TEXT nguoi; TEXT luc }
  gui_duyet { INT id PK; TEXT noi_dung; TEXT goc; TEXT nguoi; TEXT trang_thai; TEXT xu_ly_boi; TEXT ly_do }
  tai_nguyen { TEXT ma PK; TEXT ten; TEXT nhom; TEXT the; TEXT tep; TEXT anh; INT tam_giac; INT phien_ban; INT an }
  studio_vai_tro { TEXT email PK; TEXT vai_tro PK; TEXT them_boi }
  studio_pham_vi { TEXT email PK; TEXT vong; TEXT ghi_chu }
  studio_hien_dien { TEXT email PK; TEXT dang_chon; REAL x; REAL z; INT het_han }
  nhat_ky { INT id PK; TEXT luc; TEXT nguoi; TEXT hanh_dong; TEXT doi_tuong; TEXT chi_tiet }
  gioi_han { TEXT khoa PK; INT phut PK; INT dem }
  thiet_bi ||--o{ so_cai : "diem"
  thiet_bi { TEXT id PK; TEXT ten; TEXT khoa_den; TEXT ly_do_khoa }
  tai_khoan ||--o{ thiet_bi : "lien ket"
```

Bảng phía người chơi (`tai_khoan`, `thiet_bi`, `so_cai`, `so_huu`, `vat_pham`, `goi_noi_dung`, `tin_hieu`, `to_cao`, `khang_nghi`,
`bao_sai`, `dang_nhap_tam`) xem migration 0003-0009. Migration BẤT BIẾN: mỗi thay đổi là tệp `000N_...sql` mới + mã băm ở
`workers/api/migrations/MA_BAM.txt`. Chỉ mục: D1 (SQLite) không có GiST - truy vấn theo ô 256 m của gói (khóa `cx_cz`) và chỉ mục
thường (`nhat_ky_doi_tuong (ma, id)`, `(nguoi, id)`, `tai_nguyen (an, nhom, ten)`, `gui_duyet (trang_thai, id)`).

## 3. Định dạng gói thế giới (WorldPatch v1)

`{ "v": 1, "o": { "<cx>_<cz>": [ThaoTac, ...] } }` - mỗi ô 256 m một danh sách. Thao tác (kiểu ở `src/loi/the-gioi-patch.ts`, kiểm
từng trường ở `docThaoTacLoai`; trường hỏng bị BỎ, thao tác hỏng bị loại và đếm `hong`):

| Loại | Ý nghĩa |
|---|---|
| `an`, `sua-nha`, `sua-duong`, `chen-dinh`, `sua-ho` | Sửa / ẩn đối tượng SINH từ dữ liệu mở (mã = băm hình) |
| `them`, `them-duong`, `them-nha`, `vung`, `bien-bao`, `ha-tang`, `hu-hong`, `cong-trinh`, `cong-trinh-ts` | Đối tượng studio tạo |
| `do-cao`, `net-co`, `san-nen`, `luoi-cao`, `son-dat` | Sửa địa hình (áp đúng thứ tự `apSuaDat`) + sơn mặt đất |
| `rai` | Rải cây / đá: chỉ THAM SỐ + hạt, sinh lại tất định |

Mọi thao tác tạo có thể mang `nhom`, `the`, `ten`. Cỡ tối đa 2 MB / gói. Trò chơi đọc `/api/the-gioi` (bộ đệm 60 giây).

## 4. Luồng tương tác 3D (studio)

1. Sự kiện con trỏ / phím -> công cụ đang chọn (`cc`) trong `src/studio/main.ts`.
2. Chọn: tia (Raycaster) vào mô hình / InstancedMesh (`instanceId` -> mã) + khoảng cách màn hình tới đường / đỉnh; bắt điểm
   `batDiem` (đầu, đỉnh, cạnh, giữa, giao, vuông góc, trục, lưới).
3. Công cụ tạo danh sách thao tác MỚI (hàm thuần `trinh-sua.ts`, `loi/chon-nhieu.ts`...) -> `apLenh` (ghi lịch sử) -> `apDs` (lưu
   nháp, vẽ lại các lớp có khóa thay đổi - không dựng lại thứ không đổi).
4. Nháp: localStorage mỗi thay đổi + IndexedDB 30 giây; Gửi duyệt / Xuất bản -> Worker kiểm lại toàn bộ (`diTruPatch`, phạm vi,
   vai trò) -> D1 + nhật ký từng đối tượng.
5. Bảng Vấn đề chạy nền 250 ms sau thay đổi (`kiemTheGioi` + dốc, vùng tự cắt / chồng, cảnh báo công trình, ngoài phạm vi).

## 5. Hiệu năng (W6)

- Instancing: cây tự sinh, rải cây, mô hình đặt thêm >= 40 bản cùng mẫu (studio + trò chơi), lúa, cỏ. 10.000 mô hình trong studio:
  < 300 lượt vẽ (bài thử `tools/thu/dot9-q15.mjs`). LOD 3 mức cho mô hình nhập. Mã nạp trễ cho mọi lớp không cần ngay.
- Bộ nhớ: đếm tham chiếu tài nguyên (`tai-nguyen/quan-ly.ts`), giải phóng hình học / vật liệu khi bỏ lớp; thanh trạng thái hiện số
  hình / ảnh của renderer + bộ nhớ JS; bài thử 100 vòng thêm / bỏ không tăng dần.
- Đo trên máy có card đồ họa thật: người dùng làm (máy thử tự động chỉ có SwiftShader 1-3 khung / giây).

## 6. Bảo mật

Cloudflare Access trước studio; Worker kiểm chữ ký JWT Access + vai trò D1 ở MỌI tuyến (thiếu cấu hình = 503); chống CSRF bằng
`x-studio` + `content-type: application/json`; giới hạn 120 lần ghi / phút / người; tệp tải lên kiểm byte đầu + cỡ (ảnh 300 kB, ảnh
xem trước 200 kB, GLB 8 MB), khóa R2 theo mã băm; CSP không `unsafe-eval` (chỉ `wasm-unsafe-eval` cho Rapier / meshopt / rhino3dm);
Pages Function chỉ chuyển tuyến đã liệt kê. Sao lưu tự động hằng ngày D1 -> R2 (30 bản).

## 7. Trả lời mục 10 của tài liệu yêu cầu

1. **Giữ / viết lại**: GIỮ toàn bộ (TypeScript thuần + three.js + Cloudflare); bổ sung theo phase Q9-Q19 thay vì viết lại - mọi tính
   năng cũ đang chạy, có bài thử. Không chuyển React / PostgreSQL vì yêu cầu 0 đồng và trò chơi cần gói nhẹ.
2. **DWG / 3DM / SKP**: 3DM đọc thẳng bằng `rhino3dm` (MIT, WASM, lưới hiển thị của Brep). DWG và SKP cần SDK / dịch vụ có bản quyền
   (ODA, Trimble) - không dùng; quy trình: AutoCAD lưu DXF (studio đọc), SketchUp xuất DAE / GLB (studio đọc).
3. **Đồng bộ**: khóa mềm theo đối tượng + hiện diện qua D1 (15 giây / lần), quy trình gửi duyệt - phù hợp vài biên tập viên của xã;
   CRDT (Yjs) chỉ cần khi nhiều người sửa cùng một đối tượng cùng lúc.
4. **Hạ tầng / chi phí**: Cloudflare gói miễn phí (Pages, Workers 100.000 lượt / ngày, D1 5 GB, R2 10 GB, Durable Objects) = 0 đồng /
   tháng ở quy mô hiện tại.
5. **Dữ liệu nền**: DEM Copernicus GLO-30 (30 m), ảnh Sentinel-2 L2A (10 m), OpenStreetMap - đều giấy phép mở (xem LICENSES.md); ảnh
   vệ tinh độ phân giải cao hơn cần nguồn có phí hoặc ảnh UAV của xã.
6. **Di chuyển dữ liệu**: không cần - dữ liệu cũ đọc thẳng (thao tác mới chỉ THÊM trường; dữ liệu "Đường đất" cũ tự chuyển; gói cũ
   được đánh số phiên bản bằng migration 0014).
7. **Rủi ro**: máy yếu (giảm đồ họa tự động), giới hạn gói miễn phí (theo dõi số lượt), mô hình nhập quá nặng (cảnh báo + LOD +
   trần 8 MB), sai hệ tọa độ khi nhập (chọn hệ + xem trước số đối tượng), mất nháp (IndexedDB + sao lưu).

## 8. Thêm công cụ / loại đối tượng mới

1. Kiểu thao tác ở `ThaoTac` + kiểm ở `docThaoTacLoai` + nhánh trong `apPatch` (`src/loi/the-gioi-patch.ts`) + khóa ô trong `diTruPatch`.
2. Hình học / logic THUẦN ở `src/loi/<ten>.ts` + `src/loi/__tests__/dot-N-*.test.ts`.
3. Lớp trò chơi `src/the-gioi/<ten>.ts` NẠP TRỄ từ `main.ts` khi gói có thao tác đó; studio vẽ bằng CÙNG hàm.
4. Studio: thêm `CongCu` + nút `data-cc` ở `studio.html` + phím trong bảng `congCu` / `PHIM_DOI`, bảng sửa trong `veBangTrai`.
5. Deploy Worker TRƯỚC Pages (Worker kiểm gói sẽ từ chối thao tác lạ).

## 9. Triển khai, sao lưu, khôi phục

- Cổng: `npm run kiem-tra-phat-hanh` (tsc + vitest + build + ngân sách + vệ sinh + đồng bộ AGENTS.md). Phát hành: migration D1 + Worker
  (`workers/api`), Pages trò chơi (`dist`), Pages studio (`dist-studio` từ `studio-pages/`) - lệnh ở `CLAUDE.md`.
- Sao lưu: tự động hằng ngày `sao-luu/YYYY-MM-DD.json` ở R2 (trang quản trị - Sao lưu); D1 còn có Time Travel của Cloudflare.
- Khôi phục: nội dung (địa danh, đơn vị, câu nói) = trang quản trị - Sao lưu - Khôi phục từ tệp; gói thế giới = Thế giới - Dùng lại
  bản cũ (mọi phiên bản giữ ở D1), hoặc nút "Xuất bản lại gói thế giới từ tệp sao lưu" khi D1 mất.
