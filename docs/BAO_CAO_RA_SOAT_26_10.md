# Báo cáo RÀ SOÁT KIẾN TRÚC + KHOẢNG TRỐNG (phase R1, 27/10/2026)

> Phase R1 của `docs/ke-hoach/KE_HOACH_NANG_CAP_26_10.md`. KHÔNG sửa mã, KHÔNG phát hành. Đo trên `origin/main` e25deba
> (v0.33.0: trò chơi Pages e848f53b, studio 1c8ab6f4). Đề xuất chèn / tách phase ở mục 4 - người dùng ĐÃ CHỐT 27/10, đã ghi vào mục 3,
> 4, 6 của kế hoạch.

## 1. Đối chiếu `docs/tai-lieu-goc/*` với những gì đã làm

Nguồn tiến độ: bảng Tiến độ của `docs/ke-hoach/*` (đợt 1-9, đợt 4 A-G, kế hoạch 21/10-26/10) + `QUYET_DINH.md` + mã hiện có.
Ký hiệu: ✅ đã làm · 🟡 làm một phần · ❌ còn thiếu · ⛔ bỏ có lý do.

### 1.1 Trò chơi (20261011 kế hoạch gốc, 20261014 / 20261015 tổng thể v4)
| Hạng mục (mục tài liệu) | Trạng thái | Bằng chứng / ghi chú |
|---|---|---|
| Địa hình DEM, OSM đường / nhà, ranh xã, hệ toạ độ (11 §3, §8.1) | ✅ | `tools/geo/`, `loi/toa-do.ts`, `vn2000.ts`; ranh OSM tạm - CHƯA công bố (`QUYET_DINH` 11.1). |
| Nhân vật chân thực + tạo hình (11 §5) | ✅ | Nhân vật v2 (B1-B5): 33 khoá hình, 11 biểu cảm, áo / quần / giày / tóc, modal "Nhân vật của bạn". |
| Trang phục dân tộc (11 §5.3) | ⛔ | Chờ người am hiểu tư vấn (`QUYET_DINH` 5.3). |
| Đi bộ / bơi / xe / bay / dù / cáp treo (11 §7.2, §2.2) | ✅ | `lai-xe.ts`, `vat-ly.ts`, `cap-treo.ts`, H2 bay tự do, H3 bấm để đi. |
| HUD, bản đồ nhỏ, địa danh, dịch chuyển, tham quan tự động, kiosk (11 §7.3-7.4) | ✅ | `src/giao-dien/`, `tour.ts`. |
| Giờ / thời tiết / âm thanh (11 §7.5) | ✅ | `thoi-tiet.ts`, `am-thanh/`. |
| Chụp ảnh / chế độ ảnh / quay phim / album (11 §7.6, photo-cinema) | 🟡 | F1, F2, checkin + album xong. Quay phim dùng `MediaRecorder`; nhánh WebCodecs (tài liệu gọi là "ưu tiên") chưa có - chất lượng / tốc độ khung hình trên máy yếu kém hơn. Ưu tiên thấp. |
| NPC + CSKV (11 §8.6) | ✅ | `nhan-vat-npc.ts`, `npc-tat-dinh.ts`, CSKV. |
| Nhiều người chơi, câu mẫu, chống spam (v4) | ✅ | `workers/phong` (DO), M1 / M2 (gói nhị phân, nội suy) còn CHƯA làm theo kế hoạch 22/10. |
| Phát hiện vi phạm giao thông (v4 §6) | ✅ | `loi/vi-pham.ts` 7 loại, nghỉ 20 s, kiểm báo nhầm < 2%. |
| **Dẫn chứng pháp luật trong lời nhắc vi phạm (v4 §6.3 "BẮT BUỘC")** | ❌ | `main.ts:1677` chỉ trích luật khi gói nội dung có văn bản ĐÃ THẨM ĐỊNH - nhưng KHÔNG có đường nào để soạn / thẩm định / xuất bản văn bản luật lên D1 (xem dòng kế tiếp). Hiện chỉ hiện "cách làm đúng". |
| **NPC hỏi đáp / trắc nghiệm (v4 §5.2-5.6, 20261015 §6)** | 🟡 | Lõi `loi/noi-dung.ts` (luật, câu hỏi, NPC, cây hội thoại, quy trình soạn -> duyệt -> thẩm định -> xuất bản, 3 luật cứng có test) + trò chơi đọc `/api/noi-dung` + chấm điểm ở Worker. NHƯNG: studio chỉ giữ câu hỏi CSV trong `localStorage` (`studio/main.ts:2641`); KHÔNG có tuyến `/api/studio/*` ghi `goi_noi_dung`, KHÔNG có màn soạn luật / NPC / cây hội thoại, KHÔNG có "chơi thử NPC", KHÔNG có thống kê câu hỏi (20261015 §6.4). Thực tế: trò chơi chưa có NPC hỏi đáp nào trừ khi chèn tay vào D1. |
| Điểm, sổ cái chỉ-thêm, xếp hạng, cửa hàng đổi điểm, hồ sơ công dân (v4 §7) | ✅ | `workers/api/src/so-cai.ts`, `diem.ts`, `the-tai-khoan.ts`. Chỉ vật phẩm trong game (`QUYET_DINH`). |
| Đăng nhập Google (sso §4) | 🟡 | Mã xong (E1); cần người dùng đặt khoá Google (PHIẾU E1). |
| Đăng nhập Zalo / Facebook (sso §4.3) | ❌ | CHỜ NGƯỜI DÙNG cấp khoá ứng dụng (PHIẾU E4). |
| Offline-first: Cache API, manifest có băm, Outbox, cập nhật an toàn (sso §6) | ✅ | E3, `giao-dien/outbox.ts`, `sw.js`. |
| PWA cài được (sso §6.11, kênh C) | ✅ | G4 đợt 4. |
| APK (TWA / Capacitor) + Tauri tải thẳng (sso §6.11, `QUYET_DINH` Phát hành) | ❌ | Chưa làm - cần SDK Android / chữ ký; đợt 4 G4 chỉ làm phần không cần SDK. |
| Thử trên máy thật theo ma trận thiết bị (11 §13.5, photo-cinema §10.1) | ❌ | Việc người dùng (PHIẾU G4 đợt 4); O8 sẽ ra danh sách thử. |
| Màn "Ghi nguồn" / giấy phép (11 §3.4) | ✅ | `LICENSES.md` phát hành + ghi nguồn OSM ở trang. |
| Khả năng truy cập (11 §10.4) | 🟡 | Xem mục 2.6. |

