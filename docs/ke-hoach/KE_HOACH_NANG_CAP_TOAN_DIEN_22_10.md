# Kế hoạch NÂNG CẤP TOÀN DIỆN (mã G giao diện + M mạng nhiều người) - yêu cầu người dùng 22/10/2026

> Trạng thái: ĐÃ CHỐT 22/10/2026 (hai lượt hỏi, mục 2). Người dùng UỶ QUYỀN agent tự làm (commit / push / deploy; merge PR: auto mode chặn
> -> mở PR, người dùng merge). Tiêu chí 0 ĐỒNG.
> NỐI TIẾP kế hoạch `KE_HOACH_THU_HOI_TOI_UU_22_10.md` (V + O): phần O3-O8 GIỮ NGUYÊN nội dung ở tệp đó, chỉ đổi THỨ TỰ (mục 3).
> Nguồn: tài liệu `20261022-tai-lieu-ky-thuat-toi-uu-hoa-va-nang-cap-codebase-web3d-v2.md` (gốc repo, không commit) + yêu cầu giao diện
> trong lời nhắn người dùng 22/10.

## 0. Cách làm việc (giống kế hoạch O mục 0)
- MỖI PHASE MỘT PHIÊN. Đầu phiên: `AGENTS_KICKOFF.md` mục 2 -> tệp này mục 0-4 + ĐÚNG phase. Phase O: đọc thêm mục 0-4 + phase đó ở
  `KE_HOACH_THU_HOI_TOI_UU_22_10.md`. Không nạp tài liệu gốc 20261022 - phần cần đã chép vào đây.
- Cuối phase: `npm run kiem-tra-phat-hanh` xanh + bài thử của phase -> nhánh + PR (người dùng merge) -> phát hành main (Pages, studio /
  Worker nếu đụng) -> đo bản phục vụ bằng tệp CHỈ có ở bản mới -> ghi mục 5 -> `./agents.sh log` -> tắt tiến trình nền CỦA PHIÊN
  (`fuser -k 3010/tcp`, Chromium theo PID) -> unlock -> PHIẾU BÀN GIAO phase kế -> ĐÓNG PHIÊN.
- Tiết kiệm: một lượt `kiem-tra-phat-hanh` cuối phase (giữa chừng `type-check` + `vitest <tệp>`); bài thử trình duyệt chỉ nhóm của phase;
  bản xem trước Pages khi đổi bộ nạp / worker / wasm / CSP / `_headers` / Pages Function.
- Logic mới: hàm THUẦN `src/loi/` + vitest; gói khởi động <= 300 kB gzip (trang giới thiệu có gói RIÊNG, không kéo three.js).

## 1. Yêu cầu
### 1.1 Mã G - giao diện
1. **Màn tải** `/tham-quan`: ảnh nền chụp LẠI theo cảnh + tên địa danh mới nhất (hiện có "Chau Buru Son", "Vồ Ông Bướm" - ảnh 19/10 +
   tệp dự phòng `public/data/poi.json` lỗi thời); nhân vật + cảnh chính KHÔNG bị modal che; góc dưới phải modal hiện `12,4 MB / 21,7 MB`
   tăng liên tục.
2. **Im lặng**: bỏ câu "Bật bộ gõ tiếng Việt..." (`src/main.ts` `nhacBoGo` + dòng ở Cài đặt > Điều khiển + `tu-dien-en.ts`); rà mọi lời
   nhắc quyền tự viết -> xin NGẦM ở cú chạm / phím đầu tiên, hỏng thì lặng lẽ dùng cách thay thế. Trình duyệt KHÔNG cho tự cấp quyền -
   chỉ còn hộp của chính trình duyệt khi thật cần (vd cảm biến nghiêng iOS).
