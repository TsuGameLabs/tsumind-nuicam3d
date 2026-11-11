/**
 * PHÁT HIỆN VI PHẠM GIAO THÔNG (đợt 4, Phase D6) - THUẦN, chạy ~10 lần/giây trong trò chơi khi người chơi LÁI XE.
 *
 *   leo-via-he   : xe nằm trên dải vỉa hè (ngoài lòng đường của MỌI đường, trong mép ngoài của đường gần nhất) liên tục >= 1,5 s.
 *                  Ngoại lệ: cắt NGANG đường (vào nhà / qua đường - hướng xe lệch > 60 độ so với tim đường), xe gần như đứng yên.
 *   qua-toc-do   : vượt tốc độ tối đa của đoạn (gói thế giới `tocDo`, không có thì theo cấp đường) quá 5 km/h liên tục >= 2 s.
 *   nguoc-chieu  : đi ngược chiều đường một chiều (`motChieu`, chiều = thứ tự điểm) liên tục >= 2 s, tốc độ > 7 km/h.
 * Đợt 9 Q6 (Z25, Z12) - đường HAI CHIỀU, xe chạy dọc tuyến (lệch < 37 độ), > 15 km/h; lệch ngang tính so với tim đường theo chiều xe:
 *   sai-lan       : chạy hẳn bên TRÁI tim đường (lệch < -0,6 m) liên tục >= 4 s (đường rộng >= 5 m).
 *   lan-lan       : thân xe đè lên tim đường (|lệch| < 0,5 m) liên tục >= 3 s (đường rộng >= 6 m).
 *   vuot-au       : đang ở bên trái tim đường VƯỢT một xe cùng chiều (ngang hàng) mà phía trước 50 m có xe NGƯỢC CHIỀU trong làn
 *                   đó, hoặc đang vượt quá tốc độ.
 *   cham-toi-thieu: tuyến có tốc độ tối thiểu (`tocMin`, studio) mà chạy chậm hơn quá 5 km/h liên tục >= 5 s (không tính lúc gần
 *                   như đứng yên, hoặc có xe chắn phía trước 20 m).
 * Mỗi loại có thời gian nghỉ 20 s sau khi nhắc - không nhắc dồn dập. Không đánh giá người đi bộ.
 * Ngưỡng chọn để tỉ lệ báo nhầm < 2% trên bộ kịch bản tổng hợp (`dot-4-d6.test.ts`).
 */
import type { ChiMucDuong } from './mat-duong';

export type LoaiViPham = 'leo-via-he' | 'qua-toc-do' | 'nguoc-chieu' | 'sai-lan' | 'lan-lan' | 'vuot-au' | 'cham-toi-thieu';

/** Tốc độ tối đa mặc định (km/h) theo cấp đường khi gói thế giới chưa đặt - mức của xe máy trong khu đông dân cư, làm tròn an toàn. */
export const TOC_DO_MAC_DINH: Record<string, number> = { motorway: 100, 'huong-lo': 50, trunk: 60, primary: 60, secondary: 60, tertiary: 50, unclassified: 40, residential: 40, service: 30, track: 30 };

export const LO_DUNG = { viaHe: 1.5, tocDo: 2, nguocChieu: 2, nghi: 20, duTocDo: 5, saiLan: 4, lanLan: 3, vuotAu: 0.3, chamToiThieu: 5 } as const;

export interface MauVao {
  /** Thời điểm (giây, tăng dần). */
  t: number;
  x: number; z: number;
  /** Tốc độ (m/s). */
  toc: number;
  /** Hướng đi của xe (vectơ đơn vị trên mặt đất). */
  fx: number; fz: number;
  laiXe: boolean;
  /** Đợt 9 Q6: xe tự động gần (vị trí, hướng chạy đơn vị, tốc độ m/s) - để biết đang VƯỢT xe nào / có xe ngược chiều phía trước. */
  xe?: ReadonlyArray<{ x: number; z: number; fx: number; fz: number; toc: number }>;
}
export interface ViPham { loai: LoaiViPham; t: number; ten: string | null; tocDoKmh?: number; gioiHan?: number }
const CAC_LOAI: LoaiViPham[] = ['leo-via-he', 'qua-toc-do', 'nguoc-chieu', 'sai-lan', 'lan-lan', 'vuot-au', 'cham-toi-thieu'];

/** Lệch ngang (m) của (x, z) so với tim đường, dương = bên PHẢI theo chiều đi (fx, fz) (giao thông đi bên phải). THUẦN. */
export const lechNgang = (x: number, z: number, g: { x: number; z: number }, fx: number, fz: number): number => (x - g.x) * -fz + (z - g.z) * fx;

