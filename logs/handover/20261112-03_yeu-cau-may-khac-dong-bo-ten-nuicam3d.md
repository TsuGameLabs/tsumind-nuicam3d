# Phiếu 20261112-03 - Yêu cầu MÁY KHÁC đồng bộ tên project sang `nuicam3d` (Núi Cấm 3D)

- Trạng thái: MỞ
- Người gửi: máy gốc (`tsuitstmy`, phiên giữ repo này), 12/11/2026
- Người nhận: MỌI máy / phiên khác đang có bản clone của repo này (đường dẫn cũ `~/projects/ban-do-3d` hoặc
  `~/projects/tsugamelabs/tsudev-ban-do-3d`)
- Liên quan: phiếu 20261112-01 (chuyển `tsugamelabs`), 20261112-02 (tài khoản Cloudflare tsudev), PR #67 (v0.55.0)

## 1. Đã đổi gì (12/11/2026, chủ project quyết định)

Toàn bộ tên CÔNG KHAI của project thống nhất theo trò chơi **Núi Cấm 3D**, slug `nuicam3d`, theo quy ước tsudev
`tsudev-<slug>` / `<slug>.tsudev.com`:

| | Cũ | Mới |
| --- | --- | --- |
| Repo GitHub | `TsuGameLabs/ban-do-3d` -> `TsuGameLabs/tsudev-ban-do-3d` | `TsuGameLabs/tsudev-nuicam3d` |
| Thư mục trên máy | `~/projects/ban-do-3d`, `~/projects/tsugamelabs/tsudev-ban-do-3d` | `~/projects/tsugamelabs/tsudev-nuicam3d` |
| Trò chơi | `ban-do-3d.tsudev.com` | `https://nuicam3d.tsudev.com` |
| Studio (sau Access) | `studio-ban-do-3d.tsudev.com` | `https://studio-nuicam3d.tsudev.com` |
| Phòng nhiều người | `phong-ban-do-3d.tsudev.com` | `wss://phong-nuicam3d.tsudev.com` |
| Pages project | `tsudev-ban-do-3d(-studio)` | `tsudev-nuicam3d(-studio)` |
| Tên hiển thị / gói npm | "Bản đồ 3D Núi Cấm" / `tsudev-ban-do-3d` | "Núi Cấm 3D" / `tsudev-nuicam3d` |

- Tên miền / project cũ chỉ còn trả 301 về tên mới. Một nguồn duy nhất cho tên miền: `src/loi/ten-mien.ts`.
- CỐ Ý GIỮ tên NỘI BỘ `ban-do-3d`: khóa `localStorage` `ban-do-3d.*` (đổi là người chơi mất cài đặt / tiến độ), Worker
  `ban-do-3d-api` / `ban-do-3d-phong`, D1 `ban-do-3d`, R2 `ban-do-3d-tep` (AGENTS.md B.4). ĐỪNG "sửa cho đồng bộ" các tên này.
- ⛔ KHÔNG BAO GIỜ tạo repo mới / fork / đổi tên repo nào thành `TsuGameLabs/ban-do-3d` hay `TsuGameLabs/tsudev-ban-do-3d`:
  GitHub bỏ chuyển hướng ngay khi tên cũ bị chiếm, mọi `git remote` cũ gãy im lặng.

## 2. Việc máy nhận phải làm (theo thứ tự)

1. **Đẩy hết việc dở**: commit + push nhánh đang làm, `./agents.sh xong` (trả làn). Không có tiến trình nào (dev server,
   bài thử) đang chạy trong thư mục repo.
2. **Đổi remote** (tên cũ vẫn chạy nhờ chuyển hướng, nhưng phải đổi để không phụ thuộc):
   ```
   git remote set-url origin https://github.com/TsuGameLabs/tsudev-nuicam3d.git
   git fetch --prune && git switch main && git pull --ff-only
   ```
