# YÊU CẦU KỸ THUẬT: TỐI ƯU HÓA TOÀN DIỆN HIỆU NĂNG & ĐỒ HỌA 3D

**Phạm vi áp dụng:**
- Trang trò chơi: `3d.xanuicam.vn/tham-quan`
- Các trang biên tập: `studio3d.xanuicam.vn/*`

**Mục tiêu tổng quát:** Cân bằng giữa **độ chân thực thẩm mỹ** và **hiệu năng mượt mà**, để trò chơi chạy ổn định trên **mọi thiết bị**, kể cả điện thoại đời cũ và máy cấu hình yếu, không giật, không đơ, tải nhanh, và **tự động thích ứng** theo từng thiết bị mà không cần người chơi chỉnh tay.

> **Công thức tiêu chuẩn:**
> **Mô hình Low-poly thông minh + Bake Texture nhỏ gọn + Hệ thống LOD tự động + Impostor/Billboard cho khoảng cách xa + Nén Meshopt/KTX2 + Culling + Tự động điều chỉnh chất lượng theo thiết bị**

---

## 1. Mục tiêu đo lường (KPI nghiệm thu)

Lập trình viên cần đo **trước và sau** tối ưu, trên cùng một kịch bản kiểm thử, và báo cáo số liệu.

| Chỉ số | Thiết bị yếu (Low) | Thiết bị trung bình (Mid) | Thiết bị mạnh (High) |
|---|---|---|---|
| FPS khi di chuyển | ≥ 30 ổn định | ≥ 45 | 60 |
| Thời gian đến khi tương tác được (TTI) | ≤ 5 giây (4G) | ≤ 3 giây | ≤ 2 giây |
| Dung lượng tải lần đầu (không tính cache) | ≤ 5 MB | ≤ 8 MB | ≤ 12 MB |
| Dung lượng tải toàn bộ cảnh (streaming) | ≤ 25 MB | ≤ 40 MB | ≤ 60 MB |
| Draw calls mỗi khung hình | ≤ 100 | ≤ 200 | ≤ 300 |
| Số tam giác hiển thị mỗi khung hình | ≤ 150.000 | ≤ 400.000 | ≤ 1.000.000 |
| Bộ nhớ GPU (texture + geometry) | ≤ 150 MB | ≤ 300 MB | ≤ 500 MB |
| Không bị crash/đơ do hết RAM | Bắt buộc | Bắt buộc | Bắt buộc |

> Các con số trên là **ngân sách đề xuất**, lập trình viên có thể điều chỉnh sau khi đo thực tế nhưng phải báo cáo lý do.

**Thiết bị kiểm thử tối thiểu:**
- Điện thoại Android đời cũ (RAM 2–3 GB, chip tầm thấp)
- iPhone đời cũ (ví dụ iPhone 8/X) với Safari
- Laptop cấu hình yếu (GPU tích hợp)
- Máy tính để bàn / điện thoại cao cấp

---

## 2. Danh sách hạng mục thực hiện

### 2.1. Billboards / Impostors (cây cối và vật thể ở xa)

**Nguyên lý:** Với vật thể ở xa (đặc biệt cây cối số lượng lớn), thay mô hình 3D chi tiết bằng:
- **Billboard:** tấm phẳng 2D luôn xoay mặt về phía camera, hoặc
- **Impostor:** ảnh chụp mô hình từ nhiều góc (atlas), chọn khung hình phù hợp theo góc nhìn hiện tại và dán lên tấm phẳng.

**Yêu cầu triển khai:**
1. Tạo billboard/impostor cho **cây cối, bụi cây, cột, biển báo, nhà nhỏ** và mọi vật thể lặp lại nhiều ở khoảng cách xa.
2. Dùng **atlas texture** (ví dụ lưới 8×4 góc nhìn) hoặc billboard đơn giản (chữ thập 2 mặt phẳng) tùy loại vật thể.
3. Render bằng **`InstancedMesh`** (hoặc tương đương) để hàng trăm/ngàn cây chỉ tốn **1 draw call**, và cập nhật vị trí/góc xoay bằng shader (vertex shader), không cập nhật từng đối tượng bằng CPU.
4. **Chuyển đổi mượt (cross-fade / dithering fade)** giữa LOD gần và impostor, không để người chơi thấy hiện tượng "nhảy hình" (popping).
5. Dùng alpha test / alpha-to-coverage thay cho alpha blend để tránh lỗi sắp xếp độ trong suốt và giảm tải GPU.
6. Khoảng cách chuyển đổi cấu hình được theo **mức chất lượng thiết bị** (xem mục 2.8).

