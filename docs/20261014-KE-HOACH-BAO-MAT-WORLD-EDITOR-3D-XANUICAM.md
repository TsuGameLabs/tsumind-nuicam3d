# KẾ HOẠCH XÂY DỰNG & PHÁT TRIỂN HỆ THỐNG BẢO MẬT
## Trang quản trị / World Editor / Level Editor — `3d.xanuicam.vn`

| Mục | Nội dung |
|---|---|
| Phiên bản | 1.0 (bản thảo thảo luận) |
| Ngày lập | 14/10/2026 |
| Phạm vi | World Editor, trang quản trị, API, kho tài nguyên 3D, pipeline build/deploy |
| Nền tảng đích | Android, iOS, macOS, Windows, Linux (Chrome, Safari, Firefox, Edge) |
| Tài liệu gốc | `20260912-huong-dan-che-giau-comment-production.md` + kế hoạch 5 mục (PASTED) |

---

## 0. Đọc trước: nguyên tắc thực tế về "bảo vệ tuyệt đối"

Mọi thứ trình duyệt **vẽ ra màn hình hoặc chạy trên máy người dùng** thì người dùng đó về bản chất đều có thể sao chép: JS đã tải về, model `.glb` đã nạp vào GPU, texture, âm thanh. Không có công nghệ web nào ngăn chặn 100% điều này (kể cả DevTools bị chặn, chuột phải bị khoá, obfuscation).

Vì vậy kế hoạch này **không** đặt mục tiêu "không thể bị lộ", mà đặt mục tiêu **khả thi và đo lường được**:

1. **Không đặt giá trị cốt lõi ở client.** Logic quan trọng, quyền, dữ liệu gốc chạy và nằm trên server.
2. **Nâng chi phí tấn công** (obfuscation, token ngắn hạn, rate limit, giảm chất lượng asset ở client).
3. **Phát hiện & truy vết** (watermark, audit log, cảnh báo bất thường).
4. **Có đòn bẩy pháp lý** (điều khoản, bản quyền, quy trình gỡ bỏ/takedown).
5. **Không phá trải nghiệm hợp lệ** (hiệu năng, khả năng truy cập, thiết bị di động).

Phân bổ công sức: ưu tiên **Server + Auth + Asset delivery** (hiệu quả thật) trước, **Anti-debug/Obfuscation** (chỉ là rào cản mềm) sau.

---

## 1. Mục tiêu & tiêu chí thành công

| # | Mục tiêu | Tiêu chí đo lường |
|---|---|---|
| G1 | Không rò rỉ comment/cấu hình/secret qua DevTools Production | Quét build tự động: 0 comment, 0 `console.*`, 0 `debugger`, 0 `.map` public |
| G2 | Kiểm soát truy cập chặt chẽ theo vai trò | 100% endpoint có kiểm tra quyền phía server; pass test T1–T5 |
| G3 | Tài nguyên 3D không truy cập được bằng URL công khai | Request không token → 401/403; token hết hạn → 403 |
| G4 | Chống lạm dụng/bot/tấn công mạng | WAF + rate limit hoạt động; pass kiểm thử OWASP Top 10 |
| G5 | Truy vết được rò rỉ | Mọi asset tải về gắn watermark theo phiên/người dùng; audit log đầy đủ |
| G6 | Chạy mượt trên mọi thiết bị | Pass ma trận thiết bị (Mục 12); FPS/tải trang trong ngưỡng |

---

## 2. Phân loại tài sản cần bảo vệ

| Hạng | Tài sản | Nơi lưu | Mức bảo vệ |
|---|---|---|---|
| **A – Tối mật** | Secret, API key, khoá ký JWT, connection string, dữ liệu người dùng, bản gốc (master) model/map | Secret Manager / server / kho riêng | Không bao giờ xuống client |
| **B – Mật** | Logic nghiệp vụ editor, luật phân quyền, thuật toán tính toán, dữ liệu level chưa phát hành | Server (authoritative) | Chỉ trả kết quả, không trả thuật toán |
| **C – Nội bộ** | Asset 3D bản dùng để render (đã nén/giảm chất lượng), bundle JS | CDN sau xác thực | Token ngắn hạn, watermark, obfuscation |
| **D – Công khai** | Trang giới thiệu, ảnh marketing | CDN công khai | Bảo vệ cơ bản (hotlink, cache) |

> Quy tắc: tài sản hạng A/B **không được đưa vào bundle client** dưới bất kỳ hình thức nào (kể cả đã mã hoá, vì khoá giải mã cũng phải nằm ở client).

