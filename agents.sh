#!/usr/bin/env bash
# Điều phối agent cho repo trò chơi 3D (bản rút gọn của agents.sh ở repo điều hành gốc - CHỈ những lệnh repo này cần).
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

# ---- ĐIỀU PHỐI NHIỀU MÁY / NHIỀU TERMINAL (K1, 11/11/2026) - hướng dẫn: docs/LAM_VIEC_SONG_SONG.md ----
# KHOÁ LÀN = nhánh `khoa/<làn>` trên origin trỏ vào MỘT commit mồ côi (cây rỗng) có thông điệp "khoa <làn> | <phase> | <máy:thư mục> | <lúc>".
# Push KHÔNG force một commit mồ côi vào ref ĐÃ có = bị GitHub từ chối (non-fast-forward) -> lấy khoá là thao tác NGUYÊN TỬ giữa các máy.
MAY="${AGENT_MAY:-$(hostname -s)}"
CHO="$MAY:$(basename "$PWD")"
KHOA_NANG=/tmp/ban-do-3d-nang.lock   # một hàng đợi việc nặng (vitest / build / Chromium / Blender) cho MỌI terminal trên cùng máy
LAN_HOP_LE='^(tro-choi|studio|api|phong|tai-nguyen|tai-lieu|native|deploy-game|deploy-studio|tep-[a-z0-9._-]+)$'
NONG='src/main.ts src/tro-choi/vong-lap.ts src/the-gioi/dung-the-gioi.ts tham-quan.html src/tham-quan.css studio.html src/studio/main.ts src/studio/ngu-canh.ts src/loi/the-gioi-patch.ts src/loi/tu-dien-en.ts package.json public/_routes.json public/_headers studio-pages/_routes.json workers/api/src/index.ts workers/phong/src/index.ts vite.config.ts'
khoa_chu() { git log -1 --format=%s "refs/remotes/origin/khoa/$1" 2>/dev/null || true; }   # cần `git fetch --prune` trước
khoa_lay() { # khoa_lay <làn> <phase>: 0 = lấy được (hoặc đã là của chính chỗ này)
  local c chu
  git fetch -q --prune origin 2>/dev/null || true
  chu=$(khoa_chu "$1")
  if [ -n "$chu" ]; then [ "$(cut -d'|' -f3 <<<"$chu" | xargs)" = "$CHO" ]; return; fi
  c=$(git commit-tree 4b825dc642cb6eb9a060e54bf8d69288fbee4904 -m "khoa $1 | $2 | $CHO | $(date '+%Y-%m-%d %H:%M')")
  git push -q origin "$c:refs/heads/khoa/$1" 2>/dev/null
}
khoa_tra() { # khoa_tra <làn> [--ep]: chỉ trả khoá CỦA CHÍNH chỗ này, trừ khi --ep (người dùng cho phép gỡ khoá treo)
  local chu
  git fetch -q --prune origin 2>/dev/null || true
  chu=$(khoa_chu "$1"); [ -n "$chu" ] || { echo "  (làn $1 không bị khoá)"; return 0; }
  if [ "$(cut -d'|' -f3 <<<"$chu" | xargs)" != "$CHO" ] && [ "${2:-}" != --ep ]; then echo "✗ Làn $1 là của chỗ khác: $chu (gỡ khoá treo: release $1 --ep - CHỈ khi người dùng xác nhận)" >&2; return 1; fi
  git push -q origin --delete "khoa/$1" && echo "  Đã trả làn $1"
}
khoa_ds() {
  git fetch -q --prune origin 2>/dev/null || { echo '(không đọc được khoá trên origin - mất mạng?)'; return 0; }
  local ds; ds=$(git for-each-ref refs/remotes/origin/khoa --format='%(subject)')
  [ -n "$ds" ] && printf '%s\n' "$ds" | sed 's/^/  🔒 /' || echo '  ✓ Không làn nào bị khoá trên origin.'
}
sach() { [ -z "$(git status --porcelain --untracked-files=no -- . ":!AGENTS_BOARD.md")" ] || { echo '✗ Cây làm việc có thay đổi chưa commit (tệp đã theo dõi) - commit / stash trước.' >&2; exit 1; }; }