**Hiệu quả kỳ vọng:** Giảm đến ~99% số tam giác cho đối tượng ở xa.

---

### 2.2. Hệ thống LOD tự động (Level of Detail)

**Mỗi mô hình 3D có 3–4 phiên bản:**

| Cấp | Chi tiết | Khi nào dùng |
|---|---|---|
| `LOD0` | 100% | Đứng sát vật thể |
| `LOD1` | ~40% | Khoảng cách trung bình |
| `LOD2` | ~12% | Khoảng cách xa |
| `LOD3` | Billboard / Impostor | Rất xa |

**Yêu cầu triển khai:**
1. Tạo LOD **tự động trong pipeline build** (không làm tay từng mô hình), dùng công cụ như `gltfpack` (`-si` simplify), `meshoptimizer` (simplifier), hoặc `glTF-Transform` (`simplify`).
2. Chuyển LOD dựa trên **kích thước chiếu trên màn hình (screen-space error / projected size)**, không chỉ dựa trên khoảng cách, để chính xác với mọi độ phân giải.
3. Có **hysteresis** (độ trễ) để tránh LOD nhấp nháy qua lại ở ngưỡng.
4. Với mô hình nhiều LOD, **chỉ tải LOD cao khi cần** (tải ưu tiên LOD thấp trước để hiển thị nhanh, rồi nâng dần).
5. Ngưỡng LOD **tự thay đổi theo mức chất lượng thiết bị** (máy yếu chuyển LOD sớm hơn).

---

### 2.3. Bake Texture (nướng ánh sáng/chi tiết vào ảnh nhỏ gọn)

**Vấn đề:** Màu theo đỉnh (vertex color) làm vật thể phẳng, lộ rõ mảng tam giác thô. Texture PBR đầy đủ (albedo, normal, roughness, metallic, AO…) lại quá nặng.

**Giải pháp:**
1. **Bake** các thành phần tĩnh: Ambient Occlusion, ánh sáng môi trường, đổ bóng tĩnh, một phần chi tiết bề mặt (thay cho normal map) lên **một texture duy nhất** cho mỗi vật thể hoặc nhóm vật thể.
2. Kích thước texture: **256×256 đến 512×512** cho vật thể thường; **1024×1024** chỉ cho vật thể trọng tâm (ví dụ công trình chính).
3. Gộp nhiều vật thể nhỏ vào **texture atlas** để giảm số lượng material và draw call.
4. Ưu tiên dùng material nhẹ (unlit hoặc lit đơn giản, ánh sáng đã bake sẵn), hạn chế đèn động và shadow map thời gian thực trên máy yếu.

**Định dạng texture (lưu ý quan trọng):**
- **WebP:** nhỏ khi **tải về** (giảm băng thông), phù hợp làm định dạng nền cho mọi thiết bị.
- **Lưu ý:** WebP khi nạp vào GPU vẫn được giải nén thành dữ liệu thô (RGBA), nên **không giảm RAM đồ họa**. Vì vậy:
- **Khuyến nghị bổ sung: KTX2 + Basis Universal (`KHR_texture_basisu`)**, texture nén trực tiếp trên GPU (ETC1S/UASTC → BC7/ASTC/ETC2 tùy thiết bị), giảm mạnh cả dung lượng tải lẫn **RAM đồ họa** (thường giảm 4–8 lần). Đây là lựa chọn tối ưu cho điện thoại cũ.
- Phương án đề xuất: **KTX2 làm định dạng chính; WebP làm phương án dự phòng (fallback)** khi thiết bị không hỗ trợ.
5. Bật **mipmap** và `anisotropy` thấp trên máy yếu để ảnh xa không bị răng cưa/nhấp nháy.

---