export const taoBoPhatHien = (chiMuc: Pick<ChiMucDuong, 'gan' | 'trongLong'>) => {
  const dem = Object.fromEntries(CAC_LOAI.map((l) => [l, 0])) as Record<LoaiViPham, number>;
  const nghiDen = Object.fromEntries(CAC_LOAI.map((l) => [l, -1e9])) as Record<LoaiViPham, number>;
  let tTruoc: number | null = null;
  const datLai = () => { for (const l of CAC_LOAI) dem[l] = 0; };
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
      // Làn đường (Z25): chỉ đường hai chiều, xe chạy dọc tuyến, trong lòng đường.
      const docTuyen = !g.motChieu && Math.abs(doc) > 0.8 && kmh > 15 && g.kc <= g.rong / 2 + 0.2;
      const [tx, tz] = doc >= 0 ? [g.fx, g.fz] : [-g.fx, -g.fz];
      const lech = lechNgang(m.x, m.z, g, tx, tz);
      const benTrai = docTuyen && lech < -0.3;
      // Đang vượt: có xe cùng chiều ngang hàng (dọc +-4 m, ngang 1,2-4,5 m bên phải mình).
      const vuot = benTrai && (m.xe ?? []).some((v) => v.fx * tx + v.fz * tz > 0.7 && Math.abs((v.x - m.x) * tx + (v.z - m.z) * tz) < 4 && lechNgang(v.x, v.z, { x: m.x, z: m.z }, tx, tz) > 1.2 && lechNgang(v.x, v.z, { x: m.x, z: m.z }, tx, tz) < 4.5);
      const nguocToi = (m.xe ?? []).some((v) => v.fx * tx + v.fz * tz < -0.7 && (v.x - m.x) * tx + (v.z - m.z) * tz > 0 && (v.x - m.x) * tx + (v.z - m.z) * tz < 50 && Math.abs(lechNgang(v.x, v.z, { x: m.x, z: m.z }, tx, tz)) < 2.5);
      tich('vuot-au', vuot && (nguocToi || kmh > gioiHan + LO_DUNG.duTocDo), LO_DUNG.vuotAu, { tocDoKmh: Math.round(kmh), gioiHan });
      tich('sai-lan', docTuyen && g.rong >= 5 && lech < -0.6 && !vuot, LO_DUNG.saiLan);
      tich('lan-lan', docTuyen && g.rong >= 6 && Math.abs(lech) < 0.5, LO_DUNG.lanLan);
      // Tốc độ tối thiểu (Z12): không tính khi có xe chắn phía trước 20 m (kẹt xe) hoặc gần như đứng yên.
      const chan = (m.xe ?? []).some((v) => { const d = (v.x - m.x) * m.fx + (v.z - m.z) * m.fz; return d > 0 && d < 20 && Math.abs(lechNgang(v.x, v.z, { x: m.x, z: m.z }, m.fx, m.fz)) < 2; });
      tich('cham-toi-thieu', g.tocMin !== undefined && kmh > 3 && kmh < g.tocMin - LO_DUNG.duTocDo && !chan && g.kc <= g.rong / 2, LO_DUNG.chamToiThieu, { tocDoKmh: Math.round(kmh), gioiHan: g.tocMin });
      return ra;
    },
  };
};

/**
 * U1 (11/11/2026): MỨC của lời nhắc - thẻ nhắc không còn nền / viền, chỉ còn CHỮ MÀU nên mức phải rõ ràng:
 *   `tin`  xanh dương - mách nước, chưa phải lỗi (chạy chậm hơn tốc độ tối thiểu).
 *   `nhac` vàng       - sai nhưng chưa nguy hiểm ngay (lấn làn, leo vỉa hè).
 *   `loi`  đỏ         - nguy hiểm trực tiếp cho người khác (ngược chiều, sai làn, vượt ẩu, quá tốc độ).
 * THUẦN - lớp giao diện chỉ đọc bảng này để đặt `data-muc`.
 */
export type MucNhac = 'tin' | 'nhac' | 'loi';

/** Lời nhắc "làm thế nào cho đúng" - KHÔNG kèm trích dẫn luật (chỉ hiện trích luật khi gói nội dung có văn bản đã thẩm định - Q6). */
export const LOI_NHAC: Record<LoaiViPham, { tieuDe: string; dung: string; muc: MucNhac }> = {
  'leo-via-he': { tieuDe: 'Xe đang chạy trên vỉa hè', dung: 'Vỉa hè dành cho người đi bộ. Hãy đưa xe xuống lòng đường, đi sát lề phải.', muc: 'nhac' },
  'qua-toc-do': { tieuDe: 'Vượt tốc độ cho phép', dung: 'Giảm ga, giữ tốc độ dưới mức tối đa của đoạn đường và quan sát người đi bộ.', muc: 'loi' },
  'nguoc-chieu': { tieuDe: 'Đi ngược chiều', dung: 'Đây là đường một chiều. Hãy quay lại đi đúng chiều hoặc chọn đường khác.', muc: 'loi' },
  'sai-lan': { tieuDe: 'Đi sai làn đường', dung: 'Xe đang chạy ở làn bên trái (làn của xe ngược chiều). Hãy về làn bên phải tim đường.', muc: 'loi' },
  'lan-lan': { tieuDe: 'Lấn làn - đè lên tim đường', dung: 'Thân xe đang đè vạch giữa đường. Hãy đi hẳn trong làn bên phải của mình.', muc: 'nhac' },
  'vuot-au': { tieuDe: 'Vượt ẩu', dung: 'Chỉ vượt khi phía trước không có xe ngược chiều, đường thẳng, đủ tầm nhìn và không quá tốc độ; vượt xong về làn phải ngay.', muc: 'loi' },
  'cham-toi-thieu': { tieuDe: 'Chạy chậm hơn tốc độ tối thiểu', dung: 'Tuyến này có tốc độ tối thiểu. Hãy tăng tốc tới mức cho phép hoặc rời tuyến nếu xe không chạy nhanh được.', muc: 'tin' },
};
