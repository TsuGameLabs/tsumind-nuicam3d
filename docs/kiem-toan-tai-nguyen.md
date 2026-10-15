# Kiểm toán tài nguyên - số liệu GỐC đợt R (Phase R1, 16/10/2026)

Theo `20261016-technical_specification_game_assets_v2.md` mục 12. Mọi số đo trên máy dev (Chromium không đầu, dựng hình phần mềm).
Đợt R phải chứng minh cải thiện so với các số này.

## 1. Kết luận

1. **Không có `.ts` chứa dữ liệu đồ hoạ thô** (grep theo mục 12.1 của tài liệu: 0 Base64 / data URI, 0 mảng đỉnh nhúng). Đường, địa hình,
   mặt nước là hình học SINH bằng mã từ `.json` / `.bin` lúc chạy - đó là mã, giữ nguyên. Việc "trích dữ liệu khỏi .ts" không cần làm.
2. **Tài nguyên chưa nén chuyên dụng**: `public/models` 7,9 MB thô; không Meshopt, không KTX2, không manifest, tên tệp không có hash.
3. **Tệp nhân vật** (~2,9 MB mỗi giới): JSON 1,2 MB (5.406 kênh hoạt ảnh x accessor riêng) + hình học 1,27 MB + hoạt ảnh 254 kB + ảnh
   WebP 217 kB. KHÔNG tự xoá kênh hoạt ảnh "đứng yên": mã xoay xương bằng tay SAU bộ trộn (IK, ngoái đầu) - bộ trộn thôi ghi một
   xương thì phép xoay tay cộng dồn qua từng khung. Để tối ưu ở đợt B (pipeline nhân vật v2 sinh hoạt ảnh gọn ngay từ Blender).
4. **RÒ BỘ NHỚ THẬT đã tìm và sửa**: mỗi lần đổi nhân vật (vd đổi kiểu tóc) rò 8 texture GPU - bone texture của 8 `SkinnedMesh`
   nhân bản (`SkeletonUtils.clone` tạo `Skeleton` riêng), `huy()` chỉ dispose vật liệu. Nay `huy()` dispose skeleton + `uncacheRoot`.
5. Gói JS: `tham-quan` 868 kB (262 kB gzip), Rapier 2,06 MB (762 kB gzip, nạp động song song), `mo-hinh` 7 kB. Không chứa dữ liệu.

## 2. Bài đo rò rỉ (`SO_VONG=8 node tools/thu/do-ro-ri.mjs`)

Mỗi vòng: dịch chuyển 5 chỗ, đổi kiểu tóc, lên / xuống xe máy, đổi mưa / quang.

| | vòng 1 | vòng 4 | vòng 8 |
|---|---|---|---|
| TRƯỚC sửa: geometries / textures / heap | 179 / 36 / 106 MB | 183 / 66 / 112 MB | 183 / **102** / 110 MB |
| SAU sửa (R1) | 179 / 28 / 106 MB | 183 / 31 / 111 MB | 183 / **31** / 107 MB |

Tách từng thao tác (3 lần mỗi thứ): dịch chuyển 21 -> 21, đổi tóc 21 -> 53 (rò), đổi xe +1 (tải lười lần đầu), thời tiết 0.

## 3. Vòng đời trong mã (`new THREE.*Geometry/*Material/*Texture` so với `dispose()`)

Đa số là vật thể SỐNG SUỐT PHIÊN (tạo một lần lúc khởi động) - không cần dispose. Vật thể tạo lặp lại theo thao tác: nhân vật thật
(đã sửa), nhân vật khối tạm (`nhan-vat.ts`, có dispose), dây nhảy / dù (tạo một lần, dùng lại). R4 rà lại khi có `QuanLyO`.

| Tệp | Tạo mới | dispose |
|---|---|---|
| `src/the-gioi/nhan-vat.ts` | 45 | 2 |
| `src/the-gioi/ha-tang.ts` | 30 | 1 |
| `src/the-gioi/du.ts` | 19 | 0 |
| `src/the-gioi/duoi-nuoc.ts` | 13 | 0 |
| `src/the-gioi/quan-cho.ts` | 9 | 0 |
| `src/the-gioi/cay.ts` | 9 | 0 |
| `src/the-gioi/canh.ts` | 9 | 0 |
| `src/the-gioi/thoi-tiet.ts` | 8 | 0 |
| `src/the-gioi/den-xe.ts` | 8 | 0 |
| `src/the-gioi/mat-troi.ts` | 4 | 1 |
| `src/the-gioi/duong-nha.ts` | 4 | 0 |
| `src/the-gioi/dia-danh.ts` | 4 | 0 |

## 4. Bảng tệp tài nguyên (thô / gzip, tam giác, vật liệu, hoạt ảnh, ảnh)