### 1.2 World Editor / studio (20261014 world-editor, 20261019 nâng cấp - qua kế hoạch 23/10, 26/10)
| Hạng mục | Trạng thái | Ghi chú |
|---|---|---|
| Bố cục, Command undo / redo, thư viện tài sản, nhập GLB (§6.1-6.3) | ✅ | Đợt 9 Q12-Q16, E0-E2d, E1b ribbon Office. |
| Địa hình + đường + vùng (§6.4-6.5) | 🟡 | Có cọ địa hình, đường, vùng; heightmap 16-bit / nước nâng cao = E5. |
| Phiên bản, gửi duyệt, xuất bản, vai trò (§8.1, §8.3) | ✅ | `gui_duyet`, `goi_the_gioi` có số phiên bản, vai trò D1 + Access. |
| Outliner / lớp / nhóm; CAD chính xác; khối tham số | ❌ | Đã lên lịch: E3, E6, E7. |
| Đồng bộ thời gian thực nhiều người cùng sửa (§8.2, §8.4) | ⛔ | Thay bằng "mỗi người một bản nháp + gửi duyệt" (đợt 9 Q9) - ít người sửa, tránh chi phí DO / xung đột. Giữ quyết định. |
| AI Agent khoanh vùng -> tự dựng cảnh (§7) | ⛔ | Gọi mô hình ngôn ngữ trái tiêu chí 0 đồng; thay bằng dựng THEO LUẬT (`khu-dan-cu.ts`, mẫu vùng). Có thể xem lại khi có ngân sách. |
| Content Studio luật / câu hỏi / NPC (v4 §5, 20261015 §6) | ❌ | Như dòng NPC ở 1.1 - KHOẢNG TRỐNG LỚN NHẤT. |

