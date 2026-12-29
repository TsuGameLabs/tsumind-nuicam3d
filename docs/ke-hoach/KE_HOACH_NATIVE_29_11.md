# Kế hoạch BỘ CÀI NATIVE + KIẾN TRÚC HỆ THỐNG TRÒ CHƠI (K3, 29/11/2026)

> BỔ SUNG cho `KE_HOACH_NANG_CAP_11_11.md` - KHÔNG thay. Hàng đợi 11/11 (luồng A / B / C) chạy nguyên; kế hoạch này mở
> **LUỒNG D** (làn `native`) chạy SONG SONG, theo đúng `docs/LAM_VIEC_SONG_SONG.md`.
> Nguồn: yêu cầu người dùng 29/11/2026 (`/luong B`, hai lượt hỏi trong phiên) - "bộ cài mã hóa chống dịch ngược, phát hành
> Android trước, rồi Windows, rồi iOS / macOS; tốc độ nhanh trên mọi thiết bị; kiến trúc hệ thống trò chơi đầy đủ".
> Người dùng ỦY QUYỀN agent tự chọn nền tảng / công nghệ / công cụ (lượt hỏi 29/11). Người dùng ĐÃ CÓ tài khoản Google Play
> ($25 đã trả). Kênh mong muốn: website + `winget` + Google Play trước; iOS / macOS dự kiến giữa 2027.

## 0. Cách làm việc
Giống `KE_HOACH_NANG_CAP_11_11.md` mục 0 (một phase một phiên, nhánh mới từ `origin/main`, PR base `main`, cổng
`npm run kiem-tra-phat-hanh`, SemVer +1 MINOR mỗi phase, ghi mục 10 Tiến độ của tệp này). Khác hai điểm:
- **Web vẫn là kênh chính và không được xấu đi.** Mọi phase của luồng D phải giữ gói khởi động web <= 300 kB gzip
  (`tools/kiem-tra/ngan-sach.mjs`) - mã chỉ dành cho native nằm sau cờ build và bị tree-shake khỏi bản web. Phase nào làm
  gói web tăng là phase SAI.
- **Bộ cài KHÔNG deploy bằng `./agents.sh phat-hanh`** (đó là Pages). Bộ cài là hiện vật (artifact) tải lên R2 / Play
  Console; lệnh ở mục 4 của tệp này. `phat-hanh game` chỉ chạy khi phase đụng `dist/`.

## 1. Chốt công nghệ (29/11/2026)
| Hạng mục | Chốt | Vì sao chọn cái này |
|---|---|---|
| Vỏ ứng dụng | **Tauri 2.x** cho CẢ Android + Windows + iOS + macOS | Một chuỗi công cụ Rust cho 4 nền. Giữ 100% mã TS / three.js / Rapier hiện có (không viết lại). Bộ cài 10-25 MB (Electron ~150 MB). Quan trọng nhất: có TIẾN TRÌNH RUST riêng - chỗ duy nhất giữ được khóa giải mã tài nguyên và kiểm toàn vẹn mà JS không đọc được. Bộ cập nhật ký Ed25519 có sẵn, tự host trên R2 (0 đồng). |
| Bị loại | Capacitor | Chín hơn trên store nhưng chỉ có Android / iOS -> phải nuôi HAI chuỗi công cụ + hai cách nhúng tài nguyên mã hóa. Không có tiến trình native để giữ khóa. |
| Bị loại | TWA Android / Electron | TWA chỉ là Chrome bọc lại: KHÔNG mã hóa được tài nguyên, không chống dịch ngược, không chạy offline đầy đủ. Electron nặng gấp 8 lần và tự mang Chromium phải tự vá lỗi bảo mật. |
| Bị loại | Viết lại Godot / Unity | Hiệu năng cao nhất nhưng bỏ gần hết mã: 3 lõi `src/loi/` (166 tệp test), studio World Editor, Worker + D1. Không tương xứng. |
| Kết xuất | three.js WebGL2 là nền; **WebGPU là đường tùy chọn** (dò khả năng lúc chạy, không mặc định) | WebView2 trên Windows (Edge >= 113) đã có WebGPU; WebView Android đang mở dần. Dò được thì dùng, không thì WebGL2 - MỘT mã nguồn. |
| Nén texture | **BẬT KTX2 / Basis trong vỏ native** (web vẫn TẮT) | Lý do web tắt là CSP thật của Pages (16/10/2026 treo production 10 phút - `docs/BAY_DA_GAP.md`). Trong vỏ Tauri, CSP do CHÍNH ta đặt ở `tauri.conf.json` -> hết rào. Lợi: VRAM giảm ~4 lần, thời gian nạp texture giảm mạnh trên Android. |
| Ngôn ngữ vỏ | Rust stable, ghim phiên bản trong `rust-toolchain.toml` + sha256 trong `tools/kiem-tra/cong-cu.json` | Đúng khuôn đã dùng cho gitleaks (SEC5): công cụ ngoài PHẢI ghim mã băm, không `latest`. |
| WebView Windows | WebView2 **Evergreen bootstrapper** (mặc định) + tùy chọn fixed-version | Bootstrapper ~2 MB, tự tải runtime nếu máy chưa có; fixed-version (~120 MB) chỉ cho bản offline. |
| Mã hóa tài nguyên | AES-256-GCM theo khối 1 MB, AAD = `tên tệp || chỉ số khối`; khóa = `HKDF(bí mật build 32 byte || muối trong gói)` | **SỬA 30/11/2026 (NT3)**: ý ban đầu "khóa = băm của chính nhị phân" là VÒNG TRÒN - băm phải nhúng vào nhị phân, mà nhúng vào thì băm đổi, không hội tụ. Cách làm thật: bí mật build sinh MỖI LƯỢT, nhúng lúc biên dịch và truyền y nguyên cho bộ đóng gói (KHÔNG nằm trong gói). Ràng buộc với nhị phân là một phép KIỂM riêng (L3b, NT5), không phải khóa. AAD có tên tệp nên không đổi được khối giữa hai tệp. |
| Toàn vẹn | Cây Merkle BLAKE3 của mọi tệp đóng gói, gốc nhúng vào nhị phân lúc build | BLAKE3 nhanh hơn SHA-256 nhiều lần -> kiểm cả gói lúc khởi động mà không làm chậm vào game. |
| Làm rối JS | `javascript-obfuscator` với bộ tùy chọn AN TOÀN CSP | Bẫy đã ghi (`KE_HOACH_BAO_MAT_GIAM_SAT_STUDIO_23_10.md` mục 5): `selfDefending`, `debugProtection`, `stringArrayEncoding: rc4` sinh `Function(...)` -> CSP chặn -> trắng màn. Dùng: đổi tên định danh, gộp chuỗi (base64), làm phẳng luồng ĐK ở mức vừa, CHỪA tên của three.js / Rapier. |
| Lõi nhạy cảm | Chuyển dần sang **Rust -> WASM**, dùng CHUNG trò chơi và Worker (NT10) | Rust biên dịch WASM khó đọc hơn JS rút gọn rất nhiều. Dùng chung một nguồn cho máy khách + máy chủ nên không có nguy cơ hai bản logic lệch nhau. |
| Chứng thực thiết bị | Android: **Play Integrity API** (bậc miễn phí) nối vào `src/loi/ma-thiet-bi.ts` đã có; iOS sau: App Attest; Windows: không có -> dựa vào ký số + toàn vẹn + chấm điểm hành vi ở máy chủ | Đúng nguyên tắc SPEC-SEC 1.4: quyết định cuối ở máy chủ. |
| Pin chứng thư | Pin SPKI theo TẬP (pin đang dùng + pin dự phòng) trong lớp HTTP Rust, CÓ hạn hết hiệu lực | Pin sai = gạch chết ứng dụng đã cài. Tập pin + hạn tự hết là cách duy nhất không tự bắn vào chân mình. |
| Cập nhật | Bộ cập nhật Tauri, manifest trên R2, ký Ed25519, khóa riêng do NGƯỜI DÙNG giữ ngoài repo | 0 đồng, không phụ thuộc store cho bản sửa nóng. |
| Kênh Android | **Google Play (AAB)** là nguồn chữ ký duy nhất; APK trên website là **bản universal Play đã ký** tải từ Play Console | Xem bẫy BC-1 mục 9: APK tự ký + bản Play = hai chữ ký khác nhau trên cùng `applicationId` -> Android TỪ CHỐI cập nhật chéo. Lấy APK đã ký từ Play Console là cách duy nhất giữ MỘT kênh dữ liệu. |
| Kênh Windows | MSI (WiX) tải thẳng + **`winget install TsuGameLabs.NuiCam3D`** (PR manifest vào `microsoft/winget-pkgs`, miễn phí) | winget là cách cài bằng lệnh mà người dùng yêu cầu; không cần trả phí, chỉ cần URL HTTPS ổn định + SHA256. |