---

## 3. Mô hình mối đe doạ (Threat Model)

| Mối đe doạ | Ví dụ | Biện pháp chính |
|---|---|---|
| Đảo ngược mã nguồn | Tải JS, deobfuscate | Chuyển logic lên server; obfuscation làm chậm; bản quyền/pháp lý |
| Đánh cắp asset 3D | Tải `.glb`, chụp từ GPU (RenderDoc, extension) | Token ngắn hạn, LOD/giảm chất lượng, watermark, giới hạn tải |
| Chiếm quyền tài khoản | Brute force, credential stuffing, đánh cắp token | MFA, rate limit, token xoay vòng, phát hiện bất thường |
| Leo thang đặc quyền | Sửa request để tự nâng vai trò | Kiểm quyền phía server (RBAC + kiểm tra sở hữu đối tượng) |
| Tiêm nhiễm | XSS, SQLi, SSRF, upload file độc hại | Validation, CSP, tham số hoá truy vấn, quét file upload |
| Lạm dụng/DoS | Bot hút băng thông, spam API | Cloudflare WAF, Bot Management, rate limit, quota |
| Lộ qua nguồn phụ | Source map, git history, comment, `.env` | Pipeline tự động + secret scanning |
| Chuỗi cung ứng | Thư viện npm độc hại | Khoá phiên bản, `npm audit`, SCA, review dependency |
| Mối đe doạ nội bộ | Người có quyền tải/sao chép hàng loạt | Phân quyền tối thiểu, audit log, cảnh báo khối lượng |

---

## 4. Kiến trúc bảo mật tổng thể (Defense in Depth)

```
┌───────────────────────────────────────────────────────────────┐
│ L1. CLIENT (Browser: WebGL/WebGPU – Three.js/Babylon.js)      │
│  • Bundle minify + obfuscate, không comment/console/sourcemap │
│  • UI theo vai trò (CHỈ để tiện dùng, KHÔNG phải kiểm soát)   │
│  • Phát hiện bất thường nhẹ + báo về server                   │
└───────────────────────────────┬───────────────────────────────┘
                                │ HTTPS (TLS1.2+/HSTS) / WSS
┌───────────────────────────────▼───────────────────────────────┐
│ L2. EDGE (Cloudflare)                                         │
│  • WAF, Bot Management, Rate Limiting, DDoS                   │
│  • Hotlink protection, Cache rules, Signed-URL Worker         │
│  • Security headers, mTLS tới origin (Authenticated Origin)   │
└───────────────────────────────┬───────────────────────────────┘
                                │
┌───────────────────────────────▼───────────────────────────────┐
│ L3. APPLICATION / API (Node.js)                               │
│  • AuthN: OIDC/JWT ngắn hạn + refresh xoay vòng + MFA         │
│  • AuthZ: RBAC T1–T5 + ABAC (kiểm tra sở hữu/đối tượng)       │
│  • Server-authoritative: validate mọi thao tác editor         │
│  • Input validation, output encoding, CSRF, CORS chặt         │
└───────────────────────────────┬───────────────────────────────┘
                                │ mạng riêng
┌───────────────────────────────▼───────────────────────────────┐
│ L4. DATA & ASSET                                              │
│  • DB mã hoá at-rest, backup mã hoá, truy cập tối thiểu       │
│  • Object storage private (S3/R2): chỉ truy cập qua URL ký    │
│  • Secret Manager (Vault/AWS SM), KMS                         │
└───────────────────────────────┬───────────────────────────────┘
                                │
┌───────────────────────────────▼───────────────────────────────┐
│ L5. GIÁM SÁT & PHẢN ỨNG                                       │
│  • Audit log bất biến, SIEM/Alert, Sentry (source map private)│
│  • Quy trình ứng phó sự cố, diễn tập định kỳ                  │
└───────────────────────────────────────────────────────────────┘
```

---

## 5. Lớp Client: Build an toàn & làm rối mã nguồn

### 5.1 Chọn phương án theo loại project (từ tài liệu gốc)

| Loại | Công cụ | Ghi chú cho World Editor |
|---|---|---|
| **A – Bundler** (Vite/Webpack/esbuild) | Terser, cssnano, html-minifier-terser | **Áp dụng chính** cho World Editor (SPA 3D) |
| **B – SSR** (Node/PHP/Blade/EJS…) | Comment cú pháp "an toàn" | Áp dụng cho trang quản trị render server |
| **C – Trang tĩnh** | html-minifier-terser, clean-css-cli, terser | Trang giới thiệu/landing |

