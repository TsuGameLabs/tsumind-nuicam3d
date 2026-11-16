/**
 * Phase SEC4 (16/11/2026): THEO DÕI SẴN SÀNG (SPEC MON-06). THUẦN.
 *
 * Cron của Worker api (lượt SEC4, 30 phút / lần) gọi ba mục tiêu (trang tĩnh của trò chơi, API qua Pages Function -> Worker -> D1, Worker phòng) và ghi một
 * mẫu / mục tiêu vào `san_sang`. Cảnh báo khi HAI mẫu liền nhau hỏng sau một mẫu tốt (chống báo nhầm vì một lượt chập chờn), báo
 * phục hồi khi tốt lại sau hai mẫu hỏng - không cần lưu trạng thái riêng. Cron KHÔNG chạy (Worker api chết) thì không ai báo: thiếu mẫu
 * hiện rõ trên studio ("thiếu"), và hướng dẫn khuyên thêm một máy giám sát ngoài miễn phí gọi `/api/suc-khoe` (docs/HUONG_DAN_AN_NINH.md).
 */

export const MUC_TIEU_SAN_SANG = ['trang', 'api', 'phong'] as const;
export type MucTieuSanSang = (typeof MUC_TIEU_SAN_SANG)[number];
export const NHAN_MUC_TIEU: Record<MucTieuSanSang, string> = {
  trang: 'Trang trò chơi (tệp tĩnh Pages)', api: 'API trò chơi (Pages Function -> Worker -> D1)', phong: 'Phòng nhiều người (Worker phòng)',
};
/** Đường dẫn kiểm của từng mục tiêu (gốc lấy ở `src/loi/ten-mien.ts`). */
export const DUONG_KIEM: Record<MucTieuSanSang, string> = { trang: '/manifest.webmanifest', api: '/api/suc-khoe', phong: '/' };
/** Lượt SEC4 của cron chạy ở phút 15 / 45 (v0.73.1) - một mẫu / 30 phút. */
export const CHU_KY_PHUT = 30;
export const CHAM_MS = 4000;
export const HET_GIO_MS = 10_000;

export type TinhTrang = 'tot' | 'cham' | 'hong';
/**
 * Phân loại một lần gọi. `ma` null = không kết nối được / hết giờ. Trang + API phải 2xx; phòng chỉ cần trả lời (< 500 - đường `/` của
 * Worker phòng không phải WebSocket nên 4xx là bình thường).
 */
export const phanLoai = (muc: MucTieuSanSang, ma: number | null, ms: number): TinhTrang => {
  if (ma === null || ma >= 500) return 'hong';
  if (muc !== 'phong' && (ma < 200 || ma >= 300)) return 'hong';
  return ms > CHAM_MS ? 'cham' : 'tot';
};

/** Quyết định cảnh báo từ các mẫu GẦN NHẤT (mới -> cũ, `true` = còn chạy được: tốt hoặc chậm). */
export const quyetDinhCanhBao = (gan: readonly boolean[]): 'hong' | 'phuc-hoi' | null => {
  const [a, b, c] = gan;
  if (a === false && b === false && c !== false) return 'hong';
  if (a === true && b === false && c === false) return 'phuc-hoi';
  return null;
};

export interface MauSanSang { muc: MucTieuSanSang; tt: TinhTrang; ma: number | null; ms: number; luc: string }
export interface TomTatMucTieu {
  muc: MucTieuSanSang;
  /** % mẫu chạy được (tốt + chậm) trên số mẫu CÓ; null = chưa có mẫu. */
  tyLe: { gio24: number | null; ngay7: number | null; ngay30: number | null };
  /** Số mẫu thiếu trong 24 giờ (cron không chạy). */
  thieu24: number;
  msTb24: number | null;
  cuoi: MauSanSang | null;
}

const msD1 = (s: string): number => Date.parse(`${s.replace(' ', 'T')}Z`);
const tyLe = (ds: readonly MauSanSang[]): number | null => (ds.length ? Math.round((ds.filter((x) => x.tt !== 'hong').length / ds.length) * 10_000) / 100 : null);

/** Tóm tắt các mẫu (mọi mục tiêu, mới -> cũ) cho bảng studio. */
export const tomTatSanSang = (mau: readonly MauSanSang[], bayGio: number): TomTatMucTieu[] => MUC_TIEU_SAN_SANG.map((muc) => {
  const ds = mau.filter((x) => x.muc === muc);
  const trong = (ngay: number) => ds.filter((x) => msD1(x.luc) > bayGio - ngay * 86_400_000);
  const g24 = trong(1);
  const chay = g24.filter((x) => x.tt !== 'hong');
  return {
    muc,
    tyLe: { gio24: tyLe(g24), ngay7: tyLe(trong(7)), ngay30: tyLe(trong(30)) },
    thieu24: Math.max(0, Math.floor((24 * 60) / CHU_KY_PHUT) - g24.length),
    msTb24: chay.length ? Math.round(chay.reduce((t, x) => t + x.ms, 0) / chay.length) : null,
    cuoi: ds[0] ?? null,
  };
});

/** Câu cảnh báo (banner / Telegram) - không IP, không chi tiết nội bộ. */
export const cauSanSang = (muc: string, loai: 'hong' | 'phuc-hoi', ma: number | null): string =>
  loai === 'hong'
    ? `Mất sẵn sàng: ${NHAN_MUC_TIEU[muc as MucTieuSanSang] ?? muc} hỏng 2 lần kiểm liên tiếp (${ma === null ? 'không kết nối được' : `mã ${ma}`}).`
    : `Đã phục hồi: ${NHAN_MUC_TIEU[muc as MucTieuSanSang] ?? muc} chạy lại bình thường.`;
