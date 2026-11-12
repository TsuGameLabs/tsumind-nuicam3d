# PHIẾU BÀN GIAO - Chuyển ban-do-3d vào ~/projects/tsugamelabs, chuẩn hoá theo hệ sinh thái tsudev, tách khỏi hệ thống UBND

- **Mã phiếu**: 20261112-01
- **Từ**: phiên `projects-78` (dựng mảng game tsudev) - **Đến**: phiên phụ trách `ban-do-3d` (hiện là `ban-do-3d-b9`)
- **Thời điểm**: 12/11/2026
- **Ủy quyền**: chủ project yêu cầu trực tiếp (chat 12/11/2026): "chuyển / chuẩn hoá repo vào `~/projects/tsugamelabs/`
  để thống nhất các dự án trò chơi của tsudev, đồng thời tách biệt mọi mã nguồn / tài nguyên / dữ liệu / thông tin
  khỏi UBND xã Núi Cấm - các trò chơi nay là sản phẩm riêng của hệ sinh thái tsudev.com".
- **Trạng thái**: MỞ
- **Nhánh git**: phiên nhận tự tạo nhánh (ví dụ `chore/tsudev-chuan-hoa`) SAU KHI xong việc dở trên `st3-luong-b`

> Phiên gửi KHÔNG sửa gì trong repo này ngoài việc tạo phiếu này (đúng `AGENTS.md` mục 3: repo đang có phiên khác).

## 1. Việc đã làm xong (bối cảnh, ngoài repo này)

- `~/projects/tsugamelabs/` là không gian làm việc mảng game tsudev (không phải repo). Đã có 6 repo private trong org
  `TsuGameLabs`, đều theo bộ quy ước tsudev **v3.5.0** (`check-standards.sh` đạt) và sạch mọi dấu vết UBND:
  `tsudev-game-kit` (danh mục + khung dùng chung + công cụ), `tsudev-xin-chao-nui-cam`, `tsudev-chu-chim-vo-canh`,
  `tsudev-lat-manh-ghep`, `tsudev-noi-hinh-giong-nhau`, `tsudev-luyen-go-phim`.
- Quy ước chung của mảng game: `~/projects/tsugamelabs/tsudev-game-kit/README.md` + `AGENTS.md`. Mục của repo này
  trong danh mục: `tsudev-game-kit/danh-muc.json` (id `ban-do-3d`, `thu_muc` `tsudev-ban-do-3d`, `hang` A,
  `khung_dong_bo` false).
- Symlink tạm `~/projects/tsugamelabs/ban-do-3d` đã GỠ - thư mục thật sẽ do phiên này chuyển (mục 2, bước 1).

## 2. Việc dang dở + bước tiếp theo CỤ THỂ

Làm theo thứ tự. Mỗi bước là một PR / một lần phát hành riêng; xong bước nào ghi `logs/STATE.md` bước đó.

### Bước 0 - Điều kiện bắt đầu
- [ ] Xong / commit việc dở trên `st3-luong-b` (đang có 4 tệp sửa + 4 tệp mới chưa track). Không có bài thử trình
  duyệt nào đang chạy (`./agents.sh runners`).
- [ ] Hỏi chủ project các QUYẾT ĐỊNH ở mục 5 (Q1-Q4) trước khi làm bước 3 trở đi.

### Bước 1 - Chuyển thư mục (máy cục bộ)
- [ ] Đóng mọi tiến trình dùng thư mục (dev server 3010, wrangler, bài thử). Rồi:
  `mv ~/projects/ban-do-3d ~/projects/tsugamelabs/tsudev-ban-do-3d`
- [ ] Để công cụ / phiên cũ không gãy ngay: `ln -s tsugamelabs/tsudev-ban-do-3d ~/projects/ban-do-3d` (symlink
  CHUYỂN TIẾP, gỡ khi bước 6 xong).
