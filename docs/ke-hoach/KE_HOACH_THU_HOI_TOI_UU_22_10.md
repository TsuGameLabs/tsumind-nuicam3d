# Kế hoạch THU HỒI BẢN ĐỒ NHÚNG (mã V) + TỐI ƯU ĐỒ HOẠ TOÀN DIỆN (mã O) - yêu cầu người dùng 22/10/2026

> THỨ TỰ MỚI 22/10/2026 khuya: kế hoạch `KE_HOACH_NANG_CAP_TOAN_DIEN_22_10.md` (G1-G3 giao diện TRƯỚC, rồi O3-O7, M1-M2 mạng, O8 chung).
> Trạng thái: ĐÃ CHỐT 22/10/2026 tối (một lượt hỏi, mục 2). Người dùng UỶ QUYỀN agent tự làm hết tới 100% (commit / push / merge / wrangler
> deploy), tự chọn giải pháp tối ưu (tiêu chí: tinh - gọn - nhẹ - mạnh, 0 ĐỒNG).
> THAY kế hoạch U (`KE_HOACH_GON_BAN_DO_22_10.md`): phần U dành cho bên nhúng DỪNG theo phiếu ubnd HG3D-1022-204449. Nhánh `u1-gon-ban-do`
> giữ trên origin làm KHO LƯU (không merge) - chỉ chép cơ chế `3d=0` sang V1.
> Nguồn: (1) phiếu ubnd HG3D-1022-204449 (giai đoạn 1 + 2); (2) tài liệu `20261021-yeu-cau-ky-thuat-toi-uu-3d-xanuicam.md` (gốc repo, không commit).

## 0. Cách làm việc
- MỖI PHASE MỘT PHIÊN. Đầu phiên: `AGENTS_KICKOFF.md` mục 2 -> đọc tệp này mục 0-3 + ĐÚNG phase của mình (không nạp kế hoạch cũ).
- Cuối phase: `npm run kiem-tra-phat-hanh` xanh + bài thử của phase -> commit (stage TỪNG đường dẫn) -> merge `main` -> phát hành (Pages, và
  studio / Worker nếu phase đụng) -> đo bản phục vụ -> ghi mục 5 -> `./agents.sh log` -> tắt Monitor / tiến trình nền của CHÍNH phiên
  (`fuser -k 3010/tcp`, Chromium theo PID) -> unlock -> PHIẾU BÀN GIAO trỏ phase kế -> ĐÓNG PHIÊN.
- Tiết kiệm lượt chạy: một lượt `kiem-tra-phat-hanh` cuối phase (giữa chừng chỉ `type-check` + `vitest <tệp>`); bài thử trình duyệt chỉ chạy
  NHÓM của phase; bản xem trước Pages CHỈ khi đổi bộ nạp / worker / wasm / CSP / _headers.
- 0 ĐỒNG: Cloudflare Pages / Workers / D1 / R2 hạn mức miễn phí; thư viện mã nguồn mở; không dịch vụ đo / CDN trả phí, không tải dữ liệu
  benchmark của bên thứ ba lúc chạy.
- Logic mới: hàm THUẦN `src/loi/` + vitest; lớp three.js chỉ dựng hình; không cấp phát trong vòng lặp khung hình; gói khởi động <= 300 kB gzip.

