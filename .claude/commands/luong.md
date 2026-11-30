---
description: Làm phase KẾ của một luồng song song (A trò chơi / B studio + máy chủ / C mô hình / D bộ cài native) - tự xác định phase, không làm lại phase đã xong
argument-hint: A|B|C|D [phase]
---

Bạn là `agent-luong-<luồng>` (luồng = chữ cái đầu của: $ARGUMENTS). Làm ĐÚNG MỘT phase rồi bàn giao và dừng. Luật:
`docs/LAM_VIEC_SONG_SONG.md` (đọc mục 1, 4, 5 - bảng làn mục 2-3 chỉ đọc khi cần).

1. Khởi động (báo ngắn kết quả): `./agents.sh brief` -> `./agents.sh runners` -> `git status --short`.
2. Xác định việc: `./agents.sh tiep $ARGUMENTS`. LÀM THEO ĐÚNG kết quả:
   - "TIẾP TỤC PHASE DỞ": chuyển sang nhánh đó, đọc `git log origin/main..HEAD` + dòng cuối `AGENTS_LOG.md` của phase để biết đã làm
     tới đâu, làm tiếp phần còn thiếu - KHÔNG `bat-dau` lại, KHÔNG làm lại phần đã commit.
   - "PHASE KẾ" / "PHASE CHỈ ĐỊNH": chạy đúng lệnh `Bắt đầu:` nó in (có `--worktree` thì `cd` vào worktree, `npm ci`).
   - "KHÔNG bắt đầu" hoặc "HẾT việc": báo người dùng nguyên văn lý do + gợi ý luồng khác, rồi DỪNG (không tự chọn phase ngoài luồng).
3. Đọc kế hoạch: ĐÚNG tệp mà dòng `Đọc:` của `tiep` in ra (luồng A / B / C: `docs/ke-hoach/KE_HOACH_NANG_CAP_11_11.md` mục 0-4 +
   dòng phase ở mục 5; luồng D: `docs/ke-hoach/KE_HOACH_NATIVE_29_11.md` mục 0-6 + dòng phase ở mục 7) + tệp "đọc thêm" nếu dòng ghi.
   Không đọc phase khác. Có điểm mơ hồ ảnh hưởng kết quả thì HỎI người dùng trước khi sửa mã.
4. Thi công: `eval "$(./agents.sh cong)"` trước `npm run dev`; việc nặng qua `./agents.sh chay ...`; lõi thuần `src/loi/` + vitest;
   chỉ sửa trong làn đã giữ (tệp chéo làn: `./agents.sh claim tep-<tên> <phase>`).
5. Kết thúc theo kế hoạch mục 0 "Cuối phase": rebase `origin/main` -> phiên bản -> cổng -> ghi bảng Tiến độ của ĐÚNG kế hoạch
   của luồng mình (A/B/C: mục 6; D: mục 10) ĐÚNG dạng
   `| <PHASE> | XONG <ngày> (...) | ... |` (thiếu dòng này thì `tiep` sẽ giao lại phase cho phiên sau!) -> `./agents.sh log '...'` ->
   `./agents.sh handoff agent-luong-<x> agent-luong-<x> "<phase kế theo ./agents.sh tiep>" "<trạng thái + việc>"` (đóng phiếu cũ của luồng
   bằng `handoff-done`) -> commit đúng đường dẫn -> `./agents.sh truoc-merge` -> push + PR -> merge -> `git switch main && git pull
   --ff-only` -> `./agents.sh phat-hanh game|studio` (phase chỉ tài liệu / mô hình `m` / luồng D không đụng `dist/`: không phát hành) -> đo bản phục vụ -> tắt tiến
   trình nền theo PID -> unlock + `./agents.sh xong` -> worktree thì `git worktree remove <dir>`.
6. Báo người dùng: phase đã làm, PR, bản phát hành, việc NGƯỜI DÙNG phải chạy (Worker / D1), phase kế của luồng. Rồi DỪNG.