- [ ] Bộ nhớ Claude theo đường dẫn: chép `~/.claude/projects/-home-devtsuitstmy-projects-ban-do-3d/` sang
  `~/.claude/projects/-home-devtsuitstmy-projects-tsugamelabs-tsudev-ban-do-3d/` (giữ bản cũ tới khi phiên mới mở được).
- [ ] Sửa đường dẫn tuyệt đối `projects/ban-do-3d` (đếm được: `AGENTS_LOG.md` 8, `docs/HUONG_DAN_TAI_NGUYEN_3D.md` 37,
  `docs/HUONG_DAN_STUDIO_C3.md` 4) + `agents.sh`, `CLAUDE.md`; nhật ký cũ thì giữ nguyên (là hồ sơ).
- [ ] Kết thúc phiên, mở phiên mới tại thư mục mới.

### Bước 2 - Đổi tên repo GitHub
- [ ] `gh api -X PATCH repos/TsuGameLabs/ban-do-3d -f name=tsudev-ban-do-3d` rồi
  `git remote set-url origin https://github.com/TsuGameLabs/tsudev-ban-do-3d.git`.
- [ ] Mô tả repo: một câu tiếng Việt kết thúc ` | tsudev.com`; homepage `https://tsudev.com` (hoặc trang sản phẩm);
  topics có `tsudev` (`ECOSYSTEM_IDENTITY.md` mục 2.1).
- [ ] KHÔNG BAO GIỜ tạo lại repo tên `ban-do-3d` dưới `TsuGameLabs` (GitHub bỏ chuyển hướng khi tên cũ bị chiếm).

### Bước 3 - Áp bộ quy ước tsudev (theo `.standards/docs/SYNC.md` mục 3)
- [ ] `mkdir -p scripts && cp ~/projects/tsudev-standards/tsudev-standards/scripts/sync-standards.sh scripts/ &&
  ./scripts/sync-standards.sh --ref v3.5.0` (hoặc nhãn mới nhất lúc làm).
- [ ] `.gitignore` = `base.gitignore` + `node.gitignore` + phần riêng hiện có; `.standards/` vào `.prettierignore` / ESLint ignore.
- [ ] `AGENTS.md` theo mẫu `.standards/templates/AGENTS.downstream.md`: Phần A trỏ `.standards/`, Phần B = nội dung
  riêng hiện có của `CLAUDE.md` (stack, cổng kiểm, phát hành, luật). `CLAUDE.md` chỉ còn lời trỏ về `AGENTS.md`
  (thay cơ chế `dong-bo-agents-md.mjs` hiện tại - bỏ hoặc sửa cổng tương ứng trong `kiem-tra-phat-hanh`).
- [ ] `logs/STATE.md`, `logs/LOCKS.md` theo mẫu; chuyển hàng đợi / nhật ký từ `AGENTS_BOARD.md`, `AGENTS_LOG.md`,
  `AGENTS_KICKOFF.md` sang `logs/` (giữ tệp cũ dạng lưu trữ nếu cần, ghi rõ "không còn hiệu lực").
- [ ] `CHANGELOG.md`, `SECURITY.md` (trỏ `.standards/SECURITY.md`), `.github/workflows/standards.yml` (mẫu:
  `tsudev-game-kit/khung/.github/workflows/standards.yml` - gitleaks binary ghim sha256, `--ignore-gitleaks-allow`).
  Đo xem Actions có chạy được ở org `TsuGameLabs` không; nếu bị chặn vì billing thì ghi điểm lệch ở B.4 kèm kế hoạch.
- [ ] Hook pre-commit: gitleaks `--pre-commit --staged --ignore-gitleaks-allow` + `./scripts/check-standards.sh`
  (mẫu `tsudev-game-kit/khung/.githooks/pre-commit`). Org gói Free: repo private KHÔNG có secret scanning / push protection.
- [ ] `./scripts/check-standards.sh` đạt: em-dash / en-dash (trừ migration đã áp dụng - bất biến), ngày `DD/MM/YYYY`.

