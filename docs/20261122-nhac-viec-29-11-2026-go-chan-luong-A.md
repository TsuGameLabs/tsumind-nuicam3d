# Nhắc việc 29/11/2026 - gỡ chặn luồng A

> Lập 22/11/2026 bởi phiên `agent-luong-a` (thư mục chính, máy `tsudev-FMVNP5NE`).
> Lý do lập: người dùng uỷ quyền chạy hết luồng A tự động, nhưng đo ngày 22/11/2026 thì **cả ba phase còn lại của
> luồng A đều bị chặn**, không phải vì thiếu người làm mà vì thiếu điều kiện tiên quyết. File này ghi đúng những
> việc **NGƯỜI DÙNG** phải thao tác để mở khoá, để ngày **29/11/2026** nhắc lại.

## 1. Luồng A còn lại gì (theo `./agents.sh tiep A` ngày 22/11/2026)

Nguyên văn kết quả: `✓ Luồng A HẾT việc làm được lúc này.`

| Phase | Làn cần giữ | Vì sao chưa làm được (đo 22/11/2026) |
|---|---|---|
| **G4** | `tro-choi` | Đang có phiên SỐNG làm ở worktree `tsudev-nuicam3d-G4` (nhánh `g4-luong-a`, khoá `tro-choi` + `tep-bay-da-gap` + `tep-ke-hoach-11-11` giữ từ 21/11/2026, cây làm việc còn sửa dở `index.html`, `src/gioi-thieu.*`, `src/loi/gioi-thieu-muc.ts`). Luật vàng 2 `docs/LAM_VIEC_SONG_SONG.md`: làn đang bị giữ thì KHÔNG chen. |
| **CT1** | `tro-choi` | Chờ **CT1m** (luồng C, làn `tai-nguyen`) + làn `tro-choi` đang bị G4 giữ. |
| **CT2b** | `tro-choi` + `tai-nguyen` | Chờ **CT2m** (luồng C, làn `tai-nguyen`) + làn `tro-choi` đang bị G4 giữ. |

Nghĩa là: **kể cả khi CT1m / CT2m xong, luồng A vẫn phải đợi G4 trả làn `tro-choi`.** G4 là nút cổ chai duy nhất
cho cả ba phase.

## 2. Ai làm việc gì (nhắc 29/11/2026)

> **CẬP NHẬT 22/11/2026 (lượt 2) - NGƯỜI DÙNG ĐÃ UỶ QUYỀN THÊM.** Hai việc ở mục 2.1 dưới đây TRƯỚC đó xếp là
> "việc người dùng"; nay người dùng uỷ quyền cho **phiên `/luong A` kế tiếp tự làm** (xem phiếu bàn giao mới nhất
> `./agents.sh inbox agent-luong-a`). Việc còn lại thật sự cần người dùng: mục 2.2 và mục 2.3.

### 2.1. ĐÃ UỶ QUYỀN cho phiên `/luong A` kế tiếp tự làm (không chờ người dùng)

**(A) Tự xác nhận phiên G4 còn sống hay đã chết, rồi tự gỡ khoá treo nếu đã chết.**

Uỷ quyền này THAY cho yêu cầu "người dùng xác nhận" của luật vàng 7 `docs/LAM_VIEC_SONG_SONG.md`, CHỈ cho ba khoá
của G4 (`tro-choi`, `tep-bay-da-gap`, `tep-ke-hoach-11-11`) và CHỈ khi hội đủ bằng chứng dưới đây.

Cách xác nhận (phải chạy HẾT, ghi kết quả vào nhật ký trước khi gỡ):
```bash
ps aux | grep -c "[c]laude"                 # đếm phiên Claude đang sống trên máy
ls /run/user/1000/cc-socks/                 # mỗi phiên sống một socket <PID>.sock
git -C ../tsudev-nuicam3d-G4 status --short  # cây G4 còn sửa dở gì
git -C ../tsudev-nuicam3d-G4 log -1 --format='%ci %s'
./agents.sh claims                           # ngày giữ khoá
```
Kết luận **CÒN SỐNG** nếu có một PID `claude` khác (ngoài phiên đang chạy) và socket của nó còn trong
`cc-socks/`: khi đó **ĐỪNG gỡ gì**, nhắn cho phiên đó bằng `SendMessage` tới
`uds:/run/user/1000/cc-socks/<PID>.sock` hỏi còn làm G4 không, rồi chuyển sang mục (B) + (C) trong lúc chờ.

