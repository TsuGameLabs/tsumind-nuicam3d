# Báo cáo hiệu năng - trò chơi `/tham-quan` + studio (kế hoạch O)

> Phần TRƯỚC (baseline) đo ở phase O1 ngày 22/10/2026 trên mã `30d9d37` (= production 464577d5). Phần SAU ghi ở O8 (nghiệm thu), các phase
> giữa (O4, O6) thêm dòng vào mục 6. KPI: kế hoạch `docs/ke-hoach/KE_HOACH_THU_HOI_TOI_UU_22_10.md` mục 1.2 (bảng trong `src/loi/bo-nho-gpu.ts`).

## 1. Cách đo (lặp lại được)
```bash
npm run build && npm run build:studio && npm run kpi                       # byte bản build (tĩnh)
npx vite preview --port 3010 &                                            # bản build trò chơi
npx vite preview --config vite.studio.config.ts --outDir dist-studio --port 3011 &
CHROME=~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome node tools/thu/do-hieu-nang.mjs [tro-choi] [studio] --json <tệp>
CHROME=... node tools/thu/do-lop.mjs thap|vua                             # lượt vẽ / tam giác theo lớp cảnh
```
- **Byte qua dây** = mọi phản hồi mạng (CDP) quy về cỡ Cloudflare Pages GỬI THẬT (`tools/kiem-tra/nen-cloudflare.mjs`). Đo production
  22/10: Cloudflare nén Brotli ~mức 4 (`tham-quan-*.js` 92 149 B = q4 đúng từng byte) và CHỈ nén kiểu văn bản (js / css / html / json / svg /
  wasm); **`.bin` (application/octet-stream) và `.glb` (model/gltf-binary) đi THÔ** (`curl -H 'Accept-Encoding: br'` không có
  `content-encoding`). Đây là phát hiện lớn nhất của O1 - xem mục 4.
- **Tải đầu** = tới mốc TƯƠNG TÁC ĐƯỢC (vòng lặp trò chơi ghi số đo đầu `__do`); **toàn cảnh** = sau 4 giây trò chơi + mạng lặng 6 giây. Ở
  baseline hai số TRÙNG nhau: mọi thứ (cả mô hình nhân vật / NPC) tải TRƯỚC khi chơi được - không có gì tải dần.
- **Mạng 4G** = phần mạng của TTI (`giayTaiMang`: 4 vòng khứ hồi + byte / băng thông; 4G = 9 Mb/s 170 ms, 4G chậm = 1,6 Mb/s 150 ms). Phần
  CPU (phân tích JS, WASM Rapier, dựng cảnh) KHÔNG đo được ở máy thử (SwiftShader 1-3 khung/giây) - lấy ở máy thật (O8).
- **Bộ nhớ GPU ước** = duyệt cả cảnh (kể cả đối tượng đang ẩn - cận trên): bộ đệm đỉnh / chỉ số / instance (khử trùng theo mảng) + kết
  cấu (rộng x cao x byte/px, mipmap x4/3) + bản đồ bóng + khung vẽ (trước / sau / độ sâu + MSAA). Sai số cỡ +-20 %.
- Khung 1280 x 720, tỉ lệ điểm ảnh 1 (máy thử), 10 giờ sáng, người chơi nữ, tắt TẢI NGẦM gói offline (chỉ chạy khi Wi-Fi) và nhiều người chơi.
  Ba chỗ: trụ sở UBND (đông công trình / người / xe), giữa ruộng (-1812, -679), ga cáp treo Lâm Viên (-2388, -2379).
- FPS: KHÔNG đo (máy không card đồ hoạ). Mục 7 là danh sách đo máy thật.

## 2. Byte bản build (`npm run kpi`, 22/10/2026)
| | Trò chơi `dist/` | Studio `dist-studio/` |
|---|---|---|
| Số tệp | 130 | 151 |
| Thô | 12,56 MB | 14,61 MB |
| Qua dây (Cloudflare thật) | **8,79 MB** | 9,68 MB |
| Nếu nén Brotli q11 mọi tệp | 4,51 MB | 5,24 MB |
| Trang nạp tĩnh (HTML + JS / CSS) | `tham-quan` 334 kB, `nhung` 28 kB, `index` 5 kB | `studio` 315 kB, `quan-tri` 12 kB |

