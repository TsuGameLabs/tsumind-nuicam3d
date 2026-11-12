# Hướng dẫn dựng studio trò chơi 3D (Phase C3) - việc của người dùng, từng bước

> ⚠️ **HỒ SƠ (12/11/2026)**: hướng dẫn này ghi cách dựng studio lần đầu trên tên miền / Pages project CŨ. Trò chơi nay thuộc hệ
> sinh thái tsudev - tên miền, tên project và cách chuyển: `docs/CHUYEN_TEN_MIEN_TSUDEV.md` + `src/loi/ten-mien.ts`. Phần cấu
> hình Access / biến Worker / vai trò D1 vẫn đúng, chỉ thay tên miền.

> **TRẠNG THÁI 17/10/2026: ĐÃ XONG HẾT.** Studio chạy ở `studio3d.xanuicam.vn` (Access nhóm `nuicam`), dữ liệu đã chuyển giao
> (39 địa danh, 23 đơn vị), trang `quantri./cms/map-3d` đã gỡ khỏi ubnd (PR #1072). Mục "Chuyển giao" của studio nay là "Sao lưu".
> Tệp này giữ lại để dựng lại studio khi cần (ví dụ đổi tên miền, tài khoản Cloudflare mới).

Studio (`ubnd-3d-studio`) là trang quản trị của trò chơi `3d.xanuicam.vn`. Nó thay cho trang `quantri.xanuicam.vn/cms/map-3d`
của hệ thống điều hành. Phần mã đã xong và **đã phát hành**. Hiện studio **đóng hoàn toàn**: Worker trả `503 Studio chưa cấu hình
Cloudflare Access` cho mọi yêu cầu. Bạn chỉ cần làm các bước dưới đây, chừng 20 phút, chi phí 0 đồng.

> Thứ tự quan trọng: **dựng Cloudflare Access TRƯỚC (bước 2-3), gắn tên miền SAU (bước 4)**. Nhờ vậy studio không bao giờ lộ ra
> ngoài mà không có lớp đăng nhập.

Ở mọi bước, tên miền được dùng là `studio3d.xanuicam.vn` (tên đề xuất). Muốn dùng tên khác thì thay ở mọi chỗ - mã nguồn không ghi
cứng tên miền nào.

---

## Bước 0 - Phát hành mã (gõ trong Claude Code, có dấu `!` ở đầu)

Agent KHÔNG được tự chạy lệnh deploy production (bộ phân loại quyền chặn từ 17/10/2026), nên bạn gõ ba lệnh sau. Mỗi lệnh chạy một lần.
Thêm Worker không làm gián đoạn trò chơi: Worker chỉ có thêm tuyến `/api/studio/*`, và các tuyến này đóng cho tới bước 5.

```bash
! cd ~/projects/ban-do-3d/workers/api && npx wrangler d1 migrations apply ban-do-3d --remote && npx wrangler deploy
! cd ~/projects/ban-do-3d && npx wrangler pages project create ubnd-3d-studio --production-branch main
! cd ~/projects/ban-do-3d && npm run build:studio && cd studio-pages && npx wrangler pages deploy ../dist-studio --project-name ubnd-3d-studio --branch main
```

Kiểm: `curl -s https://ubnd-3d-studio.pages.dev/api/studio/toi` phải trả `{"status":"error","message":"Studio chưa cấu hình Cloudflare
Access ..."}` (HTTP 503). Thấy câu này là mã đã chạy và đang đóng đúng cách. Từ lúc làm xong bước 3 trở đi, lệnh curl này nhận màn
đăng nhập của Cloudflare (302) - cũng là đúng.

## Bước 1 - Chốt hai thứ

1. **Tên miền studio**: mặc định `studio3d.xanuicam.vn`.
2. **Danh sách email được vào studio**: email của chính bạn (chủ sở hữu) và của cán bộ sẽ biên tập. Cloudflare gửi mã đăng nhập
   (OTP) tới các email này, nên email phải nhận thư được. Gói miễn phí cho tối đa 50 người.

## Bước 2 - Bật Cloudflare Zero Trust (làm một lần)

1. Vào <https://one.dash.cloudflare.com> bằng tài khoản Cloudflare đang quản lý `xanuicam.vn`.
2. Lần đầu vào, Cloudflare hỏi **tên nhóm (team name)**, ví dụ `xanuicam`. Tên nhóm sinh ra **team domain**
   `xanuicam.cloudflareaccess.com`. **Ghi lại team domain** - bước 5 cần.
3. Chọn gói **Free** (0 đồng, tới 50 người). Cloudflare có thể đòi thêm thẻ thanh toán dù gói là 0 đồng. Đó là thủ tục của
   Cloudflare: gói Free không tự trừ tiền.
4. **Settings -> Authentication -> Login methods**: kiểm tra có **One-time PIN**. Nó có sẵn mặc định, không cần cài thêm gì.

## Bước 3 - Tạo ứng dụng Access bảo vệ studio

1. **Access -> Applications -> Add an application -> Self-hosted**.
2. **Application name**: `Studio Núi Cấm 3D`. **Session duration**: `24 hours`.
3. **Public hostname**: thêm **BA** dòng (bỏ sót dòng nào là còn một đường vào không có đăng nhập):

   | Subdomain | Domain |
   |---|---|
   | `studio3d` | `xanuicam.vn` |
   | *(để trống)* | `ubnd-3d-studio.pages.dev` |
   | `*` | `ubnd-3d-studio.pages.dev` (các bản xem trước) |

4. **Policies -> Add a policy**: tên `Can bo studio`, **Action = Allow**, **Include -> Emails** = các email ở bước 1.
5. **Save**. Mở lại ứng dụng vừa tạo, tab **Overview** (hoặc **Basic information**), rồi chép **Application Audience (AUD) Tag**.
   Đó là một chuỗi hex dài 64 ký tự. **Ghi lại** - bước 5 cần.

## Bước 4 - Gắn tên miền cho studio

1. **Workers & Pages -> `ubnd-3d-studio` -> Custom domains -> Set up a custom domain** -> nhập `studio3d.xanuicam.vn`.
2. Vì `xanuicam.vn` đang nằm trên Cloudflare, Cloudflare **tự tạo bản ghi DNS** (CNAME `studio3d` -> `ubnd-3d-studio.pages.dev`,
   có proxy). Bạn chỉ bấm **Activate domain**, rồi chờ trạng thái **Active** (thường 1-5 phút).

## Bước 5 - Đặt ba biến cho Worker `ban-do-3d-api`

Chọn **một** trong hai cách.

**Cách A - bảng điều khiển**: **Workers & Pages -> `ban-do-3d-api` -> Settings -> Variables and Secrets -> Add**. Thêm ba
biến, kiểu **Secret** (hoặc Text cũng được, không cái nào là mật khẩu):

| Tên biến | Giá trị |
|---|---|
| `ACCESS_TEAM_DOMAIN` | team domain ở bước 2, ví dụ `xanuicam.cloudflareaccess.com` (không có `https://`) |
| `ACCESS_AUD` | AUD Tag ở bước 3 |
| `STUDIO_CHU` | email của bạn (chủ sở hữu, luôn là Quản trị). Nhiều email thì cách nhau bằng dấu phẩy |

Bấm **Deploy** để biến có hiệu lực.

**Cách B - dòng lệnh** (trong Claude Code thì gõ dấu `!` ở đầu dòng):

```bash
cd ~/projects/ban-do-3d/workers/api
npx wrangler secret put ACCESS_TEAM_DOMAIN
npx wrangler secret put ACCESS_AUD
npx wrangler secret put STUDIO_CHU
```

> ⚠️ Lần `npx wrangler deploy` sau của Worker **giữ nguyên** các secret này, vì secret không nằm trong `wrangler.toml`. Biến kiểu
> **Text** đặt trên bảng điều khiển thì có thể bị lần deploy bằng dòng lệnh **xóa mất**. Vì vậy hãy chọn **Secret**.

## Bước 6 - Kiểm tra

1. Mở <https://studio3d.xanuicam.vn> -> màn đăng nhập Cloudflare -> nhập email -> nhập mã nhận qua thư.
2. Đầu trang phải hiện `<email của bạn> - Quản trị`, kèm các thẻ Địa danh, Cơ quan đơn vị, Nội dung trò chơi, Chuyển giao,
   Thế giới, Giám sát, Nhật ký, Người dùng.
3. Mở thử <https://ubnd-3d-studio.pages.dev> bằng cửa sổ ẩn danh: phải gặp màn đăng nhập Cloudflare (nếu không gặp, xem lại
   dòng thứ hai ở bước 3.3).

