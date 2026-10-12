/**
 * Pages Function của 3d.xanuicam.vn: chuyển tiếp ĐÚNG MỘT tuyến công khai sang máy chủ của hệ thống UBND.
 *
 *   GET /api/ban-do-3d/public  ->  https://api.xanuicam.vn/api/ban-do-3d/public
 *
 * Vì sao có nó: trang 3D là webapp tĩnh ở origin riêng; gọi thẳng `api.xanuicam.vn` thì bị CORS của máy chủ chặn (danh sách
 * trắng origin). Chuyển tiếp ở biên thì lượt gọi là cùng-origin và CSP `connect-src 'self'` giữ nguyên.
 *
 * ⛔ KHÔNG mở rộng thành proxy chung cho `/api/*`: trang này công khai và không có đăng nhập - mọi tuyến khác của máy chủ
 * không có lý do gì đi qua đây. Không chuyển cookie, không chuyển header của người gọi.
 */
const DICH = 'https://api.xanuicam.vn/api/ban-do-3d/public';

export async function onRequest({ request, params }) {
  const duong = Array.isArray(params.path) ? params.path.join('/') : String(params.path ?? '');
  if (request.method !== 'GET' || duong !== 'ban-do-3d/public') {
    return new Response(JSON.stringify({ message: 'Không tìm thấy.' }), { status: 404, headers: { 'content-type': 'application/json; charset=utf-8' } });
  }
  try {
    const tl = await fetch(DICH, { headers: { accept: 'application/json' }, cf: { cacheTtl: 120, cacheEverything: true } });
    return new Response(tl.body, {
      status: tl.status,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60, s-maxage=300', 'x-content-type-options': 'nosniff' },
    });
  } catch {
    // Máy chủ không tới được: trang lùi về danh sách tạm - trả 502 rõ ràng thay vì treo.
    return new Response(JSON.stringify({ message: 'Máy chủ địa danh chưa trả lời.' }), { status: 502, headers: { 'content-type': 'application/json; charset=utf-8' } });
  }
}