### 2.4. Nén hình học và tối ưu đường ống tải (Meshopt + Quantization)

**Vấn đề:** `.fbx`, `.obj`, `.gltf` thuần rất nặng, chứa dữ liệu thừa, gây đơ khi tải ở máy yếu.

**Yêu cầu triển khai:**
1. **Chuẩn hóa toàn bộ mô hình sang `.glb` (glTF 2.0 binary)**. Không dùng `.fbx`/`.obj` trực tiếp trên web.
2. Áp dụng **`EXT_meshopt_compression`** kết hợp **`KHR_mesh_quantization`** (lượng tử hóa tọa độ đỉnh, pháp tuyến, UV).
3. Áp dụng thêm:
   - Loại bỏ dữ liệu thừa (dedup, prune, weld vertex)
   - Tối ưu thứ tự đỉnh/chỉ mục (vertex cache / overdraw optimization)
   - Gộp mesh và material khi có thể
4. Công cụ khuyến nghị: **`gltfpack`** (meshoptimizer) hoặc **`glTF-Transform`** CLI. Đưa vào **pipeline tự động (CI/CD hoặc script build)** để mọi mô hình mới tải lên studio đều được tối ưu tự động.
5. Giải mã bằng **WebAssembly** (`MeshoptDecoder`) chạy trong **Web Worker**, không chặn luồng chính (main thread).
6. **Nén truyền tải:** bật **Brotli** (ưu tiên) hoặc gzip cho tài nguyên văn bản/JS/JSON; phục vụ qua **HTTP/2 hoặc HTTP/3** và **CDN**.
7. Mục tiêu: nhiều mô hình nhỏ chỉ còn **vài chục KB** mỗi tệp `.glb`.

> Ghi chú: Meshopt được ưu tiên vì giải mã rất nhanh và nén tốt khi kết hợp Brotli. Có thể so sánh với Draco, nhưng Draco giải mã chậm hơn và không phù hợp bằng trên máy yếu.

---

### 2.5. Culling (lọc bỏ vật thể không cần vẽ)

1. **Frustum Culling:** bật và đảm bảo bounding volume (box/sphere) chính xác cho mọi đối tượng, kể cả `InstancedMesh` (tính bounding theo từng cụm hoặc chia chunk).
2. **Chia bản đồ thành ô/khối (spatial partitioning / chunk / grid / octree)** để loại bỏ cả cụm vật thể cùng lúc, thay vì kiểm tra từng đối tượng.
3. **Distance Culling:** ẩn hoàn toàn vật nhỏ khi vượt khoảng cách nhất định.
4. **Occlusion Culling:** WebGL không hỗ trợ tốt cơ chế này ở mọi thiết bị, nên đề xuất triển khai dạng **tính toán trước (precomputed visibility) theo ô/khu vực, portal/zone** (đặc biệt cho khu nhà, khu trong nhà), hoặc dùng depth pre-pass cho các cụm lớn. Không bắt buộc thực hiện bằng truy vấn occlusion thời gian thực trên máy yếu.
5. **Streaming theo khu vực:** chỉ tải và giữ trong bộ nhớ các chunk gần người chơi; **giải phóng (`dispose`)** geometry/texture/material của chunk đã đi xa để tránh tràn RAM.

---

### 2.6. Giảm draw call & tối ưu render

1. **Instancing** cho vật thể lặp (cây, đá, hàng rào, đèn đường…).
2. **Batching/Merging** cho vật thể tĩnh dùng chung material (`BatchedMesh` hoặc gộp geometry theo chunk).
3. Dùng chung **material/texture atlas** để giảm chuyển đổi trạng thái GPU.
4. Hạn chế shader phức tạp, tránh post-processing nặng (SSAO, bloom lớn, DOF) trên máy yếu, chỉ bật ở mức High.
5. **Shadow:** máy yếu dùng bóng bake sẵn hoặc bóng giả (blob shadow); máy mạnh mới bật shadow map động.
6. Đảm bảo vòng lặp render **không tạo đối tượng mới mỗi khung hình** (tránh rác bộ nhớ gây giật do garbage collection).
7. **Render theo nhu cầu:** nếu cảnh không thay đổi (ví dụ ở trang biên tập studio khi người dùng không thao tác), không render liên tục; tạm dừng khi tab bị ẩn (`visibilitychange`).