## 1. Yêu cầu
### 1.1 Mã V - thu hồi bản đồ đã chia sẻ cho ubnd (trungtamdieuhanh.)
ubnd tự làm bản đồ 2D nội bộ (MapLibre + PMTiles, trang `/quan-ly-ban-do`), BỎ HẲN iframe `3d.xanuicam.vn/nhung` ở mọi trang. Production
ubnd VẪN đang nhúng ở 5 chỗ (PR #1090 đã merge 22/10 06:18) và hồ sơ ấp đọc ranh 7 ấp qua `/api/ban-do/v1/ap` tới khi xong G2a / G3.
### 1.2 Mã O - tối ưu theo tài liệu kỹ thuật 21/10 (áp cho `/tham-quan` + `studio3d.`)
KPI mục 1 của tài liệu (Low / Mid / High): FPS di chuyển >= 30 / 45 / 60; TTI 4G <= 5 / 3 / 2 s; tải lần đầu <= 5 / 8 / 12 MB; lượt vẽ
<= 100 / 200 / 300; tam giác <= 150 k / 400 k / 1 M; bộ nhớ GPU <= 150 / 300 / 500 MB; không sập vì hết bộ nhớ. Hạng mục 2.1-2.10.

## 2. Chốt
| Câu hỏi | Chốt 22/10/2026 |
|---|---|
| Lịch thu hồi | TẮT 3D NGAY cho bên nhúng, GIỮ 2D tới phiếu GIAI ĐOẠN 2 của ubnd (không làm vỡ 5 trang ubnd). |
| Nhánh U1 | Lấy phần cần (cơ chế `3d=0`), bỏ phần làm riêng cho ubnd (kính lúp, chọn ấp cục bộ, nhãn mờ, sương xa, tạm thả lớp...): nhánh giữ trên origin. |
| /nhung sau giai đoạn 2 | (agent, được uỷ quyền) GỠ HẲN: trang `/nhung` + `/nhung-choi` + SDK `sdk/` + trang Chia sẻ / nút "Xem như bản đồ nhúng" của studio + CORS `/api/ban-do/v1`. Không còn bên nhúng nào - giữ là nợ bảo trì. |
| Cách tắt 3D | (agent) Khung bị nhúng: 3D chỉ có khi nguồn cha XÁC ĐỊNH được là studio / localhost (`location.ancestorOrigins`); không xác định (ubnd đặt `referrerpolicy=no-referrer`, Firefox) = CHỈ 2D (đóng khi lỗi). Mở trực tiếp (không khung) vẫn có 3D. `3d=0` ép 2D. |
| detect-gpu | (agent) KHÔNG dùng: tải bảng benchmark từ CDN lúc chạy (bên thứ ba, CSP). Tự làm: chuỗi GPU (`WEBGL_debug_renderer_info`) + bộ nhớ / lõi / cảm ứng + đo 3 s đầu. |
| WebGPU / OffscreenCanvas | (agent) KHÔNG làm đợt này: WebGL2 là nền; ghi lý do ở báo cáo O8. |
| KTX2 | (agent) Không bộ giải mã Basis lúc chạy (eval, CSP - treo production 16/10). Nếu O1 đo thấy bộ nhớ GPU vượt: CHUYỂN MÃ SẴN lúc dựng sang định dạng GPU (ASTC / ETC2 / BC) -> tệp `.ktx2` không siêu nén, nạp thẳng `CompressedTexture`, WebP dự phòng. |
| Bake | (agent) Nướng AO + ánh sáng trời vào MÀU ĐỈNH (Blender, lúc dựng) - mô hình hiện dùng màu đỉnh: 0 byte ảnh, 0 bộ nhớ GPU thêm. |

## 2b. Hiện trạng (đã có - KHÔNG làm lại)
3 mức đồ hoạ + Tự động (`src/loi/chat-luong.ts`, chỉ HẠ); Meshopt + lượng tử hoá + tên tệp có mã băm (`tools/tai-nguyen/dung.mjs`); studio nhập
mô hình trong trình duyệt -> LOD 100/40/12 + Meshopt + báo cáo (`src/studio/nhap-mo-hinh.ts`) và trò chơi dựng `THREE.LOD` (`src/tai-nguyen/quan-ly.ts`);
cây `InstancedMesh` theo ô 480 m + ẩn ô xa (`src/the-gioi/cay.ts`); địa hình LOD theo `heSoLod`; Service Worker + cache; tạm dừng khi ẩn thẻ;
`webglcontextlost` chỉ báo lỗi (chưa khôi phục); Cloudflare tự Brotli + HTTP/2-3.

## 3. Các phase
| Phase | Nội dung | Kiểm / phát hành |
|---|---|---|
| **V1** | Nhánh `v1-thu-hoi-3d` từ main: chép `ba` (`3d=0`) từ U1 vào `src/loi/nhung.ts` + `src/nhung/main.ts` (ẩn nút 3D, từ chối `datCheDo('3d')`, tắt Thả nhân vật, `che-do=3d` bị bỏ qua); hàm thuần `cho3dTheoNguon` (khung + ancestorOrigins) + test; `sdk/ban-do-xa.ts` `urlNhung({ ba })`; mô tả studio Chia sẻ đổi. Bỏ worktree + nhánh cục bộ `feat/ban-do-xa-p6-u` ở ubnd (không push). Phiếu trả lời ubnd (giấy phép dữ liệu chép về). Đóng phiếu U. | vitest + nhóm `gon-v1` nhung.mjs (khung lạ: không nút 3D, không tải chunk 3D; mở trực tiếp: có 3D) + nhung-that xem trước -> Pages |
| **O1** | ĐO BASELINE: mở rộng `tools/thu/do-hieu-nang.mjs` -> bảng KPI (byte tải lần đầu / toàn cảnh, mốc tương tác được, lượt vẽ, tam giác, ước bộ nhớ GPU từ `renderer.info` + cỡ kết cấu / bộ đệm) cho 3 mức x 3 chỗ + studio; `tools/kiem-tra/kpi.mjs` đọc bản build (byte). Ghi `docs/BAO_CAO_HIEU_NANG.md` (trước). Đánh giá nâng three.js (đổi gói / lợi ích) - CHỈ ghi khuyến nghị. | không phát hành mã game |
| **O2** | CHẤT LƯỢNG TỰ THÍCH ỨNG v2 (`src/loi/chat-luong.ts`): phân hạng thêm chuỗi GPU + DPR + mạng + WebGL2; đo 3 s đầu; ĐỘ PHÂN GIẢI ĐỘNG (bậc tỉ lệ điểm ảnh, hạ / NÂNG có trễ + thời gian nghỉ), mật độ cây / bóng / tầm nhìn theo mức (bảng 2.8); mất ngữ cảnh WebGL -> tự khôi phục + xuống Thấp; `prefers-reduced-motion`. Giữ chọn tay trong Cài đặt. | vitest + `dot-o2.mjs` -> Pages |
| **O3** | IMPOSTOR CÂY: dựng atlas nhiều góc LÚC CHẠY (kết xuất mô hình cây vào RenderTarget khi nạp - 0 byte tải), `InstancedMesh` một lượt vẽ / loài / ô, quay mặt trong vertex shader, alphaTest (+ alpha-to-coverage khi có MSAA), mờ dần dither giữa mô hình gần và impostor (không "nhảy hình"); tầm cây xa hơn ở cùng chi phí. | vitest + `dot-o3.mjs` (đọc pixel ranh chuyển) -> Pages |
| **O4** | LOD MÔ HÌNH DỰNG SẴN: `dung.mjs` sinh `lod0/1/2` (meshoptimizer simplify, cùng hợp đồng nút với studio) cho nhà / công trình / xe đỗ; chọn mức theo KÍCH THƯỚC CHIẾU + trễ (hàm thuần, dùng chung studio); AO + trời nướng vào màu đỉnh (Blender). | vitest + đo O1 lại -> Pages |
| **O5** | KẾT CẤU GPU (CHỈ khi O1 vượt bộ nhớ GPU): ảnh vệ tinh / vành đai chuyển mã sẵn ASTC / ETC2 / BC, chọn theo phần mở rộng máy hỗ trợ, WebP dự phòng; mipmap + anisotropy theo mức. Không đạt điều kiện thì ghi "không cần" + số đo. | xem trước Pages BẮT BUỘC (CSP) |
| **O6** | TẢI & CACHE: thứ tự tải theo vị trí + hướng nhìn, cảnh cơ bản trước (địa hình + impostor) rồi chi tiết, màn chờ có tiến trình + ảnh LQIP, `modulepreload` / prefetch có chọn lọc, rà Service Worker + `Cache-Control`, rà gói khởi động. | `do-hieu-nang` (TTI) -> Pages |
| **O7** | STUDIO: xem trước theo mức Thấp / Vừa / Cao (cùng runtime trò chơi), bảng ngân sách CẢ CẢNH (lượt vẽ, tam giác, bộ nhớ GPU) + cảnh báo vượt, kết xuất theo nhu cầu + hạ chất lượng khi kéo / xoay rồi khôi phục; nhập mô hình nối AO màu đỉnh + ngưỡng tài liệu mục 3. | vitest + bài studio -> studio Pages |
| **O8** | NGHIỆM THU: đo lại toàn bộ so baseline (`BAO_CAO_HIEU_NANG.md` trước / sau), `docs/HUONG_DAN_TAI_NGUYEN.md` cho đội nội dung, danh sách thử máy thật cho người dùng (Android 2-3 GB, iPhone 8 / X Safari, laptop GPU tích hợp, Firefox / Edge). | báo cáo |
| **V2** | CHỜ phiếu GIAI ĐOẠN 2 của ubnd (sau G6 - production 0 lượt gọi). Gỡ theo chốt mục 2 (`/nhung`, `/nhung-choi`, SDK, Chia sẻ studio, CORS, `NGUON_NHUNG`, frame-ancestors). Chen vào giữa các phase O khi phiếu tới. | gói + nhung-that thay bằng kiểm 404 -> Pages + studio + Worker |

## 4. Bẫy đã biết
- Khung của ubnd đặt `referrerpolicy="no-referrer"` -> `document.referrer` rỗng; `ancestorOrigins` có thể là `"null"` -> coi như nguồn lạ.
- Studio mở "Xem như bản đồ nhúng" bằng `window.open` (không khung) -> vẫn có 3D.
- Máy thử không card đồ hoạ: FPS không đại diện - O1 chỉ tin byte / lượt vẽ / tam giác / bộ nhớ; FPS lấy ở máy thật (người dùng).

## 5. Tiến độ
| Phase | Trạng thái | Ghi chú |
|---|---|---|
| V1 | XONG 22/10 | Khung nhúng từ nguồn lạ (trungtamdieuhanh.) chỉ 2D, `3d=0`, từ chối datCheDo 3d / thaNhanVat; bài `tools/thu/v1-thu-hoi.mjs` 8/8 + nhung.mjs nhóm nhung xanh. production 464577d5, studio 4531a5f1. Bỏ worktree ubnd-wt-p6 + nhánh feat/ban-do-xa-p6-u. |
| O1 | XONG 22/10 | Baseline `docs/BAO_CAO_HIEU_NANG.md` (mã 30d9d37): Thấp 6,61 MB / 170 lượt vẽ / 236 k tam giác / GPU 76 MB; Vừa 7,91 / 291 / 499 k / 151; Cao 7,89 / 426 / 711 k / 163. VƯỢT: lượt vẽ cả 3 mức, tam giác Thấp + Vừa, tải đầu Thấp, mạng 4G cả 3. GPU đạt (O5 không cần). PHÁT HIỆN: Cloudflare KHÔNG nén `.glb` / `.bin` (5,1 MB đi thô). Công cụ: `src/loi/bo-nho-gpu.ts` + test, `tools/kiem-tra/kpi.mjs` (`npm run kpi`), `nen-cloudflare.mjs`, `do-hieu-nang.mjs` mở rộng, `window.__ve`. three.js: GIỮ 0.170 (khuyến nghị nâng 0.186 sau O8). |
| O2 | XONG 22/10 (PR #1, production 411e2e69) | `taoBoThichUng` (`src/loi/chat-luong.ts`): độ phân giải động 3 bậc (1 / 0,85 / 0,7, sàn 0,5) hạ trước, hết bậc mới hạ mức; nâng bậc sau 8 s dư, nâng mức sau 20 s (không quá hạng máy); nghỉ 3 s sau mỗi lần đổi, nâng mức rồi tụt trong 30 s = cấm mức đó, nâng bậc rồi tụt = chờ gấp đôi (<= 64 s). `phanHang` (`thiet-bi.ts`): GPU + lõi / bộ nhớ + DPR (điện thoại DPR >= 3, < 6 GB hạ một bậc) + Tiết kiệm dữ liệu / 2G (trần Vừa) + WebGL2. Bảng 2.8: tỉ lệ điểm ảnh 0,75 / 1 / min(DPR, 2), mật độ cây 35 / 70 / 100 % (thưa đều theo băm, cây bị thưa không có thân va chạm), bóng Vừa PCF / Cao PCFSoft. Đo đầu 3 s. Mất ngữ cảnh: tự khôi phục -> Thấp + trần Thấp + Tự động trong phiên (không ghi đè lựa chọn lưu), mất 3 lần / chờ > 10 s mời tải lại. Pin <= 20 % không sạc: khóa 30 khung + trần Vừa. `prefers-reduced-motion` -> Giảm hiệu ứng bật sẵn + gió cây x0,3. Bài `tools/thu/dot-o2.mjs` 6 nhóm xanh. |
| O3-O8 | CHƯA | Bổ sung từ O1: O4 thêm LOD mặt ĐƯỜNG (108 k tam giác mọi mức) + gộp tĩnh cáp treo (60 lượt vẽ); O6 thêm nén sẵn `.glb` / `.bin` lúc dựng + `DecompressionStream` (ước Thấp 6,6 -> 3,7 MB) và tải dần sau mốc tương tác (hiện tải đầu = toàn cảnh). |
| V2 | CHỜ phiếu ubnd | |
