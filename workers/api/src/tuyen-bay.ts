/**
 * TUYẾN BẪY (honeypot) phía Worker - phase SEC5, 23/11/2026. Lõi thuần: `src/loi/tuyen-bay.ts`.
 *
 *   POST /api/tuyen-bay  (header `x-bay: <đường đã gọi>`)  -> 204, KHÔNG thân
 *
 * CHỈ Pages Function gọi tuyến này qua service binding (`functions/api/[[path]].js` khi `/api/<bẫy>`, `functions/_middleware.js` khi
 * `/wp-login.php`...), giống `/api/kiem-trang` của AN-A: nó KHÔNG có trong danh sách tuyến chuyển tiếp nên không ai gọi được từ ngoài.
 * Function trả cho máy quét đúng cái 404 nó vẫn nhận -> không ai biết mình vừa bị ghi.
 *
 * Một lượt bẫy = một vi phạm `loai = 'bay'` + chặn BẬC 2 (1 giờ): theo MÃ THIẾT BỊ khi có cookie `__Host-tb` (trình duyệt thật),
 * theo IP (`chan_ip`, `boi = 'tu-dong'`) khi không có cookie - máy quét không mang cookie. KHÔNG chặn cả hai cùng lúc: chặn mã đã
 * đủ chính xác, chặn thêm IP là kéo theo cả mạng dùng chung (CGNAT: trường học, quán).
 *
 * Bộ đếm trong isolate: mỗi mã / IP chỉ ghi D1 MỘT lần mỗi 60 giây dù bị quét hàng nghìn đường (`CuaSoTruot` giới hạn 0 = vượt ngay
 * từ lượt đầu). Lỗi D1 -> im lặng (không bao giờ trả lỗi cho máy quét).
 */
import type { CsdlGhi } from './csdl';
import { apViPham, layCauHinhChan, maCuaYeuCau, type MoiTruongChan } from './chan-thiet-bi';
import { ghiSuKien, ipCua, quocGiaCua } from './khach-la';
import { BAY_BAC, laTuyenBay } from '../../../src/loi/tuyen-bay';
import { CuaSoTruot } from '../../../src/loi/ma-thiet-bi';

type Hoan = (p: Promise<unknown>) => void;

/** Chống ghi lặp trong isolate (1000 khóa là đủ: mỗi khóa là một mã / IP đang quét). */
const demBay = new CuaSoTruot(1000);
/** Phép thử: đếm lại từ đầu. */
export const xoaBoDemBay = (): void => { demBay.xoa(); };

export const xuLyTuyenBay = async (req: Request, db: CsdlGhi, env: MoiTruongChan, hoan: Hoan, bayGio = Date.now()): Promise<Response | null> => {
  if (new URL(req.url).pathname !== '/api/tuyen-bay') return null;
  const im = new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  if (req.method !== 'POST') return im;
  const duong = (req.headers.get('x-bay') ?? '').slice(0, 200);
  const bay = laTuyenBay(duong);
  if (!bay) return im;
  const ma = await maCuaYeuCau(req, env).catch(() => null);
  const ip = ipCua(req);
  const khoa = ma ? `bay|${ma}` : ip ? `bay|ip|${ip}` : null;
  if (!khoa) return im;
  if (!demBay.vuotLanDau(khoa, demBay.dem(khoa, bayGio), 0)) return im;
  hoan((async () => {
    const ch = await layCauHinhChan(db, bayGio);
    const b = await apViPham(db, { ma, ip, loai: 'bay', dem: 1, lyDo: `Gọi tuyến bẫy (${bay})`, mucToiThieu: BAY_BAC, theoIp: !ma }, ch, bayGio);
    await ghiSuKien(db, {
      loai: 'tuyen-bay', muc: 'chan', ip, quocGia: quocGiaCua(req), thietBi: ma, tuyen: `GET ${duong}`,
      ua: req.headers.get('user-agent'), chiTiet: { bay, bac: b.muc },
    }, bayGio);
  })().catch(() => null));
  return im;
};
