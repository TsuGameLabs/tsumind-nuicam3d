# Kế hoạch BẢO MẬT + GIÁM SÁT + CÂY + WORLD EDITOR (mã E, B, Q, T) - yêu cầu người dùng 23/10/2026

> Trạng thái: ĐÃ CHỐT 23/10/2026 (hai lượt hỏi, mục 2). Người dùng UỶ QUYỀN agent tự làm (commit / push / deploy; merge PR: auto mode
> chặn -> mở PR, người dùng merge). Tiêu chí 0 ĐỒNG (dịch vụ miễn phí; trả phí thì rẻ nhất và phải hỏi trước).
> CHÈN VÀO kế hoạch `KE_HOACH_NANG_CAP_TOAN_DIEN_22_10.md` (G + M + O): G2, G3, O3-O8, M1, M2 GIỮ NGUYÊN nội dung ở tệp đó, chỉ
> đổi THỨ TỰ (mục 3 dưới đây là thứ tự CHUNG duy nhất).
> Nguồn (gốc repo, không commit): `20260912-huong-dan-che-giau-comment-production.md`, `20261014-KE-HOACH-BAO-MAT-WORLD-EDITOR-3D-XANUICAM.md`,
> `20261019-nang-cap-World-Editor-3D.md` (+ `20261018-technical_specification_world_editor_3d.md` cho phase E). Phần cần đã chép
> vào đây; phase E được đọc ĐÚNG mục của 20261019 ghi trong dòng phase, không nạp cả tệp.

## 0. Cách làm việc (giống kế hoạch G mục 0)
- MỖI PHASE MỘT PHIÊN. Đầu phiên: `AGENTS_KICKOFF.md` mục 2 -> tệp này mục 0-4 + ĐÚNG phase. Phase G / O / M: đọc tệp của nó.
- Cuối phase: `npm run kiem-tra-phat-hanh` xanh + bài thử của phase -> nhánh + PR (người dùng merge) -> phát hành main (Pages / studio /
  Worker nếu đụng) -> đo bản phục vụ bằng tệp CHỈ có ở bản mới -> ghi mục 5 -> `./agents.sh log` -> tắt tiến trình nền CỦA PHIÊN
  (`fuser -k 3010/tcp`, Chromium theo PID - KHÔNG pkill theo tên) -> unlock -> PHIẾU BÀN GIAO phase kế -> ĐÓNG PHIÊN.
- Tiết kiệm: giữa chừng chỉ `type-check` + `vitest <tệp>`; MỘT lượt `kiem-tra-phat-hanh` cuối phase; bài thử trình duyệt chỉ nhóm của
  phase; bản xem trước Pages khi đổi bộ nạp / worker / wasm / CSP / `_headers` / Pages Function. Phase CHỈ đụng studio thì chỉ
  `build:studio` + deploy studio (không deploy Pages trò chơi).
- Logic mới: hàm THUẦN `src/loi/` (hoặc `src/studio/trinh-sua.ts` với editor) + vitest. Gói khởi động trò chơi <= 300 kB gzip: module
  bảo mật nặng (làm rối, phát hiện) `import()` trễ sau mốc tương tác.
- MIGRATION: số `000N` lấy LÚC LÀM (`ls workers/api/migrations`) - G2 cũng định dùng số kế tiếp; không đặt cứng số trong kế hoạch.
- SemVer: mỗi phase phát hành tăng MINOR (`package.json`), sửa nóng tăng PATCH.

## 1. Yêu cầu (23/10)
1. **Bảo mật toàn dự án** (`3d.`, `/tham-quan`, `/nhung`, `studio3d.` mọi trang): chống sao chép ảnh / chữ / tài nguyên, chặn chuột phải,
   phím lưu / xem nguồn / in, phát hiện DevTools -> màn đen, làm rối mã, ngăn phần mềm / terminal can thiệp dữ liệu.
2. **Thuỷ vân** "BẢN THỬ KỸ THUẬT" + phiên bản, nghiêng, trên `/tham-quan`; quản trị bật / tắt + chỉnh ở studio. Khi phát hiện DevTools
   hoặc phần mềm / terminal gọi IP / tên miền của trò chơi thì thuỷ vân TỰ HIỆN cho thiết bị / IP đó.
3. **Giám sát người chơi** ở studio: tài khoản, cách đăng nhập, mã thiết bị, IP, tạo / sửa / xoá; lọc online / offline / bị khoá / bị tố
   cáo...; chặn IP; nhật ký an ninh; tài khoản studio.
