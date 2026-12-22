# PHIẾU YÊU CẦU 20261113-04 - Logo / favicon / icon riêng cho Núi Cấm 3D

- **Từ**: tsudev-80 (phiên 50 repo `tsudev-org/tsudev`), 13/11/2026
- **Gửi**: phiên làm việc của repo `tsudev-nuicam3d`
- **Trạng thái**: MỞ
- **Chủ dự án yêu cầu** (13/11/2026): mỗi trò chơi có biểu tượng / logo / favicon RIÊNG thay con cú dùng chung,
  định dạng hiện đại tối ưu cho mọi thiết bị, xoá nền nếu giữ được độ sắc nét, và đặt ảnh vào chỗ hợp kiến trúc để
  sau này thay dễ dàng.

## 1. Logo gốc

- Tệp: `~/projects/tsudev/packages/brand/source/eco/game-nuicam3d.png` (bản gốc chủ dự án giao, cũng ở
  `C:\Users\devng\Downloads\logo-nuicam3d.png`). SHA-256: `7ce87c37c8008946d804fd94004a63ae1aafa53129a21f7261a5f7c76464697f`.
- Mô tả: khối lưới 3D + núi xanh lam trên nền than #1B2023, chữ "NUI CAM 3D / GAME ADVENTURE", dấu ✦ của công cụ tạo ảnh ở góc phải dưới.
- tsudev.com ĐÃ dùng logo này trên `/apps#tro-choi` (PR tsudev-org/tsudev#245): ô biểu tượng 128px WebP
  `https://tsudev.com/eco/game-nuicam3d.webp` - chỉ phần BIỂU TƯỢNG (bỏ chữ, không đọc được ở 48px), nền đặc bo góc 22%.
  Dùng làm tham chiếu cho favicon để hai nơi nhất quán.

## 2. Việc cần làm

1. **Đặt nguồn ở MỘT chỗ trong repo**: `brand/nguon/logo-goc.png` (bản gốc, không sửa) + tệp mô tả cách sinh (vùng
   cắt biểu tượng, màu nền). Mọi tài sản khác SINH từ đây bằng script, có `--check` trong CI (khuôn
   `tsudev-game-kit/tools/sinh-thuong-hieu.mjs`; xem phiếu 20261113-04 ở `tsudev-game-kit` - kit cần nhận nguồn
   RIÊNG theo game thay vì một con cú chung). Thay logo sau này = thay MỘT tệp + chạy lại script.
2. **Xoá nền**: Xoá nền tối được cho bản dùng trên nền tối; favicon giữ ô nền đặc. BỎ dấu ✦ ở góc (dấu của công cụ tạo ảnh, không thuộc logo).
   Kỹ thuật đã kiểm ở tsudev: flood fill từ mép theo màu nền (trung vị 4 góc) + làm mềm biên + khử nhân màu nền;
   rào hình thái học nếu có khe tối/sáng nối nền với lòng logo (logo tsudev từng bị thủng mặt cú vì khe đó -
   `tsudev/packages/brand/README.md`). Kiểm bằng mắt trên nền Sáng VÀ Tối trước khi chốt.
3. **Định dạng hiện đại** (mỗi thứ một việc, đừng thay hết bằng một định dạng):
   - `favicon.svg` (vector - sắc ở mọi cỡ, hỗ trợ chế độ tối bằng `@media (prefers-color-scheme)` bên trong SVG)
     nếu vector hoá biểu tượng sạch (vtracer/potrace, kiểm sai khác bằng mắt ở 16/32px); KHÔNG nhúng PNG vào SVG.
   - `favicon.ico` nhiều lớp 16/32/48 (trình duyệt cũ, Windows), `apple-touch-icon.png` 180 nền ĐẶC,
     `android-chrome-192/512` + `maskable` (vùng an toàn 80%), `site.webmanifest`.
   - Ảnh trong trang (đầu trang, màn chờ): `<picture>` AVIF → WebP → PNG, có `width/height` chống nhảy bố cục.
   - `og-image.png` 1200x630 (mạng xã hội chưa đọc AVIF/WebP ổn định) - bản ĐỦ CHỮ.
4. **Icon bản cài máy tính** (nếu repo có Tauri/gói): `src-tauri/icons/` sinh từ cùng nguồn (32, 128, 128@2x, .ico,
   .icns) - đừng để bản cài vẫn mang con cú.
5. Deploy website game; nghiệm thu: `curl -sI https://nuicam3d.tsudev.com/favicon.ico` 200 và SHA-256 khớp bản sinh,
   mở trang ở chế độ Sáng + Tối, tab trình duyệt hiện logo mới.
6. **Báo lại tsudev**: URL logo trên website game (vd `https://nuicam3d.tsudev.com/brand/mark.png`) ⇒ tsudev đổi dòng
   `SOURCES` trong `packages/brand/build-eco-icons.js` sang URL đó và xoá tệp nguồn của mình (nguồn sự thật về lại
   repo game). Ghi kết quả vào mục 3 phiếu này, đổi trạng thái ĐÓNG.

## 3. Kết quả (phiên repo game điền)

-