Kết luận **ĐÃ CHẾT** nếu KHÔNG có PID `claude` nào khác và không có socket nào khác. Khi đó:
1. **Cứu việc dở TRƯỚC** - 22/11/2026 cây `../tsudev-nuicam3d-G4` (nhánh `g4-luong-a`) còn sửa dở trang giới
   thiệu, CHƯA commit: `index.html`, `src/gioi-thieu.css`, `src/gioi-thieu.ts`, `src/loi/gioi-thieu-chu.ts`,
   `src/loi/__tests__/{dot-8-p2,gioi-thieu,x1-thiet-ke}.test.ts` (sửa) + `src/anh/gioi-thieu/`,
   `src/loi/gioi-thieu-muc.ts`, `src/loi/__tests__/g4-gioi-thieu.test.ts`, `tools/thu/{anh-gioi-thieu,dot-g4}.mjs`
   (mới). **TUYỆT ĐỐI KHÔNG `git worktree remove` khi chưa commit** - mất hết việc G4.
   Làm: `git -C ../tsudev-nuicam3d-G4 add -A && git -C ../tsudev-nuicam3d-G4 commit` (đừng rebase / switch trong
   cây đó), rồi cân nhắc làm tiếp G4 ngay trên cây đó thay vì bắt đầu lại từ đầu.
2. Gỡ khoá: `./agents.sh release tro-choi --ep` + `release tep-bay-da-gap --ep` +
   `release tep-ke-hoach-11-11 --ep`.
3. Ghi nhật ký `./agents.sh log '...'` nêu rõ bằng chứng đã đo và đã gỡ khoá nào.

> **LƯU Ý RIÊNG VỀ G4 - phase này KHÔNG tự chạy hết được.** Kế hoạch 11/11 mục 5 dòng G4 ghi "đầu phase HỎI mẫu",
> và phiếu `HG3D-1121-214129` (21/11, vẫn MỞ - đừng đóng hộ) cũng ghi "G4 - DAU PHASE PHAI HOI NGUOI DUNG".
> Nghĩa là dù đã gỡ được khoá, muốn làm G4 vẫn phải **hỏi người dùng về mẫu trang giới thiệu** trước khi sửa mã -
> trừ khi phiên đã chết có ghi sẵn câu trả lời trong nhật ký / commit của cây `../tsudev-nuicam3d-G4` (kiểm
> `git -C ../tsudev-nuicam3d-G4 log -3` và phần đang sửa dở). Nếu phải hỏi mà người dùng chưa trả lời thì
> **đừng dừng cả phiên**: làm (B) cài Blender + (C) bộ kiểm trước, rồi mới hỏi.

**(B) Tự cài Blender vào `~/tools/blender/` để người dùng chạy được `/luong C` (CT1m / CT2m).**

Đo 22/11/2026 trên máy `tsudev-FMVNP5NE`: **không có Blender và không có cả `~/tools/`** - bộ công cụ dựng từ
13/10/2026 nằm ở MÁY KHÁC. Ràng buộc đã đo:
- `sudo` **đòi mật khẩu** (`sudo -n true` thất bại) -> **KHÔNG được** `apt install blender`, **KHÔNG** `flatpak`
  bản `system` (remote `flathub` đang là `system`). Agent không có cách nhập mật khẩu -> đừng thử.
- Cách đúng = đúng cách `tools/blender/README.md` đã làm 13/10/2026, **không cần sudo**: tải **Blender 4.2 LTS**
  bản Linux x64 từ `download.blender.org`, kiểm `sha256`, giải nén vào `~/tools/blender/`, rồi tạo
  `~/tools/blender/blender.sh` đặt `LD_LIBRARY_PATH` và gọi Blender (biến `BLENDER` đổi được đường dẫn này).
  Thiếu thư viện hệ thống (`libSM`, `libICE`, `libXi`...) thì `apt-get download <gói>` + `dpkg -x` vào
  `~/tools/blender/libs` - cả hai lệnh này KHÔNG cần root.
