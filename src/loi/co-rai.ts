/**
 * ST5 (13/11/2026): CỌ "RẢI THẢM CỎ" - phần THUẦN dùng chung studio và trò chơi (ST5g).
 *
 * Nét cọ `diem` + bán kính + mật độ (bụi / m²). Vị trí sinh TẤT ĐỊNH trên LƯỚI THẾ GIỚI (ô cạnh 1 / sqrt(mật độ), lệch ngẫu nhiên
 * băm theo ô) - hai nét chồng nhau cùng mật độ ra ĐÚNG cùng điểm và bị gộp, nên tô lại chỗ cũ không dày thêm. Bám mặt đất (trò chơi /
 * studio lấy độ cao lúc dựng). NÉ chân mô hình / nhà / đường / mặt bằng / nền móng qua `camTai(x, z)` - cùng hợp đồng ô cấm của
 * `tim-duong.ts` (`TimDuong.buoc(camTai)`): trò chơi truyền hàm dò vật lý, studio dựng bằng `taoCamTai` bên dưới.
 * Dựng: gộp theo ô `khoaO` (256 m) -> một InstancedMesh mỗi ô mỗi dạng cỏ.
 */

type Diem = [number, number];

export const KIEU_CO = ['co', 'co-hoa', 'co-cao'] as const;
export type KieuCo = (typeof KIEU_CO)[number];
export const NHAN_KIEU_CO: Record<KieuCo, string> = { co: 'Cỏ thấp', 'co-hoa': 'Cỏ lẫn hoa dại', 'co-cao': 'Cỏ cao (lau, sậy)' };
/** Màu sRGB thân cỏ + hoa (dạng `co-hoa`: ~1/5 bụi là hoa). */
export const MAU_CO: Record<KieuCo, readonly [number, number, number]> = { co: [0.36, 0.52, 0.25], 'co-hoa': [0.4, 0.56, 0.27], 'co-cao': [0.55, 0.58, 0.33] };
export const MAU_HOA: ReadonlyArray<readonly [number, number, number]> = [[0.95, 0.85, 0.3], [0.93, 0.93, 0.95], [0.85, 0.45, 0.65]];
/** Chiều cao gốc (m) - nhân với `tiLe`. */
export const CAO_CO: Record<KieuCo, number> = { co: 0.35, 'co-hoa': 0.4, 'co-cao': 1.3 };

export interface CoRai { diem: Diem[]; banKinh: number; matDo: number; kieu?: KieuCo }
export interface BuiCo { x: number; z: number; tiLe: number; xoay: number; hoa: number }

export const GIOI_HAN_CO = { banKinh: [0.5, 30], matDo: [0.1, 6], diem: 500 } as const;
/** Trần số bụi mỗi nét (studio + trò chơi). */
export const TOI_DA_CO = 40000;

const bam = (a: number, b: number, c: number): number => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const kcNet = (d: readonly Diem[], x: number, z: number): number => {
  if (d.length === 1) return Math.hypot(x - d[0][0], z - d[0][1]);
  let m = Infinity;
  for (let i = 1; i < d.length; i += 1) {
    const a = d[i - 1]; const b = d[i]; const dx = b[0] - a[0]; const dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return m;
};

/** Cạnh ô lưới thế giới của mật độ `matDo` (bụi / m²). */
export const canhO = (matDo: number): number => 1 / Math.sqrt(matDo);

/** Bụi cỏ của MỘT nét cọ. `doc` (độ, tùy chọn): bỏ chỗ dốc > 45 độ. THUẦN, tất định. */
export const sinhCoRai = (t: CoRai, camTai: (x: number, z: number) => boolean, doc?: (x: number, z: number) => number): BuiCo[] => {
  const ra: BuiCo[] = [];
  if (!t.diem.length || !(t.matDo > 0)) return ra;
  const o = canhO(t.matDo); const r = t.banKinh;
  let x0 = Infinity; let x1 = -Infinity; let z0 = Infinity; let z1 = -Infinity;
  for (const [x, z] of t.diem) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); }
  const kieu = t.kieu ?? 'co';
  for (let i = Math.floor(x0 / o); i <= Math.ceil(x1 / o) && ra.length < TOI_DA_CO; i += 1) {
    for (let j = Math.floor(z0 / o); j <= Math.ceil(z1 / o) && ra.length < TOI_DA_CO; j += 1) {
      const x = (i + bam(i, j, 1)) * o; const z = (j + bam(i, j, 2)) * o;
      const kc = kcNet(t.diem, x, z);
      // Mép cọ thưa dần (20 % ngoài cùng) - thảm không có viền cắt cứng.
      if (kc > r || (kc > r * 0.8 && bam(i, j, 3) < (kc - r * 0.8) / (r * 0.2))) continue;
      if (camTai(x, z) || (doc && doc(x, z) > 45)) continue;
      const h = bam(i, j, 5);
      ra.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, tiLe: 0.7 + bam(i, j, 4) * 0.6, xoay: h * Math.PI * 2, hoa: kieu === 'co-hoa' && bam(i, j, 6) < 0.2 ? 1 + Math.floor(bam(i, j, 7) * MAU_HOA.length) : 0 });
    }
  }
  return ra;
};