4. **Cây**: dùng mô hình trong `mo-hinh-3d/`, bỏ trùng, đặt vào thư mục chuyên nghiệp.
5. **World Editor** `studio3d.xanuicam.vn/studio`: ribbon nhiều thẻ kiểu phần mềm thiết kế; chọn đỉnh / cạnh / mặt rồi kéo / lật /
   co giãn; tách tuyến (vd "Hàng pin mặt trời": xoá nút giữa -> hai tuyến); sửa lỗi Ctrl+C / Ctrl+V; nhập tài nguyên CAD.

### 1.1 Sự thật kỹ thuật đã nói với người dùng (đừng hứa khác)
- KHÔNG có bảo vệ tuyệt đối cho thứ chạy trên máy người chơi (tài liệu 20261014 mục 0 / 17). Mục tiêu: tốn công, dễ phát hiện, dễ truy vết.
- Alt+F (menu trình duyệt), menu "Công cụ khác > Công cụ nhà phát triển", `view-source:`, curl: trang KHÔNG chặn được. F12 /
  Ctrl+Shift+I chỉ chặn được một phần (tuỳ trình duyệt).
- Trình duyệt KHÔNG cho biết phần mềm quay / chụp màn hình đang chạy, KHÔNG đọc được IMEI / serial. Thay bằng: thuỷ vân VẼ SẴN khi bật
  -> mọi ảnh / video đều mang nó + MÃ TRUY VẾT tra ngược ở studio.
- Phát hiện DevTools là ƯỚC ĐOÁN (có dương tính giả: cửa sổ hẹp, zoom, DevTools tách cửa sổ) -> luôn có CÔNG TẮC ở studio.

### 1.2 Hiện trạng đã có (không làm lại)
- Bản build: esbuild `drop: ['console','debugger']`, `legalComments: 'none'`, `sourcemap: false`; cổng `tools/kiem-tra/ve-sinh.mjs` quét
  comment JS / CSS / HTML, `.map`, bí mật, đường dẫn máy dev; `LICENSES.md` đi kèm (nghĩa vụ giấy phép - tài liệu 20261014 mục 5.3).
- CSP chặt (`public/_headers`, không `unsafe-eval`), HSTS, X-Frame-Options, Permissions-Policy. Studio sau Cloudflare Access + vai trò D1.
- Chặn chuột phải trên `#vung` (`src/main.ts:617`). Bảng `tin_hieu` (0005) + `/api/tin-hieu` ghi tín hiệu bất thường (chỉ ghi).
- Danh tính: `thiet_bi` (mã ngẫu nhiên 128 bit, cookie `tb` ký HMAC), `tai_khoan` (Google), `to_cao`, `khang_nghi`, khoá có hạn,
  giới hạn tần suất theo IP ĐÃ BĂM (`gioi_han`). Studio quản trị: thẻ Giám sát (tố cáo + kháng nghị), Người dùng (vai trò), Nhật ký.
- Editor: Ctrl+C / Ctrl+V, Ctrl+D, tách / gộp đường vẽ mới, tách vùng, gizmo mô hình, rải cây, đo đạc, phím đổi được.
- Cây trong trò chơi: `dua`, `xoai`, `tre`, `cay-rung` (bản 19/10 trong `public/models/`).

### 1.3 Nguyên nhân lỗi Ctrl+C / Ctrl+V (rà 23/10)
- `danBanSao` (`src/studio/trinh-sua.ts:261`) chỉ xử lý `them-duong`, `them-nha`, `vung`, `them`; mọi loại khác (`ha-tang` - gồm Hàng
  pin mặt trời -, `cong-trinh`, `cong-trinh-ts`, `bien-bao`, `hu-hong`, `rai`, `net-co`, `san-nen`, `son-dat`, `luoi-cao`, `chen-dinh`)
  trả `null` -> `dan()` (`src/studio/main.ts:2557`) IM LẶNG không làm gì.
- `dan()` cũng im lặng khi `conTro` null (con trỏ đang trên bảng, không trên địa hình) và chỉ chép được MỘT đối tượng (bỏ qua chọn
  nhiều). Bản sao chỉ sống trong biến (mất khi tải lại trang).
- "Tách tại đỉnh chọn" chỉ có cho `them-duong` (`src/studio/main.ts:1585`) - `ha-tang` chưa tách được.

