/**
 * Pages Function của STUDIO (`ubnd-3d-studio`, đợt 4 Phase C3). Studio đứng sau Cloudflare Access: mọi lượt tới đây đã qua đăng nhập
 * ở biên và mang header `Cf-Access-Jwt-Assertion`. Hàm này KHÔNG tự kiểm gì - chỉ chuyển ĐÚNG ba nhóm tuyến sang Worker
 * `ban-do-3d-api` (service binding `API`), và Worker kiểm chữ ký JWT + vai trò (`workers/api/src/studio.ts`).
 *
 *   /api/studio/*                      -> Worker (mọi phương thức; chuyển JWT Access, content-type, x-studio, AN1: x-studio-csrf + Origin)
 *   GET /api/ban-do-3d/public, /api/the-gioi -> Worker (để "Chơi thử" trong studio xem đúng dữ liệu đang phục vụ)
 *
 * ⛔ Không chuyển cookie (cookie `CF_Authorization` là của Access, Worker không cần), không mở proxy chung.
 */
const JSON_CT = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const khong = (status, message) => new Response(JSON.stringify({ status: 'error', message }), { status, headers: JSON_CT });

export async function onRequest({ request, params, env }) {
  const duong = Array.isArray(params.path) ? params.path.join('/') : String(params.path ?? '');
  if (!env?.API) return khong(503, 'Studio chưa nối máy chủ (service binding API).');
  const url = new URL(request.url);
  if (duong.startsWith('studio/')) {
    const h = new Headers();
    // Kế hoạch B1: IP / quốc gia / trình duyệt cho mã truy vết của phiên studio (POST /api/studio/truy-vet).
    for (const k of ['cf-access-jwt-assertion', 'content-type', 'x-studio', 'x-studio-csrf', 'origin', 'cf-connecting-ip', 'cf-ipcountry', 'user-agent']) { const v = request.headers.get(k); if (v) h.set(k, v); }
    if (request.cf?.asn) h.set('x-asn', `AS${request.cf.asn} ${request.cf.asOrganization ?? ''}`.trim());
    const tl = await env.API.fetch(new Request(`https://api.noi-bo/api/${duong}${url.search}`, { method: request.method, headers: h, body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text() }));
    // AN1: 429 phải mang `Retry-After` của Worker tới trình duyệt.
    const ra = tl.headers.get('retry-after');
    return new Response(tl.body, { status: tl.status, headers: { ...JSON_CT, 'content-type': tl.headers.get('content-type') ?? JSON_CT['content-type'], ...(ra ? { 'retry-after': ra } : {}) } });
  }
  // Đợt 9 Q8: xem trước logo đã tải (cùng dạng khóa).
  // Đợt 9 Q12: + mô hình / ảnh xem trước của thư viện tài nguyên.
  if (request.method === 'GET' && (/^tep\/logo\/[0-9a-f]{64}\.(png|jpg|webp)$/.test(duong) || /^tep\/mo-hinh\/[0-9a-f]{64}\.glb$/.test(duong) || /^tep\/anh\/[0-9a-f]{64}\.(png|webp)$/.test(duong))) {
    const tl = await env.API.fetch(new Request(`https://api.noi-bo/api/${duong}`));
    return new Response(tl.body, { status: tl.status, headers: { 'content-type': tl.headers.get('content-type') ?? 'application/octet-stream', 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' } });
  }
  if (request.method === 'GET' && (duong === 'ban-do-3d/public' || duong === 'the-gioi' || duong === 'tai-nguyen')) {
    const kem = duong === 'ban-do-3d/public' && url.searchParams.get('kem') === 'don-vi' ? '?kem=don-vi' : '';
    const tl = await env.API.fetch(new Request(`https://api.noi-bo/api/${duong}${kem}`, { headers: { accept: 'application/json' } }));
    return new Response(tl.body, { status: tl.status, headers: JSON_CT });
  }
  return khong(404, 'Không tìm thấy.');
}
