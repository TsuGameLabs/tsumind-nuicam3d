/**
 * Worker `ban-do-3d-api` (đợt 4, Phase C1): nối D1 vào `xu-ly.ts`. KHÔNG mở `workers.dev` - chỉ Pages Function của trang trò chơi
 * gọi tới qua service binding `API` (xem `wrangler.toml` ở gốc repo và `functions/api/[[path]].js`).
 */
import { xuLy } from './xu-ly';
import type { CsdlGhi } from './csdl';
import { xuLyDanhTinh, type MoiTruong } from './danh-tinh';
import { xuLyDiem } from './diem';
import { donGioiHan, kiemGioiHan } from './gioi-han';
import { xuLyToCao } from './to-cao';
import { xuLyBaoSai } from './bao-sai';
import { donBaoLoi, xuLyBaoLoi } from './bao-loi';
import { donDangKy, xuLyDangKy } from './dang-ky';
import { docCookie } from './danh-tinh';
import { xuLyStudio, type MoiTruongStudio } from './studio';
import { phucVuTep } from './tep';
import { saoLuuHangNgay } from './sao-luu';
import { xuLyBanDoCongKhai } from './ranh-ap';
import { donTruyVet, xuLyBaoMat } from './bao-mat';
import { donAnNinh, ghiSuKien, ipCua, kiemKhach, quocGiaCua } from './khach-la';
import { cronCanhBao, datMoiTruongCanhBao, sauGhiStudio, type MoiTruongCanhBao } from './canh-bao';
import { donTruyCap } from './truy-cap';
import { donDangNhapStudio } from './an-ninh';
import { donKiemToan } from './kiem-toan';
import { donChanTb, kiemChanTb, xuLyMaThietBi, type MoiTruongChan } from './chan-thiet-bi';
import { xuLyTuyenBay } from './tuyen-bay';
import { donLienKet, kiemKyTuyen, xuLyUrlKy } from './url-ky';
import { donBaoCaoCsp, xuLyBaoCaoCsp } from './bao-cao-csp';
import { datKenhTrucTiep } from './truc-tiep';
import { donTongHop } from './an-ninh';
import { laLuotSec4, kiemSanSang, niemPhongKiemToan, xacMinhHangNgay } from './niem-phong';
import { guiHangDoi } from './canh-bao';

interface Env extends MoiTruong, MoiTruongStudio, MoiTruongChan, MoiTruongCanhBao { DB: D1Database }

const boc = (d: D1Database): CsdlGhi => ({
  tatCa: async <T>(sql: string, ...thamSo: unknown[]) => (await d.prepare(sql).bind(...thamSo).all<T>()).results,
  // D1 batch = MỘT giao dịch: lỗi giữa chừng thì không dòng nào được ghi.
  chayLo: async (lenh) => { await d.batch(lenh.map((l) => d.prepare(l.sql).bind(...l.thamSo))); },
});

