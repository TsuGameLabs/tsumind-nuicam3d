# Bảng kiểm bảo mật máy chủ (OWASP) - Worker `ban-do-3d-api` + `ban-do-3d-phong`

Đợt 4, Phase G4 (16/10/2026). Mỗi mục ghi trạng thái + nơi trong mã để người rà kiểm lại. "Chưa" nghĩa là việc còn mở, có ghi lý do.

## A01 - Kiểm soát truy cập

| Mục | Trạng thái | Ở đâu |
|---|---|---|
| Tuyến ghi phải có danh tính | Đạt - cookie thiết bị ký HMAC, thiếu thì 401 | `workers/api/src/danh-tinh.ts` (`docCookie`), `diem.ts`, `to-cao.ts` |
| Không sửa dữ liệu của người khác | Đạt - mọi bút toán / sở hữu / kháng nghị gắn theo chủ lấy từ cookie, không lấy từ thân yêu cầu | `diem.ts` (`chu`), `to-cao.ts` |
| Thiết bị bị khoá | Đạt - không được cấp vé phòng, không ghi điểm | `to-cao.ts` (`/api/ve-phong`), `diem.ts` |
| Phòng chơi chỉ nhận người có vé | Đạt - vé AES-GCM do API cấp, thiếu / sai -> đóng 4003 | `workers/phong/src/index.ts`, `workers/api/src/ve-phong.ts` |
| Studio (ghi dữ liệu thế giới / nội dung) | Chưa - studio chỉ chạy ở máy dev, KHÔNG có tuyến ghi công khai cho tới khi có Cloudflare Access (C3) | `vite.config.ts` (studio chỉ build khi `STUDIO=1`) |
| `workers.dev` của API | Đạt - tắt (`workers_dev = false`), chỉ Pages gọi qua service binding | `workers/api/wrangler.toml` |

## A02 - Mã hoá

| Mục | Trạng thái | Ở đâu |
|---|---|---|
| Cookie phiên | Đạt - `HttpOnly; Secure; SameSite=Lax; Path=/api`, giá trị `<mã>.<HMAC-SHA256>`, so sánh thời gian hằng | `danh-tinh.ts` |
| Khoá bí mật | Đạt - `PHIEN_KHOA` 48 byte ngẫu nhiên, chỉ ở `wrangler secret` (không trong repo, không in ra); xoay 16/10/2026 | `wrangler secret put` |
| Vé phòng / mã tố cáo | Đạt - AES-GCM, IV ngẫu nhiên mỗi lần, có hạn (10 phút / 1 giờ) | `ve-phong.ts` |
| Đăng nhập Google | Đạt (khung) - mã ủy quyền + PKCE S256 + `state` gắn thiết bị, kiểm `aud` / `iss`; CHỜ người dùng tạo OAuth client | `danh-tinh.ts` |

## A03 - Chèn mã (injection)

| Mục | Trạng thái | Ở đâu |
|---|---|---|
| SQL | Đạt - mọi câu D1 dùng tham số `?1, ?2...`; không nối chuỗi người dùng vào SQL (danh sách `IN (...)` chỉ sinh DẤU HỎI theo số phần tử) | toàn bộ `workers/api/src/*.ts` |
| Dữ liệu vào | Đạt - kiểm kiểu / độ dài / khoảng cho mọi thân yêu cầu (`docLo`, `docPhanHoiCu`, `diTruPatch`, `kiemTin`, `locTen`) | `so-cai.ts`, `dong-bo.ts`, `src/loi/the-gioi-patch.ts`, `workers/phong/src/loc.ts` |
| Liên kết ra ngoài | Đạt - chỉ nhận `http(s)` | `dong-bo.ts`, `src/loi/dia-danh-may-chu.ts` |
| HTML do người dùng nhập | Đạt - trò chơi dựng DOM bằng `textContent`, không `innerHTML` với dữ liệu ngoài | `src/giao-dien/*.ts` |

## A04 - Thiết kế không an toàn