## 2. Chốt
| Câu hỏi | Chốt 23/10/2026 |
|---|---|
| Mức chống sao chép | **MẠNH CÓ CÔNG TẮC** (thay dòng "Chống sao chép" QUYET_DINH 15/10): chặn chuột phải / bôi đen / kéo ảnh / Ctrl+S,U,P,C ngoài ô nhập ở MỌI trang; phát hiện DevTools -> phủ màn đen "Đóng công cụ nhà phát triển để tiếp tục" + ghi log máy chủ; quản trị bật / tắt TỪNG LỚP, theo TỪNG trang (trò chơi / giới thiệu / nhúng / studio) ở studio. Làm rối mã CHỌN LỌC (phần nạp trễ, không đụng vòng lặp khung hình, không vượt ngân sách gói khởi động). |
| Thuỷ vân - nội dung | Dòng 1 "BẢN THỬ KỸ THUẬT" (sửa được), dòng 2 `v0.x.y · build YYMMDD.sha`, dòng 3 MÃ TRUY VẾT 8 ký tự `#K7Q2-M9XA` gắn PHIÊN chơi (không hiện IP lên màn hình). Studio có công cụ "Tra mã thuỷ vân" -> thiết bị / tài khoản / IP / trình duyệt / HĐH / thời điểm. |
| Thuỷ vân - kiểu | CẢ HAI, quản trị chọn: lặp chéo toàn màn hoặc một dòng lớn giữa màn; độ mờ, góc nghiêng, nội dung dòng 1, trang áp dụng. Chế độ: Tắt / Bật / TỰ ĐỘNG (chỉ hiện cho thiết bị / IP có tín hiệu DevTools hoặc gọi API bằng phần mềm / terminal). Ảnh / phim từ chế độ Ảnh / Phim trong game được IN thuỷ vân khi đang hiện. |
| IP | IP THÔ lưu **90 ngày** rồi băm (thay "30 ngày" QUYET_DINH 15/10); kèm quốc gia + nhà mạng (ASN) từ `request.cf` (miễn phí). Cập nhật Chính sách riêng tư trong trò chơi ở cùng phase. |
| Giám sát | ĐỦ 4 nhóm: (1) người chơi & thiết bị (lọc online / offline / khoá / tố cáo / mới / cùng IP / nghi DevTools; sửa tên, khoá có hạn, xoá, đá khỏi phòng, CSV); (2) chặn IP / CIDR / quốc gia có hạn ở Worker api + phong; (3) nhật ký an ninh + biểu đồ theo giờ + ngưỡng cảnh báo (banner trong studio, không dịch vụ trả phí); (4) tài khoản studio (email Access, IP, lần cuối, thao tác, thu hồi vai trò). |
| Cây | THAY 4 cây bằng bản `mo-hinh-3d/cay-2/` (chi tiết hơn, < 900 tam giác / cây). Bản `cay-1` BỎ (trùng loài). Nguồn + script dời vào `tools/tai-nguyen/nguon/cay/`, qua pipeline Meshopt + manifest có hash. |
| Thứ tự | Sửa lỗi studio TRƯỚC rồi xen kẽ (mục 3). |
| Editor ưu tiên | Ribbon + chọn ĐỈNH / CẠNH / MẶT trước; outliner, nhập CAD, địa hình nâng cao sau. |
| Nhập CAD (0 đồng) | DXF (bộ đọc JS), OBJ / glTF (three.js), 3DM Rhino (`rhino3dm` WASM, nạp trễ CHỈ trong studio). SKP / DWG: KHÔNG có bộ đọc web miễn phí hợp lệ -> hướng dẫn xuất DAE / GLB / DXF từ SketchUp / AutoCAD. IFC (`web-ifc`) P2, chỉ khi còn sức. |

## 3. Thứ tự CHUNG (thay mục 2 dòng "Thứ tự" của kế hoạch G)
S0 (xong) -> **E0** -> **B1** -> U1 -> U2 -> U3 -> U4 -> U5 (kế hoạch `KE_HOACH_TRAI_NGHIEM_U_23_10.md`, chèn 23/10) -> **B2** -> **B3** -> **Q1** -> **Q2** -> **T1** -> G2 -> G3 -> **E1** -> **E2** -> **E3** -> **E4** -> **E5** ->
O3 -> O4 -> O5? -> O6 -> O7 -> M1 -> M2 -> O8 (nghiệm thu chung, thêm KPI B / Q / E) -> N1 (tuỳ chọn). V2 chen vào khi ubnd mở phiếu GIAI ĐOẠN 2.