- Phương án dự phòng nếu không tải được: `flatpak install --user flathub org.blender.Blender` (phải thêm remote
  `--user` trước: `flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo`).
- Kiểm xong: `~/tools/blender/blender.sh -b --version` và dựng thử MỘT mô hình có sẵn
  (`~/tools/blender/blender.sh -b --python tools/blender/thot-not.py -- /tmp/thu-blender /tmp/xem.png`) rồi so
  với `.glb` tương ứng trong `tai-nguyen-goc/models/` - **đừng** chạy cả `npm run mo-hinh` (khoảng 5 phút, dựng lại
  mọi thứ, và sẽ ghi vào `tai-nguyen-goc/`).
- **MPFB2 + gói MakeHuman CC0 (280 MB)**: CHỈ cần cho `tools/blender/nhan-vat.py` (nhân vật người).
  CT1m (cabin, trụ, ga, dây cáp) và CT2m (máng trượt, toà nhà, mái che, ghế, phao) KHÔNG cần -> **bỏ qua**,
  chỉ cài khi nào thật sự phải dựng lại nhân vật.
- Làn: đây là `tai-nguyen`. Cài phần mềm vào `$HOME` thì KHÔNG đụng tệp nào trong repo nên không cần giữ làn;
  nhưng nếu có sửa gì trong `tools/blender/` thì phải `./agents.sh claim tai-nguyen <phase>` trước.

**(C) Toàn quyền mở trình duyệt / chạy bộ kiểm hoàn chỉnh theo file này.**

Người dùng đã uỷ quyền agent tự chạy, không phải xin phép từng lượt:
```bash
eval "$(./agents.sh cong)"      # cổng dev riêng cho worktree
npm run dev                     # nền; nhớ tắt theo PID khi xong
./agents.sh chay npm run kiem-tra-phat-hanh                    # cổng duy nhất truoc phat hanh
CHROME=~/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome \
  GOC=http://localhost:3010 ./agents.sh chay node tools/thu/<bai>.mjs
```
Bẫy phải nhớ (đã trả giá): `chromium-1254` mới là bản CÓ trên máy này (`CLAUDE.md` ghi 1243 - KHÔNG còn);
`./agents.sh chay` tự đổi `GOC` sang 3012 khi 3010 đang chạy nên phải truyền `GOC` tay; KHÔNG sửa `src/` /
`public/` giữa lượt thử (Vite nạp lại = hỏng giả); KHÔNG chạy chồng hai lượt Chromium; phải đóng `p.context()`
cuối mỗi nhóm và KHÔNG `p.reload()` giữa bài; vitest flake đồng hồ giả ở `sec2-an-ninh-truc-tiep` đã sửa
20/11 nhưng gặp lại thì tắt dev server rồi chạy lại.

### 2.2. Việc CHỈ người dùng làm được (nhắc 29/11/2026)

1. **Merge PR #121** (https://github.com/TsuGameLabs/tsumind-nuicam3d/pull/121) - tài liệu nhắc việc này.
   Lệnh `gh pr merge` của phiên 22/11 bị trình phân loại quyền chặn.
2. **Chạy `/luong C`** sau khi agent cài xong Blender (mục 2.1 B) - CT1m rồi CT2m. Cài được thì luồng A mới có
   CT1 / CT2b để làm.
3. **Nếu muốn dùng `apt install blender`** thì tự chạy (cần mật khẩu sudo): `! sudo apt install blender`
   (bản kho Ubuntu noble là 4.0.2, CŨ hơn 4.2 LTS mà `tools/blender/README.md` chốt - nên ưu tiên để agent
   cài bản 4.2 vào `~/tools/blender/`).

### 2.3. Việc tồn KHÁC đã phát hiện (không thuộc luồng A, nhưng đừng để rơi)

4. **CT2a còn nợ thao tác studio** (ghi ở mục 6 kế hoạch 11/11, phase CT2a XONG 13/11/2026):
   vào studio, chọn ghim **KDL Lâm Viên Núi Cấm** -> **Áp bố cục mẫu** -> gửi duyệt / xuất bản.
   Chưa làm thì bố cục Công viên nước Thanh Long chưa lên dữ liệu thật.

