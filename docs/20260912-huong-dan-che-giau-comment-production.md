# Chuẩn Hóa Xử Lý Comment Trong Source Code (Dev → Production)

## 1. Mục tiêu

- Khi mở **DevTools** trên môi trường **Production**, người dùng cuối **không được nhìn thấy bất kỳ comment nào** trong HTML, CSS, JS (kể cả comment ẩn dạng `<!-- -->`, `//`, `/* */`).
- Ở môi trường **Local/Development**, giữ nguyên comment để lập trình viên dễ đọc, dễ debug, dễ bàn giao.
- Comment **không bao giờ** được dùng để chứa thông tin nhạy cảm, bất kể môi trường nào.

Nguyên tắc cốt lõi: **không dựa vào ý thức tự giác của dev để xoá tay comment trước khi deploy**. Việc loại bỏ comment phải được **tự động hóa hoàn toàn** trong pipeline build/deploy, để không bao giờ xảy ra sai sót do quên xoá thủ công.

---

## 2. Ba phương án theo loại project

### Phương án A — Tự động hóa qua Build Tools / Bundlers (ưu tiên hàng đầu)

Áp dụng cho project dùng **Webpack, Vite, Rollup, esbuild, Parcel** (React, Vue, Angular, Next.js, v.v.)

| Loại file | Công cụ xử lý | Cách hoạt động |
|---|---|---|
| JS/TS | **Terser** (mặc định trong Vite/Webpack production mode) | Xoá toàn bộ comment (`//`, `/* */`), rút gọn biến, nén code |
| CSS/SCSS | **cssnano** / **esbuild css minify** | Xoá comment CSS, gộp rule, nén |
| HTML | **html-minifier-terser** (qua `html-webpack-plugin` hoặc `vite-plugin-html`) | Xoá `<!-- -->`, nén khoảng trắng |

**Cấu hình mẫu (Vite – `vite.config.js`):**
```js
export default defineConfig({
  build: {
    minify: 'terser',
    terserOptions: {
      compress: { drop_console: true, drop_debugger: true },
      format: { comments: false } // xoá 100% comment, kể cả /*! */ giữ license
    }
  }
});
```

**Cấu hình mẫu (Webpack – `webpack.config.js`):**
```js
const TerserPlugin = require('terser-webpack-plugin');

module.exports = {
  mode: 'production',
  optimization: {
    minimize: true,
    minimizer: [
      new TerserPlugin({
        terserOptions: {
          format: { comments: false }
        },
        extractComments: false // không tách comment ra file .LICENSE.txt riêng
      })
    ]
  }
};
```

> **Lưu ý quan trọng:** Terser mặc định giữ lại comment dạng `/*! ... */` (thường dùng cho license) và có thể tách chúng ra thành file `*.LICENSE.txt` đi kèm. Phải set `comments: false` và `extractComments: false` để đảm bảo xoá **100%**, kể cả file phụ này cũng không được sinh ra.

---

### Phương án B — Render phía Server (nổi bật cho HTML SSR / PHP / Laravel / Node SSR)

Với các trang render server-side, comment HTML thường bị "rò rỉ" ra output vì server chỉ thực thi logic, không tự xoá comment tĩnh.

**Nguyên tắc bắt buộc:**
1. **Comment logic/debug** (giải thích code, TODO, ghi chú backend) → viết bằng comment của ngôn ngữ server (`<?php // ... ?>`, `<%# ... %>`, `{{-- --}}` của Blade...) — các comment này **không bao giờ được gửi ra client** vì bị xử lý trước khi render HTML.
2. **Tuyệt đối không** dùng comment HTML thuần (`<!-- -->`) để ghi chú nội bộ trong file template, vì loại comment này **luôn** được gửi nguyên vẹn tới trình duyệt và hiện trong DevTools.
3. Với Laravel Blade: dùng `{{-- comment --}}` thay vì `<!-- comment -->` — Blade tự động loại bỏ comment này khi compile, không xuất hiện trong HTML output.
4. Với PHP thuần: dùng `<?php /* comment */ ?>` thay vì `<!-- comment -->`.
5. Với Node SSR (EJS, Pug, Handlebars...):
   - EJS: dùng `<%# comment %>` (bị loại bỏ khi render) thay vì `<!-- comment -->`.
   - Pug: dùng `//-` (unbuffered comment, không render ra HTML) thay vì `//` (buffered comment, vẫn ra HTML).
   - Handlebars: dùng `{{! comment }}` thay vì `<!-- comment -->`.