## 2. Điều KHÔNG thể làm đúng nghĩa đen - chỉ tiêu ĐO ĐƯỢC thay thế
Mục này theo đúng khuôn `KE_HOACH_NANG_CAP_11_11.md` mục 2.1 (đã báo người dùng).
- **"Đảm bảo tuyệt đối bộ cài không có lỗ hổng"**: không ai chứng minh được điều này - không có phương pháp nào chứng minh
  một chương trình không còn lỗ hổng. Thay bằng CỔNG PHÁT HÀNH đo được, bản nào không đạt thì KHÔNG phát hành:
  `osv-scanner` + `cargo-audit` 0 lỗ hổng mức Critical / High; `cargo-deny` 0 giấy phép / nguồn bị cấm; Semgrep 0 ERROR;
  OWASP ZAP baseline 0 High; bảng kiểm OWASP MASVS-L2 (Android) + ASVS L2 (lớp web) đủ mục; SBOM CycloneDX kèm mỗi bản phát
  hành; build tái lập được (hai máy ra cùng mã băm).
- **"Chống dịch ngược tuyệt đối"**: mọi mã chạy trên máy người khác đều đọc được nếu họ đủ kiên trì (gắn trình gỡ lỗi là
  đọc được tài nguyên đã giải mã trong RAM). Thay bằng: (a) dịch ngược TOÀN BỘ bộ cài cũng KHÔNG lấy được quyền gì -
  mọi quyết định có giá trị ở Worker / DO; (b) chi phí rip tài nguyên tăng từ "giải nén APK" lên "phải gắn trình gỡ lỗi và
  dump RAM"; (c) sửa một byte trong gói là tag GCM đỏ, sửa chỉ mục là gốc Merkle đỏ -> vỏ TỪ CHỐI phục vụ (NT3 đã có phép thử); (d) máy khách bị vá bị máy chủ phát hiện và chặn (Play Integrity +
  chấm điểm rủi ro đã có từ SEC2-SEC5).
- **"Không xung đột"**: đo bằng MA TRẬN XUNG ĐỘT bắt buộc xanh ở mục 6.3 (cài đè bản cũ, hạ cấp bị chặn, hai kênh cùng
  chữ ký, dữ liệu lưu di trú đúng, chạy hai bản cùng lúc bị chặn, thiếu WebView2, thiếu quyền).
- **"Nhanh trên bất kỳ thiết bị"**: thiết bị quá yếu thì không có phép màu. Thay bằng NGƯỠNG THIẾT BỊ TỐI THIỂU công bố +
  tự hạ mức đồ họa + chỉ tiêu FPS theo hạng máy (mục 6).

## 3. Kiến trúc hệ thống trò chơi
### 3.1 Các lớp (một chiều phụ thuộc, từ trong ra ngoài)
```
                    workers/api (D1, R2, cron)   workers/phong (Durable Objects)
                                 \                      /
                                  \  chỉ qua HTTP / WS  /
src/loi/          LÕI THUẦN: luật chơi, kiểm đầu vào, mã thiết bị, URL ký, đồng bộ, lược đồ
                  (không three.js, không DOM, không nền tảng - 166 tệp vitest)
src/nen-tang/     MỚI (NT1): LỚP NỀN TẢNG - một giao diện, hai hiện thực (web / tauri)
                  tep.ts (nguồn tài nguyên: fetch | tg://) · luu.ts (lưu trữ) · mang.ts (mạng + pin)
                  he-dieu-hanh.ts (hạng máy, WebView, màn hình) · chung-thuc.ts (Play Integrity)
                  cap-nhat.ts (bộ cập nhật) · kha-nang.ts (dò WebGPU / KTX2 / bộ nhớ)
src/the-gioi/ src/giao-dien/ src/dieu-khien/ src/am-thanh/ src/tai-nguyen/   LỚP TRÌNH DIỄN
src/main.ts       vòng lặp + nối dây
native/           MỚI (NT2): crate Rust Tauri - tai-nguyen.rs (giao thức tg://, giải mã)
                  toan-ven.rs (Merkle BLAKE3) · mang.rs (pin SPKI) · cap-nhat.rs · android/ · windows/
tools/dong-goi/   MỚI (NT3): đóng gói + mã hóa tài nguyên, sinh manifest winget, ma trận build
```
Luật phụ thuộc (cổng vitest NT1 kiểm): `src/loi/` KHÔNG nhập `src/nen-tang/`; `src/nen-tang/` KHÔNG nhập three.js;
lớp trình diễn gọi nền tảng qua giao diện, KHÔNG gọi `window.__TAURI__` trực tiếp ở bất cứ đâu ngoài `src/nen-tang/`.

### 3.2 Chọn hiện thực lúc build (không làm nặng gói web)
`vite.config.ts` định nghĩa `__NEN_TANG__` = `'web' | 'tauri'`; `src/nen-tang/index.ts` chỉ là `export * from './<nền>'`
được chọn bằng alias -> bản web KHÔNG chứa một byte nào của nhánh tauri (cổng `ngan-sach.mjs` + một phép thử đếm chuỗi
`__TAURI__` trong `dist/` = 0).

### 3.3 Đường đi của tài nguyên
| Nền | Đường đi |
|---|---|
| Web | `fetch('/models/<ten>.<hash>.glb')` -> CDN Pages (như hiện nay, không đổi) |
| Native | `tg://tn/<ten>.glb` -> giao thức riêng trong Rust -> đọc khối từ `tn.pak` -> giải mã AES-256-GCM -> trả bytes qua luồng (KHÔNG ghi tệp tạm, KHÔNG có tệp rõ trên đĩa) |

### 3.4 Thẩm quyền (giữ nguyên nguyên tắc đã có)
Máy khách chỉ là màn hình + đầu vào. Giá vé, nhiệm vụ, tài sản, điểm rủi ro, chặn thiết bị, xuất bản thế giới: đã ở Worker
từ ST7-ST9 / SEC1-SEC5. Bộ cài native KHÔNG thêm quyền nào cho máy khách.

## 4. Giai đoạn phát hành
### GĐ 1 - ANDROID (phase NT1 -> NT8, mục tiêu quý 1/2027)
1. Play Console: ứng dụng mới, `applicationId` = `com.tsumind.nuicam3d`, bật **Play App Signing** (Google giữ khóa ký app,
   ta chỉ giữ khóa UPLOAD trong keystore ngoài repo).