| Mục | Trạng thái | Ở đâu |
|---|---|---|
| Điểm không tin máy khách | Đạt - máy chủ chấm lại từ đáp án gốc, trần ngày, kẹp tốc độ quãng đường, sổ cái CHỈ-THÊM | `so-cai.ts`, migration `0004` |
| Gửi lại không cộng trùng | Đạt - `su_kien` UNIQUE, bỏ sự kiện đã có trước khi chấm | `diem.ts` |
| Mua vật phẩm hai lần | Đạt - khoá chính `so_huu`, `su_kien` = `mua:<chủ>:<mã>` | `diem.ts` |
| D1 không bị xoá trắng khi nguồn cũ hỏng | Đạt - đồng bộ bỏ qua phản hồi hỏng / rỗng | `dong-bo.ts` |

## A05 - Cấu hình

| Mục | Trạng thái | Ở đâu |
|---|---|---|
| CSP trang trò chơi | Đạt - `script-src 'self' 'wasm-unsafe-eval'`, KHÔNG `unsafe-eval` (cổng `ngan-sach.mjs` kiểm) | `public/_headers`, `tools/kiem-tra/ngan-sach.mjs` |
| Chống CSRF | Đạt - tuyến ghi kiểm `Origin` thuộc danh sách; cookie SameSite=Lax | `NGUON_DUOC` trong `danh-tinh.ts` |
| Bản build sạch | Đạt - không sourcemap / console / chú thích nội bộ / chuỗi bí mật (cổng `ve-sinh.mjs`, có đối chứng dương) | `tools/kiem-tra/ve-sinh.mjs` |
| Data API của nhà cung cấp CSDL | Không áp dụng (D1 không có API công khai) | - |

## A06 - Thành phần có lỗ hổng

| Mục | Trạng thái | Ở đâu |
|---|---|---|
| Phụ thuộc lúc chạy | Tối thiểu: `three`, `@dimforge/rapier3d-compat` (bản ghim cứng); Worker không có phụ thuộc npm | `package.json` |
| Rà định kỳ | Chưa tự động (GitHub Actions không chạy được - billing); chạy tay `npm audit --omit=dev` trước mỗi đợt | - |

## A07 - Xác thực

| Mục | Trạng thái | Ở đâu |
|---|---|---|
| Không mật khẩu | Đạt - khách = thiết bị; tài khoản chỉ qua Google (sau Zalo / Facebook) | `danh-tinh.ts` |
| State OAuth sống 10 phút, dùng một lần | Đạt | `dang_nhap_tam`, `danh-tinh.ts` |

## A08 - Toàn vẹn phần mềm / dữ liệu

| Mục | Trạng thái | Ở đâu |
|---|---|---|
| Migration D1 bất biến | Đạt - mã băm từng tệp ở `MA_BAM.txt`, phép thử chặn sửa + đánh số liên tục | `workers/api/migrations/`, `dot-4-c1.test.ts` |
| Tài nguyên có mã băm trong tên | Đạt - mô hình `<id>.<hash>.glb`, gói offline kèm mã băm từng tệp | `tools/tai-nguyen/dung.mjs`, `offline-manifest.json` |

## A09 - Ghi nhật ký / giám sát

| Mục | Trạng thái | Ở đâu |
|---|---|---|
| Nhật ký quản trị chỉ-thêm | Đạt (bảng + trigger); dùng khi có studio (C3) | migration `0001` (`nhat_ky`) |
| Tín hiệu trình duyệt tự động | Đạt - chỉ ghi nhận, không khoá (Q3) | `/api/tin-hieu`, migration `0005` |
| Tố cáo / kháng nghị | Đạt (ghi); trang duyệt CHỜ C3 | migration `0007` |
| IP | Đạt - KHÔNG lưu IP thô; chỉ băm (SHA-256 + khoá) làm khoá giới hạn tần suất, xoá sau 2 giờ | `gioi-han.ts` |

## A10 - SSRF

| Mục | Trạng thái | Ở đâu |
|---|---|---|
| Worker gọi ra ngoài | Chỉ hai đích CỐ ĐỊNH trong mã: `api.xanuicam.vn/api/ban-do-3d/public` (cron, tới C4) và `oauth2.googleapis.com/token`; không có URL nào lấy từ người dùng | `dong-bo.ts`, `danh-tinh.ts` |

## Giới hạn tần suất (bổ sung)

Trần mỗi phút theo IP đã băm + thiết bị cho mọi tuyến ghi, vượt thì 429 + Retry-After (`gioi-han.ts`). Luật WAF / Rate Limiting của Cloudflare ở biên là tuỳ chọn của người dùng trên dashboard.
