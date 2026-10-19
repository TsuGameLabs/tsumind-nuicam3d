/**
 * ĐIỂM ĐÁP KHI BAY TỰ DO (đợt 8 P4, Y17) - phần THUẦN: vòng tròn trên mặt đất ngay dưới người bay; khi vòng nằm NGOÀI khung nhìn
 * thì một mũi tên ở RÌA màn hình chỉ về phía nó.
 */
export interface MuiTenRia { hien: boolean; x: number; y: number; /** Góc quay (rad) của mũi tên, 0 = chỉ sang phải, theo chiều kim đồng hồ trên màn hình. */ goc: number }

/**
 * `ndc` = tọa độ chuẩn hóa của điểm đáp (-1..1, y hướng LÊN), `sau` = điểm nằm sau lưng camera. `rong` / `cao` = khung (px), `le` =
 * lề trong (px). Trong khung (và trước camera) thì không hiện.
 */
export const muiTenRia = (ndcX: number, ndcY: number, sau: boolean, rong: number, cao: number, le = 36): MuiTenRia => {
  let [x, y] = [ndcX, ndcY];
  if (sau) { x = -x; y = -y; if (Math.abs(x) < 1e-3 && Math.abs(y) < 1e-3) y = -1; }
  if (!sau && Math.abs(x) <= 1 && Math.abs(y) <= 1) return { hien: false, x: 0, y: 0, goc: 0 };
  // Hướng từ tâm màn hình (px, y xuống) rồi đẩy ra tới cạnh khung trừ lề.
  const dx = x * (rong / 2);
  const dy = -y * (cao / 2);
  const k = Math.min((rong / 2 - le) / Math.max(1e-6, Math.abs(dx)), (cao / 2 - le) / Math.max(1e-6, Math.abs(dy)));
  return { hien: true, x: rong / 2 + dx * k, y: cao / 2 + dy * k, goc: Math.atan2(dy, dx) };
};

/** Bán kính vòng đáp (m) theo độ cao bay - càng cao vòng càng to để còn thấy. */
export const banKinhVongDap = (doCao: number): number => Math.max(0.8, Math.min(6, 0.6 + doCao * 0.05));
