# Nguồn dữ liệu và giấy phép (mục 3.4 và 13.4 của kế hoạch)

Mọi thứ trong bản đồ 3D đều là dữ liệu MỞ hoặc do dự án tự dựng. KHÔNG có dữ liệu trích từ dịch vụ bản đồ thương mại
(Google Maps, Google Earth, Bing...), không có tệp âm thanh, phông chữ hay mô hình 3D của bên thứ ba.

| Thành phần | Nguồn | Giấy phép | Câu ghi nguồn bắt buộc | Tệp trong kho |
|---|---|---|---|---|
| Độ cao địa hình | Copernicus DEM GLO-30 (kho mở AWS) | Giấy phép Copernicus DEM, dùng tự do có ghi nguồn | © DLR e.V. 2010-2014 và © Airbus Defence and Space GmbH 2014-2018, cung cấp theo chương trình COPERNICUS bởi Liên minh châu Âu và ESA | `public/data/dia-hinh.bin`, `dia-hinh.json` |
| Ảnh vệ tinh | Sentinel-2 L2A, 9 lượt bay 30/11/2025 - 14/04/2026 (kho mở AWS `sentinel-cogs`, Element 84) | Dữ liệu Copernicus Sentinel, dùng tự do có ghi nguồn | Chứa dữ liệu Copernicus Sentinel đã chỉnh sửa (2025-2026) | `public/data/ve-tinh.webp`, `ve-tinh.json` |
| Ranh giới xã (TẠM, chưa duyệt) | OpenStreetMap | ODbL 1.0 | © những người đóng góp OpenStreetMap | `data/boundary/nui-cam.geojson`, `public/data/ranh-gioi.json` |
| Hồ nước, đường, công trình | OpenStreetMap | ODbL 1.0 | © những người đóng góp OpenStreetMap | `public/data/nuoc.json`, `duong.json`, `nha.json` |
| Địa danh sơ bộ (dự phòng khi máy chủ hỏng) | OpenStreetMap | ODbL 1.0 | © những người đóng góp OpenStreetMap | `public/data/poi.json` |
| Địa danh chính thức + nội dung giới thiệu | UBND xã Núi Cấm (quantri./cms/map-3d) | Của UBND xã | - | không nằm trong kho, đọc từ máy chủ |
| Xe, cỏ, cột mốc, hình khối dự phòng của nhân vật và cây | Dựng bằng mã trong `src/the-gioi/` | Của dự án | - | - |
| Cây (thốt nốt, dừa, xoài, tre, cây rừng) và nhà mẫu (nhà phố, nhà cấp 4, nhà tôn, nhà sàn, quán) | Dựng bằng kịch bản Blender của dự án (`tools/blender/thot-not.py`, `cay.py`, `nha-pho.py`, `nha.py`) | Của dự án | - | `public/models/*.glb` |
| Nhân vật nam / nữ có khung xương | MakeHuman / MPFB2: lưới gốc, da `young_asian_male` / `young_asian_female`, tóc `short02` / `short04` / `long01` / `bob01` / `ponytail01`, mắt `low-poly`, giày `shoes02` từ gói `makehuman_system_assets_cc0`. Áo, quần, tà áo dài và 5 hoạt ảnh do kịch bản `tools/blender/nhan-vat.py` của dự án dựng từ chính lưới thân. | CC0 1.0 (tài nguyên MakeHuman); tiện ích MPFB2 là GPL-3.0 nhưng chỉ là CÔNG CỤ dựng, không nằm trong gói phát hành | không bắt buộc | `public/models/nhan-vat-nam.glb`, `nhan-vat-nu.glb` |
| Âm thanh gió, nước | Tổng hợp bằng Web Audio trong `src/am-thanh.ts` | Của dự án | - | - |
| Thuyết minh | Giọng đọc có sẵn của trình duyệt (Web Speech) | - | - | - |

## Thư viện mã nguồn

| Thư viện | Giấy phép |
|---|---|
| three.js | MIT |
| @dimforge/rapier3d-compat | Apache-2.0 |
| Vite, TypeScript, Vitest (chỉ lúc dựng) | MIT / Apache-2.0 |
| geotiff, sharp, proj4 (chỉ trong `tools/geo`, không vào gói phát hành) | MIT / Apache-2.0 |
| Blender 4.2 LTS + MPFB2 (chỉ để dựng `.glb`, không vào gói phát hành) | GPL |

## Khi thêm tài nguyên mới

Mỗi mô hình, ảnh, âm thanh thêm vào `assets/` phải có MỘT dòng ở bảng trên TRƯỚC khi commit: nguồn, giấy phép, câu ghi nguồn.
Không rõ giấy phép thì không đưa vào. Ảnh chụp thực địa có mặt người hoặc biển số xe phải làm mờ trước (mục 11.1).