| Tệp | Thô (kB) | gzip (kB) | Tam giác | Vật liệu | Hoạt ảnh | Ảnh |
|---|---|---|---|---|---|---|
| public/models/nhan-vat-nu.glb | 2973.9 | 1197.4 | 30305 | 33 | 34 | 14 |
| public/models/nhan-vat-nam.glb | 2885.3 | 1136.1 | 30554 | 33 | 34 | 14 |
| public/models/tru-so.glb | 450.2 | 57.2 | 5918 | 1 | 0 | 0 |
| public/data/dia-hinh.bin | 374.5 | 183.3 |  |  |  |  |
| public/data/ve-tinh.webp | 290.2 | 290.3 |  |  |  |  |
| public/models/o-to.glb | 155.1 | 32.2 | 2622 | 7 | 0 | 0 |
| public/models/truong-hoc.glb | 148.0 | 22.0 | 1910 | 1 | 0 | 0 |
| public/models/xe-khach.glb | 129.5 | 19.2 | 1618 | 7 | 0 | 0 |
| public/models/chua-khmer.glb | 117.0 | 17.3 | 1482 | 1 | 0 | 0 |
| public/models/chua.glb | 107.9 | 17.0 | 1324 | 1 | 0 | 0 |
| public/models/xe-dien.glb | 103.4 | 16.6 | 1282 | 7 | 0 | 0 |
| public/models/cho.glb | 94.7 | 11.9 | 1228 | 1 | 0 | 0 |
| public/models/cong-an.glb | 93.3 | 14.1 | 1196 | 1 | 0 | 0 |
| public/models/cay-rung.glb | 84.2 | 24.3 | 756 | 1 | 0 | 0 |
| public/models/nha-pho-ghe.glb | 79.5 | 11.2 | 1032 | 1 | 0 | 0 |
| public/models/nha-pho.glb | 75.8 | 10.7 | 984 | 1 | 0 | 0 |
| public/models/xoai.glb | 66.7 | 19.5 | 602 | 1 | 0 | 0 |
| public/models/xe-may-dien.glb | 66.6 | 16.3 | 1288 | 4 | 0 | 0 |
| public/models/tre.glb | 65.8 | 20.9 | 832 | 1 | 0 | 0 |
| public/models/tram-y-te.glb | 65.2 | 10.0 | 814 | 1 | 0 | 0 |
| public/data/duong.json | 63.2 | 18.1 |  |  |  |  |
| public/models/thot-not.glb | 52.0 | 16.5 | 542 | 1 | 0 | 0 |
| public/models/van-phong-ap.glb | 49.8 | 8.0 | 628 | 1 | 0 | 0 |
| public/models/xe-may.glb | 49.5 | 8.2 | 600 | 4 | 0 | 0 |
| public/models/xe-dap.glb | 44.4 | 8.2 | 544 | 4 | 0 | 0 |
| public/models/xe-dap-dien.glb | 43.0 | 7.0 | 520 | 4 | 0 | 0 |
| public/models/dua.glb | 39.8 | 12.3 | 464 | 1 | 0 | 0 |
| public/models/cong-chao.glb | 21.0 | 4.3 | 240 | 1 | 0 | 0 |
| public/models/quan.glb | 18.9 | 2.8 | 234 | 1 | 0 | 0 |
| public/models/nha-cap-4.glb | 15.3 | 2.4 | 186 | 1 | 0 | 0 |
| public/data/ranh-gioi.json | 9.1 | 3.7 |  |  |  |  |
| public/models/nha-ton.glb | 8.8 | 1.8 | 105 | 1 | 0 | 0 |
| public/data/poi.json | 3.3 | 1.1 |  |  |  |  |
| public/data/nha.json | 2.5 | 1.0 |  |  |  |  |
| public/data/nuoc.json | 1.6 | 0.7 |  |  |  |  |
| public/data/cap-treo.json | 1.4 | 0.4 |  |  |  |  |
| public/data/dia-hinh.json | 0.4 | 0.3 |  |  |  |  |
| public/data/ve-tinh.json | 0.3 | 0.3 |  |  |  |  |
TONG thô 8.64 MB gzip 3.15 MB

## 5. Thử pipeline R2 trên bản thô hiện có (`tools/tai-nguyen/dung.mjs`)

dedup + prune (giữ nút lá - mốc xe) + resample hoạt ảnh + quantize + Meshopt + ảnh -> KTX2 (basisu 2.0, ETC1S; UASTC cho normal map):
**thô 7,91 -> 4,12 MB (-48%), truyền gzip 2,66 -> 1,92 MB, brotli 2,20 -> 1,79 MB**; công trình -75..82%, xe -68..74%, nhân vật -37%.
BẪY đã gặp: `prune` mặc định XOÁ nút lá rỗng = xoá mốc `yen` / `tay-trai` của xe (phép kiểm tên LƯỚI không bắt được) - nay
`keepLeaves` + kiểm tên MỌI nút sau khi nén.
