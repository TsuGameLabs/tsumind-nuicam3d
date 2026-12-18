# TÀI LIỆU YÊU CẦU KỸ THUẬT: AUDIT, TỐI ƯU HÓA & NÂNG CẤP CODEBASE WEB3D

**Hệ thống:** Trò chơi 3D tham quan / Multiplayer trên trình duyệt – `https://3d.xanuicam.vn/tham-quan`
**Phiên bản tài liệu:** 2.0 (22/10/2026)
**Đối tượng đọc:** Lập trình viên / nhóm kỹ thuật thực hiện
**Liên quan:** các trang `studio3d.xanuicam.vn/*` dùng chung định dạng mô hình/tài nguyên (cần đồng bộ chuẩn)

---

## 1. MỤC TIÊU & PHẠM VI

### 1.1. Mục tiêu tổng quát
Đưa trò chơi `3d.xanuicam.vn/tham-quan` lên chuẩn kỹ thuật chuyên nghiệp, chạy **mượt, tải nhanh, đồng bộ nhiều người chơi theo thời gian thực** trên mọi loại thiết bị và hệ điều hành (Android/iOS đời cũ, máy tính văn phòng không có card đồ họa rời, Windows/Linux/macOS), đồng thời áp dụng **kiến trúc thế giới mở (open-world) kiểu game lớn**: streaming tài nguyên, LOD, culling, phân vùng không gian.

### 1.2. Cách hiểu đúng về các mục tiêu (để tránh hiểu lầm khi nghiệm thu)
| Yêu cầu của chủ dự án | Cách hiểu kỹ thuật |
| :--- | :--- |
| "Giống GTA 5" | Áp dụng **kiến trúc** của game thế giới mở (streaming theo ô lưới, LOD, culling, tải nền, quản lý bộ nhớ). Không đặt mục tiêu bằng chất lượng đồ họa của GTA 5 (game native, ngân sách khổng lồ). |
| "Máy cũ/không GPU vẫn đồ họa sắc nét nhất" | Máy có GPU tích hợp (iGPU) vẫn chạy WebGL. Hệ thống phải **tự chọn mức chất lượng** (Low/Medium/High) để đạt **đồ họa tốt nhất mà thiết bị chịu được**, ưu tiên mượt hơn sắc nét. |
| "Load cực nhanh" | **Vào được game và điều khiển nhân vật trong ≤ 3 giây** (bản low-poly/placeholder), phần chi tiết **tải dần** ở nền. |
| "Thấy và giao tiếp nhau tức thời" | Đồng bộ vị trí/hành động/chat **độ trễ thấp**, đo bằng chỉ số cụ thể (mục 7). |

### 1.3. Ngoài phạm vi (trừ khi có yêu cầu riêng)
- Viết lại toàn bộ game từ đầu hoặc **đổi engine** (Three.js ↔ Babylon.js ↔ PlayCanvas). Chỉ đề xuất đổi khi **kết quả audit chứng minh** là cần thiết, kèm đánh giá chi phí/rủi ro.
- Làm lại nội dung đồ họa (modeling) mới hoàn toàn; chỉ tối ưu/chuyển đổi tài nguyên hiện có.

---

## 2. GIAI ĐOẠN 0 – XÁC ĐỊNH HIỆN TRẠNG (BẮT BUỘC LÀM ĐẦU TIÊN)

Lập trình viên cần ghi nhận và báo cáo trước khi sửa bất kỳ dòng code nào:

1. **Stack hiện tại:** engine 3D (Three.js/Babylon.js/PlayCanvas, phiên bản), framework (React/Vue/vanilla), bundler (Vite/Webpack…), ngôn ngữ (TS/JS).
2. **Server multiplayer:** nền tảng (Node.js, Colyseus, Socket.IO, WebSocket thuần…), cách lưu trạng thái, vị trí đặt server, số người chơi đồng thời hiện tại/tối đa dự kiến.
3. **Định dạng tài nguyên hiện tại:** mô hình/nhân vật/bản đồ đang lưu thế nào (file `.ts`, `.glb`, JSON…), tổng dung lượng, số lượng texture.
4. **Số liệu nền (baseline)** đo trên thiết bị chuẩn (mục 7.1): FPS, thời gian tải, RAM, draw calls, số tam giác, độ trễ mạng.

