/**
 * CHUYỂN ĐỘNG MƯỢT cho camera bản đồ - THUẦN (kế hoạch T1, 22/10/2026 - người dùng: "bấm phím / lăn chuột đi tới / lui / trái / phải bị
 * giật, phóng quá nhanh khó kiểm soát"). Mọi lệnh (phím, lăn, nút) đặt ĐÍCH; camera tiến tới đích bằng lò xo GIẢM CHẤN TỚI HẠN
 * (`giamChan` - cùng công thức SmoothDamp của Unity / thư viện camera-controls): không vượt đích, không rung, độc lập tốc độ khung hình.
 * Giữ phím = VẬN TỐC liên tục (`vanTocPhim`): tăng tốc / hãm mềm thay cho bước nhảy 12% mỗi lần bấm.
 */
export interface VanToc { v: number }

/**
 * Một bước giảm chấn tới hạn: từ `hienTai` tiến về `dich`, `thoiGian` ~ thời gian tới gần đích (giây). Ghi vận tốc vào `vt`.
 * dt <= 0 -> giữ nguyên.
 */
export const giamChan = (hienTai: number, dich: number, vt: VanToc, thoiGian: number, dt: number): number => {
  if (dt <= 0) return hienTai;
  const T = Math.max(1e-4, thoiGian);
  const w = 2 / T; const x = w * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const lech = hienTai - dich;
  const tam = (vt.v + w * lech) * dt;
  vt.v = (vt.v - w * tam) * e;
  let ra = dich + (lech + tam) * e;
  // Không vượt đích.
  if ((dich - hienTai > 0) === (ra > dich)) { ra = dich; vt.v = 0; }
  return ra;
};

/** Gần đích tới mức coi như tới (để ngừng vẽ theo yêu cầu). */
export const daToi = (hienTai: number, dich: number, vt: VanToc, nguong: number): boolean => Math.abs(hienTai - dich) <= nguong && Math.abs(vt.v) <= nguong * 4;

/**
 * Vận tốc theo phím đang giữ: `huong` (-1 / 0 / 1) x `tocDich` (đơn vị / giây); tiến tới vận tốc đích theo hằng thời gian `tangToc`
 * (giây) khi nhấn, `hamToc` khi nhả - lũy thừa nên không phụ thuộc tốc độ khung hình.
 */
export const vanTocPhim = (hienTai: number, huong: number, tocDich: number, dt: number, tangToc = 0.15, hamToc = 0.22): number => {
  const dich = huong * tocDich;
  const T = huong ? tangToc : hamToc;
  const ra = dich + (hienTai - dich) * Math.exp(-Math.max(0, dt) / T);
  return Math.abs(ra) < 1e-6 * Math.max(1, tocDich) && !huong ? 0 : ra;
};

/** Tỉ lệ phóng mỗi nấc con lăn chuột chuẩn (100 px) - người dùng: bản nhúng cũ ~41% / nấc quá nhanh, studio 5% / nấc quá chậm. */
export const TI_LE_NAC = 1.2;
/**
 * Lượng phóng (log2 khoảng cách, dương = thu ra) của một sự kiện `wheel`: chuẩn hóa `deltaMode` (dòng = 40 px, trang = cao khung), nấc
 * 100 px = log2(TI_LE_NAC), một sự kiện tối đa 3 nấc. `chum` (Ctrl + lăn tự sinh của bàn di chuột / Ctrl + con lăn): delta nhỏ và dày,
 * mỗi px nhạy hơn (~1% / px) để chụm theo tay.
 */
export const log2Lan = (deltaY: number, deltaMode: number, caoKhung: number, chum = false): number => {
  const px = deltaMode === 1 ? deltaY * 40 : deltaMode === 2 ? deltaY * caoKhung : deltaY;
  if (chum) return Math.max(-0.6, Math.min(0.6, px * 0.01));
  const mot = Math.log2(TI_LE_NAC) / 100;
  return Math.max(-3 * Math.log2(TI_LE_NAC), Math.min(3 * Math.log2(TI_LE_NAC), px * mot));
};
