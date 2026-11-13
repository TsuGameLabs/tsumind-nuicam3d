/**
 * ST4 (13/11/2026): MẶT BẰNG - đa giác phủ vật liệu (bãi xe, sân, lối đi, nền...) - phần THUẦN dùng chung studio (xem trước) và trò
 * chơi (ST4g: lưới phủ địa hình + va chạm mặt từ cùng tam giác).
 *
 * Cao độ: không `muc` và không `doc` = BÁM địa hình (lưới chia ô `buoc` m, mỗi đỉnh lấy độ cao thật + `nang`). Có `muc` hoặc `doc` =
 * MẶT PHẲNG: cao độ tại tâm = `muc` (vắng thì trung bình độ cao địa hình ở các đỉnh + `nang`), nghiêng `doc` % xuống theo hướng
 * `huongDoc` (rad: nước chảy theo hướng (cos, sin) trong mặt x / z của thế giới) để thoát nước.
 * Bó vỉa: dải bê tông rộng 0,15 m chạy SÁT MÉP TRONG đa giác, cao `boVia` m trên mặt.
 */
import { catTheoO, dienTichDaGiac, latMatLen, tamGiacHoa, type Diem } from './tam-giac';

export const VAT_LIEU_MB = ['nhua', 'be-tong', 'gach', 'da', 'dat', 'cat', 'soi', 'co-nhan-tao'] as const;
export type VatLieuMb = (typeof VAT_LIEU_MB)[number];
export const NHAN_VL_MB: Record<VatLieuMb, string> = {
  nhua: 'Nhựa đường', 'be-tong': 'Bê tông', gach: 'Gạch lát', da: 'Đá lát', dat: 'Đất nện', cat: 'Cát', soi: 'Sỏi', 'co-nhan-tao': 'Cỏ nhân tạo',
};
/** Màu sRGB (0..1) của từng vật liệu - trò chơi (ST4g) phủ thêm vân thủ tục theo vật liệu, studio dùng màu + nhiễu nhẹ. */
export const MAU_VL_MB: Record<VatLieuMb, readonly [number, number, number]> = {
  nhua: [0.24, 0.245, 0.26], 'be-tong': [0.66, 0.65, 0.62], gach: [0.68, 0.42, 0.32], da: [0.55, 0.54, 0.52],
  dat: [0.52, 0.41, 0.29], cat: [0.84, 0.76, 0.58], soi: [0.6, 0.58, 0.54], 'co-nhan-tao': [0.27, 0.56, 0.24],
};
export const MAU_BO_VIA: readonly [number, number, number] = [0.78, 0.77, 0.74];
/** Độ nhám (0 = bóng, 1 = nhám) cho vật liệu PBR của trò chơi. */
export const NHAM_VL_MB: Record<VatLieuMb, number> = { nhua: 0.92, 'be-tong': 0.88, gach: 0.8, da: 0.7, dat: 1, cat: 1, soi: 0.95, 'co-nhan-tao': 0.85 };

export interface MatBang {
  vong: Diem[];
  vl: VatLieuMb;
  /** Cao độ tuyệt đối tại tâm (m). */
  muc?: number;
  /** Nâng so với địa hình (m) - chống chập hình; mặc định 0,05. */
  nang?: number;
  /** Độ dốc thoát nước (%), 0..10. */
  doc?: number;
  /** Hướng nước chảy (rad, hướng (cos, sin) trong mặt (x, z)). */
  huongDoc?: number;
  /** Chiều cao bó vỉa (m), 0 = không. */
  boVia?: number;
}

export const NANG_MAC_DINH = 0.05;
export const RONG_BO_VIA = 0.15;
export const GIOI_HAN_MB = { nang: [0, 2], doc: [0, 10], boVia: [0, 0.4], muc: [-50, 2000] } as const;

/** Hàm cao độ của MẶT (đã gồm nâng / độ dốc). */
export const hamCaoMat = (mb: MatBang, cao: (x: number, z: number) => number): ((x: number, z: number) => number) => {
  const nang = mb.nang ?? NANG_MAC_DINH;
  const doc = mb.doc ?? 0;
  if (mb.muc === undefined && doc <= 0) return (x, z) => cao(x, z) + nang;
  const n = mb.vong.length;
  const cx = mb.vong.reduce((a, p) => a + p[0], 0) / n;
  const cz = mb.vong.reduce((a, p) => a + p[1], 0) / n;
  const goc = mb.muc ?? mb.vong.reduce((a, p) => a + cao(p[0], p[1]), 0) / n + nang;
  const h = mb.huongDoc ?? 0;
  const dx = Math.cos(h) * (doc / 100); const dz = Math.sin(h) * (doc / 100);
  return (x, z) => goc - ((x - cx) * dx + (z - cz) * dz);
};

