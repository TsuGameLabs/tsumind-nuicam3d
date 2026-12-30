# Hướng dẫn tài nguyên mô hình 3D - trò chơi xã Núi Cấm (`<gốc trò chơi>/tham-quan` + `<gốc studio>/studio` - `src/loi/ten-mien.ts`)

> Viết 20/10/2026 từ mã và tệp THẬT của repo (số tam giác, tên lưới, mốc, hoạt ảnh đọc thẳng từ từng `.glb` bằng glTF-Transform).
> Mục đích: để người dùng dựng / mua / đặt làm bộ mô hình đẹp, chuyên nghiệp thay cho các mô hình cơ bản hiện có, mà KHÔNG làm vỡ trò chơi.
> Đọc theo thứ tự: mục 1 (hai đường thay mô hình) -> mục 3 (định dạng) -> mục 4 (ngân sách) -> mục 5 (hợp đồng tên theo loại) -> mục 8 (kiểm kê).

---

## 1. Hai đường đưa mô hình vào trò chơi

| | **A. Thay mô hình DỰNG SẴN** (nhân vật, xe, nhà, cây, công trình) | **B. Thêm mô hình MỚI qua studio** (thư viện tài nguyên) |
|---|---|---|
| Dùng khi | Muốn mọi xe máy / mọi nhà phố / nhân vật chính... đẹp hơn ở KHẮP bản đồ | Muốn đặt thêm vật thể riêng (cổng ấp, tượng đài, ghế đá, xe bồn...) vào một chỗ cụ thể |
| Ai làm | Người có quyền vào repo (agent / lập trình viên) | Người có vai trò Biên tập trong studio - không cần repo |
| Tệp vào | `tai-nguyen-goc/models/<mã>.glb` (bản THÔ, đúng tên mã ở mục 8) | Nút **Mô hình -> Nhập** ở World Editor: `.glb`, `.gltf` (+ `.bin` + ảnh), `.fbx`, `.obj` (+ `.mtl` + ảnh), `.dae`, `.3dm` |
| Xử lý | `npm run tai-nguyen` -> `public/models/<mã>.<hash8>.glb` + `manifest.json`, rồi `npm run kiem-tra-phat-hanh` + phát hành | Trình duyệt tự chuẩn hóa + tạo 3 mức LOD + nén Meshopt, lưu R2, mã `tn-xxxxxxxxxxxx`; đặt lên bản đồ rồi **Xuất bản** |
| Điều kiện | GIỮ ĐÚNG hợp đồng tên (lưới, mốc, xương, hoạt ảnh - mục 5) | Một vật tĩnh; không xương / hoạt ảnh (bị bỏ khi nhập) |
| Sai thì | Phép thử đọc thẳng `.glb` báo lỗi (`dot-2-phase-4.test.ts`, `dot-13-10.test.ts`...) - không phát hành được | Báo cáo nhập cảnh báo (quá tam giác, quá lớn, đơn vị lạ) - không vỡ trò chơi |

Mã trò chơi KHÔNG BAO GIỜ ghi đường dẫn tệp: luôn gọi theo MÃ (`lay('xe-may')`, `src/tai-nguyen/quan-ly.ts`). Thay tệp cùng mã là đủ, không
phải sửa mã - miễn giữ hợp đồng.

---

## 2. Đường ống hiện có (repo)

```
tools/blender/*.py  (Blender 4.2 chạy ngầm - mỗi mô hình là một kịch bản, chạy lại ra đúng tệp)
     │  npm run mo-hinh      (xem tools/blender/README.md: cài Blender, MPFB2 + gói MakeHuman CC0 cho nhân vật)
     ▼
tai-nguyen-goc/models/<mã>.glb          BẢN THÔ - có trong git, KHÔNG phát hành (ĐÂY là chỗ thả mô hình mới của bạn)
     │  npm run tai-nguyen   (tools/tai-nguyen/dung.mjs): dedup, prune (GIỮ nút lá rỗng = mốc xe), resample hoạt ảnh,
     │                       lượng tử hóa KHR_mesh_quantization, nén hình học EXT_meshopt_compression, ảnh giữ WebP
     ▼
public/models/<mã>.<hash8>.glb + public/models/manifest.json    (tên có HASH -> bộ đệm vĩnh viễn; manifest hỏi lại mỗi lần)
     │  src/tai-nguyen/quan-ly.ts: MỘT GLTFLoader + MeshoptDecoder, hàng đợi ưu tiên, thử lại, gộp yêu cầu trùng, đếm tham chiếu
     ▼
Trò chơi (tham-quan) + World Editor (studio) cùng nạp theo mã
```