# Tên Pages project đang phục vụ: MỘT nguồn src/loi/ten-mien.ts (DU_AN_DANG_PHUC_VU).
du_an() { (cd "$(git rev-parse --show-toplevel)" && node -e "import('./src/loi/ten-mien.ts').then((m) => console.log(m.DU_AN_DANG_PHUC_VU['$1']))"); }
# Deploy chỉ cần token Pages tầng 1 (TK1), lấy từ kho (ADR-0058 bộ quy ước): chạy lại chính lệnh này qua `tsu-kv chay`, token chỉ nằm trong
# môi trường tiến trình con, không có tệp trên máy. LUÔN lấy từ kho dù môi trường đã có sẵn token: token đó có thể là loại khác.
CF_BO=cloudflare-tsumind-pages
CF_ACCOUNT_GHIM=9541f44e84433a32b013ec31bae14848
token_tu_kho() { # token_tu_kho <đối số của lệnh đang chạy...>
  if [ "${CF_TU_KHO:-}" != "$CF_BO" ]; then
    command -v tsu-kv >/dev/null || { echo '✗ Thiếu tsu-kv (lấy token Cloudflare Pages từ kho) - AGENTS.md mục Tài khoản Cloudflare' >&2; exit 1; }
    export CF_TU_KHO="$CF_BO"
    exec tsu-kv --tai-khoan may-agent-ghi chay "$CF_BO" -- bash ./agents.sh "$@"
  fi
  [ -n "${CLOUDFLARE_API_TOKEN:-}" ] || { echo "✗ Bó $CF_BO trong kho thiếu CLOUDFLARE_API_TOKEN - dừng" >&2; exit 1; }
  [ "${CLOUDFLARE_ACCOUNT_ID:-}" = "$CF_ACCOUNT_GHIM" ] || { echo "✗ Bó $CF_BO trỏ sai tài khoản Cloudflare (cần $CF_ACCOUNT_GHIM) - dừng" >&2; exit 1; }
}
case "${1:-help}" in
  brief) sed -n '/^## LOCKS/,/^> /p' "$BOARD"; echo; echo "## KHOÁ LÀN trên origin (nhiều máy) - chỗ này: $CHO"; khoa_ds ;;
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
    ss -ltn 2>/dev/null | grep -qE ':30(1[0-9]|2[0-9]|3[01]) ' && echo "ℹ️  Có dev server 3010-3031 đang chạy ($(ss -ltn | grep -oE ':30(1[0-9]|2[0-9]|3[01]) ' | tr -d ' ' | sort -u | tr '\n' ' ')) - đừng sửa src/ hoặc public/ giữa lượt thử trình duyệt." || true ;;
  tiep)
    # tiep <luồng> [phase]: phase KẾ của luồng (hoặc phase dở của chính chỗ này) - đọc docs/LAM_VIEC_SONG_SONG.md mục 6.
    # Luồng hợp lệ = mọi dòng `LUONG <X>:` trong khối HANG-DOI (A / B / C trò chơi-studio-mô hình, D bộ cài native).
    [ -n "${2:-}" ] || { echo 'Cần: ./agents.sh tiep <A|B|C|D> [phase]' >&2; exit 2; }
    git fetch -q --prune origin 2>/dev/null || echo '⚠️  Không fetch được origin - kết quả có thể cũ.'
    if [ "$(git branch --show-current)" = main ] && [ -z "$(git status --porcelain --untracked-files=no -- . ":!AGENTS_BOARD.md")" ]; then git pull -q --ff-only 2>/dev/null || true; fi
    l=$(tr 'A-Z' 'a-z' <<<"$2")   # K3: mọi chữ cái luồng, không chỉ A/B/C
    echo "## Phiếu mở cho luồng ${2^^}:"; "$0" inbox "agent-luong-$l" | sed 's/^/  /'
    git for-each-ref refs/remotes/origin/khoa --format='%(subject)' | CHO="$CHO" node tools/kiem-tra/tiep-luong.mjs "$2" "${3:-}" ;;
  claims) echo "Chỗ này: $CHO"; khoa_ds ;;
  claim)
    [ $# -ge 3 ] || { echo 'Cần: ./agents.sh claim <làn> <phase>' >&2; exit 2; }
    grep -qE "$LAN_HOP_LE" <<<"$2" || { echo "✗ Làn lạ: $2 (hợp lệ: tro-choi studio api phong tai-nguyen tai-lieu deploy-game deploy-studio tep-<tên>; xem docs/LAM_VIEC_SONG_SONG.md mục 2)" >&2; exit 2; }
    if khoa_lay "$2" "$3"; then echo "🔒 Đã giữ làn $2 cho $3 ($CHO)"; else echo "✗ Làn $2 đang bị giữ: $(khoa_chu "$2")" >&2; exit 1; fi ;;
  release)
    [ -n "${2:-}" ] || { echo 'Cần: ./agents.sh release <làn> [--ep]' >&2; exit 2; }
    khoa_tra "$2" "${3:-}" ;;
  bat-dau)
    # bat-dau <phase> <nhánh> <làn>... [--worktree]: fetch -> giữ ĐỦ các làn (thiếu một là trả hết) -> nhánh MỚI từ origin/main.
    [ $# -ge 4 ] || { echo 'Cần: ./agents.sh bat-dau <phase> <nhánh> <làn>... [--worktree]' >&2; exit 2; }
    phase=$2; nhanh=$3; shift 3; wt=0; lans=()
    for a in "$@"; do if [ "$a" = --worktree ]; then wt=1; else grep -qE "$LAN_HOP_LE" <<<"$a" || { echo "✗ Làn lạ: $a" >&2; exit 2; }; lans+=("$a"); fi; done
    [ ${#lans[@]} -gt 0 ] || { echo '✗ Cần ít nhất một làn' >&2; exit 2; }
    git fetch -q --prune origin
    if [ $wt -eq 1 ]; then dir="$(dirname "$PWD")/$(basename "$PWD")-$phase"; CHO="$MAY:$(basename "$dir")"; [ ! -e "$dir" ] || { echo "✗ $dir đã tồn tại" >&2; exit 1; }; else sach; fi
    da=()
    for l in "${lans[@]}"; do
      if khoa_lay "$l" "$phase"; then da+=("$l"); echo "🔒 $l"
      else echo "✗ Làn $l đang bị giữ: $(khoa_chu "$l") - chọn phase làn khác (docs/LAM_VIEC_SONG_SONG.md mục 3)" >&2; for x in "${da[@]}"; do khoa_tra "$x" >/dev/null; done; exit 1; fi
    done
    if [ $wt -eq 1 ]; then git worktree add -q -b "$nhanh" "$dir" origin/main; echo "✓ Worktree $dir (nhánh $nhanh từ origin/main). Tiếp: cd $dir && npm ci && eval \"\$(./agents.sh cong)\""
    else git switch -q -c "$nhanh" origin/main; echo "✓ Nhánh $nhanh từ origin/main $(git rev-parse --short origin/main)"; fi ;;
  xong)
    # Trả MỌI làn do chỗ này giữ (cuối phase, SAU khi merge + phát hành).
    git fetch -q --prune origin
    git for-each-ref refs/remotes/origin/khoa --format='%(refname:lstrip=4)|%(subject)' | while IFS='|' read -r lan _ _ chu _; do
      [ "$(xargs <<<"$chu")" = "$CHO" ] && khoa_tra "$lan"; done; echo "✓ Đã trả các làn của $CHO" ;;
  cong)
    # In lệnh export cổng dev rảnh (game p, studio p+1) cho terminal / worktree này: eval "$(./agents.sh cong)"
    for p in $(seq 3010 2 3030); do
      if ! ss -ltn 2>/dev/null | grep -qE ":($p|$((p + 1))) "; then echo "export CONG_DEV=$p CONG_STUDIO=$((p + 1)) GOC=http://localhost:$p"; exit 0; fi
    done; echo '✗ Hết cổng 3010-3031' >&2; exit 1 ;;
  chay)
    # chay <lệnh...>: việc nặng xếp hàng theo MÁY (mọi terminal / worktree dùng chung /tmp/ban-do-3d-nang.lock).
    [ $# -ge 2 ] || { echo 'Cần: ./agents.sh chay <lệnh...>' >&2; exit 2; }
    shift; flock -n "$KHOA_NANG" true 2>/dev/null || echo "⏳ Terminal khác đang chạy việc nặng - chờ lượt..."
    exec flock -w 7200 "$KHOA_NANG" "$@" ;;
  truoc-merge)
    # Kiểm TRƯỚC khi merge PR: chứa origin/main mới nhất, migration không trùng số, phiên bản > main, báo tệp NÓNG đã đụng.
    git fetch -q --prune origin; sach; loi=0
    nh=$(git branch --show-current); [ "$nh" != main ] || { echo '✗ Đang ở main - chạy trên nhánh phase' >&2; exit 1; }
    git merge-base --is-ancestor origin/main HEAD || { echo '✗ Nhánh CHƯA chứa origin/main mới nhất: git rebase origin/main (sửa xung đột) -> chạy lại cổng -> truoc-merge' >&2; loi=1; }
    trung=$(ls workers/api/migrations/*.sql 2>/dev/null | xargs -n1 basename | cut -c1-4 | sort | uniq -d)
    [ -z "$trung" ] || { echo "✗ Migration TRÙNG số: $trung - đổi tên tệp của nhánh này sang số kế tiếp + sửa MA_BAM.txt (D1 chỉ apply SAU merge nên đổi được)" >&2; loi=1; }
    [ "$(ls workers/api/migrations/*.sql | wc -l)" = "$(grep -c '\.sql' workers/api/migrations/MA_BAM.txt)" ] || { echo '✗ Số dòng MA_BAM.txt khác số tệp .sql' >&2; loi=1; }
    vm=$(git show origin/main:package.json | node -pe 'JSON.parse(require("fs").readFileSync(0)).version'); vn=$(node -p 'require("./package.json").version')
    if [ "$vm" = "$vn" ]; then echo "ℹ️  Phiên bản giữ $vn (chỉ hợp lệ với phase tài liệu)"; else node -e 'const [a,b]=process.argv.slice(1).map(v=>v.split(".").map(Number));process.exit(b[0]>a[0]||b[0]==a[0]&&(b[1]>a[1]||b[1]==a[1]&&b[2]>a[2])?0:1)' "$vm" "$vn" || { echo "✗ Phiên bản $vn không lớn hơn main $vm - đặt lại SAU khi rebase" >&2; loi=1; }; fi
    nong=$(git diff --name-only origin/main...HEAD | grep -xF -f <(tr ' ' '\n' <<<"$NONG") || true)
    [ -z "$nong" ] || { echo 'ℹ️  Tệp NÓNG đã đụng (máy khác dễ xung đột - merge sớm):'; sed 's/^/     /' <<<"$nong"; }
    [ $loi -eq 0 ] && echo "✓ Sẵn sàng merge $nh (nhớ: cổng xanh SAU rebase). Rồi: gh pr merge -> ./agents.sh phat-hanh <game|studio>" || exit 1 ;;
  phat-hanh)
    # phat-hanh <game|studio> [--xem-truoc]: production CHỈ từ đúng origin/main (sau merge) để máy này không đè bản của máy khác.
    case "${2:-}" in game|studio) ;; *) echo 'Cần: ./agents.sh phat-hanh <game|studio> [--xem-truoc]' >&2; exit 2;; esac
    dich=$2; git fetch -q --prune origin; sach
    if [ "${3:-}" = --xem-truoc ]; then nb=$(git branch --show-current | tr -c 'a-z0-9-\n' '-')
    else nb=main; [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || { echo '✗ Production chỉ deploy từ ĐÚNG origin/main: git switch main && git pull --ff-only (merge PR trước)' >&2; exit 1; }; fi
    token_tu_kho "$@"
    khoa_lay "deploy-$dich" "$(git rev-parse --short HEAD)" || { echo "✗ Máy khác đang deploy $dich: $(khoa_chu "deploy-$dich") - chờ rồi chạy lại" >&2; exit 1; }
    trap 'khoa_tra "deploy-$dich" >/dev/null' EXIT
    if [ "$dich" = game ]; then flock -w 7200 "$KHOA_NANG" npm run kiem-tra-phat-hanh && npx wrangler pages deploy dist --project-name "$(du_an troChoi)" --branch "$nb"
    else flock -w 7200 "$KHOA_NANG" npm run build:studio && (cd studio-pages && npx wrangler pages deploy ../dist-studio --project-name "$(du_an studio)" --branch "$nb"); fi ;;
  *)
    cat <<'EOF'
./agents.sh brief | status | runners
./agents.sh lock "agent-X · tệp · việc"     |  unlock "<mẫu hẹp>"
./agents.sh log '<nội dung>'                 |  note '<cảnh báo>'   |  find '<từ khoá>'
./agents.sh handoff <từ> <đến> "<vùng>" "<việc>"  |  inbox <agent>  |  handoff-done <mã>
NHIỀU MÁY (docs/LAM_VIEC_SONG_SONG.md):
./agents.sh tiep <A|B|C|D> [phase]  |  bat-dau <phase> <nhánh> <làn>... [--worktree]  |  claims  |  claim <làn> <phase>  |  release <làn> [--ep]  |  xong
./agents.sh cong   (eval "$(./agents.sh cong)")  |  chay <lệnh nặng...>  |  truoc-merge  |  phat-hanh <game|studio> [--xem-truoc]
EOF
    ;;
esac
