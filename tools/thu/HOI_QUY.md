# Bài thử hồi quy trình duyệt CÒN SỐNG (phase T2, 27/10/2026)

Cách chạy: đầu `chung.mjs` (dev server :3010, `CHROME=~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome`). Máy không card
đồ họa 1-3 khung/giây: một bài 5-30 phút - chạy TUẦN TỰ, không chồng (`./agents.sh runners`), không sửa `src/` / `public/` khi đang chạy.
"Trước / sau" = cùng bài ở commit gốc và nhánh mới, so số ✓ / ❌ (một bài đỏ ở CẢ HAI là hỏng sẵn, không do phase).

Cột "Lần chạy" = phase cuối cùng ghi kết quả trong `AGENTS_LOG.md`. Thêm bài mới: thêm một dòng ở đúng nhóm. Bài hỏng: chuyển xuống
mục Hỏng sẵn kèm lý do, đừng xóa tệp (lịch sử) trừ khi tính năng đã gỡ hẳn.

## Nên chạy khi đổi `src/main.ts` / `src/tro-choi/*` (trò chơi)

| Bài | Miền | Lần chạy |
|---|---|---|
| `dot-h1.mjs` | màn tải, HUD, bay + hộp Nhân vật | T2 27/10 (trước / sau) |
| `dot-h2.mjs` | bay tự do, hoạt cảnh lắp chong chóng | T2 27/10 (trước / sau) |
| `dot-h3.mjs` | bấm / chạm để đi (góc nhìn thứ nhất) | T2 27/10 (trước / sau) |
| `nhung.mjs` | trang nhúng /nhung + chơi nhúng (P4) | T2 27/10 (trước / sau) |
| `dot-u1.mjs` `dot-u3.mjs` `dot-u4.mjs` `dot-u5.mjs` | camera / hướng, xe NPC mượt, hoạt cảnh U5 | U 23/10 |
| `dot-g1.mjs` `dot-g2.mjs` | trang giới thiệu, thông báo im lặng | G 22-23/10 |
| `dot-o2.mjs` | khóa 30 khung/giây khi pin yếu | O2 22/10 |
| `dot-t1.mjs` | bộ cây cay-2 trong cảnh | T1 (bảo mật) 26/10 |
| `rong-bien.mjs` | bot dò lỗi vật lý dọc đường (Q3) | đợt 9 19/10 |
| `khoi-dong-an-toan.mjs` | chế độ an toàn khi gói thế giới hỏng | 20/10 |

## Studio (`npm run dev` cùng cổng, trang `studio.html` / `quan-tri.html`)

| Bài | Miền | Lần chạy |
|---|---|---|
| `dot-e0.mjs` `dot-e1.mjs` `dot-e1b.mjs` `dot-e2.mjs` (nhóm a b c d dg) | World Editor (T1: 238 ✓ trước = sau) | T1 27/10 |
| `dot-b1.mjs` `dot-b2.mjs` `dot-b3.mjs` | thủy vân, chống sao chép, bảo mật | B 23/10 |
| `dot-x1.mjs` (studio, quan-tri, game, gioi-thieu) | token Sáng / Tối, nút chủ đề nhớ máy, bộ con trỏ (studio + cảnh trò chơi) | X1 27/10 |
| `dot-g3.mjs` `dot-q1.mjs` `dot-q2.mjs` | dải viền, công cụ Q1 / Q2 | 23-26/10 |
| `r4.mjs` `ranh-gioi.mjs` `v1-thu-hoi.mjs` | vành đai, ranh ấp, thu hồi 3D khỏi bên nhúng | 22/10 |

## Chỉ chạy trên bản Pages thật (CSP / frame-ancestors không có ở máy dev)

| Bài | Ghi chú |
|---|---|
| `nhung-that.mjs` | `NHUNG=https://<id>.<du-an-game>.pages.dev` - trang chủ giả mang nguồn studio; nguồn lạ phải bị chặn; từ T2 localhost cũng bị chặn ở bản phát hành (A04) |

## Cũ - chưa xác minh lại sau các đợt sau (đợt 2-9, `phase-N.mjs`, `dot4-*`, `dot5-7`, `dot8-*`, `dot9-*`)

Dùng khi sửa ĐÚNG miền đó; chạy trước / sau, đỏ ở cả hai thì ghi xuống mục dưới.

## Hỏng sẵn (không do phase đang làm)

| Bài | Lý do |
|---|---|
| `dot4-d3.mjs` | tìm `#duong-ten` - phần tử đã gỡ khỏi studio (ghi nhận E1 26/10) |