- Bản xem thử: `~/tools/blender/blender.sh -b --python tools/blender/<tệp>.py -- public/models /tmp/xem.png` (Cycles CPU, 10-40 giây / ảnh).
- Ngoài Blender (Maya, 3ds Max, Cinema 4D, SketchUp, Rhino, Unreal / Unity xuất ra): xuất **glTF 2.0 nhị phân (.glb)** rồi thả vào
  `tai-nguyen-goc/models/<mã>.glb` - pipeline không quan tâm phần mềm gốc, chỉ quan tâm tệp đúng quy ước mục 3-5.
- Kiểm toán số liệu gốc (bộ nhớ, rò rỉ, bảng tệp): `docs/kiem-toan-tai-nguyen.md`.

---

## 3. Định dạng tệp

### 3.1 Định dạng ĐÍCH (cái trò chơi chạy): glTF 2.0 nhị phân `.glb`

| Thành phần | Dùng được | Ghi chú |
|---|---|---|
| Hình học | Tam giác có chỉ mục; `POSITION`, `NORMAL`, `TEXCOORD_0`, `COLOR_0` | Pipeline tự lượng tử hóa + Meshopt. Không dùng `TEXCOORD_1` (lightmap) - chưa có chỗ đọc |
| Vật liệu | `pbrMetallicRoughness` (baseColor, metallicRoughness, normal, occlusion, emissive) | Bộ nạp three.js đọc thành `MeshStandardMaterial`; vật lặp nhiều (cây, nhà) nên MÀU THEO ĐỈNH, không ảnh (mục 4) |
| Ảnh | **WebP** (`EXT_texture_webp`) hoặc PNG / JPEG, cạnh lũy thừa 2, **<= 2048 px** (khuyên 1024) | ⚠️ **KTX2 / Basis TẮT**: bộ giải mã cần `eval`, CSP chặn -> production treo 10 phút (16/10). Đừng giao KTX2 |
| Khung xương | `skins` (một skin), tối đa 4 trọng số / đỉnh | Chỉ nhân vật (mục 5.1) |
| Hoạt ảnh | Hoạt ảnh xương (TRS); khóa hình (morph targets) | Tên hoạt ảnh / khóa hình là hợp đồng |
| Mốc | Nút rỗng (Empty) có TÊN | Xe (`yen`, `tay-trai`...) - `prune` của pipeline đã cấu hình GIỮ nút lá |
| KHÔNG dùng | Draco (`KHR_draco_mesh_compression` - chưa nạp bộ giải mã), KTX2, camera / đèn trong tệp, `KHR_materials_*` nâng cao (transmission, volume, sheen...), nhiều cảnh | Có thể vẫn hiện nhưng không được kiểm, dễ lệch trên máy yếu |

### 3.2 Định dạng NGUỒN studio nhận (đường B - tự chuyển thành `.glb`)

| Định dạng | Kèm theo | Ghi chú thật từ bộ nhập (`src/studio/nhap-mo-hinh.ts`) |
|---|---|---|
| `.glb` | - | Tốt nhất, giữ vật liệu PBR |
| `.gltf` | `.bin` + ảnh (chọn CÙNG LÚC) | Bộ nhập ánh xạ đường dẫn theo TÊN tệp |
| `.fbx` | ảnh | Đơn vị thường là cm - bộ nhập tự đoán (cạnh > 400 -> cm, > 4000 -> mm) hoặc chọn tay |
| `.obj` | `.mtl` + ảnh | Không có màu theo đỉnh, không phân cấp |
| `.dae` (Collada) | ảnh | Đường xuất của SketchUp |
| `.3dm` (Rhino) | - | Chỉ đọc LƯỚI HIỂN THỊ đã lưu (mở Rhino chế độ Shaded rồi lưu); NURBS thuần không đọc |
| KHÔNG nhận | `.blend`, `.max`, `.skp`, `.c4d`, `.usdz`, `.stl`, `.ply`, `.ifc` | Mở bằng phần mềm gốc / Blender rồi xuất `.glb` |

