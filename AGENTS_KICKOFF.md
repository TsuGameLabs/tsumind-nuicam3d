# Khởi động phiên - repo trò chơi 3D

Luật kỹ thuật ở `AGENTS.md` (Phần A = bộ quy ước TsuMIND `.standards/`, Phần B = riêng repo; `CLAUDE.md` chỉ trỏ về đó). Tệp này chỉ
nói BƯỚC KHỞI ĐỘNG và LUẬT PHỐI HỢP nhiều máy. Nhật ký: `AGENTS_LOG.md` (cả phần chép từ trước 17/10/2026).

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
./agents.sh runners            # ai đang chạy vitest / build / Chromium / Blender (máy NÀY)
./agents.sh claims             # làn nào đang bị máy / terminal KHÁC giữ (khoá trên origin)
./agents.sh tiep <A|B|C>       # chế độ NHIỀU MÁY: phase kế của luồng (hoặc phase dở) - quy trình .claude/commands/luong.md
git log --oneline -10
git status --short
```

Rồi đọc: kế hoạch đang chạy `docs/ke-hoach/KE_HOACH_NANG_CAP_11_11.md` mục 0-4 + ĐÚNG dòng phase ở mục 5 (thứ tự CHUNG từ 11/11; dòng ghi "đọc thêm" thì đọc đúng dòng đó ở kế hoạch cũ), `QUYET_DINH.md`.
ĐỪNG nạp các kế hoạch đợt cũ / `docs/tai-lieu-goc/` trừ khi phase yêu cầu - phần cần đã chép vào kế hoạch.

## 3. Luật phối hợp
- NHIỀU MÁY / TERMINAL: đọc `docs/LAM_VIEC_SONG_SONG.md` (bảy luật vàng + bảng làn). Bắt đầu phase = `./agents.sh bat-dau`; production
  chỉ deploy bằng `./agents.sh phat-hanh` từ `main` SAU merge; xong phase `./agents.sh xong`.
- Agent được giao TỰ lập kế hoạch và TỰ làm hết; không chia việc, không sinh sub-agent.
- `./agents.sh lock "agent-game · <tệp> · <việc>"` TRƯỚC khi sửa; thấy lock của agent khác thì không đụng tệp đó.
- Việc đẻ ra cho vùng khác: `./agents.sh handoff <từ> <đến> "<vùng>" "<việc còn lại>"` + báo người dùng.
- Trò chơi KHÔNG phụ thuộc repo nào khác. Không website ngoài nào được nhúng `/nhung` hay gọi
  API bản đồ (`NGUON_NHUNG_NGOAI` rỗng, `src/loi/ten-mien.ts`) - chỉ studio; mở cho ai là quyết định của chủ project.
- Cuối phase: theo kế hoạch đang chạy mục 0 (rebase origin/main -> cổng -> nhật ký + tiến độ -> `truoc-merge` -> PR -> merge ->
  `phat-hanh` từ `main` -> tắt tiến trình nền CỦA PHIÊN theo PID -> unlock + `./agents.sh xong`).
- `./agents.sh log` / `note`: dùng NHÁY ĐƠN (backtick trong nháy kép bị shell thực thi). `note` không chạy lại (sinh dòng trùng).
