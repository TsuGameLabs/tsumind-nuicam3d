# Dựng mô hình bằng Blender chạy ngầm

Mỗi mô hình là MỘT kịch bản Python; chạy lại lúc nào cũng ra đúng tệp `.glb` đó. Không ai phải mở Blender.

```bash
npm run mo-hinh        # dựng lại MỌI tệp THÔ trong tai-nguyen-goc/models/ rồi tự chạy npm run tai-nguyen (đợt 4) (5 cây, 4 nhà, 7 xe, 9 công trình, 3 cáp treo, 2 nhân vật; khoảng 5 phút)
~/tools/blender/blender.sh -b --python tools/blender/thot-not.py -- public/models /tmp/xem.png   # kèm ảnh xem thử
```

## Cài một lần (không cần sudo) - đã làm ở máy dev 13/10/2026

1. Blender 4.2 LTS bản Linux giải nén vào `~/tools/blender/` (kiểm sha256 với tệp `.sha256` cùng thư mục tải). Máy mới chưa có
   thì tải `blender-4.2.13-linux-x64.tar.xz` (~350 MB) từ máy chủ phát hành của Blender, giải nén THẲNG vào `~/tools/blender/`
   rồi viết `blender.sh` một dòng `exec "$HOME/tools/blender/blender" "$@"` (thêm `LD_LIBRARY_PATH` tới `libs/` nếu bước 2 cần).
   Đo 22/11/2026 (CT1m): bản 4.2.13 chạy ngầm ĐƯỢC NGAY trên máy dev, không thiếu thư viện nào - bước 2 chỉ cần khi báo thiếu `.so`.
   Mã băm: tệp `.sha256` của từng bản KHÔNG có (404), lấy ở tệp CHUNG của đợt phát hành
   `https://download.blender.org/release/Blender4.2/blender-4.2.13.sha256` rồi `sha256sum` bản vừa tải (22/11/2026:
   `ed0c872742d590b42fbe3b91286f60f6f18e0f69f6314fd47db9ff419c7ce2f6`, khớp - tải qua máy chủ gương vẫn kiểm bằng mã này).
2. Thư viện hệ thống còn thiếu (`libSM`, `libICE`, `libXi`...): `apt-get download <gói>` rồi `dpkg -x` vào `~/tools/blender/libs`;
   `~/tools/blender/blender.sh` đặt `LD_LIBRARY_PATH` rồi gọi Blender. Biến `BLENDER` đổi được đường dẫn.
3. MPFB2 (cho nhân vật): `blender.sh -b --command extension install-file -r user_default -e add-on-mpfb-v2.0.18.zip`.
4. Gói tài nguyên MakeHuman CC0 (280 MB): tải `makehuman_system_assets_cc0.zip` rồi
   `blender.sh -b --python-expr "import bpy; bpy.ops.mpfb.load_pack(filepath='<đường dẫn zip>')"`.

## Quy ước (`chung.py`)

- Mét, gốc ở chân mô hình, mặt trước hướng -Y của Blender. Vật tĩnh tô bằng MÀU THEO ĐỈNH, gộp thành một lưới - bản đồ vẽ
  hàng nghìn bản sao bằng `InstancedMesh` nên mỗi mô hình chỉ được là một lượt vẽ.
- Ngân sách: cây dưới 900 tam giác, nhà dưới 700, nhân vật khoảng 11 nghìn ĐANG HIỆN (thân 6 nghìn; mỗi kiểu tóc 1,3 nghìn; áo, quần
  1-1,5 nghìn mỗi thứ; giày 1,1 nghìn). Tệp nhân vật chứa sẵn mọi lựa chọn, bản đồ bật / tắt lưới theo tên - tên lưới là HỢP ĐỒNG
  với `src/loi/nhan-vat-that.ts`.
- Ảnh xem thử kết xuất bằng Cycles trên CPU (máy không có card đồ hoạ rời), mỗi ảnh 10-40 giây.

## Bẫy đã gặp