3. **Số phiên bản** góc dưới phải, mờ (trong suốt), cỡ chữ lớn dần theo màn hình (PC / TV).
4. **Trang giới thiệu** `index.html`: bố cục lại kiểu trang giới thiệu trò chơi; khung nội dung CÙNG hình dạng hộp Cài đặt (góc trang trí
   bám đúng bo góc); "English version" đổi ngôn ngữ TẠI CHỖ (không vào game); nút tải theo nền tảng (khoá) + biểu mẫu nhận tin.
5. **Viền modal / popup**: hoa văn nền + chữ khi cuộn KHÔNG tràn lên viền (vd Cài đặt > Điều khiển) - rà MỌI hộp.
6. **Thanh cuộn studio** `studio3d.xanuicam.vn/*`: kiểu thanh cuộn của trò chơi cho mọi trang.
### 1.2 Mã M - mạng nhiều người (tài liệu v2 mục 5)
Hiện trạng: `workers/phong` (Durable Objects hibernation, phòng = ô 600 m, tối đa 40, 8 tin / giây / người) chuyển tiếp **JSON**; tin
`vt` {x, z, h, tt, pt}; máy khách nội suy mũ (`noiSuy` 0,35 s); có đồng hồ chung (`lechDongHo`); chat = câu mẫu (đã an toàn).
KPI: băng thông gói vị trí giảm >= 80 % so JSON; độ trễ đồng bộ đo p95 (mục tiêu < 50 ms phụ thuộc vị trí DO - ghi số thật, không hứa).

## 2. Chốt
| Câu hỏi | Chốt 22/10/2026 |
|---|---|
| Thứ tự | ~~G1 -> G2 -> G3 -> O3...~~ 23/10: thứ tự CHUNG ở `KE_HOACH_BAO_MAT_GIAM_SAT_STUDIO_23_10.md` mục 3 (E0, B1-B3, Q1-Q2, T1 chen trước G2; E1-E5 sau G3). |
| Bố cục màn tải | Modal thành DẢI kính mờ ở ĐÁY (mọi khung, kể cả điện thoại dọc); ảnh chụp đặt nhân vật + cảnh chính ở 2/3 TRÊN. |
| Phiên bản | SemVer + mã bản dựng: dòng 1 `BẢN THỬ KỸ THUẬT`, dòng 2 `v0.11.0 · build 261022.411e2e6` (ngày YYMMDD + 7 ký tự commit, gắn lúc dựng). SemVer ở `package.json` (bắt đầu 0.11.0; tăng MINOR mỗi phase phát hành, PATCH cho sửa nóng). |
| Nền tảng tải | Windows, macOS, Linux, Google Play, App Store, Steam, Microsoft Store: KHOÁ -> hộp "Chúng tôi đang nỗ lực ... <nền tảng>" + nút "Gửi thông báo sau khi phát hành" / "Đóng". THÊM nút THẬT "Cài như ứng dụng" (PWA: `beforeinstallprompt`; iOS: hướng dẫn Chia sẻ > Thêm vào MH chính; đã cài thì ẩn). |
| Biểu mẫu nhận tin | TỐI THIỂU: email (bắt buộc), tên gọi (tuỳ chọn), nền tảng (chọn sẵn, đổi được nhiều), ngôn ngữ, ô đồng ý. Lưu D1 `ban-do-3d`; tự xoá sau khi đã báo phát hành hoặc 12 tháng (cron có sẵn). Chống spam (agent): ô bẫy ẩn + giới hạn tần suất theo băm IP có muối + kiểm dạng email - KHÔNG dùng Turnstile (phải nới CSP thêm nguồn bên thứ ba). |
| Quyền thiết bị | IM LẶNG TỐI ĐA (mục 1.1.2). |
| Mạng | Gói NHỊ PHÂN lượng tử hoá + nội suy có bộ đệm / ngoại suy giới hạn + máy chủ kiểm tốc độ / dịch chuyển bất thường + tần suất theo khoảng cách. GIỮ Durable Objects miễn phí; KHÔNG chạy vật lý trên máy chủ (tốn CPU trả phí); KHÔNG WebRTC (cần TURN). |
| Ngoài phạm vi (agent, ghi lý do ở O8) | WebGPU, OffscreenCanvas, WebRTC / WebTransport, voice chat, Sentry (đã có `bao-loi` + quản trị "Lỗi trò chơi"), đổi engine. Nâng three.js 0.170 -> 0.186: phase N1 SAU O8 (khuyến nghị O1). |

