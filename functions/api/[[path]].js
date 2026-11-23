/**
 * Pages Function của trang trò chơi: chuyển ĐÚNG các tuyến đã liệt kê sang Worker riêng của trò chơi (D1). Từ 17/10/2026 (phase C4)
 * trò chơi là project độc lập - KHÔNG còn lối lùi về máy chủ của hệ thống khác.
 *
 *   GET /api/ban-do-3d/public               ->  Worker ban-do-3d-api (D1); trống / lỗi -> 503, trang lùi về poi.json trong gói
 *   GET /api/ban-do-3d/public?kem=don-vi    ->  cùng tuyến, kèm cơ quan / đơn vị (bản trang từ 13/10/2026)
 *
 * Tham số DUY NHẤT được chuyển là `kem=don-vi`, và chỉ đúng giá trị đó - mọi tham số khác của người gọi bị bỏ. Bản trang cũ
 * (còn trong bộ đệm ngoại tuyến của người dùng) gọi không tham số và vẫn nhận mảng như trước.
 *
 * Vì sao có nó: Worker không mở workers.dev (chỉ gọi được qua service binding) - lượt gọi cùng-origin giữ CSP `connect-src 'self'`.
 *
 * Đợt 4 D1 thêm ĐÚNG MỘT tuyến nữa: GET /api/the-gioi (gói thế giới, chỉ từ Worker riêng).
 * Đợt 9 Q8 thêm GET /api/tep/logo/<sha256>.<png|jpg|webp> (logo cơ quan, R2 qua Worker).
 * Đợt 9 Q12 thêm GET /api/tep/mo-hinh/<sha256>.glb, /api/tep/anh/<sha256>.<png|webp>, /api/tai-nguyen (thư viện tài nguyên).
 * 20/10/2026 (kế hoạch M) thêm GET /api/ban-do/v1/ap, /api/ban-do/v1/ap/canh, /api/ban-do/v1/xa (bản đồ chia sẻ, chỉ đọc).
 * 20/10/2026 thêm POST /api/bao-loi (báo lỗi trò chơi, không dữ liệu cá nhân) vào nhóm danh tính bên dưới.
 * 23/10/2026 (kế hoạch B1) thêm GET /api/cau-hinh-bao-mat (thủy vân, công khai, bộ đệm 60 s) và POST /api/truy-vet (nhóm danh tính,
 * kèm quốc gia + ASN từ `request.cf` - Worker lưu cùng IP 90 ngày cho công cụ "Tra mã thủy vân" của studio).
 * 23/10/2026 (kế hoạch B3): MỌI lượt gọi Worker mang thêm DẤU HIỆU của người gọi (`dauHieu`: IP, quốc gia, User-Agent, Sec-Fetch-*,
 * Accept-Language, điểm bot Cloudflare nếu gói có) + `x-khach: 1` -> Worker kiểm danh sách chặn IP và chấm điểm phần mềm / terminal.
 * Chỉ là header CHẨN ĐOÁN - không cookie, không thân; Worker không dùng chúng để chọn dữ liệu trả về.
 * 26/10/2026 (kế hoạch G2) thêm POST /api/dang-ky-phat-hanh (biểu mẫu nhận tin ở trang giới thiệu) vào nhóm danh tính.
 * Đợt 4 E1 thêm nhóm tuyến danh tính (`TUYEN_DANH_TINH`) - chỉ tới Worker riêng của trò chơi, không bao giờ tới máy chủ khác.
 * 12/11/2026 (phase AN-A) thêm POST /api/ma-thiet-bi (mã thiết bị, nhóm danh tính). `dauHieu` chuyển thêm ĐÚNG MỘT cookie `__Host-tb`
 * (mã thiết bị đã ký, không dữ liệu cá nhân) cho MỌI tuyến - Worker đếm request theo mã và chặn leo thang; cookie khác KHÔNG chuyển.
 * 12/11/2026 (phase AN-B) thêm GET /api/ky (chữ ký tuyến động), POST /api/lien-ket + GET / DELETE /api/lien-ket/<token> (link chia sẻ
 * ký) vào nhóm danh tính. `dauHieu` chuyển thêm ĐÚNG MỘT header `x-ky` (chữ ký `src/loi/url-ky.ts`, đúng dạng) - Worker từ chối
 * `/api/the-gioi`, `/api/tai-nguyen`, `/api/ban-do-3d/public` thiếu / sai chữ ký; 403 kèm `x-ky` (lý do) được trả lại cho trang.
 *
 * 13/11/2026 (phase SEC1) thêm POST /api/csp-bao-cao (báo cáo CSP / Trusted Types của Reporting API, thân <= 32 kB, chỉ chuyển
 * content-type + IP + User-Agent) + OPTIONS preflight cho STUDIO (studio đứng sau Access, bản báo cáo không mang cookie nên gửi sang đây).
 *
 * 13/11/2026 (phase ST8) thêm GET /api/gia-dich-vu (giá dịch vụ đang hiệu lực + nhân sự dịch vụ): không tham số, không header của
 * người gọi ngoài dấu hiệu; bản trả 200 giữ trong bộ đệm của Cloudflare (Cache API) 5 phút - mọi người chơi dùng chung một bản, không tốn
 * lượt Worker.
 *
 * ⛔ KHÔNG mở rộng thành proxy chung cho `/api/*`: trang này công khai và không có đăng nhập - mọi tuyến khác của máy chủ
 * không có lý do gì đi qua đây. Không chuyển cookie, không chuyển header của người gọi.
 */