### 1.3 Bảo mật (20261014 / 20261015 bảo mật)
| Hạng mục | Trạng thái | Ghi chú |
|---|---|---|
| Build an toàn: bỏ console / sourcemap, làm rối, giấy phép (§5) | ✅ | G1, `javascript-obfuscator`, cổng vệ sinh bản build. |
| Header + CSP + nonce (§6) | ✅ | `_headers`, `functions/_middleware.js`; không `unsafe-eval`. |
| Access JWT RS256 + vai trò + đóng khi thiếu cấu hình (§7) | ✅ | `workers/api/src/access.ts`. |
| CSRF: hiện `x-studio: 1` + `content-type: application/json` (preflight) | 🟡 | Đủ chống CSRF cổ điển; AN1 thêm token phiên + kiểm `Origin`. |
| Nhật ký kiểm toán bất biến (§11.1) | 🟡 | `nhat_ky_doi_tuong` có trigger chặn sửa; AN1 thêm bảng `kiem_toan` cho thao tác an ninh. |
| Cảnh báo / Telegram, 2 lớp (§11.2) | ❌ | Đã lên lịch AN3 / AN4. |
| Server-authoritative điểm (§9) | ✅ | Sổ cái + chấm ở Worker, đáp án không xuống máy khách. |
| Sao lưu (§10) | ✅ | D1 -> R2 hằng ngày, giữ 30 bản. |
| CI / kiểm tra tự động (§13) | 🟡 | Không có CI (billing); thay bằng `kiem-tra-phat-hanh` ở máy. |

### 1.4 Tài nguyên (20261016 spec v2)
| Hạng mục | Trạng thái | Ghi chú |
|---|---|---|
| `.glb` Meshopt + manifest có băm + AssetManager đếm tham chiếu | ✅ | Đợt R. |
| KTX2 | 🟡 | Tắt mặc định (treo production 16/10); O5 chỉ làm khi O1 vượt bộ nhớ GPU. |
| Chunking / LOD / impostor / thứ tự tải | 🟡 | O3, O4, O6 đã lên lịch. |
| Ngân sách hiệu năng tự động | ✅ | `tools/kiem-tra/ngan-sach.mjs` (đạt - mục 2.3). |

## 2. Rà codebase

### 2.1 Kích thước / độ rối
| Tệp | Dòng | Byte | Nhận xét |
|---|---|---|---|
| `src/main.ts` | 3 909 | 282 kB | MỘT hàm `khoiDong` từ dòng 199 tới hết (~3 700 dòng, 35 khối `// ----`). Khối phím tắt + vòng lặp `2374-3823` (~1 450 dòng) lớn nhất. Mọi lớp chia sẻ biến trong closure -> khó test, mỗi phiên agent phải grep / đọc theo đoạn (tốn ngữ cảnh). |
| `src/studio/main.ts` | 3 249 | 277 kB | Cùng kiểu: một `khoiDong` từ dòng 91; 42 dòng > 300 ký tự. X3 / E3 / E6 / E7 đều sẽ đụng tệp này. |
| `src/studio/quan-tri.ts` | 1 013 | 83 kB | Mọi thẻ quản trị trong một tệp - X2 (router + bảng chung) là lúc tách tự nhiên. |
| `workers/api/src/studio.ts` | 719 | 58 kB | Mọi tuyến `/api/studio/*` trong một tệp; AN1-AN4 sẽ thêm nhiều tuyến -> nên tách theo miền (`studio/an-ninh.ts`...) ngay trong AN1. |

Trùng lặp giữa hai `main.ts`: chỉ 2 dòng dài trùng (kho `localStorage`, nạp `dia-hinh.json`) - THẤP. Lõi dùng chung đã đúng chỗ ở `src/loi/`.

**Kế hoạch tách module theo miền (không đổi hành vi):** bóc closure thành module có "ngữ cảnh" tường minh
(`{ canh, vl, nv, hud, kho, phatSuKien }`) - mỗi module export `khoi(ngữ cảnh)` trả về `{ buoc(dt), huy() }`.
- Trò chơi: `src/tro-choi/{dieu-khien-phim, goc-nhin, bay, phuong-tien, vi-pham-npc, chup-quay, nhieu-nguoi, tai-khoan-offline, vong-lap}.ts`;
  `main.ts` còn ~400 dòng nối lớp.
- Studio: `src/studio/{cong-cu-ve, thanh-phan, dan-bong, gan-toa, noi-dung, xuat-ban, ban-phim}.ts`; `main.ts` ~400 dòng.
- Bảo hiểm: hồi quy `tools/thu/dot-h1/h2/h3`, `dot-e1/e1b/e2` + vitest trước / sau; so kích thước gói khởi động (không được tăng).

### 2.2 Lõi thiếu test
135 module `src/loi/`, 119 tệp test (1 229 phép thử). 9 module KHÔNG test nào import: `dam-dong` (134 dòng), `vanh-dai` (89), `ik` (63),
`vach-gach` (54), `tuyen-duong` (41), `tron-xa` (40), `tham-co` (36), `tia-dia-hinh` (27), `studio-quyen` (20 - quyền studio phía máy
khách, nên có test dù Worker kiểm lại). Worker: 22 / 22 module đều có test qua `src/loi/__tests__` (tốt). `tools/thu/`: 99 bài, một số
hỏng sẵn (vd `dot4-d3` - `#duong-ten` đã gỡ) - chưa có danh sách "bài hồi quy còn sống".