### 5.2 Cấu hình Vite production (đề xuất)

```js
// vite.config.js
import { defineConfig } from 'vite';
import obfuscator from 'vite-plugin-javascript-obfuscator';

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';
  return {
    build: {
      minify: 'terser',
      sourcemap: false,            // KHÔNG sinh .map public
      terserOptions: {
        compress: { drop_console: true, drop_debugger: true },
        format: { comments: false },
      },
    },
    plugins: isProd ? [
      obfuscator({
        // Chỉ áp dụng cho mã của chúng ta, KHÔNG áp cho three.js/vendor
        include: ['src/**/*.js', 'src/**/*.ts'],
        exclude: [/node_modules/],
        options: {
          compact: true,
          controlFlowFlattening: false, // bật sẽ làm chậm đáng kể trên mobile
          stringArray: true,
          stringArrayEncoding: ['base64'],
          stringArrayThreshold: 0.75,
          renameGlobals: false,
          selfDefending: false,         // dễ gây lỗi/lag, bật khi đã benchmark
          debugProtection: false,       // xem 5.5
        },
      }),
    ] : [],
  };
});
```

**Lưu ý hiệu năng:** `controlFlowFlattening`, `deadCodeInjection`, `selfDefending` có thể làm giảm FPS và tăng dung lượng đáng kể, nhất là trên Android/iOS tầm trung. Chỉ obfuscate **module logic riêng**, không obfuscate vòng lặp render nóng (hot path) và thư viện bên thứ ba. Phải benchmark trước/sau.

### 5.3 Giấy phép thư viện bên thứ ba (điểm cần chỉnh so với tài liệu gốc)

Tài liệu gốc xoá 100% comment, kể cả `/*! license */`. Nhiều thư viện (MIT/BSD/Apache như Three.js) **yêu cầu giữ thông báo bản quyền**. Cách xử lý hợp lệ:

- Vẫn xoá comment khỏi bundle (không lộ trong DevTools).
- Tạo trang/tệp **"Third-Party Notices"** (ví dụ `/legal/third-party-notices` có thể truy cập sau đăng nhập hoặc trong mục "Giới thiệu") tự sinh từ danh sách dependency (`license-checker`, `rollup-plugin-license`).
- Lưu ý: điều này **không** tạo thêm comment trong bundle, nhưng đáp ứng nghĩa vụ giấy phép.

### 5.4 Quản lý Source Map

- `sourcemap: false` cho build deploy public.
- Nếu cần debug lỗi production: build riêng `sourcemap: 'hidden'`, **chỉ upload** lên Sentry (self-hosted/private) trong CI, **xoá** `.map` trước khi đẩy lên server web.
- CI kiểm tra: `find dist -name "*.map"` phải rỗng.

### 5.5 Anti-debug / phát hiện DevTools — đánh giá & cách làm có kiểm soát

Kế hoạch gốc có: chặn F12/Ctrl+Shift+I/Ctrl+U, chuột phải, phát hiện DevTools, chuyển hướng. Đánh giá thực tế:

| Biện pháp | Hiệu quả thật | Tác dụng phụ | Khuyến nghị |
|---|---|---|---|
| Chặn phím tắt | Rất thấp (mở DevTools qua menu, hoặc `view-source:`, curl, proxy) | Hại truy cập (bàn phím/screen reader) | Không dựa vào; nếu dùng, chỉ ở vùng canvas |
| Chặn chuột phải | Rất thấp | Phiền người dùng; mobile không có | Chỉ áp dụng trên canvas editor |
| Phát hiện DevTools (timing/kích thước) | Thấp–trung bình | **Nhiều false positive** (cửa sổ docked, màn hình nhỏ, zoom, mobile) → khoá nhầm người dùng hợp lệ | Chỉ **cảnh báo + ghi log**, không khoá cứng |
| `debugger` trap | Thấp, bị bypass dễ | Làm treo trình duyệt, tệ cho hiệu năng | Không khuyến nghị |
| Obfuscation | Trung bình (làm chậm) | Tăng kích thước, giảm hiệu năng | Dùng có chọn lọc (5.2) |

**Chính sách đề xuất (3 mức, bật theo vai trò/môi trường):**