import { nguonGuiCheo, THAN_TOI_DA } from '../../src/loi/bao-cao-csp';
import { laTuyenBay } from '../../src/loi/tuyen-bay';

const JSON_CT = { 'content-type': 'application/json; charset=utf-8' };
// E2 thêm điểm / cửa hàng / gói nội dung - cùng cách chuyển (cookie thiết bị).
// Kế hoạch M: API bản đồ công khai v1 (ranh 7 ấp, ranh xã) - đọc, cho trang nhúng /nhung và web khác trong NGUON_NHUNG.
const TUYEN_BAN_DO = new Set(['ban-do/v1/ap', 'ban-do/v1/ap/canh', 'ban-do/v1/xa']);
const TUYEN_DANH_TINH = new Set(['toi', 'thiet-bi', 'dang-nhap/google', 'dang-nhap/google/ve', 'dang-xuat', 'su-kien', 'diem', 'xep-hang', 'cua-hang', 'mua', 'noi-dung', 'tin-hieu', 've-phong', 'to-cao', 'khang-nghi', 'bao-sai', 'bao-loi', 'truy-vet', 'dang-ky-phat-hanh', 'ma-thiet-bi', 'ky', 'lien-ket']);
// AN-B: link chia sẻ ký `lien-ket/<token>` (token đúng dạng `src/loi/url-ky.ts`).
const LIEN_KET_TOKEN = /^lien-ket\/[0-9A-HJKMNP-TV-Z]{26}\.[0-9a-z]{6,11}\.[A-Za-z0-9_-]{22}$/;
const DANG_KY = /^[0-9a-z]{6,11}\.[A-Za-z0-9_-]{32}$/;