Tệp nặng nhất (qua dây): `nhan-vat-nu.glb` 2 087 kB, `nhan-vat-nam.glb` 2 034 kB (Brotli được 785 / 746 kB), `vanh-dai.bin` 1 069 kB (Brotli
360), `rapier.es-*.js` 691 kB, `dia-hinh.bin` 375 kB (Brotli 144), `ve-tinh.webp` 290 kB, `ban-do-2d-*.js` 287 kB (chỉ bản đồ nhúng), `vanh-dai.webp`
247 kB, `basis_transcoder.wasm` 240 kB (KTX2 đang tắt - không tải), studio thêm `rhino3dm.wasm` 980 kB (chỉ khi nhập .3dm).

## 3. Baseline KPI theo mức x chỗ (trước tối ưu)
| Mức | Chỗ | Tải đầu MB (tệp) | Mạng 4G s | 4G chậm s | Lượt vẽ | Tam giác | GPU MB (đệm / ảnh / bóng / khung) | Hình | Kết cấu | JS heap MB |
|---|---|---|---|---|---|---|---|---|---|---|
| Thấp | trụ sở | **6,61** (102) | **6,84** | 35,3 | **170** | **207 557** | 75,7 (35,9 / 29,3 / 0 / 10,6) | 101 | 23 | 112 |
| Thấp | ruộng | **6,61** (102) | **6,84** | 35,3 | **141** | **236 207** | 75,7 (35,9 / 29,3 / 0 / 10,6) | 94 | 22 | 112 |
| Thấp | cáp treo | **6,56** (101) | **6,80** | 35,0 | **160** | **206 893** | 75,7 (35,9 / 29,3 / 0 / 10,6) | 92 | 22 | 111 |
| Vừa | trụ sở | 7,84 (108) | **7,99** | 41,7 | **291** | **496 561** | 151,1 (61,0 / 47,4 / 4 / 38,7) | 202 | 66 | 144 |
| Vừa | ruộng | 7,91 (110) | **8,05** | 42,1 | **244** | **457 729** | 136,8 (58,6 / 35,6 / 4 / 38,7) | 141 | 24 | 136 |
| Vừa | cáp treo | 7,86 (109) | **8,01** | 41,8 | **280** | **498 659** | 151,1 (61,0 / 47,4 / 4 / 38,7) | 156 | 64 | 145 |
| Cao | trụ sở | 7,89 (109) | **8,03** | 42,0 | **421** | 702 398 | 163,1 (61,0 / 47,4 / 16 / 38,7) | 208 | 72 | 144 |
| Cao | ruộng | 7,89 (109) | **8,03** | 42,0 | **426** | 680 207 | 148,8 (58,6 / 35,6 / 16 / 38,7) | 143 | 26 | 137 |
| Cao | cáp treo | 7,86 (109) | **8,01** | 42,0 | **408** | 710 792 | 163,1 (61,0 / 47,4 / 16 / 38,7) | 162 | 71 | 144 |
| Studio | mặc định | 2,63 (58) | 3,14 | 14,4 | 12 | 108 469 | 85,2 (42,0 / 15,0 / 0 / 28,2) | 12 | 2 | 62 |

**Đậm** = vượt KPI của mức. Tóm tắt so trần (Thấp / Vừa / Cao):
| Chỉ tiêu | Trần | Đo được (xấu nhất) | Kết luận |
|---|---|---|---|
| Tải lần đầu | 5 / 8 / 12 MB | 6,61 / 7,91 / 7,89 | Thấp VƯỢT x1,32; Vừa sát trần; Cao đạt |
| TTI 4G (chỉ phần mạng) | 5 / 3 / 2 s | 6,84 / 8,05 / 8,03 | VƯỢT cả ba (x1,4 / x2,7 / x4) - chưa cộng CPU |
| Lượt vẽ | 100 / 200 / 300 | 170 / 291 / 426 | VƯỢT cả ba (x1,7 / x1,46 / x1,42) |
| Tam giác | 150 k / 400 k / 1 M | 236 k / 499 k / 711 k | Thấp x1,57, Vừa x1,25; Cao đạt |
| Bộ nhớ GPU (ước) | 150 / 300 / 500 MB | 76 / 151 / 163 | ĐẠT cả ba, dư >= 50 % |

Studio (cảnh mặc định, CHƯA có dữ liệu D1 vì bản preview không có `/api/studio`): nhẹ; ngân sách cả cảnh có công trình thật đo lại ở O7 qua bảng
ngân sách trong studio.

