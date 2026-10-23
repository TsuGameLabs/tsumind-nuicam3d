/**
 * ĐI DỌC MỘT TUYẾN ĐƯỜNG (xe chạy trên đường, mục 2.2) - phần THUẦN: chiều dài một đường gấp khúc và điểm + hướng tại quãng
 * `s` mét tính từ đầu. Xe chạy tới cuối thì quay đầu chạy ngược lại (`quangQuaLai`).
 */
type Diem = [number, number];

export const daiTuyen = (diem: Diem[]): number => {
  let d = 0;
  for (let i = 1; i < diem.length; i += 1) d += Math.hypot(diem[i][0] - diem[i - 1][0], diem[i][1] - diem[i - 1][1]);
  return d;
};

/**
 * Điểm tại quãng `s` (kẹp vào [0, dài]); `huong` = góc quay quanh trục Y sao cho đầu xe (-Z) chĩa theo chiều đi. `ra` (U4): ghi vào
 * đối tượng có sẵn thay vì tạo mới (vòng lặp khung hình).
 */
export const diemTrenTuyen = (diem: Diem[], s: number, ra: { x: number; z: number; huong: number } = { x: 0, z: 0, huong: 0 }): { x: number; z: number; huong: number } => {
  let con = Math.max(0, s);
  for (let i = 1; i < diem.length; i += 1) {
    const dx = diem[i][0] - diem[i - 1][0];
    const dz = diem[i][1] - diem[i - 1][1];
    const dai = Math.hypot(dx, dz);
    if (dai === 0) continue;
    if (con <= dai || i === diem.length - 1) {
      const k = Math.min(1, con / dai);
      ra.x = diem[i - 1][0] + dx * k; ra.z = diem[i - 1][1] + dz * k; ra.huong = Math.atan2(-dx, -dz);
      return ra;
    }
    con -= dai;
  }
  ra.x = diem[0]?.[0] ?? 0; ra.z = diem[0]?.[1] ?? 0; ra.huong = 0;
  return ra;
};

/** Quãng đường "qua lại": `t` mét đã chạy -> vị trí trên tuyến dài `dai` và chiều (1 xuôi, -1 ngược). */
export const quangQuaLai = (t: number, dai: number, ra: { s: number; chieu: 1 | -1 } = { s: 0, chieu: 1 }): { s: number; chieu: 1 | -1 } => {
  if (dai <= 0) { ra.s = 0; ra.chieu = 1; return ra; }
  const m = ((t % (2 * dai)) + 2 * dai) % (2 * dai);
  if (m <= dai) { ra.s = m; ra.chieu = 1; } else { ra.s = 2 * dai - m; ra.chieu = -1; }
  return ra;
};