Bộ nhập chuẩn hóa: đổi đơn vị về mét, Z-lên -> Y-lên (nếu chọn), gốc về ĐÁY GIỮA, tính lại pháp tuyến khi thiếu, ảnh thu về <= 1024 px,
vật liệu về `MeshStandardMaterial`, 3 mức LOD (100% / 40% / 12% tam giác bằng MeshoptSimplifier) đặt trong ba nút con `lod0`, `lod1`, `lod2`.
Giới hạn (`GIOI_HAN_NHAP` trong `src/loi/thu-vien.ts`): **từ chối > 150.000 tam giác hoặc > 8 MB**, cảnh báo > 30.000 tam giác.

---

## 4. Quy ước + ngân sách (đo trên điện thoại yếu - mỗi kB, mỗi tam giác đều tốn)

### 4.1 Quy ước chung (mọi mô hình)
1. **Mét**, glTF **Y lên** (Blender Z lên - bộ xuất tự đổi), **ÁP transform** (Apply All) trước khi xuất, tỉ lệ 1.
2. **Gốc ở CHÂN mô hình** (mặt đất, giữa đáy). Công trình: có **bệ móng chìm 3 m** dưới mặt đất để đặt trên sườn dốc không hở chân.
3. **Hướng**: mặt trước hướng **-Y của Blender** (glTF: xe đầu hướng +Z - mã tự quay nửa vòng; xem mục 5.2).
4. **Tên nút / lưới / hoạt ảnh**: ASCII KHÔNG DẤU, chữ thường, gạch nối `-`, không khoảng trắng. Tên là HỢP ĐỒNG với mã.
5. **Màu**: lớp màu theo đỉnh của Blender kiểu BYTE là **sRGB** - ghi thẳng sRGB, đừng đổi sang tuyến tính (cây đen thui, tường vàng thành cam).
6. Mô hình lặp NHIỀU (cây, nhà dân, cọc, hàng rào): **MỘT lưới, MÀU THEO ĐỈNH, không ảnh** -> một lượt vẽ, trò chơi vẽ hàng nghìn bản sao bằng `InstancedMesh`.
7. Công trình / nhân vật quan trọng thêm mới nên có `_LOD0` / `_LOD1` (hoặc để studio tự tạo khi đi đường B).
8. Không nhúng camera, đèn, nhiều cảnh; không vật liệu trùng lặp (pipeline có dedup nhưng đừng dựa vào).

### 4.2 Ngân sách (cổng `tools/kiem-tra/ngan-sach.mjs` CHẶN phát hành nếu vượt)

| Mục | Trần | Hiện tại |
|---|---|---|
| Một tệp `.glb` phát hành | **5 MB** | lớn nhất 2,04 MB (`nhan-vat-nu`) |
| Tổng mọi mô hình (gzip) | **2,5 MB** | 1,85 MB -> còn ~0,65 MB cho TOÀN BỘ nâng cấp - phải tối ưu |
| Cạnh ảnh rời | **2048 px** | ảnh trong nhân vật tối đa 512 px |
| Gói JS khởi động | 300 kB gzip | 155 kB (không liên quan mô hình, nhưng đừng nhúng mô hình vào mã) |

### 4.3 Ngân sách tam giác đề xuất (khung hình mức "Vừa" ~100.000 tam giác cho CẢ cảnh)

| Loại | Hiện tại | Đề xuất bản đẹp | Vì sao |
|---|---|---|---|
| Cây (`xoai`, `dua`, `tre`, `thot-not`, `cay-rung`) | 460-830 | **<= 900** (LOD1 <= 300) | Vài chục cây quanh người chơi dùng mô hình thật, cây xa là hình khối ~40 tam giác |
| Nhà dân (`nha-cap-4`, `nha-ton`, `quan`, `nha-pho*`) | 105-1.030 | **<= 1.500** | Khu dân cư rải hàng trăm bản sao |
| Xe hai bánh | 520-1.290 | **<= 3.000** | Nhiều xe tự động chạy cùng lúc |
| Xe bốn bánh / máy công trình | 200-2.720 | **<= 6.000** | |
| Công trình (`tru-so`, `truong-hoc`...) | 240-5.920 | **<= 15.000** (+ LOD1 <= 4.000) | Mỗi loại vài bản trên bản đồ |
| Nhân vật | ~44.000 cả tệp, ~11.000 ĐANG HIỆN | **<= 15.000 đang hiện**, tệp <= 4 MB thô | Tệp chứa MỌI lựa chọn trang phục, bật / tắt theo tên lưới |

Ảnh: 1024 px cho vật lớn, 512 cho vật nhỏ / phụ kiện, 256 cho chi tiết; dùng atlas (gộp ảnh) để một mô hình là một vật liệu khi có thể.
Bài học: ảnh gốc 2048-4096 px làm tệp nhân vật 7,8 MB; thu về 1024 còn 1,8 MB.

