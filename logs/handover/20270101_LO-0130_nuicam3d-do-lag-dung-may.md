# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - Núi Cấm 3D đơ, lag, đứng máy

- **Mã phiếu**: LO-0130
- **Từ**: TsuGameLabs/tsumind-giai-do-nui-cam (máy `dell`) - **Đến**: TsuGameLabs/tsumind-nuicam3d
- **Thời điểm**: 01/01/2027
- **Trạng thái**: MỞ
- **Ưu tiên / hạn**: cao
- **AKB**: LES-20261231-2119-84cd (bài học game 2D liên quan)

## 1. Bối cảnh

Chủ dự án yêu cầu khắc phục triệt để lỗi đơ/lag/đứng máy của Núi Cấm 3D. Phiên gửi đọc mã ở `origin/main` `bd75357`.

**Chưa đo trên máy.** Mức ảnh hưởng của từng mục dưới đây là giả thuyết. Đo trước (mục 6), rồi sửa theo số đo.

## 2. Việc / đề xuất cụ thể

Xếp theo thứ tự nên làm.

- [x] **A. Đứng hẳn: một ngoại lệ làm dừng vòng lặp.** `src/tro-choi/vong-lap.ts` (khoảng dòng 1392) chỉ gọi `requestAnimationFrame(vong)` ở
      cuối thân hàm, nên lỗi ở giữa khung có thể làm hình đứng mãi. `src/main.ts:224` bỏ qua việc báo lỗi khi `LA_APP`, nên không để lại dấu vết.
      Sửa: đặt lịch khung kế trong `finally`; lỗi nhiều khung liên tiếp thì hiện nút "Mở lại"; ghi lỗi ra logcat (không gửi mạng).
- [x] **B. Mất ngữ cảnh WebGL.** `src/main.ts` (khoảng dòng 790) mời "tải lại trang", nhưng app không có nút tải lại; `TroChoiWeb.kt` (khoảng
      dòng 155) thoát với `het-bo-nho`. Sửa: thêm nút "Mở lại", lần mở sau tự hạ mức đồ họa, xử lý `onTrimMemory`.
- [ ] **C. Màn tải đứng.** `nghi()` ở `src/the-gioi/dung-the-gioi.ts:212` chỉ nhường luồng khi `v.dong === false`; lời gọi ở `src/main.ts:895`
      không truyền `dong`, nên chỉ là microtask. Lưới va chạm Rapier dựng đồng bộ (`src/loi/vat-ly.ts:266-272`).
      Sửa: nhường bằng `setTimeout`/`MessageChannel`, không để tác vụ nào quá 200 ms.
- [ ] **D. Khựng khi thấy vật mới.** `bienDichTruoc` (`src/tai-nguyen/quan-ly.ts:130`) không nơi nào gọi. Đổi mức đồ họa bật/tắt bóng
      (`src/the-gioi/mat-troi.ts`, khoảng dòng 97-103) có thể buộc biên dịch lại shader.
      Sửa: biên dịch trước ở màn tải, sau khi nạp lớp trễ và khi đổi mức.
- [ ] **E. Lag đều trên máy tầm trung.** Danh sách `GPU_YEU` (`src/loi/thiet-bi.ts:29`) thiếu Mali-G57, Mali-G68, Adreno 610/618/619. Khử răng
      cưa cố định từ lúc tạo (`main.ts:777`); nhiều lưới đặt `frustumCulled = false` (cây, ruộng lúa, thảm cỏ, khu dân cư).
      Sửa: app bắt đầu ở mức Thấp rồi nâng theo số đo, bổ sung danh sách, tắt khử răng cưa trên điện thoại, đặt hộp bao cho từng ô cây,
      vẽ lại bóng 2-3 khung một lần, thử trần 30 khung/giây.
- [x] **F. Khựng khi bắt đầu mưa.** `src/the-gioi/thoi-tiet.ts:244` gieo cả 1500 hạt trong một khung, kể cả mức chỉ dùng 500; mỗi hạt có thể dò
      va chạm. Sửa: chỉ gieo số hạt cần dùng, rải qua nhiều khung.
- [ ] **G. Giật theo nhịp khi di chuyển.** Cập nhật mỗi 6 m (`vong-lap.ts:1184-1189`, `vat-ly.ts:273-284`) và mỗi 12 m (`cay.ts:144-165`) làm đồng
      bộ. Sửa: rải qua nhiều khung, tái dùng collider.