export default {
  async fetch(req: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const hoan = (p: Promise<unknown>) => { if (ctx) ctx.waitUntil(p); else void p; };
    // SEC2: sự kiện an ninh ghi trong yêu cầu này được đẩy (gom 2 s) tới trạm An ninh của Worker phòng qua Service Binding.
    const phong = env.PHONG;
    datKenhTrucTiep(phong?.dayAnNinh ? (ds) => phong.dayAnNinh!(ds) : null);
    // SEC3: bí mật Telegram / WAF cho cảnh báo của isolate (Worker phòng không đặt - chỉ api gửi).
    datMoiTruongCanhBao(env);
    try {
      if (env.DB) {
        const db = boc(env.DB);
        // Phase SEC1: báo cáo CSP / Trusted Types (Reporting API) - TRƯỚC bộ chấm khách lạ: trình duyệt gửi báo cáo từ tầng mạng, thiếu
        // Sec-Fetch / Accept-Language như terminal -> bị coi là khách lạ + ghi sự kiện rác. Tuyến có trần riêng trong isolate, chỉ ghi
        // dạng đã làm gọn (`bao-cao-csp.ts`).
        const bc = await xuLyBaoCaoCsp(req, db);
        if (bc) return bc;
        // Kế hoạch B3: IP / quốc gia bị chặn -> 403 mọi tuyến (trừ studio); phần mềm / terminal ở tuyến GHI -> 403 (`khach-la.ts`).
        const tb = env.PHIEN_KHOA ? await docCookie(req.headers.get('cookie'), env.PHIEN_KHOA) : null;
        const kl = await kiemKhach(req, db, hoan, tb);
        if (kl) return kl;
        // Phase AN-A: mã thiết bị bị chặn / vượt ngưỡng request (API) hoặc lượt tải trang -> 403 `chanTb` (`chan-thiet-bi.ts`).
        const ctb = await kiemChanTb(req, db, env, hoan);
        if (ctb) return ctb;
        const mtb = await xuLyMaThietBi(req, db, env, hoan);
        if (mtb) return mtb;
        // Phase SEC5: tuyến BẪY (`/api/admin`, `/wp-login.php`...) - Pages Function báo về đây qua service binding; một lượt = chặn
        // bậc 2 (mã thiết bị khi có cookie, không thì IP). Trả 204 rỗng, Function trả cho máy quét đúng cái 404 nó vẫn nhận.
        const bay = await xuLyTuyenBay(req, db, env, hoan);
        if (bay) return bay;
        // Phase AN-B: chữ ký tuyến động (`x-ky`) + link chia sẻ ký + cấp chữ ký (`url-ky.ts`).
        const uk = (await kiemKyTuyen(req, db, env, hoan)) ?? (await xuLyUrlKy(req, db, env, hoan));
        if (uk) return uk;
        // Đợt 9 Q8: ảnh đã tải lên (logo cơ quan) - công khai, chỉ đọc, R2.
        const tep = await phucVuTep(req, env.TEP);
        if (tep) return tep;
        // Đợt 4 Phase C3: tuyến studio - chỉ Pages Function của studio gọi tới; danh tính = JWT Cloudflare Access (studio.ts).
        const st = await xuLyStudio(req, db, env);
        if (st) {
          // SEC3: sau lượt GHI của studio - gửi cảnh báo trigger 0031 vừa xếp hàng (đổi cấu hình nhạy cảm) + đẩy WAF nếu danh sách đổi.
          if (req.method !== 'GET' && req.method !== 'HEAD') hoan(sauGhiStudio(db));
          return st;
        }
        // Kế hoạch M (20/10/2026): API bản đồ công khai, CHỈ ĐỌC (ranh 7 ấp, ranh xã) - cho trang nhúng và web khác cùng hệ thống.
        const bd = await xuLyBanDoCongKhai(req, db);
        if (bd) return bd;
        // Giới hạn tần suất các tuyến GHI (đợt 4 Phase G2) - trước mọi xử lý.
        if (env.PHIEN_KHOA) {
          const chan = await kiemGioiHan(req, db, env.PHIEN_KHOA, tb);
          if (chan) { hoan(ghiSuKien(db, { loai: 'tan-suat', muc: 'thong-tin', ip: ipCua(req), quocGia: quocGiaCua(req), thietBi: tb, tuyen: `${req.method} ${new URL(req.url).pathname}`, ua: req.headers.get('user-agent') })); return chan; }
        }
        const r = (await xuLyDanhTinh(req, db, env)) ?? (await xuLyDiem(req, db, env, Date.now(), hoan)) ?? (await xuLyToCao(req, db, env)) ?? (await xuLyBaoSai(req, db, env)) ?? (await xuLyBaoLoi(req, db)) ?? (await xuLyDangKy(req, db)) ?? (await xuLyBaoMat(req, db, env));
        if (r) return r;
      }
      if (!env.DB) { const bd = await xuLyBanDoCongKhai(req, null); if (bd) return bd; }
      return await xuLy(req, env.DB ? boc(env.DB) : null);
    } catch {
      // Lỗi CSDL: 503 rõ ràng - trò chơi lùi về danh sách tạm trong gói của nó (`poi.json`), không phụ thuộc máy chủ nào khác.
      return new Response(JSON.stringify({ status: 'error', message: 'Lỗi máy chủ.' }), { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'x-nguon': 'trong' } });
    }
  },
  // Lượt dọn dẹp (phút 0 / 30 - từ v0.72.1 mỗi 30 phút; lượt 15 / 45 ở trên là SEC4): dọn bộ đếm giới hạn tần suất (G2)... Từ 17/10/2026 (phase C4) KHÔNG còn kéo dữ liệu từ hệ thống nguồn cũ -
  // trò chơi là project độc lập, dữ liệu sửa ở studio.
  async scheduled(e: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    // SEC4 (v0.72.1): một cron, chia lượt theo phút - 15 / 45 = niêm phong, sẵn sàng, xác minh, sao lưu; 0 / 30 = dọn dẹp + cảnh báo.
    if (laLuotSec4(e.scheduledTime)) {
      const db = boc(env.DB);
      datMoiTruongCanhBao(env);
      // Tuần tự (một chuỗi waitUntil): niêm kiểm toán -> mẫu sẵn sàng -> xác minh hằng ngày (03:15 giờ VN) -> sao lưu -> gửi Telegram.
      ctx.waitUntil((async () => {
        await niemPhongKiemToan(db, env.TEP).catch(() => null);
        await kiemSanSang(db).catch(() => []);
        await xacMinhHangNgay(db, env.TEP).catch(() => null);
        // Đợt 9 Q18 (W7): sao lưu D1 -> R2 một lần mỗi ngày, giữ 30 bản (SEC4: chuyển sang cron này + mã băm).
        await saoLuuHangNgay(db, env.TEP).catch(() => null);
        await guiHangDoi(db).catch(() => 0);
      })());
      return;
    }
    ctx.waitUntil(donGioiHan(boc(env.DB)).catch(() => {}));
    // 20/10/2026: báo lỗi trò chơi không lặp lại quá 30 ngày.
    ctx.waitUntil(donBaoLoi(boc(env.DB)).catch(() => {}));
    // Kế hoạch G2: đăng ký nhận tin phát hành không đăng ký lại quá 12 tháng.
    ctx.waitUntil(donDangKy(boc(env.DB)).catch(() => {}));
    // Kế hoạch B1: mã truy vết (kèm IP thô) giữ 90 ngày.
    ctx.waitUntil(donTruyVet(boc(env.DB)).catch(() => {}));
    // Kế hoạch B3: sự kiện an ninh (kèm IP thô) 90 ngày; quy tắc chặn hết hạn quá 90 ngày.
    ctx.waitUntil(donAnNinh(boc(env.DB)).catch(() => {}));
    // Kế hoạch Q2: đăng nhập studio (kèm IP thô) 90 ngày.
    ctx.waitUntil(donDangNhapStudio(boc(env.DB)).catch(() => {}));
    // Phase SEC2: bảng tổng hợp an ninh - khung 5 phút giữ 48 giờ, khung giờ 90 ngày.
    ctx.waitUntil(donTongHop(boc(env.DB)).catch(() => {}));
    // Phase AN1: nhật ký kiểm toán (kèm IP người thao tác) 365 ngày.
    ctx.waitUntil(donKiemToan(boc(env.DB)).catch(() => {}));
    // Kế hoạch Q1: lịch sử truy cập - IP thô 90 ngày (giữ bản băm), dòng 365 ngày.
    ctx.waitUntil(donTruyCap(boc(env.DB)).catch(() => {}));
    // Phase AN-A: vi phạm tần suất (kèm IP thô) 90 ngày; dòng chặn thiết bị hết hạn quá 90 ngày.
    ctx.waitUntil(donChanTb(boc(env.DB)).catch(() => {}));
    // Phase AN-B: link ký / vé thao tác hết hạn quá 90 ngày.
    ctx.waitUntil(donLienKet(boc(env.DB)).catch(() => {}));
    // Phase SEC1: kiểu vi phạm CSP không lặp lại quá 30 ngày.
    ctx.waitUntil(donBaoCaoCsp(boc(env.DB)).catch(() => {}));
    // Phase SEC3: vét hàng đợi Telegram + đẩy danh sách chặn lên WAF (nếu cấu hình) + xóa cảnh báo quá 90 ngày.
    datMoiTruongCanhBao(env);
    ctx.waitUntil(cronCanhBao(boc(env.DB)).catch(() => {}));
  },
};
