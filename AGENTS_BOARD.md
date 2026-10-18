# Trạng thái SỐNG - quy trình: AGENTS_KICKOFF.md · lệnh: `./agents.sh help`

## LOCKS (chỉ tệp ĐANG sửa - xoá ngay khi xong)
- agent-game · src/main.ts src/loi/giao-thong.ts src/loi/ne-vat-can.ts src/the-gioi/xe-co.ts nguoi-qua-lai.ts · Dot 8 P3

## Lưu ý đang hiệu lực (<= 8 dòng)
- C3 STUDIO: tuyen /api/studio/* DONG khi thieu bien Access; C4 (go map-3d o ubnd) chi lam >= 7 ngay sau buoc Chuyen giao. find C3 STUDIO
- PUSH KHONG DEPLOY: Pages ubnd-3d tai thang - phai `wrangler pages deploy dist --project-name ubnd-3d --branch main`. find KHONG DEPLOY
- CSP THAT CHI CO O PAGES: KTX2 / worker / wasm moi phai thu tren https://<id>.ubnd-3d.pages.dev truoc (16/10 treo production 10 phut). find KTX2
- DEV SERVER :3010 (doi tu 3008 ngay 17/10 - 3008 la trungtamdieuhanh. cua ubnd). Sua src/ giua luot thu trinh duyet = hong gia. find CONG 3010
- PHIEN_KHOA dung CHUNG workers/api + workers/phong: xoay thi dat lai CA HAI. find PHIEN_KHOA
- GOI KHOI DONG sat tran 300 kB gzip: module moi nang -> import() tre. find NGAN SACH

> Board = TRẠNG THÁI SỐNG, chỉ ghi CÁI BẪY + từ khoá; bản đầy đủ: `./agents.sh find "<từ khoá>"`.