## 3. Các phase
| Phase | Nội dung | Kiểm / phát hành |
|---|---|---|
| **G0** | (phiên 22/10) Rà hiện trạng + hai lượt hỏi + kế hoạch này. | không phát hành |
| **G1** | MÀN TẢI + IM LẶNG + PHIÊN BẢN. (a) `tools/thu/dong-bo-poi.mjs`: kéo `/api/ban-do-3d/public` (D1) -> ghi lại tên / toạ độ trong `public/data/poi.json` (dự phòng khớp D1) - kiểm không còn "Chau Buru Son" / "Vồ Ông Bướm". (b) `chup-nen.mjs`: 4-5 cảnh mới (trụ sở, cáp treo + núi, Hồ Thủy Liêm, chợ / phum sóc, đêm), dữ liệu D1 thật (dev proxy), nhân vật ở 2/3 trên, nhãn địa danh tên MỚI; xem từng ảnh trước khi nhận. (c) `#tai`: dải kính mờ đáy (`backdrop-filter`, dự phòng nền đặc), `#tai-mb` góc dưới phải = hàm thuần `dinhDangMB(daTai, tong)` (dấu phẩy thập phân, `tabular-nums`, chỉ cập nhật khi đổi 0,1 MB; tổng = byte biết trước `__KICH_THUOC__` + phần đếm thêm, không bao giờ "đã > tổng"). (d) Bỏ `nhacBoGo` + câu ở Cài đặt + mục từ điển EN; rà `bao(` / `thongBao(` về quyền (toàn màn hình, khoá xoay, cảm biến, âm thanh tự phát) -> xin ngầm ở cử chỉ đầu. (e) `vite.config.ts` `define __PHIEN_BAN__` (package.json + `git rev-parse --short=7 HEAD` + ngày); `#nhan-thu` hai dòng, `opacity` ~0,45, cỡ `clamp(0.6rem, 0.45rem + 0.35vw, 1.05rem)`, giữ lâu / bấm phải = chép chuỗi phiên bản; `bao-loi.ts` gửi kèm phiên bản; studio quản trị "Lỗi trò chơi" hiện cột phiên bản (Worker chỉ lưu thêm trường nếu bảng có - cần thì migration mới). | vitest + `tools/thu/dot-g1.mjs` (màn tải: modal ở đáy, chữ MB tăng đơn điệu; không có câu bộ gõ khi gõ Telex giả; phiên bản đúng dạng) -> Pages |
| **G2** | TRANG GIỚI THIỆU. Bố cục: đầu trang (tên + câu chào + nút Bắt đầu / English) -> dải nền tảng (7 nút khoá + Cài như ứng dụng) -> Nhiệm vụ (thẻ lưới) -> Điều khiển (tab Máy tính / Điện thoại / Tay cầm) -> Mục đích -> Điều khoản + Nguồn dữ liệu (thu gọn `details`) -> chân trang (phiên bản). Khung = token CHUNG với `dialog` trò chơi (tách `src/giao-dien/khung.css`: nền, viền, bóng, `--bo`, góc trang trí vẽ bằng `border` trên lớp có CÙNG `border-radius` + `mask` để góc cong bám bo). Song ngữ tại chỗ: `src/gioi-thieu.ts` (gói riêng, vài kB) + từ điển `src/loi/gioi-thieu-chu.ts` (vi / en, THUẦN + test đủ khoá), đổi `lang`, `title`, `meta description`, nhớ `localStorage`, `?lang=en`; nút Bắt đầu mang `?lang=` sang trò chơi. Hộp nền tảng + biểu mẫu = `dialog` gốc (bẫy tiêu điểm, Esc, trả tiêu điểm). Máy chủ: migration `000N_dang_ky_phat_hanh.sql` (+ dòng `MA_BAM.txt`), `POST /api/dang-ky-phat-hanh` (kiểm thuần `src/loi/dang-ky.ts` dùng chung), Pages Function thêm ĐÚNG tuyến này, studio quản trị: danh sách + xuất CSV + xoá + "đã báo phát hành <nền tảng>" (xoá các dòng đó); cron xoá > 12 tháng. CSP `index`: `connect-src 'self'` đủ. | vitest + `dot-g2.mjs` (đổi ngôn ngữ không điều hướng, hộp khoá, gửi biểu mẫu tới Worker dev, PWA ẩn khi `display-mode: standalone`) + xem trước Pages (Pages Function) -> Pages + Worker + studio |
| **G3** | VIỀN HỘP + THANH CUỘN. Trò chơi: mọi `dialog` / popup / `.menu` / `#dia-danh` / `#nv-bang`: hộp ngoài `overflow: hidden` giữ viền + hoa văn (lớp `::before` không cuộn), THÂN cuộn bên trong có `padding` chừa viền + `scrollbar-gutter: stable`; một mẫu CSS chung (`.hop` / `.hop-than`) thay quy tắc rời. Rà theo danh sách tự sinh (`querySelectorAll('dialog, [role=dialog], .menu')`). Studio: tách thanh cuộn của trò chơi (`tham-quan.css` dòng 540-546) sang `src/giao-dien/thanh-cuon.css`, nhập vào `quan-tri.css`, `studio.css`, `ranh-gioi.css` (+ mọi trang studio), cả cuộn ngang. | `dot-g3.mjs`: mở từng hộp ở 3 khung (390x844, 844x390, 1920x1080), cuộn tới cuối, kiểm phần tử con không đè dải viền (getBoundingClientRect so hộp - viền) + chụp ảnh xem tay -> Pages + studio |
| **O3-O7** | Theo `KE_HOACH_THU_HOI_TOI_UU_22_10.md` mục 3 (O3 impostor cây, O4 LOD dựng sẵn + mặt đường + gộp cáp treo, O5 chỉ khi cần, O6 tải & cache + nén sẵn `.glb/.bin` + tải dần sau mốc tương tác, O7 studio). Lưu ý O6: tải dần làm "tổng MB" của màn tải G1 chỉ còn phần TRƯỚC mốc tương tác - giữ hàm `dinhDangMB`, đổi tập tệp tính tổng. | như kế hoạch O |
| **M1** | GÓI NHỊ PHÂN + MÁY CHỦ KIỂM. `src/loi/goi-tin.ts` (THUẦN, dùng chung `workers/phong` như `loc.ts`): tin `vt` 12-16 byte - loại (u8), x / z lượng tử 16 bit TƯƠNG ĐỐI góc ô phòng 600 m (+ biên 300 m, ~1,4 cm), độ cao u16 dm, hướng u8 hoặc u16, mã trạng thái + phương tiện u8 (bảng mã cố định, có mã "khác" + chuỗi phụ hiếm), số thứ tự u16 (bỏ gói cũ / trùng). Máy chủ đóng khung khi phát: `[id u32][gói]` gộp nhiều người một lần gửi mỗi 50-100 ms (giảm số khung WebSocket). Tương thích: máy chủ nhận CẢ JSON cũ (bản cũ trong cache Service Worker) tới khi log 0 lượt 7 ngày; chọn bằng tin `chao` có `v: 2`. Máy chủ kiểm: tốc độ <= trần theo phương tiện (đi bộ / xe / bay / cáp treo / dịch chuyển hợp lệ có cờ), vượt -> bỏ gói + đếm, quá N lần -> đóng 4008; giữ 8 tin / giây. Đo: byte / người / giây trước - sau (bài thử 2 trình duyệt). | vitest (mã hoá / giải mã hai chiều, biên, sai dạng) + `dot-m1.mjs` (2 người thấy nhau, JSON cũ vẫn chạy) -> Worker phong + Pages |
| **M2** | MƯỢT KHI MẠNG CHẬP CHỜN + AoI. Bộ đệm nội suy theo ĐỒNG HỒ CHUNG (trễ hiển thị ~100 ms, nội suy giữa hai mẫu kẹp, ngoại suy tối đa 250 ms rồi đứng), hàm thuần `src/loi/noi-suy-mang.ts` (vòng đệm cấp sẵn, không cấp phát mỗi khung). Tần suất gửi thích ứng: đứng yên 1 Hz, đi 10 Hz, xe 15 Hz; máy chủ phát theo KHOẢNG CÁCH (< 150 m mọi gói, 150-400 m 1/3, xa hơn 1 Hz) - AoI trong phòng; người ở mép ô thấy ô kề (khách mở tối đa 2 phòng khi cách mép < 80 m, hoặc giữ một phòng - chọn sau khi đo chi phí DO). Số nhân vật chi tiết tối đa theo mức chất lượng (Thấp 8 / Vừa 16 / Cao 32, còn lại hình đơn giản). Đo RTT p50 / p95 (ping trong giao thức) ghi vào `window.__mang` + báo cáo. Kiểm tải: script node `tools/thu/tai-phong.mjs` mở 40 kết nối giả (thay k6, 0 đồng). | vitest + `dot-m2.mjs` (giả mất gói / trễ bằng CDP) -> Worker phong + Pages |
| **O8** | NGHIỆM THU CHUNG: kế hoạch O mục O8 + KPI mạng (băng thông, RTT p95, 40 người / phòng) + ảnh trước / sau giao diện G. | báo cáo |
| **N1** | (tuỳ chọn, sau O8; TÁCH 27/10 theo R1) **N1a** công cụ build: vite 5 -> bản mới, vitest 2 -> bản mới, sharp 0.33 -> 0.35, typescript (hết 8 cảnh báo `npm audit` dev - production đã 0). **N1b** three.js 0.170 -> 0.186 + Rapier 0.14 -> mới, bản KHÔNG-compat (`.wasm` riêng, `instantiateStreaming`; `rapier.es` compat hiện 765 kB gzip): đổi API, đo lại. | bài thử đầy đủ + xem trước Pages (mỗi bước riêng) |

