/**
 * MÁY TRẠNG THÁI ĐIỀU KHIỂN (U3, 11/11/2026 - kế hoạch 11/11 mục 4) - phần THUẦN, không three.js / DOM.
 *
 * GỐC của hai lỗi người dùng báo:
 *  1. Gọi "Ô tô 7 chỗ" rồi bấm di chuyển TRƯỚC khi xe tới: trước U3 vòng lặp coi "người chơi tự đi" là lệnh lên xe luôn
 *     (`tuDi` trong `vong-lap.ts`), nên `phuongTien` thành ô tô ngay giữa hoạt cảnh - người đứng một chỗ, xe ở chỗ khác, camera
 *     không có mốc để xoay: ĐƠ.
 *  2. Khóa chạy (vuốt cần lên quá vành) rồi gọi xe: `tuChay` KHÔNG được xóa, mà mỗi khung `tuChay` ép `doc = 1, chay = true`.
 *     Lên xe là ga đầy mãi -> xe tự tăng tốc chạy thẳng không dừng. Đổi kiểu lái sang "Nút mũi tên + chân ga" cũng không xóa
 *     (tập nút đang giữ nằm ở bộ đọc khác), nên lỗi tái hiện ở mọi chỗ đổi bố cục / đổi phương tiện / mất tiêu điểm.
 *
 * Cách chữa: MỘT trạng thái suy ra từ tình hình trò chơi. Mọi lượt CHUYỂN trạng thái xóa sạch đầu vào đang giữ (phím, cần, ga,
 * phanh, còi, khóa chạy); trạng thái `cho-xe` / `len-xe` / `cap-treo` CHẶN đầu vào (trò chơi đang điều khiển nhân vật). Bố cục nút
 * đổi theo TRẠNG THÁI, không theo từng sự kiện rời rạc.
 */
export type TrangThaiDK = 'di-bo' | 'chay-khoa' | 'cho-xe' | 'len-xe' | 'lai' | 'bay' | 'cap-treo';

export const CAC_TRANG_THAI_DK: TrangThaiDK[] = ['di-bo', 'chay-khoa', 'cho-xe', 'len-xe', 'lai', 'bay', 'cap-treo'];

export interface TinhHinhDK {
  /** Đang đi cáp treo (cabin chở người - không nhận phím đi). */
  diCap: boolean;
  /** Đang bay tự do hoặc đang treo dù. */
  bay: boolean;
  /** Pha của lượt gọi xe: xe đang chạy tới / người đang đi tới cửa / đang vắt chân lên xe. */
  goiXe: 'chay' | 'di' | 'len' | null;
  /** Đang ngồi trên xe (tự lái hoặc đi nhờ xe người khác). */
  trenXe: boolean;
  /** Khóa chạy tự động đang bật. */
  tuChay: boolean;
}

/** Trạng thái điều khiển suy từ tình hình. Thứ tự ưu tiên = thứ tự "ai đang nắm nhân vật". THUẦN. */
export const suyTrangThai = (s: TinhHinhDK): TrangThaiDK => {
  if (s.diCap) return 'cap-treo';
  if (s.goiXe === 'len') return 'len-xe';
  if (s.goiXe !== null) return 'cho-xe';
  if (s.bay) return 'bay';
  if (s.trenXe) return 'lai';
  return s.tuChay ? 'chay-khoa' : 'di-bo';
};

/** Trò chơi đang điều khiển nhân vật (hoạt cảnh): đầu vào của người chơi bị CHẶN cho tới khi xong. THUẦN. */
export const chanDauVao = (t: TrangThaiDK): boolean => t === 'cho-xe' || t === 'len-xe' || t === 'cap-treo';