- **Mức 1 (mặc định):** Chỉ ghi nhận tín hiệu (DevTools mở, dấu hiệu automation/headless) gửi telemetry, **không** chặn.
- **Mức 2 (tài khoản/vùng nhạy cảm):** Hiển thị cảnh báo, tạm dừng tải thêm asset, yêu cầu xác thực lại.
- **Mức 3 (nghi ngờ rõ ràng, như nhiều tín hiệu + hành vi tải hàng loạt):** Server thu hồi phiên, khoá tài khoản chờ xét duyệt.

Quyết định khoá/chặn luôn do **server** đưa ra dựa trên nhiều tín hiệu, không để client tự quyết (client có thể bị sửa).

### 5.6 Giữ comment ở môi trường Development (theo tài liệu gốc)

- `npm run dev`/`npm start`: không minify, không obfuscate, giữ comment, bật sourcemap.
- Chỉ `npm run build` với `NODE_ENV=production` mới xoá comment/obfuscate.
- Quy định nội dung comment (không secret, không path nội bộ, không logic bảo mật) áp dụng **mọi môi trường** — ghi vào `CONTRIBUTING.md`.

---

## 6. Lớp Edge: Cloudflare & HTTP bảo mật

### 6.1 Cấu hình đề xuất

| Hạng mục | Thiết lập |
|---|---|
| WAF | Bật Managed Rules (OWASP), chế độ chặn; thêm rule tuỳ chỉnh cho `/api/admin/*` |
| Bot Management | Bot Fight/Super Bot Fight; thử thách (Turnstile) ở đăng nhập, đăng ký, tải asset hàng loạt |
| Rate Limiting | Đăng nhập: 5 lần/phút/IP+tài khoản; API: theo token; tải asset: theo phiên |
| Hotlink Protection | Chặn Referer lạ cho `/assets/*` (chỉ là lớp phụ; Referer có thể giả) |
| TLS | TLS 1.2+ (ưu tiên 1.3), HSTS preload, Always HTTPS |
| Origin | Chỉ nhận traffic từ Cloudflare (Authenticated Origin Pulls hoặc Tunnel); ẩn IP origin |
| DDoS | Bật bảo vệ L3/L4/L7 mặc định |

### 6.2 Security headers

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self';
  img-src 'self' data: blob:; connect-src 'self' https://api.3d.xanuicam.vn wss://api.3d.xanuicam.vn;
  worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