**Bảng tra nhanh cú pháp "comment an toàn" theo template engine:**

| Engine | Comment RÒ RỈ ra HTML (tránh) | Comment AN TOÀN (dùng) |
|---|---|---|
| PHP thuần | `<!-- -->` | `/* */`, `//` |
| Blade (Laravel) | `<!-- -->` | `{{-- --}}` |
| EJS | `<!-- -->` | `<%# %>` |
| Pug | `//` (buffered) | `//-` (unbuffered) |
| Handlebars | `<!-- -->` | `{{! }}` |
| Twig | `<!-- -->` | `{# #}` |
| ERB (Rails) | `<!-- -->` | `<%# %>` |

---

### Phương án C — Minifier cho trang tĩnh (HTML/CSS/JS thuần, không qua bundler)

Áp dụng cho project không dùng framework/bundler (landing page tĩnh, HTML/CSS/JS thủ công).

**Công cụ đề xuất:**
- **html-minifier-terser** — nén HTML, xoá comment `<!-- -->`
- **clean-css-cli** — nén CSS, xoá comment `/* */`
- **terser** — nén JS, xoá comment `//` và `/* */`

**Cài đặt:**
```bash
npm install --save-dev html-minifier-terser clean-css-cli terser
```

**Cấu hình mẫu trong `package.json`:**
```json
{
  "scripts": {
    "build:html": "html-minifier-terser --collapse-whitespace --remove-comments --minify-css true --minify-js true -o dist/index.html src/index.html",
    "build:css": "cleancss -O2 --output dist/style.css src/style.css",
    "build:js": "terser src/script.js --compress --mangle --comments false -o dist/script.js",
    "build": "npm run build:html && npm run build:css && npm run build:js"
  }
}
```

---

## 3. Yêu cầu bắt buộc: `npm run build` phải loại bỏ 100% comment

Bất kể project dùng phương án A, B hay C, lệnh build production (`npm run build`) phải đảm bảo:

- [ ] Toàn bộ comment JS (`//`, `/* */`) bị xoá khỏi output.
- [ ] Toàn bộ comment CSS (`/* */`) bị xoá khỏi output.
- [ ] Toàn bộ comment HTML (`<!-- -->`) bị xoá khỏi output.
- [ ] Không sinh ra file `*.LICENSE.txt` hoặc file comment tách riêng đính kèm bản build.
- [ ] Không có `console.log`, `debugger` còn sót lại trong bundle production.
- [ ] Source map (`.map`) **không được deploy công khai** lên production, vì source map có thể khôi phục lại code gốc kèm comment (nếu build dev có sourceMap kèm comment). Nếu cần source map để debug lỗi production, chỉ upload lên hệ thống theo dõi lỗi (Sentry, Bugsnag...) chứ không public trên server.

**Kiểm tra xác nhận sau khi build (dev tự kiểm tra trước khi deploy):**
```bash
# Kiểm tra còn sót comment trong JS build
grep -rE "//|/\*" dist/*.js

# Kiểm tra còn sót comment trong CSS build
grep -r "/\*" dist/*.css

# Kiểm tra còn sót comment trong HTML build
grep -r "<!--" dist/*.html
```
Nếu các lệnh trên trả về kết quả rỗng → build sạch, đạt yêu cầu.

---