2. Build: `cd native && npx tauri android build --aab` -> tải AAB lên luồng **closed test** -> open test -> production.
3. APK website: Play Console > App bundle explorer > tải **universal APK đã ký** -> lên R2 -> trang tải trên website.
   KHÔNG tự ký APK riêng (bẫy BC-1).
4. Bắt buộc của Play: biểu mẫu Data safety, chính sách riêng tư (đã có trang Riêng tư của trò chơi - nêu rõ nhật ký truy cập
   D2: IP, quốc gia, nhà mạng), phân loại nội dung IARC, targetSdk trong hạn Play yêu cầu.

### GĐ 2 - WINDOWS (phase NT9, mục tiêu quý 2/2027)
1. `cd native && npx tauri build` -> MSI (WiX) + NSIS, cài **theo người dùng** (không cần quyền admin, không ghi được vào
   thư mục cài -> chặn kiểu tấn công thay DLL).
2. Tải thẳng từ website (URL ổn định trên R2) + công bố SHA256 ngay cạnh liên kết.
3. `winget`: PR manifest (`TsuGameLabs.NuiCam3D`, phiên bản, InstallerUrl, InstallerSha256, ProductCode) vào
   `microsoft/winget-pkgs`; `tools/dong-goi/winget.mjs` sinh manifest từ hiện vật build để không gõ tay sai mã băm.
4. Ký số: chưa có chứng thư thì bản đầu KHÔNG ký -> SmartScreen cảnh báo (ghi rõ trên trang tải + hướng dẫn kiểm SHA256).
   Khi người dùng mở Azure Trusted Signing (~$10/tháng) thì bật ký trong `tauri.conf.json` -> hết cảnh báo.

### GĐ 3 - iOS / macOS (phase NT11, giữa 2027 theo ý người dùng)
Cần Apple Developer Program ($99/năm) + một máy macOS để build / notarize. Trước khi có: NT11 chỉ làm phần chạy được không
cần Apple (cấu hình `tauri ios`, App Attest trong `src/nen-tang/chung-thuc.ts`, bảng kiểm App Store, kiểm WKWebView trên
Safari Technology Preview). KHÔNG hứa ngày phát hành khi chưa có tài khoản + máy.

## 5. Phòng thủ nhiều lớp cho bộ cài
| # | Lớp | Nội dung | Phase |
|---|---|---|---|
| L1 | Thẩm quyền máy chủ | Mọi quyết định có giá trị ở Worker / DO. Dịch ngược hết bộ cài cũng không lấy được quyền. | đã có (SEC1-SEC5) |
| L2 | Tài nguyên mã hóa khi nằm yên | `tn.pak` AES-256-GCM theo khối, AAD = tên tệp + chỉ số khối; khóa = HKDF(bí mật build nhúng lúc biên dịch, KHÔNG nằm trong gói); giải mã trong Rust, trả qua `tg://`, không còn tệp `.glb` / `.bin` nào nằm rõ trong bộ cài | NT3 (xong) |
| L3 | Toàn vẹn GÓI | Merkle BLAKE3 của băm nội dung rõ từng tệp, gốc nhúng lúc build; lệch -> từ chối phục vụ tài nguyên | NT3 (xong) |
| L3b | Toàn vẹn NHỊ PHÂN | Băm tệp `.so` đang chạy rồi so kỳ vọng lưu trong gói (gói đã được AEAD bảo vệ); lệch -> từ chối khởi động + báo sự kiện an ninh. CẦN đọc được đường dẫn `.so` của chính mình lúc chạy (`/proc/self/maps` trên Android) nên PHẢI thử trên máy thật | NT5 |
| L4 | Làm rối JS | Bộ tùy chọn an toàn CSP (mục 1); đo FPS trước / sau, tùy chọn nào làm tụt > 3% thì bỏ | NT5 |
| L5 | Siết vỏ Android | `debuggable=false`, `allowBackup=false`, cấm cleartext, R8 full mode cho phần Kotlin, không component nào `exported` ngoài launcher | NT5 |
| L6 | Chứng thực nền tảng | Play Integrity -> Worker kiểm, gắn vào mã thiết bị HMAC đã có. BẬT CHẾ ĐỘ MỀM TRƯỚC (chỉ ghi nhật ký) 14 ngày rồi mới chặn - đúng bài học dương tính giả của B2 | NT5 |
| L7 | Mạng | Pin SPKI theo tập + hạn hết hiệu lực; TLS 1.3; không cleartext; mọi tuyến ghi vẫn qua URL ký (AN-B) | NT5 |
| L8 | Cập nhật có ký | Manifest + hiện vật ký Ed25519; khóa riêng ngoài repo; hạ cấp bị chặn; có đường lùi bản | NT6 |
| L9 | Chuỗi cung ứng | `cargo-deny` + `cargo-audit` + SBOM native + ghim mã băm mọi công cụ ngoài + build tái lập | NT7 |
| L10 | Lõi nhạy cảm sang WASM | Rust một nguồn, dùng chung trò chơi + Worker | NT10 |

## 6. Hiệu năng và chỉ tiêu ĐO ĐƯỢC
### 6.1 Hạng máy và ngưỡng tối thiểu công bố
| Hạng | Máy mẫu | Mức đồ họa tự chọn | FPS p95 phải đạt |
|---|---|---|---|
| Android tối thiểu | 4 GB RAM, WebView >= 110, GLES 3.0 | Thấp | >= 30 |
| Android phổ thông | chip tầm trung 2022 (vd Snapdragon 695), 6 GB RAM | Vừa | >= 45 |
| Android cao | chip cờ đầu 2023+ | Cao | >= 58 |
| Windows tối thiểu | Win 10 21H2, 8 GB RAM, iGPU 2019+ | Vừa | >= 50 |
| Windows phổ thông | Win 11, GPU rời 2020+ | Cao | >= 60 |

### 6.2 Chỉ tiêu bắt buộc của bản native (cổng NT7 đo, `npm run kpi` mở rộng)
- Khởi động LẠNH tới lúc chơi được: Android phổ thông <= 4,0 s; Windows phổ thông <= 2,5 s (tài nguyên nằm trong máy, KHÔNG
  gọi mạng để vào game - mạng chỉ cần cho phòng nhiều người).
- Thời gian khung p99 <= 33 ms; KHÔNG khung nào > 100 ms sau 10 s đầu (đo bằng `window.__tg`, không theo đồng hồ thật).
- Bộ nhớ: Android <= 900 MB RSS; Windows <= 1,6 GB.
- Kích thước: AAB nền <= 60 MB (tài nguyên lớn qua Play Asset Delivery); MSI <= 120 MB.
- Trễ đầu-cuối phòng nhiều người p95 < 150 ms trong nước (giữ nguyên chỉ tiêu mục 2.1 kế hoạch 11/11).
- Gói khởi động WEB không đổi: <= 300 kB gzip, và `dist/` không chứa chuỗi `__TAURI__`.