## 4. Các phase
| Phase | Nội dung | Kiểm / phát hành |
|---|---|---|
| **S0** | (phiên 23/10) Rà hiện trạng + hai lượt hỏi + kế hoạch này + cập nhật QUYET_DINH. | không phát hành |
| **E0** | SỬA DÁN + TÁCH TUYẾN. (a) `danBanSao` THUẦN cho MỌI loại `LOAI_TAO` có hình / vị trí (dời mọi toạ độ: `diem`, `vong`, `lo`, `x/z`, tâm cọ...; loại không dời được như `do-cao` / `luoi-cao` thì báo lý do), test bảng đủ loại. (b) Chép / dán NHIỀU đối tượng (giữ vị trí tương đối, tâm nhóm), dán = MỘT bước hoàn tác, chọn sẵn bản dán. (c) `conTro` null -> dán ở tâm khung nhìn (raycast giữa màn) + LUÔN báo kết quả (`Đã dán N đối tượng` / lý do). (d) Bộ nhớ tạm sống qua tải lại: `sessionStorage` JSON có phiên bản lược đồ (không dùng clipboard hệ thống - tránh xin quyền). (e) Đối tượng sinh từ OSM (đường / nhà gốc) chép được bằng cách tạo bản sao `them-*` như `saoDuongSinh`. (f) `ha-tang`: "Tách tại đỉnh chọn" (hàm chung cho mọi tuyến), "Xoá ĐOẠN chọn" (bấm cạnh giữa hai đỉnh -> hai tuyến, giữ thuộc tính), "Xoá đỉnh giữa" giữ một tuyến; tuyến < 2 điểm sau khi xoá thì bỏ. | vitest (`dan-ban-sao`, `tach-tuyen`) + `tools/thu/dot-e0.mjs` (vẽ hàng pin, Ctrl+C / Ctrl+V với con trỏ trên địa hình và trên bảng, chọn nhiều, tách đoạn giữa -> 2 tuyến, hoàn tác) -> studio |
| **B1** | THUỶ VÂN + MÃ TRUY VẾT + CẤU HÌNH BẢO MẬT. Migration: `cau_hinh` (khoa PK, gia_tri JSON, sua_boi, sua_luc) + `truy_vet` (ma PK 8 ký tự Crockford base32, thiet_bi_id, tai_khoan_id, ip, quoc_gia, asn, ua, he_dieu_hanh, trinh_duyet, trang, tao_luc; cron xoá > 90 ngày). Worker: `GET /api/cau-hinh-bao-mat` (công khai, cache 60 s, CHỈ trường hiển thị) - Pages Function thêm ĐÚNG tuyến này; `POST /api/truy-vet` (cookie `tb`, giới hạn tần suất) trả mã cho phiên; `/api/studio/cau-hinh/:khoa` (vai trò quản-trị, ghi `nhat_ky`). Lõi THUẦN `src/loi/thuy-van.ts`: bố cục lưới chéo / dòng giữa theo kích thước khung + góc + chuỗi (test). Trò chơi `src/giao-dien/thuy-van.ts`: lớp `canvas` phủ toàn màn `pointer-events: none`, vẽ lại khi đổi cỡ (không vẽ mỗi khung), z-index trên HUD dưới hộp thoại; tự vẽ lại nếu phần tử bị gỡ / ẩn (MutationObserver, giới hạn tần suất); chế độ Ảnh / Phim in thuỷ vân vào ảnh / khung phim khi đang hiện. Studio quản trị thẻ "Bảo mật": chế độ Tắt / Bật / Tự động, kiểu lặp / giữa, độ mờ 3-30 %, góc -45..45°, dòng 1, trang áp dụng (trò chơi / giới thiệu / nhúng / studio), xem trước trực tiếp; công cụ "Tra mã thuỷ vân". Thuỷ vân cả trên studio (đọc cùng cấu hình). | vitest + `dot-b1.mjs` (bật / tắt từ studio dev -> trò chơi đổi sau tải lại; ảnh chụp chế độ Ảnh có thuỷ vân; tra mã ra đúng thiết bị) + xem trước Pages (Pages Function) -> Worker (migrations --remote) + Pages + studio |
| **B2** | CHỐNG SAO CHÉP + DEVTOOLS + LÀM RỐI. (a) `src/bao-ve/` (module nạp trễ, dùng chung trò chơi / giới thiệu / nhúng / studio): chặn `contextmenu`, `selectstart`, `dragstart` (ảnh / canvas), `copy` / `cut` ngoài ô nhập; phím Ctrl/Cmd+S,U,P,Shift+I/J/C, F12 (cố gắng - ghi rõ không đảm bảo); CSS `user-select: none` trừ ô nhập; `@media print { body { visibility: hidden } }`; ảnh `draggable=false`. Mọi lớp đọc cấu hình B1 (bật / tắt từng lớp, từng trang). (b) Phát hiện DevTools: lõi THUẦN `src/loi/phat-hien-devtools.ts` chấm điểm nhiều tín hiệu có trễ (chênh outer / inner có xét zoom + thanh công cụ + điện thoại, tín hiệu getter của đối tượng in qua console gián tiếp - esbuild `drop` xoá `console.*` trực tiếp nên gọi qua tham chiếu, đo thời gian), ngưỡng + hysteresis + bỏ qua iOS / Android (không có DevTools tại chỗ) -> test bảng ca dương tính giả. Phát hiện -> màn đen phủ + dừng vòng lặp vẽ + tắt âm, gỡ khi DevTools đóng; gửi `tin_hieu` loại `devtools`; bật thuỷ vân Tự động. (c) Làm rối: `javascript-obfuscator` (devDependency, miễn phí) qua plugin Rollup `renderChunk` CHỈ cho chunk nạp trễ của mình (studio, bảo vệ, hộp thoại...), tùy chọn an toàn CSP (`stringArray` + base64, KHÔNG `selfDefending` / `debugProtection` / `evaluate` - các tùy chọn đó cần `Function`/eval, vi phạm CSP), không đụng three.js / Rapier / vòng lặp khung hình; đo kích thước + FPS trước / sau (`npm run kpi`). (d) `ve-sinh.mjs`: thêm kiểm chunk rối đúng danh sách + vẫn 0 comment. | vitest + `dot-b2.mjs` (chuột phải / Ctrl+S / bôi đen bị chặn ngoài ô nhập, vẫn gõ được ô chat / tìm; mở DevTools giả bằng CDP + cửa sổ hẹp -> màn đen + tín hiệu; khung 390x844 không bị dương tính giả) + xem trước Pages (CSP thật!) -> Pages + studio |
| **B3** | MÁY CHỦ: PHÁT HIỆN PHẦN MỀM / TERMINAL + CHẶN IP. Lõi THUẦN `src/loi/khach-la.ts` (dùng chung Worker): chấm điểm yêu cầu (thiếu `Sec-Fetch-*` / `Origin` ở tuyến ghi, UA curl / wget / python / Go / headless, `cf.botManagement` nếu có ở gói miễn phí, tần suất bất thường). Worker api + phong: ghi `su_kien_an_ninh` (migration: loai, muc, ip, thiet_bi_id, tuyen, ua, chi_tiet, luc; cron 90 ngày) - tuyến ĐỌC công khai vẫn trả (không phá trình duyệt cũ) nhưng gắn cờ IP / thiết bị -> thuỷ vân Tự động bật cho họ; tuyến GHI từ khách lạ -> 403. Bảng `chan_ip` (ip / cidr / quoc_gia, het_han, ly_do, boi) kiểm ở ĐẦU Worker api + phong (bộ đệm trong isolate 60 s, không đọc D1 mỗi yêu cầu) -> 403 / đóng WebSocket 4003; trang trò chơi hiện "Kết nối bị chặn" + mã. Tiêu đề: thêm `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy` cho `/models/*` + `/data/*` (chống nhúng tài nguyên chéo trang - thử `/nhung` trước), kiểm `_headers` studio đủ như trò chơi. Ghi `docs/BAO_MAT.md` (mô hình đe doạ thu gọn, quy trình ứng phó sự cố, việc người dùng tự bật ở dashboard Cloudflare miễn phí: Bot Fight Mode, WAF managed free, HSTS preload). | vitest (khach-la, chan-ip CIDR v4 / v6) + `dot-b3.mjs` (curl tuyến ghi -> 403 + sự kiện; IP bị chặn -> trang báo; phòng chơi từ chối) -> Worker api + phong + Pages |
| **Q1** | GIÁM SÁT NGƯỜI CHƠI & THIẾT BỊ. Migration: `truy_cap` (thiet_bi_id, ip, ip_bam, quoc_gia, asn, he_dieu_hanh, trinh_duyet, phien_ban, luc - gộp theo (thiết bị, IP, ngày) để nhỏ) + cột tóm tắt trên `thiet_bi` (ip_cuoi, quoc_gia, he_dieu_hanh, phien_ban, xoa_luc); cron: > 90 ngày -> xoá `ip` thô giữ `ip_bam`. Ghi ở `/api/toi` + `/api/thiet-bi` + nối phòng. ONLINE: Durable Object phòng báo danh sách kết nối qua Service Binding (miễn phí) `GET /noi-bo/truc-tuyen` có khoá chung -> Worker api gộp. Studio thẻ "Người chơi": bảng phân trang phía máy chủ, tìm (tên / mã / IP / email Google), bộ lọc online / offline / bị khoá / bị tố cáo / mới 24 h / cùng IP / nghi DevTools / bị chặn / theo HĐH / trình duyệt / quốc gia / phiên bản; chi tiết một thiết bị (lịch sử IP, tố cáo, tín hiệu, mã truy vết, phiên); thao tác: sửa tên, khoá có hạn, mở khoá, đá khỏi phòng (DO đóng 4009), xoá thiết bị (xoá mềm + dọn dữ liệu cá nhân), chặn IP của nó (B3), chọn nhiều + thao tác hàng loạt, xuất CSV. Mọi thao tác ghi `nhat_ky`. Chính sách riêng tư trong trò chơi: IP 90 ngày, mục đích, quyền yêu cầu xoá. | vitest (lọc / phân trang / băm) + `dot-q1.mjs` (2 người chơi giả -> online 2; đá 1 -> online 1 + màn báo; khoá -> người chơi thấy lý do) -> Worker api + phong + studio + Pages |
| **Q2** | NHẬT KÝ AN NINH + TÀI KHOẢN STUDIO. Studio thẻ "An ninh": dòng sự kiện (`su_kien_an_ninh` + `tin_hieu` + đăng nhập + khoá / đá / chặn) lọc theo loại / mức / IP / thiết bị / thời gian, biểu đồ cột theo giờ 7 ngày (SVG tự vẽ, không thư viện), ngưỡng cảnh báo cấu hình được (`cau_hinh`) -> banner đỏ đầu studio + đếm trên thẻ; quản lý danh sách `chan_ip` (thêm / sửa hạn / gỡ). Thẻ "Tài khoản studio": ghi đăng nhập studio (email Access, IP, quốc gia, UA, lúc - lần đầu mỗi ngày mỗi IP), lần cuối, số thao tác (từ `nhat_ky`), thu hồi vai trò (đã có - gộp vào). Thanh cuộn kiểu trò chơi (nếu G3 chưa làm thì để G3). | vitest + `dot-q2.mjs` (sinh sự kiện -> biểu đồ + banner vượt ngưỡng; chặn / gỡ IP) -> Worker + studio |
| **T1** | CÂY cay-2. Dời `mo-hinh-3d/cay-2/{dua,xoai,tre,cay-rung}.glb` + `tao_cay.py` -> `tools/tai-nguyen/nguon/cay/` (ghi nguồn + giấy phép vào `LICENSES.md` / README thư mục); kiểm theo `HUONG_DAN_TAI_NGUYEN_3D.md` (tên lưới, trục, gốc ở chân, < 900 tam giác, chiều cao); chạy pipeline tài nguyên -> `public/models/<ten>.<hash>.glb` + manifest; xoá bản băm cũ; chụp so sánh trước / sau (rừng + phum sóc) xem tận mắt. `cay-1` + `mo-hinh-3d/` gỡ khỏi gốc repo SAU KHI T1 phát hành (người dùng đã cho phép chọn lọc). Kiểm ngân sách byte tải (cây nạp trễ) + FPS rải cây (`npm run kpi`). Thư viện studio tự nhận (cùng mã). Lưu ý O3 (impostor cây) dựng từ bản MỚI. | vitest (manifest) + `dot-t1.mjs` (cây hiện, không lỗi nạp) -> Pages + studio |
| **E1** | RIBBON. Thay thanh trên studio bằng ribbon nhiều thẻ kiểu AutoCAD / SketchUp: Trang chủ (chọn, hoàn tác, chép / dán, xuất bản), Vẽ (điểm, đường, vùng, nhà, công trình, hạ tầng), Sửa (di chuyển, xoay, co giãn, lật, mảng, tách, gộp, căn / phân bố), Địa hình (cọ, sơn, san nền, rải cây), Đối tượng (mô hình, thư viện, biển báo, hư hỏng), Đo đạc, Xem (2D / 3D, lớp, nền, lưới, góc nhìn, ẩn giao diện), Xuất bản (nháp / duyệt / phiên bản / vấn đề), Cài đặt (phím, bắt điểm, đơn vị). Nhóm có nhãn, nút lớn / nhỏ, tooltip có phím tắt, thu gọn ribbon (Ctrl+F1), "thanh tuỳ chọn công cụ" đổi theo công cụ (thay phần bảng trái hiện có). Registry THUẦN `src/studio/ribbon-ds.ts` (mã, nhãn, nhóm, phím, điều kiện bật) - test không trùng phím / không mồ côi. Điện thoại: ribbon cuộn ngang. Đọc 20261019 mục 4.4. | vitest + `dot-e1.mjs` (mọi nút ribbon gọi đúng công cụ cũ; phím tắt giữ nguyên; 3 khung) -> studio |
| **E2** | CHỌN ĐỈNH / CẠNH / MẶT + BIẾN ĐỔI. Chế độ chọn thành phần (phím 1 / 2 / 3 khi đang sửa, như Blender): đỉnh, cạnh (đoạn), mặt (nhà / công trình / vùng: mặt bằng + mặt đứng). Thao tác: kéo (bắt điểm), lật (mirror) theo trục X / Z / đường tự vẽ, co giãn theo tâm / theo điểm neo, xoay quanh điểm, đẩy mặt (đổi chiều cao / lùi mặt đứng của nhà tham số), xoá đỉnh / cạnh (tách tuyến - dùng hàm E0), chèn đỉnh, mảng tuyến tính / tròn, căn / phân bố. Hàm THUẦN trong `src/loi/bien-doi-hinh.ts` (test đối xứng, bảo toàn diện tích khi lật, không tự cắt). Gizmo cho phần chọn. Đọc 20261019 mục 4.3 (Gizmo). | vitest + `dot-e2.mjs` -> studio |
| **E3** | OUTLINER + LỚP + NHÓM. Cây phân cấp theo loại / lớp / nhóm, ẩn / hiện, khoá, cô lập, đổi tên tại chỗ, kéo thả, bấm bay tới; chọn theo loại / lớp, chọn tất cả cùng loại; nhóm / rã nhóm (thao tác mới trong patch, tương thích ngược). Bảng thống kê bấm để lọc. Đọc 20261019 mục 4.4 (Bảng trái). | vitest + `dot-e3.mjs` -> studio |
| **E4** | NHẬP CAD / GIS. DXF (bộ đọc JS nạp trễ: LINE, LWPOLYLINE, POLYLINE, 3DFACE, INSERT đơn giản; ánh xạ lớp -> loại đường / vùng / hạ tầng), OBJ + MTL, 3DM (`rhino3dm` WASM nạp trễ chỉ studio - kiểm CSP studio có `wasm-unsafe-eval`), GeoJSON / KML. Quy trình: kiểm (dung lượng, tam giác) -> chuẩn hoá (đơn vị, Y-up, gốc) -> tối ưu (Meshopt sẵn có) -> báo cáo trước / sau. Hướng dẫn SKP / DWG -> DAE / GLB / DXF. Đọc 20261019 mục 4.3 (Nhập). | vitest (bộ đọc DXF với tệp mẫu nhỏ) + `dot-e4.mjs` -> xem trước studio (WASM) -> studio |
| **E5** | ĐỊA HÌNH + DỮ LIỆU NÂNG CAO (chốt lại phạm vi khi tới, theo 20261019 mục 4.1 / 4.5 còn thiếu): nhập / xuất heightmap PNG 16-bit, thả nước theo mực, tự lưu IndexedDB khi mất mạng, so sánh hai phiên bản mức đối tượng. | chốt khi tới |

