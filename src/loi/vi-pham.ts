/**
 * PHÁT HIỆN VI PHẠM GIAO THÔNG (đợt 4, Phase D6) - THUẦN, chạy ~10 lần/giây trong trò chơi khi người chơi LÁI XE.
 *
 *   leo-via-he   : xe nằm trên dải vỉa hè (ngoài lòng đường của MỌI đường, trong mép ngoài của đường gần nhất) liên tục >= 1,5 s.
 *                  Ngoại lệ: cắt NGANG đường (vào nhà / qua đường - hướng xe lệch > 60 độ so với tim đường), xe gần như đứng yên.
 *   qua-toc-do   : vượt tốc độ tối đa của đoạn (gói thế giới `tocDo`, không có thì theo cấp đường) quá 5 km/h liên tục >= 2 s.
 *   nguoc-chieu  : đi ngược chiều đường một chiều (`motChieu`, chiều = thứ tự điểm) liên tục >= 2 s, tốc độ > 7 km/h.
 * Mỗi loại có thời gian nghỉ 20 s sau khi nhắc - không nhắc dồn dập. Không đánh giá người đi bộ.
 * Ngưỡng chọn để tỉ lệ báo nhầm < 2% trên bộ kịch bản tổng hợp (`dot-4-d6.test.ts`).
 */
import type { ChiMucDuong } from './mat-duong';

export type LoaiViPham = 'leo-via-he' | 'qua-toc-do' | 'nguoc-chieu';

/** Tốc độ tối đa mặc định (km/h) theo cấp đường khi gói thế giới chưa đặt - mức của xe máy trong khu đông dân cư, làm tròn an toàn. */
export const TOC_DO_MAC_DINH: Record<string, number> = { trunk: 60, primary: 60, secondary: 60, tertiary: 50, unclassified: 40, residential: 40, service: 30, track: 30 };

export const LO_DUNG = { viaHe: 1.5, tocDo: 2, nguocChieu: 2, nghi: 20, duTocDo: 5 } as const;

export interface MauVao {
  /** Thời điểm (giây, tăng dần). */
  t: number;
  x: number; z: number;
  /** Tốc độ (m/s). */
  toc: number;
  /** Hướng đi của xe (vectơ đơn vị trên mặt đất). */
  fx: number; fz: number;
  laiXe: boolean;
}
export interface ViPham { loai: LoaiViPham; t: number; ten: string | null; tocDoKmh?: number; gioiHan?: number }

export const taoBoPhatHien = (chiMuc: Pick<ChiMucDuong, 'gan' | 'trongLong'>) => {
  const dem: Record<LoaiViPham, number> = { 'leo-via-he': 0, 'qua-toc-do': 0, 'nguoc-chieu': 0 };
  const nghiDen: Record<LoaiViPham, number> = { 'leo-via-he': -1e9, 'qua-toc-do': -1e9, 'nguoc-chieu': -1e9 };
  let tTruoc: number | null = null;
  const datLai = () => { dem['leo-via-he'] = 0; dem['qua-toc-do'] = 0; dem['nguoc-chieu'] = 0; };
  return {
    datLai,
    buoc(m: MauVao): ViPham[] {
      const dt = tTruoc === null ? 0 : Math.min(0.5, Math.max(0, m.t - tTruoc));
      tTruoc = m.t;
      if (!m.laiXe) { datLai(); return []; }
      const g = chiMuc.gan(m.x, m.z, 20);
      if (!g) { datLai(); return []; }
      const ra: ViPham[] = [];
      const doc = m.fx * g.fx + m.fz * g.fz; // cùng chiều tim đường = +1
      const tich = (loai: LoaiViPham, dung: boolean, nguong: number, them: Partial<ViPham> = {}) => {
        dem[loai] = dung ? dem[loai] + dt : 0;
        if (dem[loai] >= nguong && m.t >= nghiDen[loai]) { ra.push({ loai, t: m.t, ten: g.ten, ...them }); nghiDen[loai] = m.t + LO_DUNG.nghi; dem[loai] = 0; }
      };
      const trenHe = g.ngoai > g.rong && g.kc > g.rong / 2 + 0.3 && g.kc <= g.ngoai / 2 && !chiMuc.trongLong(m.x, m.z);
      tich('leo-via-he', trenHe && Math.abs(doc) > 0.5 && m.toc > 1.5, LO_DUNG.viaHe);
      const gioiHan = g.tocDo ?? TOC_DO_MAC_DINH[g.cap] ?? 40;
      const kmh = m.toc * 3.6;
      tich('qua-toc-do', kmh > gioiHan + LO_DUNG.duTocDo, LO_DUNG.tocDo, { tocDoKmh: Math.round(kmh), gioiHan });
      tich('nguoc-chieu', Boolean(g.motChieu) && doc < -0.5 && kmh > 7 && g.kc <= g.rong / 2, LO_DUNG.nguocChieu);
      return ra;
    },
  };
};

/** Lời nhắc "làm thế nào cho đúng" - KHÔNG kèm trích dẫn luật (chỉ hiện trích luật khi gói nội dung có văn bản đã thẩm định - Q6). */
export const LOI_NHAC: Record<LoaiViPham, { tieuDe: string; dung: string }> = {
  'leo-via-he': { tieuDe: 'Xe đang chạy trên vỉa hè', dung: 'Vỉa hè dành cho người đi bộ. Hãy đưa xe xuống lòng đường, đi sát lề phải.' },
  'qua-toc-do': { tieuDe: 'Vượt tốc độ cho phép', dung: 'Giảm ga, giữ tốc độ dưới mức tối đa của đoạn đường và quan sát người đi bộ.' },
  'nguoc-chieu': { tieuDe: 'Đi ngược chiều', dung: 'Đây là đường một chiều. Hãy quay lại đi đúng chiều hoặc chọn đường khác.' },
};