5. **SEC4-sua: một commit chưa merge.** Nhánh `origin/sec4-sua-cron` có đúng 1 commit `229e3ef`
   ("SEC4 mot cron chia luot - goi Free het 5 cron / tai khoan (10072)"), **không có PR, không vào `main`**.
   Sửa `workers/api/` (wrangler.toml, index.ts, niem-phong.ts), `src/loi/san-sang.ts`, `src/studio/`, docs, vitest
   `sec4-niem-phong-san-sang`. Phiên luồng B (làn `api` + `studio`) tiếp theo PHẢI rà soát lại (chưa ai kiểm cổng
   trên commit đó) rồi merge.

6. **SEC2-flake - ĐANG CÓ PHIÊN KHÁC KHÉP, đừng chen.** Nhánh `sec2-flake-dong-ho-gia` ở **thư mục chính** giữ
   khoá `api` + `tai-lieu` từ 20/11/2026. Chiều 22/11/2026 có một phiên **`/luong B` chạy song song TRONG CÙNG
   thư mục chính** đó, đã commit `b91ded1` (5 tệp: `workers/api/src/truc-tiep.ts`,
   `src/loi/__tests__/sec2-an-ninh-truc-tiep.test.ts`, `docs/BAY_DA_GAP.md`, `AGENTS_BOARD.md`, `AGENTS_LOG.md`)
   và nói sẽ rebase `origin/main` -> cổng -> PR -> merge, rồi chạy tiếp luồng B (SEC4-sua -> SEC5 -> E4 -> E5 -> E6).
   -> Phiên `/luong A` kế tiếp **PHẢI dùng worktree riêng** (`./agents.sh bat-dau ... --worktree`), **KHÔNG**
   commit / checkout / switch / rebase trong thư mục chính (luật vàng 6). Kiểm đã khép chưa:
   `git ls-remote origin refs/heads/sec2-flake-dong-ho-gia` + `./agents.sh claims`.
   Lưu ý bản vá phiên bản `package.json` 0.79.0 -> 0.79.1 của SEC2-flake KHÔNG còn trong cây (đo 22/11);
   `main` nay đã là **0.81.0** sau khi ST5g + ST10g merge.

## 3. Cách kiểm lại nhanh ngày 29/11/2026

```bash
./agents.sh brief                  # xem khoá làn còn treo không
./agents.sh claims                 # ai đang giữ tro-choi / api / tai-lieu
./agents.sh inbox agent-luong-a     # phiếu bàn giao (uỷ quyền ở mục 2.1 ghi trong đó)
./agents.sh tiep A                 # in ra phase thay vì "HẾT việc" = đã gỡ xong
~/tools/blender/blender.sh -b --version          # Blender đã cài chưa (KHÔNG phải `which blender`)
ps aux | grep -c "[c]laude"; ls /run/user/1000/cc-socks/   # còn phiên nào sống
git ls-remote origin refs/heads/sec4-sua-cron    # commit 229e3ef đã merge chưa
```

## 4. Lịch sử file này

**Phiên 22/11/2026 lượt 1** - KHÔNG sửa mã, KHÔNG phát hành, KHÔNG chen làn của G4. Chạy khởi động theo
`AGENTS_KICKOFF.md`, đo nguyên nhân chặn của cả ba phase luồng A, lập file nhắc việc này (PR #121).

**Phiên 22/11/2026 lượt 2** - người dùng uỷ quyền thêm: chuyển việc (A) xác nhận / gỡ khoá G4 và (B) cài Blender
từ "việc người dùng" sang **phiên `/luong A` kế tiếp tự làm**, kèm (C) toàn quyền mở trình duyệt + chạy bộ kiểm
hoàn chỉnh. Đo thêm: `sudo` đòi mật khẩu nên KHÔNG cài Blender bằng `apt` / `flatpak` bản `system` được; cách
không cần sudo là tải bản 4.2 LTS vào `~/tools/blender/` theo `tools/blender/README.md`. Ghi cả vào phiếu bàn
giao mới cho `agent-luong-a` (mục 2.1) để phiên sau đọc là làm được ngay.