## 4. Phát hiện (xếp theo lợi ích / công)
1. **Cloudflare không nén `.glb` / `.bin`** - 5,1 MB trong 6,6 MB tải đầu mức Thấp đi thô. Hai mô hình nhân vật (người chơi + NPC dùng cả hai
   giới) 4,1 MB thô -> 1,5 MB nếu nén; `dia-hinh.bin` 375 -> 144 kB; `vanh-dai.bin` 1 069 -> 360 kB. Meshopt được THIẾT KẾ để đi kèm nén chung
   (gzip / Brotli) - thiếu bước này thì mất ~60 %. Hướng (O6, 0 đồng, không đụng CSP): lúc dựng ghi bản `.gz` (hoặc `.br`), trình duyệt giải
   bằng `DecompressionStream('gzip')` có sẵn (không WASM, không eval). Đo gzip -9 từng tệp: nhân vật 2 087 / 2 034 -> 846 / 806 kB, `dia-hinh.bin`
   375 -> 183 kB, `vanh-dai.bin` 1 069 -> 464 kB, các `.glb` khác bớt 0,47 MB -> ước tải đầu Thấp **6,6 -> ~3,7 MB** (đạt 5 MB), Vừa / Cao
   ~7,9 -> ~4,4 MB; mạng 4G Thấp ~4,1 s (đạt 5 s), Vừa / Cao ~4,7 s (vẫn vượt 3 / 2 s -> cần thêm mục 2). Phương án đặt `Content-Type` văn bản qua `_headers` để Cloudflare tự nén bị loại: dựa vào danh sách kiểu của
   Cloudflare (không cam kết), và nói dối kiểu tệp với trình duyệt / Service Worker.
2. **Không có gì tải dần**: tải đầu = toàn cảnh. Mô hình NPC / nhân vật thứ hai, vành đai 5 km (Vừa / Cao, 1,3 MB thô), mô hình công trình xa
   đều chặn mốc tương tác được. O6: cảnh cơ bản (địa hình + ảnh vệ tinh + người chơi) trước, phần còn lại sau mốc tương tác theo khoảng cách.
3. **Lượt vẽ vượt ở mọi mức** - đóng góp theo lớp ở mục 5: cáp treo 60 lượt dù chỉ 1,5 k tam giác, khu dân cư 36-49, cây 14-49, vành đai 34.
   Hướng: O3 (cây impostor), O4 (LOD + gộp theo chất liệu, `BatchedMesh` có sẵn trong 0.170; gộp tĩnh cáp treo).
4. **Tam giác Thấp x1,57, Vừa x1,25** - mặt ĐƯỜNG 108 836 tam giác ở MỌI mức (52 % của Thấp, không LOD) + khu dân cư; bỏ được nửa lưới
   đường xa ở Thấp là đạt trần 150 k. Thêm vào O4 (không có trong bảng phase - ghi ở kế hoạch).
5. **Bộ nhớ GPU dư nhiều** (xấu nhất 163 / 500 MB) -> theo chốt mục 2 của kế hoạch, **O5 (kết cấu nén GPU) KHÔNG cần** trừ khi O3 / O4 làm
   tăng; ghi lại ở O5 với số đo này. Khung vẽ là phần lớn thứ ba (38,7 MB ở 1280 x 720 có MSAA) - trên điện thoại DPR 3 bị kẹp 1 / 1,5 / 2
   theo mức nên không tăng quá 2,25 lần ở Vừa; O2 (độ phân giải động) giữ trong trần.
6. JS heap 111-145 MB (cả Rapier WASM + dữ liệu) - theo dõi ở máy 2-3 GB RAM (mục 7).
7. `rapier.es-*.js` 691 kB qua dây (bản `-compat` nhúng WASM dạng base64 trong JS: 2 MB thô, phải giải base64 rồi mới biên dịch). Đã
   `import()` trễ (`src/loi/vat-ly.ts:66`), không ở gói khởi động, nhưng vẫn chặn mốc tương tác được. O6: so bản không-compat (tệp `.wasm`
   riêng, `WebAssembly.instantiateStreaming` - biên dịch trong lúc tải, Cloudflare nén được) - nếu đổi thì BẮT BUỘC xem trước Pages (CSP).