## 4. Bẫy đã biết
- Ảnh nền màn tải chụp ở máy không card đồ hoạ: chờ theo `window.__tg`, dữ liệu địa danh phải là D1 thật (dev proxy) - không phải
  `poi.json`; xem tận mắt từng ảnh trước khi commit. Ảnh ~60 kB WebP / cảnh - 5 cảnh vẫn trong ngân sách (ảnh nạp riêng, không vào gói JS).
- `backdrop-filter` nặng trên máy yếu: chỉ bật khi mức không phải Thấp / hoặc `@supports`, dự phòng nền đặc 0,85.
- Trang giới thiệu đang là HTML tĩnh 5 kB - giữ NHẸ (không framework); nội dung tiếng Việt vẫn nằm trong HTML (SEO, không JS vẫn đọc được),
  tiếng Anh nạp từ từ điển khi bấm.
- Biểu mẫu: không ghi IP thô, không log email ra console / Worker log; trang quản trị sau Cloudflare Access. Nêu rõ mục đích + thời hạn
  lưu ngay dưới ô đồng ý.
- Giao thức M1 phải tương thích NGƯỢC: Service Worker giữ bản cũ ở máy người chơi nhiều ngày.
- `#nhan-thu` có 3 quy tắc vị trí (dòng 590, 591, 806 `tham-quan.css`) - sửa cả ba.