```

> Ghi chú: Three.js/Babylon.js có thể cần `blob:`/`worker-src` (Draco/Basis decoder). Kiểm thử CSP trên đủ trình duyệt, dùng `Content-Security-Policy-Report-Only` trước khi bật cứng.

---

## 7. Xác thực, phân quyền & quản lý phiên

### 7.1 Ma trận vai trò T1–T5 (đề xuất — cần xác nhận lại với nghiệp vụ thực tế)

| Quyền | T1 Khách/Xem | T2 Biên tập viên | T3 Biên tập cao cấp | T4 Quản trị | T5 Quản trị cấp cao |
|---|:--:|:--:|:--:|:--:|:--:|
| Xem bản đã phát hành | ✅ | ✅ | ✅ | ✅ | ✅ |
| Mở World Editor | ❌ | ✅ | ✅ | ✅ | ✅ |
| Sửa level/đối tượng của mình | ❌ | ✅ | ✅ | ✅ | ✅ |
| Sửa level của người khác | ❌ | ❌ | ✅ | ✅ | ✅ |
| Tải lên asset mới | ❌ | ✅ (chờ duyệt) | ✅ | ✅ | ✅ |
| Duyệt/Phát hành nội dung | ❌ | ❌ | ✅ | ✅ | ✅ |
| Quản lý người dùng & vai trò | ❌ | ❌ | ❌ | ✅ (≤T3) | ✅ (tất cả) |
| Xem audit log | ❌ | ❌ | ❌ | ✅ | ✅ |
| Cấu hình hệ thống/bảo mật, khoá, secret | ❌ | ❌ | ❌ | ❌ | ✅ |
| Xuất/tải bản gốc (master) | ❌ | ❌ | ❌ | ❌ | ✅ (có phê duyệt kép) |

### 7.2 Nguyên tắc xác thực

- Đăng nhập: mật khẩu mạnh (Argon2id) hoặc SSO/OIDC; **MFA bắt buộc từ T2 trở lên** (TOTP/WebAuthn; T4–T5 ưu tiên khoá phần cứng/passkey).
- Access token (JWT) sống **5–15 phút**, ký bất đối xứng (RS256/EdDSA), `kid` xoay khoá định kỳ.
- Refresh token **xoay vòng** (rotation) + phát hiện tái sử dụng (reuse detection → thu hồi toàn bộ chuỗi).
- Lưu token: cookie `HttpOnly; Secure; SameSite=Strict` (ưu tiên) thay vì localStorage.
- Ràng buộc phiên: gắn với thiết bị/fingerprint nhẹ; cảnh báo khi đổi IP/quốc gia bất thường.
- Khoá tạm tài khoản sau nhiều lần sai; thông báo cho chủ tài khoản.
- Danh sách phiên đang hoạt động, cho phép thu hồi từ xa.

### 7.3 Nguyên tắc phân quyền

- **Mọi** kiểm tra quyền thực hiện ở server, mỗi request (deny-by-default).
- Kiểm tra cả **vai trò** (RBAC) và **quyền trên từng đối tượng** (ABAC: chủ sở hữu, dự án, trạng thái).
- Giao diện ẩn/hiện nút theo vai trò chỉ để tiện dùng; không coi là biện pháp bảo mật.
- Thao tác nhạy cảm (đổi vai trò, phát hành, xoá hàng loạt, xuất master) yêu cầu **xác thực lại** (step-up) và/hoặc **phê duyệt kép**.
- Nguyên tắc đặc quyền tối thiểu; rà soát quyền định kỳ hằng quý.

---

## 8. Bảo vệ tài nguyên 3D & dữ liệu thế giới mở

### 8.1 Luồng phân phối asset

```
Client ──(1) yêu cầu asset + session──► API
API ──(2) kiểm tra quyền, giới hạn, ghi log──► 
API ──(3) cấp URL ký, hết hạn 30–120 giây, gắn user/session──► Client
Client ──(4) tải qua Cloudflare/Worker (xác minh chữ ký)──► Object Storage (private)
```

Ví dụ xác minh URL ký tại Cloudflare Worker (mô phỏng):

```js
// worker.js — xác minh chữ ký HMAC, hết hạn, gắn phiên
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const { exp, sid, sig } = Object.fromEntries(url.searchParams);
    if (!exp || !sid || !sig || Date.now() / 1000 > Number(exp))
      return new Response('Forbidden', { status: 403 });

    const data = `${url.pathname}|${exp}|${sid}`;
    const key = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(env.SIGNING_SECRET),
      { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify(
      'HMAC', key, hexToBytes(sig), new TextEncoder().encode(data));
    if (!ok) return new Response('Forbidden', { status: 403 });

    return env.ASSETS_BUCKET.get(url.pathname.slice(1))
      .then(o => o ? new Response(o.body, { headers: { 'Cache-Control': 'private, no-store' } })
                   : new Response('Not found', { status: 404 }));
  },
};
```

### 8.2 Các lớp bảo vệ asset

| Lớp | Mô tả | Giá trị thực |
|---|---|---|
| URL ký ngắn hạn | Không có URL công khai cố định | Cao (chặn truy cập chéo, chia sẻ link) |
| Giới hạn tốc độ/khối lượng | Quota theo người dùng/phiên, cảnh báo khi tải bất thường | Cao (chặn hút hàng loạt) |
| **Phân tầng chất lượng** | Client chỉ nhận bản đã nén/giảm poly (Draco/Meshopt, KTX2); **bản master không bao giờ ra client** | Cao (giảm giá trị bị đánh cắp) |
| **Watermark** | Hình ảnh/texture: watermark ẩn (steganography) theo user/phiên; model: dấu trong vertex/metadata có thể truy vết | Cao cho truy vết, không ngăn sao chép |
| Streaming theo chunk/LOD | Chỉ tải phần cần để render, khó thu trọn bộ | Trung bình |
| Mã hoá nội dung (tuỳ chọn) | Giải mã trong worker/WASM | Thấp–trung bình (khoá vẫn ở client) |
| Chống hotlink | Cloudflare rule | Phụ trợ |
| Pháp lý | Điều khoản sử dụng, bản quyền, DMCA/takedown | Cao khi cần xử lý vi phạm |

### 8.3 Dữ liệu thế giới/level

- Bản **authoritative** của level lưu ở server; client chỉ giữ bản làm việc (working copy).
- Mọi thay đổi gửi dạng **lệnh (command/operation)**, server **validate** (quyền, giới hạn kích thước, schema) rồi mới ghi.
- Phiên bản hoá (versioning) + khả năng hoàn tác; khoá cạnh tranh (optimistic locking) khi nhiều người cùng sửa.
- Upload: giới hạn loại/kích thước, quét mã độc, kiểm tra định dạng `.glb/.gltf` (loại bỏ script/extension lạ), lưu ở bucket cô lập.

---

## 9. Server-authoritative: đưa logic nhạy cảm ra khỏi client

| Chức năng | Ở client | Ở server |
|---|---|---|
| Hiển thị, điều khiển camera, gizmo | ✅ | |
| Dự đoán/hiển thị tức thì (optimistic UI) | ✅ | |
| Kiểm tra hợp lệ thao tác | | ✅ (nguồn sự thật) |
| Thuật toán nghiệp vụ/tính toán nhạy cảm | | ✅ |
| Quyền, phân vai, phát hành | | ✅ |
| Xuất/đóng gói bản build của game | | ✅ |

Nguyên tắc: **client là không đáng tin**. Mọi dữ liệu từ client được coi là đầu vào độc hại cho đến khi server xác thực.

---

## 10. Bảo mật dữ liệu & secret

- **Secret:** Vault/AWS Secrets Manager/Cloudflare Secrets; không có trong git, bundle, comment (theo Mục 5 tài liệu gốc); `.env` không commit.
- **Secret scanning:** `gitleaks`/`trufflehog` trong pre-commit và CI; quét cả git history.
- **Mã hoá:** TLS in-transit; at-rest cho DB, object storage, backup (KMS); mã hoá trường nhạy cảm.
- **Backup:** 3-2-1, mã hoá, thử khôi phục định kỳ.
- **Xử lý lỗi:** không trả stack trace/thông tin hệ thống ra client; thông báo lỗi chung chung.
- **Dependency:** khoá phiên bản (lockfile), `npm audit`/Snyk/Dependabot, chỉ dùng nguồn tin cậy.

---

## 11. Giám sát, audit & ứng phó sự cố

### 11.1 Audit log (bất biến)

Ghi: đăng nhập/đăng xuất, đổi quyền, tạo/sửa/xoá/phát hành level, cấp URL asset, tải khối lượng lớn, thất bại phân quyền, thay đổi cấu hình. Trường: thời gian, user, vai trò, IP, thiết bị, hành động, đối tượng, kết quả.

### 11.2 Cảnh báo

- Đăng nhập thất bại hàng loạt / từ vị trí bất thường.
- Một tài khoản tải số lượng asset vượt ngưỡng.
- Tín hiệu DevTools/automation lặp lại (xem 5.5).
- Thay đổi quyền, hoặc truy cập `/admin` ngoài giờ.
- Bản build chứa `.map`/comment/secret (chặn deploy).

### 11.3 Quy trình ứng phó sự cố

1. Phát hiện & phân loại mức độ → 2. Cô lập (thu hồi phiên/token, khoá tài khoản) → 3. Xoá bỏ & khắc phục (xoay khoá, vá lỗi) → 4. Khôi phục → 5. Báo cáo & rút kinh nghiệm → 6. Cập nhật kế hoạch. Diễn tập tối thiểu 2 lần/năm.

---

## 12. Tương thích đa nền tảng

| Nền tảng | Trình duyệt | Lưu ý bảo mật/hiệu năng |
|---|---|---|
| Windows / Linux | Chrome, Edge, Firefox | Kiểm thử WebGL2/WebGPU, CSP, worker |
| macOS | Chrome, Safari, Firefox | Safari hạn chế một số API WebGPU/WASM; kiểm thử riêng |
| Android | Chrome, Firefox, Samsung Internet | Obfuscation nặng gây lag; giới hạn bộ nhớ GPU |
| iOS/iPadOS | Safari (mọi trình duyệt dùng WebKit) | Giới hạn bộ nhớ tab, không có DevTools tương đương → phát hiện DevTools vô nghĩa |

**Kiểm thử bắt buộc:** FPS mục tiêu (≥30 trên mobile tầm trung, ≥60 trên desktop), thời gian tải ban đầu, bộ nhớ GPU, cảnh báo giả của cơ chế phát hiện (false positive), cuộn/zoom/xoay màn hình, chế độ tối/sáng.

---

## 13. CI/CD an toàn & kiểm tra tự động

### 13.1 Pipeline

```
Commit → Lint + Secret scan → Test → SCA/audit → Build production
      → Verify build (script bên dưới) → Upload sourcemap lên Sentry (private)
      → Xoá .map → Deploy staging → Kiểm thử bảo mật → Phê duyệt → Deploy production