---

## 5. Hợp đồng theo loại mô hình (đừng phá - phép thử sẽ chặn)

### 5.1 Nhân vật - `nhan-vat-nam`, `nhan-vat-nu` (`tools/blender/nhan-vat.py`, mã đọc: `src/the-gioi/mo-hinh.ts`, `src/loi/nhan-vat-that.ts`)
- **Một tệp chứa MỌI lựa chọn**: thân, tóc, quần áo, giày, mũ, phụ kiện là các LƯỚI riêng; trò chơi bật / tắt theo TÊN. Tên lưới đang có:
  `base` (+ các `base.00N` của thân MPFB), tóc `afro01 bob01 bob02 braid01 long01 ponytail01 short01-04`, `eyebrow001/006`, `eyelashes01`,
  trang phục `xa-rong khan-krama de-dep de-guoc shoes02 low-poly`, mũ `non-la non-coi mu-luoi-trai mu-tai-beo mu-bao-hiem mu-kepi`,
  phụ kiện `ba-lo may-anh hoa cskv-phu-hieu cskv-bang-ten` (danh sách chính xác: mục 8.2).
- **Khung xương 53 xương** kiểu MPFB / MakeHuman "game engine" (`head`, `index_03_l`...): mã tìm xương theo TÊN (IK tay, đầu đội mũ).
  ⚠️ Khớp xương PHẢI khớp lưới (bẫy "tay cong" - `README.md` của blender; `dot-13-10.test.ts` đo độ cao khớp so với lưới).
- **39 hoạt ảnh** (tên là hợp đồng): `dung di chay voi gai-dau giat-minh vay-tay nhin-quanh noi-chuyen boi ngoi chay-bo chup-anh nghiem chao
  leo-rao tho-doc bay truon nhay vuot treo-du ngam-sao vo nhay-mua nhay-day the-duc yoga thien ke-chuyen bat-ngo cuoi-lon vay-xa lau-mo-hoi
  bo nam lan ngam-sao-vao thien-vao`. Vòng lặp (`dung`, `di`, `chay`...) phải khép kín; tay tính từ tư thế XUÔI SÁT THÂN.
- **Khóa hình** (67 nam / 83 nữ): khuôn mặt `mat-<kênh>+` / `mat-<kênh>-`, biểu cảm `bc-<tên>` (`src/the-gioi/mo-hinh.ts` `trongSoKhoa`).
- Đổi tên lưới / hoạt ảnh -> PHẢI đổi `PHIEN_BAN_NHAN_VAT` trong `src/the-gioi/mo-hinh.ts` (bộ đệm ngoại tuyến trả tệp cũ) + sửa
  `src/loi/nhan-vat-that.ts` + phép thử `dot-2-phase-4.test.ts`. Nhân vật mới hoàn toàn (Character Creator, VRoid, Mixamo...) = việc lập
  trình, không chỉ thay tệp: cần ánh xạ lại tên xương + hoạt ảnh. Mixamo: tên xương `mixamorig:*` khác MPFB.
- Gốc ở giữa hai bàn chân, cao ~1,55-1,65 m (người Việt), mặt hướng -Y Blender.

### 5.2 Phương tiện - 13 loại (`tools/blender/xe.py`, mã đọc: `src/the-gioi/mo-hinh-xe.ts`, kích thước: `src/loi/phuong-tien.ts`)
- Lưới `son` = phần SƠN, màu theo đỉnh **TRẮNG** (mã nhân màu sơn riêng từng bản sao - bảng `MAU_SON`); lưới `khac` = lốp, yên, kính,
  đèn... màu cố định. Hậu tố `.001` của Blender được chấp nhận.
- Bánh quay: lưới riêng `banh-truoc-N` / `banh-sau-N` (N tùy ý), GỐC của lưới ở TÂM bánh, trục bánh = trục X. Ô tô có `vo-lang` + mốc
  `vo-lang-tam`, `vo-lang-truc` (trục xoay vô lăng).
- **Mốc (nút rỗng)** - vị trí người chơi ngồi / nắm: `yen` (BẮT BUỘC), `tay-trai`, `tay-phai`, `chan-trai`, `chan-phai`, `ban-dap` (xe đạp).
  Danh sách: `TEN_MOC` trong `mo-hinh-xe.ts`. Xe có mui: trần trong cabin được đo để camera không xuyên trần.
