# Làm việc SONG SONG - nhiều máy / nhiều terminal Agent AI (K1, 11/11/2026)

> MỘT NGUỒN cho: khoá làn, bảng làn từng phase, luồng song song, quy trình phát hành không đè nhau. Công cụ: `./agents.sh`
> (`./agents.sh help`). Kế hoạch nội dung phase: `docs/ke-hoach/KE_HOACH_NANG_CAP_11_11.md` mục 5.

## 1. Bảy luật vàng
1. **Mỗi máy / terminal làm ĐÚNG MỘT phase.** Bắt đầu bằng `./agents.sh bat-dau` (tự `git fetch`, giữ làn trên origin, tạo
   nhánh MỚI từ `origin/main` mới nhất). Không bao giờ làm tiếp trên nhánh cũ / `main` cục bộ chưa pull.
2. **Làn là khoá TOÀN CỤC** (nhánh `khoa/<làn>` trên GitHub, lấy NGUYÊN TỬ - đã thử 3 máy giành cùng lúc: đúng một máy thắng).
   Làn đang bị giữ = chọn phase khác (mục 3), KHÔNG chen.
3. **Merge trước, phát hành sau.** Production (`3d.` / `studio3d.`) CHỈ deploy từ đúng `origin/main` sau merge -
   `./agents.sh phat-hanh` từ chối mọi thứ khác. Lý do: Pages tải thẳng = bản deploy sau ĐÈ HẾT bản trước; deploy từ nhánh
   thiếu code máy kia đã merge là xoá mất tính năng của máy kia trên production. Nhánh chỉ được `--xem-truoc`.
4. **Trước merge phải chứa `origin/main` mới nhất** (`git rebase origin/main`, chạy lại cổng) - `./agents.sh truoc-merge` kiểm.
5. **Việc nặng xếp hàng theo máy**: `./agents.sh chay <lệnh>` (vitest, build, `kiem-tra-phat-hanh`, bài thử Chromium, Blender)
   dùng chung `/tmp/ban-do-3d-nang.lock` cho mọi terminal / worktree trên máy đó. Máy không card đồ hoạ: hai lượt Chromium cùng
   lúc = cả hai hỏng giả.
6. **Nhiều terminal trên CÙNG máy = mỗi terminal một WORKTREE** (`bat-dau ... --worktree`) + cổng dev riêng
   (`eval "$(./agents.sh cong)"`). Hai agent chung một thư mục = đổi nhánh dưới chân nhau, Vite nạp lại giữa bài thử.
7. **Xong phase là trả làn** (`./agents.sh xong`) SAU khi merge + phát hành + ghi nhật ký. Máy chết giữa chừng để lại khoá treo:
   CHỈ gỡ khi người dùng xác nhận máy kia đã dừng: `./agents.sh release <làn> --ep`.

## 2. Làn = vùng mã sở hữu
| Làn | Thư mục / tệp sở hữu |
|---|---|
| `tro-choi` | `src/tro-choi/`, `src/the-gioi/`, `src/giao-dien/`, `src/dieu-khien/`, `src/am-thanh/`, `src/main.ts`, `tham-quan.html`, `src/tham-quan.css`, `index.html`, `src/gioi-thieu.*`, `public/` (trừ `_headers`, `_routes.json`, `models/`) |
| `studio` | `src/studio/`, `studio.html`, `quan-tri.html`, `studio-pages/`, `vite.studio.config.ts` |
| `api` | `workers/api/` (cả `migrations/` + `MA_BAM.txt`), `functions/`, `public/_headers`, `public/_routes.json` |
| `phong` | `workers/phong/` (phòng nhiều người, Durable Objects) |
| `tai-nguyen` | `tools/blender/`, `tools/tai-nguyen/`, `public/models/` (Blender chạy lâu - một máy một lượt) |
| `tai-lieu` | phase CHỈ tài liệu / kế hoạch / công cụ (`docs/`, `tools/kiem-tra/`, `agents.sh`) |
| `deploy-game`, `deploy-studio` | giữ TỰ ĐỘNG bởi `phat-hanh` trong lúc deploy |
| `tep-<tên>` | khoá MỘT tệp chéo làn ngắn hạn, vd `tep-thuy-van` khi phase làn `api` cần sửa `src/loi/thuy-van.ts` |