### Bước 4 - Nhận diện tsudev
- [ ] `<head>` mọi trang công khai (`index.html`, `tham-quan.html`, `nhung.html`) theo `ECOSYSTEM_IDENTITY.md` mục 2.2:
  tiêu đề `{Trang} - Bản đồ 3D Núi Cấm | tsudev`, `og:site_name` = `tsudev`, og-image 1200x630, canonical, manifest.
  Có thể dùng `tsudev-game-kit/tools/chuan-hoa-tsudev.py` làm mẫu (đừng chạy thẳng - repo này có bước build Vite).
- [ ] Bộ favicon / apple-touch / PWA + maskable / og-image: `SHARP_DIR=~/projects/tsudev/node_modules node
  ~/projects/tsugamelabs/tsudev-game-kit/tools/sinh-thuong-hieu.mjs ban-do-3d` sinh vào `<thu_muc>/web/` - với repo
  này hãy sửa đích sang `public/` (hoặc gửi phiếu cho `tsudev-game-kit` thêm tuỳ chọn `--dich`).
- [ ] Chân trang tsudev (dấu hiệu + `https://tsudev.com`, `© {năm} tsudev`, `/terms`, `/privacy`, Sản phẩm khác):
  mẫu `tsudev-game-kit/khung/web/shared/tsudev-chan-trang.{js,css}`; token `shared/tokens.css`.
- [ ] Hạng A (có studio đăng nhập): `AUTH_AND_ACCOUNT.md` yêu cầu danh tính tsudev (Google, GitHub, tài khoản
  tsudev). Studio hiện dùng Cloudflare Access + vai trò D1 -> ghi điểm lệch B.4 kèm kế hoạch chuyển, KHÔNG tự hạ bảo mật.

### Bước 5 - Tách khỏi hệ thống UBND (cần Q1-Q4 ở mục 5)
- [ ] **Tên miền**: hiện `3d.xanuicam.vn` (174 chỗ), `studio3d.xanuicam.vn` (59), `trungtamdieuhanh.xanuicam.vn` (28),
  `api.xanuicam.vn` (12), `quantri.`/`thu.`/`thongtin.`/`nang-cap-studio3d.xanuicam.vn`. Chuyển sang tên miền tsudev
  (Q1), đưa tên miền vào MỘT nguồn cấu hình (không rải chuỗi), cập nhật CSP `connect-src`, `frame-ancestors`, CORS.
- [ ] **Cloudflare**: Pages `ubnd-3d` -> `tsudev-ban-do-3d`, `ubnd-3d-studio` -> `tsudev-ban-do-3d-studio`; Worker
  `ban-do-3d-api`, `ban-do-3d-phong`, D1 `ban-do-3d` giữ tên được (không chứa UBND) nhưng kiểm tài khoản Cloudflare
  sở hữu (Q3). Chuyển đổi kiểu song song: dựng bản mới -> kiểm bằng tệp CHỈ có ở bản mới -> chuyển DNS -> bản cũ trả
  301 về tên miền mới một thời gian (nếu phía UBND đồng ý) -> gỡ.
- [ ] **Nhúng vào UBND**: `public/_headers` cho trang `/nhung` được đặt trong iframe từ nguồn UBND
  (`trungtamdieuhanh.xanuicam.vn`); phía ubnd đang dùng: `frontend/src/components/banDoXa/*`,
  `frontend/public-trungtamdieuhanh/_headers`, migration `223_dia_danh_ban_do_3d.sql`, `224_don_vi_ban_do_3d.sql`,
  `227_cau_hinh_tro_choi_3d.sql`. Theo Q2: gỡ nguồn UBND khỏi `frame-ancestors` (cắt) HOẶC giữ dưới dạng khách hàng
  ngoài khai qua cấu hình (không gắn cứng tên UBND trong mã). Dù chọn gì, `MUST` báo trước phiên `ubnd` (phiếu vào
  `~/projects/ubnd/logs/handover/` hoặc nơi repo đó quy định + SendMessage) để tính năng bản đồ của họ không gãy im lặng.