---

### 2.7. Tải tài nguyên thông minh (Loading & Caching)

1. **Tải lũy tiến (progressive loading):** hiển thị cảnh cơ bản (địa hình + LOD thấp + impostor) trước, sau đó nạp dần chi tiết ở nền.
2. **Ưu tiên tải theo vị trí người chơi** và hướng nhìn (gần và phía trước tải trước).
3. **Tải bất đồng bộ trong Web Worker** (giải mã, parse) để giao diện không bị đứng khi tải.
4. **Cache:** dùng **Service Worker + Cache Storage/IndexedDB** để lần truy cập sau gần như tải tức thì. Tên tệp có hash phiên bản (cache-busting) và header `Cache-Control` dài hạn cho tài nguyên tĩnh.
5. **Preload/Prefetch** các tài nguyên quan trọng.
6. Hiển thị **màn hình chờ với thanh tiến trình** rõ ràng, có thể dùng ảnh preview chất lượng thấp (LQIP).
7. Dùng **CDN** gần người dùng Việt Nam để giảm độ trễ.

---

### 2.8. Tự động thích ứng theo thiết bị (Adaptive Quality) — **bắt buộc**

Hệ thống phải **tự nhận diện và áp dụng cấu hình phù hợp**, người chơi không phải tự chỉnh (vẫn nên có tùy chọn thủ công trong cài đặt).

**Phân loại thiết bị lúc khởi động (device tiering):**
- Dùng các tín hiệu: GPU (`WEBGL_debug_renderer_info` hoặc thư viện như **`detect-gpu`**), `navigator.deviceMemory`, `navigator.hardwareConcurrency`, loại thiết bị (mobile/desktop), `devicePixelRatio`, tốc độ mạng (`navigator.connection`), hỗ trợ WebGL2/WebGPU.
- Chạy **benchmark ngắn** (vài trăm mili giây đầu) để xác nhận hạng thiết bị.

**Ba (hoặc bốn) mức chất lượng đề xuất:**

| Thông số | Low | Medium | High |
|---|---|---|---|
| Độ phân giải render (pixel ratio) | 0.6–0.75 | 1.0 | min(DPR, 2) |
| Khoảng cách chuyển LOD | Gần | Trung bình | Xa |
| Khoảng cách hiển thị (view distance / fog) | Ngắn | Vừa | Dài |
| Kích thước texture tối đa | 256–512 | 512–1024 | 1024–2048 |
| Shadow | Tắt / bake | Bóng đơn giản | Shadow map động |
| Post-processing | Tắt | Nhẹ | Đầy đủ |
| Mật độ cây cối/chi tiết phụ | 30–40% | 70% | 100% |
| Anti-aliasing | Tắt/FXAA | FXAA/SMAA | MSAA/TAA |

**Điều chỉnh động theo thời gian thực (Dynamic Resolution Scaling):**
1. Theo dõi FPS/thời gian khung hình liên tục (ví dụ dùng thư viện như `PerformanceMonitor` hoặc tự xây dựng).
2. Nếu FPS **dưới ngưỡng** trong N giây → **tự hạ** độ phân giải/mật độ/khoảng cách LOD một bậc.
3. Nếu FPS **dư** trong thời gian dài → tự nâng lại để giữ độ sắc nét tối đa.
4. Có cơ chế **chống dao động liên tục** (cooldown, hysteresis).
5. Xử lý sự kiện **mất ngữ cảnh WebGL (`webglcontextlost`)**: tự khôi phục thay vì treo trang; khi phát hiện thiếu bộ nhớ, tự chuyển xuống mức Low.
6. Tôn trọng chế độ tiết kiệm pin/`prefers-reduced-motion`.

---

### 2.9. Nền tảng đồ họa & công nghệ

