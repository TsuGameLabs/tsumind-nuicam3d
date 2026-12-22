# PHIẾU TRAO ĐỔI LIÊN DỰ ÁN - CT0/G0: thay đổi chưa commit, nhánh chưa đẩy, worktree trước khi chuyển thư mục

- **Mã phiếu**: 20261203-CT0 (`HD` - chuyển bố cục `~/projects` theo ADR-0010)
- **Từ**: tsumind-standards (phiên `tsudev-standards-87`, điều phối) - **Đến**: `tsugamelabs/tsudev-nuicam3d`
- **Thời điểm**: 04:36 03/12/2026
- **Trạng thái**: MỞ
- **Ưu tiên / hạn**: vừa - trước lô CT5 của repo này (không trả lời sau 24 giờ ⇒ repo để lô sau, KHÔNG chuyển hộ)
- **AKB**: không

## 1. Bối cảnh

Bộ quy ước chuyển `~/projects` sang bố cục `<org>/<kind>-<slug>` (ADR-0010, `docs/PROJECTS_MIGRATION.md`). Phase CT0 (chỉ đọc)
đã chạy 03/12/2026: `git bundle --all` của repo này nằm ở `~/archive/_bundle/20261203/` (đã verify, có bản mã hoá `age` ở ổ ngoài),
và các tệp chưa commit đã được chụp vào bản WIP mã hoá `~/archive/_bundle/20261203-wip.tar.age` (danh sách: `20261203-wip.lst`).
**Chưa có gì bị di chuyển.** Cổng G0 đòi: repo không còn thay đổi chưa commit HOẶC phiên chủ đã ghi lý do; mọi nhánh đã đẩy.

## 2. Việc / đề xuất cụ thể

- [ ] Thay đổi chưa commit (26 mục, liệt kê ở mục 3): phiếu `logs/handover/*` của phiên khác gửi tới ⇒ đọc, điền "Kết quả" và commit theo
      `AGENT_PROTOCOL.md` 7.2; mã/tài liệu dở ⇒ commit vào nhánh tính năng và đẩy (hoặc nhánh tạm `ct/luu-20261203`); tệp không cần ⇒ đưa
      vào `.gitignore` hoặc chuyển ra `~/archive/` (KHÔNG `rm -rf`/`git clean`)
- [ ] Nhánh chưa đẩy (52): đẩy lên remote hoặc ghi lý do giữ cục bộ
- [ ] Worktree (0): nhánh đã gộp ⇒ `git worktree remove` (sau khi commit/đẩy); còn dùng ⇒ ghi ở mục 7 (lô A sẽ chuyển sang `~/worktrees/`)
- [ ] Còn lại gì vì lý do chính đáng ⇒ ghi lý do ở mục 7 + một dòng `logs/STATE.md`

## 3. Bằng chứng (đo 03/12/2026, `git status --porcelain`, `git for-each-ref`, `git worktree list`)

Thay đổi chưa commit:

```text
?? log
?? logs/handover/20261113-04_yeu-cau-logo-favicon-rieng-nuicam3d.md
?? logs/handover/20261113-07_yeu-cau-ra-quet-chuan-hoa-giao-dien-toan-he.md
?? logs/handover/20261114-01_ke-hoach-tong-he-sinh-thai.md
?? logs/handover/20261116-F2_yeu-cau-logo-rieng-qua-game-kit.md
?? logs/handover/20261117-V1_quy-uoc-phien-ban-thong-nhat.md
?? logs/handover/20261119-PRO1_luu-cuc-bo-pro-dong-bo.md
?? logs/handover/20261122-AV1_bao-nham-antivirus.md
?? logs/handover/20261123-SEC1_nhan-bi-mat-qua-clipboard.md
?? logs/handover/20261124-QR1_dang-nhap-qr-ui1-dk2.md
?? logs/handover/20261125-INT1_toan-ven-ung-dung-bat-buoc-cap-nhat.md
?? logs/handover/20261125-PRO3_pro-goi-tu-nguyen-ung-ho-tac-gia.md
?? logs/handover/20261125-SEC2_trang-security-bang-chung-tin-cay.md
?? logs/handover/20261125-SYN1_dong-bo-truc-tiep-giua-thiet-bi.md
?? logs/handover/20261125-UI2_ra-soat-giao-dien-web.md
?? logs/handover/20261126-LG4_bo-nhac-dang-nhap-tu-dong-khong-lam-phien-toan-he.md
?? logs/handover/20261126-SEC3_ra-soat-an-toan-bao-mat-va-lam-sach-ma-toan-he.md
?? logs/handover/20261127-GH1_ra-quet-khac-phuc-moi-van-de-repo-github-toan-he.md
?? logs/handover/20261130-TM7_doi-ten-tsudev-tsumind.md
?? logs/handover/20261201-AM1_agent-tu-xu-ly-merge-pr-cua-may.md
?? logs/handover/20261201-TK1_agents-sh-bo-token-tsudev-het-han.md
?? logs/handover/20261201-TMD1_gan-subdomain-tsumind-com.md
?? logs/handover/20261202-NB1R_du-lieu-tuyet-doi-o-thiet-bi-kiem-ke-duong-mang.md
?? logs/handover/20261202-NN1_ngon-ngu-manh-nen-tang-theo-giai-doan-website-rieng.md
?? logs/handover/20261202-TK1-ADR3_chuyen-token-theo-adr-0003.md
?? logs/handover/20261202-UT1_dung-ios-macos-linux-thu-tu-website-windows-android.md

```

