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

## 2. Việc NGƯỜI DÙNG phải thao tác (nhắc 29/11/2026)

### 2.1. Việc chặn trực tiếp luồng A

1. **Xác nhận phiên G4 đã dừng hay chưa.**
   - Còn chạy: để yên, chờ G4 merge + phát hành xong thì làn `tro-choi` tự trả.
   - Đã chết giữa chừng (luật vàng 7 chỉ cho gỡ khi NGƯỜI DÙNG xác nhận máy kia đã dừng):
     ```bash
     ./agents.sh release tro-choi --ep
     ./agents.sh release tep-bay-da-gap --ep
     ./agents.sh release tep-ke-hoach-11-11 --ep
     ```
     Lưu ý trước khi gỡ: worktree `../tsudev-nuicam3d-G4` còn sửa dở chưa commit (trang giới thiệu G4) - xem có
     cần giữ lại không rồi mới `git worktree remove`.

2. **Cài Blender để làm được CT1m / CT2m (luồng C, làn `tai-nguyen`).**
   Đo 22/11/2026: **máy này CHƯA có Blender** (`which blender` rỗng, không có flatpak / snap / bản tải về).
   Trong khi `tools/blender/*.py` (chung, công trình, nhà, nhà phố, nhân vật, thốt nốt, xe) đều cần Blender chạy.
   Video nguồn thì đã có sẵn (không commit, đã nằm trong `.gitignore`):
   - `cap-treo-nui-cam/` - 3 video (cho CT1m)
   - `cong-vien-nuoc-thanh-long/` - 2 video (cho CT2m)

   Sau khi cài xong thì chạy luồng C: `/luong C` (phase kế sẽ là CT1m rồi CT2m).

3. **Sau khi (1) và (2) xong thì chạy lại `/luong A`** - thứ tự phase sẽ là CT1 -> CT2b (G4 do phiên kia khép).

### 2.2. Việc tồn KHÁC đã phát hiện (không thuộc luồng A, nhưng đừng để rơi)

4. **CT2a còn nợ thao tác studio** (ghi ở mục 6 kế hoạch 11/11, phase CT2a XONG 13/11/2026):
   vào studio, chọn ghim **KDL Lâm Viên Núi Cấm** -> **Áp bố cục mẫu** -> gửi duyệt / xuất bản.
   Chưa làm thì bố cục Công viên nước Thanh Long chưa lên dữ liệu thật.

5. **SEC4-sua: một commit chưa merge.** Nhánh `origin/sec4-sua-cron` có đúng 1 commit `229e3ef`
   ("SEC4 mot cron chia luot - goi Free het 5 cron / tai khoan (10072)"), **không có PR, không vào `main`**.
   Sửa `workers/api/` (wrangler.toml, index.ts, niem-phong.ts), `src/loi/san-sang.ts`, `src/studio/`, docs, vitest
   `sec4-niem-phong-san-sang`. Phiên luồng B (làn `api` + `studio`) tiếp theo PHẢI rà soát lại (chưa ai kiểm cổng
   trên commit đó) rồi merge.

6. **SEC2-flake chưa khép ở thư mục chính.** Nhánh `sec2-flake-dong-ho-gia` có việc ĐÃ LÀM XONG ngày 20/11/2026
   nhưng **mới `git add`, chưa commit, chưa push, chưa PR** (`git log origin/main..HEAD` rỗng); vì vậy khoá làn
   `api` + `tai-lieu` vẫn treo từ 20/11/2026 ở máy này. Nội dung đang chờ (7 tệp):
   `workers/api/src/truc-tiep.ts` (cấm bỏ hẹn qua biến + `datHenTrucTiep()` / `choTrucTiep()`),
   `src/loi/__tests__/sec2-an-ninh-truc-tiep.test.ts` (bỏ đồng hồ giả), cổng vitest chống tái diễn,
   `docs/BAY_DA_GAP.md` mục ĐỒNG HỒ GIẢ VITEST, `AGENTS_BOARD.md`, `AGENTS_LOG.md`, `package.json` (v0.79.1).
   Cần một phiên luồng B khép lại: chạy cổng -> commit -> PR -> merge -> `./agents.sh xong`.

## 3. Cách kiểm lại nhanh ngày 29/11/2026

```bash
./agents.sh brief        # xem khoá làn còn treo không
./agents.sh claims       # ai đang giữ tro-choi / api / tai-lieu
./agents.sh tiep A       # nếu in ra phase thay vì "HẾT việc" là đã gỡ xong
which blender            # phải có đường dẫn thì CT1m / CT2m mới chạy được
git ls-remote origin refs/heads/sec4-sua-cron   # commit 229e3ef đã merge chưa
```

## 4. Phiên 22/11/2026 đã làm gì

KHÔNG sửa mã, KHÔNG phát hành, KHÔNG chen làn của G4. Chỉ: chạy khởi động theo `AGENTS_KICKOFF.md`, đo nguyên
nhân chặn của cả ba phase luồng A, rồi lập đúng file nhắc việc này theo yêu cầu người dùng.
