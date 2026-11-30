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
/**
 * CT1: khoảng cách từ SÀN cabin lên trục cáp - HỢP ĐỒNG với mô hình `cap-treo-cabin` của CT1m (mốc rỗng `kep`, xem
 * `docs/tham-khao/CAP_TREO.md` mục 5; vitest `ct1m-cap-treo` canh lại số này trên tệp `.glb`). Treo cabin = điểm trên cáp trừ đi
 * `CAO_KEP` theo trục đứng; sàn ga (`san-len`) nằm đúng cao độ đó nên khách bước NGANG vào cabin.
 */
export const CAO_KEP = 3.9;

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

// ------------------------------------------------------------------------------------------------ CT1: chuyến đi của khách
/** Ga THẤP hơn = ga chân núi (Ga Lâm Viên); ga còn lại là ga trên núi (Ga Ông Bướm). Chỉ số trong danh sách ga. THUẦN. */
export const gaChanNui = (ga: readonly DiemTua[]): number => {
  let tot = 0;
  for (let i = 1; i < ga.length; i += 1) if (ga[i].y < ga[tot].y) tot = i;
  return tot;
};

/**
 * Cabin để khách lên ở ga đầu tuyến (`tuDau`) hoặc ga cuối tuyến: cabin ĐÚNG CHIỀU rời ga đó GẦN ĐÂY NHẤT (quãng đã đi nhỏ nhất)
 * - khách được đi gần hết tuyến thay vì lên một cabin sắp tới ga đích rồi bị cho xuống ngay. `null` = không cabin nào đúng chiều.
 * THUẦN (nơi gọi truyền sẵn vị trí 18 cabin của thời điểm hiện tại).
 */
export const chonCabinRoiGa = (ds: ReadonlyArray<{ chieu: 1 | -1; s: number }>, tuDau: boolean, tong: number): number | null => {
  let tot: number | null = null;
  let it = Infinity;
  for (let k = 0; k < ds.length; k += 1) {
    const c = ds[k];
    if (c.chieu !== (tuDau ? 1 : -1)) continue;
    const daDi = tuDau ? c.s : tong - c.s;
    if (daDi < it) { it = daDi; tot = k; }
  }
  return tot;
};

/** Tiến độ chuyến: `phan` 0..1 của quãng đã đi và số GIÂY còn lại tới ga đích (theo `TOC_CABIN`). THUẦN. */
export const tienDoCap = (s: number, tong: number, chieu: 1 | -1): { phan: number; giay: number } => {
  const L = Math.max(1, tong);
  const daDi = Math.min(L, Math.max(0, chieu === 1 ? s : L - s));
  return { phan: daDi / L, giay: Math.max(0, (L - daDi) / TOC_CABIN) };
};

/** 'còn 7 phút 20 giây' - thời gian còn lại trên thanh tiến độ. THUẦN. */
export const chuConLai = (giay: number): string => {
  const g = Math.max(0, Math.round(giay));
  const p = Math.floor(g / 60);
  return p > 0 ? `${p} phút ${g % 60} giây` : `${g} giây`;
};
