/**
 * PHÂN LOẠI SỰ KIỆN LĂN (`wheel`) - THUẦN (bổ sung kế hoạch P, 21/10/2026). Trình duyệt dùng CHUNG sự kiện `wheel` cho ba cử chỉ khác
 * nhau, bản đồ nhúng phải tách để thao tác giống nhau trên mọi máy:
 *   - `chuot`  nấc con lăn chuột                 -> phóng / thu bản đồ theo con trỏ
 *   - `ban-di` hai ngón vuốt trên bàn di chuột   -> KÉO bản đồ (như hai ngón trên màn cảm ứng điện thoại); Alt + vuốt = xoay / nghiêng
 *   - `chum`   chụm hai ngón trên bàn di chuột   -> phóng (Chrome / Edge / Firefox ở Windows, macOS, Linux đều gửi `wheel` + `ctrlKey`;
 *              Ctrl + con lăn chuột cũng vào đây - vẫn là phóng). Safari macOS gửi `gesture*` riêng - xử lý ở nơi khác.
 * Không có cờ chuẩn nào nói "đây là bàn di chuột", nên đoán theo dấu vết từng nền tảng, rồi GIỮ kết luận suốt một chuỗi sự kiện liền nhau
 * (bàn di chuột gửi dòng sự kiện dày, có cả quán tính) - chỉ đổi sang `ban-di` khi giữa chuỗi xuất hiện `deltaX` (con lăn chuột không có).
 * Đoán sai thì lùi về `chuot` (phóng) - đúng hành vi cũ, không bao giờ làm mất phóng của con lăn chuột thật.
 */
export type LoaiLan = 'chuot' | 'ban-di' | 'chum';
export interface LanTho { deltaX: number; deltaY: number; deltaMode: number; ctrlKey: boolean; wheelDeltaY?: number; t: number }

/** Chrome macOS: một nấc con lăn chuột = bội của 4,000244140625 px (hằng số trong Chromium). */
const BUOC_CHUOT_MAC = 4.000244140625;
/** Delta dọc từ mức này trở lên mới có thể là một nấc con lăn (nấc nhỏ nhất ở Windows / Linux ~ 50 - 100 px). */
const NAC_TOI_THIEU = 40;

/** Một sự kiện lẻ có phải nấc con lăn chuột không (dùng cho sự kiện ĐẦU của một chuỗi). */
export const laConLanChuot = (e: Omit<LanTho, 't' | 'ctrlKey'>): boolean => {
  if (e.deltaMode !== 0) return true; // Firefox: con lăn tính theo dòng / trang, bàn di chuột theo điểm ảnh
  if (e.deltaX !== 0) return false; // vuốt có thành phần ngang: chỉ bàn di chuột (hoặc Shift + lăn - đã xử lý ở trên)
  const y = Math.abs(e.deltaY);
  if (y === 0) return false;
  const k = y / BUOC_CHUOT_MAC;
  if (Math.abs(k - Math.round(k)) < 1e-9) return true;
  const w = Math.abs(e.wheelDeltaY ?? 0);
  // Chrome / Safari macOS: bàn di chuột có wheelDeltaY = 3 x deltaY.
  if (w && Math.abs(w - 3 * y) < 1e-6) return false;
  // Chrome / Edge Windows, Linux: một nấc = wheelDelta 120 (deltaY 100 hoặc theo cài đặt cuộn).
  if (w) return y >= NAC_TOI_THIEU && w % 120 === 0;
  return y >= NAC_TOI_THIEU;
};

/** Bộ phân loại có nhớ chuỗi: `gianMs` = khoảng lặng tối đa giữa hai sự kiện cùng một cử chỉ. */
export const taoBoPhanLoaiLan = (gianMs = 180) => {
  let tTruoc = -Infinity;
  let loai: 'chuot' | 'ban-di' = 'chuot';
  return (e: LanTho): LoaiLan => {
    const moi = e.t - tTruoc > gianMs;
    tTruoc = e.t;
    if (e.ctrlKey) return 'chum';
    if (moi) loai = laConLanChuot(e) ? 'chuot' : 'ban-di';
    else if (loai === 'chuot' && e.deltaMode === 0 && e.deltaX !== 0) loai = 'ban-di';
    return loai;
  };
};
