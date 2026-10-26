# Nguồn dữ liệu và giấy phép (mục 3.4 và 13.4 của kế hoạch)

Mọi thứ trong bản đồ 3D đều là dữ liệu MỞ hoặc do dự án tự dựng. KHÔNG có dữ liệu trích từ dịch vụ bản đồ thương mại
(Google Maps, Google Earth, Bing...), không có tệp âm thanh, phông chữ hay mô hình 3D của bên thứ ba (trừ mô hình biên tập viên TỰ NHẬP qua thư viện tài nguyên của studio từ đợt 9 Q12 - người nhập chịu trách nhiệm về quyền dùng tệp).

| Thành phần | Nguồn | Giấy phép | Câu ghi nguồn bắt buộc | Tệp trong kho |
|---|---|---|---|---|
| Độ cao địa hình | Copernicus DEM GLO-30 (kho mở AWS) | Giấy phép Copernicus DEM, dùng tự do có ghi nguồn | © DLR e.V. 2010-2014 và © Airbus Defence and Space GmbH 2014-2018, cung cấp theo chương trình COPERNICUS bởi Liên minh châu Âu và ESA | `public/data/dia-hinh.bin`, `dia-hinh.json` |
| Ảnh vệ tinh | Sentinel-2 L2A, 9 lượt bay 30/11/2025 - 14/04/2026 (kho mở AWS `sentinel-cogs`, Element 84) | Dữ liệu Copernicus Sentinel, dùng tự do có ghi nguồn | Chứa dữ liệu Copernicus Sentinel đã chỉnh sửa (2025-2026) | `public/data/ve-tinh.webp`, `ve-tinh.json` |
| Vành đai địa hình + ảnh 5 km quanh xã (kế hoạch R2) | Copernicus DEM GLO-30 + Sentinel-2 L2A (như hai dòng trên, ảnh 20 m) | Như hai dòng trên | Như hai dòng trên | `public/data/vanh-dai.bin`, `vanh-dai.json`, `vanh-dai.webp` |
| Ranh + tên 7 xã giáp ranh (TẠM, không phải ranh pháp lý) | OpenStreetMap qua Nominatim (`tools/geo/dung-vanh-dai.mjs`) | ODbL 1.0 | © những người đóng góp OpenStreetMap | `data/boundary/lan-can.geojson`, `public/data/lan-can.json` |
| Ranh giới xã (TẠM, chưa duyệt) | OpenStreetMap | ODbL 1.0 | © những người đóng góp OpenStreetMap | `data/boundary/nui-cam.geojson`, `public/data/ranh-gioi.json` |
| Tuyến cáp treo Núi Cấm (ga, trụ) | OpenStreetMap, way 1189688529 (`tools/geo/dung-cap-treo.mjs`) | ODbL 1.0 | © những người đóng góp OpenStreetMap | `public/data/cap-treo.json` |
| Hồ nước, đường, công trình | OpenStreetMap | ODbL 1.0 | © những người đóng góp OpenStreetMap | `public/data/nuoc.json`, `duong.json`, `nha.json` |
| Địa danh sơ bộ (dự phòng khi máy chủ hỏng) | OpenStreetMap | ODbL 1.0 | © những người đóng góp OpenStreetMap | `public/data/poi.json` |
| Địa danh chính thức + nội dung giới thiệu; cơ quan, đơn vị (tên, địa chỉ, giờ làm việc; liên lạc chỉ khi đơn vị bật) | UBND xã Núi Cấm (quantri./cms/map-3d, /cms/ban-do) | Của UBND xã | - | không nằm trong kho, đọc từ máy chủ |
| Cỏ, cột mốc, hình khối dự phòng của nhân vật, cây và xe | Dựng bằng mã trong `src/the-gioi/` | Của dự án | - | - |
| Xe (xe đạp, xe đạp điện, xe máy, xe máy điện, ô tô 7 chỗ, xe điện du lịch, xe khách 16 chỗ) | Dựng bằng kịch bản Blender của dự án (`tools/blender/xe.py`) - MẪU CHUNG, không chép một dòng xe cụ thể, không logo | Của dự án | - | `public/models/xe-*.glb`, `o-to.glb` |
| Công trình công cộng (trụ sở, văn phòng ấp, công an, trạm y tế, trường học, chợ, chùa Khmer, chùa, cổng chào) | Dựng bằng kịch bản Blender của dự án (`tools/blender/cong-trinh.py`) theo KIỂU thường gặp ở Nam Bộ - không chép hình, không trích dịch vụ bản đồ thương mại, không dựng lại một công trình cụ thể; biển tên để trống | Của dự án | - | `public/models/tru-so.glb`, `van-phong-ap.glb`, `cong-an.glb`, `tram-y-te.glb`, `truong-hoc.glb`, `cho.glb`, `chua-khmer.glb`, `chua.glb`, `cong-chao.glb` |
| Cây thốt nốt và nhà mẫu (nhà phố, nhà cấp 4, nhà tôn, quán) | Dựng bằng kịch bản Blender của dự án (`tools/blender/thot-not.py`, `nha-pho.py`, `nha.py`) | Của dự án | - | `public/models/*.glb` |
| Cây dừa, xoài, tre, cây rừng (bộ cay-2, T1 26/10/2026) | Kịch bản Python của dự án `tools/tai-nguyen/nguon/cay/tao-cay.py` (người dùng cung cấp, tự sinh hình học + màu theo đỉnh, không dùng mô hình / ảnh bên thứ ba) - xem `tools/tai-nguyen/nguon/cay/README.md` | Của dự án | - | `tai-nguyen-goc/models/{dua,xoai,tre,cay-rung}.glb` -> `public/models/*.glb` |
| Nhân vật nam / nữ có khung xương | MakeHuman / MPFB2: lưới gốc, da `young_asian_male` / `young_asian_female`, tóc `short02` / `short04` / `long01` / `bob01` / `ponytail01`, mắt `low-poly`, giày `shoes02` từ gói `makehuman_system_assets_cc0`. Áo, quần, tà áo dài, xà rông, khăn krama (ảnh ca-rô 64 điểm ảnh tự sinh) và 11 hoạt ảnh do kịch bản `tools/blender/nhan-vat.py` của dự án dựng từ chính lưới thân. | CC0 1.0 (tài nguyên MakeHuman); tiện ích MPFB2 là GPL-3.0 nhưng chỉ là CÔNG CỤ dựng, không nằm trong gói phát hành | không bắt buộc | `public/models/nhan-vat-nam.glb`, `nhan-vat-nu.glb` |
| Âm thanh gió, nước, còi; bước chân, tiếng máy xe, thở dốc, chợ, chuông + mõ chùa, nhạc nền (đợt 3) | Tổng hợp bằng Web Audio trong `src/am-thanh.ts`, `src/am-thanh-2.ts` - không tải tệp âm thanh nào | Của dự án | - | - |
| Nhà cấp bốn xám mái tôn cửa kéo + ghế đá, trụ sở có nội thất + cầu thang, ô tô / xe máy điện dáng hiện đại (đợt 3) | Kịch bản Blender của dự án (`nha-pho.py`, `cong-trinh.py`, `xe.py`) - xe theo dáng chung, KHÔNG logo, KHÔNG tên hãng | Của dự án | - | `public/models/nha-pho-ghe.glb` và các tệp đã có |
| 26 hoạt ảnh nhân vật thêm ở đợt 3 (trườn, võ, yoga, thiền...) | `tools/blender/nhan-vat.py` | Của dự án | - | `public/models/nhan-vat-*.glb` |
| Thuyết minh | Giọng đọc có sẵn của trình duyệt (Web Speech) | - | - | - |
| Biểu tượng + ảnh xem trước khi chia sẻ link (U2) | Cắt từ ảnh vệ tinh Sentinel-2 + ranh giới OpenStreetMap ở hai dòng trên (`tools/tai-nguyen/dung-bieu-tuong.mjs`, `dung-anh-xem-truoc.mjs`) | Như hai nguồn đó | Chứa dữ liệu Copernicus Sentinel đã chỉnh sửa (2025-2026); © những người đóng góp OpenStreetMap | `public/favicon.*`, `favicon-32.png`, `apple-touch-icon.png`, `icon-*.png`, `og-nui-cam-3d.*.jpg` |
| Phông Be Vietnam Pro (Black, SemiBold) - CHỈ dùng lúc dựng ảnh xem trước, không nạp vào trang | The Be Vietnam Pro Project Authors (github.com/bettergui/BeVietnamPro, qua google/fonts) | SIL Open Font License 1.1 | không bắt buộc (giữ OFL kèm tệp) | `tools/tai-nguyen/nguon/phong/` (+ `OFL.txt`) |