> **Sản phẩm giai đoạn 0:** *Báo cáo Hiện trạng* gồm số liệu baseline + **Top 5 nguyên nhân gây sụt giảm FPS** + **lộ trình refactor theo module** kèm ước lượng thời gian.

---

## 3. QUY TRÌNH AUDIT CODEBASE (RÀ QUÉT SÂU)

### 3.1. Profiling hiệu năng
- **CPU/GPU:** Chrome DevTools (tab Performance), Spector.js hoặc WebGL Inspector; ghi lại ngân sách khung hình (16,6 ms/frame cho 60 FPS; 33,3 ms cho 30 FPS).
- **Bộ nhớ & Garbage Collection:** tìm và loại bỏ việc cấp phát bộ nhớ liên tục trong vòng lặp `requestAnimationFrame` (tạo `new Vector3`, mảng, đối tượng tạm…) → dùng object pooling, tái sử dụng biến.
- **Rò rỉ bộ nhớ (Memory Leak):** kiểm tra `dispose()` đầy đủ cho geometry, material, texture, render target khi chuyển cảnh/giải phóng chunk; theo dõi heap qua thời gian chơi dài (≥ 30 phút).
- **Draw calls & tam giác:** thống kê theo từng khu vực, ghi nhận khu vực nặng nhất.

### 3.2. Audit mạng & tài nguyên
- Dung lượng từng file mô hình (`.glb/.gltf`), texture (`.png/.jpg/.webp/.ktx2`), âm thanh.
- Network waterfall: TTFB, FCP, LCP, thời gian đến lúc "có thể điều khiển nhân vật".
- Kiểm tra cấu hình **cache, nén (Brotli/gzip), HTTP/2 hoặc HTTP/3, CDN**.

### 3.3. Audit code & bảo mật
- Rà soát cấu trúc module, mã trùng lặp, phụ thuộc lỗi thời, cảnh báo console.
- Rà soát giao thức multiplayer: dữ liệu client gửi lên có được server kiểm tra không (xem mục 5.5).

---

## 4. TỐI ƯU ĐỒ HỌA & RENDER PIPELINE

### 4.1. Phân mức chất lượng tự động (Quality Tiers)
Tự phát hiện thiết bị (RAM, số nhân CPU, loại GPU/WebGL renderer, kích thước màn hình, thử nhanh benchmark vài giây đầu) → chọn mức:

| Mức | Thiết bị điển hình | Cấu hình |
| :--- | :--- | :--- |
| **Low (Potato)** | Smartphone cũ, máy chỉ có iGPU yếu | DPR 0,75–1,0; tắt bóng động & hậu kỳ; shader đơn giản/unlit hoặc lightmap bake sẵn; LOD gần; tầm nhìn ngắn; ít người chơi hiển thị chi tiết |
| **Medium** | Smartphone tầm trung, laptop phổ thông | DPR ≤ 1,5; bóng đơn giản; hậu kỳ tối thiểu |
| **High** | PC/laptop có GPU rời, thiết bị cao cấp | DPR đến 2; bóng, hậu kỳ đầy đủ; tầm nhìn xa |

Ngoài ra:
- **Dynamic Resolution Scaling:** tự giảm/tăng độ phân giải render theo FPS thực tế (có lọc tránh dao động liên tục).
- **Tự hạ mức** khi FPS thấp kéo dài; cho phép người chơi **chọn thủ công** trong phần Cài đặt.
- Hỗ trợ **WebGL2** làm chuẩn, có phương án dự phòng; **WebGPU** là tùy chọn (khi trình duyệt hỗ trợ), không bắt buộc.

### 4.2. Nén & định dạng tài nguyên
- **Texture:** chuyển sang **KTX2/Basis Universal** (tự chọn ETC2/ASTC cho mobile, BC7/DXT cho desktop); với texture nhỏ/baked có thể dùng **WebP**. Giảm VRAM kỳ vọng 60–80%.
- **Mesh:** nén **Meshopt** (kèm `KHR_mesh_quantization`) hoặc Draco; ưu tiên Meshopt vì giải nén nhanh trên máy yếu.
- **Định dạng mô hình:** thống nhất `.glb`; dữ liệu cấu hình/bố cục để ở `.json`; **thay thế việc lưu tài nguyên đồ họa trong file `.ts`**.
- Giải nén chạy trong **Web Worker**, không chặn luồng chính.

