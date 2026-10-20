/**
 * TIA CHẠM ĐỊA HÌNH bằng lưới độ cao (kế hoạch M, 20/10/2026) - THUẦN. Trang nhúng / Ranh giới ấp hỏi "con trỏ đang chỉ vào ấp nào"
 * mỗi lần rê chuột: raycast của three.js qua ~190.000 tam giác địa hình tốn hàng chục ms trên máy yếu, còn bước dọc tia trên hàm
 * `cao(x, z)` rồi chia đôi khoảng cuối chỉ vài trăm lần đọc lưới. Không cấp phát: ghi kết quả vào `ra`.
 */
export const giaoTiaDiaHinh = (
  ox: number, oy: number, oz: number, dx: number, dy: number, dz: number,
  cao: (x: number, z: number) => number, ra: { x: number; y: number; z: number }, xaToiDa = 40000,
): boolean => {
  const l = Math.hypot(dx, dy, dz) || 1;
  dx /= l; dy /= l; dz /= l;
  // Bước theo độ cao trên mặt đất: xa thì bước dài, gần thì ngắn (tối thiểu 2 m) - không trượt qua sườn dốc.
  let t = 0; let tTruoc = 0;
  if (oy - cao(ox, oz) <= 0) return false;
  for (let i = 0; i < 4000 && t < xaToiDa; i += 1) {
    const h = oy + dy * t - cao(ox + dx * t, oz + dz * t);
    if (h <= 0) {
      let a = tTruoc; let b = t;
      for (let k = 0; k < 24; k += 1) { const m = (a + b) / 2; if (oy + dy * m - cao(ox + dx * m, oz + dz * m) > 0) a = m; else b = m; }
      ra.x = ox + dx * b; ra.y = oy + dy * b; ra.z = oz + dz * b;
      return true;
    }
    tTruoc = t;
    t += Math.max(2, h * 0.5);
  }
  return false;
};