// Kế hoạch B3: header chẩn đoán gắn vào mọi lượt gọi Worker (xem đầu tệp).
const DAU_HIEU = ['cf-connecting-ip', 'cf-ipcountry', 'user-agent', 'sec-fetch-site', 'sec-fetch-mode', 'accept-language'];
const dauHieu = (request, h = new Headers()) => {
  for (const k of DAU_HIEU) { const v = request.headers.get(k); if (v) h.set(k, v); }
  const bot = request.cf?.botManagement?.score;
  if (typeof bot === 'number') h.set('x-diem-bot', String(bot));
  h.set('x-khach', '1');
  // AN-A: chỉ cookie mã thiết bị (tuyến danh tính chuyển nguyên `cookie` ở dưới, ghi đè dòng này).
  const tb = /(?:^|;\s*)(__Host-tb=[0-9A-Z]{8}\.[A-Za-z0-9_-]{22,64})(?:;|$)/.exec(request.headers.get('cookie') ?? '');
  if (tb) h.set('cookie', tb[1]);
  // AN-B: chữ ký tuyến động - chỉ khi đúng dạng.
  const ky = request.headers.get('x-ky');
  if (ky && DANG_KY.test(ky)) h.set('x-ky', ky);
  return h;
};
/** AN-B: 403 vì chữ ký -> trả lại lý do (`x-ky`) để trang xin chữ ký mới; 403 chặn thiết bị -> `x-chan-tb`. */
const traLai = (tl, them) => {
  for (const k of ['x-ky', 'x-chan-tb', 'retry-after']) { const v = tl.headers.get(k); if (v) them[k] = v; }
  return them;
};

/**
 * SEC5: tuyến BẪY (`/api/admin`, `/api/.env`, `/api/x.php`...) - báo về Worker (nó chặn bậc 2) rồi trả ĐÚNG cái 404 của đường không
 * tồn tại. Không chờ Worker nếu có `waitUntil` (máy quét không được đo thấy đường nào chậm hơn đường khác).
 */
const baoBay = (request, env, duong) => {
  if (!env?.API) return null;
  const h = dauHieu(request, new Headers({ accept: 'application/json' }));
  h.set('x-bay', duong.slice(0, 200));
  return env.API.fetch(new Request('https://api.noi-bo/api/tuyen-bay', { method: 'POST', headers: h })).catch(() => null);
};

/** Worker trả `x-nguon: d1` mới coi là có dữ liệu; báo trống / lỗi / chưa có binding -> null (503 cho trang). */
const quaWorker = async (env, kem, request) => {
  if (!env?.API) return null;
  try {
    const tl = await env.API.fetch(new Request(`https://api.noi-bo/api/ban-do-3d/public${kem}`, { headers: dauHieu(request, new Headers({ accept: 'application/json' })) }));
    // AN-B: 403 (chữ ký / chặn thiết bị) trả lại cho trang - không đổi thành 503.
    return (tl.ok && tl.headers.get('x-nguon') === 'd1') || tl.status === 403 ? tl : null;
  } catch {
    return null;
  }
};

/** ST8: giá dịch vụ - Cache API 5 phút (chỉ bản 200 từ D1); lỗi / Worker vắng -> 503 để trò chơi dùng giá tham khảo trong gói. */
const GIA_DV_TTL = 300;
const giaDichVu = async (request, env) => {
  const khoa = new Request(new URL('/api/gia-dich-vu', request.url).toString(), { method: 'GET' });
  const bo = typeof caches !== 'undefined' ? caches.default : null;
  try { const c = bo && await bo.match(khoa); if (c) return c; } catch { /* không có bộ đệm (máy dev) */ }
  const het = () => new Response(JSON.stringify({ message: 'Chưa có giá dịch vụ.' }), { status: 503, headers: { ...JSON_CT, 'cache-control': 'no-store' } });
  if (!env?.API) return het();
  try {
    const tl = await env.API.fetch(new Request('https://api.noi-bo/api/gia-dich-vu', { headers: dauHieu(request, new Headers({ accept: 'application/json' })) }));
    if (tl.status === 403) return new Response(tl.body, { status: 403, headers: traLai(tl, { ...JSON_CT, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }) });
    if (!tl.ok || tl.headers.get('x-nguon') !== 'd1') return het();
    const ra = new Response(await tl.text(), { status: 200, headers: { ...JSON_CT, 'cache-control': `public, max-age=${GIA_DV_TTL}, s-maxage=${GIA_DV_TTL}`, 'x-content-type-options': 'nosniff', 'x-nguon': 'd1' } });
    try { if (bo) await bo.put(khoa, ra.clone()); } catch { /* bỏ qua */ }
    return ra;
  } catch { return het(); }
};