## Thư viện mã nguồn

| Thư viện | Giấy phép |
|---|---|
| three.js | MIT |
| @dimforge/rapier3d-compat | Apache-2.0 |
| meshoptimizer - bộ giải mã Meshopt (`three/examples/jsm/libs/meshopt_decoder.module.js`) | MIT (c) Arseny Kapoulkine |
| gltf-transform (`tools/tai-nguyen` + bản STUDIO: nhập mô hình vào thư viện tài nguyên - đợt 9 Q12; không vào gói trò chơi) | MIT |
| meshoptimizer - bộ mã hoá + rút gọn lưới (bản STUDIO, nhập mô hình - đợt 9 Q12) | MIT (c) Arseny Kapoulkine |
| fflate (qua bộ nạp FBX của three.js, bản STUDIO) | MIT |
| polygon-clipping (phép hợp / giao / trừ / đệm vùng, bản STUDIO - đợt 9 Q17) | MIT |
| proj4 (đổi hệ tọa độ VN-2000 / UTM khi nhập GIS, bản STUDIO - đợt 9 Q19) | MIT |
| rhino3dm (đọc tệp Rhino .3dm, WASM, bản STUDIO - đợt 9 Q19) | MIT (c) Robert McNeel & Associates |
| geotiff (nhập heightmap GeoTIFF, bản STUDIO - đợt 9 Q14) | MIT |
| maplibre-gl 6.13.0 (bản đồ 2D của trang nhúng `/nhung`, nạp trễ - kế hoạch N2) | BSD-3-Clause (c) 2023 MapLibre contributors; (c) 2014-2020 Mapbox |
| Phụ thuộc của maplibre-gl: @mapbox/vector-tile, pbf | BSD-3-Clause (c) Mapbox |
| Phụ thuộc của maplibre-gl: @mapbox/tiny-sdf, @mapbox/unitbezier | BSD-2-Clause (c) Mapbox |
| Phụ thuộc của maplibre-gl: @mapbox/point-geometry, @maplibre/geojson-vt, @maplibre/maplibre-gl-style-spec, earcut, kdbush, potpack, quickselect, tinyqueue | ISC |
| Phụ thuộc của maplibre-gl: @maplibre/vt-pbf, @maplibre/mlt, gl-matrix, murmurhash-js, json-stringify-pretty-compact, @mapbox/jsonlint-lines-primitives | MIT (mlt: MIT hoặc Apache-2.0) |

Bản phát hành bỏ chú thích giấy phép trong mã đã nén (đợt 4 Phase G1, `legalComments: 'none'`) - toàn văn ghi công nằm ở CHÍNH tệp này, được phát hành kèm tại `/LICENSES.md`.
| Vite, TypeScript, Vitest (chỉ lúc dựng) | MIT / Apache-2.0 |
| geotiff, sharp, proj4 (chỉ trong `tools/geo`, không vào gói phát hành) | MIT / Apache-2.0 |
| Cloudflare Workers + Durable Objects (máy chủ phòng chơi nhiều người, `workers/phong`, gói miễn phí) | dịch vụ - mã của dự án |
| Blender 4.2 LTS + MPFB2 (chỉ để dựng `.glb`, không vào gói phát hành) | GPL |

## Khi thêm tài nguyên mới

Mỗi mô hình, ảnh, âm thanh thêm vào `assets/` phải có MỘT dòng ở bảng trên TRƯỚC khi commit: nguồn, giấy phép, câu ghi nguồn.
Không rõ giấy phép thì không đưa vào. Ảnh chụp thực địa có mặt người hoặc biển số xe phải làm mờ trước (mục 11.1).
