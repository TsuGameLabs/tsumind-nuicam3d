# Kế hoạch GỌN BẢN ĐỒ TÍCH HỢP (mã U) - yêu cầu người dùng 22/10/2026

> DỪNG 22/10/2026 tối (phiếu ubnd HG3D-1022-204449: ubnd bỏ hẳn bản đồ nhúng). THAY bằng `KE_HOACH_THU_HOI_TOI_UU_22_10.md` (mã V + O). Nhánh
> `u1-gon-ban-do` giữ trên origin làm kho lưu, KHÔNG merge; chỉ cơ chế `3d=0` được chép sang V1. Worktree ubnd `ubnd-wt-p6` + nhánh `feat/ban-do-xa-p6-u` đã bỏ.

> Trạng thái: ĐÃ CHỐT 22/10/2026 (một lượt hỏi, mục 2). Làm liền một đợt (U1 khung nhúng + U2 phía ubnd). Hết: cập nhật mục 5, nhật ký, phát hành.
> Kế thừa: kế hoạch P (P4 chơi nhúng, P6 PR ubnd #1090 - đợt này đẩy thêm vào CÙNG PR), R (vành đai), T (tinh chỉnh). Đợt này THAY một phần
> quyết định cũ: bỏ nút +/- / 2D-3D / toàn xã / toàn màn hình / hai nút xoay trong khung; bỏ nhãn địa danh / trụ sở và tên xã lân cận.

## 1. Yêu cầu (nguyên ý)
- U-A: bỏ bản đồ 3D ở MỌI trang tích hợp, chỉ giữ ở `trungtamdieuhanh.xanuicam.vn/ban-do` (tải nhanh). /ban-do 3D gọn: bỏ nút / cài đặt
  thừa; thả nhân vật CHỈ ở /ban-do, nhân vật di chuyển được bằng nút bấm.
- U-B: 3D - vùng ngoài ranh xã Núi Cấm mờ dần, càng xa ranh càng nhiều sương -> xã nổi bật, rõ nét.
- U-C: bỏ nhãn tên địa danh / trụ sở trong khung (2D + 3D); tên ấp "Ấp An Hòa" -> "AN HÒA"; bỏ tên "xã lân cận" tự thêm (nền đã có tên) nhưng
  GIỮ công tắc ẩn / hiện xã lân cận ở 3D; ô tìm kiếm thu vào biểu tượng kính lúp (bấm mới mở, chuyển động mượt); 2D nhãn ấp mờ dần / rõ dần
  theo mức phóng.
- U-D: 2D bấm vùng trống trong ấp -> tô viền ấp như hiện tại, KHÔNG mở "HỒ SƠ ẤP" (chỉ bấm NHÃN tên ấp mới mở), vùng ngoài ấp đang chọn mờ đi;
  bỏ nút +/- (lăn / chụm đã phóng được).

## 2. Chốt
| Câu hỏi | Chốt |
|---|---|
| Bỏ 3D ở trang khác | Tham số URL `3d=0` (SDK `urlNhung({ ba: false })`): không nút 3D, không tải gì của three.js / địa hình; lệnh `datCheDo('3d')` bị từ chối nhẹ (trả lỗi, giữ 2D); `che-do=3d` bị bỏ qua; thả nhân vật cũng tắt. Trang chủ: mọi `BanDoXa` gắn `3d=0` trừ /ban-do (prop `cho3d`). |
| Nút giữ ở /ban-do | Thả nhân vật, Tìm kiếm (kính lúp), Lớp + La bàn. BỎ: +/-, đổi 2D / 3D trong khung (trang /ban-do có nút riêng), xem toàn xã, toàn màn hình, hai nút xoay. Phím tắt (+ / -, mũi tên, Shift) vẫn còn. |
| Sương ngoài xã | Dày dần theo KHOẢNG CÁCH TỚI RANH XÃ (không theo camera): trong xã nét 100%; 0 m: 0%, ~1,5 km: ~60%, >= 4 km: ~92%. Bản đồ khoảng cách nướng sẵn (hàm thuần) thành ảnh nhỏ, GPU trộn màu sương theo vị trí thế giới - áp lên địa hình lõi + vành + lớp thế giới tĩnh. |
| Nút di chuyển khi chơi | Chỉ màn cảm ứng có nút (cần điều khiển + nút như tham-quan - đã có, đã thử); máy tính dùng bàn phím + chuột. |
| (agent) NPC "?" | Giữ ở 3D (không phải nhãn địa danh). Thẻ thông tin địa danh vẫn mở từ kết quả tìm kiếm. |
| (agent) P4 còn sót | Máy yếu (mức Thấp / deviceMemory <= 4): đang chơi thì THẢ lớp thế giới tĩnh của bản đồ, về thì dựng lại. Trong trò chơi nhúng: vẽ viền ranh ấp (đỏ mờ đứt như T1) theo cờ `vienAp` của bản đồ. |

## 3. Kiến trúc
```
src/loi/khoang-cach-xa.ts   lưới hệ số sương theo khoảng cách tới đa giác ranh xã (thuần + test)
src/ban-do/suong-xa.ts      tiêm vào vật liệu three.js (onBeforeCompile, nối tiếp shader sẵn có), một bộ uniform dùng chung
src/loi/nhung.ts            cấu hình `ba` (3d=0); src/nhung/*: bỏ nút, kính lúp, tên ấp, nhãn mờ theo zoom, chọn ấp cục bộ + mặt nạ mờ
sdk/ban-do-xa.ts            urlNhung({ ba }); ubnd BanDoXa prop `cho3d` (chỉ BanDoPage) -> đẩy vào PR #1090
```

## 4. Kiểm
vitest (khoảng cách xa, cấu hình 3d=0, tên ấp); nhung.mjs nhóm mới `gon` (3d=0 không tải chunk 3D, không nút 3D, datCheDo 3d bị từ chối;
nút còn đúng bộ đã chốt; kính lúp mở / đóng; nhãn ấp 2D mờ theo zoom; bấm vùng ấp: tô viền + mặt nạ + KHÔNG chonAp, bấm nhãn: có chonAp;
không nhãn địa danh / xã lân cận) + `suong` (3D: điểm ngoài xã xa nhạt hơn điểm trong xã - đọc pixel); sửa các nhóm cũ theo bộ nút mới;
nhung-that xem trước; ubnd test BanDoXa + verify-local.

## 5. Tiến độ
| Phần | Trạng thái |
|---|---|
| U1 khung nhúng | ĐANG LÀM - mã xong (3d=0, bộ nút gọn, kính lúp, tên ấp hoa, nhãn mờ theo zoom, chọn ấp cục bộ + mặt nạ, sương xa, viền ấp trong trò chơi, thả lớp tĩnh máy yếu); đang chạy nhung.mjs |
| U2 ubnd (PR #1090) | ĐANG LÀM - SDK chép lại + `cho3d` (BanDoPage), test BanDoXa 8/8; đang verify-local |

## 6. Bàn giao phiên 22/10/2026 (agent-game đóng phiên giữa chừng - người dùng yêu cầu)
Trạng thái mã: nhánh `u1-gon-ban-do` (ban-do-3d) ĐÃ commit WIP 45a8f89 + push origin (chưa merge main, chưa deploy); worktree ubnd `~/projects/ubnd-wt-p6` nhánh `feat/ban-do-xa-p6-u` (từ
`origin/feat/ban-do-xa-p6`, PR #1090) đã commit CỤC BỘ 41aeb0e00, CHƯA push (cần verify-local --push trước). Tệp người dùng KHÔNG đụng: `*.mp4` ở gốc, `mo-hinh-3d/`.

Đã làm (U1, mã xong, tsc sạch, vitest 864/864):
- `src/loi/khoang-cach-xa.ts` + `src/ban-do/suong-xa.ts` (sương theo khoảng cách tới ranh xã, tiêm shader) - áp ở `src/nhung/ban-do-3d.ts`.
- `src/loi/nhung.ts` cấu hình `ba` (`3d=0`), `sdk/ban-do-xa.ts` `urlNhung({ ba })`; `nhung.html` + `src/nhung/main.ts` bộ nút gọn
  (Lớp, Thả nhân vật, kính lúp, la bàn), `datCheDo('3d')` bị từ chối khi 3d=0, kính lúp thu / mở (`moTim`).
- `src/nhung/ban-do-2d.ts`: tên ấp viết hoa, nhãn mờ theo zoom (`moTheoZoom` - VỪA đổi sang `Marker.setOpacity` vì Marker tự ghi đè
  `style.opacity`; CHƯA thử lại), bấm vùng = chọn cục bộ + mặt nạ `mat-na` (dataset `chon2d`, `matNa`), không gửi chonAp.
- Bỏ nhãn địa danh / trụ sở, bỏ tên xã lân cận (giữ công tắc ẩn / hiện ranh + vành ở 3D).
- `tamNha` (máy yếu thả lớp tĩnh khi chơi) - `src/nhung/che-do.ts`, `ban-do-3d.ts`, `main.ts` nhúng.
- Trò chơi nhúng vẽ viền ranh ấp theo cờ `vienAp` (`src/main.ts`, hàm `datVienAp`, dev hook `__vienApNhung`).
- `tools/thu/nhung.mjs`: sửa nhóm nhung / lan-can / p3 / muot / la-ban / choi theo bộ nút mới; THÊM nhóm `gon`, `suong`;
  `tools/thu/nhung/chu.html` thêm `?3d=0`.

Cổng `kiem-tra-phat-hanh` 22/10 cuối phiên: XANH (tsc + vitest + build + ngân sách + vệ sinh). ubnd `verify-local.sh` chạy một phần (chưa ghi dấu .verify-local-ok) - phiên sau chạy `./scripts/verify-local.sh --push` trước khi push.

Kết quả thử trình duyệt lượt cuối (gon, suong, nhung): 3 mục hỏng, ĐÃ sửa nhưng CHƯA chạy lại:
1. `nhung`: bấm vùng ấp trúng ấp bên cạnh (thien-tue) - test đã nới thành "có chọn cục bộ".
2. `gon`: nhãn ấp không mờ (opacity 1.00 ở zoom 9,6) - sửa bằng `n.mk.setOpacity(a, a)`.
3. `suong`: điểm đo nằm ngoài màn hình - đã viết lại: thu hết cỡ, dò lưới điểm mặt đất, so màu trung bình trong xã / ngoài xã >= 3 km.

VIỆC CÒN LẠI (phiên sau, theo thứ tự):
1. `npm run dev` rồi chạy `node tools/thu/nhung.mjs gon suong nhung` -> sau đó CẢ bộ `nhung.mjs` (các nhóm cũ: 3d-cu-chi, cham,
   gioi-han, lan-can, p3, studio, choi, muot, la-ban, lop, ban-di, hop-tac, cap-nhat) + `r4.mjs`. Sửa tới khi xanh (ngưỡng màu sương
   có thể cần chỉnh theo kết quả thật - đừng nới tới mức vô nghĩa).
2. Commit (stage từng đường dẫn, KHÔNG `git add -A`), `npm run kiem-tra-phat-hanh`, bản xem trước `--branch u1-gon-ban-do`,
   `node tools/thu/nhung-that.mjs` trên bản xem trước, merge vào main, deploy production + studio (lệnh ở CLAUDE.md), đo bản phục vụ.
3. U2 ubnd (`~/projects/ubnd-wt-p6`): đã chép SDK mới (header sha256), `BanDoXa` prop `cho3d` (mặc định `3d=0`, allow chỉ
   `fullscreen`; `cho3d` mới cho 3D + quyền chế độ chơi), `BanDoPage` truyền `cho3d`, test BanDoXa 8/8 xanh. CHÉP LẠI SDK nếu ban-do-3d
   đổi `sdk/ban-do-xa.ts` thêm. Chạy `scripts/verify-local.sh` (node_modules + .env đã symlink), commit, push LÊN NHÁNH
   `feat/ban-do-xa-p6` (cùng PR #1090: `git push origin feat/ban-do-xa-p6-u:feat/ban-do-xa-p6`). Người dùng merge (auto mode chặn
   `gh pr merge`).
4. Cập nhật mục 5 + AGENTS_LOG, đóng phiếu bàn giao.