- [ ] **H. Chi phí nhỏ mỗi khung.** Ghi DOM (`vong-lap.ts:169-170`), bản đồ nhỏ (`ban-do-nho.ts:249-254`), chụp khung WebGL mỗi 2 giây
      (`ben-di-dong.ts:19,66`), tạo `RAPIER.Ray` mới (`vat-ly.ts:298-312`). Sửa: chỉ ghi khi giá trị đổi, dùng lại đối tượng.

Kiểm thêm: `Cache-Control: no-store` có thể làm mở app chậm.

## 3. Bằng chứng

Phiên gửi đã tự đối chiếu trong mã: vị trí gọi `requestAnimationFrame` và phần bỏ báo lỗi (A), B trừ `onTrimMemory`, `nghi()` (C), D, danh sách
GPU và khử răng cưa (E), số hạt mưa (F), chụp khung 2 giây (H). Phần còn lại lấy từ một lượt rà chỉ đọc: mở lại mã trước khi sửa. Chưa đọc kỹ:
`nhan-vat.ts`, `mo-hinh.ts`, `src/ban-do/*`, phần lớn `ha-tang.ts` và `dung-the-gioi.ts`.

Điểm đang ổn: thời gian mỗi khung được kẹp ở 0,1 giây và bước vật lý con có giới hạn.

## 4. Bài học rút ra

- Một vòng lặp vẽ phải sống sót qua lỗi của một khung, và lỗi phải để lại dấu vết trên máy.
- Phân biệt ba triệu chứng trước khi sửa: đứng hẳn (A, B, C), khựng từng lúc (D, F, G), chậm đều (E, H).
- Ở Giải Đố Núi Cấm, nguyên nhân chính nằm ở âm thanh. Hãy thử tắt âm thanh khi đo.

## 5. Phương án và lý do

| Phương án | Ưu | Nhược | Bên đề xuất |
| --- | --- | --- | --- |
| Đo, sửa A-H, đo lại | Giữ toàn bộ mã và dữ liệu | WebView vẫn có trần hiệu năng | Phiên gửi (chọn) |
| Viết lại bằng Godot 4 ngay | Hiệu năng gốc | Làm lại phần lớn game khi chưa có số đo | Chỉ khi vẫn không đạt mục 6, theo HD-TZZDR |

## 6. Tiêu chí xong

- Đo trên máy Android tầm trung, bản release, 60 giây ở vùng nặng nhất, trước và sau khi sửa: từ 30 khung/giây, p95 không quá 50 ms, cảnh đầu
  trong 5 giây, bộ nhớ không quá 600 MB (HD-TZZDR mục 2.3).
- Chơi liên tục 30 phút: FPS không giảm dần, bộ nhớ đi ngang (`dumpsys meminfo com.tsumind.nuicam3d` ở phút 0, 10, 30).
- Cố ý ném lỗi trong một khung: game chạy tiếp và lỗi có trong logcat. Cố ý làm mất ngữ cảnh WebGL: game khôi phục hoặc hiện nút "Mở lại".
- Chỉ bật `setWebContentsDebuggingEnabled` ở bản debug.

## 7. Kết quả (phiên nhận điền)

- **Đã làm** (phần còn mở của C, D, E, G, H ghi ở dưới nên để nguyên ô trống):
  - **Tìm thêm ngoài phiếu, là khối nặng nhất lúc tải**: `trongXa` dò hết mọi cạnh ranh giới cho khoảng 190 nghìn ô khi gieo cây, chiếm 25,5 giây
    JavaScript thuần khi đo ở máy LM. Nay `src/loi/ranh-gioi.ts` có chỉ mục dải ngang và `src/loi/cay.ts` lọc số băm trước. Test đối chiếu
    `trongXa` trùng cách dò hết trên ranh giới thật.
  - A: `src/loi/vong-ben.ts` giữ vòng lặp qua khung lỗi, lỗi liền nhiều khung thì hiện "Mở lại"; lỗi ghi ra logcat thẻ `NuiCam3D`.
  - B: mất ngữ cảnh thì chờ khôi phục, không được thì "Mở lại" và lần sau mở ở Thấp; có `onTrimMemory` và xử lý khi tiến trình vẽ chết.
  - C: `nghi()` nhường luồng thật bằng `setTimeout(0)`; nhường giữa các lan can.
  - D: biên dịch trước ở màn tải và cho vòm trời, vành đai. Khung đầu chỉ còn 3 chương trình mới so với 56 chương trình đã có sẵn.
  - E: bổ sung danh sách GPU yếu (Mali-G53 tới G57, G68, Adreno 610 tới 619).
  - F: gieo tối đa 120 hạt mỗi khung.
  - G: tái dùng trụ va chạm bằng `setShape`.
  - H: tái dùng `Ray`, app không chụp khung mỗi 2 giây, chỉ ghi giờ khi đổi.
  - Gỡ lỗi WebView chỉ bật ở bản debug.