### 6.3 Ma trận xung đột (NT9 bắt buộc xanh trước GĐ2; phần Android ở NT8)
| # | Tình huống | Kết quả phải đạt |
|---|---|---|
| X1 | Cài bản mới đè bản cũ (MSI cùng UpgradeCode, ProductCode mới) | Nâng cấp tại chỗ, giữ cài đặt + ảnh đã lưu |
| X2 | Cài bản CŨ hơn lên bản mới | Bị chặn với thông báo rõ, không làm hỏng dữ liệu |
| X3 | APK website + bản Play | CÙNG chữ ký -> cập nhật chéo được (bẫy BC-1) |
| X4 | Lược đồ dữ liệu lưu đổi giữa hai phiên bản | Di trú có phiên bản, bản cũ đọc được hoặc nâng cấp êm; không mất tiến độ người chơi |
| X5 | Chạy hai bản cùng lúc | Khóa một bản (single instance), không tranh tệp lưu |
| X6 | Máy thiếu WebView2 | Bootstrapper tự tải; không mạng -> thông báo rõ + liên kết bản fixed-version |
| X7 | Người chơi từ chối quyền (mạng / lưu trữ) | Vào được chế độ một người, không treo |
| X8 | WebView Android quá cũ (< 110) | Chặn sớm với hướng dẫn cập nhật qua Play, không trắng màn |

## 7. Các phase (LUỒNG D, làn `native`)
Hậu tố: không có. Thứ tự: NT1 -> NT2 -> NT3 -> NT4 -> NT5 -> NT6 -> NT7 -> NT8 -> NT9 -> NT10 -> NT11.

| Phase | Nội dung | Làn | Kiểm / hiện vật |
|---|---|---|---|
| **NT1** | LỚP NỀN TẢNG. Tạo `src/nen-tang/` (mục 3.1) với hiện thực `web/` đúng hành vi hiện tại + `tauri/` còn rỗng có kiểu đầy đủ; dò khả năng `kha-nang.ts` (WebGL2 / WebGPU / KTX2 / số luồng / RAM gần đúng / hạng máy theo mục 6.1) là hàm THUẦN trong `src/loi/hang-may.ts`; alias build `__NEN_TANG__` ở `vite.config.ts` + `vite.studio.config.ts`. CHƯA đụng `src/main.ts`. | `native` (+ `tep-vite-config`) | vitest: luật phụ thuộc mục 3.1 (quét `import`), bảng hạng máy, `dist/` không có `__TAURI__`, `ngan-sach.mjs` không tăng |
| **NT2** | VỎ TAURI + ANDROID CHẠY ĐƯỢC. `native/` (crate Rust + `tauri.conf.json` có CSP riêng), `rust-toolchain.toml` ghim phiên bản + sha256 vào `cong-cu.json`; `npm run native:dev`, `native:android`; kiểm WebView tối thiểu (X8); APK gỡ lỗi chạy trên máy thật, vào được game với tài nguyên CHƯA mã hóa. | `native` | vitest (cấu hình + CSP vỏ) + chạy tay trên điện thoại thật (ghi model, WebView, FPS vào nhật ký phase) |
| **NT3** | GÓI TÀI NGUYÊN MÃ HÓA + TOÀN VẸN. `tools/dong-goi/goi-tai-nguyen.mjs` -> `tn.pak`; Rust `tai-nguyen.rs` (giao thức `tg://`, giải mã theo khối, trả luồng) + `toan-ven.rs` (Merkle BLAKE3, gốc nhúng lúc build, lệch -> từ chối khởi động + báo Worker); `src/nen-tang/tauri/tep.ts` nối vào `AssetManager`. | `native` (+ `tep-asset-manager`) | vitest (bộ đóng gói + chỉ mục + lỗi khối hỏng) + test Rust (`cargo test`) + APK: không tệp `.glb` rõ nào trong gói (phép thử liệt kê) |
| **NT4** | HIỆU NĂNG NATIVE. Bật KTX2 trong vỏ (web vẫn tắt); mức đồ họa tự chọn theo hạng máy; tỉ lệ phân giải động theo thời gian khung; nhịp khung; đường WebGPU tùy chọn sau cờ. Đo và ghi bảng mục 6.2. | `native` (+ `tep-chat-luong`, `tep-tai-nguyen`) | `npm run kpi` mở rộng (ghi JSON mốc) + bài thử `tools/thu/dot-nt4.mjs` + đo tay trên hai điện thoại thật |
| **NT5** | CHỐNG DỊCH NGƯỢC + SIẾT VỎ. Làm rối JS bộ an toàn CSP (L4, đo FPS trước/sau); siết Android (L5); pin SPKI + hạn (L7); Play Integrity nối `ma-thiet-bi` + tuyến Worker kiểm verdict, CHẾ ĐỘ MỀM 14 ngày (công tắc trong `cau_hinh`, không cần deploy để tắt). | `native` + `api` | vitest (lõi chấm verdict, công tắc mềm, tập pin + hạn) + bản APK thử: không đọc được chuỗi lộ, Play Integrity trả verdict trong studio |
| **NT6** | CẬP NHẬT CÓ KÝ. Bộ cập nhật Tauri + manifest trên R2; ký Ed25519 (khóa riêng NGƯỜI DÙNG giữ); chặn hạ cấp; lùi bản; màn hình cập nhật trong game. | `native` + `api` | vitest (so phiên bản, chặn hạ cấp, manifest sai chữ ký bị từ chối) + thử nâng cấp thật từ bản N-1 |
| **NT7** | CỔNG PHÁT HÀNH NATIVE. `npm run kiem-tra-native` = `cargo-deny` + `cargo-audit` + SBOM native nối vào `chuoi-cung-ung.mjs` + đối chiếu chỉ tiêu mục 6.2 + build tái lập (hai lượt ra cùng mã băm). Bảng kiểm MASVS-L2 / ASVS L2 + báo cáo nghiệm thu. | `native` + `tai-lieu` | chính cổng này + `docs/NGHIEM_THU_NATIVE.md` |
| **NT8** | GĐ1 PHÁT HÀNH ANDROID. AAB release, Play App Signing, closed -> open -> production; APK universal đã ký của Play lên R2 + trang tải trên website; Data safety + chính sách riêng tư + IARC; ma trận xung đột phần Android (X3, X4, X7, X8). | `native` (+ `tep-index-html` cho trang tải) | ma trận xanh + bản production trên Play; VIỆC NGƯỜI DÙNG: mục 8 |
| **NT9** | GĐ2 PHÁT HÀNH WINDOWS. MSI + NSIS cài theo người dùng; WebView2 bootstrapper; `tools/dong-goi/winget.mjs` sinh manifest + PR `winget-pkgs`; trang tải + SHA256; ma trận xung đột X1-X6. | `native` | ma trận xanh + `winget install TsuGameLabs.NuiCam3D` chạy được trên máy sạch |
| **NT10** | LÕI NHẠY CẢM SANG RUST -> WASM. Chuyển kiểm vé / giá, chấm điểm rủi ro thiết bị, chống gian lận sang một crate Rust; build WASM dùng CHUNG trò chơi + Worker; binding TS mỏng để vitest vẫn phủ được logic. | `native` + `api` | vitest qua binding (giữ nguyên bộ test cũ, đổi hiện thực) + đo kích thước WASM vào ngân sách |
| **NT11** | GĐ3 iOS / macOS. Phần không cần Apple làm trước (cấu hình `tauri ios`, App Attest, bảng kiểm, kiểm WKWebView); phần cần tài khoản + máy macOS: CHỜ NGƯỜI DÙNG. | `native` | vitest + bảng kiểm; phát hành khi có tài khoản |

CAN (phải xong trước): NT2<NT1 · NT3<NT2 · NT4<NT3 · NT5<NT4 · NT6<NT5 · NT7<NT6 · NT8<NT7 · NT9<NT8 · NT10<NT7 · NT11<NT9.