## 5. Bẫy đã biết
- Màn đen DevTools KHÔNG được khoá người chơi thật: luôn có công tắc studio (mặc định khi phát hành B2: BẬT ghi tín hiệu, màn đen BẬT
  chỉ trên máy tính; theo dõi `tin_hieu` 48 h đầu, nhiều dương tính giả thì tắt màn đen bằng công tắc - không cần deploy).
- `console.*` bị esbuild xoá ở bản build: mẹo phát hiện qua console phải gọi gián tiếp, và `ve-sinh.mjs` đang cấm `console.` - thêm ngoại
  lệ CÓ KIỂM SOÁT đúng một chỗ (hoặc dùng cách khác), đừng nới cổng.
- `javascript-obfuscator` tuỳ chọn `selfDefending` / `debugProtection` / `stringArrayEncoding: rc4` sinh `Function(...)` -> CSP chặn ->
  trắng trang CHỈ trên Pages (bài học KTX2 16/10). Thử xem trước Pages bắt buộc.
- Thuỷ vân là lớp DOM / canvas: người có DevTools gỡ được - nên B1 tự vẽ lại + B2 màn đen; ảnh chụp từ chế độ Ảnh in thuỷ vân VÀO điểm ảnh.
- IP thô là dữ liệu cá nhân: chỉ vai trò `giam-sat` / `quan-tri` xem; không log IP ra Worker log; CSV có cảnh báo.
- Chặn IP dùng NAT chung (cả trường / quán) - mặc định có hạn (24 h), hiện số thiết bị dùng chung IP trước khi chặn.
- Service Binding api <-> phong: hai Worker deploy riêng; thêm binding vào `workers/api/wrangler.toml`, deploy phong TRƯỚC.
- Tuyến công khai mới (`/api/cau-hinh-bao-mat`, `/api/truy-vet`) phải thêm ĐÚNG vào Pages Function `functions/api/[[path]].js`.
- Dán nhiều đối tượng: mã mới phải không đụng mã cũ (dùng `soLonNhat` sẵn có theo tiền tố từng loại).