/**
 * Gộp mọi nét theo ô `khoa` và theo dạng cỏ; điểm trùng (cùng tọa độ, cùng dạng - do hai nét chồng) chỉ giữ một.
 * Kết quả: khóa `<ô>|<dạng>` -> danh sách bụi (một InstancedMesh mỗi khóa).
 */
export const gopCoTheoO = (ds: readonly CoRai[], camTai: (x: number, z: number) => boolean, khoa: (x: number, z: number) => string, doc?: (x: number, z: number) => number): Map<string, BuiCo[]> => {
  const ra = new Map<string, BuiCo[]>();
  const da = new Set<string>();
  for (const t of ds) {
    const kieu = t.kieu ?? 'co';
    for (const b of sinhCoRai(t, camTai, doc)) {
      const k = `${b.x}|${b.z}|${kieu}`;
      if (da.has(k)) continue;
      da.add(k);
      const o = `${khoa(b.x, b.z)}|${kieu}`;
      (ra.get(o) ?? ra.set(o, []).get(o)!).push(b);
    }
  }
  return ra;
};

/** Vật cản cho cọ cỏ ở studio: tuyến (đường, rộng), đa giác (nhà, mặt bằng, nền móng), tròn (chân mô hình). */
export interface VatCanCo { tuyen?: Array<{ diem: readonly Diem[]; rong: number }>; daGiac?: Array<readonly Diem[]>; tron?: Array<{ x: number; z: number; r: number }> }

/**
 * Hàm ô cấm `(x, z) => boolean` từ danh sách vật cản - băm không gian theo ô 16 m (mỗi điểm chỉ thử vật cản chạm ô của nó).
 * Cùng hợp đồng `camTai` của `tim-duong.ts`.
 */
export const taoCamTai = (v: VatCanCo, o = 16): ((x: number, z: number) => boolean) => {
  type Muc = { k: 0; d: readonly Diem[]; r: number } | { k: 1; d: readonly Diem[] } | { k: 2; x: number; z: number; r: number };
  const luoi = new Map<string, Muc[]>();
  const ghi = (m: Muc, x0: number, z0: number, x1: number, z1: number) => {
    for (let i = Math.floor(x0 / o); i <= Math.floor(x1 / o); i += 1) for (let j = Math.floor(z0 / o); j <= Math.floor(z1 / o); j += 1) { const k = `${i}|${j}`; (luoi.get(k) ?? luoi.set(k, []).get(k)!).push(m); }
  };
  const bao = (d: readonly Diem[], r: number) => {
    let x0 = Infinity; let x1 = -Infinity; let z0 = Infinity; let z1 = -Infinity;
    for (const [x, z] of d) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    return [x0 - r, z0 - r, x1 + r, z1 + r] as const;
  };
  for (const t of v.tuyen ?? []) {
    // Tuyến dài: ghi theo từng đoạn để không phủ cả hộp bao.
    for (let i = 1; i < t.diem.length; i += 1) { const d = [t.diem[i - 1], t.diem[i]]; ghi({ k: 0, d, r: t.rong / 2 }, ...bao(d, t.rong / 2)); }
  }
  for (const d of v.daGiac ?? []) if (d.length >= 3) ghi({ k: 1, d }, ...bao(d, 0));
  for (const c of v.tron ?? []) ghi({ k: 2, x: c.x, z: c.z, r: c.r }, c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r);
  const trong = (x: number, z: number, d: readonly Diem[]) => {
    let t = false;
    for (let i = 0, j = d.length - 1; i < d.length; j = i, i += 1) if ((d[i][1] > z) !== (d[j][1] > z) && x < ((d[j][0] - d[i][0]) * (z - d[i][1])) / (d[j][1] - d[i][1]) + d[i][0]) t = !t;
    return t;
  };
  return (x, z) => {
    for (const m of luoi.get(`${Math.floor(x / o)}|${Math.floor(z / o)}`) ?? []) {
      if (m.k === 0 ? kcNet(m.d, x, z) <= m.r : m.k === 1 ? trong(x, z, m.d) : Math.hypot(x - m.x, z - m.z) <= m.r) return true;
    }
    return false;
  };
};

const so = (x: unknown, [a, b]: readonly [number, number]): number | undefined => (typeof x === 'number' && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : undefined);
export const laKieuCo = (x: unknown): x is KieuCo => typeof x === 'string' && (KIEU_CO as readonly string[]).includes(x);

/** Chuẩn hóa phần riêng của thao tác `co-rai`. */
export const chuanHoaCoRai = (t: Record<string, unknown>, diem: Diem[] | null): CoRai | null => {
  if (!diem || diem.length < 1 || diem.length > GIOI_HAN_CO.diem) return null;
  const banKinh = so(t.banKinh, GIOI_HAN_CO.banKinh); const matDo = so(t.matDo, GIOI_HAN_CO.matDo);
  if (banKinh === undefined || matDo === undefined) return null;
  const ra: CoRai = { diem, banKinh: Math.round(banKinh * 10) / 10, matDo: Math.round(matDo * 100) / 100 };
  if (laKieuCo(t.kieu) && t.kieu !== 'co') ra.kieu = t.kieu;
  return ra;
};
