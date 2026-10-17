/**
 * Worker `ban-do-3d-api` (đợt 4, Phase C1): nối D1 vào `xu-ly.ts`. KHÔNG mở `workers.dev` - chỉ Pages Function của 3d.xanuicam.vn
 * gọi tới qua service binding `API` (xem `wrangler.toml` ở gốc repo và `functions/api/[[path]].js`).
 */
import { xuLy } from './xu-ly';
import { NGUON_UBND, dongBo, type CsdlGhi } from './dong-bo';
import { xuLyDanhTinh, type MoiTruong } from './danh-tinh';
import { xuLyDiem } from './diem';
import { donGioiHan, kiemGioiHan } from './gioi-han';
import { xuLyToCao } from './to-cao';
import { docCookie } from './danh-tinh';
import { xuLyStudio, type MoiTruongStudio } from './studio';

interface Env extends MoiTruong, MoiTruongStudio { DB: D1Database }

const boc = (d: D1Database): CsdlGhi => ({
  tatCa: async <T>(sql: string, ...thamSo: unknown[]) => (await d.prepare(sql).bind(...thamSo).all<T>()).results,
  // D1 batch = MỘT giao dịch: lỗi giữa chừng thì không dòng nào được ghi.
  chayLo: async (lenh) => { await d.batch(lenh.map((l) => d.prepare(l.sql).bind(...l.thamSo))); },
});

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      if (env.DB) {
        const db = boc(env.DB);
        // Đợt 4 Phase C3: tuyến studio - chỉ Pages Function của studio gọi tới; danh tính = JWT Cloudflare Access (studio.ts).
        const st = await xuLyStudio(req, db, env);
        if (st) return st;
        // Giới hạn tần suất các tuyến GHI (đợt 4 Phase G2) - trước mọi xử lý.
        if (env.PHIEN_KHOA) { const chan = await kiemGioiHan(req, db, env.PHIEN_KHOA, await docCookie(req.headers.get('cookie'), env.PHIEN_KHOA)); if (chan) return chan; }
        const r = (await xuLyDanhTinh(req, db, env)) ?? (await xuLyDiem(req, db, env)) ?? (await xuLyToCao(req, db, env));
        if (r) return r;
      }
      return await xuLy(req, env.DB ? boc(env.DB) : null);
    } catch {
      // Lỗi CSDL: báo "trống" để Pages Function lùi về máy chủ cũ thay vì làm hỏng trò chơi.
      return new Response(JSON.stringify({ status: 'error', message: 'Lỗi máy chủ.' }), { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'x-nguon': 'trong' } });
    }
  },
  // Đợt 4 Phase C2: cron đồng bộ bản công khai từ máy chủ UBND (xem `dong-bo.ts`; tắt bằng cau_hinh.dong_bo_tu_ubnd = '0').
  async scheduled(_e: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(donGioiHan(boc(env.DB)).catch(() => {}));
    ctx.waitUntil(dongBo(boc(env.DB), async () => {
      const tl = await fetch(NGUON_UBND, { headers: { accept: 'application/json', 'user-agent': 'ban-do-3d-api/dong-bo' } });
      if (!tl.ok) throw new Error(`HTTP ${tl.status}`);
      return tl.json();
    }).then((kq) => console.log('dong-bo', kq)));
  },
};