Nhánh chưa đẩy:

- `dot-8-p1`: chưa có nhánh theo dõi trên remote
- `dot-9-q1`: chưa có nhánh theo dõi trên remote
- `dot-9-q10`: chưa có nhánh theo dõi trên remote
- `dot-9-q11`: chưa có nhánh theo dõi trên remote
- `dot-9-q12`: chưa có nhánh theo dõi trên remote
- `dot-9-q13`: chưa có nhánh theo dõi trên remote
- `dot-9-q14`: chưa có nhánh theo dõi trên remote
- `dot-9-q15`: chưa có nhánh theo dõi trên remote
- `dot-9-q16`: chưa có nhánh theo dõi trên remote
- `dot-9-q17`: chưa có nhánh theo dõi trên remote
- `dot-9-q18`: chưa có nhánh theo dõi trên remote
- `dot-9-q19`: chưa có nhánh theo dõi trên remote
- `dot-9-q2`: chưa có nhánh theo dõi trên remote
- `dot-9-q3`: chưa có nhánh theo dõi trên remote
- `dot-9-q4`: chưa có nhánh theo dõi trên remote
- `dot-9-q5`: chưa có nhánh theo dõi trên remote
- `dot-9-q6`: [ahead 1] so với `origin/dot-9-q6`
- `dot-9-q7`: chưa có nhánh theo dõi trên remote
- `dot-9-q8`: chưa có nhánh theo dõi trên remote
- `dot-9-q9`: chưa có nhánh theo dõi trên remote
- `dot3-phase-5-16`: [ahead 1] so với `origin/dot3-phase-5-16`
- `dot4-b1`: chưa có nhánh theo dõi trên remote
- `dot4-b3`: chưa có nhánh theo dõi trên remote
- `dot4-b4`: chưa có nhánh theo dõi trên remote
- `dot4-c1`: chưa có nhánh theo dõi trên remote
- `dot4-c2`: chưa có nhánh theo dõi trên remote
- `dot4-d1`: chưa có nhánh theo dõi trên remote
- `dot4-d2`: chưa có nhánh theo dõi trên remote
- `dot4-d3`: chưa có nhánh theo dõi trên remote
- `dot4-d4`: chưa có nhánh theo dõi trên remote
- `dot4-d5`: chưa có nhánh theo dõi trên remote
- `dot4-d6`: chưa có nhánh theo dõi trên remote
- `dot4-e1`: chưa có nhánh theo dõi trên remote
- `dot4-e2`: chưa có nhánh theo dõi trên remote
- `dot4-e3`: chưa có nhánh theo dõi trên remote
- `dot4-f1`: chưa có nhánh theo dõi trên remote
- `dot4-f1-dof`: chưa có nhánh theo dõi trên remote
- `dot4-f2`: chưa có nhánh theo dõi trên remote
- `dot4-g1`: chưa có nhánh theo dõi trên remote
- `dot4-g2`: chưa có nhánh theo dõi trên remote
- `dot4-g3`: chưa có nhánh theo dõi trên remote
- `dot4-g4`: chưa có nhánh theo dõi trên remote
- `dot5-p1-tach`: chưa có nhánh theo dõi trên remote
- `nhung-ban-di`: chưa có nhánh theo dõi trên remote
- `nhung-keo-hai-ngon`: chưa có nhánh theo dõi trên remote
- `nhung-n1`: chưa có nhánh theo dõi trên remote
- `nhung-n2`: chưa có nhánh theo dõi trên remote
- `nhung-n3`: chưa có nhánh theo dõi trên remote
- `nhung-p1`: chưa có nhánh theo dõi trên remote
- `sec4-sua-cron`: [ahead 3, behind 1] so với `origin/sec4-sua-cron`
- `u1-gon-ban-do`: [ahead 1] so với `origin/u1-gon-ban-do`
- `v1-thu-hoi-3d`: chưa có nhánh theo dõi trên remote

Worktree:

- không có

## 4. Bài học rút ra

- Phiếu `logs/handover/` do phiên khác thêm vào nằm ngoài git tới khi phiên nhận commit ⇒ `git bundle` không chứa chúng; trước mọi lần
  chuyển/dọn thư mục cần chụp riêng phần chưa commit (CT0 đã làm) và phiên nhận nên commit phiếu ngay khi đọc.
- `git bundle verify` phải chạy trong ngữ cảnh một repo (`git -C <repo> bundle verify`), chạy ngoài repo báo "need a repository".

## 6. Tiêu chí xong

- `git status --porcelain` rỗng (hoặc mục 7 ghi lý do cho từng phần còn lại); mọi nhánh có upstream và không `ahead`; worktree đã gỡ hoặc ghi lý do.
- Gửi một dòng `SendMessage` tới phiên `tsudev-standards-87` (hoặc phiên điều phối hiện hành): "G0 tsugamelabs/tsudev-nuicam3d: xong / còn <lý do>".

## 7. Kết quả (phiên nhận điền)

- **Đã làm**:
- **Ngày**:
- **Ghi chú cho phiên gửi**:
