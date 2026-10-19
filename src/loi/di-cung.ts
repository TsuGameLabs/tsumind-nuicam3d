/**
 * ĐI NHỜ XE NGƯỜI CHƠI KHÁC (đợt 9 Q5, Z20) - phần THUẦN. Đứng gần (<= `TAM_XIN` m) một người đang lái -> nút "Xin đi cùng"; chủ xe
 * bật "Cho người khác tự lên xe" thì nhận ngay, tắt thì chủ xe thấy "<tên> xin đi cùng" + Chấp nhận / Từ chối (tự từ chối sau
 * `CHO_TRA_LOI` giây). Đang đi cùng: người khách NGỒI ở ghế khách của chính xe đó (ô tô: ghế phụ; xe hai bánh: yên sau), gửi vị trí
 * dạng `pt = 'cung-<mã chủ xe>'` để mọi máy vẽ người khách ngồi đúng xe. Chủ xuống xe / rời phòng thì khách bước xuống cạnh xe.
 */
import { CAC_LOAI_XE, laHaiBanh, type LoaiXe } from './phuong-tien';

export const TAM_XIN = 4.5;
export const CHO_TRA_LOI = 20;

/** Ghế khách trong HỆ XE (mũi xe -Z, phải +X, m): `y` = độ cao mặt ghế (xương chậu) so với đất. */
export const gheKhach = (loai: LoaiXe): { x: number; y: number; z: number } => {
  if (loai === 'xe-khach') return { x: 0.55, y: 0.95, z: 0.9 };
  if (laHaiBanh(loai)) return { x: 0, y: loai === 'xe-dap' ? 0.86 : 0.78, z: 0.42 };
  return { x: 0.38, y: 0.52, z: 0.08 };
};

/** Mã chủ xe trong `pt` của người đang đi cùng; không phải thì `null`. */
export const maChuXe = (pt: string): number | null => { const m = /^cung-(\d{1,10})$/.exec(pt); return m ? Number(m[1]) : null; };
export const ptDiCung = (chu: number): string => `cung-${chu}`;
export const laXe = (pt: string): pt is LoaiXe => (CAC_LOAI_XE as string[]).includes(pt);

/**
 * Người lái gần nhất có thể xin đi cùng: mình đang đi bộ (không đi cùng ai), họ đang LÁI và đứng gần. Trả mã hoặc `null`. THUẦN.
 */
export const aiChoXin = (toi: { x: number; z: number; diBo: boolean; dangCung: boolean }, khac: Iterable<{ id: number; x: number; z: number; pt: string }>): number | null => {
  if (!toi.diBo || toi.dangCung) return null;
  let chon: number | null = null; let gan = TAM_XIN;
  for (const k of khac) {
    if (!Number.isFinite(k.x) || !laXe(k.pt)) continue;
    const d = Math.hypot(k.x - toi.x, k.z - toi.z);
    if (d <= gan) { gan = d; chon = k.id; }
  }
  return chon;
};

/** Chủ xe nhận lời xin: tự nhận (bật công tắc), hỏi, hay từ chối ngay (chủ không còn lái). THUẦN. */
export const xuLyXin = (chuDangLai: boolean, choTuLen: boolean): 'nhan' | 'hoi' | 'tu-choi' => (!chuDangLai ? 'tu-choi' : choTuLen ? 'nhan' : 'hoi');

/** Vị trí thế giới của ghế khách (x, z) + độ cao ghế, theo chỗ / hướng chủ xe (`h`: mũi xe nhìn về (-sin h, -cos h)). THUẦN. */
export const viTriGhe = (chu: { x: number; z: number; h: number }, loai: LoaiXe): { x: number; z: number; y: number } => {
  const g = gheKhach(loai);
  const [c, s] = [Math.cos(chu.h), Math.sin(chu.h)];
  // Hệ xe -> thế giới: quay quanh trục đứng góc h (x' = x cos + z sin, z' = -x sin + z cos).
  return { x: chu.x + g.x * c + g.z * s, z: chu.z - g.x * s + g.z * c, y: g.y };
};