```

### 13.2 Script xác minh build (cải tiến so với `grep` gốc)

Lệnh `grep -rE "//|/\*"` trong tài liệu gốc sẽ báo **nhầm** rất nhiều (URL như `https://`, chuỗi regex). Nên dùng script kiểm tra chính xác hơn:

```js
// scripts/verify-build.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { parse } from 'acorn';           // npm i -D acorn

const DIST = 'dist';
const errors = [];

function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    const ext = extname(p);

    if (ext === '.map') errors.push(`Source map: ${p}`);
    if (/LICENSE/i.test(f)) errors.push(`License file: ${p}`);

    const src = ['.js', '.css', '.html'].includes(ext) ? readFileSync(p, 'utf8') : null;
    if (!src) continue;

    if (ext === '.js') {
      const comments = [];
      try { parse(src, { ecmaVersion: 'latest', sourceType: 'module', onComment: comments }); }
      catch { /* bundle không parse được → ghi nhận để rà soát */ errors.push(`Parse lỗi: ${p}`); }
      if (comments.length) errors.push(`${comments.length} comment JS: ${p}`);
      if (/\bdebugger\b/.test(src)) errors.push(`debugger: ${p}`);
      if (/console\.(log|info|debug)\(/.test(src)) errors.push(`console.*: ${p}`);
      if (/sourceMappingURL/.test(src)) errors.push(`sourceMappingURL: ${p}`);
    }
    if (ext === '.css' && /\/\*[\s\S]*?\*\//.test(src)) errors.push(`comment CSS: ${p}`);
    if (ext === '.html' && /<!--/.test(src)) errors.push(`comment HTML: ${p}`);
    if (/(api[_-]?key|secret|password|BEGIN (RSA )?PRIVATE KEY)/i.test(src))
      errors.push(`Nghi ngờ secret: ${p}`);
  }
}

walk(DIST);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Build sạch.');
```

