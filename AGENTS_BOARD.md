# Trạng thái SỐNG - quy trình: AGENTS_KICKOFF.md · lệnh: `./agents.sh help`

## LOCKS (chỉ tệp ĐANG sửa - xoá ngay khi xong)

## Lưu ý đang hiệu lực (<= 8 dòng)
- ST5g: bai thu trinh duyet nao can NHAN VAT DI BO phai co khoa kho ban-do-3d.nhan-vat - thieu thi modal "Nhan vat cua ban" mo luc vao va coHopMo() giu nhan vat dung im (dk.doc = 1 van khong di). Them: __q3.den KHONG tha len san / mai cao hon dat (choTha coi la mai nha roi doi ra cho trong) - len san phai __diThu. find NHAN VAT DUNG IM
- VITEST FLAKE TAI NANG: khi may dang tai (dev server / nhieu luot), vitest run trong kiem-tra-phat-hanh co the gay o src/loi/__tests__/sec2-an-ninh-truc-tiep.test.ts voi [vitest-worker]: Timeout calling "onTaskUpdate" (1903/1913, 4 errors) - KHONG phai loi ma: chay rieng tep do xanh 24/24 va mot luot npm test sach xanh 1913/1913. Gap thi tat dev server (ss -ltnp | grep :3010, vite de lai tien trinh con khac PID cua npm run dev) roi chay lai. find VITEST FLAKE
- CORP TRUNG GIA TRI: Cloudflare Pages NOI gia tri cua moi luat _headers khop bang dau phay - khai Cross-Origin-Resource-Policy ca o /* lan /models/* thanh "same-site, same-site" = gia tri sai, trinh duyet bo ca tieu de. Tieu de chi duoc co MOT gia tri (CORP, COOP, X-Frame-Options...) thi khai o MOT luat hoac thao bang "! Ten" o luat con (vitest sec1-bien-tieu-de dem). find CORP TRUNG
- CONG BO QUA TEP MOI (bay lap lai 2 lan - U2, U4): chay npm run kiem-tra-phat-hanh TRUOC khi git add thi cong Z31 chinh ta (dot-9-q1.test.ts) KHONG soi tep moi - no liet ke tep qua git ls-files nen tep con untracked bi bo qua, loi chi no ra o lan chay SAU khi commit (U4 da merge roi moi phat hien). LUON git add roi moi chay cong lan cuoi. find CONG BO QUA TEP MOI
- TAI KHOAN CLOUDFLARE (SUA 18/11): hạ tầng game ở tài khoản tsudev `9541f44e...` (chuyển 12/11, phiếu 20261112-02). Phiên `wrangler login` trên máy là tài khoản CŨ `098cc741...` - chạy `npx wrangler deploy` TRẦN sẽ vào tài khoản cũ và báo "D1 binding DB references database ... which was not found [10181]" (đo 18/11 khi deploy workers/phong). MỌI lệnh wrangler phải nạp env trước: `set -a; . ~/.config/tsudev/cloudflare.env; set +a` (`./agents.sh phat-hanh` tự nạp). KHÔNG `wrangler login` lại. find TAI KHOAN CLOUDFLARE
- NHIEU MAY: khoa lan tren origin (./agents.sh claims / bat-dau / xong); production CHI ./agents.sh phat-hanh tu origin/main sau merge; viec nang qua ./agents.sh chay. Xem docs/LAM_VIEC_SONG_SONG.md. find LAM VIEC SONG SONG
- WORKER KHONG CO import.meta.env: lo src/loi/ ma Worker api nhap (ranh-ap -> nhung...) doc import.meta.env.X tran = Worker chet luc khoi dong (10021). Dung import.meta.env?.X; vitest an1 chan. Thu: cd workers/api && npx wrangler deploy --dry-run. find WORKER KHONG CO
- CSP NONCE: Cloudflare Bot Fight Mode chen script noi tuyen vao moi trang HTML (ten mien rieng) - functions/_middleware.js (+ studio-pages) gan nonce tung luot. Trang HTML MOI phai them vao public/_routes.json (studio: studio-pages/_routes.json), khong thi loi CSP quay lai. Khong doi _routes thanh /* (ton han muc Function). X2: duong the quan tri studio = DUONG_DAN_THE (src/loi/dinh-tuyen-studio.ts) - them the moi = sua do + _routes (vitest so). find CSP NONCE
- PR XEP CHONG: #5-#9 merge vao nhanh co so chet, main thieu code. Moi phase PR base MAIN; sau merge kiem git log origin/main. find PR XEP CHONG
- BYTE QUA DAY: Cloudflare Pages KHONG nen .glb / .bin (chi js/css/html/json/svg/wasm, Brotli ~q4) - do tai dau bang tools/kiem-tra/nen-cloudflare.mjs, dung tin Brotli q11. find BYTE QUA DAY
- WORKER CSP: worker MapLibre nap tu tep rieng dung CSP cua CHINH tep do (luat /*), khong cua /nhung - _headers co luat /assets/maplibre-gl-worker-*; them nguon mang cho 2D = sua CA HAI khoi. find WORKER CSP
- NHUNG: (T2: localhost CHI may dev) /nhung la trang DUY NHAT duoc iframe (frame-ancestors = NGUON_NHUNG src/loi/nhung.ts); them nguon = sua CA HAI roi phat hanh. find NHUNG FRAME-ANCESTORS
- TRAI MANG VAO DOI SO CAM: push(...a) / Math.max(...a) tran ngan xep (production khong mo duoc 20/10). Dung src/loi/mang.ts; cong mau-nguy-hiem.mjs. Loi nguoi choi: quan tri > Loi tro choi. find TRAI MANG
- C3 STUDIO: tuyen /api/studio/* DONG khi thieu bien Access. find C3 STUDIO
- PUSH KHONG DEPLOY: Pages tai thang - phai `./agents.sh phat-hanh game|studio` (ten project: DU_AN_DANG_PHUC_VU trong src/loi/ten-mien.ts). find KHONG DEPLOY
- CSP THAT CHI CO O PAGES: KTX2 / worker / wasm moi phai thu tren https://<id>.<du-an-game>.pages.dev truoc (16/10 treo production 10 phut). find KTX2
- DEV SERVER :3010 (doi tu 3008 ngay 17/10 - 3008 la cong cua app khac tren may dung chung). Sua src/ giua luot thu trinh duyet = hong gia. find CONG 3010
- PHIEN_KHOA dung CHUNG workers/api + workers/phong: xoay thi dat lai CA HAI. find PHIEN_KHOA
- GOI KHOI DONG 220 / 300 kB gzip (do 18/11 NPC2; 184 kB do 27/10 T2 - plugin thu-gon-nc doi ten truong nc luc build; KHONG truy cap nc dong); MapLibre 2D 283 / 300 kB moi sat tran: module moi nang -> import() tre. find NGAN SACH

> Board = TRẠNG THÁI SỐNG, chỉ ghi CÁI BẪY + từ khoá; bản đầy đủ: `./agents.sh find "<từ khoá>"`.