/** SEC1: báo cáo CSP. Preflight chỉ mở cho studio; thân lớn / Worker vắng thì bỏ (204 - trình duyệt không gửi lại). */
const baoCaoCsp = async (request, env) => {
  const goc = request.headers.get('origin');
  const cors = nguonGuiCheo(goc) ? { 'access-control-allow-origin': goc, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } : {};
  const ra = (status, them = {}) => new Response(null, { status, headers: { ...cors, vary: 'Origin', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...them } });
  if (request.method === 'OPTIONS') return ra(204);
  if (request.method !== 'POST') return ra(405, { allow: 'POST, OPTIONS' });
  if (Number(request.headers.get('content-length') ?? 0) > THAN_TOI_DA) return ra(413);
  const than = await request.text();
  if (than.length > THAN_TOI_DA) return ra(413);
  if (!env?.API) return ra(204);
  const h = new Headers({ 'x-khach': '1', 'content-type': request.headers.get('content-type') ?? '' });
  for (const k of ['cf-connecting-ip', 'user-agent']) { const v = request.headers.get(k); if (v) h.set(k, v); }
  try {
    const tl = await env.API.fetch(new Request('https://api.noi-bo/api/csp-bao-cao', { method: 'POST', headers: h, body: than }));
    const bo = tl.headers.get('x-bo-qua');
    return ra(tl.status, bo ? { 'x-bo-qua': bo } : {});
  } catch { return ra(204); }
};