> Cho phép ngoại lệ có kiểm soát (ví dụ chuỗi "password" trong nhãn giao diện) bằng danh sách allow-list có review. Script chạy trong CI; **fail = chặn deploy**.

### 13.3 Kiểm thử bảo mật

- SAST (Semgrep/CodeQL), DAST (OWASP ZAP), kiểm thử xâm nhập định kỳ (ít nhất 1 lần/năm và sau thay đổi lớn).
- Kiểm thử phân quyền tự động theo ma trận T1–T5 (mỗi endpoint × mỗi vai trò).
- Kiểm thử "tải asset không token", "token hết hạn", "token của user khác".

---

## 14. Quy tắc comment & nội dung mã nguồn (tổng hợp từ tài liệu gốc)

**Cấm tuyệt đối trong comment mọi môi trường:** logic bảo mật/nghiệp vụ backend, đường dẫn nội bộ, tài khoản/mật khẩu/API key/token, IP/DB/connection string, ghi chú "bypass tạm".

**Template SSR – cú pháp comment an toàn:**

| Engine | Tránh | Dùng |
|---|---|---|
| Blade | `<!-- -->` | `{{-- --}}` |
| EJS | `<!-- -->` | `<%# %>` |
| Pug | `//` | `//-` |
| Handlebars | `<!-- -->` | `{{! }}` |
| Twig | `<!-- -->` | `{# #}` |
| ERB | `<!-- -->` | `<%# %>` |
| PHP | `<!-- -->` | `/* */`, `//` |

Ghi chú kỹ thuật dài hạn → `README.md`, `CHANGELOG.md`, commit message, wiki nội bộ có phân quyền.

---

## 15. Lộ trình triển khai

| Giai đoạn | Nội dung | Kết quả bàn giao |
|---|---|---|
| **P0 – Nền tảng (Tuần 1–2)** | Kiểm kê tài sản, threat model, chốt ma trận T1–T5, secret scan, dọn comment/secret hiện có | Tài liệu phân loại, báo cáo rà soát |
| **P1 – Build sạch (Tuần 2–3)** | Cấu hình Vite/Terser, tắt sourcemap public, script verify-build, CI chặn deploy | Pipeline build an toàn |
| **P2 – Auth & RBAC (Tuần 3–6)** | MFA, JWT ngắn hạn + refresh xoay vòng, RBAC+ABAC, step-up, audit log | Auth hoàn chỉnh, test T1–T5 |
| **P3 – Edge (Tuần 5–7)** | Cloudflare WAF/Bot/Rate limit, headers, CSP, ẩn origin | Edge hardening |
| **P4 – Asset (Tuần 6–10)** | URL ký ngắn hạn, Worker, phân tầng chất lượng, nén, watermark, quota | Kho asset private |
| **P5 – Server-authoritative editor (Tuần 8–12)** | Command/validate phía server, versioning, upload an toàn | Editor an toàn dữ liệu |
| **P6 – Obfuscation & tín hiệu (Tuần 10–12)** | Obfuscate chọn lọc, telemetry DevTools/automation (chỉ cảnh báo), benchmark | Bundle tối ưu + đo hiệu năng |
| **P7 – Giám sát & kiểm thử (Tuần 12–14)** | SIEM/alert, pentest, đa nền tảng, diễn tập sự cố | Báo cáo kiểm thử, runbook |
| **P8 – Vận hành** | Rà soát quý, cập nhật phụ thuộc, xoay khoá, huấn luyện đội ngũ | Chu trình cải tiến liên tục |