3. **Đổi thư mục** cho giống máy gốc (đóng mọi phiên Claude / editor / terminal đang đứng trong thư mục cũ trước):
   ```
   mkdir -p ~/projects/tsugamelabs
   mv <thư-mục-cũ> ~/projects/tsugamelabs/tsudev-nuicam3d
   ln -s tsugamelabs/tsudev-nuicam3d ~/projects/ban-do-3d                          # chỉ khi thư mục cũ là ~/projects/ban-do-3d
   ln -s tsudev-nuicam3d ~/projects/tsugamelabs/tsudev-ban-do-3d                   # chỉ khi thư mục cũ là tsudev-ban-do-3d
   cd ~/projects/tsugamelabs/tsudev-nuicam3d && git worktree prune && git worktree list
   ```
   Symlink chỉ để chuyển tiếp - gỡ khi không còn phiên / công cụ nào dùng đường dẫn cũ. Worktree cũ (nếu có) phải tạo lại.
4. **Bộ nhớ Claude** (gắn theo đường dẫn): chép `~/.claude/projects/<khóa-đường-dẫn-cũ>/memory/` sang
   `~/.claude/projects/-home-<user>-projects-tsugamelabs-tsudev-nuicam3d/memory/`, rồi mở phiên Claude MỚI tại thư mục mới.
5. **Token Cloudflare tsudev**: `./agents.sh phat-hanh` BẮT BUỘC có `~/.config/tsudev/cloudflare.env` (chmod 600,
   `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` của tài khoản tsudev; token còn hạn tới 12/11/2027). Thiếu thì lệnh dừng, không
   deploy nhầm tài khoản. Chép tệp bằng đường an toàn do chủ project chọn - KHÔNG qua git / chat / phiếu. Máy chỉ phát triển
   (không phát hành) thì bỏ qua bước này.
6. **Danh tính git**: commit trong repo này đứng tên tsudev, không dùng tên tổ chức cũ:
   `git config user.name "<tên tsudev>"` và `git config user.email "<email tsudev>"` (chỉ repo này).
7. **`npm ci`** một lần ở thư mục mới (tên gói đã đổi; tránh bộ đệm cũ).
8. **Kiểm**:
   ```
   git remote -v                       # -> TsuGameLabs/tsudev-nuicam3d
   ./agents.sh brief && ./agents.sh claims
   node tools/kiem-tra/dau-vet.mjs && npx vitest run src/loi/__tests__/ten-mien.test.ts
   curl -sI https://nuicam3d.tsudev.com/ | head -1          # 200
   ```
9. Ghi kết quả vào mục 4 (tên máy, đường dẫn mới, các bước đã làm / bỏ qua vì sao), commit qua PR, rồi
   `./agents.sh log '<máy>: dong bo ten nuicam3d xong (phieu 20261112-03)'`.

## 3. Lưu ý khi làm tiếp sau khi đổi

- Liên kết / thẻ chia sẻ / tài liệu mới dùng `nuicam3d.tsudev.com`. Bài thử trình duyệt mặc định trỏ tên miền mới.
- Tài sản thương hiệu (`public/og-image.png`, favicon...) sinh lại bằng `tsudev-game-kit/tools/sinh-thuong-hieu.mjs nuicam3d --dich
  public` SAU khi danh mục game-kit đổi id (phiếu gửi repo `tsudev-game-kit`, 20261112-03 bên đó) - việc của máy gốc.
- Wrangler trên máy có thể nhớ account ID trong `node_modules/.cache/wrangler/`; luôn nạp `cloudflare.env` (đã có
  `CLOUDFLARE_ACCOUNT_ID`) thay vì dựa vào bộ đệm.

## 4. Kết quả (bên nhận ghi)

### Máy `tsudev-FMVNP5NE` - 12/11/2026 (phiếu vẫn MỞ cho máy khác, nếu còn)

