# Kế hoạch VÀNH ĐAI LÂN CẬN + GIỚI HẠN KHUNG NHÌN + CỬ CHỈ XOAY 3D (mã R) - yêu cầu người dùng 21/10/2026

> Trạng thái: ĐÃ CHỐT 21/10/2026 (một lượt hỏi - mục 2). Làm theo PHASE, MỖI PHASE MỘT PHIÊN. Hết phase: tắt mọi tác vụ nền của phiên,
> nhả lock, cập nhật mục 7 Tiến độ, ghi nhật ký, commit, viết phiếu (`./agents.sh handoff agent-game agent-game ...`), đóng phiên.
> Phiên sau: `./agents.sh brief` -> `./agents.sh inbox agent-game` -> đọc mục 2 + mục 3 + ĐÚNG mục phase của mình. KHÔNG hỏi lại điều đã chốt.
> Liên quan: kế hoạch P (`KE_HOACH_BAN_DO_NHUNG_CHOI_21_10.md`, P1 xong, P2-P6 chờ). Thứ tự đề xuất ở mục 5.

## 1. Yêu cầu (nguyên ý)
- R-A: bản đồ 3D nhúng (trungtamdieuhanh.xanuicam.vn/*) thấy được địa hình các xã giáp ranh; studio `studio3d.xanuicam.vn/studio` cũng thấy
  và biên tập viên chỉnh được để trò chơi hoàn thiện.
- R-B: bản đồ 2D + 3D nhúng hiện TÊN các xã giáp ranh: chữ trắng, có viền + bóng đổ, dễ đọc và phân biệt.
- R-C: 3D chỉ phóng / kéo trong phạm vi nhất định - không còn thu nhỏ tới mất bản đồ hay kéo bản đồ ra khỏi khung.
- R-D: cử chỉ xoay 3D chuẩn hóa (màn cảm ứng + bàn di chuột laptop), xoay đúng hướng như camera trò chơi `3d.xanuicam.vn/tham-quan`; hiện vặn
  hai ngón bị lẫn phóng / kéo, khó dùng.

## 2. Người dùng chốt (21/10/2026)
| Câu hỏi | Chốt |
|---|---|
| Phạm vi địa hình | **Vành đai 5 km quanh xã** (hộp bao xã + 5 km mỗi phía, ~26,5 x 18,5 km). Vùng ngoài CHỈ ĐỂ XEM - trò chơi vẫn chơi trong xã Núi Cấm; ngoài 5 km hòa vào sương / nền trời. |
| Studio với vùng lân cận | **Xem + sửa nhẹ**: hiện địa hình lân cận làm ngữ cảnh; sửa được ĐỘ CAO (đắp / hạ), VÙNG, ĐIỂM CÓ TÊN ở vùng ngoài; KHÔNG đặt nhà / đường / công trình ngoài xã. |
| Cảm ứng 3D | **Khóa theo ý định**: một ngón = dời; hai ngón tự nhận ý định ở đầu cử chỉ rồi KHÓA tới khi nhấc tay - vặn = chỉ xoay, chụm = chỉ phóng, kéo = chỉ dời, hai ngón kéo dọc song song = nghiêng. |
| Bàn di chuột laptop (không có cử chỉ vặn: Windows / Linux / Chrome Mac) | **La bàn kéo được + nút xoay**: vuốt hai ngón = dời, chụm = phóng (giữ như đã phát hành); la bàn trên khung (kéo vòng = xoay, kéo dọc = nghiêng, bấm = về Bắc) + nút xoay trái / phải; Alt + vuốt vẫn xoay; Safari Mac vặn hai ngón như cũ. |
| Tên xã lân cận (agent tự quyết theo yêu cầu R-B) | Chữ TRẮNG, viền tối 2-3 px + bóng đổ; 2D: hai lớp symbol MapLibre (bóng lệch + chữ có halo); 3D: nhãn DOM `text-shadow` + `-webkit-text-stroke` / `paint-order`. Kèm ranh xã lân cận nét mảnh (khác màu ranh xã Núi Cấm luôn đỏ). Bật / tắt trong nút Lớp ("Xã lân cận"). |

## 3. Hiện trạng đo 21/10/2026 + kiến trúc đích
- Địa hình: `public/data/dia-hinh.bin` lưới 30 m Copernicus GLO-30, 590 x 325 điểm (17,7 x 9,7 km = hộp bao xã + lề 600 m), 376 kB; ảnh
  `ve-tinh.webp` Sentinel-2 10 m 1767 x 972, 292 kB. Dùng chung cho trò chơi (vật lý Rapier), studio, nhúng 3D. Ngoài lưới = khoảng trống ->
  thu nhỏ là "mất bản đồ", `dk.maxDistance` 16 km, tâm nhìn không bị giới hạn.
- Xã giáp ranh (OpenStreetMap, relation boundary=administrative chung cạnh với relation 14719015 - TẠM như ranh xã, giấy phép ODbL):
  Phường Chi Lăng (14719019), Xã An Cư (14719126), Xã Tri Tôn (14716842), Xã Cô Tô (14716840), Xã Vĩnh An (13836972), Xã Thạnh Mỹ Tây
  (13646389), Xã Châu Phú (13646387). Cả cụm 35 x 41 km - vì vậy chốt vành 5 km, không lấy trọn.
- Trò chơi: kéo chuột / một ngón = XOAY camera quanh nhân vật (ngang = hướng, dọc = ngẩng - `src/dieu-khien/dieu-khien.ts`). Bản đồ nhúng giữ
  kéo = dời (chốt trước), nhưng xoay / nghiêng ĐÚNG CHIỀU với camera trò chơi (kéo la bàn sang phải = camera quay như kéo cảnh sang phải trong game).

### 3.1 Địa hình nhiều tầng (một nguồn sự thật, 0 đồng, tự lưu trữ)
```
LÕI      dia-hinh.bin (giữ NGUYÊN - vật lý trò chơi, ngân sách khởi động không đổi)
VÀNH     vanh-dai.bin  Int16 decimet, lưới 30 m, hộp bao xã + 5 km (~885 x 620 điểm, ~1,1 MB thô, ~0,6 MB nén) - CHỈ HÌNH
         vanh-dai.webp Sentinel-2 20 m (~1330 x 925, ~0,5 MB); lõi vẫn dùng ảnh 10 m
         lan-can.json  ranh 7 xã cắt theo vành + điểm đặt nhãn (cực khó tiếp cận của phần nằm trong vành) + tên
XA HƠN   sương mù màu trời + nền trời gradient: mép vành không bao giờ lộ "rìa cắt"
```
- Lưới vành dựng bằng mô-đun dựng địa hình hiện có, KHOÉT phần lõi (không vẽ chồng, không z-fighting), ghép mép bằng "váy" (skirt) thấp vài
  mét. Nạp SAU hình đầu tiên (`import()` + `fetch` trễ), bộ nhớ đệm `sw.js`; máy yếu (mức Thấp) dùng lưới vành giảm 2 lần.
- Sửa ở studio: thao tác `do-cao` / `vung` / `diem` ngoài lõi áp lên lưới VÀNH bằng chính `apSuaDat` (`src/loi/the-gioi-patch.ts` - hàm
  thuần nhận `LuoiCao` bất kỳ); khóa ô ngoài lõi đã có trong `khoaO`. Thao tác nhà / đường / công trình ngoài lõi bị kiểm tra chặn (studio +
  Worker `/api/studio/*`).
- Dựng dữ liệu: `tools/geo/dung-vanh-dai.mjs` (đọc COG Copernicus + Sentinel-2 theo khoảng byte như `dung-dia-hinh.mjs` /
  `dung-anh-ve-tinh.mjs`; ranh lân cận qua Overpass như `dung-osm.mjs`; cắt + điểm nhãn bằng `polygon-clipping` (đã có, chỉ trong công cụ)).

### 3.2 Giới hạn khung nhìn 3D (R-C)
- Hàm THUẦN `src/loi/gioi-han-nhin.ts`: từ hộp vùng có địa hình (lõi; sau R3 là vành) + góc mở camera + kích thước khung -> tâm nhìn
  được phép (hộp co vào một lề), `xaToiDa` (vết nhìn trên mặt đất không vượt quá vùng có địa hình), nghiêng tối đa theo độ xa (xa thì bớt
  nghiêng - khỏi thấy chân trời trống) + test vitest.
- Đàn hồi: đang kéo / phóng quá biên thì lực cản (vượt x 0,3); buông tay lò xo kéo về (~250 ms); con lăn / chụm ở `xaToiDa` dừng mềm.
- Áp cho MỌI đường vào: nắm kéo, quán tính, vuốt bàn di chuột, phóng con lăn, bay tới ấp, `datTamNhin` (đổi 2D -> 3D), lệnh bên nhúng.
- 2D giữ tự do toàn thế giới (chốt N2); chỉ 3D bị giới hạn.

### 3.3 Cử chỉ 3D (R-D)
- Hai ngón - nhận ý định trong ~10 px / ~6 độ đầu tiên rồi KHÓA: điểm số cung vặn (góc x bán kính), độ chụm (đổi khoảng cách hai ngón),
  độ dời trung điểm; trội hơn rõ (x 1,5) mới chọn, chưa rõ thì chờ thêm. Dời mà hai ngón cùng đi DỌC song song -> nghiêng. Ba ngón vuốt dọc
  vẫn là nghiêng. Hàm THUẦN `src/loi/y-dinh-cu-chi.ts` + test (chuỗi điểm chạm giả -> ý định).
- La bàn (thay nút "B"): kim chỉ Bắc quay theo hướng nhìn; kéo vòng quanh la bàn = xoay, kéo dọc = nghiêng (3D), bấm = về Bắc + bỏ nghiêng;
  hai nút xoay trái / phải 15 độ (giữ để xoay liên tục). Dùng cho cả 2D (chỉ xoay) để thống nhất.
- Chiều xoay / nghiêng khớp camera trò chơi (`tt.xoay -= dx * 0.005`, `ngang90 += dy * 0.004`) - bài thử so dấu.

### 3.4 Tên + ranh xã lân cận (R-B)
- 2D: nguồn GeoJSON `lan-can` -> lớp `lan-can-vien` (nét trắng mờ 1 px, đứt) + `lan-can-ten-bong` (chữ tối, lệch 1 / 2 px, mờ) +
  `lan-can-ten` (chữ trắng 13-15 px đậm, `text-halo-color` #0f172a, halo 2 px); tên hiện từ mức phóng ~10, không đè nhãn ấp.
- 3D: nhãn DOM như nhãn ấp (đặt theo điểm nhãn bám địa hình, ẩn khi sau núi / ngoài khung), CSS `color:#fff; -webkit-text-stroke:3px
  rgba(15,23,42,.85); paint-order:stroke fill; text-shadow:0 2px 6px rgba(0,0,0,.6)`; ranh lân cận là đường hình học bám đất như ranh ấp.
- Lớp `lan-can` trong nút Lớp + giao thức (chỉ THÊM): `datLop { lanCan }`, tham số URL `lan-can=0`, `sanSang.lop.lanCan`.

## 4. Các phase (MỖI PHASE MỘT PHIÊN)

### R1 - Giới hạn khung nhìn 3D + cử chỉ khóa ý định + la bàn (không đổi dữ liệu)
- `gioi-han-nhin.ts` + `y-dinh-cu-chi.ts` (thuần + test); `khung-nhin.ts` (chế độ `nhung`) áp giới hạn + đàn hồi + khóa ý định; sương mù +
  nền trời gradient cho 3D nhúng; la bàn + nút xoay trong `nhung.html` (2D + 3D); bỏ nút "B" (la bàn bấm = về Bắc).
- Kiểm: vitest; `tools/thu/nhung.mjs` nhóm mới `gioi-han` (lăn thu 50 lần -> địa hình vẫn phủ >= 90% khung, kéo / vuốt / quán tính ra xa ->
  tâm về trong vùng, `datTamNhin` ngoài vùng -> kẹp), `cham` (vặn = chỉ xoay: zoom + tâm không đổi; chụm = chỉ phóng; kéo dọc hai ngón =
  nghiêng), `la-ban` (kéo vòng / dọc / bấm); xem trước Pages (nhung-that); phát hành.

### R2 - Dữ liệu vành đai 5 km + xã lân cận
- `tools/geo/dung-vanh-dai.mjs` -> `public/data/vanh-dai.bin|json|webp`, `data/boundary/lan-can.geojson` (nguồn OSM, TẠM, ODbL),
  `public/data/lan-can.json` (ranh cắt theo vành + điểm nhãn + tên); ghi nguồn vào `LICENSES.md` / trang giới thiệu như dữ liệu hiện có.
- Kiểm: khớp độ cao lõi / vành ở vùng chồng (lệch trung bình < 0,5 m - cùng nguồn GLO-30), ảnh vành không mây quá 5%, ngân sách (tệp tải
  trễ, không vào gói khởi động), cổng `ngan-sach.mjs` thêm trần vành (<= 1,5 MB nén cả ba tệp).

### R3 - Nhúng 2D + 3D hiện vành đai + tên / ranh xã lân cận
- 3D: lớp vành (khoét lõi, váy ghép mép, nạp trễ, giảm lưới ở mức Thấp), nhãn + ranh lân cận, giới hạn R1 mở theo vành; 2D: ba lớp
  MapLibre mục 3.4; nút Lớp "Xã lân cận"; giao thức `lanCan`; SDK `sdk/ban-do-xa.ts` (chép sang ubnd ở P6 của kế hoạch P).
- Kiểm: nhung.mjs (đủ 7 nhãn khi xem toàn vùng, đọc được trên nền ảnh: tương phản chữ / viền >= 4,5:1, bật / tắt lớp), đo khung hình + thời
  gian tới hình đầu trước / sau (máy không card) ghi mục 7; nhung-that xem trước Pages; phát hành.

### R4 - Studio xem + sửa nhẹ vùng lân cận (+ trò chơi thấy vành làm cảnh xa)
- World Editor: hiện lớp vành + nhãn / ranh lân cận; công cụ Độ cao / Vùng / Điểm dùng được ngoài lõi, áp lên lưới vành; công cụ nhà /
  đường / công trình ngoài lõi bị chặn (thông báo rõ); Worker `/api/studio/*` kiểm cùng luật (không migration mới nếu đủ trường).
- Trò chơi `tham-quan`: vành đai là CẢNH XA (chỉ hình, không vật lý, nạp trễ sau khi vào game, tắt ở mức Thấp) - thay khoảng trống ngoài
  xã; gói khởi động <= 300 kB giữ nguyên. Làm SAU P2 (tách dựng thế giới) để dùng chung một mô-đun.
- Kiểm: bài thử studio (sửa độ cao vùng ngoài -> nhúng + trò chơi thấy), vitest luật chặn, bài thử trò chơi cũ xanh; phát hành Pages + studio + Worker.

### R5 - Kiểm production + đóng (ngắn)
- Đo production từ ngoài (tệp chỉ có ở bản mới), nhung-that, nhờ người dùng thử tay trên máy thật (điện thoại, laptop bàn di chuột) +
  xem phần sau SSO của trungtamdieuhanh; đóng kế hoạch R.

## 5. Thứ tự đề xuất + ước lượng
R1 (1) -> R2 (1) -> R3 (1) -> [kế hoạch P: P2 -> P3 -> P4 -> P5 -> P6] -> R4 (1) -> R5 (ngắn, gộp với P6 được). Lý do: R1 sửa ngay lỗi người dùng
đang gặp (mất bản đồ, vặn bị lẫn phóng); R2-R3 không đụng main.ts; R4 đụng trò chơi + studio nên chờ P2 tách xong dựng thế giới.

## 6. Rủi ro / bẫy biết trước
- Ghép lõi 30 m với vành 30 m cùng nguồn vẫn có thể lệch ở mép (nội suy khác lưới): váy ghép mép + lấy độ cao vành vùng sát lõi TỪ lõi.
- Ảnh vệ tinh vành 20 m vs lõi 10 m khác màu (khác ngày chụp): cùng bộ ghép ảnh, cùng ngày chủ đạo, trộn mép 300 m.
- Ranh xã lân cận từ OSM là TẠM (như ranh xã) - ghi rõ nguồn trong `sanSang`; không công bố như ranh pháp lý.
- Thêm nguồn mạng: KHÔNG (tự lưu trữ trên Pages, CSP giữ nguyên). Bẫy WORKER CSP / KTX2 không áp dụng (không worker / wasm mới).
- Giới hạn khung nhìn phải đi qua MỌI đường vào (mục 3.2) - sót một đường là lại "mất bản đồ"; bài thử từng đường.
- Máy dùng chung với agent ubnd: KHÔNG `pkill` theo tên; không chạy build / trình duyệt khi ubnd báo đang chạy cổng.

## 7. Tiến độ
| Phase | Trạng thái |
|---|---|
| R1 | XONG 21/10/2026 - production `9d2f3a4f` (xem trước `9fbc0af7`: nhung-that đạt dưới CSP thật). `src/loi/gioi-han-nhin.ts` (vết nhìn qua 4 góc khung, mép trên `V_TREN` 0,85, cắt ở độ sâu sương `XA_SUONG` 3 x kc -> ở gần vẫn thấy chân trời; `xaToiDa` / `nghiengToiDa` / `kepTam` / cản 0,3) + `src/loi/y-dinh-cu-chi.ts` (ngưỡng 10 px / 6 độ, trội x 1,5, quá 40 px lấy cao nhất) + 11 test. `khung-nhin.ts` (`gioiHan`): nắm kéo / vuốt / quán tính có cản + lò xo 250 ms, lăn / chụm dừng ở xa nhất, xa thì bớt nghiêng (MapControls kẹp), bay tới / `datTamNhin` kẹp đích, về Bắc = bỏ nghiêng; hai ngón khóa ý định (vặn quanh TÂM nhìn). Vòm trời bám camera + sương theo tầm nhìn + dải đồng bằng xa màu sương khoét đúng hộp. La bàn (2D + 3D) thay nút B, hai nút xoay 15 độ giữ để xoay liên tục. Sửa: dt ÂM ở khung đầu (mốc rAF sớm hơn lúc tạo) làm bay ngoại suy. Hệ quả cần biết: ở "toàn xã" (hộp lõi 17,7 x 9,7 km) khung nhìn chạm giới hạn - không nghiêng / dời thêm được, xoay làm thu gần; R3 (vành 26,5 x 18,5 km) nới. Bài thử nhung.mjs: `gioi-han`, `la-ban`, `cham` (vặn / chụm / kéo dọc) - cả bộ xanh. |
| R2 | XONG 22/10/2026 - `tools/geo/dung-vanh-dai.mjs` (`npm run vanh`): lưới vành 884 x 619 ô 30 m (26,5 x 18,5 km) CÙNG MẠNG với lõi (dời 147 ô), ô lõi lấy nguyên lõi - lệch đo trước khi chép 0,000 m; ảnh 20 m 1325 x 927 (247 kB, cùng cách ghép không mây, vá 15,5% điểm ảnh); ranh 7 xã qua Nominatim (lookup relation, polygon_geojson - gọn hơn Overpass), cắt theo vành bằng polygon-clipping, nhãn = điểm xa mép nhất. Tách `tools/geo/dem.mjs` + `anh-ghep.mjs` dùng chung - `dia-hinh.bin` / `ve-tinh.webp` dựng lại GIỐNG TỪNG BYTE. Cổng `ngan-sach.mjs`: vành + lân cận nén 0,72 MB (trần 1,5 MB). Nguồn ghi ở LICENSES.md + trang giới thiệu. |
| R3 | XONG 22/10/2026 - production `a55ba3e9` (xem trước `e88d73df`: nhung-that đạt, vành nạp dưới CSP thật, 0 vi phạm). 3D: `src/ban-do/vanh-dai.ts` nạp trễ (sau 2 khung đầu) - địa hình vành bốn dải khoét lõi (`daiVanh`, mép dải trùng mép lõi), mức Thấp lưới thưa x2, ranh lân cận `LineDashedMaterial` trắng bám đất (bỏ đoạn cách ranh xã < 60 m + cạnh do cắt), nhãn DOM ẩn khi ra khung / bị núi che; độ cao GHÉP lõi + vành cho mọi tia (nắm kéo, phóng, chỉ đất); giới hạn R1 mở theo hộp vành (xa nhất ~13,8 km, toàn xã nghiêng 31,5 độ ở 13,8 km thay vì 7,1 km); đồng bằng xa dời ra ngoài vành. 2D: lớp `lan-can-vien` xám đậm đứt (nền sáng - trắng bị chìm) dưới ranh đỏ + 7 nhãn Marker từ mức 10. KHÁC kế hoạch: nhãn 2D dùng DOM như 3D (không symbol MapLibre - chắc chắn đủ dấu tiếng Việt, cùng một kiểu chữ) và viền chữ bằng 8 bóng `text-shadow` (không `-webkit-text-stroke` + `paint-order`: trình duyệt thiếu paint-order sẽ ăn vào nét chữ). Giao thức chỉ THÊM: lớp `lan-can` (mặc định bật kể cả URL cũ có `lop=`), `datLop { lanCan }`, `lan-can=0`, `sanSang.lop.lanCan`, sự kiện `lop.lanCan`, SDK `datLanCan` + `urlNhung({ lanCan })` (chép sang ubnd ở P6). Bài thử nhung.mjs nhóm `lan-can` (đủ 7 tên khi xem toàn vùng, chữ trắng viền tối ~17:1, bật / tắt 2D + 3D) + cả bộ xanh. Hiệu năng: vành nạp SAU hình đầu nên thời gian tới hình đầu không đổi; thêm ~0,7 MB tải trễ (bộ đệm sw.js). |
| R4 | XONG 22/10/2026 - production `f7a02500` (xem trước `592d8276`: trò chơi nạp vành 120 ô dưới CSP thật), studio `b5aa7713`, Worker `2b434462`. Luật thuần `src/loi/vung-sua.ts` dùng chung studio + Worker: ngoài xã trong vành chỉ sửa độ cao / vùng / rải / sơn đất; nhà / mô hình / công trình xét TÂM trong xã, đường / hạ tầng TUYẾN chỉ cần có phần trong xã (gói đang phát hành có 9 đường / hạ tầng nối ra ngoài - hợp lệ); ngoài hộp vành chặn mọi loại. Worker `/api/studio/*` (gửi duyệt + xuất bản) chỉ xét thao tác MỚI / ĐỔI so với gói đang phát hành (không migration). Studio: chặn ngay ở `apLenh` (thông báo), vành + nhãn / ranh xã lân cận nạp trễ, độ cao ghép lõi + vành cho mọi phép đặt, chọn điểm trên cả lưới vành, sửa địa hình dựng lại vành. `napVanhDai(..., suaDat)` + `apSua`: gói studio áp lên lưới vành ở bản đồ nhúng (cả khi gói đổi tại chỗ), trò chơi, studio. Trò chơi: vành làm cảnh xa nạp trễ 3 giây sau khi vào, tắt ở mức Thấp / chế độ an toàn, không vật lý; gói khởi động không đổi (chunk riêng). Bài thử `tools/thu/r4.mjs` (studio chặn + đắp ngoài xã, trò chơi thấy vành, nhúng 3D thấy sửa ngoài xã) + vitest r4-vung-sua + dot-9-q18 (Worker trên SQLite thật). |
| R5 | XONG phần agent 22/10/2026 - đo production từ ngoài: `/tham-quan` dùng bundle mới (có chunk `vanh-dai-*`, chuỗi `nhung-choi`), `/nhung-choi` 200; `nhung-that.mjs` thẳng vào `https://3d.xanuicam.vn` ĐẠT toàn bộ (2D OpenFreeMap + worker, 3D đủ lớp studio rai=426 / công trình 20 / nhà mẫu 804, chơi trong khung con 3 tầng, 0 vi phạm CSP, nguồn lạ bị frame-ancestors chặn). CHỜ NGƯỜI DÙNG: merge PR ubnd #1090 (P6); thử tay máy thật (iPhone Safari, Android Chrome, laptop bàn di chuột Windows / Mac) + xem phần sau SSO của trungtamdieuhanh; cảm biến (gyroscope / accelerometer / autoplay) bị Permissions-Policy của trungtamdieuhanh chặn - nếu cần thì nới ở repo ubnd. |