- `src/loi/` (lõi thuần) DÙNG CHUNG: thêm tệp mới thoải mái; sửa tệp có sẵn mà làn khác cũng đụng -> `claim tep-<tên>` trong lúc
  sửa, merge sớm.
- TỆP NÓNG (`truoc-merge` cảnh báo khi đụng): `src/main.ts`, `src/tro-choi/vong-lap.ts`, `src/the-gioi/dung-the-gioi.ts`,
  `tham-quan.html`, `src/tham-quan.css`, `studio.html`, `src/studio/main.ts`, `src/studio/ngu-canh.ts`, `src/loi/the-gioi-patch.ts`,
  `src/loi/tu-dien-en.ts`, `package.json`, `public/_routes.json`, `public/_headers`, `studio-pages/_routes.json`,
  `workers/api/src/index.ts`, `workers/phong/src/index.ts`, `vite.config.ts`. Đụng tệp nóng thì giữ diff nhỏ, merge ngay khi
  xong, không để nhánh sống qua đêm.

## 3. Phase -> làn và LUỒNG song song
Phase chéo làn đã TÁCH (11/11) để mỗi phần chỉ cần một làn chính: phần studio / máy chủ ở luồng B, phần dựng trong trò chơi
(hậu tố `g`) ở luồng A; mô hình Blender (hậu tố `m`) ở luồng C làm trước.

| Phase | Làn giữ | Cần merge trước | Ghi chú |
|---|---|---|---|
| U1, U2, U3, U4, VL1, CAM1, AS1, TT1, NPC1, NPC2, G4 | `tro-choi` | (theo thứ tự luồng A) | U4 đổi `_headers` -> thêm `api` lúc sửa tệp đó |
| NV1, MP1, MP2 | `tro-choi` + `phong` | MP2 cần MP1 | |
| ST1, ST2, ST3, ST10, E4-E6, CT2a | `studio` | ST2 cần ST1 | ST3 cần sửa bộ dựng `src/the-gioi/` -> `tep-<tên>` |
| AN-A, AN-B, SEC1, ST6, ST7, ST8, ST9, ST11, SEC2, SEC3, SEC4 | `api` + `studio` | SEC2-4 nối nhau; ST9 cần ST7 | AN-A / AN-B sửa phần trò chơi nhỏ -> `tep-<tên>`; SEC2 thêm `phong` (DO TramAnNinh) |
| SEC5 | `tai-lieu` + `api` | | |
| ST4g, ST5g, ST6g, ST10g | `tro-choi` | ST4 / ST5 / ST6 / ST10 tương ứng | phần trò chơi dựng dữ liệu mà studio đã xuất |
| ST4, ST5 | `studio` | | dạng patch mới + công cụ vẽ; trò chơi bỏ qua kiểu lạ tới khi có `g` |
| CT1m, CT2m | `tai-nguyen` | | Blender theo video, KHÔNG đụng `src/` |
| CT1 | `tro-choi` | CT1m (+ ST8 để đọc giá; chưa có thì giá mặc định) | |
| CT2b | `tro-choi` + `tai-nguyen` | CT2a, CT2m | |

### Luồng gợi ý (2-3 máy)
| Lượt | Máy 1 - LUỒNG A (`tro-choi`, `phong`) | Máy 2 - LUỒNG B (`studio`, `api`) | Máy / terminal 3 - LUỒNG C (`tai-nguyen`, tuỳ) |
|---|---|---|---|
| 1 | U1 | ST1 | CT1m |
| 2 | U2 | ST2 | CT1m |
| 3 | U3 | ST3 | CT2m |
| 4 | U4 | AN-A | CT2m |
| 5 | VL1 | AN-B | - |
| 6 | CAM1 | SEC1 | |
| 7 | AS1 | ST7 | |
| 8 | TT1 | ST8 | |
| 9 | NPC1 | ST9 | |
| 10 | NV1 | ST6 | |
| 11 | MP1 | ST4 | |
| 12 | MP2 | ST5 | |
| 13 | NPC2 | CT2a | |
| 14 | ST6g | ST10 | |
| 15 | ST4g | ST11 | |
| 16 | ST5g | SEC2 | |
| 17 | CT1 | SEC3 | |
| 18 | CT2b | SEC4 | |
| 19 | ST10g | SEC5 | |
| 20 | G4 | E4 -> E5 -> E6 | |
Sau đó: O3 -> ... -> N1b (một máy, theo kế hoạch cũ). Luồng nào xong trước thì lấy việc ĐẦU hàng đợi của luồng kia mà làn
còn trống. Chỉ có MỘT máy thì làm theo thứ tự chung ở kế hoạch mục 5.