### 4.3. LOD, Impostor và Culling
- **LOD 3–4 cấp:** LOD0 (gần, chi tiết đầy đủ) → LOD1/LOD2 (trung bình/xa, ít polygon, shader đơn giản) → LOD3 (**Billboard/Impostor**, rất xa). Tự động sinh LOD trong pipeline build.
- **Bake texture** cho vật thể xa/nền (WebP 256–512 px) để giảm shader và bộ nhớ.
- **Frustum Culling:** chỉ render vật thể trong tầm nhìn camera.
- **Occlusion:** WebGL không có occlusion culling tích hợp sẵn → dùng **BVH (`three-mesh-bvh` nếu dùng Three.js), phân vùng/portal cho khu vực trong nhà, hoặc occlusion theo ô lưới**. Lập trình viên đề xuất phương án phù hợp sau audit.
- **Instancing & Batching:** dùng `InstancedMesh` (hoặc tương đương) cho cây, đèn đường, ghế đá, vật phẩm lặp lại; gộp mesh tĩnh; chia sẻ material/texture (atlas).
- **Mục tiêu:** giảm draw calls từ hàng nghìn xuống dưới 150 (tốt nhất 50–100) ở khu vực đông nhất.

### 4.4. UI & Render loop
- Tách UI (HTML/CSS) khỏi canvas 3D; hạn chế cập nhật DOM trong vòng lặp render; dùng CSS `transform`/GPU-accelerated cho hiệu ứng.
- Cân nhắc **OffscreenCanvas + Web Worker** (nếu trình duyệt đích hỗ trợ) cho các tác vụ nặng, kèm phương án dự phòng.

---

## 5. HỆ THỐNG MULTIPLAYER THỜI GIAN THỰC

### 5.1. Giao thức
- Mặc định: **WebSocket** với dữ liệu **nhị phân** (đủ tốt cho hầu hết kịch bản tham quan).
- **WebRTC DataChannel (UDP-like)** hoặc **WebTransport**: chỉ triển khai nếu số liệu đo cho thấy WebSocket không đạt KPI độ trễ. Nếu làm, phải có phương án dự phòng về WebSocket.
- Thư viện tham khảo: Colyseus, Geckos.io, Photon (chọn theo stack hiện tại, tránh thay đổi lớn không cần thiết).

### 5.2. Tuần tự hóa dữ liệu (Serialization)
- Bỏ JSON cho các gói tin vị trí/trạng thái tần suất cao. Dùng **ArrayBuffer tùy biến**, **FlatBuffers**, **Protobuf** hoặc **MessagePack**.
- **Lượng tử hóa** (quantization) vị trí/góc xoay (ví dụ vị trí 16-bit, góc 8–16-bit) và **delta compression** (chỉ gửi phần thay đổi). Mục tiêu tiết kiệm băng thông > 80% so với JSON.
- Tần suất cập nhật hợp lý (ví dụ 10–20 lần/giây cho vị trí), thích ứng theo khoảng cách và chất lượng mạng.

### 5.3. Mượt mà khi mạng chập chờn
- **Entity Interpolation** (nội suy giữa hai trạng thái gần nhất) cho nhân vật người chơi khác.
- **Client-side Prediction** cho nhân vật của chính người chơi + **Server Reconciliation**.
- **Dead Reckoning / Extrapolation** giới hạn thời gian khi mất gói tin.
- Đồng bộ đồng hồ client–server (clock sync) để nội suy chính xác.

### 5.4. Interest Management (Area of Interest)
- Chỉ gửi dữ liệu nhân vật/sự kiện của người chơi **ở gần nhau** (Spatial Hashing / lưới / Octree).
- Phân mức chi tiết theo khoảng cách: gần = đầy đủ (vị trí, hoạt ảnh, chat bong bóng); xa = tần suất thấp hoặc ẩn/hiển thị đơn giản (impostor).
- Giới hạn số nhân vật hiển thị chi tiết đồng thời theo mức chất lượng thiết bị.

### 5.5. Bảo mật & chống gian lận
- **Server-authoritative:** server là nguồn chân lý về vị trí/va chạm/tương tác; client chỉ gửi đầu vào (input).
- Kiểm tra hợp lệ (tốc độ tối đa, dịch chuyển bất thường), **giới hạn tần suất gói tin** (rate limit), chống spam chat.
- Xác thực phiên người chơi; không tin dữ liệu từ client.

