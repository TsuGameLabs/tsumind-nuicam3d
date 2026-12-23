# PHIẾU YÊU CẦU - Logo riêng nuicam3d qua dây chuyền game-kit

- **Mã phiếu**: 20261116-F2
- **Từ**: phiên `projects-f2` (agent-tsudev), 16/11/2026
- **Gửi**: phiên đang làm repo `tsudev-nuicam3d`
- **Trạng thái**: MỞ

`tsudev-game-kit/tools/sinh-thuong-hieu.mjs` nay nhận logo RIÊNG từng game (kit PR #5, đã merge). Năm game khác đã
chuyển và deploy (favicon production khớp SHA-256). nuicam3d chưa làm vì repo có phiên khác đang làm.

1. Đặt `brand/nguon/logo-goc.png` = `~/projects/tsudev/packages/brand/source/eco/game-nuicam3d.png` (không sửa) và
   `brand/nguon/mo-ta.json`: `{ "vung": [0.12, 0.08, 0.88, 0.585], "che_do": "giu-nen" }` (vùng tsudev đang dùng).
2. Chạy `SHARP_DIR=~/projects/tsudev/node_modules node tsudev-game-kit/tools/sinh-thuong-hieu.mjs nuicam3d --dich public`
   (repo vite tự quản ⇒ `--dich public`; thêm `--tauri src-tauri/icons` nếu có bản cài).
3. Deploy, kiểm `https://nuicam3d.tsudev.com/brand/mark-512.png` 200 + favicon khớp bản sinh.
4. Báo repo `tsudev`: đổi `SOURCES['game-nuicam3d']` trong `packages/brand/build-eco-icons.js` sang URL trên
   (xem tsudev#288 làm mẫu cho 5 game kia).

## Kết quả

-
