/**
 * CÁP TREO + HẠ TẦNG VEN ĐƯỜNG (đợt 3 ngày 14/10/2026, Phase 13 - đợt 2 P6) - phần THUẦN.
 *  - Cáp treo Núi Cấm theo OpenStreetMap (way 1189688529, `public/data/cap-treo.json`): ga cao `CAO_GA`, trụ cao `CAO_TRU` trên đất;
 *    hai sợi cáp lệch hai bên `LECH_CAP`; cáp VÕNG giữa hai điểm tựa theo đường parabol (gần dây xích) độ võng `VONG` x nhịp.
 *  - Cabin chạy vòng: chiều đi trên sợi phải, chiều về trên sợi trái; `viTriCabin(s)` theo quãng đã đi trên vòng.
 *  - Đèn đường / cột điện đặt dọc đường lớn theo khoảng cách cố định.
 */
export const CAO_GA = 7;
export const CAO_TRU = 20;
export const LECH_CAP = 2.6;
export const VONG = 0.035;
export const TOC_CABIN = 5;

export interface DiemTua { x: number; z: number; y: number; loai: 'ga' | 'tru' | 'diem'; ten: string | null }

/** Điểm tựa (đỉnh trụ / đầu cáp ở ga) từ dữ liệu OSM: điểm trung gian không có trụ lấy độ cao nội suy giữa hai trụ kề. THUẦN. */
export const dungDiemTua = (ds: Array<{ x: number; z: number; loai: string; ten: string | null }>, caoTai: (x: number, z: number) => number): DiemTua[] => {
  const ra = ds.map((p) => ({ ...p, loai: (p.loai === 'ga' || p.loai === 'tru' ? p.loai : 'diem') as DiemTua['loai'], y: caoTai(p.x, p.z) + (p.loai === 'ga' ? CAO_GA : CAO_TRU) }));
  for (let i = 1; i < ra.length - 1; i += 1) if (ra[i].loai === 'diem') ra[i].y = (ra[i - 1].y + ra[i + 1].y) / 2;
  return ra;
};

/** Độ dài từng nhịp (ngang) và tổng. THUẦN. */
export const nhip = (t: DiemTua[]): number[] => t.slice(1).map((p, i) => Math.hypot(p.x - t[i].x, p.z - t[i].z));

/**
 * Điểm trên MỘT sợi cáp ở quãng `s` (m, tính theo chiều ngang từ ga đầu), lệch `ben` (+1 phải / -1 trái theo chiều đi từ ga đầu).
 * Võng parabol: y = nội suy tuyến tính - 4 * VONG * L * f * (1 - f). THUẦN.
 */
export const diemTrenCap = (t: DiemTua[], s: number, ben: number): { x: number; y: number; z: number; huong: number } => {
  const ds = nhip(t);
  let i = 0;
  let con = Math.max(0, s);
  while (i < ds.length - 1 && con > ds[i]) { con -= ds[i]; i += 1; }
  const L = ds[i] || 1;
  const f = Math.min(1, con / L);
  const [a, b] = [t[i], t[i + 1]];
  const [ux, uz] = [(b.x - a.x) / L, (b.z - a.z) / L];
  const [px, pz] = [-uz, ux];
  return {
    x: a.x + (b.x - a.x) * f + px * LECH_CAP * ben,
    z: a.z + (b.z - a.z) * f + pz * LECH_CAP * ben,
    y: a.y + (b.y - a.y) * f - 4 * VONG * L * f * (1 - f),
    huong: Math.atan2(-ux, -uz),
  };
};

/** Cabin thứ `k` trong `so` cabin lúc `t` (giây): chạy vòng đi trên sợi phải, về trên sợi trái. THUẦN. */
export const viTriCabin = (td: DiemTua[], k: number, so: number, t: number): { x: number; y: number; z: number; huong: number; chieu: 1 | -1; s: number } => {
  const L = nhip(td).reduce((a, b) => a + b, 0);
  const vong = 2 * L;
  const q = (((t * TOC_CABIN + (k / so) * vong) % vong) + vong) % vong;
  if (q < L) return { ...diemTrenCap(td, q, 1), chieu: 1, s: q };
  const s = vong - q;
  const p = diemTrenCap(td, s, -1);
  return { ...p, huong: p.huong + Math.PI, chieu: -1, s };
};

/** Các điểm đặt dọc một đường (polyline) mỗi `cach` mét, lệch ngang `lech` (dấu đổi so le nếu `soLe`). THUẦN. */
export const datDoc = (diem: Array<[number, number]>, cach: number, lech: number, soLe = false): Array<{ x: number; z: number; huong: number }> => {
  const ra: Array<{ x: number; z: number; huong: number }> = [];
  let du = cach / 2;
  let ben = 1;
  for (let i = 0; i < diem.length - 1; i += 1) {
    const [x0, z0] = diem[i];
    const [x1, z1] = diem[i + 1];
    const L = Math.hypot(x1 - x0, z1 - z0);
    if (L < 1e-6) continue;
    const [tx, tz] = [(x1 - x0) / L, (z1 - z0) / L];
    let s = du;
    for (; s < L; s += cach) {
      ra.push({ x: x0 + tx * s - tz * lech * ben, z: z0 + tz * s + tx * lech * ben, huong: Math.atan2(tz * ben, -tx * ben) });
      if (soLe) ben = -ben;
    }
    du = s - L;
  }
  return ra;
};