## 6. Tiến độ
| Phase | Trạng thái | Ghi chú |
|---|---|---|
| S0 | XONG 23/10 | Kế hoạch này; QUYET_DINH cập nhật dòng Chống sao chép + Giám sát (IP 90 ngày). |
| E0 | XONG 23/10 (PR #3 merge e408879, studio 25a5d052) | `danBanSao` chung mọi loại (qua `banSaoOp` + `dichOp` của `chon-nhieu.ts`; `chen-dinh` / `cong-trinh` báo lý do), `danNhieu` một bước hoàn tác, `sessionStorage` lược đồ v1, chép đường / nhà OSM, dán giữa khung nhìn khi con trỏ ngoài bản đồ. Tuyến: `tachTuyen` / `xoaDoan` / `xoaDinhTuyen` chung đường mới + hạ tầng; BẤM chấm giữa đoạn = chọn đoạn (kéo vẫn thêm đỉnh). Sửa kèm: `viTriOp` thiếu `rai`, `dichOp` / `xoayOp` không dời `lo` của vùng. vitest `dan-ban-sao` + `tach-tuyen`, `dot-e0.mjs` 17/17, `dot9-q16` hồi quy đạt. |
| B1 | CODE XONG 23/10 (PR, chờ merge + phát hành Worker / Pages / studio) | Migration `0017_thuy_van_truy_vet.sql` (`cau_hinh.sua_boi` + `truy_vet`); `workers/api/src/bao-mat.ts`: `GET /api/cau-hinh-bao-mat` (bộ đệm 60 s), `POST /api/truy-vet` (Origin + giới hạn 20/phút/IP; `tuDong` = thiết bị có `tin_hieu` webdriver / tu-dong / devtools 7 ngày), studio `GET/PUT cau-hinh/bao-mat` (khoá D1 `bao_mat`, sửa: Quản trị), `POST truy-vet` (mã phiên studio gắn `access:<email>`), `GET truy-vet/:ma` (Quản trị / Giám sát, ghi nhật ký), cron 90 ngày; `/api/tin-hieu` nhận thêm loại `devtools` cho B2. Lõi `src/loi/thuy-van.ts`, lớp `src/giao-dien/thuy-van.ts` (nạp trễ, `!important` + MutationObserver + kiểm 3 s), in vào ảnh nhanh / chế độ Ảnh / Phim (canvas ghép `sauVe`), gắn trò chơi / nhúng / studio / trang giới thiệu (`src/gioi-thieu.ts` - gói đầu tiên của trang, G2 mở rộng). Thẻ studio Bảo mật + Tra mã; chính sách riêng tư trong Cài đặt (IP 90 ngày). vitest `thuy-van` 15, `dot-b1.mjs` 15/15, xem trước bf5e7128 (CSP thật, 0 lỗi). Mặc định khi chưa cấu hình: BẬT, lặp, mờ 8 %, chỉ trò chơi. |
| B2 | CHƯA | |
| B3 | CHƯA | |
| Q1 | CHƯA | |
| Q2 | CHƯA | |
| T1 | CHƯA | |
| E1-E5 | CHƯA | |