### 2.3 Ngân sách gói (đo `dist/` 27/10, gzip -9)
| Gói | Đo | Trần |
|---|---|---|
| Khởi động trò chơi | **179 kB** | 300 kB - còn dư 121 kB (lưu ý "GOI KHOI DONG sát trần" trên BOARD đã CŨ, nên sửa). |
| `rapier.es` (nạp trễ) | 765 kB | - lớn nhất; bản `-compat` nhúng WASM dạng base64 trong JS (+33% trước nén, không biên dịch dạng luồng). |
| Bản đồ 2D MapLibre | 283 kB | 300 kB - sát trần. |
| Mô hình | 1,85 MB | 2,5 MB |
Đề xuất: đưa "Rapier bản không-compat (tệp `.wasm` riêng, `instantiateStreaming`, Pages nén Brotli `.wasm`)" vào O6 hoặc N1 -
cần thử bản xem trước Pages (CSP `wasm-unsafe-eval` đã có).

### 2.4 Phụ thuộc
- Chạy (production): `three` 0.170 (mới nhất 0.186), `@dimforge/rapier3d-compat` 0.14 (0.21), `maplibre-gl` 6.13 (6.16). `npm audit --omit=dev`: **0 lỗ hổng**.
- Phát triển: 8 cảnh báo (2 critical `tinypool`, 4 high `sharp` / libvips, 2 moderate `esbuild` dev server, `@vitest/mocker`). Không vào bản
  build, nhưng `esbuild` <= 0.24 cho phép trang lạ đọc dev server (máy dùng chung với agent ubnd) và `sharp` xử lý ảnh đầu vào ở `tools/`.
  Sửa = vite 5 -> 6/7, vitest 2 -> 3/4, sharp 0.33 -> 0.35 (phá API nhỏ) - gom vào N1 hoặc phase nhỏ riêng.
- `typescript` 5.6 (mới 7.0), `vite` 5.4 (8.3): N1 nên tách bước "công cụ build" khỏi bước "three / Rapier" để dễ khoanh lỗi.

### 2.5 Bảo mật (OWASP Top 10 cho Worker - bổ sung `docs/bao-mat-may-chu.md`)
| Mục | Hiện trạng | Cần làm |
|---|---|---|
| A01 Kiểm soát truy cập | Studio đóng khi thiếu Access; `workers_dev = false`; Pages Function chỉ chuyển tuyến đã liệt kê. | AN1 tách quyền An ninh. |
| A02 Mật mã | Vé phòng AES-GCM, cookie HttpOnly, `PHIEN_KHOA` chung. | Ghi quy trình xoay khoá vào `HUONG_DAN_AN_NINH` (AN4). |
| A03 Tiêm | D1 câu có tham số; `innerHTML` 7 chỗ, không chỗ nào nội suy `${}`. | - |
| A04 Thiết kế | Trò chơi nhận `postMessage` / cho nhúng từ **mọi `http://localhost:<cổng>`** ngay ở bản production (`src/loi/nhung.ts:18, 26`) và `frame-ancestors` có `http://localhost:3008`. Rủi ro thấp (cần trang độc trên máy người chơi) nhưng không cần thiết. | Chỉ nhận localhost khi `import.meta.env.DEV`; bỏ `localhost:3008` khỏi `_headers` production (đổi CẢ HAI nơi - xem BOARD "NHUNG"). |
| A05 Cấu hình sai | CSP chặt, `style-src 'unsafe-inline'` còn (chấp nhận được). | - |
| A06 Thành phần lỗi thời | Mục 2.4. | N1 / phase nhỏ. |
| A07 Xác thực | Access + Google 2 bước (AN4 hướng dẫn). | - |
| A08 Toàn vẹn | Gói thế giới có băm; sổ cái chỉ-thêm. | - |
| A09 Ghi log | Sự kiện an ninh, đăng nhập studio, lỗi trò chơi; dọn 90 ngày. | AN1 kiểm toán, AN3 cảnh báo. |
| A10 SSRF | Worker không gọi URL do người dùng đưa (chỉ certs Access cố định). | - |

