# Bộ cây cay-2 (`dua`, `xoai`, `tre`, `cay-rung`) - phase T1, 26/10/2026

- Nguồn: người dùng cung cấp ngày 20/10/2026 (`mo-hinh-3d/cay-2/` ở gốc repo, không commit). Kịch bản `tao-cay.py` (Python 3 + numpy)
  TỰ SINH hình học + màu theo đỉnh bằng mã, không dùng mô hình, ảnh hay dữ liệu bên thứ ba -> thuộc dự án (`LICENSES.md`).
- Thay `tools/blender/cay.py` (đã gỡ). Cây `thot-not` vẫn dựng bằng `tools/blender/thot-not.py`.
- Bản THÔ ghi vào `tai-nguyen-goc/models/<mã>.glb` (chỗ duy nhất pipeline đọc), không lưu thêm bản sao ở đây:

```bash
python3 -m venv /tmp/venv && /tmp/venv/bin/pip install numpy
/tmp/venv/bin/python tools/tai-nguyen/nguon/cay/tao-cay.py tai-nguyen-goc/models   # hoặc PYTHON=/tmp/venv/bin/python npm run mo-hinh
npm run tai-nguyen                                                                  # -> public/models/<mã>.<hash8>.glb + manifest
```

- Chạy lại cho ra `dua`, `xoai`, `tre` GIỐNG TỪNG BYTE tệp người dùng giao; `cay-rung` lệch vài byte (khác bản numpy, cùng 802 tam
  giác) - tệp trong `tai-nguyen-goc/models/` là bản người dùng giao.

| Mã | Tam giác | Cao (m) | Thô (kB) | Phát hành (kB) |
|---|---:|---:|---:|---:|
| `dua` | 630 | 10 | 32,1 | 10,0 |
| `xoai` | 722 | 7 | 74,3 | 20,7 |
| `tre` | 784 | 9 | 60,3 | 17,4 |
| `cay-rung` | 802 | 13 | 79,0 | 21,1 |

Quy ước (`docs/HUONG_DAN_TAI_NGUYEN_3D.md` mục 4-5): một lưới tên = mã, mét, Y lên, gốc ở chân (đáy -0,06..0 m), màu theo đỉnh
`COLOR_0` float TUYẾN TÍNH (ghi thẳng glTF nên đổi sRGB -> tuyến tính đúng MỘT lần - khác bẫy lớp màu BYTE của Blender), vật liệu hai mặt,
không ảnh / Draco / KTX2.