const bam = (x: number, z: number): number => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

/** Bước lưới bám địa hình: 2 m, nới ra cho mặt bằng lớn để tối đa ~4000 ô. */
export const buocLuoi = (vong: readonly Diem[]): number => {
  let x0 = Infinity; let x1 = -Infinity; let z0 = Infinity; let z1 = -Infinity;
  for (const [x, z] of vong) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return Math.max(2, Math.sqrt(((x1 - x0) * (z1 - z0)) / 4000));
};

/** Tam giác 2D phủ đa giác: phẳng -> cắt tai một lần; bám địa hình -> cắt theo lưới `buoc` rồi cắt tai từng mảnh. */
export const tamGiacMat = (mb: MatBang): Diem[] => {
  const v = mb.vong;
  const ra: Diem[] = [];
  // Bỏ tam giác suy biến (cạnh trùng biên ô sau khi cắt) - không vẽ, không làm hỏng pháp tuyến / va chạm.
  const them = (p: readonly Diem[]) => {
    const t = tamGiacHoa(p);
    for (let i = 0; i < t.length; i += 3) {
      const a = p[t[i]]; const b = p[t[i + 1]]; const c = p[t[i + 2]];
      if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 1e-6) ra.push(a, b, c);
    }
  };
  if (mb.muc !== undefined || (mb.doc ?? 0) > 0) { them(v); return ra; }
  const b = buocLuoi(v);
  let x0 = Infinity; let x1 = -Infinity; let z0 = Infinity; let z1 = -Infinity;
  for (const [x, z] of v) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (let gx = Math.floor(x0 / b) * b; gx < x1; gx += b) {
    for (let gz = Math.floor(z0 / b) * b; gz < z1; gz += b) {
      const m = catTheoO(v, gx, gz, gx + b, gz + b);
      if (m.length >= 3 && dienTichDaGiac(m) > 1e-4) them(m);
    }
  }
  return ra;
};

/** Tam giác MẶT hướng lên (+y); bó vỉa: mặt trên hướng lên, mặt đứng cần vật liệu hai mặt. */
export interface LuoiMb { vt: number[]; mau: number[]; /** Số tam giác MẶT (không gồm bó vỉa) - va chạm mặt của ST4g dùng `vt` tới `soTgMat * 9`. */ soTgMat: number }

/** Lưới (tam giác rời, x y z) + màu đỉnh sRGB. Tam giác MẶT đứng trước, bó vỉa sau. */
export const luoiMatBang = (mb: MatBang, cao: (x: number, z: number) => number): LuoiMb => {
  const y = hamCaoMat(mb, cao);
  const vt: number[] = []; const mau: number[] = [];
  const [r, g, bl] = MAU_VL_MB[mb.vl];
  const tg = tamGiacMat(mb);
  for (const [x, z] of tg) {
    const k = 0.93 + bam(Math.round(x * 2), Math.round(z * 2)) * 0.12;
    vt.push(x, y(x, z), z); mau.push(r * k, g * k, bl * k);
  }
  const soTgMat = tg.length / 3;
  latMatLen(vt, mau);
  const cv = mb.boVia ?? 0;
  if (cv > 0) {
    const v = mb.vong; const n = v.length;
    // Pháp tuyến hướng VÀO trong theo chiều của đa giác.
    let s = 0; for (let i = 0, j = n - 1; i < n; j = i, i += 1) s += (v[j][0] - v[i][0]) * (v[j][1] + v[i][1]);
    const chieu = s > 0 ? -1 : 1;
    const quad = (a: number[], b: number[], c: number[], d: number[], m: readonly number[]) => {
      for (const q of [a, b, c, a, c, d]) { vt.push(q[0], q[1], q[2]); mau.push(m[0], m[1], m[2]); }
    };
    for (let i = 0; i < n; i += 1) {
      const a = v[i]; const b = v[(i + 1) % n];
      const dx = b[0] - a[0]; const dz = b[1] - a[1]; const l = Math.hypot(dx, dz);
      if (l < 1e-3) continue;
      const nx = (-dz / l) * chieu * RONG_BO_VIA; const nz = (dx / l) * chieu * RONG_BO_VIA;
      const soDoan = Math.max(1, Math.ceil(l / 2));
      for (let k = 0; k < soDoan; k += 1) {
        const t0 = k / soDoan; const t1 = (k + 1) / soDoan;
        const p0: Diem = [a[0] + dx * t0, a[1] + dz * t0]; const p1: Diem = [a[0] + dx * t1, a[1] + dz * t1];
        const q0: Diem = [p0[0] + nx, p0[1] + nz]; const q1: Diem = [p1[0] + nx, p1[1] + nz];
        const top = (p: Diem) => [p[0], y(p[0], p[1]) + cv, p[1]];
        const day = (p: Diem) => [p[0], Math.min(y(p[0], p[1]), cao(p[0], p[1])) - 0.05, p[1]];
        quad(top(p0), top(p1), top(q1), top(q0), MAU_BO_VIA);
        quad(day(p0), day(p1), top(p1), top(p0), MAU_BO_VIA);
        quad(top(q0), top(q1), [q1[0], y(q1[0], q1[1]), q1[1]], [q0[0], y(q0[0], q0[1]), q0[1]], MAU_BO_VIA);
      }
    }
  }
  // Mặt trên bó vỉa hướng lên; mặt đứng hai bên dựng hai mặt (DoubleSide) ở bộ dựng.
  latMatLen(vt, mau, soTgMat);
  return { vt, mau, soTgMat };
};