- Đầu xe hướng +Z trong glTF (mã quay nửa vòng thành -Z); gốc ở mặt đất giữa xe.
- Kích thước PHẢI khớp `KICH_XE` / `KICH_XE_TD` (va chạm, chỗ đỗ, làn đường dùng số này) - mục 8.1 cột "Khung". Đổi kích thước = sửa số đó.

### 5.3 Công trình - 9 mẫu (`tools/blender/cong-trinh.py`, mã: `src/the-gioi/cong-trinh.ts`, `src/loi/cong-trinh.ts`)
- Mỗi BỘ PHẬN là một lưới tên `<mẫu>|<bộ-phận>` (vd `tru-so|nha-chinh`, `tru-so|hang-rao`, `chua|lu-huong`); mã đọc bằng `napPhan()`,
  dùng hình học bộ phận cho va chạm (Rapier) - bộ phận nền / tường / hàng rào phải KÍN, không lưới hở.
- Khung đặt (`KICH` trong `src/loi/cong-trinh.ts`): `tru-so` 40x32 m, `van-phong-ap` 18x16, `cong-an` 30x26, `tram-y-te` 28x22,
  `truong-hoc` 52x40, `cho` 40x30, `chua-khmer` 36x44, `chua` 34x42, `cong-chao` 24x6. Mặt tiền hướng -Y Blender (mã xoay ra đường gần nhất).
- Bệ móng chìm 3 m; `tru-so` có nội thất 2 tầng + cầu thang (người chơi đi vào được) - giữ bộ phận `cau-thang`, `noi-that-tang-*`.

### 5.4 Nhà dân + cây (một lưới, màu theo đỉnh)
- `nha-cap-4`, `nha-ton`, `quan`, `nha-pho`, `nha-pho-ghe`: một lưới tên = mã. Rải trong vùng khu dân cư (`src/the-gioi/vung.ts`) - xoay
  ngẫu nhiên tất định; giữ dấu chân gần bản hiện có (đo bản thô bằng `gltf-transform inspect`) để không đè đường / nhà bên cạnh.
- Cây `xoai`, `dua`, `tre`, `thot-not`, `cay-rung`: một lưới tên = mã; có bản hình khối dự phòng trong `src/the-gioi/cay.ts` (`ghep(...)`).
  Lá nên là khối hình (không ảnh alpha): alpha-test trên điện thoại yếu đắt và nhấp nháy.

### 5.5 Mô hình người dùng nhập (đường B)
- Một vật TĨNH; studio tự tạo `lod0/lod1/lod2`. Tên / nhóm / thẻ / tỉ lệ sửa ở thư viện; "xóa" = ẩn (bản đã đặt vẫn nạp được).
- Nhóm: `nha, cong-trinh, thuc-vat, hang-rao, phuong-tien, nguoi, bien-bao, den, tien-ich, tuy-chinh` (`NHOM_TN`).
- Không thay được mô hình DỰNG SẴN (xe tự động vẫn dùng `xe-may` của repo) - thay dựng sẵn là đường A.

---

## 6. Quy trình làm một mô hình đẹp (đề xuất)

1. **Tham chiếu**: ảnh thật của xã (nhà ống mái tôn, chùa Khmer, xe máy Honda Wave / Vision, thốt nốt, xoài...). Video mẫu
   `20261011-dung-video-xa-nui-cam.mp4` là trò chơi có bản quyền - chỉ tham khảo phong cách, KHÔNG chép hình.
2. **Dựng cao (high-poly) -> giảm (retopo / decimate)** về ngân sách mục 4.3; nướng (bake) chi tiết sang normal map 512-1024 nếu dùng ảnh.
3. **UV + ảnh**: một atlas / mô hình; WebP chất lượng 80-90; hoặc màu theo đỉnh cho vật lặp nhiều.
4. **Đặt tên** đúng hợp đồng mục 5, đặt gốc + hướng, Apply transform.
5. **Xuất glTF 2.0 Binary** (Blender: Format glTF Binary, +Y Up, Apply Modifiers, chọn "Vertex Color" nếu dùng, KHÔNG chọn Draco).
6. Kiểm nhanh ở <https://gltf.report> hoặc `npx @gltf-transform/cli inspect <tệp>.glb` (số tam giác, ảnh, tên lưới / nút / hoạt ảnh).
7. Đường A: thả vào `tai-nguyen-goc/models/<mã>.glb` -> `npm run tai-nguyen` -> `npm run kiem-tra-phat-hanh` -> thử trình duyệt -> phát hành.
   Đường B: World Editor -> Mô hình -> Nhập -> xem báo cáo -> đặt -> Xuất bản.