### 2.6 Khả năng truy cập
Tốt: `lang="vi"` mọi trang, hộp thoại dùng `<dialog>` gốc (bẫy tiêu điểm sẵn), 162 chỗ `aria-*` / `role`, 15 chỗ `prefers-reduced-motion`,
`:focus` / `focus-visible` ở mọi CSS. Thiếu: **0 chỗ `forced-colors`** (X1 đã ghi - con trỏ + viền nút ở chế độ tương phản cao), chưa có
kiểm tự động (axe) trong cổng; điều khiển trò chơi chỉ bằng bàn phím / cảm ứng / tay cầm - chấp nhận (bản chất 3D), nhưng các bảng HUD nên
đi được bằng Tab. Đề xuất: thêm `tools/thu/a11y.mjs` (axe-core qua `playwright-core`, chạy ở X2 / G4) - không vào gói phát hành.

### 2.7 Quy trình
- Không CI: mọi kiểm ở máy -> giữ `kiem-tra-phat-hanh` làm cổng duy nhất là đúng; nên thêm danh sách "bài thử hồi quy còn sống" (mục 2.2).
- Mỗi phase một PR base main - đúng. Merge / D1 remote / Worker deploy do người dùng (bộ nhớ agent) - giữ.

## 3. Rủi ro chính nếu không xử lý
1. Lời hứa "trích luật khi nhắc vi phạm" + "NPC hỏi đáp" trong tài liệu gốc KHÔNG thể có trên production vì thiếu đường soạn / xuất bản nội dung.
2. X3 / E3 / E6 / E7 cùng đụng `src/studio/main.ts` 277 kB - mỗi phiên tốn ngữ cảnh, dễ xung đột, khó test.
3. MapLibre 283 / 300 kB - nâng `maplibre-gl` có thể vượt trần.

## 4. Đề xuất chèn / tách phase (người dùng ĐÃ CHỐT 27/10: T1 + T2 trước X1, ND1 + ND2 sau AN4, N1a / N1b giữ cuối)
| Mã | Vị trí đề xuất | Nội dung | Phát hành |
|---|---|---|---|
| **T1** | sau R1, TRƯỚC X1 | TÁCH `src/studio/main.ts` theo miền (mục 2.1), không đổi hành vi / giao diện; thêm test cho 9 lõi thiếu test (2.2) + `studio-quyen`. | hồi quy dot-e1/e1b/e2 -> studio (cùng bản, kiểm không đổi) |
| **T2** | sau T1 | TÁCH `src/main.ts` theo miền; danh sách bài thử hồi quy còn sống `tools/thu/HOI_QUY.md`; sửa A04 localhost (2.5) + cập nhật BOARD ngân sách. | hồi quy dot-h1/h2/h3 + xem trước Pages -> Pages |
| **ND1** | sau AN4, trước G4 | CONTENT STUDIO 1: migration bảng `van_ban_luat`, `cau_hoi`, `npc` (+ phiên bản, trạng thái), tuyến `/api/studio/noi-dung/*` dùng lõi `noi-dung.ts` (quy trình soạn -> duyệt -> thẩm định -> xuất bản, 3 luật cứng), xuất bản ghi `goi_noi_dung`; thẻ "Nội dung" ở quản trị (bảng chung X2): luật, câu hỏi (CSV nhập / xuất lên D1 thay `localStorage`), vai `tham-dinh`. | vitest + dot-nd1 -> NGƯỜI DÙNG: D1 + api -> studio |
| **ND2** | sau ND1 | CONTENT STUDIO 2: trình soạn cây hội thoại NPC + đặt NPC trên bản đồ studio, "Chơi thử NPC" trong studio, thống kê câu hỏi (tỉ lệ đúng / bỏ, từ sự kiện điểm sẵn có), lời nhắc vi phạm TRÍCH LUẬT đã thẩm định trong trò chơi. | vitest + dot-nd2 -> api + studio + Pages |
| **N1** (mở rộng) | giữ vị trí | Tách N1a công cụ build (vite / vitest / sharp - hết 8 cảnh báo audit) và N1b three 0.186 + Rapier 0.21 không-compat (`.wasm` riêng). | như cũ |
| (giữ) | - | APK / Tauri, Zalo / Facebook, thử máy thật: CHỜ người dùng (khoá, SDK, thiết bị) - không xếp lịch. |

Thứ tự đề xuất: R1 -> **T1** -> **T2** -> X1 -> X2 -> X3 -> AN1 -> AN2 -> AN3 -> AN4 -> **ND1** -> **ND2** -> G4 -> E3 -> E4 -> E5 -> E6 -> E7 ->
O3 -> O4 -> O5? -> O6 -> O7 -> M1 -> M2 -> O8 -> N1a -> N1b.
