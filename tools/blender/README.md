# Dựng mô hình bằng Blender chạy ngầm

Mỗi mô hình là MỘT kịch bản Python; chạy lại lúc nào cũng ra đúng tệp `.glb` đó. Không ai phải mở Blender.

```bash
npm run mo-hinh        # dựng lại cả ba tệp trong public/models/
~/tools/blender/blender.sh -b --python tools/blender/thot-not.py -- public/models /tmp/xem.png   # kèm ảnh xem thử
```

## Cài một lần (không cần sudo) - đã làm ở máy dev 13/10/2026

1. Blender 4.2 LTS bản Linux giải nén vào `~/tools/blender/` (kiểm sha256 với tệp `.sha256` cùng thư mục tải).
2. Thư viện hệ thống còn thiếu (`libSM`, `libICE`, `libXi`...): `apt-get download <gói>` rồi `dpkg -x` vào `~/tools/blender/libs`;
   `~/tools/blender/blender.sh` đặt `LD_LIBRARY_PATH` rồi gọi Blender. Biến `BLENDER` đổi được đường dẫn.
3. MPFB2 (cho nhân vật): `blender.sh -b --command extension install-file -r user_default -e add-on-mpfb-v2.0.18.zip`.
4. Gói tài nguyên MakeHuman CC0 (280 MB): tải `makehuman_system_assets_cc0.zip` rồi
   `blender.sh -b --python-expr "import bpy; bpy.ops.mpfb.load_pack(filepath='<đường dẫn zip>')"`.

## Quy ước (`chung.py`)

- Mét, gốc ở chân mô hình, mặt trước hướng -Y của Blender. Vật tĩnh tô bằng MÀU THEO ĐỈNH, gộp thành một lưới - bản đồ vẽ
  hàng nghìn bản sao bằng `InstancedMesh` nên mỗi mô hình chỉ được là một lượt vẽ.
- Ngân sách: cây dưới 900 tam giác, nhà dưới 700, nhân vật khoảng 11 nghìn (thân 6 nghìn; tóc, áo, giày 1,6 nghìn mỗi thứ).
- Ảnh xem thử kết xuất bằng Cycles trên CPU (máy không có card đồ hoạ rời), mỗi ảnh 10-40 giây.

## Bẫy đã gặp

- **`create_human(feet_on_ground=True)` kèm bảng macro làm khung xương lệch 0,82 m so với thân**: lưới được nâng lên, xương
  thì không. Mọi phép xoay quay quanh sai điểm - người lùn đi, tay chân bè ra, trông như lỗi trọng số. Dùng `False` rồi tự nâng.
- `bpy.ops.mpfb.bake_shapekeys` / `delete_helpers` không chạy ở chế độ ngầm. Thay bằng `shape_key_remove(all=True, apply_mix=True)`
  rồi áp các bộ sửa đổi MASK (hình trợ giúp biến mất theo).
- Đặt tư thế tay trong lúc các dải NLA còn bật thì hệ hoạt ảnh ghi đè ngay - tắt dải trước khi chụp ảnh xem thử.
- Hoạt ảnh cho theo trục THẾ GIỚI rồi đổi sang hệ của xương: `M^-1 . R . M` (M = ma trận nghỉ). Đừng đoán trục riêng của xương.
- Ảnh chất liệu gốc 2048-4096 điểm ảnh làm tệp 7,8 MB; thu về 1024 còn 1,8 MB.
- Bộ nạp `.glb` của three.js đọc ảnh nhúng bằng `fetch(blob:)` - CSP phải có `connect-src blob:` (đã thêm ở `public/_headers`).
- Video mẫu `20261011-dung-video-xa-nui-cam.mp4` là cảnh một trò chơi đô thị có bản quyền ("Project Long Quân"), KHÔNG phải cảnh
  quay xã: chỉ dùng làm gợi ý phong cách, không chép hình.