**Nguồn mô hình có giấy phép dùng được** (ghi công vào `LICENSES.md`): CC0 - Poly Haven, Kenney, Quaternius, ambientCG (vật liệu), MakeHuman
(nhân vật); CC-BY - Sketchfab (kiểm từng tệp, KHÔNG dùng "NoDerivatives" / "NonCommercial"). Mô hình đặt làm: hợp đồng nên ghi rõ chuyển
giao quyền + giao kèm tệp nguồn (`.blend` / `.max`).

---

## 7. Trang nào dùng mô hình nào

| Trang | Nạp | Ghi chú |
|---|---|---|
| `<gốc trò chơi>/tham-quan` (trò chơi) | Mọi mô hình dựng sẵn + mô hình người dùng đã xuất bản (`/api/tai-nguyen` -> `/api/tep/mo-hinh/<sha256>.glb` từ R2) | Bộ đệm ngoại tuyến (`public/sw.js`): `.glb` có hash -> vĩnh viễn; `manifest.json` hỏi mạng trước |
| `<gốc studio>/studio` (World Editor) | Như trò chơi + bản ẩn của thư viện | Ảnh xem trước thư viện chụp từ chính `.glb` (`chupMau`) |
| `<gốc trò chơi>/nhung`, `<gốc studio>/ranh-gioi.html` | KHÔNG nạp mô hình (chỉ địa hình + ranh ấp) | Giữ gói nhúng nhẹ |

---

## 8. KIỂM KÊ - mọi tệp mô hình 3D đang có (20/10/2026)

Thư mục gốc: `~/projects/TsuGameLabs/tsumind-nuicam3d`. Mỗi mã có HAI tệp: **thô** (sửa / thay ở đây) và **phát hành** (sinh tự động - đừng sửa tay).
Ngoài các tệp dưới đây repo KHÔNG có `.fbx / .obj / .blend / .dae / .gltf` nào (mô hình dựng bằng kịch bản Python ở `tools/blender/`),
trừ tệp mẫu thử bộ nhập `tools/thu/mau/khoi-1m.3dm` (khối 1 m, 7,8 KB). Mô hình người dùng nhập qua studio nằm ở R2 (`ban-do-3d-tep`,
khóa `mo-hinh/<sha256>.glb`) - xem danh sách ở World Editor -> Mô hình -> Thư viện.

### 8.1 Bảng tổng

