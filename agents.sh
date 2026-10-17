#!/usr/bin/env bash
# Điều phối agent cho repo trò chơi 3D (bản rút gọn của agents.sh ở repo ubnd - CHỈ những lệnh repo này cần).
# Trạng thái sống: AGENTS_BOARD.md · nhật ký append-only: AGENTS_LOG.md · quy trình: AGENTS_KICKOFF.md.
set -euo pipefail
cd "$(dirname "$0")"
BOARD=AGENTS_BOARD.md
LOG=AGENTS_LOG.md

chen_sau() { # chen_sau <mẫu tiêu đề> <dòng>: chèn ngay dưới tiêu đề (dòng trống sau tiêu đề giữ nguyên).
  local mau="$1" dong="$2" tam
  tam=$(mktemp)
  awk -v mau="$mau" -v dong="$dong" '{ print } $0 ~ mau && !xong { print dong; xong = 1 }' "$BOARD" > "$tam" && mv "$tam" "$BOARD"
}

case "${1:-help}" in
  brief) sed -n '/^## LOCKS/,/^> /p' "$BOARD" ;;
  status) cat "$BOARD" ;;
  lock)
    [ -n "${2:-}" ] || { echo 'Cần: ./agents.sh lock "agent-X · tệp · việc"' >&2; exit 2; }
    chen_sau '^## LOCKS' "- $2"; echo "Đã khoá: $2" ;;
  unlock)
    # Khớp CHUỖI CON trên đúng mục LOCKS - dùng mẫu HẸP kẻo xoá lock của người khác.
    [ -n "${2:-}" ] || { echo 'Cần: ./agents.sh unlock "<mẫu hẹp>"' >&2; exit 2; }
    tam=$(mktemp)
    awk -v m="$2" '/^## /{ trong = ($0 ~ /^## LOCKS/) } !(trong && index($0, m) && /^- /)' "$BOARD" > "$tam" && mv "$tam" "$BOARD"
    echo "Đã gỡ lock khớp: $2" ;;
  note)
    [ -n "${2:-}" ] || { echo 'Cần: ./agents.sh note "<cảnh báo còn hiệu lực>"' >&2; exit 2; }
    chen_sau '^## Lưu ý' "- $2"; echo "Đã ghi lưu ý (KHÔNG chạy lại - sẽ thành dòng trùng)." ;;
  log)
    [ -n "${2:-}" ] || { echo 'Cần: ./agents.sh log "<nội dung>" (dùng nháy ĐƠN - backtick trong nháy kép bị thực thi)' >&2; exit 2; }
    printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M')" "$2" >> "$LOG"; echo "Đã ghi nhật ký - nhớ COMMIT AGENTS_LOG.md." ;;
  find)
    [ -n "${2:-}" ] || { echo 'Cần: ./agents.sh find "<từ khoá>"' >&2; exit 2; }
    grep -nF -- "$2" "$LOG" docs/BAY_DA_GAP.md docs/ke-hoach/*.md 2>/dev/null | cut -c1-400 || echo "(không thấy)" ;;
  handoff)
    [ $# -ge 5 ] || { echo 'Cần: ./agents.sh handoff <từ> <đến> "<vùng>" "<việc còn lại>"' >&2; exit 2; }
    ma="HG3D-$(date '+%m%d-%H%M%S')"
    printf '[%s] %s | BÀN GIAO %s → %s | %s | %s\n' "$(date '+%Y-%m-%d %H:%M')" "$2" "$ma" "$3" "$4" "$5" >> "$LOG"
    echo "Đã mở phiếu $ma gửi $3. Đóng: ./agents.sh handoff-done $ma" ;;
  inbox)
    [ -n "${2:-}" ] || { echo 'Cần: ./agents.sh inbox <agent>' >&2; exit 2; }
    mo=0
    while IFS= read -r dong; do
      ma=$(grep -oE 'HG3D-[0-9]{4}-[0-9]{6}' <<<"$dong" | head -1)
      [ -n "$ma" ] || continue
      grep -qF "ĐÓNG $ma" "$LOG" && continue
      mo=$((mo + 1)); echo "  $dong"
    done < <(grep -F "→ $2" "$LOG" | grep -F 'BÀN GIAO' || true)
    [ "$mo" -eq 0 ] && echo "✓ Không có phiếu nào đang mở cho $2." || true ;;
  handoff-done)
    [ -n "${2:-}" ] || { echo 'Cần: ./agents.sh handoff-done <mã>' >&2; exit 2; }
    printf '[%s] ĐÓNG %s\n' "$(date '+%Y-%m-%d %H:%M')" "$2" >> "$LOG"; echo "Đã đóng $2." ;;
  runners)
    # Ngoặc vuông trong mẫu: pgrep / grep không tự khớp chính dòng lệnh này.
    ds=$(ps -eo pid,etime,args | grep -E '[n]ode tools/thu/|[v]itest|[v]ite build|[b]lender|[w]rangler (dev|pages deploy)|chrom(e|ium).*--headless' || true)
    if [ -z "$ds" ]; then echo "✓ Không có tiến trình nặng - được chạy test / build / thử trình duyệt."
    else echo "⏳ ĐANG CHẠY (xếp hàng, đừng chạy chồng - máy không card đồ hoạ):"; printf '%s\n' "$ds" | sed 's/^/  /'; fi
    ss -ltn 2>/dev/null | grep -q ':3010 ' && echo "ℹ️  Dev server :3010 đang chạy - đừng sửa src/ hoặc public/ giữa lượt thử trình duyệt." || true ;;
  *)
    cat <<'EOF'
./agents.sh brief | status | runners
./agents.sh lock "agent-X · tệp · việc"     |  unlock "<mẫu hẹp>"
./agents.sh log '<nội dung>'                 |  note '<cảnh báo>'   |  find '<từ khoá>'
./agents.sh handoff <từ> <đến> "<vùng>" "<việc>"  |  inbox <agent>  |  handoff-done <mã>
EOF
    ;;
esac