## 5. Tiến độ
| Phase | Trạng thái | Ghi chú |
|---|---|---|
| G0 | XONG 22/10 | Kế hoạch này. Chốt mục 2. |
| G1 | XONG 23/10 - production 443237ae (v0.11.0 build 261023.6cadfac), studio 053e773c | poi.json = 34 địa danh D1 (`dong-bo-poi.mjs`, `--kiem`); 5 ảnh nền mới (trụ sở, hồ, cáp treo, phum sóc thay chợ - camera va mái chợ, đêm) chụp với D1 thật (`moi(..., { mayChu: 'that' })`, ~15 phút / cảnh ở máy không GPU, `RA=` ghi ngoài src); dải kính mờ đáy + `dinhDangMB` (`src/loi/dinh-dang-mb.ts`); bỏ `nhacBoGo` + gợi ý "Thêm vào Màn hình chính" trong trò chơi (chuyển sang nút Cài ở G2); `__PHIEN_BAN__` (`src/loi/so-phien-ban.ts` - `phien-ban.ts` là của studio Q18), báo lỗi gửi `v0.11.0-YYMMDD.sha` trong cột `ban` sẵn có (không migration). dot-g1 12/12. |
| G2 | XONG 26/10 - production ef1981fb (v0.24.0 build 261026.c502870), studio 49bff087; Worker api 2a8063ec (người dùng deploy 26/10, D1 0021 đã có sẵn trên remote; `POST /api/dang-ky-phat-hanh` trả 400 với thân rỗng, curl trần bị B3 chặn 403 đúng thiết kế) | `index.html` bố cục mới (đầu trang, 7 nền tảng khóa + Cài như ứng dụng, nhiệm vụ, điều khiển 3 thẻ, mục đích, điều khoản / nguồn thu gọn, chân trang phiên bản); khung CHUNG `src/giao-dien/khung.css` (token hộp Cài đặt, `.khung-hop`, `tham-quan.css` @import); song ngữ tại chỗ `data-chu` + `src/loi/gioi-thieu-chu.ts` (EN nạp trễ, chữ VI gốc giữ trong HTML, chung khóa `ban-do-3d.ngon-ngu` với trò chơi); `POST /api/dang-ky-phat-hanh` (`src/loi/dang-ky.ts`, `workers/api/src/dang-ky.ts`, bẫy `web`, 5 / phút / IP băm, trần 20000 dòng, luôn 202 cùng câu - không lộ email đã có); studio thẻ "Nhận tin phát hành" (Quản trị: danh sách, CSV, xóa, "Đã báo" GỠ nền tảng khỏi mọi dòng - dòng hết nền tảng thì xóa); cron xóa > 12 tháng. dot-g2 22/22 (máy dev + bản xem trước 0fd28888, CSP thật). Biểu mẫu chặn ở trình duyệt; Worker kiểm ở vitest (CSDL giả) - chưa thử Worker dev. |
| G3 | XONG 26/10 - production 5aed5fa3 (v0.24.1), studio 05fe9806; nhánh `g3-vien-hop-thanh-cuon` (PR base main) | Dải viền TRONG SUỐT `--dai-vien` **16px** (khung.css - px như góc trang trí, KHÔNG rem: cỡ chữ gốc trò chơi 14px nên 1rem = 14px đè mũi hình thoi ~15,1px) cho `dialog`/`#nv-bang`, 0,3rem `.menu`, 0,35rem `#bang-anh`/`#bang-phim` - vùng cuộn = hộp đệm nên nội dung bị cắt ở mép trong dải; viền vàng = bóng ngoài `0 0 0 1px`; nền `background-origin: border-box`; không đổi HTML/JS. Thanh cuộn chung `src/giao-dien/thanh-cuon.css` (game + `quan-tri.css` + `studio.css`; `ranh-gioi.html` nạp `studio.css`). `dot-g3.mjs` 115/115 + studio 3/3 (BẪY: đo dải viền bằng `clientTop`/`offset*` và `getAnimations().finish()` - hiệu ứng mở hộp scale 0,97 làm lệch getBoundingClientRect). |
| O3-O7 | CHƯA | xem kế hoạch O mục 5 |
| M1 | CHƯA | |
| M2 | CHƯA | |
| O8 / N1 | CHƯA | |