export async function onRequest({ request, params, env, waitUntil }) {
  const duong = Array.isArray(params.path) ? params.path.join('/') : String(params.path ?? '');
  // SEC5: BẪY trước mọi thứ khác - không tuyến thật nào của danh sách dưới đây là tuyến bẫy (phép thử `sec5-tuyen-bay` đối chiếu).
  if (laTuyenBay(`/api/${duong}`)) {
    const p = baoBay(request, env, `/api/${duong}`);
    if (p) { if (waitUntil) waitUntil(p); else await p; }
    return new Response(JSON.stringify({ message: 'Không tìm thấy.' }), { status: 404, headers: JSON_CT });
  }
  if (duong === 'csp-bao-cao') return baoCaoCsp(request, env);
  // Đợt 9 Q8: ẢNH tải lên ở studio (logo cơ quan trên biển cổng) - chỉ GET, đúng dạng khóa máy chủ tạo; không chuyển header nào.
  // Đợt 9 Q12: mô hình người dùng nhập + ảnh xem trước (R2) - cùng cách: chỉ GET, đúng dạng khóa.
  if (/^tep\/logo\/[0-9a-f]{64}\.(png|jpg|webp)$/.test(duong) || /^tep\/mo-hinh\/[0-9a-f]{64}\.glb$/.test(duong) || /^tep\/anh\/[0-9a-f]{64}\.(png|webp)$/.test(duong)) {
    if (request.method !== 'GET' || !env?.API) return new Response('khong co', { status: 404 });
    const tl = await env.API.fetch(new Request(`https://api.noi-bo/api/${duong}`, { headers: dauHieu(request) }));
    return new Response(tl.body, { status: tl.status, headers: { 'content-type': tl.headers.get('content-type') ?? 'application/octet-stream', 'cache-control': tl.ok ? 'public, max-age=31536000, immutable' : 'no-store', 'x-content-type-options': 'nosniff' } });
  }
  // Đợt 4 Phase E1: tuyến DANH TÍNH của Worker riêng - chuyển nguyên phương thức, thân, cookie `tb` (HttpOnly, chỉ của máy chủ trò chơi),
  // Origin (Worker kiểm chống CSRF) và User-Agent; trả nguyên Set-Cookie / Location. Đúng danh sách dưới đây, không hơn.
  if (TUYEN_DANH_TINH.has(duong) || LIEN_KET_TOKEN.test(duong)) {
    if (!env?.API) return new Response(JSON.stringify({ message: 'Máy chủ tài khoản chưa sẵn sàng.' }), { status: 503, headers: JSON_CT });
    const h = dauHieu(request);
    // cf-connecting-ip: Worker BĂM nó cho giới hạn tần suất (G2); B3 kiểm danh sách chặn.
    for (const k of ['cookie', 'origin', 'content-type']) { const v = request.headers.get(k); if (v) h.set(k, v); }
    // Phiếu 20261112-01: gốc trang đang phục vụ (tên miền cũ / mới chạy song song) - Worker chỉ tin nếu nằm trong src/loi/ten-mien.ts.
    h.set('x-goc', new URL(request.url).origin);
    // Q1: tuyến ghi truy cập (mở trò chơi / tạo thiết bị / xin vé phòng) cũng cần nhà mạng cho bảng Người chơi của studio.
    if (['truy-vet', 'toi', 'thiet-bi', 've-phong'].includes(duong) && request.cf?.asn) h.set('x-asn', `AS${request.cf.asn} ${request.cf.asOrganization ?? ''}`.trim());
    const tl = await env.API.fetch(new Request(`https://api.noi-bo/api/${duong}${new URL(request.url).search}`, { method: request.method, headers: h, body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text() }));
    const ra = new Headers({ 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    for (const k of ['content-type', 'set-cookie', 'location', 'x-chan', 'x-chan-tb', 'retry-after', 'x-ky']) { const v = tl.headers.get(k); if (v) ra.set(k, v); }
    return new Response(tl.body, { status: tl.status, headers: ra });
  }
  // Kế hoạch B1: cấu hình thủy vân - chỉ GET, không tham số, không header của người gọi.
  if (request.method === 'GET' && duong === 'cau-hinh-bao-mat') {
    if (!env?.API) return new Response(JSON.stringify({ message: 'Chưa có cấu hình.' }), { status: 503, headers: JSON_CT });
    const tl = await env.API.fetch(new Request('https://api.noi-bo/api/cau-hinh-bao-mat', { headers: dauHieu(request, new Headers({ accept: 'application/json' })) }));
    return new Response(tl.body, { status: tl.status, headers: { ...JSON_CT, 'cache-control': tl.headers.get('cache-control') ?? 'no-store', 'x-content-type-options': 'nosniff' } });
  }
  // Đợt 4 Phase D1: tuyến THỨ HAI - gói thế giới (lớp sửa của studio), chỉ có ở Worker riêng.
  if (request.method === 'GET' && duong === 'the-gioi') {
    if (!env?.API) return new Response(JSON.stringify({ message: 'Chưa có gói thế giới.' }), { status: 404, headers: JSON_CT });
    try {
      const tl = await env.API.fetch(new Request('https://api.noi-bo/api/the-gioi', { headers: dauHieu(request, new Headers({ accept: 'application/json' })) }));
      return new Response(tl.body, { status: tl.status, headers: traLai(tl, { ...JSON_CT, 'cache-control': tl.headers.get('cache-control') ?? 'no-store', 'x-content-type-options': 'nosniff' }) });
    } catch {
      return new Response(JSON.stringify({ message: 'Chưa có gói thế giới.' }), { status: 404, headers: JSON_CT });
    }
  }
  // Kế hoạch M (20/10/2026): API bản đồ công khai v1 - ĐÚNG ba đường, chỉ GET / OPTIONS; tham số duy nhất `crs=vn2000`. Chuyển Origin
  // (Worker trả CORS chỉ cho nguồn trong danh sách) + If-None-Match (304); trả lại đúng các header CORS / ETag của Worker.
  if ((request.method === 'GET' || request.method === 'OPTIONS') && TUYEN_BAN_DO.has(duong)) {
    if (!env?.API) return new Response(JSON.stringify({ message: 'Máy chủ bản đồ chưa sẵn sàng.' }), { status: 503, headers: JSON_CT });
    const h = dauHieu(request, new Headers({ accept: 'application/json' }));
    for (const k of ['origin', 'if-none-match']) { const v = request.headers.get(k); if (v) h.set(k, v); }
    const crs = duong === 'ban-do/v1/ap' && new URL(request.url).searchParams.get('crs') === 'vn2000' ? '?crs=vn2000' : '';
    const tl = await env.API.fetch(new Request(`https://api.noi-bo/api/${duong}${crs}`, { method: request.method, headers: h }));
    const ra = new Headers({ 'x-content-type-options': 'nosniff' });
    for (const k of ['content-type', 'cache-control', 'etag', 'vary', 'x-nguon', 'access-control-allow-origin', 'access-control-allow-methods', 'access-control-max-age']) { const v = tl.headers.get(k); if (v) ra.set(k, v); }
    return new Response(tl.body, { status: tl.status, headers: ra });
  }
  // SEC4-sua2 (22/11/2026): `suc-khoe` PHẢI chuyển tiếp - mục tiêu `api` của bộ theo dõi sẵn sàng (SPEC MON-06) gọi
  // `GET <gốc trò chơi>/api/suc-khoe` từ cron, mà trước đây đường này không có trong danh sách nào nên trả 404 ở edge
  // -> `phanLoai` xếp là `hong` vĩnh viễn -> cảnh báo đỏ + Telegram SAI sau hai mẫu. Không ai thấy vì cron SEC4 chưa
  // từng chạy (lỗi 10072, xem SEC4-sua). Chỉ GET, không tham số, không `dauHieu` nhận dạng: đây là tuyến kiểm sống.
  if (request.method === 'GET' && duong === 'suc-khoe') {
    if (!env?.API) return new Response(JSON.stringify({ status: 'error', message: 'Máy chủ chưa sẵn sàng.' }), { status: 503, headers: { ...JSON_CT, 'cache-control': 'no-store' } });
    const tl = await env.API.fetch(new Request('https://api.noi-bo/api/suc-khoe', { headers: new Headers({ accept: 'application/json' }) }));
    return new Response(tl.body, { status: tl.status, headers: traLai(tl, { ...JSON_CT, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }) });
  }
  // ST8: giá dịch vụ (chỉ GET, không tham số). Khóa bộ đệm = đường dẫn cố định (bỏ query) -> không ai làm phình bộ đệm được.
  if (request.method === 'GET' && duong === 'gia-dich-vu') return giaDichVu(request, env);
  // Đợt 9 Q12: danh mục tài nguyên người dùng nhập (chỉ GET, không tham số).
  if (request.method === 'GET' && duong === 'tai-nguyen') {
    if (!env?.API) return new Response(JSON.stringify({ status: 'success', data: [] }), { status: 200, headers: JSON_CT });
    try {
      const tl = await env.API.fetch(new Request('https://api.noi-bo/api/tai-nguyen', { headers: dauHieu(request, new Headers({ accept: 'application/json' })) }));
      return new Response(tl.body, { status: tl.status, headers: traLai(tl, { ...JSON_CT, 'cache-control': tl.headers.get('cache-control') ?? 'no-store', 'x-content-type-options': 'nosniff' }) });
    } catch {
      return new Response(JSON.stringify({ status: 'success', data: [] }), { status: 200, headers: JSON_CT });
    }
  }
  if (request.method !== 'GET' || duong !== 'ban-do-3d/public') {
    return new Response(JSON.stringify({ message: 'Không tìm thấy.' }), { status: 404, headers: JSON_CT });
  }
  const kem = new URL(request.url).searchParams.get('kem') === 'don-vi' ? '?kem=don-vi' : '';
  const w = await quaWorker(env, kem, request);
  if (w?.status === 403) return new Response(w.body, { status: 403, headers: traLai(w, { ...JSON_CT, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }) });
  if (w) return new Response(w.body, { status: 200, headers: { ...JSON_CT, 'cache-control': 'public, max-age=60, s-maxage=300', 'x-content-type-options': 'nosniff', 'x-nguon': 'd1' } });
  // Không có máy chủ nào khác để lùi: trang tự dùng danh sách tạm trong gói (`poi.json`).
  return new Response(JSON.stringify({ message: 'Máy chủ địa danh chưa sẵn sàng.' }), { status: 503, headers: { ...JSON_CT, 'cache-control': 'no-store' } });
}