const so = (x: unknown, a: number, b: number): number | undefined => (typeof x === 'number' && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : undefined);
export const laVatLieuMb = (x: unknown): x is VatLieuMb => typeof x === 'string' && (VAT_LIEU_MB as readonly string[]).includes(x);

/** Chuẩn hóa phần riêng của thao tác `mat-bang` (đọc patch / nhập ngoài). Sai -> null. */
export const chuanHoaMatBang = (t: Record<string, unknown>, vong: Diem[] | null): MatBang | null => {
  if (!vong || vong.length < 3 || vong.length > 400 || !laVatLieuMb(t.vl)) return null;
  const ra: MatBang = { vong, vl: t.vl };
  const muc = so(t.muc, GIOI_HAN_MB.muc[0], GIOI_HAN_MB.muc[1]); if (muc !== undefined) ra.muc = Math.round(muc * 100) / 100;
  const nang = so(t.nang, GIOI_HAN_MB.nang[0], GIOI_HAN_MB.nang[1]); if (nang !== undefined) ra.nang = Math.round(nang * 100) / 100;
  const doc = so(t.doc, GIOI_HAN_MB.doc[0], GIOI_HAN_MB.doc[1]); if (doc) ra.doc = Math.round(doc * 10) / 10;
  const h = so(t.huongDoc, -10, 10); if (h !== undefined && ra.doc) ra.huongDoc = Math.round(h * 1000) / 1000;
  const bv = so(t.boVia, GIOI_HAN_MB.boVia[0], GIOI_HAN_MB.boVia[1]); if (bv) ra.boVia = Math.round(bv * 100) / 100;
  return ra;
};

/**
 * Cao độ MẶT tại (x, z) có tính mặt bằng: điểm nằm trong mặt bằng (cái vẽ SAU thắng) -> cao độ mặt đó; ngoài -> `cao`. Vạch kẻ trên
 * bãi xe dùng hàm này để nằm trên mặt bằng chứ không chìm dưới.
 */
export const caoCoMatBang = (ds: readonly MatBang[], cao: (x: number, z: number) => number): ((x: number, z: number) => number) => {
  if (!ds.length) return cao;
  const ham = ds.map((m) => {
    let x0 = Infinity; let x1 = -Infinity; let z0 = Infinity; let z1 = -Infinity;
    for (const [x, z] of m.vong) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    return { m, y: hamCaoMat(m, cao), x0, x1, z0, z1 };
  }).reverse();
  const trong = (x: number, z: number, v: readonly Diem[]) => {
    let t = false;
    for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
      if ((v[i][1] > z) !== (v[j][1] > z) && x < ((v[j][0] - v[i][0]) * (z - v[i][1])) / (v[j][1] - v[i][1]) + v[i][0]) t = !t;
    }
    return t;
  };
  return (x, z) => {
    for (const h of ham) if (x >= h.x0 && x <= h.x1 && z >= h.z0 && z <= h.z1 && trong(x, z, h.m.vong)) return h.y(x, z);
    return cao(x, z);
  };
};