### 5.6. Giao tiếp
- Chat văn bản (bong bóng chat trên đầu nhân vật + khung chat), lọc từ ngữ, chức năng báo cáo/chặn.
- Voice chat: **tùy chọn** giai đoạn sau (WebRTC); không thuộc phạm vi bắt buộc.

---

## 6. STREAMING THẾ GIỚI & TỐC ĐỘ TẢI

### 6.1. World Streaming / Chunking
- Chia bản đồ thành **ô lưới (chunk)**; tải/giải phóng động theo vị trí người chơi (có vùng đệm để tránh giật).
- Giải phóng đúng cách (`dispose`) để không tăng RAM/VRAM theo thời gian.
- Tải theo **mức ưu tiên** (khu vực người chơi đang đứng và hướng nhìn trước).

### 6.2. Tải lũy tiến (Progressive Loading)
- Giai đoạn 1 (**≤ 3 giây**): giao diện, nhân vật, khu vực xung quanh bằng mesh đơn giản/placeholder, texture độ phân giải thấp.
- Giai đoạn 2 (nền): thay dần bằng mô hình/texture chi tiết; ưu tiên khu vực gần.
- **Shader pre-compilation/warm-up** trong lúc tải để tránh giật khi vật thể mới xuất hiện (dùng `compileAsync`/tương đương).
- Dùng **Service Worker + Cache API/IndexedDB** để lưu tài nguyên; lần vào sau gần như tức thì.
- Phục vụ qua **CDN**, **Brotli**, HTTP/2 hoặc HTTP/3, cache header dài cho tài nguyên có hash trong tên file.

### 6.3. Tác vụ ngoài luồng chính
- Web Workers cho: giải nén mesh/texture, xử lý va chạm/vật lý nhẹ, giải mã gói tin mạng.

---

## 7. TIÊU CHÍ NGHIỆM THU (KPI) & CÁCH ĐO

### 7.1. Thiết bị/môi trường chuẩn để đo (các bên chốt trước khi bắt đầu)
- **Thiết bị yếu:** ít nhất 1–2 smartphone Android đời cũ (RAM 3–4 GB) và 1 iPhone đời cũ.
- **Máy tính không GPU rời:** 1 máy văn phòng chỉ có iGPU.
- **Thiết bị mạnh:** 1 PC/laptop có GPU rời.
- **Mạng:** 4G thông thường và Wi-Fi tiêu chuẩn; kèm kịch bản mạng hạn chế (throttling) để kiểm thử.

### 7.2. Bảng KPI
| Hạng mục | Mục tiêu | Cách đo |
| :--- | :--- | :--- |
| FPS – thiết bị mạnh | 60–120 FPS | Performance tab/FPS counter nội bộ |
| FPS – thiết bị yếu | Ổn định ≥ 30 FPS (cố gắng 60) | Đo ≥ 5 phút ở khu vực nặng nhất |
| Thời gian vào game | ≤ 3 giây đến khi điều khiển được nhân vật (4G/Wi-Fi tiêu chuẩn, lần đầu có thể lâu hơn nếu chưa cache; lần sau nhanh hơn) | Lighthouse + log thời gian tùy chỉnh |
| RAM trên mobile | < 500 MB, không tăng liên tục (không rò rỉ) | Đo heap sau phiên chơi ≥ 30 phút |
| Draw calls | < 150/khung hình ở khu vực đông nhất | Spector.js/stats |
| Độ trễ đồng bộ vị trí | < 50 ms (đo p95, trong điều kiện server đặt gần người dùng Việt Nam) | Log RTT & độ trễ đồng bộ |
| Băng thông | Giảm ≥ 80% so với JSON hiện tại cho gói tin vị trí | So sánh trước/sau |
| Số người chơi đồng thời | Xác định cùng chủ dự án (ví dụ N người/phòng) mà vẫn đạt các KPI trên | Kiểm thử tải |
| Dung lượng tải ban đầu | Ghi nhận trước/sau, mục tiêu giảm đáng kể | Network waterfall |

> **Lưu ý:** các con số FPS/độ trễ phụ thuộc vào thiết bị và mạng của người dùng. KPI được nghiệm thu trên **bộ thiết bị chuẩn ở mục 7.1**.

---

## 8. CÔNG NGHỆ & CÔNG CỤ THAM KHẢO