| Mã | Loại | Tam giác | Thô (KB) | Phát hành (KB) | Kịch bản dựng | Khung / kích thước | Lưới / mốc chính |
|---|---|---:|---:|---:|---|---|---|
| `nhan-vat-nam` | Nhân vật | 44.037 | 4.310,9 | 2.034,4 | `nhan-vat.py` | người cao ~1,6 m | 44 lưới, 53 xương, 39 hoạt ảnh, 67 khóa hình, 4 ảnh WebP <= 512 |
| `nhan-vat-nu` | Nhân vật | 43.744 | 4.422,5 | 2.086,5 | `nhan-vat.py` | người cao ~1,55 m | 44 lưới, 53 xương, 39 hoạt ảnh, 83 khóa hình |
| `xe-dap` | Xe 2 bánh | 544 | 44,4 | 13,2 | `xe.py` | 0,6 x 1,8 m | son, khac, banh x2; yen, tay-trai/phai, ban-dap, chan-trai/phai |
| `xe-dap-dien` | Xe 2 bánh | 520 | 43,0 | 13,0 | `xe.py` | 0,6 x 1,6 | son, khac, banh x2; yen, tay, chan |
| `xe-may` | Xe 2 bánh | 600 | 49,5 | 14,2 | `xe.py` | 0,7 x 1,9 | son, khac, banh x2; yen, tay, chan |
| `xe-may-dien` | Xe 2 bánh | 1.288 | 66,6 | 17,3 | `xe.py` | 0,7 x 1,7 | son, khac, banh x2; yen, tay, chan |
| `o-to` | Ô tô | 2.718 | 162,4 | 37,1 | `xe.py` | 1,8 x 4,5 | son, khac, banh x4, vo-lang; yen, tay, chan, vo-lang-tam/truc |
| `xe-dien` | Xe điện du lịch | 1.282 | 103,4 | 29,0 | `xe.py` | 1,5 x 4,4 | như ô tô |
| `xe-khach` | Xe khách | 1.814 | 144,1 | 33,4 | `xe.py` | 2,0 x 6,0 | như ô tô |
| `xe-tai` | Xe tải (tự động) | 980 | 78,8 | 22,4 | `xe.py` | 1,95 x 5,6 | son, khac, banh x4; yen |
| `xe-ben` | Xe ben | 1.348 | 108,2 | 28,7 | `xe.py` | 2,35 x 6,8 | son, khac, banh x6; yen |
| `may-cay` | Máy cày | 920 | 70,7 | 21,5 | `xe.py` | 1,5 x 3,8 | son, khac, banh x4; yen |
| `may-ui` | Máy ủi | 206 | 17,7 | 6,6 | `xe.py` | 3,0 x 4,7 | son, khac; yen (chưa có bánh / xích) |
| `may-xuc` | Máy xúc | 204 | 17,7 | 6,6 | `xe.py` | 2,7 x 6,4 | son, khac; yen (chưa có cần xúc chuyển động) |
| `can-cau` | Xe cần cẩu | 1.388 | 110,8 | 29,6 | `xe.py` | 2,4 x 7,4 | son, khac, banh x6; yen |
| `tru-so` | Công trình | 5.918 | 468,0 | 97,2 | `cong-trinh.py` | 40 x 32 | 21 bộ phận: nen, nha-chinh, cau-thang, noi-that-tang-1/2, cua-so, mai-chinh, sanh, huy-hieu, nha-phu-trai/phai, hang-rao... |
| `truong-hoc` | Công trình | 1.910 | 159,4 | 44,1 | `cong-trinh.py` | 52 x 40 | 14 bộ phận: day-lop-hoc, nha-hieu-bo, san-truong, cot-co, bien-cong, cay-1..4... |
| `tram-y-te` | Công trình | 814 | 72,4 | 24,5 | `cong-trinh.py` | 28 x 22 | 9 bộ phận: nha-chinh, chu-thap, nha-xe... |
| `cong-an` | Công trình | 1.196 | 102,8 | 32,5 | `cong-trinh.py` | 30 x 26 | 12 bộ phận: nha-chinh, huy-hieu, chot-gac, cot-co, bai-xe... |
| `van-phong-ap` | Công trình | 628 | 56,0 | 20,2 | `cong-trinh.py` | 18 x 16 | 8 bộ phận: nha-chinh, bien, cot-co... |
| `cho` | Công trình | 1.228 | 98,3 | 23,4 | `cong-trinh.py` | 40 x 30 | 5 bộ phận: nha-long, sap-hang, quan-ngoai-troi, cong-cho |
| `chua` | Công trình | 1.324 | 118,6 | 37,5 | `cong-trinh.py` | 34 x 42 | 13 bộ phận: chanh-dien, mai-chanh-dien, cong-tam-quan, lu-huong... |
| `chua-khmer` | Công trình | 1.482 | 126,1 | 35,4 | `cong-trinh.py` | 36 x 44 | 11 bộ phận: nen-chanh-dien, chanh-dien, mai-chanh-dien, cong-thap... |
| `cong-chao` | Công trình | 240 | 24,2 | 10,0 | `cong-trinh.py` | 24 x 6 | tru-trai, tru-phai, xa-ngang, cay-1/2 |
| `nha-cap-4` | Nhà dân | 186 | 15,3 | 4,6 | `nha.py` | (đo bằng `gltf-transform inspect`) | 1 lưới |
| `nha-ton` | Nhà dân | 105 | 8,8 | 3,6 | `nha.py` | (đo bằng `gltf-transform inspect`) | 1 lưới |
| `quan` | Quán | 234 | 18,9 | 5,0 | `nha.py` | (đo bằng `gltf-transform inspect`) | 1 lưới |
| `nha-pho` | Nhà phố | 984 | 75,8 | 15,4 | `nha-pho.py` | (đo bằng `gltf-transform inspect`) | 1 lưới |
| `nha-pho-ghe` | Nhà phố có ghế | 1.032 | 79,5 | 15,9 | `nha-pho.py` | (đo bằng `gltf-transform inspect`) | 1 lưới |
| `xoai` | Cây | 722 | 74,3 | 20,7 | `tao-cay.py` (T1) | | 1 lưới |
| `dua` | Cây | 630 | 32,1 | 10,0 | `tao-cay.py` (T1) | | 1 lưới |
| `tre` | Cây | 784 | 60,3 | 17,4 | `tao-cay.py` (T1) | | 1 lưới |
| `thot-not` | Cây | 542 | 52,0 | 13,5 | `thot-not.py` | | 1 lưới |
| `cay-rung` | Cây | 802 | 79,0 | 21,1 | `tao-cay.py` (T1) | | 1 lưới |

