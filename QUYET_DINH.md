# Quyết định đã chốt

Nguồn yêu cầu: `20261011-ke-hoach-ban-do-3d-game-nui-cam.md` (ở repo `xanuicam/ubnd`, gốc repo, không commit). Mục nào ghi
**[CẦN CHỐT]** trong tài liệu đó đã được người quản lý dự án trả lời ngày 12/10/2026 như dưới đây. Đổi một quyết định =
sửa dòng tương ứng ở đây kèm ngày, đừng sửa im lặng trong mã.

| Mục | Câu hỏi | Chốt 12/10/2026 |
|---|---|---|
| 4.3 | Vị trí đặt trang | Webapp ĐỘC LẬP, repo riêng, tên miền `3d.xanuicam.vn` (quyết định Q7 của đợt 12/10 ở repo ubnd). |
| 3.1 | Ranh giới xã | Dùng TẠM OpenStreetMap (relation 14719015), gắn nhãn CHƯA DUYỆT, KHÔNG công bố. Thay bằng tệp chính thức của UBND xã/Sở khi có (nguyên tắc N6). |
| 5.4 | Phong cách nhân vật | **Chân thực** (làm một phong cách trước). Mô hình do đội dựng mô hình giao; trong lúc chờ dùng nhân vật tạm dựng bằng khối. |
| 7.2 | Nước sâu | **Bơi được** (cần hoạt ảnh bơi + lớp mặt nước - Giai đoạn 1-2). |
| 2.2 | Cáp treo | CHƯA làm - chưa có dữ liệu tuyến. |
| 5.3 | Bộ trang phục | Làm 4 bộ trước: du khách hiện đại, trekking, áo bà ba, áo dài. Trang phục dân tộc CHỜ người am hiểu tư vấn. |
| 6.3 | Danh sách cây | Theo gợi ý: xoài, thốt nốt, tre, dừa, cây rừng núi, cây bụi, cỏ. |
| 9.1 | Menu quản trị | `quantri./cms/map-3d` (làm ở repo ubnd, Giai đoạn 2). |
| 11.1 | Pháp lý bản đồ | CHỈ công bố sau khi người có thẩm quyền duyệt bản đồ. Tới lúc đó mọi trang mang `noindex` + `robots.txt` chặn. |
| 3.5 | Flycam | CHỈ dùng khi đã có phép bay. Giai đoạn 0-2 không dùng dữ liệu flycam. |

## Quyết định kỹ thuật của Dev (mục 4.1 cho phép, có giải trình)

- **three.js 0.170 + Rapier 0.14 (WASM) + TypeScript + Vite**, không React Three Fiber: vòng lặp game tự quản dễ đo và dễ
  tối ưu hơn; HUD là HTML/CSS phủ lên canvas đúng như tài liệu đề xuất.
- **Một nguồn chuyển toạ độ** `tools/geo/reproject.mjs` (WGS84 -> UTM 48N -> cảnh), đúng mục 3.2.
- **Lõi thuần** (`src/loi/`: lưới độ cao, ranh giới, vật lý) không phụ thuộc three.js/DOM để test được trong Node trên chính
  dữ liệu thật của xã.
