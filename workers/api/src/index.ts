/**
 * Worker `ban-do-3d-api` (đợt 4, Phase C1): nối D1 vào `xu-ly.ts`. KHÔNG mở `workers.dev` - chỉ Pages Function của 3d.xanuicam.vn
 * gọi tới qua service binding `API` (xem `wrangler.toml` ở gốc repo và `functions/api/[[path]].js`).
 */
import { xuLy, type CsdlDoc } from './xu-ly';

interface Env { DB: D1Database }

const boc = (d: D1Database): CsdlDoc => ({
  tatCa: async <T>(sql: string, ...thamSo: unknown[]) => (await d.prepare(sql).bind(...thamSo).all<T>()).results,
});

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      return await xuLy(req, env.DB ? boc(env.DB) : null);
    } catch {
      // Lỗi CSDL: báo "trống" để Pages Function lùi về máy chủ cũ thay vì làm hỏng trò chơi.
      return new Response(JSON.stringify({ status: 'error', message: 'Lỗi máy chủ.' }), { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'x-nguon': 'trong' } });
    }
  },
};
