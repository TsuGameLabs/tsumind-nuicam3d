/**
 * BỐ CỤC THEO THIẾT BỊ (đợt 2 ngày 13/10/2026, Phase 2) - phần THUẦN. Từ kích thước cửa sổ + loại con trỏ suy ra bốn cờ mà
 * `tham-quan.css` dựa vào (đặt thành lớp trên `#vung`): `cham` (hiện cần điều khiển + nút Chạy / Nhảy), `gon` (hai dãy nút thành
 * biểu tượng ở mép trên), `thap` (màn ngang thấp - điện thoại nằm ngang), `xoay` (điện thoại đang cầm DỌC: cả giao diện được quay
 * 90 độ để trò chơi luôn nằm ngang).
 * Vì sao quay bằng CSS: trình duyệt chỉ cho khóa hướng màn hình khi đã toàn màn hình, và iOS Safari không cho khóa. Nơi khóa được
 * (Android) thì `main.ts` khóa thật sau lượt chạm đầu; khi đó màn hình hết dọc và cờ `xoay` tự tắt.
 */
export interface BoCuc {
  /** Kích thước VÙNG CHƠI sau khi quay (rộng luôn là cạnh dài nếu `xoay`). */
  rong: number;
  cao: number;
  xoay: boolean;
  cham: boolean;
  gon: boolean;
  thap: boolean;
}
/** Cạnh ngắn tối đa của một ĐIỆN THOẠI (px CSS) - máy tính bảng cầm dọc vẫn chơi dọc được nên không quay. */
export const CANH_NGAN_DIEN_THOAI = 600;

export const boCuc = (v: { rong: number; cao: number; camUng: boolean; tuXoay: boolean }): BoCuc => {
  const xoay = v.tuXoay && v.camUng && v.cao > v.rong && Math.min(v.rong, v.cao) <= CANH_NGAN_DIEN_THOAI;
  const rong = xoay ? v.cao : v.rong;
  const cao = xoay ? v.rong : v.cao;
  return { rong, cao, xoay, cham: v.camUng, gon: v.camUng || rong < 768, thap: cao < 480 };
};

/**
 * Độ dời con trỏ trên MÀN HÌNH -> độ dời trong hệ của vùng chơi. Vùng chơi quay 90 độ theo chiều kim đồng hồ: trục x của nó
 * chỉ XUỐNG màn hình, trục y chỉ sang TRÁI - nên vuốt sang phải màn hình là vuốt LÊN trong trò chơi.
 */
export const doiTruc = (dx: number, dy: number, xoay: boolean): [number, number] => (xoay ? [dy, -dx] : [dx, dy]);

/**
 * CẦN ĐIỀU KHIỂN: `dx`, `dy` = độ lệch ngón tay so với tâm cần, đơn vị BÁN KÍNH cần, đã ở hệ vùng chơi (y dương = xuống).
 * Trả hướng đi (độ dài <= 1) và `khoa` = ngón tay đã vuốt LÊN quá vành cần một quãng (vùng khóa chạy tự động): nhả tay ở đó thì
 * nhân vật tự chạy thẳng tới khi chạm lại cần.
 */
// 2,3 bán kính (đợt 3 ngày 14/10/2026, trước là 1,45): ở 1,45 dấu khóa nằm sát vành cần nên đẩy cần đi tới hơi mạnh tay là khóa
// chạy tự động ngoài ý muốn. Dấu khóa trong CSS (`[data-can-khoa]`) đặt đúng tại ngưỡng này.
export const NGUONG_KHOA = 2.3;
// Đợt 9 Q1 (Z16): ngưỡng và cỡ dấu khóa người chơi chỉnh được (`loi/bo-tri-nut.ts KhoaChay`) - cỡ lớn thì vùng ngang nhận khóa rộng theo.
export const docCan = (dx: number, dy: number, nguong = NGUONG_KHOA, coKhoa = 1): { ngang: number; doc: number; khoa: boolean } => {
  const dai = Math.hypot(dx, dy);
  const k = dai > 1 ? 1 / dai : 1;
  return { ngang: dx * k, doc: -dy * k, khoa: dy < -(nguong - 0.28 * (coKhoa - 1)) && Math.abs(dx) < 0.9 * coKhoa };
};

/** Đợt 9 Q1 (Z35): bấm ≡ một bên ở chế độ làm gọn - bên đó đảo trạng thái, bên kia luôn thu lại. THUẦN. */
export const benConMo = (ben: 'trai' | 'phai', dang: { trai: boolean; phai: boolean }): { trai: boolean; phai: boolean } =>
  ben === 'trai' ? { trai: !dang.trai, phai: false } : { trai: false, phai: !dang.phai };

/**
 * Đợt 9 Q1 (Z16): đèn màu ô FPS trên HUD. U1 (11/11/2026) đặt lại ngưỡng theo kế hoạch mục 2.1: mượt (>= 50), tạm (30-49), giật
 * (< 30). FPS đo độ mượt của MÁY, không đo mạng - độ trễ mạng có chấm riêng (`mucMang`). THUẦN.
 */
export const mucFps = (fps: number): 'tot' | 'vua' | 'kem' => (fps >= 50 ? 'tot' : fps >= 30 ? 'vua' : 'kem');

/**
 * U1 (11/11/2026, kế hoạch mục 2.1): đèn màu chấm MẠNG trên HUD theo độ trễ tới phòng nhiều người (ms) - tốt (< 80), tạm
 * (80-200), kém (> 200). `null` = chưa nối phòng / mất kết nối -> 'mat' (chấm xám, không phải lỗi của người chơi). THUẦN.
 */
export const mucMang = (treMs: number | null): 'tot' | 'vua' | 'kem' | 'mat' =>
  (treMs === null || !Number.isFinite(treMs) || treMs < 0 ? 'mat' : treMs < 80 ? 'tot' : treMs <= 200 ? 'vua' : 'kem');
