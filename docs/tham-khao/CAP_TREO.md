# Cáp treo Núi Cấm - khảo sát video (CT1m, 22/11/2026)

Nguồn: ba video tham khảo người dùng để ở gốc repo `cap-treo-nui-cam/` (KHÔNG commit video / khung hình):

| Mã | Video | Dài | Nội dung chính |
| --- | --- | --- | --- |
| V1 | "cáp treo Núi Cấm 2024" | 0:24 | trong cabin nhìn ra: hai sợi cáp, cabin ngược chiều (đỏ, vàng), trụ giữa nhịp, kính bên có chữ POMA |
| V2 | "Cáp treo Núi Cấm 9:30 ngày 22 tháng 3, 2020" | 0:31 | TRONG GA: sàn gạch đỏ, hàng rào xếp hàng, cửa soát vé, cabin xanh lá số 16 đi vòng trên ray, puly đỡ dưới mái |
| V3 | "Cáp treo Núi Cấm An Giang" | 0:33 | trong cabin nhìn tới: TRỤ cận cảnh (thân ống thuôn, đầu trụ, cụm puly, thang leo, sàn thao tác), cabin đỏ / vàng |

Cách trích: `ffmpeg` bản tĩnh 7.0.2 (tải vào thư mục tạm riêng, không commit), 1 khung / 3 giây -> 29 khung, ghép
`fps=1/3,scale=360:-1,tile=4x3` để xem nhanh + cắt cận cảnh vài khung. Số đo dưới đây là ƯỚC LƯỢNG từ phối cảnh
(so với người đứng ~1,65 m, viên gạch sàn ga ~0,4 m, cửa cabin ~1,8 m); sai số +/- 20%.

## 1. Tuyến (dữ liệu đã có trong repo, không phải ước lượng)

- `public/data/cap-treo.json` (OpenStreetMap way 1189688529): 16 điểm - 2 ga (**Ga Lâm Viên** chân núi, **Ga Ông Bướm** trên
  núi), 13 trụ, 1 điểm trung gian. Tổng chiều dài ngang **3.458 m**, nhịp trung bình ~230 m (dài nhất ~330 m).
- Hằng số lõi `src/loi/cap-treo.ts` (giữ nguyên, mô hình dựng theo): cáp ở ga cao `CAO_GA` = 7 m, đỉnh trụ `CAO_TRU` = 20 m,
  hai sợi lệch `LECH_CAP` = +/- 2,6 m, võng `VONG` = 3,5 % nhịp, cabin chạy `TOC_CABIN` = 5 m/s, `SO_CABIN` = 18.
- Hệ thống là **gondola đơn cáp POMA** (chữ POMA trên kính cabin, V1): cabin tháo kẹp ở ga, chạy vòng - đúng với `viTriCabin`
  (đi ở sợi phải, về ở sợi trái).

## 2. Cabin (V1, V2)

| Bộ phận | Số đo ước lượng | Màu / vật liệu |
| --- | --- | --- |
| Thân (vỏ sơn) | dài 1,90 m (theo chiều chạy) x rộng 1,95 m x cao 2,15 m | sơn bóng MỘT màu, cả đoàn có ba màu: xanh lá `#1faa4b`, đỏ `#c62828`, vàng `#f4b400` |
| Váy dưới (từ sàn lên) | cao 0,55 m, hơi thu vào ở đáy | cùng màu sơn, mép dưới xám đậm `#2b2f33`; số hiệu cabin sơn trắng ở góc |
| Băng kính | cao 1,15 m, bo tròn bốn góc, ôm ba mặt | kính xanh khói `#223038`, khung sơn cùng màu thân |
| Cửa | hai cánh trượt mỗi bên (mở sang hai phía), rộng 0,80 m mỗi cánh | kính + nẹp cao su đen `#17191c`, tay nắm / đệm va đen |
| Băng trên + lỗ thông gió | cao 0,30 m, chạy quanh | tối màu `#2b2f33`, khe ngang |
| Mái | vồng nhẹ 0,10 m, mép nhô 0,05 m | cùng màu sơn |
| Ghế | hai băng đối diện, mỗi băng dài 1,7 m, cao mặt ngồi 0,42 m | gỗ / nhựa nâu `#6d4c41` |
| Tay treo (từ mái lên kẹp) | ống tròn D 0,10 m, cao 1,55 m, cong nhẹ về phía cáp | thép xám `#9aa1a6` |
| Kẹp cáp | khối 0,45 x 0,22 x 0,30 m ở đầu tay treo | thép tối `#5b6168` |
| TỔNG từ sàn cabin tới cáp | **3,90 m** (thân 2,25 + tay treo 1,55 + kẹp 0,10) | - |
| Sức chứa | 6 - 8 khách (theo cỡ thân + hai băng ghế) | - |