- **Số đo** (`tools/thu/app-do.mjs`, máy LM vẽ bằng CPU, mỗi bản một lượt, có bật đo hồ sơ từ lúc tải): trước và sau khi sửa `trongXa`, vào cảnh
  69,0 giây còn 36,4 giây; tác vụ dài nhất 30,8 giây còn 15,4 giây. Các sửa A-H khác không làm thời gian tải đổi đo được (102,4 và
  102,2 giây khi máy đang bận). Tác vụ 15,4 giây còn lại là khung vẽ đầu, nhiều khả năng do vẽ bằng CPU; điện thoại thật chưa biết.
- **Thử độ bền** (`tools/thu/app-ben.mjs`, 12 mục đạt): một khung lỗi vẫn chạy tiếp, lỗi liền nhiều khung, mất rồi khôi phục ngữ cảnh, mất hẳn ngữ
  cảnh, mở lại ở Thấp.
- **Ngày**: 01/01/2027
- **Bổ sung 01/01/2027, thử trên máy thật**: bản `nuicam3d-apk-thu` cài lên SM-M325FV báo "Phiên bản không chính thức", không vào chơi được. Lý do: CI ký
  debug nhưng bản dựng ghim vân tay khoá thật, nên app tự khoá đúng như thiết kế. `android.yml` nay có thêm artifact `nuicam3d-apk-choi-duoc` (debug,
  arm64, không ghim vân tay) để chơi thử và đo bằng `tools/thu/app-may-that.mjs`.