Ngoài nhân vật, MỌI mô hình hiện là màu theo đỉnh, không ảnh, không chi tiết vật liệu -> đây là chỗ nâng cấp nhiều nhất (ảnh PBR / atlas
cho công trình, xe; hình dáng chi tiết hơn trong ngân sách mục 4.3).

### 8.2 Tên lưới đầy đủ của nhân vật (hợp đồng)
`afro01, ba-lo, base, base.001 ... base.015, bob01, bob02, braid01, cskv-bang-ten, cskv-phu-hieu, de-dep, de-guoc, eyebrow006 (nam) /
eyebrow001 (nữ), eyelashes01, hoa, khan-krama, long01, low-poly, may-anh, mu-bao-hiem, mu-kepi, mu-luoi-trai, mu-tai-beo, non-coi,
non-la, ponytail01, shoes02, short02, short03 (nam) / short01 (nữ), short04, xa-rong`.

### 8.3 Đường dẫn để sao chép

Bản THÔ (thay ở đây - đường A):
```
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/can-cau.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/cay-rung.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/cho.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/chua-khmer.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/chua.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/cong-an.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/cong-chao.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/dua.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/may-cay.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/may-ui.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/may-xuc.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/nha-cap-4.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/nha-pho-ghe.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/nha-pho.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/nha-ton.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/nhan-vat-nam.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/nhan-vat-nu.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/o-to.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/quan.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/thot-not.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/tram-y-te.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/tre.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/tru-so.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/truong-hoc.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/van-phong-ap.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/xe-ben.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/xe-dap-dien.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/xe-dap.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/xe-dien.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/xe-khach.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/xe-may-dien.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/xe-may.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/xe-tai.glb
~/projects/TsuGameLabs/tsumind-nuicam3d/tai-nguyen-goc/models/xoai.glb
```

Bản PHÁT HÀNH (đã nén Meshopt - xem / tham khảo; muốn sửa thì sửa bản thô): `public/models/<mã>.<hash8>.glb`, ánh xạ mã -> tệp ở
`~/projects/TsuGameLabs/tsumind-nuicam3d/public/models/manifest.json`. Bản phát hành đã nén `EXT_meshopt_compression` + lượng tử hóa:
nhiều phần mềm dựng hình KHÔNG mở được - muốn mở / sửa thì LUÔN dùng bản thô.

Kịch bản dựng (sửa hình dáng tham số, chạy lại ra tệp): `~/projects/TsuGameLabs/tsumind-nuicam3d/tools/blender/` - `chung.py` (quy ước,
màu), `nhan-vat.py`, `xe.py`, `cong-trinh.py`, `nha.py`, `nha-pho.py`, `thot-not.py`. Cây `dua` / `xoai` / `tre` / `cay-rung` (T1, 26/10/2026): `tools/tai-nguyen/nguon/cay/tao-cay.py` (Python + numpy, ghi thẳng .glb, không cần Blender).

---

## 9. Danh sách kiểm trước khi giao / thay một mô hình

- [ ] `.glb` glTF 2.0, mét, Y lên, transform đã áp, gốc ở chân, đúng hướng mặt trước.
- [ ] Tên mã tệp đúng mục 8; tên lưới / mốc / xương / hoạt ảnh đúng mục 5 (so bằng `gltf-transform inspect`).
- [ ] Trong ngân sách tam giác mục 4.3; ảnh <= 1024 (tối đa 2048), WebP / PNG / JPEG, KHÔNG KTX2, KHÔNG Draco.
- [ ] Vật lặp nhiều: một lưới, màu theo đỉnh sRGB.
- [ ] Xe: `son` trắng + `khac`, bánh tâm ở gốc lưới, mốc `yen`... ; công trình: bộ phận `<mẫu>|<tên>`, bệ móng 3 m.
- [ ] Nhân vật: khớp xương khớp lưới, đủ 39 hoạt ảnh, đổi tên thì nâng `PHIEN_BAN_NHAN_VAT`.
- [ ] `npm run tai-nguyen` + `npm run kiem-tra-phat-hanh` xanh (tổng mô hình gzip <= 2,5 MB); thử ở `npm run dev` + máy điện thoại thật.
- [ ] Giấy phép rõ ràng, ghi công vào `LICENSES.md`.
