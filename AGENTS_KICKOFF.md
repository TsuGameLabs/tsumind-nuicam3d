# Khởi động phiên - repo trò chơi 3D

Luật kỹ thuật ở `CLAUDE.md` (= `AGENTS.md`). Tệp này chỉ nói BƯỚC KHỞI ĐỘNG và LUẬT PHỐI HỢP. Nhật ký trò chơi TRƯỚC 17/10/2026
nằm trong `AGENTS_LOG.md` của repo ubnd - đã CHÉP sang `AGENTS_LOG.md` ở đây (mục "Chép từ ubnd"); từ 17/10 chỉ ghi ở đây.

## 1. Vai

| Agent | Vùng |
|---|---|
| `agent-game` | mặc định - toàn repo (một agent thi công trọn một đợt / phase) |
| `agent-game-may-chu` | `workers/`, `functions/`, D1 migration (chỉ khi người dùng chạy song song hai agent) |
| `agent-game-tai-nguyen` | `tools/blender/`, `tools/tai-nguyen/`, `public/models/` (Blender chạy lâu - một mình một lượt) |

Không biết mình là agent nào thì là `agent-game`.

## 2. Năm lệnh đầu phiên, rồi báo ngắn

```bash
./agents.sh brief              # LOCKS + lưu ý còn hiệu lực
./agents.sh inbox agent-game   # phiếu bàn giao (mã HG3D-...)
./agents.sh runners            # ai đang chạy vitest / build / Chromium / Blender
git log --oneline -10
git status --short
```

Rồi đọc: kế hoạch đợt đang chạy (đợt mới nhất trong `docs/ke-hoach/`, hiện là `KE_HOACH_TRAI_NGHIEM_U_23_10.md` mục 0-3 + đúng phase (U1-U5, làm NGAY SAU B1) và `KE_HOACH_BAO_MAT_GIAM_SAT_STUDIO_23_10.md` mục 0-5 (thứ tự CHUNG mục 3, phase E / B / Q / T) và `KE_HOACH_NANG_CAP_TOAN_DIEN_22_10.md` mục 0-4 + đúng phase của mình (mã G giao diện, M mạng; phase O thì đọc thêm `KE_HOACH_THU_HOI_TOI_UU_22_10.md` mục 0-4 + phase đó)), `QUYET_DINH.md`.
ĐỪNG nạp các kế hoạch đợt cũ / `docs/tai-lieu-goc/` trừ khi phase yêu cầu - phần cần đã chép vào kế hoạch.

## 3. Luật phối hợp
- Agent được giao TỰ lập kế hoạch và TỰ làm hết; không chia việc, không sinh sub-agent.
- `./agents.sh lock "agent-game · <tệp> · <việc>"` TRƯỚC khi sửa; thấy lock của agent khác thì không đụng tệp đó.
- Việc đẻ ra cho vùng khác: `./agents.sh handoff <từ> <đến> "<vùng>" "<việc còn lại>"` + báo người dùng.
- Việc đụng repo ubnd (CMS `/cms/map-3d`, tuyến API): làm Ở REPO UBND theo `CLAUDE.md` bên đó (nhánh + PR, `verify-local.sh`,
  không push thẳng main) và ghi một dòng trỏ sang ở cả hai nhật ký.
- Cuối phase: cổng xanh -> commit -> push nhánh -> merge `main` -> phát hành (mục Phát hành của CLAUDE.md) -> ghi Tiến độ vào kế
  hoạch -> `./agents.sh log '...'` -> commit `AGENTS_LOG.md` -> tắt tiến trình nền (`fuser -k 3010/tcp`, Chromium) -> unlock.
- `./agents.sh log` / `note`: dùng NHÁY ĐƠN (backtick trong nháy kép bị shell thực thi). `note` không chạy lại (sinh dòng trùng).