## 4. Quy trình một phase (lệnh)
```bash
git switch main && git pull --ff-only          # chỉ để đọc board / phiếu mới nhất
./agents.sh brief && ./agents.sh claims && ./agents.sh inbox agent-game && ./agents.sh runners
./agents.sh bat-dau U1 u1-hud-nhan tro-choi    # (+ --worktree nếu máy này đã có terminal khác đang làm)
eval "$(./agents.sh cong)"                      # cổng dev riêng: CONG_DEV / CONG_STUDIO / GOC
npm run dev &                                   # ghi PID để tắt ĐÚNG tiến trình của mình
# ... sửa mã + vitest ...
./agents.sh chay npx vitest run <tệp>           # việc nặng luôn qua `chay`
./agents.sh chay node tools/thu/dot-u1.mjs      # (CHROME=... như CLAUDE.md)
git fetch && git rebase origin/main             # nhận phần máy kia đã merge; xung đột: sửa, KHÔNG xoá phần của máy kia
npm version minor --no-git-tag-version          # đặt phiên bản SAU rebase (lớn hơn main)
./agents.sh chay npm run kiem-tra-phat-hanh
# ghi mục 6 kế hoạch (SAU rebase) + ./agents.sh log '...' + handoff; commit đúng đường dẫn
./agents.sh truoc-merge && git push -u origin HEAD && gh pr create --base main ...
gh pr merge <số> --merge                        # rồi:
git switch main && git pull --ff-only && ./agents.sh phat-hanh game   # (studio: phat-hanh studio)
./agents.sh xong                                # trả mọi làn; tắt dev server theo PID; worktree: git worktree remove <dir>
```
- Worker / D1: NGƯỜI DÙNG chạy, CHỈ từ `main` đã pull (`workers/phong` trước `workers/api`). Ghi lệnh vào PR.
- Cập nhật bảng Tiến độ (kế hoạch mục 6) và `QUYET_DINH.md` ngay trước merge, sau rebase - để không xung đột với máy kia.

## 5. Xung đột thường gặp
| Tình huống | Cách xử lý |
|---|---|
| `AGENTS_LOG.md` hai máy cùng ghi | `.gitattributes` `merge=union` - git tự gộp cả hai dòng khi rebase / merge (đã thử). |
| Phiên bản `package.json` trùng | Đặt SAU rebase: lấy phiên bản `main` + 1 MINOR; `truoc-merge` chặn khi không lớn hơn. |
| Migration D1 trùng số `000N` | `truoc-merge` chặn; nhánh merge SAU đổi tên sang số kế tiếp + dòng `MA_BAM.txt` (an toàn vì D1 chỉ apply sau merge). |
| Hai máy cùng sửa tệp nóng | Rebase, giữ CẢ HAI thay đổi, chạy lại cổng; lần sau claim `tep-<tên>`. |
| Khoá làn treo (máy tắt / phiên chết) | Hỏi người dùng -> `./agents.sh release <làn> --ep` -> ghi nhật ký. |
| Deploy bị từ chối "chỉ từ origin/main" | Đúng thiết kế: merge PR trước, `git pull --ff-only` trên `main`, rồi `phat-hanh`. |
| `phat-hanh` báo máy khác đang deploy | Chờ máy kia xong (khoá `deploy-*` tự trả), chạy lại - bản của bạn ĐÃ chứa code máy kia vì deploy từ `main`. |
| Board `AGENTS_BOARD.md` xung đột | Board chỉ chứa lock cục bộ + lưu ý: lấy bản `main`, thêm lại dòng của mình. |
| Cổng 3010 bận | `eval "$(./agents.sh cong)"` (Vite `strictPort` đọc `CONG_DEV`; bài thử đọc `GOC`). |