1. **WebGL2 là nền tảng mặc định** (tương thích rộng nhất). Có thể thử nghiệm **WebGPU như tùy chọn nâng cao** cho thiết bị hỗ trợ, nhưng **phải có phương án dự phòng WebGL2**.
2. Nếu hiện dùng **Three.js** (hoặc Babylon.js), cập nhật lên **phiên bản ổn định mới nhất** và dùng các loader/extension chính thức: `GLTFLoader`, `MeshoptDecoder`, `KTX2Loader`, `LOD`, `InstancedMesh`, `BatchedMesh`.
3. Tách logic nặng (giải mã, sinh địa hình, xử lý vật lý/va chạm) sang **Web Worker**; cân nhắc **OffscreenCanvas** khi phù hợp.
4. Dùng bộ **vật lý/va chạm đơn giản** (collision mesh/proxy thấp poly) thay vì dùng mesh hiển thị.
5. Build bằng bundler hiện đại (Vite/Rollup/esbuild), **tree-shaking, code-splitting, lazy-load** các module không cần ngay.

---

### 2.10. Áp dụng cho trang biên tập `studio3d.xanuicam.vn/*`

1. **Tự động tối ưu khi tải lên:** khi người biên tập tải mô hình (`.fbx/.obj/.gltf/.glb`), hệ thống tự động chạy pipeline: **chuẩn hóa → simplify (tạo LOD) → bake/gộp texture → nén Meshopt + Quantization + KTX2/WebP → xuất `.glb` tối ưu**.
2. Hiển thị cho người biên tập **báo cáo ngân sách hiệu năng** (số tam giác, kích thước texture, dung lượng tệp, số draw call) kèm **cảnh báo** khi vượt ngưỡng.
3. Cung cấp **xem trước theo mức chất lượng Low/Medium/High** ngay trong studio để kiểm tra mô hình trên máy yếu.
4. Studio phải dùng **cùng bộ loader/runtime** với trang trò chơi để kết quả hiển thị nhất quán.
5. Bản dựng dùng trong studio ưu tiên **độ nhẹ khi thao tác** (render theo nhu cầu, giảm chất lượng tạm thời khi đang xoay/kéo/di chuyển đối tượng, khôi phục chất lượng sau khi dừng).

---

## 3. Quy chuẩn tài nguyên (Asset Guidelines)

| Hạng mục | Quy định |
|---|---|
| Định dạng mô hình | `.glb` (glTF 2.0) đã nén Meshopt + Quantization |
| Định dạng texture | KTX2 (chính), WebP (dự phòng) |
| Kích thước texture | 256–512 (thường), tối đa 1024 (vật thể chính), 2048 chỉ khi thật sự cần và chỉ cho mức High |
| Tam giác mỗi vật thể (LOD0) | Cây/vật nhỏ: ≤ 1.500–3.000; công trình vừa: ≤ 10.000; công trình chính: ≤ 30.000 |
| Số material mỗi vật thể | Tối đa 1–2 |
| Cây cối ở xa | Billboard/Impostor |
| Dung lượng mỗi `.glb` | Vật thể nhỏ: vài chục KB; công trình lớn: ≤ 1 MB (sau nén) |
| Đặt tên LOD | `tenvatthe_LOD0`, `tenvatthe_LOD1`, `tenvatthe_LOD2` |
| Pivot / tỷ lệ | Thống nhất đơn vị (mét), pivot đặt ở đáy vật thể |

---

## 4. Lộ trình thực hiện đề xuất

| Giai đoạn | Nội dung | Kết quả bàn giao |
|---|---|---|
| **1. Khảo sát & đo đạc** | Đo hiệu năng hiện tại (FPS, dung lượng, draw call, RAM GPU) trên bộ thiết bị kiểm thử; lập danh sách tài nguyên nặng | Báo cáo baseline |
| **2. Pipeline tối ưu tài nguyên** | Xây script tự động: simplify/LOD → bake → nén Meshopt/Quantization → KTX2/WebP | Pipeline chạy tự động + bộ tài nguyên mới |
| **3. Runtime** | LOD, Impostor/Billboard, Instancing, Culling, chunk streaming, giải mã trong Worker | Bản dựng thử nghiệm |
| **4. Adaptive Quality** | Phân loại thiết bị, mức Low/Medium/High, Dynamic Resolution, xử lý mất context | Hệ thống tự thích ứng |
| **5. Tải & Cache** | Progressive loading, Service Worker, CDN, Brotli, HTTP/2–3 | Thời gian tải đạt KPI |
| **6. Tích hợp Studio** | Auto-optimize khi upload, báo cáo ngân sách, xem trước theo mức chất lượng | Studio đồng bộ với game |
| **7. Kiểm thử & nghiệm thu** | Test trên toàn bộ thiết bị, so sánh với baseline, sửa lỗi | Báo cáo kết quả cuối |