---

## 16. Checklist trước mỗi lần deploy Production

**Build & mã nguồn**
- [ ] `npm run build` chạy với `NODE_ENV=production`; `verify-build` pass (0 comment JS/CSS/HTML).
- [ ] Không có `*.LICENSE.txt`; trang Third-Party Notices đã cập nhật.
- [ ] Không còn `console.*`, `debugger` trong bundle.
- [ ] Không có file `.map` trên máy chủ public; sourcemap đã đẩy lên Sentry private.
- [ ] Không có secret/key/path nội bộ trong bundle (secret scan pass).
- [ ] `npm run dev` vẫn giữ comment, không minify.

**Truy cập & dữ liệu**
- [ ] Ma trận T1–T5 pass 100% test phân quyền tự động.
- [ ] MFA bắt buộc từ T2; token/refresh đúng chính sách.
- [ ] Asset không truy cập được khi thiếu/hết hạn/sai token.
- [ ] Bản master không có trong bất kỳ phản hồi nào tới client.

**Edge & hạ tầng**
- [ ] WAF, Bot, Rate limit, HSTS, CSP đang bật đúng chế độ.
- [ ] Origin chỉ nhận traffic từ Cloudflare.
- [ ] Audit log và cảnh báo hoạt động.

**Tương thích**
- [ ] Editor chạy mượt trên Chrome/Safari/Firefox/Edge (Desktop + Mobile) sau obfuscation.
- [ ] Không có false positive của cơ chế phát hiện DevTools trên thiết bị kiểm thử.

---

## 17. Rủi ro còn lại (Residual Risk) — cần chấp nhận có ý thức

| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| Người dùng hợp lệ chụp/ghi lại cảnh render, trích xuất từ GPU | Cao (không thể loại bỏ) | Watermark, giảm chất lượng, điều khoản, giám sát |
| JS client bị deobfuscate | Trung bình | Không đặt logic quan trọng ở client |
| Anti-debug bị bypass | Cao | Chỉ dùng làm tín hiệu, không làm rào chắn |
| Lỗi 0-day thư viện/nền tảng | Trung bình | Cập nhật nhanh, SCA, WAF virtual patching |
| Nội gián có quyền cao | Trung bình | Phân quyền tối thiểu, phê duyệt kép, audit |

---

## 18. Tóm tắt nguyên tắc

> **Client:** chỉ chứa thứ bắt buộc để hiển thị; đã minify/obfuscate, không comment, không sourcemap, không secret.
> **Server:** là nguồn sự thật cho logic, quyền và dữ liệu; mọi thao tác đều được xác thực & ghi log.
> **Asset:** private, URL ký ngắn hạn, giảm chất lượng ở client, có watermark truy vết.
> **Edge:** WAF + Bot + Rate limit; origin được ẩn.
> **Vận hành:** tự động hoá kiểm tra, giám sát liên tục, sẵn sàng ứng phó.
> **Kỳ vọng:** mục tiêu là *làm cho việc tấn công tốn kém, dễ bị phát hiện và dễ truy vết* — không phải "không thể bị lộ".

---

## Phụ lục A — Các điểm cần xác nhận cùng nhóm phát triển

1. Stack thực tế: Three.js hay Babylon.js? Bundler nào? Node framework nào (Express/Fastify/Nest)?
2. Ý nghĩa chính xác từng cấp T1–T5 (bảng ở 7.1 là đề xuất).
3. Kho asset hiện dùng gì (S3, R2, server riêng)? Dung lượng và số lượng asset?
4. Có cần chế độ làm việc offline/PWA không (ảnh hưởng đến bảo vệ asset)?
5. Người dùng cuối của game có chơi trên cùng domain không, hay World Editor chỉ dành cho nội bộ?
6. Ngân sách và thời gian cho pentest/dịch vụ giám sát bên ngoài.
