/**
 * Ý ĐỊNH CỬ CHỈ HAI NGÓN trên bản đồ 3D nhúng - THUẦN (kế hoạch R1, 21/10/2026, người dùng chốt "khóa theo ý định"). Trước đây hai ngón
 * làm CÙNG LÚC dời + phóng + xoay: vặn bị lẫn phóng / kéo, khó dùng. Nay ở đầu cử chỉ đo ba điểm số cùng đơn vị (điểm ảnh mỗi ngón đi):
 *   - vặn  = cung quay của mỗi ngón quanh trung điểm  (|góc| x nửa khoảng cách)
 *   - chụm = mỗi ngón lại gần / ra xa                  (|đổi khoảng cách| / 2)
 *   - dời  = trung điểm đi                              (|độ dời trung điểm|)
 * Điểm cao nhất vượt ngưỡng (~10 px hoặc vặn ~6 độ) VÀ trội hơn điểm nhì `TROI` lần -> chọn rồi KHÓA tới khi nhấc tay; chưa rõ thì chờ.
 * Chờ quá lâu (điểm cao nhất > `CHO_TOI_DA`) mà vẫn lẫn -> lấy điểm cao nhất (không bao giờ kẹt). Dời mà hai ngón cùng đi DỌC song song ->
 * `nghieng` (như Google Maps / Google Earth).
 */
export type YDinh = 'cho' | 'xoay' | 'phong' | 'doi' | 'nghieng';
/** Vị trí hai ngón (tọa độ màn hình, điểm ảnh). */
export interface HaiNgon { ax: number; ay: number; bx: number; by: number }

export const NGUONG_PX = 10;
export const NGUONG_GOC = (6 * Math.PI) / 180;
export const TROI = 1.5;
export const CHO_TOI_DA = 40;

export const gocLech = (a: number, b: number): number => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

/** Điểm số ba ý định từ lúc đặt ngón `dau` tới `nay` (điểm ảnh mỗi ngón). */
export const diemYDinh = (dau: HaiNgon, nay: HaiNgon): { xoay: number; phong: number; doi: number; goc: number } => {
  const d0 = Math.hypot(dau.bx - dau.ax, dau.by - dau.ay);
  const d1 = Math.hypot(nay.bx - nay.ax, nay.by - nay.ay);
  const goc = gocLech(Math.atan2(nay.by - nay.ay, nay.bx - nay.ax), Math.atan2(dau.by - dau.ay, dau.bx - dau.ax));
  const mx = (nay.ax + nay.bx - dau.ax - dau.bx) / 2; const my = (nay.ay + nay.by - dau.ay - dau.by) / 2;
  return { xoay: Math.abs(goc) * ((d0 + d1) / 4), phong: Math.abs(d1 - d0) / 2, doi: Math.hypot(mx, my), goc };
};

/** Hai ngón cùng đi DỌC, cùng chiều, gần song song -> nghiêng. */
const docSongSong = (dau: HaiNgon, nay: HaiNgon): boolean => {
  const ax = nay.ax - dau.ax; const ay = nay.ay - dau.ay; const bx = nay.bx - dau.bx; const by = nay.by - dau.by;
  return Math.sign(ay) === Math.sign(by) && Math.abs(ay) > 2 * Math.abs(ax) && Math.abs(by) > 2 * Math.abs(bx)
    && Math.min(Math.abs(ay), Math.abs(by)) > 0.5 * Math.max(Math.abs(ay), Math.abs(by));
};

/** Ý định của cử chỉ đang diễn ra; `cho` = chưa đủ rõ. */
export const nhanYDinh = (dau: HaiNgon, nay: HaiNgon): YDinh => {
  const s = diemYDinh(dau, nay);
  const ds: Array<[YDinh, number]> = [['xoay', s.xoay], ['phong', s.phong], ['doi', s.doi]];
  ds.sort((a, b) => b[1] - a[1]);
  const [nhat, nhi] = ds;
  const quaNguong = nhat[1] >= NGUONG_PX || (nhat[0] === 'xoay' && Math.abs(s.goc) >= NGUONG_GOC && nhat[1] >= NGUONG_PX / 2);
  if (!quaNguong) return 'cho';
  if (nhat[1] < TROI * nhi[1] && nhat[1] < CHO_TOI_DA) return 'cho';
  if (nhat[0] === 'doi' && docSongSong(dau, nay)) return 'nghieng';
  return nhat[0];
};