---

## 5. Tiêu chí nghiệm thu

- [ ] Đạt các KPI ở **mục 1** trên tất cả nhóm thiết bị kiểm thử.
- [ ] Toàn bộ mô hình đã chuyển sang `.glb` nén Meshopt + Quantization; texture đã bake và dùng KTX2/WebP.
- [ ] Mỗi mô hình có LOD tự động; cây cối/vật thể xa dùng Billboard/Impostor, chuyển đổi mượt không bị "nhảy hình".
- [ ] Frustum culling, chunk streaming và giải phóng bộ nhớ hoạt động; không tăng RAM liên tục khi di chuyển lâu.
- [ ] Hệ thống **tự nhận diện thiết bị** và áp dụng mức chất lượng phù hợp; có tự hạ/nâng chất lượng theo FPS.
- [ ] Không treo/đơ trình duyệt khi tải; giao diện vẫn phản hồi trong lúc tải tài nguyên.
- [ ] Trang `studio3d.xanuicam.vn/*` có pipeline tự tối ưu khi tải mô hình lên và hiển thị báo cáo ngân sách.
- [ ] Hoạt động ổn định trên Chrome, Safari (iOS), Firefox, Edge, và trình duyệt mặc định của Android.
- [ ] Có tài liệu hướng dẫn quy trình chuẩn hóa tài nguyên cho đội nội dung/biên tập.
- [ ] Bàn giao **báo cáo so sánh trước/sau** (số liệu + video/ảnh minh họa).

---

## 6. Công cụ & thư viện tham khảo

| Mục đích | Công cụ |
|---|---|
| Nén & tối ưu glTF | `gltfpack` (meshoptimizer), `glTF-Transform` |
| Giải mã Meshopt | `MeshoptDecoder` (WASM) |
| Nén texture | `KTX2` / `Basis Universal` (`toktx`, `basisu`, glTF-Transform) |
| Tạo LOD | meshoptimizer simplifier, glTF-Transform `simplify`, Blender Decimate |
| Bake texture | Blender (Cycles Bake), Substance (tùy chọn) |
| Impostor/Billboard | Công cụ tạo atlas nhiều góc nhìn (script riêng hoặc thư viện impostor) |
| Nhận diện GPU | `detect-gpu` |
| Giám sát hiệu năng | `stats.js`, Chrome DevTools Performance, Spector.js, `renderer.info` |
| Kiểm thử Web | Lighthouse, WebPageTest, BrowserStack/thiết bị thật |

---

## 7. Lưu ý quan trọng gửi lập trình viên

1. Các con số (số tam giác, dung lượng, tỷ lệ LOD 100% / 40% / 12%) là **giá trị khởi điểm đề xuất**, cần tinh chỉnh theo dữ liệu đo thực tế của từng cảnh.
2. **Ưu tiên đo lường trước khi tối ưu:** xác định điểm nghẽn thật (CPU, GPU, mạng, hay RAM) để xử lý đúng chỗ.
3. **Không đánh đổi trải nghiệm máy mạnh:** máy cấu hình cao vẫn phải có chất lượng cao nhất (mức High); tối ưu chủ yếu nhằm bảo đảm máy yếu chạy được và máy mạnh vẫn đẹp.
4. Mọi tính năng phải **tự động** áp dụng theo thiết bị truy cập, người chơi không cần thao tác cài đặt.
5. Mọi thay đổi cần có **cơ chế quay lui (rollback)** và triển khai thử trên môi trường staging trước khi đưa lên chính thức.

---
*Tài liệu yêu cầu kỹ thuật chuẩn hóa dành cho `3d.xanuicam.vn/tham-quan` và `studio3d.xanuicam.vn/*`.*