## 5. Lượt vẽ / tam giác theo lớp cảnh (`do-lop.mjs`, trụ sở, 10 giờ)
Ẩn từng nhóm con cấp một của cảnh, đo phần giảm. Phần còn lại (nhân vật người chơi, bầu trời, nhãn...) ~15 lượt vẽ.
| Lớp | Thấp: tam giác / lượt vẽ | Vừa: tam giác / lượt vẽ | Ghi chú -> phase |
|---|---|---|---|
| `duong` (mặt đường) | 108 836 / 3 | 108 836 / 3 | **52 % tam giác mức Thấp**, KHÔNG đổi theo mức (không LOD) -> O4: lưới đường theo ô + thưa theo khoảng cách / theo `heSoLod` |
| `khu-dan-cu` (nhà mẫu) | 53 214 / 36 | 109 932 / 49 | lượt vẽ lớn thứ hai -> O4: LOD theo kích thước chiếu + gộp chất liệu (`BatchedMesh`) |
| `cap-treo` | 1 556 / **60** | 1 556 / **60** | lớp tốn lượt vẽ NHẤT dù ít tam giác (cáp / cabin / trụ từng lưới rời) -> O4: gộp tĩnh, cabin instancing |
| `dia-hinh` | 18 880 / 14 | 47 872 / 14 | đã LOD theo `heSoLod` |
| `cay` | 10 354 / 14 | 39 546 / 49 | -> O3 impostor (một lượt vẽ / loài / ô) |
| `vanh-dai` | - | 13 288 / 34 | vành đai 5 km (Vừa / Cao) -> O4 gộp ô xa |
| `dia-danh` | 480 / 15 | 484 / 17 | nhãn / cột sáng |
| `ven-duong`, `bac-cong`, `bang-ten`, `mat-nuoc`, `cong-trinh`, `nha`, ... | < 2 000 / <= 6 mỗi lớp | tương tự | |

Ưu tiên lượt vẽ: cáp treo (60) + khu dân cư (36-49) + cây (14-49) + vành đai (34) = 2/3 tổng. Ưu tiên tam giác mức Thấp: đường (52 %) + khu dân cư (26 %).

## 6. Khuyến nghị nâng three.js (CHỈ khuyến nghị - không làm trong kế hoạch O)
Hiện 0.170.0 (11/2024); mới nhất 0.186.1 (24/09/2026), 16 bản phát hành.
- **Gói**: toàn bộ `three.module` rút gọn + gzip: 174,6 kB (0.170) -> 188,8 kB (0.186) = **+14 kB** (+8 %), nằm ở chunk lõi three.js (ngoài
  ngân sách 300 kB nhưng vào tải đầu).
- **Vỡ / đổi hành vi với mã hiện có** (tìm trong 0.186): `PCFSoftShadowMap` BỊ GỠ (tự lùi `PCFShadowMap`, bóng cứng hơn) - dùng ở
  `src/the-gioi/mat-troi.ts:100`; `Clock` bị đánh dấu bỏ (mã không dùng); `Matrix3.rotate / scale / translate` bỏ (mã không dùng); thư mục
  loader thêm Gaussian splat / HDRLoader, bỏ LottieLoader (không dùng). `@types/three` phải nâng theo; MeshoptDecoder / GLTFLoader cùng đường dẫn.
- **Lợi ích cho con đường WebGL2**: nhỏ - phần lớn 16 bản là WebGPU / TSL (đã chốt KHÔNG làm đợt này). `BatchedMesh` (gộp lượt vẽ cho O4) và
  `InstancedMesh` (O3) có đủ ở 0.170.
- **Khuyến nghị: GIỮ 0.170 suốt kế hoạch O** (đổi engine giữa lúc đo trước / sau làm số đo không so được, +14 kB, đổi bóng). Mở một phase riêng
  SAU O8: nâng 0.186.x + `@types/three`, thay `PCFSoftShadowMap` bằng `PCFShadowMap` + `shadow.radius` / `VSMShadowMap` (so ảnh), chạy lại
  `do-hieu-nang.mjs` + nhóm thử trình duyệt chính; cân nhắc lại WebGPU khi có lý do (Safari / Android hỗ trợ rộng).

## 7. Đo ở máy thật (người dùng - O8)
FPS di chuyển + TTI đầy đủ + sập vì hết bộ nhớ: Android 2-3 GB (Chrome), iPhone 8 / X (Safari), laptop GPU tích hợp (Chrome / Edge / Firefox).
Mở `https://3d.xanuicam.vn/tham-quan`, chọn từng mức trong Cài đặt, đi bộ 1 phút ở trụ sở -> ghi số FPS góc HUD (rê / chạm ô FPS: kèm số tam giác).

## 8. Lịch sử đo
| Ngày | Phase | Mã | Thấp tải đầu MB / lượt vẽ / tam giác | Vừa | Cao | Ghi chú |
|---|---|---|---|---|---|---|
| 22/10/2026 | O1 baseline | 30d9d37 | 6,61 / 170 / 236 k | 7,91 / 291 / 499 k | 7,89 / 426 / 711 k | xấu nhất 3 chỗ |