- Đường dẫn mới: `~/projects/tsugamelabs/tsudev-nuicam3d` (cũ: `~/projects/ban-do-3d`). Symlink chuyển tiếp
  `~/projects/ban-do-3d -> tsugamelabs/tsudev-nuicam3d` đã tạo lúc chuyển rồi GỠ ngay trong phiên (12/11/2026,
  chủ project yêu cầu): `~/projects/` giờ CHỈ còn `tsugamelabs/tsudev-nuicam3d`, không còn đường dẫn cũ.
- Remote: `https://github.com/TsuGameLabs/tsudev-nuicam3d.git` (`git fetch --prune` + `git pull --ff-only` sạch).

| Bước | Kết quả |
| --- | --- |
| 1. Đẩy việc dở, trả làn | Không có việc dở: cây sạch (chỉ vài tài liệu gốc chưa theo dõi trong `docs/`, bản nháp người dùng, không commit), 8 nhánh cục bộ đều `ahead=0`, không stash, không worktree phụ. Máy này KHÔNG giữ làn nào (2 khoá `api` / `studio` lúc đó là của `tsuitstmy`). `./agents.sh runners`: không tiến trình nặng |
| 2. Đổi remote | XONG |
| 3. Đổi thư mục | XONG - `git worktree prune` + `git worktree list` chỉ còn một mục ở đường dẫn mới |
| 4. Bộ nhớ Claude | Đã tạo `~/.claude/projects/-home-tsudev-projects-tsugamelabs-tsudev-nuicam3d/memory/` từ bản cũ; thư mục `memory/` cũ RỖNG nên không có nội dung phải chuyển |
| 5. Token Cloudflare tsudev | Chủ project đã chép `~/.config/tsudev/cloudflare.env` (đủ `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`); agent chỉ `chmod 600` (tệp đang là 664), KHÔNG đọc / đặt giá trị, KHÔNG `wrangler login` |
| 6. Danh tính git | BỎ QUA theo quyết định chủ project 12/11/2026: giữ danh tính global (`tsudev-fuji`), không đặt `user.name` / `user.email` riêng cho repo |
| 7. `npm ci` | XONG ở đường dẫn mới - `tsudev-nuicam3d@0.56.0`, 219 gói |
| 8. Kiểm | `git remote -v` đúng repo mới · `./agents.sh brief` + `claims` chạy · `node tools/kiem-tra/dau-vet.mjs` ✓ · `npx vitest run src/loi/__tests__/ten-mien.test.ts` 4/4 ✓ · `curl -sI https://nuicam3d.tsudev.com/` -> `200` (thêm: studio -> `302` = Access, đúng) |

- Tên chỗ của `agents.sh` (`basename "$PWD"`): lúc còn symlink, phiên vào repo qua đường dẫn cũ nên `claims` in
  `tsudev-FMVNP5NE:ban-do-3d`; gỡ symlink xong shell về đường dẫn thật và `claims` in đúng
  `tsudev-FMVNP5NE:tsudev-nuicam3d`. Khoá làn của phiếu này đã trả xong (`./agents.sh xong`), không còn khoá treo
  dưới tên chỗ cũ. Máy khác: nếu giữ symlink chuyển tiếp thì nhớ trả làn ở CÙNG đường dẫn đã giữ.
- Thêm (ngoài phiếu, cần để commit): máy này CHƯA CÀI `gitleaks` nên hook `.githooks/pre-commit` chặn. Đã cài
  `gitleaks` 8.30.1 vào `~/.local/bin` theo ĐÚNG phiên bản + sha256 ghim trong `.github/workflows/standards.yml`
  (`sha256sum -c` đạt). Không dùng `--no-verify`. Máy khác nhận phiếu này nên kiểm `command -v gitleaks` trước.
- Không đụng tên NỘI BỘ `ban-do-3d` (khoá `localStorage`, Worker, D1, R2) - đúng mục 1.
