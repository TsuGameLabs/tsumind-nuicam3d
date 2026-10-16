/**
 * Pages Function của 3d.xanuicam.vn: phục vụ ĐÚNG MỘT tuyến công khai - từ Worker riêng (D1, đợt 4 C1), lùi về máy chủ UBND.
 *
 *   GET /api/ban-do-3d/public               ->  Worker ban-do-3d-api (D1); trống / lỗi thì https://api.xanuicam.vn/api/ban-do-3d/public
 *   GET /api/ban-do-3d/public?kem=don-vi    ->  cùng tuyến, kèm cơ quan / đơn vị (bản trang từ 13/10/2026)
 *
 * Tham số DUY NHẤT được chuyển là `kem=don-vi`, và chỉ đúng giá trị đó - mọi tham số khác của người gọi bị bỏ. Bản trang cũ
 * (còn trong bộ đệm ngoại tuyến của người dùng) gọi không tham số và vẫn nhận mảng như trước.
 *
 * Vì sao có nó: trang 3D là webapp tĩnh ở origin riêng; gọi thẳng `api.xanuicam.vn` thì bị CORS của máy chủ chặn (danh sách
 * trắng origin). Chuyển tiếp ở biên thì lượt gọi là cùng-origin và CSP `connect-src 'self'` giữ nguyên.
 *
 * Đợt 4 D1 thêm ĐÚNG MỘT tuyến nữa: GET /api/the-gioi (gói thế giới, chỉ từ Worker riêng).
 * Đợt 4 E1 thêm nhóm tuyến danh tính (`TUYEN_DANH_TINH`) - chỉ tới Worker riêng của trò chơi, không bao giờ tới máy chủ UBND.
 *
 * ⛔ KHÔNG mở rộng thành proxy chung cho `/api/*`: trang này công khai và không có đăng nhập - mọi tuyến khác của máy chủ
 * không có lý do gì đi qua đây. Không chuyển cookie, không chuyển header của người gọi.
 */
const DICH = 'https://api.xanuicam.vn/api/ban-do-3d/public';
const JSON_CT = { 'content-type': 'application/json; charset=utf-8' };
// E2 thêm điểm / cửa hàng / gói nội dung - cùng cách chuyển (cookie thiết bị).
const TUYEN_DANH_TINH = new Set(['toi', 'thiet-bi', 'dang-nhap/google', 'dang-nhap/google/ve', 'dang-xuat', 'su-kien', 'diem', 'xep-hang', 'cua-hang', 'mua', 'noi-dung', 'tin-hieu', 've-phong', 'to-cao', 'khang-nghi']);

/**
 * Đợt 4 Phase C1: nguồn CHÍNH là Worker `ban-do-3d-api` + D1 (service binding `API`, khai ở `wrangler.toml` gốc repo). Worker báo
 * trống (`x-nguon: trong` - D1 chưa chép dữ liệu, Phase C2) / lỗi / chưa có binding thì LÙI về máy chủ UBND như trước. Phase C4 gỡ
 * lối lùi này khi đã cắt khỏi ubnd.
 */
const quaWorker = async (env, kem) => {
  if (!env?.API) return null;
  try {
    const tl = await env.API.fetch(new Request(`https://api.noi-bo/api/ban-do-3d/public${kem}`, { headers: { accept: 'application/json' } }));
    return tl.ok && tl.headers.get('x-nguon') === 'd1' ? tl : null;
  } catch {
    return null;
  }
};

export async function onRequest({ request, params, env }) {
  const duong = Array.isArray(params.path) ? params.path.join('/') : String(params.path ?? '');
  // Đợt 4 Phase E1: tuyến DANH TÍNH của Worker riêng - chuyển nguyên phương thức, thân, cookie `tb` (HttpOnly, chỉ của máy chủ trò chơi),
  // Origin (Worker kiểm chống CSRF) và User-Agent; trả nguyên Set-Cookie / Location. Đúng danh sách dưới đây, không hơn.
  if (TUYEN_DANH_TINH.has(duong)) {
    if (!env?.API) return new Response(JSON.stringify({ message: 'Máy chủ tài khoản chưa sẵn sàng.' }), { status: 503, headers: JSON_CT });
    const h = new Headers();
    // cf-connecting-ip: Worker BĂM nó cho giới hạn tần suất (G2), không lưu IP thô.
    for (const k of ['cookie', 'origin', 'user-agent', 'content-type', 'cf-connecting-ip']) { const v = request.headers.get(k); if (v) h.set(k, v); }
    const tl = await env.API.fetch(new Request(`https://api.noi-bo/api/${duong}${new URL(request.url).search}`, { method: request.method, headers: h, body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text() }));
    const ra = new Headers({ 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    for (const k of ['content-type', 'set-cookie', 'location']) { const v = tl.headers.get(k); if (v) ra.set(k, v); }
    return new Response(tl.body, { status: tl.status, headers: ra });
  }
  // Đợt 4 Phase D1: tuyến THỨ HAI - gói thế giới (lớp sửa của studio), chỉ có ở Worker riêng (không có lối lùi về máy chủ UBND).
  if (request.method === 'GET' && duong === 'the-gioi') {
    if (!env?.API) return new Response(JSON.stringify({ message: 'Chưa có gói thế giới.' }), { status: 404, headers: JSON_CT });
    try {
      const tl = await env.API.fetch(new Request('https://api.noi-bo/api/the-gioi', { headers: { accept: 'application/json' } }));
      return new Response(tl.body, { status: tl.status, headers: { ...JSON_CT, 'cache-control': tl.headers.get('cache-control') ?? 'no-store', 'x-content-type-options': 'nosniff' } });
    } catch {
      return new Response(JSON.stringify({ message: 'Chưa có gói thế giới.' }), { status: 404, headers: JSON_CT });
    }
  }
  if (request.method !== 'GET' || duong !== 'ban-do-3d/public') {
    return new Response(JSON.stringify({ message: 'Không tìm thấy.' }), { status: 404, headers: JSON_CT });
  }
  const kem = new URL(request.url).searchParams.get('kem') === 'don-vi' ? '?kem=don-vi' : '';
  const w = await quaWorker(env, kem);
  if (w) return new Response(w.body, { status: 200, headers: { ...JSON_CT, 'cache-control': 'public, max-age=60, s-maxage=300', 'x-content-type-options': 'nosniff', 'x-nguon': 'd1' } });
  try {
    const tl = await fetch(DICH + kem, { headers: { accept: 'application/json' }, cf: { cacheTtl: 120, cacheEverything: true } });
    return new Response(tl.body, {
      status: tl.status,
      headers: { ...JSON_CT, 'cache-control': 'public, max-age=60, s-maxage=300', 'x-content-type-options': 'nosniff', 'x-nguon': 'ubnd' },
    });
  } catch {
    // Máy chủ không tới được: trang lùi về danh sách tạm - trả 502 rõ ràng thay vì treo.
    return new Response(JSON.stringify({ message: 'Máy chủ địa danh chưa trả lời.' }), { status: 502, headers: JSON_CT });
  }
}