## 3. Trụ (V3 - khung cận cảnh rõ nhất ở giây 18-21)

| Bộ phận | Số đo ước lượng | Màu / vật liệu |
| --- | --- | --- |
| Móng | bệ bê tông vuông 2,6 x 2,6 m, nhô 0,8 m khỏi đất, vát mép | bê tông xám `#9c9a92` |
| Thân | ống tròn THUÔN: D 1,30 m ở chân -> D 0,78 m ở đỉnh, cao 20 m (tới trục cáp); có vành nối (mặt bích) ở khoảng 2/3 thân | thép sơn xám `#8d9499`, vành nối đậm hơn |
| Đầu trụ (xà) | dầm ngang 6,4 m (hai cánh hẫng mỗi bên 2,6 m), tiết diện ~0,55 x 0,45 m | thép xám |
| Cụm puly (mỗi bên) | dàn cân bằng dài 2,6 m treo dưới cánh xà, **8 bánh puly** D 0,42 m, dày 0,16 m, trục cáp ở cao độ 20 m | bánh tối `#2b2e31`, dàn xám |
| Sàn thao tác | 2,2 x 1,0 m ở đỉnh, lan can cao 1,0 m | lưới thép `#7d858c` |
| Thang leo | hai thanh đứng cách 0,45 m + bậc mỗi 0,30 m, chạy từ 2,0 m tới 19,0 m, có vòng bảo hiểm phía trên | thép xám |
| Khoảng cách hai sợi cáp | 5,2 m (= 2 x `LECH_CAP`) | - |

Ghi chú: trụ trong video là kiểu MỘT ống tròn thuôn (không phải dàn giàn thép tam giác). Một số trụ có thêm cáp giằng mảnh
và hộp điện nhỏ ở chân - bỏ qua ở mô hình trò chơi (quá nhỏ, không thấy từ cabin).

## 4. Ga (V2 - ga chân núi "Ga Lâm Viên")

| Bộ phận | Số đo ước lượng | Màu / vật liệu |
| --- | --- | --- |
| Nhà ga | dài 26 m (theo chiều tuyến) x rộng 15 m | - |
| Tầng trệt (bệ) | cao 3,2 m, tường xây có ô thoáng | tường kem `#e8e1cf`, bệ đá chân `#8d8477` |
| Sàn lên cabin | cao 3,2 m so với đất, lát gạch gốm đỏ 0,4 m | gạch `#a6472e`, mạch xám |
| Cột | vuông 0,5 m, 10 cột, cao 3,9 m từ sàn lên dầm | kem `#e8e1cf` |
| Dầm quanh mái | bản cao 0,8 m chạy quanh | trắng ngà `#f2efe6` |
| Mái | bốn mái (hip), dốc ~22 độ, nhô 1,2 m; đỉnh cao ~9,6 m so với đất | ngói / tôn giả ngói nâu đỏ sẫm `#6b3b2b` |
| Cửa kính chếch | giữa các cột, bản kính nghiêng ra ngoài ~30 độ, cao 1,3 m | kính xanh nhạt `#9fb7bd`, khung thép |
| Ray vòng (puly trở về) | vòng bầu dục ~4,6 x 11 m ở cao độ 6,3 m, hàng con lăn đỡ cabin | thép tối |
| Puly lớn (bánh đà) | đĩa D 4,6 m nằm ngang ở cao độ ~7 m, đầu ga | thép `#7d858c` |
| Hàng rào xếp hàng | cột inox D 0,06 m cao 0,95 m, dây đai đỏ | inox + đai `#c62828` |
| Cửa soát vé | dãy 6 cửa quay ba càng, cao 1,0 m | inox |

