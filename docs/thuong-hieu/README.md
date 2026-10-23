# Bộ nhận diện "Núi Cấm 3D" (L1, 23/10/2026)

Dấu logo = hình xã Núi Cấm cắt theo ranh giới từ ảnh vệ tinh Sentinel-2 (03/02/2026) + viền trắng + quầng sáng + bóng mềm,
cùng hình ảnh với ảnh xem trước khi chia sẻ link (og:image). Chữ: Be Vietnam Pro Black / SemiBold (OFL), khối "3D" chuyển màu
xanh lá `#4ade80` - `#a3e635` - vàng `#facc15`.

| Tệp | Dùng cho |
| --- | --- |
| `dau-1024.png` / `dau-512.png` / `dau-256.png` | Chỉ dấu, nền trong suốt (ảnh đại diện, đóng dấu ảnh, biển bảng) |
| `ngang-nen-toi.png` / `ngang-nen-sang.png` | Dấu trái + chữ - đầu trang, chân văn bản, banner |
| `doc-nen-toi.png` / `doc-nen-sang.png` | Dấu trên + chữ dưới - áp phích, slide bìa |
| `o-tro-choi.png` | Ô 1024 nền xanh lá - ảnh đại diện trang / nhóm Zalo, Facebook |
| `o-studio.png` | Ô 1024 nền xanh dương - nhận diện studio quản trị |
| `tong-quan.png` | Tờ xem nhanh toàn bộ |

"nen-toi" = đặt trên nền tối (chữ trắng); "nen-sang" = đặt trên nền sáng (chữ xanh đậm `#0b3b2c`).

Favicon: trò chơi `3d.*` chỉ có dấu, nền trong suốt (`public/favicon.*`, `icon-192/512.png`; riêng `apple-touch-icon.png` và
`icon-maskable-512.png` có nền xanh đậm vì iOS / Android tô đen chỗ trong suốt). Studio `studio3d.*` dùng `favicon-studio.*` nền xanh dương.

Dựng lại (sau khi đổi ranh giới / ảnh vệ tinh):

```
node tools/tai-nguyen/dung-bieu-tuong.mjs                      # favicon + biểu tượng -> public/
CHROME=<chromium> node tools/tai-nguyen/dung-bo-logo.mjs       # bộ logo -> docs/thuong-hieu/
```

Ghi công khi in ấn: "Chứa dữ liệu Copernicus Sentinel đã chỉnh sửa (2026)".