**NT4g - phần CÒN LẠI của NT4 phải làm ở làn `tro-choi`** (thêm 01/12/2026 khi làm NT4). NT4 dựng xong lõi + chính sách +
công cụ đo, nhưng chỗ ÁP vào vòng lặp vẽ nằm trong `src/main.ts` và `src/tro-choi/vong-lap.ts` - LÀN `tro-choi`, không phải
làn `native` (bảng mục 7 cũng chỉ cấp cho NT4 hai tệp chéo làn `chat-luong.ts` / `AssetManager`). Việc của NT4g, theo đúng
khuôn hậu tố `g` của ST4g / ST5g:
1. Nạp THỜI GIAN KHUNG vào `taoDoKhung` + `taoTiLeDong` (`src/loi/nhip-khung.ts`) trong `vong-lap.ts`, và cho `apMuc` của
   `main.ts` nhận hệ số tỉ lệ từ bộ đó thay vì chỉ từ bộ thích ứng 1 giây.
2. Gọi `cauHinhDoHoa` (`src/nen-tang/do-hoa.ts`) lúc tạo bộ dựng hình: mức + trần + ngưỡng theo HẠNG MÁY khi chạy trong vỏ
   (bản web giữ đường `phanHang` cũ), và truyền `nguongTheoChiTieu` vào `taoBoThichUng`.
3. Thay `boKhung` bằng `taoNhip` (dung sai theo nhịp màn hình đo được).
4. **ĐƯỜNG `/data/*` PHẢI ĐI QUA LỚP NỀN TẢNG** - đây là việc CHẶN NT8, không chỉ là tối ưu: NT3 đã gói `data/` vào
   `tn.pak` và xóa bản rõ khỏi bộ cài, mà `main.ts` / `src/ban-do/` vẫn `fetch('/data/dia-hinh.bin')` + `TextureLoader` ảnh
   vệ tinh, nên vỏ native KHÔNG nạp được địa hình. Không chữa bằng cách vá `fetch` (ảnh vệ tinh nạp bằng `<img>`, không qua
   `fetch`) - phải sửa chỗ gọi.
5. Cờ WebGPU (`?webgpu=1`) chỉ để ĐO: `WebGPURenderer` của three.js không hiểu `ShaderMaterial` / `onBeforeCompile` (GLSL)
   mà 12 tệp của `src/the-gioi/` + `src/studio/` đang dùng -> chuyển sang TSL là việc riêng, không phải việc của NT4g.
NT4g KHÔNG chặn NT5 / NT6 / NT7 (các phase đó ở làn `native` + `api`). Chưa xếp vào hàng đợi máy đọc của luồng D vì nó cần
làn `tro-choi`: máy nào rảnh ở làn đó thì nhận.

## 8. Việc NGƯỜI DÙNG phải làm (agent không làm được)
| Khi nào | Việc |
|---|---|
| Trước NT2 | Cài Android SDK + NDK + JDK 17 trên máy build (agent cài được nếu được phép chạy, nhưng tải SDK cần chấp nhận giấy phép). Có MỘT điện thoại Android thật để thử. |
| Trước NT5 | Bật Play Integrity API trong Google Cloud project của ứng dụng, lấy số project -> đặt secret `PLAY_INTEGRITY_PROJECT` ở `workers/api`. |
| Trước NT6 | Sinh cặp khóa Ed25519 của bộ cập nhật (`npx tauri signer generate`), GIỮ khóa riêng ngoài repo (gitleaks sẽ chặn nếu lọt vào), đặt khóa công khai vào `tauri.conf.json`. |
| Trước NT8 | Tạo keystore UPLOAD (giữ ngoài repo + sao lưu: mất là không cập nhật được ứng dụng nữa); tạo ứng dụng trên Play Console, bật Play App Signing; điền Data safety + IARC. |
| NT8 | Tải AAB lên Play Console (agent không có quyền đăng nhập Play). |
| Trước NT9 (tùy chọn) | Azure Trusted Signing (~$10/tháng) nếu muốn hết cảnh báo SmartScreen. |
| Trước NT11 | Apple Developer Program $99/năm + một máy macOS. |
| Mỗi phase | Merge PR + `wrangler deploy` Worker / D1 (auto mode của agent bị chặn). |

## 9. Rủi ro và bẫy BIẾT TRƯỚC
- **BC-1 (nghiêm trọng) hai chữ ký trên cùng `applicationId`**: APK tự ký trên website + bản Play (Google ký lại bằng khóa
  Play App Signing) KHÔNG cập nhật chéo được - Android từ chối vì chữ ký khác. Cách duy nhất giữ một kênh: lấy universal
  APK ĐÃ KÝ từ Play Console mà host. Đừng đổi `applicationId` cho website (sẽ tách dữ liệu người chơi thành hai).
- **BC-2 CSP của vỏ**: `tauri.conf.json` có CSP riêng. Bẫy KTX2 16/10/2026 lặp lại được ở vỏ nếu quên khai `wasm-unsafe-eval`
  cho WASM của Rapier / rhino3dm. Thử trên bản APK thật, không chỉ `tauri dev`.
- **BC-3 làm rối JS làm tụt FPS**: làm phẳng luồng điều khiển ở vòng lặp khung là tự bắn vào chân. Chỉ làm rối module KHÔNG
  nằm trong vòng lặp khung; đo FPS trước / sau, tụt > 3% thì bỏ tùy chọn đó.
- **BC-4 pin chứng thư gạch chết ứng dụng**: pin một chứng thư duy nhất là lỗi kinh điển. Luôn tập pin + pin dự phòng + hạn
  hết hiệu lực; viết sẵn quy trình xoay pin vào `docs/UNG_PHO_SU_CO.md`.
- **BC-5 mất keystore upload** = không bao giờ cập nhật được ứng dụng trên Play nữa (Google có đường khôi phục nhưng chậm và
  không chắc). Sao lưu hai nơi, ngoài repo.
- **BC-6 Play Integrity dương tính giả**: máy root / ROM tùy biến / thiết bị Trung Quốc không có GMS trả verdict xấu dù người
  chơi thật. Vì vậy L6 bắt buộc chế độ mềm 14 ngày + công tắc tắt không cần deploy (đúng bài học màn đen DevTools của B2).
- **BC-7 WebView Android phân mảnh**: WebGL2 trên WebView cũ có lỗi driver. Ngưỡng WebView >= 110 + bảng thiết bị đã đo ghi
  vào `docs/NGHIEM_THU_NATIVE.md`.
- **BC-8 ngân sách web bị phá**: thêm `src/nen-tang/` sai cách là kéo mã native vào gói web. Cổng NT1 đếm chuỗi `__TAURI__`
  trong `dist/` = 0 và `ngan-sach.mjs` phải không tăng.
- **BC-9 targetSdk của Play hết hạn**: Play buộc nâng targetSdk hàng năm, quá hạn là bản cũ bị ẩn khỏi store. Ghi nhắc việc
  hàng năm vào `logs/STATE.md` khi NT8 xong.
- **BC-10 cron Workers đã hết hạn mức 5 cron / TÀI KHOẢN**: việc định kỳ mới của luồng D (vd dọn manifest cập nhật) phải chèn
  vào cron `*/15` sẵn có theo `laLuotSec4`, KHÔNG thêm cron mới.