/**
 * Lượt chuyển trạng thái này có phải một lượt BÀN GIAO quyền điều khiển? Chỉ khi đó mới nhả sạch đầu vào.
 * `di-bo` <-> `chay-khoa` KHÔNG phải: bật / tắt khóa chạy chính là một thao tác đầu vào của người chơi, nhả sạch ở đây là xóa
 * luôn cờ khóa vừa bật (đo 11/11 bằng `dot-u3.mjs`: vuốt cần lên quá vành rồi nhả, khung sau khóa tự tắt). THUẦN.
 */
const DI_BO_HO: readonly TrangThaiDK[] = ['di-bo', 'chay-khoa'];
export const canNhaDauVao = (cu: TrangThaiDK, moi: TrangThaiDK): boolean =>
  cu !== moi && !(DI_BO_HO.includes(cu) && DI_BO_HO.includes(moi));

/** Khóa chạy tự động chỉ có nghĩa khi đi bộ trên mặt đất - mọi trạng thái khác phải tắt nó. THUẦN. */
export const giuKhoaChay = (t: TrangThaiDK): boolean => t === 'di-bo' || t === 'chay-khoa';

/** Đầu vào ĐANG GIỮ - đúng các trường mà lượt chuyển trạng thái phải xóa. */
export interface DauVaoGiu {
  ngang: number;
  doc: number;
  chay: boolean;
  nhay: boolean;
  phanh: boolean;
  coi: boolean;
  truon: boolean;
  tuChay: boolean;
}

/** Xóa sạch đầu vào đang giữ - ghi TẠI CHỖ (không cấp phát trong vòng lặp khung). THUẦN về hình dạng. */
export const xoaDauVao = (v: DauVaoGiu): void => {
  v.ngang = 0; v.doc = 0; v.chay = false; v.nhay = false; v.phanh = false; v.coi = false; v.truon = false; v.tuChay = false;
};

/**
 * Lớp CSS của vùng chơi theo trạng thái - bố cục nút đổi theo TRẠNG THÁI. `dang-lai` (cụm lái / còi / "Chạy nhanh"),
 * `dang-bay` (nút Lên / Xuống), `cho-xe` (mờ cụm điều khiển: trò chơi đang đưa người tới xe). THUẦN.
 */
export const LOP_DK = ['dang-lai', 'dang-bay', 'cho-xe'] as const;
export type LopDK = (typeof LOP_DK)[number];
export const lopTheoTrangThai = (t: TrangThaiDK): Record<LopDK, boolean> => ({
  'dang-lai': t === 'lai',
  'dang-bay': t === 'bay',
  'cho-xe': t === 'cho-xe' || t === 'len-xe',
});

/**
 * KHÓA CHẠY (U3 f): hướng đi và hướng THÂN đều bám góc camera mỗi khung - chạm-kéo xoay góc nhìn là nhân vật vòng theo. Trả vectơ
 * đơn vị trong hệ thế giới cùng góc thân mong muốn. THUẦN.
 */
export const huongKhoaChay = (xoay: number): { x: number; z: number; than: number } =>
  ({ x: -Math.sin(xoay), z: -Math.cos(xoay), than: xoay });

// ---- ĐÈN XE (U3 g): tách BẬT/TẮT khỏi COS/PHA; "Passing" nháy pha 0,4 giây kể cả khi đèn đang tắt.
/** Thời lượng một lượt nháy pha (giây). */
export const GIAY_PASSING = 0.4;
/** Phím L: bật / tắt đèn. Bật thì về COS (xe thật bật là cos trước). THUẦN. */
export const batTatDen = (c: 'tat' | 'cos' | 'pha'): 'tat' | 'cos' | 'pha' => (c === 'tat' ? 'cos' : 'tat');
/** Phím K: đổi cos <-> pha. Đèn đang TẮT thì không đổi được (trả nguyên trạng - nơi gọi nhắc "Bật đèn trước"). THUẦN. */
export const doiCosPha = (c: 'tat' | 'cos' | 'pha'): 'tat' | 'cos' | 'pha' => (c === 'cos' ? 'pha' : c === 'pha' ? 'cos' : 'tat');