- [ ] **Dữ liệu D1**: rà bảng địa danh / đơn vị / câu nói / gói thế giới / tài khoản studio / nhật ký kiểm toán:
  bỏ dữ liệu thuộc tổ chức UBND (danh sách đơn vị hành chính nội bộ, tài khoản / email cán bộ, vai trò, nhật ký có
  danh tính). Địa danh địa lý công khai (núi, hồ, chùa) giữ được. Migration mới `000N_...sql` + mã băm `MA_BAM.txt`
  (migration cũ BẤT BIẾN). Cloudflare Access: chính sách cho nhóm cán bộ UBND -> chuyển sang danh tính tsudev.
- [ ] **Mã + tài liệu**: `git grep -iE "ubnd|xanuicam|uỷ ban|ủy ban|UBND"` hiện chạm 51 tệp `src/`, 33 `tools/`, 33
  `docs/`, 12 `workers/`, cùng `package.json`, `README.md`, `LICENSES.md`, `QUYET_DINH.md`, `HUONG_DAN.md`... Viết lại
  thành tsudev; tài liệu kế hoạch cũ chỉ là hồ sơ lịch sử thì chuyển ra ngoài repo (Q4) thay vì sửa nội dung.
- [ ] **Tệp UBND nằm trong thư mục repo nhưng bị ignore** (không vào git nhưng vẫn nằm cùng dự án):
  `20260912-...md`, `20261014-KE-HOACH-BAO-MAT-WORLD-EDITOR-3D-XANUICAM.md`, `20261018-...`, `20261019-...`,
  `20261021-...`, `20261022-...`, `20261026-...(Studio Núi Cấm 3D).md`, `20261027-SPEC-SEC-2026-V2-...-ubnd.md`,
  `docs/tai-lieu-goc/`, `nang-cap-studio3d.xanuicam.vn-studio/`. Chuyển ra `~/projects/ubnd/` (đúng chủ) hoặc kho
  lưu trữ ngoài repo; tài liệu nào còn giá trị kỹ thuật cho game thì viết lại thành tài liệu tsudev trong `docs/`.
- [ ] Thêm vào cổng kiểm của repo một bước chặn dấu vết quay lại (mẫu: mục 8 của
  `tsudev-game-kit/khung/tools/kiem-tra.mjs`).

### Bước 6 - Hoàn tất
- [ ] Gỡ symlink chuyển tiếp `~/projects/ban-do-3d`; gỡ bộ nhớ Claude cũ.
- [ ] Cập nhật `tsudev-game-kit/danh-muc.json` (tên miền thật, `khung_dong_bo` nếu muốn dùng khung) - qua phiếu cho
  phiên giữ `tsudev-game-kit` hoặc tự sửa nếu không ai khoá (`logs/LOCKS.md` của repo đó).
- [ ] Điền mục 7 của phiếu này.

## 3. File liên quan / đang khóa

| Đường dẫn | Lý do | Còn khóa? |
| --- | --- | --- |
| (cả repo) | phiên `ban-do-3d-b9` đang làm `st3-luong-b` | phiên nhận tự quyết |

## 4. Yêu cầu gửi agent đang giữ khóa

- **Cần thay đổi gì**: mục 2, bước 1-6.
- **Vì sao**: thống nhất mọi game tsudev về `~/projects/tsugamelabs/` + bộ quy ước tsudev; tách hẳn khỏi UBND.
- **Tiêu chí hoàn thành**:
  - Repo ở `~/projects/tsugamelabs/tsudev-ban-do-3d`, remote `TsuGameLabs/tsudev-ban-do-3d`.
  - `./scripts/check-standards.sh` và `./scripts/sync-standards.sh --check` đạt; cổng `kiem-tra-phat-hanh` đạt.
  - `git grep -iE "ubnd|xanuicam|uỷ ban|ủy ban"` = 0 dòng ngoài migration đã áp dụng (bất biến) và các ngoại lệ có
    ghi chép ở `AGENTS.md` B.4.
  - Production phục vụ từ tên miền tsudev, bản cũ (nếu còn) chỉ chuyển hướng; không còn dữ liệu / tài khoản UBND trong D1
    và Cloudflare Access.
  - Phía ubnd đã được báo và xác nhận phương án nhúng (Q2).