Nếu đầu trang báo lỗi:

| Thông báo | Nguyên nhân | Sửa |
|---|---|---|
| `Studio chưa cấu hình Cloudflare Access` | thiếu `ACCESS_TEAM_DOMAIN` / `ACCESS_AUD` | bước 5, nhớ bấm Deploy |
| `Chưa đăng nhập qua Cloudflare Access` | sai AUD / team domain, hoặc tên miền chưa nằm trong ứng dụng Access | chép lại AUD; kiểm bước 3.3 |
| Studio hiện ra **y hệt trò chơi** (`studio3d.../tham-quan` giống `3d.../tham-quan`), `/` là trang giới thiệu | tên miền studio bị gắn nhầm vào project TRÒ CHƠI `ubnd-3d` (gặp 17/10/2026 khi project studio chưa có) | gỡ `studio3d.xanuicam.vn` khỏi `ubnd-3d` -> Custom domains, gắn lại vào `ubnd-3d-studio`; trong ứng dụng Access đổi `ubnd-3d.pages.dev` thành `ubnd-3d-studio.pages.dev` |
| `ubnd-3d-studio.pages.dev` báo `DNS_PROBE_FINISHED_NXDOMAIN` | project studio chưa có bản deploy nào | chạy lệnh thứ ba ở bước 0 |
| `Email ... chưa được cấp vai trò` | email không có trong `STUDIO_CHU` và chưa được cấp vai trò | thêm vào `STUDIO_CHU`, hoặc nhờ Quản trị cấp |