Ga trên núi (Ga Ông Bướm) không có trong video; dùng CHUNG một mô hình ga (xoay theo hướng tuyến) - khác biệt thực tế chỉ ở
phần nhà phụ, không đáng một mô hình riêng.

## 5. Mô hình đã dựng (CT1m)

`tools/blender/cap-treo.py` -> `tai-nguyen-goc/models/*.glb` -> `npm run tai-nguyen` -> `public/models/<mã>.<băm>.glb`:

| Mã tài nguyên | Lưới / mốc | Gốc toạ độ | Dùng ở |
| --- | --- | --- | --- |
| `cap-treo-cabin` | lưới `son` (vỏ sơn TRẮNG - trò chơi nhân màu từng cabin) + `khac` (kính, ghế, váy, tay treo, kẹp); mốc rỗng `kep` (điểm cáp, cao 3,90 m), `san` (tâm sàn), `cua-trai` / `cua-phai` | tâm SÀN cabin | 18 cabin chạy vòng |
| `cap-treo-tru` | một lưới `chinh` (màu theo đỉnh); mốc `tua-trai` (-2,6 m) / `tua-phai` (+2,6 m) ở cao độ 20 m | chân trụ trên đất | 13 trụ |
| `cap-treo-ga` | một lưới `chinh`; mốc `truc-cap` (cao 7 m), `san-len` (cao 3,2 m) | tâm nhà ga trên đất | 2 ga |

Quy ước chung của repo: mét, gốc ở chân mô hình, mặt trước (-Y của Blender = +Z sau khi xuất) = **hướng chạy của tuyến**, nên
trò chơi chỉ cần xoay quanh trục đứng theo `atan2(dx, dz)`; xà trụ nằm theo trục X (hai sợi cáp ở x = +/- 2,6 m).

Phần GHÉP vào trò chơi (thay hình khối tạm trong `src/the-gioi/ha-tang.ts`, luồng vé, cabin chở người) thuộc phase **CT1** -
CT1m KHÔNG đụng `src/`.

## 6. Đã ghép vào trò chơi (CT1, 01/12/2026)

- `src/the-gioi/ha-tang.ts` `dungCapTreo`: ga / trụ / cabin đặt theo hướng tuyến (`atan2(dx, dz)` - mặt trước mô hình là hướng
  chạy), cabin treo dưới điểm trên cáp đúng `CAO_KEP` = 3,90 m (hằng số mới ở `src/loi/cap-treo.ts`), lưới `son` của cabin nhân
  ba màu `MAU_CABIN` theo số hiệu. Mô hình nạp TRỄ (`napMoHinh()`, bộ nạp `.glb` không được vào gói khởi động); tệp hỏng hoặc
  `?mau-moi=0` thì giữ hình khối tạm như trước.
- Luồng vé + chuyến đi: `src/tro-choi/cap-treo-ve.ts` (nút nổi, hộp thoại, thanh tiến độ) trên lõi thuần
  `src/loi/ve-cap-treo.ts` (lựa chọn vé theo giá studio ST8, lượt về của vé khứ hồi) và `src/loi/cap-treo.ts`
  (`gaChanNui`, `chonCabinRoiGa`, `tienDoCap`). Kiểm: vitest `ct1-cap-treo` + `tools/thu/dot-ct1.mjs`.
- Ga chân núi / ga trên núi phân biệt theo CAO ĐỘ (`gaChanNui`), không theo tên - đổi dữ liệu OSM vẫn đúng.