## 5. Cảnh báo và quyết định quan trọng

**Cần chủ project quyết định (hỏi trước bước 3):**

- **Q1 - Tên miền**: đề xuất `ban-do-3d.tsudev.com` (game) + `studio-ban-do-3d.tsudev.com` (studio), cùng khuôn
  `<id>.tsudev.com` với 5 game kia; cần DNS ở vùng `tsudev.com`.
- **Q2 - UBND còn dùng bản đồ 3D không**: (a) cắt hẳn - gỡ nhúng, ubnd tự xử lý tính năng `banDoXa`; (b) giữ UBND như
  khách hàng ngoài - nhúng qua cấu hình, không chia sẻ dữ liệu / tài khoản. Chưa có quyết định thì KHÔNG gỡ
  `frame-ancestors` trên production.
- **Q3 - Tài khoản Cloudflare**: Pages / Workers / D1 hiện nằm ở tài khoản nào; có chuyển sang tài khoản tsudev không.
- **Q4 - Lịch sử git**: repo được chuyển từ `xanuicam/ban-do-3d` nên lịch sử chứa mã, tài liệu, tên miền UBND. 5 game
  kia đã bắt đầu lại từ một commit sạch. Với repo này (lịch sử dài, nhiều PR, `.git` 121 MB) cần chủ project chọn: giữ
  lịch sử (repo private) hay làm lại sạch (mất lịch sử PR / blame). Force-push bị bộ phân loại chặn - chủ project tự
  chạy lệnh `!`.

**Bẫy đã biết:**

- Đừng chuyển thư mục khi dev server / bài thử đang chạy, và đừng làm trong phiên đang mở tại thư mục đó (cwd mất).
- Migration D1 và migration của ubnd là BẤT BIẾN - không sửa kể cả gạch ngang; viết migration mới.
- CSP: không nới để chữa lỗi (bài học KTX2 16/10). Đổi tên miền phải sửa đồng thời `connect-src` (wss phòng nhiều người).
- Đo bản đang phục vụ bằng tệp CHỈ có ở bản mới, đừng tin mã 200.
- `gh`: chạy `gh api user -q .login` trước mọi gh / push (tài khoản dùng chung).

## 6. Trạng thái cổng kiểm

- [ ] `./scripts/check-standards.sh` đạt
- [ ] Lint và test đạt (`npm run kiem-tra-phat-hanh`)
- [ ] `git status` sạch ngoài phạm vi bàn giao

## 7. Kết quả xử lý (agent nhận điền sau khi thực hiện)

- 12/11/2026 (phiên `agent-luong-b`, ST3): **Bước 0 - phần 1 XONG**. `st3-luong-b` đã commit + PR #50 merge vào `main`
  (v0.46.0), studio đã phát hành từ `main`, làn `studio` đã trả (`./agents.sh xong`), dev server của phiên đã tắt, không
  còn bài thử chạy. `main` sạch (chỉ còn tệp chưa track: phiếu này + thư mục `log` có sẵn).
- Bước 0 - phần 2 (Q1-Q4) và bước 1-6: CHƯA làm - đang chờ chủ project trả lời Q1-Q4 và cho phép bắt đầu (đổi tên repo /
  chuyển thư mục là việc khó đảo ngược; bước 1 phải làm từ một phiên KHÔNG mở tại `~/projects/ban-do-3d`).
- `frame-ancestors` / tên miền production: chưa đụng (chờ Q2 + báo phiên ubnd).