## 10. Tiến độ
| Phase | Trạng thái | Ghi chú |
|---|---|---|
| K3 | XONG 29/11/2026 (nhánh `k3-ke-hoach-native`, chỉ tài liệu + công cụ, không phát hành) | Kế hoạch này; LUỒNG D + làn `native` vào `docs/LAM_VIEC_SONG_SONG.md` mục 2 / 3 / 6; `agents.sh` nhận làn `native`; `tiep-luong.mjs` nhận luồng bất kỳ khai trong khối HANG-DOI; `.claude/commands/luong.md` nhận D; vitest `k3-hang-doi.test.ts` khóa tính nhất quán hàng đợi <-> làn hợp lệ. |
| NT1 | XONG 30/11/2026 (nhánh `nt1-luong-d`, làn `native` + tệp chéo làn `vite.config.ts` / `tools/kiem-tra/ve-sinh.mjs`, v0.89.0; mã viết 30/11 bởi phiên khác, phiên 30/11 rebase --onto lên main sau E6 + cổng + PR + merge) | LỚP NỀN TẢNG dựng xong, CHƯA nối vào `src/main.ts` (đúng phạm vi phase). (a) `src/nen-tang/`: `kieu.ts` (6 giao diện `NguonTep` / `Luu` / `Mang` / `TinNen` / `ChungThuc` / `CapNhat` gộp thành `NenTang`), `kha-nang.ts` (dò WebGL2 / WebGPU / KTX2 / số lõi / RAM / cảm ứng / dpr / kho ghi được, tách `tinhKhaNang` THUẦN nhận `MoiTruongDo` nên vitest kiểm được không cần DOM; `docBanChromium` đọc bản WebView từ UA), `web/index.ts` (ĐÚNG hành vi hiện tại: URL công khai cùng origin, `localStorage` bọc try, web không có chứng thực nền tảng, cập nhật do service worker lo), `tauri/index.ts` (kiểu đầy đủ, mỗi lối chưa làm NÉM LỖI kèm mã phase NT3 / NT5 / NT6 - KHÔNG trả giá trị giả lọt qua phép thử), `index.ts` là cửa duy nhất, chọn nền bằng hằng `__NEN_TANG__` và nạp nhánh Tauri bằng `import()` TRỄ. (b) Lõi thuần mới `src/loi/hang-may.ts` = MỘT nguồn cho bảng mục 6.1: hạng máy (android toi-thieu / pho-thong / cao, windows toi-thieu / pho-thong), mức đồ họa đề nghị, chỉ tiêu FPS p95, và `dat` + `thieu` (ngưỡng công bố chưa đạt, chữ đọc được cho người chơi - chính là ma trận X8 "WebView quá cũ thì nói rõ, không trắng màn"). Mức lấy theo BẢNG của hạng, chỉ hạ về `thap` khi `doanMuc` của `chat-luong.ts` thấy máy thật yếu - KHÔNG dùng min(doanMuc, bảng) vì `doanMuc` kẹp mọi máy CẢM ỨNG ở `vua` nên sẽ không bao giờ đề nghị `cao` cho điện thoại cờ đầu. (c) `vite.config.ts` thêm `define` `__NEN_TANG__` (bản studio dùng CHUNG khối define đó qua `g.define`), đổi được bằng biến môi trường `NEN_TANG=tauri` cho NT2. (d) Cổng `tools/kiem-tra/ve-sinh.mjs` thêm luật "0 dấu vết vỏ native trong bản web" (`__TAURI__`, `tg://tn/`, `nenTangTauri`). ĐO ĐƯỢC: gói khởi động web 223 / 300 kB gzip, và `grep` dist KHÔNG có một dấu vết nào của lớp nền tảng (0 tệp) - đúng yêu cầu "phase nào làm gói web tăng là phase SAI" ở mục 0. KIỂM: vitest `nt1-nen-tang.test.ts` (21 phép thử: 7 luật phụ thuộc quét `import` trong mã thật sau khi BỎ CHÚ THÍCH, bảng hạng máy, dò khả năng, hành vi bản web, bản tauri ném lỗi đúng mã phase) + `vite build` + `ngan-sach.mjs` + `ve-sinh.mjs`. |
| NT2 | XONG 30/11/2026 (nhánh `nt2-luong-d` dựng TRÊN `nt1-luong-d` vì NT2 cần NT1; làn `native` + tệp chéo làn `package.json` / `tools/kiem-tra/cong-cu.json`, v0.90.0; mã viết 30/11 bởi phiên khác, phiên 30/11 rebase --onto lên main sau NT1 + cổng + PR + merge) | VỎ TAURI + APK ANDROID DỰNG ĐƯỢC THẬT. (a) `native/`: crate Rust (`lib.rs` có `mobile_entry_point` để Android / iOS nạp chung một thân; `main.rs` bản Windows không mở cửa sổ console; `Cargo.toml` profile phát hành `opt-level="s"` + LTO + `panic="abort"` + `strip`), `tauri.conf.json` (identifier `com.tsumind.nuicam3d`, `version` trỏ `../package.json` nên phiên bản vỏ không bao giờ lệch phiên bản phase, cửa sổ tối thiểu 360x360 cho màn hẹp, WebView2 `downloadBootstrapper` = ma trận X6), bộ biểu tượng sinh từ `public/android-chrome-512x512.png`. (b) `rust-toolchain.toml` ghim Rust 1.97.1 + ba target Android (rustup tự cài khi chạy trong repo); `cong-cu.json` ghim thêm NDK 27.3.13750724, Tauri CLI 2.13.0, JDK Temurin `jdk-21.0.13.1+2` KÈM sha256 lấy từ `api.adoptium.net`, và mức SDK thật (compileSdk / targetSdk 37, minSdk 24). (c) `tools/dong-goi/native.sh` dò sẵn SDK / NDK / JDK rồi mới gọi Tauri CLI, THIẾU gì thì dừng kèm lệnh cài - đặc biệt kiểm `javac` vì gói `openjdk-*-jre` KHÔNG có nó. npm: `native`, `native:kiem`, `native:dev`, `native:android:init`, `native:android`, và `tauri` (plugin Gradle của Tauri tự gọi `npm run tauri`). (d) `tools/dong-goi/cau-hinh-tauri.mjs` = CỔNG KIỂM cấu hình vỏ: CSP phải có `wasm-unsafe-eval` (bẫy BC-2), không được có `unsafe-eval` trần, giữ đủ các luật chặt của bản web, có `tg:` ở img / media / connect + `ipc:`, và MỌI gốc https / wss phải TRÙNG `src/loi/ten-mien.ts`. (e) X8: `src/nen-tang/chan-webview.ts` - `kiemThietBi` trả màn chặn kèm hướng dẫn khi thiếu WebGL2 hoặc dưới ngưỡng công bố (dùng `hang.thieu` của NT1), `dongThietBi` cho nhật ký. ĐO ĐƯỢC TRÊN MÁY NÀY: `npm run native:android` -> `app-universal-debug.apk`, `aapt2` đọc ra `com.tsumind.nuicam3d` versionName 0.88.0 versionCode 88000, minSdk 24, targetSdk 37, quyền duy nhất là INTERNET. APK gỡ lỗi 499 MB nhưng 100% là bốn thư viện `.so` CHƯA strip (~120 MB mỗi ABI); `dist/` chỉ 15 MB và Tauri nhúng nó VÀO `.so`. Strip thử một ABI: 128,2 MB -> **18,2 MB**, nên chỉ tiêu AAB nền <= 60 MB của mục 6.2 là đạt được - NHƯNG phải ĐO LẠI ở NT8 trên bản release có tách ABI, đừng tin số debug. CHƯA LÀM (thiếu điều kiện, KHÔNG phải quên): chạy APK trên MÁY THẬT - `adb devices` rỗng, máy này không có điện thoại nào cắm vào; và bản desktop Linux không dựng được vì thiếu `libwebkit2gtk-4.1-dev` (cần quyền root). Việc người dùng: cắm một điện thoại Android (bật Gỡ lỗi USB) rồi `npm run native -- android dev` để xem game chạy trong vỏ. BẪY ĐÃ GẶP (ghi để không mất 25 phút lần nữa): (1) ý ban đầu là để CSP dùng chỗ giữ `__GOC_TRO_CHOI__` rồi SINH `tauri.conf.gen.json` như `public/_headers` - KHÔNG DÙNG ĐƯỢC vì plugin Gradle của Tauri tự gọi lại `npm run tauri -- android android-studio-script` từ trong `native/gen/android`, lượt gọi đó KHÔNG mang theo `--config` nên nó đọc tệp nguồn và APK sẽ nhúng CSP còn nguyên chỗ giữ; vì vậy ghi tên miền THẬT + đối chiếu bằng cổng. (2) thiếu script `"tauri": "tauri"` trong package.json = Gradle đổ ở task `:app:rustBuildArm64Debug` với lỗi `npm error Missing script: "tauri"` (rất khó đoán). (3) Gradle TỰ cài platform SDK còn thiếu (android-36 / 37) nên đừng ghim platform theo cái đang có trên máy. (4) biểu tượng iOS / macOS / Store KHÔNG commit (sinh lại bằng `npx tauri icon public/android-chrome-512x512.png` ở NT9 / NT11) để repo không phình. KIỂM: vitest `nt2-vo-native.test.ts` (16) + `npm run native:kiem` + APK dựng thật + cổng `kiem-tra-phat-hanh`. |
| NT3 | XONG 30/11/2026 (nhánh `nt3-luong-d` trên `nt2-luong-d`; làn `native` + tệp chéo làn `package.json`, v0.91.0; mã viết 30/11 bởi phiên khác, phiên 30/11 rebase --onto lên main sau NT2 + cổng + PR + merge) | GÓI TÀI NGUYÊN MÃ HÓA + TOÀN VẸN (lớp L2 + L3). (a) **Crate THUẦN `native/tn-pak`** (không phụ thuộc tauri, nên `cargo test -p tn-pak` chạy được cả trên máy build thiếu `libwebkit2gtk`): định dạng `tn.pak` v1 (ký hiệu + muối 32 B + tiền tố nonce 4 B + gốc Merkle 32 B + chỉ mục + vùng dữ liệu), AES-256-GCM theo khối 1 MiB với **AAD = tên tệp + chỉ số khối** (không đổi được khối giữa hai tệp), nonce = tiền tố || chỉ số khối TOÀN GÓI (không bao giờ lặp), BLAKE3 băm nội dung rõ từng tệp + cây Merkle (nút trong có tiền tố 0x01 chống tấn công đổi hình cây), `khoa()` = HKDF-SHA256, `giai_ma_tep` kiểm băm sau khi giải, `kiem_toan_ven` so gốc tính lại với gốc trong gói VÀ gốc nhúng lúc build, `ten_tu_uri` chống thoát thư mục. Bộ ĐÓNG GÓI cũng ở crate này (`dong_goi` + bin `dong-goi`) nên định dạng chỉ có MỘT hiện thực - KHÔNG viết lại bằng JS (Node cũng không có BLAKE3 sẵn). (b) **Vỏ**: `native/src/tai-nguyen.rs` đăng ký giao thức `tg://`, nạp gói MỘT lần qua `asset_resolver()` (gói nằm trong tài nguyên nhúng nên mọi nền đọc y hệt, không phải mò đường dẫn tệp theo hệ điều hành - thứ không thử được trên máy build Linux), kiểm toàn vẹn trước khi phục vụ, trả `Content-Type` theo đuôi + cache bất biến, và trả 403 "gói bị sửa" thay vì phục vụ byte lạ. (c) **Chuỗi build** `tools/dong-goi/native.sh`: `npm run build` -> COPY sang `dist-native/` -> sinh bí mật build 32 byte -> đóng gói `models` + `data` thành `dist-native/tn.pak` -> XÓA bản rõ trong `dist-native` -> biên dịch vỏ với `TN_PAK_BAM` + `TN_PAK_GOC` nhúng vào nhị phân. Làm trên thư mục DÀN RIÊNG vì bản đầu tiên xóa thẳng `dist/models` - ai deploy web ngay sau đó mà không build lại là ra bản thiếu tài nguyên (đã sửa + có phép thử chặn). (d) `src/nen-tang/tauri/index.ts` nối `tep` vào `tg://`; `duongTg` tách riêng vì WebView2 của Windows KHÔNG nhận lược đồ lạ, phải là `http://tg.localhost/tn/...`. ĐO ĐƯỢC: `npm run native:android` chạy trọn chuỗi, APK dựng thành công; mở APK ra đếm được **0 tệp `.glb` / `.bin` nằm rõ** (chỉ còn `DebugProbesKt.bin` của Kotlin), ký hiệu `TNPAK` nằm BÊN TRONG `libnuicam3d_lib.so` (Tauri nhúng frontend vào nhị phân); `dist/models` của bản web còn nguyên sau khi build native. Gói: 53 tệp, 6,8 MB rõ -> 6,8 MB gói (GCM chỉ thêm 16 B mỗi khối). APK gỡ lỗi 527 MB (vẫn là 4 ABI `.so` chưa strip + gói nhân 4). **SỬA KẾ HOẠCH**: ý "khóa = HKDF(băm phần mã của chính nhị phân)" ở mục 1 là VÒNG TRÒN (băm phải nhúng vào nhị phân, nhúng vào thì băm đổi) - mục 1, mục 2 và bảng mục 5 đã sửa lại: khóa = HKDF(bí mật build sinh mỗi lượt, nhúng lúc biên dịch, KHÔNG nằm trong gói); ràng buộc với nhị phân thành phép kiểm RIÊNG L3b xếp sang NT5 vì cần đọc `/proc/self/maps` trên máy thật. CHƯA LÀM: chạy thật trên máy Android (không có thiết bị cắm vào) nên luồng WebView gọi `tg://` chưa được quan sát bằng mắt - biên dịch thì đã xác nhận; `AssetManager` của trò chơi vẫn gọi đường web (nối vào lớp nền tảng là việc của NT4). KIỂM: `cargo test -p tn-pak` 12 phép thử (khứ hồi gồm tệp rỗng + tệp nhiều khối, gói tái lập được, khóa sai, lật 1 byte -> tag GCM đỏ, sửa chỉ mục -> gốc Merkle đỏ, đổi khối giữa hai tệp -> AAD chặn, chống thoát thư mục) + vitest `nt3-goi-tai-nguyen.test.ts` (10) + APK dựng thật + cổng `kiem-tra-phat-hanh`. |
| NT4 | XONG 01/12/2026 (nhánh `nt4-luong-d`, làn `native` + tệp chéo làn `src/loi/chat-luong.ts` / `src/tai-nguyen/quan-ly.ts` / `tools/kiem-tra/kpi.mjs` / hai tệp phép thử của làn khác, v0.93.0) | HIỆU NĂNG NATIVE - phần ĐO ĐƯỢC và phần CHÍNH SÁCH; phần ÁP vào vòng lặp vẽ xếp sang **NT4g** (làn `tro-choi`, xem mục 7). (a) **Lõi thuần mới `src/loi/nhip-khung.ts`**: `taoDoKhung` (p50 / p95 / p99 + khung lớn nhất + đếm khung > 100 ms, hai mảng `Float64Array` cố định nên KHÔNG cấp phát trong vòng lặp khung), `taoTiLeDong` (hạ / nâng TỈ LỆ ĐIỂM ẢNH theo p95 THỜI GIAN KHUNG so với ngân sách `1000 / chỉ tiêu hạng máy`; chậm hơn 1,6 lần thì hạ hai bậc một lượt; nghỉ một lượt sau mỗi lần đổi; nâng rồi phải hạ lại ngay thì số lượt chờ nâng nhân đôi tới 16), `taoNhip` (nhịp khung, dung sai = 1/4 NHỊP MÀN HÌNH đo được, kẹp [1,5; 4] ms, mốc tính từ khung vừa VẼ nên sai số không tích lại). Vì sao không dùng bộ thích ứng cũ: nó đo fps TRUNG BÌNH một giây - một khung 120 ms lẫn trong ba mươi khung 16 ms vẫn ra "28 fps" nghe như ổn, mà chỉ tiêu mục 6.2 viết theo thời gian khung. ĐO ĐƯỢC: cùng một chuỗi khung dao động ±3 ms (đúng kiểu `requestAnimationFrame` của WebView Android), nhịp mới vẽ đủ 120/120 khung còn `boKhung` (trừ cứng 1,5 ms) BỎ khung - chính chỗ giật đó. (b) **`src/nen-tang/do-hoa.ts`** - một chỗ trả lời ba câu web / native khác nhau: `duocDungKtx2` (web TẮT, vỏ BẬT - `kha-nang.ts` dùng CHUNG hàm này, không còn hai chỗ quyết định), `cauHinhDoHoa` (mức + trần + trần tỉ lệ điểm ảnh + chỉ tiêu fps + ngân sách khung + ngưỡng mức, lấy theo BẢNG hạng máy mục 6.1), `nenDungWebGpu` (phải CÓ CỜ + đang ở vỏ + WebView có WebGPU). (c) **`chat-luong.ts`**: `nguongTheoChiTieu` (hạ ở 85 % chỉ tiêu, nâng khi vượt 115 %, luôn chừa trễ >= 8 khung/giây) + `taoBoThichUng` nhận NGƯỠNG RIÊNG cho một mức; bản web không truyền gì nên hành vi đang chạy KHÔNG đổi. (d) **AssetManager (món NT3 còn nợ)**: manifest + mô hình đi qua `duongNen` -> trong vỏ là `tg://tn/models/...` (Rust giải mã khối trong `tn.pak`), bản web giữ nguyên URL cũ + `cache: 'no-cache'`. CHỈ `models/` và `data/` được đổi: `/basis/` (bộ giải mã nằm RỜI trong bộ cài, không vào gói) và `/api/tep/` (mô hình người dùng nhập, ở R2) giữ nguyên. Bản web giờ KHÔNG nạp `KTX2Loader` + bộ giải zstd nữa - trước đây vẫn tải một bộ giải mã không bao giờ dùng tới vì `TN_KTX2` đang tắt. (e) **Cổng `tools/dong-goi/kiem-basis.mjs`** + bước `[2/4]` trong `native.sh` (`TN_KTX2=1 TN_RA=dist-native/models`, KHÔNG đụng `public/models` của bản web; thiếu điều kiện thì in rõ BỎ QUA vì sao rồi chạy tiếp với WebP). **PHÁT HIỆN**: bộ giải mã Basis đi kèm repo (three 0.170) KHÔNG còn dựng mã từ chuỗi, và CSP vỏ đã có `worker-src blob:` + `wasm-unsafe-eval` -> bật được KTX2 mà KHÔNG nới CSP. Bẫy 16/10/2026 là của bản giải mã CŨ; mục 1 kế hoạch nói "CSP do ta đặt nên hết rào" chỉ đúng một nửa - ta vẫn không cho `unsafe-eval`, nên điều kiện thật là bộ giải mã không cần eval, và giờ có cổng đo điều đó. (f) **`tools/dong-goi/chi-tieu-native.json` = MỘT nguồn cho mục 6.2** (vitest đối chiếu với `hang-may.ts`, `nhip-khung.ts` và `ngan-sach.mjs` - lệch là đỏ cổng); `kpi.mjs` mở rộng: phần `dist-native/` (số tệp, cỡ `tn.pak`, kiểm 0 tài nguyên nằm RÕ), hiện vật AAB / APK / MSI so trần, BẢNG chỉ tiêu mục 6.2, `--thu` nhận số đo lúc chạy, `--moc` ghi MỐC JSON. (g) **`tools/thu/dot-nt4.mjs`** (3 nhóm). SỐ ĐO TRÊN MÁY NÀY - SwiftShader, KHÔNG card đồ họa, nên đây là mốc của CHÍNH máy này để so trước / sau, KHÔNG phải số của người chơi: khởi động tới lúc chơi được 64,9 s; 96 khung trong 120,9 s; p50 1.150 ms, p95 2.500 ms, p99 6.166 ms; 89 khung > 100 ms. Bộ thích ứng PHẢN ỨNG THẬT: `ha-phan-giai` 0,85 -> 0,70, tỉ lệ điểm ảnh 0,52, mức `thap`. Bản web đi đúng đường web: KTX2 tắt, 0 yêu cầu `/basis/`, 0 bộ dựng hình WebGPU, manifest đọc qua lớp nền tảng. WebView của máy này CÓ WebGPU (cờ vẫn tắt). **CHƯA LÀM (thiếu điều kiện / ngoài làn, KHÔNG phải quên)**: (1) đo trên HAI điện thoại THẬT - `adb devices` rỗng, máy này không có điện thoại nào cắm vào (NT2 / NT3 cũng vướng đúng chỗ này); (2) đóng gói ảnh KTX2 THẬT - máy này không có `basisu` (apt không có gói `gpu-basis-universal`; muốn có phải ghim bản tải + sha256 vào `cong-cu.json`), nên bước `[2/4]` in BỎ QUA và bản native lần này vẫn dùng WebP; (3) toàn bộ phần ÁP vào vòng lặp vẽ + đường `/data/*` + cờ WebGPU = **NT4g**, cần làn `tro-choi` (phiên CT1 đang giữ) - mục 7 ghi đủ 5 việc, trong đó `/data/*` là việc CHẶN NT8. **KIỂM**: vitest `nt4-hieu-nang.test.ts` (29 phép thử) + `node tools/dong-goi/kiem-basis.mjs` + `dot-nt4.mjs` (mọi mục đạt) + `npm run kpi -- --thu <tệp> --moc <tệp>` + cổng `kiem-tra-phat-hanh`. **SỬA KÈM** (đã `claim` từng tệp): `dot-4-r2.test.ts` đổi theo hằng `DUONG_BASIS` (ý cũ giữ nguyên: bộ giải mã CÙNG NGUỒN, không CDN ngoài); `ngan-sach.mjs` đoán chunk ĐIỂM VÀO theo TÊN TỆP nên báo đỏ oan ngay khi có module `index.ts` mới (`src/nen-tang/web/index.ts` sinh chunk `index-*.js` thứ hai) -> đọc điểm vào TỪ HTML. `st8-gia-dich-vu.test.ts` cũng ghim ngày '2026-12-01' và đỏ đúng hôm nay, phiên này đã sửa nhưng phase CT1 merge TRƯỚC (PR #148) với đúng một cách sửa (`congNgay(ngayVN(Date.now()), 30)`) nên lúc rebase lấy bản của `main`, bỏ bản của mình. Sửa GỐC vẫn là việc làn `api`: cho `xuLy` nhận đồng hồ như `xuLyStudio` thì cả hai tuyến mới đo cùng một ngày. |
| NT5 | chưa | |
| NT6 | chưa | |
| NT7 | chưa | |
| NT8 | chưa | |
| NT9 | chưa | |
| NT10 | chưa | |
| NT11 | chưa | |