- ⚠️ **`HumanService.create_human(detailed_helpers=False)` làm KHUNG XƯƠNG KHÔNG KHỚP LƯỚI** (tìm ra 13/10/2026, gốc rễ của "tay
  cong"): cờ đó bỏ luôn các nhóm đỉnh `joint-*`, `add_builtin_rig` không còn mốc nào nên đặt khớp ở VỊ TRÍ MẶC ĐỊNH của một người
  1,67 m. Lưới người Việt thấp hơn ~12% mặc khung xương đó thì khớp vai nằm ngang tầm mắt, khuỷu lệch 15-20 cm - mọi phép xoay tay
  quay quanh sai điểm, áo rách ở vai. Phải để `True` (hình trợ giúp vẫn bị mặt nạ ẩn). Phép thử `dot-13-10.test.ts` đọc thẳng tệp
  `.glb` và so độ cao khớp với lưới để lỗi này không quay lại.
- Tay của mọi hoạt ảnh tính từ tư thế XUÔI SÁT THÂN (`xoay_tay`), không từ tư thế nghỉ chữ A của khung xương; cẳng tay tính trong hệ
  "tay xuôi" nên không phụ thuộc vung / nâng.
- Xe và công trình: mô hình tĩnh, hai lưới (`son` trắng để nhân màu + `khac`) cho xe, một lưới cho công trình; công trình có bệ
  móng chìm 3 m để đặt trên sườn dốc không hở chân. Mốc của xe (`yen`, `tay-trai`...) là nút rỗng - tên là HỢP ĐỒNG với
  `src/the-gioi/mo-hinh-xe.ts`.

- **Lớp màu của bmesh là kiểu BYTE = sRGB**: ghi giá trị đã đổi sang tuyến tính vào đó là đổi HAI lần khi xuất - cây đen thui, tường
  vàng thành cam. `mau()` trong `chung.py` giữ nguyên sRGB.
- **Mô hình thật cho MỌI cây trong tầm = 818 nghìn tam giác mỗi khung hình** (mức Vừa, ngân sách ~100 nghìn). Bản đồ chỉ đổi vài chục
  cây quanh người chơi sang mô hình thật (`dungCay` trong `src/the-gioi/cay.ts`), cây xa vẫn là hình khối ~40 tam giác.
- **Quần áo dựng từ lưới thân**: lọc mặt theo xương trội phải CHỈ xét nhóm đỉnh là xương - thân còn mang nhóm phụ của MPFB có trọng số 1,
  không lọc thì không mặt nào được nhận. Áo phải phồng hơn quần rõ rệt (0,034 so với 0,014 m), không thì hai lớp đan vào nhau ở hông.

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

## Đợt 2 ngày 13/10/2026 (Phase 4) - nhân vật

- `nhan-vat.py` dựng thêm: lưới riêng cho từng bộ (`ao-ba-ba`, `quan-rong`, `ao-dai` liền tà), phụ kiện quanh ĐẦU đo từ chính lưới (`non-la`,
  `mu-luoi-trai`, `mu-tai-beo`, `mu-bao-hiem`, `mu-kepi`, `khau-trang`, `khan-che-mat`), `ba-lo`, `may-anh`, `cskv-phu-hieu`, `cskv-bang-ten`,
  `long-may`, `long-mi`, ba kiểu tóc, mục tiêu hình khuôn mặt, bảy hoạt ảnh. Tên lưới + tên hoạt ảnh là HỢP ĐỒNG với
  `src/loi/nhan-vat-that.ts`; phép thử `dot-2-phase-4.test.ts` đọc thẳng `.glb` để soát. Đổi tên lưới thì đổi `PHIEN_BAN_NHAN_VAT`.
- **Ảnh thu nhỏ phải `im.pack()`**: không đóng gói thì lần kết xuất ảnh xem thử (Cycles) nạp lại ảnh gốc 2048 từ đĩa và tệp xuất nặng gấp đôi.
- Ảnh xem thử của nhân vật: `<tên>.png` (đang bước), `-truoc`, `-ngang`, `-sau`, `-mat` (cận mặt), `-cu-chi` (các hoạt ảnh mới).
- Mũ lấy kích thước lớn hơn giữa đầu và MỌI kiểu tóc (`MU_RX`, `MU_RY`, `MU_ZD`) nên trùm được tóc; khẩu trang / khăn che mặt chép chính các
  mặt của khuôn mặt rồi đẩy phồng (ôm khít mọi khuôn mặt).

## Đợt 4 (16/10/2026, đợt R) - pipeline tài nguyên + quy ước xuất

- Blender ghi bản THÔ vào `tai-nguyen-goc/models/` (không phát hành). `npm run tai-nguyen` (`tools/tai-nguyen/dung.mjs`) sinh
  `public/models/<id>.<hash8>.glb` + `manifest.json`: dedup, prune (GIỮ nút lá - mốc xe), resample hoạt ảnh, lượng tử hoá, Meshopt.
  Mã nạp qua `src/tai-nguyen/quan-ly.ts` theo MÃ (`lay('xe-may')`), không bao giờ ghi cứng đường dẫn tệp.
- **KTX2 TẮT**: bộ giải mã Basis cần eval, CSP chặn, trang treo trên production (16/10). Ảnh giữ WebP. `TN_KTX2=1` chỉ để thử.
- Quy ước: mét, Y lên trong glTF (Blender Z lên, bộ xuất tự đổi), ÁP transform trước khi xuất, tên nút / lưới ASCII không dấu, không
  khoảng trắng (tên là HỢP ĐỒNG với mã); mô hình lặp nhiều (cây, nhà) là MỘT lưới màu theo đỉnh (một lượt vẽ, InstancedMesh);
  công trình / nhân vật quan trọng nên có `_LOD0` / `_LOD1` khi thêm mới.
- Lấy hình học từ tệp đã nén phải qua `hinhTheGioi()` (đổi thuộc tính lượng tử hoá về Float32 trước `applyMatrix4` - không thì toạ độ
  rác, Rapier bẫy "unreachable").
- Trước khi phát hành: `npm run kiem-tra-phat-hanh` (type-check + test + build + `tools/kiem-tra/ngan-sach.mjs`: .glb <= 5 MB, tổng
  mô hình gzip <= 2,5 MB, gói khởi động gzip <= 300 kB, không .map, CSP không `'unsafe-eval'`, ảnh <= 2048 px).

## Đợt CT1m (22/11/2026) - cáp treo Núi Cấm

- `cap-treo.py` dựng ba mô hình theo ba video tham khảo (số đo ở `docs/tham-khao/CAP_TREO.md`): `cap-treo-cabin` (cabin gondola
  POMA, lưới `son` TRẮNG + `khac`, mốc `kep` / `san` / `cua-trai` / `cua-phai`), `cap-treo-tru` (trụ ống thuôn 20 m, hai cụm 8
  puly, mốc `tua-trai` / `tua-phai`), `cap-treo-ga` (nhà ga 26 x 15 m, mốc `truc-cap` / `san-len`).
- Mốc PHẢI khớp hằng số của `src/loi/cap-treo.ts` (`CAO_TRU` 20 m, `CAO_GA` 7 m, `LECH_CAP` 2,6 m) và sàn ga đặt đúng cao độ
  sàn cabin (`CAO_GA` - 3,90 m) để khách bước NGANG vào cabin - vitest `ct1m-cap-treo` canh cả ba điều này.
- Dựng riêng một mô hình: `CHI_CT=cabin ~/tools/blender/blender.sh -b --python tools/blender/cap-treo.py -- tai-nguyen-goc/models /tmp/xem`.
- Nẹp cửa / đệm va phải đặt theo mặt thân (`x_vong`): thân cabin là ống siêu e-lip nên đặt x = nửa bề rộng thì nẹp LÒI hẳn ra
  ngoài ở hai mép cửa (thấy ở ảnh xem thử lượt đầu).

## Đợt CT2m (23/11/2026) - công viên nước Thanh Long

- `cong-vien-nuoc.py` dựng MƯỜI mô hình theo hai video tham khảo (số đo ở `docs/tham-khao/CONG_VIEN_NUOC.md` mục 2 và 5):
  `cvn-thap-truot` (tháp thép 18 m, mái nón đỏ viền vàng, mốc `san` / `san-giua` / `dinh`), ba loại máng `cvn-mang-xoan`
  (ống KÍN xoắn, hai lưới sơn TRẮNG `son-a` / `son-b` để nhân hai màu xen kẽ), `cvn-mang-thang` (bốn làn phao đôi, màu cố
  định theo video), `cvn-mang-roi` (máng hở dốc, lưới `son`), rồi `cvn-nui-da`, `cvn-nha-choi`, `cvn-tuong-cot-da`,
  `cvn-du`, `cvn-ghe`, `cvn-phao`.
- HỢP ĐỒNG MỐC để CT2b ghép không phải đo tay: `vao` / `ra` của máng là LÒNG máng (chỗ người trượt chạm), `vao` của máng
  xoắn = mốc `san` của tháp, `vao` của máng rơi = `san-giua`, `ra` của CẢ BA máng = mặt nước bể đón (`CAO_BE + LE_NUOC`).
  Mỗi mô hình còn phải lọt ô mà bố cục CT2a chừa trong `src/loi/cong-vien-nuoc.ts` (`chan-thap-truot`, `nui-da`,
  `be-tre-em`) - vitest `ct2m-cong-vien-nuoc` canh cả hai điều này.
- Dựng riêng vài mô hình đang sửa: `CHI_CVN=nui-da,thap-truot ~/tools/blender/blender.sh -b --python tools/blender/cong-vien-nuoc.py -- tai-nguyen-goc/models /tmp/xem`.
- Bẫy gặp lại ở đợt này: khối đá phủ lên khối đá mà mặt trên TRÙNG đúng cao độ thì ảnh kết xuất ra vệt ĐEN (z-fighting) -
  cho lệch vài centimét; vành miệng ống phải dựng theo TRỤC ỐNG (lấy hai điểm cuối của đường), đặt theo trục đứng thì vành
  nằm ngang chổng ra ngoài.