- **Số đo trên máy thật 01/01/2027** (SM-M325FV, Mali-G52 MC2, mức Thấp, bản debug, PR #180). CHƯA ĐẠT mục 6:

  | Bản | Khung/giây | p95 | Vào cảnh (chặn trên) | Bộ nhớ |
  | --- | --- | --- | --- | --- |
  | Trước khi sửa | 4,5 | 467 ms | - | 1181 MB |
  | Chia ô lưới (1,8 triệu còn 444 nghìn tam giác mỗi khung) | 14,8 | 80-87 ms | 30,6 giây | 881 MB |
  | Thêm: bỏ kính mờ và dải sáng ở HUD, `camTai` không dò tấm địa hình (43-49 ms mỗi lần) | 26,3 | 57 ms | 29,3 giây | 865 MB |

  Dòng cuối đo 60 giây ngay sau khi vào cảnh, nhân vật chỉ đi được 12 m rồi bị chặn, máy 39,9 độ C. Khi đứng yên đã ổn định: 33 khung/giây, p95 33 ms.
  Thời gian tải rải khắp việc dựng thế giới trên máy (cây, đường, hạ tầng, vùng, biên dịch shader), không có một thủ phạm: muốn tới 5 giây
  thì phải dựng sẵn hình lúc build. Còn phải đo: đi xa, mưa, 30 phút, đưa app ra nền rồi quay lại.
- **Số đo trên máy thứ hai 02/01/2027** (OPPO CPH1989, Helio P70, Mali-G72 MP3, mức Thấp, bản debug; KHÔNG so thẳng với bảng trên). VẪN CHƯA ĐẠT mục 6:

  | Bản | 60 giây đầu | p95 | Đi được | Vào cảnh (chặn trên) |
  | --- | --- | --- | --- | --- |
  | `ba7ac3a` | 16,0 khung/giây | 85 ms | 6 m | 30,3 giây |
  | `9a4d7c7`: bỏ bước vật lý thừa, bỏ ma trận của vật ẩn | 24,5 khung/giây | 68 ms | 161 m | 45,0 giây |

  Lấy hồ sơ 8 giây ngay sau đó: 41,0 khung/giây (bản cũ 24,5). Mỗi bản mới đo một lượt, quãng đi khác nhau. Chưa rõ vì sao lần này vào cảnh lâu hơn.
  Bộ nhớ: công cụ cũ bỏ sót tiến trình vẽ của WebView nên MỌI số bộ nhớ ở bảng trên thấp hơn thật. Đo lại ở bản `ba7ac3a`: 851 và 945 MB. Ở lượt
  `9a4d7c7` công cụ trả `-` (chưa rõ vì sao). Việc kế: sửa chỗ đó, tìm nguyên nhân tải lâu, rồi đo mưa, 30 phút, ra nền và quay lại.
- **Giảm việc lúc vào cảnh 02/01/2027** (đo trên máy LM, mỗi bản một lượt, CHƯA đo lại trên điện thoại): khối dựng thế giới 8.478 ms còn 5.639 ms
  khi cánh đồng pin (294 tuyến, khoảng 30.800 tấm) vẽ từ một khuôn thay cho 740 nghìn tam giác gộp sẵn; còn 2.685 ms khi ô cây rừng chỉ sinh
  lúc lọt vào tầm vẽ. Cây ra đúng từng cây như trước (có bài thử so). Tổng thời gian vào cảnh trên LM không so được vì vẽ bằng CPU chiếm
  phần lớn. `app-may-that.mjs` nay thử lại khi `dumpsys` thiếu tiến trình vẽ.
- **Đo OPPO CPH1989, bản `4c1f585`, mức Thấp, 02/01/2027**: 60 giây 30,3 khung/giây (bản trước 24,5), p95 51 ms (68), khung dài nhất 10.086 ms, bộ nhớ 876 MB,
  vào cảnh 35,1 giây, máy 38,5 độ C. CHƯA đạt: p95 50 ms, bộ nhớ 600 MB, vào cảnh 5 giây.
  **Nhiệt làm lệch số đo**: máy cắm sạc đứng yên vẫn 40-42 độ C, hệ thống hạ xung CPU (`scaling_max_freq` có lúc 910 / 793 MHz, đủ xung là 1989 / 2106 MHz).
  Cùng một bản, mở lạnh 18,05 giây khi CPU được 1326 MHz và 59-86 giây khi bị ép xuống 910 / 793 MHz. Từ nay số đo phải kèm nhiệt độ và xung; muốn số sạch phải rút sạc.
  Biên dịch shader KHÔNG phải nguyên nhân (69 chương trình, chờ tổng cộng 585 ms). Cài bằng `adb install` kiểu tăng dần cũng làm chậm: dùng `--no-incremental`.
- **Sửa tiếp 02/01/2027** (CHƯA đo lại trên điện thoại): hai khối CPU lớn đo được lúc vào cảnh trên OPPO. (1) Mặt đường va chạm 73.128 tam giác dựng một lượt, khoảng 2,7 giây:
  nay chia 1.090 mảnh (`src/loi/o-mat-di.ts`), chỉ dựng mảnh quanh người chơi hoặc có tia dò tới. Bài thử so với cách cũ: mặt đứng và tia bằng nhau ở 400 điểm, chạy xe
  3.600 khung không nảy thêm ở ranh mảnh. (2) Nền bản đồ 1,26 giây: bỏ cấp phát trong vòng, nền bản đồ lớn chỉ dựng khi người chơi mở.
- **Dựng hình đường 02/01/2027** (đo thời gian CPU của luồng bằng Node trên máy LM đang tải nặng, CHƯA đo trên điện thoại): tìm mặt cắt bằng nhị phân, nhớ màu đỉnh liền kề,
  trò chơi không tính pháp tuyến hai lần, khóa ô bằng số. Vị trí và màu đỉnh giống bản cũ từng số (so mã băm). Từ lượt dựng thứ hai 545-830 ms còn 272-434 ms;
  lượt ĐẦU (lượt người chơi phải chờ) 707-739 ms và 662-832 ms: chưa thấy nhanh hơn.
- **Đo OPPO CPH1989, bản `38491d8`, mức Thấp, 02/01/2027, một lượt, còn cắm sạc**: 60 giây 17,2 khung/giây, p50 51 ms, p95 85 ms, khung dài nhất 102 ms, bộ nhớ 815 MB.
  Mở lạnh 59,1 giây từ lúc bấm Chơi (lượt mở ĐẦU sau khi cài, có gắn mã đo), tác vụ dài nhất 25,2 giây, chờ chương trình shader cộng 10,3 giây (97 chương trình).
  Trước khi mở: 35,3 độ C, 1989 / 2106 MHz; sau mở lạnh 36,2 độ, 1989 / 1417 MHz; cuối lượt 36,6 độ, 1989 / 1508 MHz. CHƯA đạt mục 6 và chậm hơn lượt `4c1f585`;
  chưa tách được do bản mới, do bộ đệm shader trống sau khi cài, hay do hạ xung. Việc kế: mở lạnh lần hai cùng bản, đo lại khi rút sạc, rồi so `4c1f585` cùng điều kiện.
  CHƯA đo: mưa, 30 phút, ra nền rồi mở lại.
- **Mức đồ họa lúc mở, 02/01/2027** (CHƯA đo lại trên điện thoại): bảng GPU coi mọi Mali-G72 là mạnh nên OPPO (Mali-G72 MP3) lần nào cũng dựng cảnh ở mức Vừa, chơi vài giây
  mới hạ xuống Thấp; mức đã hạ không được nhớ. Các số đo OPPO ở trên ghi "mức Thấp" là mức SAU khi hạ. Nay Mali-G71 / G72 / G76 bản 1-4 nhân bắt đầu (và giữ trần) ở Thấp;
  mọi máy nhớ mức đã tự đổi (`ban-do-3d.muc-may`), chỉ dùng để bắt đầu thấp hơn mức đoán. Trên máy LM ở mức Thấp: 51 chương trình shader, không cái nào biên dịch sau khi vào cảnh
  (OPPO lượt trước 97). Chưa biết phần này giải thích bao nhiêu của tác vụ 25,2 giây.
- **Đo OPPO CPH1989, bản `a477c74`, 02/01/2027, đã rút sạc**: mở lạnh lần đầu sau khi cài 35,2 giây, lần hai 16,1 giây (từ lúc bấm Chơi, có gắn mã đo). Lần đầu chờ
  shader 13,9 giây (104 chương trình), lần hai 1,9 giây (97). 60 giây: 17,0 khung/giây, p50 51 ms, p95 85 ms, dài nhất 169 ms, 803 MB. Mưa 60 giây: 20,7 khung/giây, p95 68 ms,
  dài nhất 102 ms, 781 MB. Trước khi đo 31,4 độ C, 1989 / 2106 MHz; sau lần đầu 32,0 độ, 1326 / 910 MHz; cuối lượt 34,0 độ, 1989 / 1508 MHz. CHƯA đạt mục 6.
- **ĐÍNH CHÍNH, số đo OPPO bị lệch vì lựa chọn đồ họa**: bộ nhớ của app trên máy này lưu `ban-do-3d.do-hoa` = `cao` (chọn tay). Chọn tay thì trò chơi không đọc tên GPU và bỏ qua
  mức đã nhớ, dựng cảnh ở mức Cao, rồi cảnh báo thiếu bộ nhớ của Android (`__tsuItNho`) mới kéo xuống. Nên mục "Mức đồ họa lúc mở" ở trên đoán SAI nguyên nhân cho máy này:
  phần sửa bảng GPU vẫn đúng theo bài thử nhưng CHƯA chạy lần nào trên OPPO. Không rõ `cao` được đặt lúc nào trong ngày 02/01 nên không biết những lượt đo trước bị lệch tới đâu.
  Việc kế: đo lại ở "Tự động". `app-may-that.mjs` nay in lựa chọn đã lưu, hạng máy và các lần đổi mức.
- **Ghi chú cho phiên gửi**: phiếu còn MỞ vì số đo trên máy thật chưa đạt mục 6 và chưa chơi thử 30 phút. Chưa sửa, chỉ làm nếu số đo cần: nhiều `themLuoi` dựng đồng bộ và `nhieu-nguoi.ts:84-130` (C); đổi mức đồ họa
  không biên dịch trước (D); mức bắt đầu, khử răng cưa, `frustumCulled`, trần 30 khung (E); `cay.ts` `doiBe` mỗi 12 m (G); bản đồ nhỏ (H);
  `Cache-Control: no-store`.