| Phân loại | Công nghệ đề xuất | Mục đích |
| :--- | :--- | :--- |
| Engine/Render | Giữ engine hiện tại, nâng lên bản ổn định mới nhất (Three.js/Babylon.js/PlayCanvas) | Hiệu năng, WebGL2, WebGPU tùy chọn |
| Nén tài nguyên | Meshopt, Draco, KTX2/Basis Universal, WebP; `gltf-transform`, `gltfpack`, `toktx` | Giảm dung lượng/VRAM |
| Mạng real-time | Colyseus, Geckos.io (WebRTC), WebSocket nhị phân | Multiplayer độ trễ thấp |
| Định dạng dữ liệu | ArrayBuffer tùy biến, FlatBuffers, Protobuf, MessagePack | Gói tin nhỏ gọn |
| Spatial indexing | `three-mesh-bvh`, Spatial Hash/Octree, `rbush` | Raycast, culling, AoI nhanh |
| Đa luồng | Web Workers, OffscreenCanvas (có dự phòng) | Giảm tải luồng chính |
| Cache/Phân phối | Service Worker, IndexedDB, CDN, Brotli | Tải nhanh lần sau |
| Giám sát | Sentry (lỗi), thu thập FPS/RTT từ người dùng thật, kiểm thử tải (k6/Artillery) | Theo dõi chất lượng liên tục |

---

## 9. LỘ TRÌNH TRIỂN KHAI & ƯU TIÊN

| Ưu tiên | Giai đoạn | Nội dung chính |
| :--- | :--- | :--- |
| **P0** | 0–1 | Báo cáo hiện trạng & baseline; sửa rò rỉ bộ nhớ/cấp phát trong vòng lặp; nén tài nguyên (Meshopt, KTX2/WebP); LOD + impostor; Frustum culling; Instancing; Quality Tiers + Dynamic Resolution; nhị phân hóa gói tin vị trí |
| **P1** | 2 | Chunk streaming + tải lũy tiến; shader warm-up; Service Worker/CDN; Interest Management (AoI); Entity Interpolation/Prediction; Web Workers; bảo mật server-authoritative |
| **P2** | 3 | WebRTC/WebTransport (nếu cần theo số đo); WebGPU tùy chọn; occlusion nâng cao; voice chat; giám sát & kiểm thử tải hoàn thiện |

Mỗi giai đoạn kết thúc bằng **báo cáo số liệu trước/sau** để nghiệm thu.

---

## 10. SẢN PHẨM BÀN GIAO

1. **Báo cáo Audit/Hiện trạng** (baseline, Top 5 nguyên nhân sụt FPS, lộ trình refactor).
2. **Source code đã nâng cấp** (có commit rõ ràng theo từng module, chạy được trên môi trường thử nghiệm trước khi phát hành).
3. **Pipeline build tài nguyên tự động** (chuyển đổi glb → nén Meshopt, texture → KTX2/WebP, sinh LOD/impostor).
4. **Tài liệu kỹ thuật & hướng dẫn triển khai/vận hành** (kiến trúc, giao thức mạng, cách thêm tài nguyên mới).
5. **Báo cáo kiểm thử KPI** theo bảng ở mục 7 trên bộ thiết bị chuẩn.
6. **Kế hoạch phát hành an toàn:** triển khai thử (staging) → phát hành dần → có phương án quay lui (rollback).

---

## 11. GHI CHÚ CHO LẬP TRÌNH VIÊN

- Bắt đầu từ **Giai đoạn 0**: lập *Báo cáo Hiện trạng* của `3d.xanuicam.vn/tham-quan`, xác định **Top 5 nguyên nhân sụt giảm FPS** và đề xuất lộ trình refactor từng module **trước khi** thay đổi kiến trúc lớn.
- Ưu tiên giải pháp **đo được và có hiệu quả chứng minh**; công nghệ nâng cao (WebRTC, WebGPU, OffscreenCanvas) chỉ áp dụng khi số liệu cho thấy cần thiết và luôn có phương án dự phòng.
- Mọi thay đổi định dạng tài nguyên phải **tương thích với các trang `studio3d.xanuicam.vn/*`** để dùng chung một chuẩn.
- Nếu thấy mục tiêu nào không khả thi với ngân sách/thời gian hiện có, hãy nêu rõ kèm phương án thay thế thay vì giảm chất lượng âm thầm.