## 4. Giữ nguyên comment ở môi trường Local/Development

- **Không** áp dụng minify/xoá comment khi chạy `npm run dev` hoặc `npm start`.
- Comment giải thích logic, TODO, FIXME, ghi chú nghiệp vụ vẫn giữ nguyên để team dễ đọc code, dễ onboard thành viên mới, dễ code review.
- Việc xoá comment **chỉ** xảy ra ở bước build production (`npm run build` với `NODE_ENV=production` hoặc tương đương).

---

## 5. Quy định tuyệt đối về nội dung comment (áp dụng mọi môi trường, kể cả Development)

Đây là yêu cầu **an toàn thông tin**, độc lập với việc comment có bị xoá ở production hay không — vì mã nguồn dev, git history, hoặc pull request đôi khi vẫn có thể bị lộ ra ngoài.

**Tuyệt đối KHÔNG được ghi trong comment (HTML, JS, CSS, PHP, hay bất kỳ ngôn ngữ nào):**

- ❌ Logic nghiệp vụ/bảo mật phía backend (ví dụ: cách tính toán giá, luật phân quyền, thuật toán xác thực).
- ❌ Đường dẫn file/thư mục nội bộ trên server (ví dụ: `/var/www/internal-api/secret-config`).
- ❌ Tài khoản test, mật khẩu mẫu, API key, token (kể cả tài khoản "chỉ dùng để test").
- ❌ Thông tin hạ tầng: IP nội bộ, tên database, connection string, tên service backend.
- ❌ Ghi chú kiểu "bypass tạm", "tắt check bảo mật ở dòng này để test" mà quên gỡ.

**Thay vào đó:**
- Thông tin nhạy cảm (tài khoản test, API key, cấu hình nội bộ) phải lưu trong: file `.env` (không commit lên git), hệ thống quản lý secret (Vault, AWS Secrets Manager...), hoặc tài liệu nội bộ có kiểm soát truy cập (Confluence, Notion nội bộ), **không bao giờ** trong comment của source code.
- Ghi chú kỹ thuật cho dev nên đưa vào: file `README.md`, `CHANGELOG.md`, hoặc nhật ký commit (`git commit message`) — nơi có thể kiểm soát quyền truy cập và tách biệt khỏi mã nguồn public.

---

## 6. Checklist bàn giao cho lập trình viên

- [ ] Xác định loại project (SPA qua bundler / SSR server-side / HTML tĩnh) → áp dụng đúng Phương án A/B/C tương ứng.
- [ ] Cấu hình `npm run build` xoá 100% comment JS/CSS/HTML, tắt sinh file license/comment riêng.
- [ ] Với project SSR: rà soát toàn bộ template, thay `<!-- -->` bằng cú pháp comment "an toàn" của engine đang dùng (xem bảng mục 2B).
- [ ] Đảm bảo `npm run dev` **không** áp dụng minify, giữ nguyên comment để làm việc.
- [ ] Rà soát toàn bộ comment hiện có trong project, xoá/di dời mọi thông tin nhạy cảm (tài khoản test, path nội bộ, logic bảo mật) sang `.env` hoặc hệ thống quản lý secret.
- [ ] Bổ sung quy định ở Mục 5 vào file `CONTRIBUTING.md` hoặc `README.md` của project để các thành viên mới tuân thủ về sau.
- [ ] Chạy kiểm tra xác nhận (Mục 3) trước mỗi lần deploy production.
- [ ] Không public source map (`.map`) trên môi trường production.

---

## 7. Tóm tắt nguyên tắc

> **Dev:** thoải mái comment, không giới hạn nội dung kỹ thuật — nhưng không bao giờ chứa thông tin nhạy cảm.
> **Build/Deploy:** tự động xoá 100% comment bằng công cụ, không phụ thuộc thao tác thủ công.
> **Production:** DevTools của người dùng cuối không thấy bất kỳ comment nào, không thấy source map, không thấy console.log.