## Bước 7 - Chuyển giao dữ liệu từ quantri. sang studio (làm MỘT lần)

1. Vào `https://quantri.xanuicam.vn/cms/map-3d` -> bấm **Tải tệp chuyển sang studio** -> được tệp
   `chuyen-sang-studio-3d-<ngày>.json`. Tệp chứa cả địa danh / đơn vị **đang ẩn**. Số điện thoại và danh bạ chỉ gồm những gì đang công khai.
2. Ở studio: **Chuyển giao -> Nhập tệp xuất** -> chọn tệp -> **Nhập** -> xác nhận. Studio thay toàn bộ dữ liệu trò chơi bằng
   tệp này **và tự TẮT đồng bộ tự động** từ quantri.
3. Từ lúc này **chỉ sửa ở studio**. Sửa ở `quantri./cms/map-3d` sẽ không còn tới được trò chơi nữa (trang đó bị gỡ ở Phase C4).
4. Ghi lại ngày chuyển giao, rồi báo agent. Sau **7 ngày** studio chạy ổn, agent làm **C4**: gỡ trang, tuyến API và bảng 223/224/227
   khỏi repo ubnd.

## Bước 8 - Cấp quyền cho cán bộ khác

1. Thêm email của họ vào **policy** của ứng dụng Access (bước 3.4). Không có bước này thì họ không qua được màn đăng nhập.
2. Ở studio: **Người dùng -> Cấp vai trò cho email mới** -> tích vai trò:

| Vai trò | Làm được |
|---|---|
| Quản trị | mọi thứ, kể cả chuyển giao, đồng bộ, cấp vai trò |
| Biên tập | sửa địa danh, đơn vị, câu nói |
| Xuất bản | xuất bản / quay lại gói thế giới từ World Editor |
| Giám sát | xem tố cáo, khóa / mở khóa thiết bị, duyệt kháng nghị, xem nhật ký |
| Thẩm định pháp lý | (chuẩn bị cho quy trình câu hỏi luật - Phase D5, cần bạn chỉ định người) |
| Agent | chỉ xem |

Mọi thao tác ghi đều để lại một dòng trong **Nhật ký**. Nhật ký chỉ thêm được, không ai sửa hay xóa được.

---

## Những việc khác chỉ bạn làm được (ngoài C3)

| Việc | Cách làm | Sau đó |
|---|---|---|
| Đăng nhập Google trong trò chơi (E1) | Google Cloud Console -> APIs & Services -> Credentials -> **OAuth client ID** (Web). Redirect URI `https://3d.xanuicam.vn/api/dang-nhap/google/ve`; màn đồng ý chỉ xin `openid profile`. Rồi ở `workers/api`: `npx wrangler secret put GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` | nút đăng nhập Google tự bật |
| Zalo / Facebook (E4) | ứng dụng ở developers.zalo.me + ứng dụng Meta ở chế độ Live; trang Chính sách riêng tư do UBND xã chịu trách nhiệm | gửi App ID cho agent |
| Thẩm định pháp lý (D5) | chỉ định người giữ vai trò Thẩm định pháp lý; duyệt danh sách điều luật đợt đầu (NĐ 168/2024...) | cấp vai trò ở studio, báo agent làm luồng duyệt câu hỏi |
| Đo thiết bị thật (G4) | chơi thử trên điện thoại yếu / trung bình / mạnh ở mức Thấp / Vừa / Cao | báo khung hình / máy nóng / chỗ giật |
| Gỡ nhãn CHƯA DUYỆT, cho máy tìm kiếm | người có thẩm quyền duyệt ranh giới chính thức của xã | báo agent gỡ `noindex` |
| Tuyến "Đường lên Núi Cấm - Chùa Vạn Linh" | xác nhận tuyến agent dựng (6 đoạn OSM, 5,5 km từ ĐT 948) | sửa ở World Editor nếu sai |
