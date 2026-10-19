/**
 * MẶT ĐƯỜNG (đợt 2 ngày 13/10/2026, Phase 3) - phần THUẦN: bề rộng theo cấp đường, chỉ mục không gian "điểm này có nằm trên đường
 * không", và độ NÂNG của mặt đường so với mặt đất.
 *
 * GỐC RỄ "bánh xe bị mặt đường cắt ngang": dải đường được vẽ nhô 0,35 m trên địa hình (để không nhấp nháy) trong khi nhân vật và
 * xe của người chơi đứng trên chính địa hình - bánh xe chìm 35 cm vào đường. Xe tự động thì đã được cộng 0,35 m nên không lộ.
 * Sửa: mặt đường chỉ nhô `NANG_DUONG` và bám địa hình ở TỪNG mép; mọi thứ đứng trên đường (người chơi, xe, người tự động) lấy độ
 * cao qua `nang(x, z)` của chỉ mục này - một nguồn, không còn hai con số gõ tay ở hai nơi.
 */
import { matCua, type LoaiMat } from './loai-mat';
export interface DuongRong {
  cap: string; rong: number; ten: string | null; diem: Array<[number, number]>; viaHe?: number; nui?: boolean; /** Đoạn ngoài xã (đợt 4 Phase A6): dựng giản lược. */ ngoaiXa?: boolean;
  /** Từ gói thế giới của studio (đợt 4 Phase D3 / D6): tốc độ tối đa km/h, đường một chiều (chiều = thứ tự `diem`). */
  tocDo?: number; tocMin?: number; motChieu?: boolean;
  /** Đợt 9 Q10 (Z6): mặt đường studio đặt (`loi/loai-mat.ts`). */
  mat?: string;
}

/** Bề rộng mặt đường (mét) theo cấp OpenStreetMap. Đường tỉnh (secondary: ĐT 948, 949, 945) rộng GẤP ĐÔI bản trước (8 -> 16). */
export const RONG_THEO_CAP: Record<string, number> = {
  motorway: 22, 'huong-lo': 8, trunk: 18, primary: 16, secondary: 16, tertiary: 10, unclassified: 6.5, residential: 6, service: 4, track: 3, path: 1.6, footway: 1.6, steps: 1.6,
};
export const moRongDuong = <T extends { cap: string; rong: number }>(ds: T[]): T[] => ds.map((d) => ({ ...d, rong: RONG_THEO_CAP[d.cap] ?? d.rong }));

/** Cấp đường có VỈA HÈ hai bên (đường lớn qua khu dân cư) - đợt 3 ngày 14/10/2026, Phase 3. */
export const CAP_CO_VIA_HE = new Set(['trunk', 'primary', 'secondary', 'tertiary']);
export const TEN_DUONG_LEN_NUI = 'Đường lên Núi Cấm - Chùa Vạn Linh';
/**
 * Chuẩn bị đường cho đợt 3: bề rộng theo cấp, vỉa hè cho đường lớn, và "Đường lên Núi Cấm - Chùa Vạn Linh" (chỉ số `lenNui`, do
 * `tuyenNganNhat` tìm) rộng GẤP ĐÔI, mang tên tuyến, không vỉa hè (đường đèo).
 */
export const chuanBiDuong = <T extends DuongRong>(ds: T[], lenNui: ReadonlySet<number>): T[] => moRongDuong(ds).map((d, i) => (lenNui.has(i)
  ? { ...d, rong: d.rong * 2, ten: d.ten ?? TEN_DUONG_LEN_NUI, nui: true, viaHe: 0 }
  // Đợt 7: vỉa hè studio đặt (kể cả 0 = bỏ hè) thắng mặc định theo cấp.
  : { ...d, viaHe: d.viaHe ?? (CAP_CO_VIA_HE.has(d.cap) && !d.ngoaiXa ? 2.5 : 0) }));

/**
 * Đợt 7: MẶT CẮT HIỆU LỰC của một đường (giá trị studio đặt, thiếu thì mặc định như trò chơi dựng): vỉa hè mỗi bên, rãnh, độ sâu
 * rãnh, khoảng cách miệng cống (24 m = `CACH_CONG` của `hinh-duong.ts`). Studio hiện + "lấy theo đường đang nối". THUẦN.
 */
export const matCatCua = (d: { cap: string; viaHe?: number; ranh?: number; sauRanh?: number; cachCong?: number; ngoaiXa?: boolean }): { viaHe: number; ranh: number; sauRanh: number; cachCong: number } => {
  const viaHe = d.viaHe ?? (CAP_CO_VIA_HE.has(d.cap) && !d.ngoaiXa ? 2.5 : 0);
  return { viaHe, ranh: d.ranh ?? (viaHe > 0 ? 0.4 : 0), sauRanh: d.sauRanh ?? 0.01, cachCong: d.cachCong ?? 24 };
};

/** Mặt đường nhô trên mặt đất ngần này (mét). */
export const NANG_DUONG = 0.15;
/** Ra khỏi mép đường thì độ nâng giảm dần về 0 trong quãng này (không giật cục khi bước lên / xuống đường). */
const VAT_MEP = 0.7;

export interface DuongGan { kc: number; rong: number; /** Bề rộng cả vỉa hè. */ ngoai: number; cap: string; ten: string | null; /** Điểm gần nhất trên tim đường. */ x: number; z: number; /** Hướng đoạn đường (đơn vị). */ fx: number; fz: number; tocDo?: number; tocMin?: number; motChieu?: boolean; /** Loại mặt đường thật (đợt 9 Q10). */ mat?: LoaiMat }
export interface ChiMucDuong {
  /** Đường gần nhất có tim cách (x, z) không quá `tam` mét (mặc định 40), ưu tiên điểm nằm TRONG mặt đường. */
  gan: (x: number, z: number, tam?: number) => DuongGan | null;
  /** Điểm nằm trong mặt đường nới thêm `le` mét. */
  tren: (x: number, z: number, le?: number) => boolean;
  /** Điểm nằm trong LÒNG đường (không tính vỉa hè) của BẤT KỲ đường nào - đợt 4 Phase D6 (giao lộ không bị tính là leo hè). */
  trongLong: (x: number, z: number) => boolean;
  /** Độ nâng của mặt đi tại điểm: `NANG_DUONG` trên đường, giảm dần về 0 ngoài mép. */
  nang: (x: number, z: number) => number;
}

const O = 48;
export const taoChiMucDuong = (ds: readonly DuongRong[]): ChiMucDuong => {
  interface Doan { ax: number; az: number; bx: number; bz: number; rong: number; ngoai: number; cap: string; ten: string | null; tocDo?: number; tocMin?: number; motChieu?: boolean; mat: LoaiMat }
  const luoi = new Map<number, Doan[]>();
  const khoa = (cx: number, cz: number) => (cx + 32768) * 65536 + (cz + 32768);
  let rongMax = 0;
  for (const d of ds) {
    // Chỉ mục tính cả VỈA HÈ (nhà, cây không được mọc trên hè); `gan().rong` vẫn trả bề rộng LÒNG ĐƯỜNG cho xe.
    rongMax = Math.max(rongMax, d.rong + 2 * (d.viaHe ?? 0));
    for (let i = 1; i < d.diem.length; i += 1) {
      const dn: Doan = { ax: d.diem[i - 1][0], az: d.diem[i - 1][1], bx: d.diem[i][0], bz: d.diem[i][1], rong: d.rong, ngoai: d.rong + 2 * (d.viaHe ?? 0), cap: d.cap, ten: d.ten, tocDo: d.tocDo, tocMin: d.tocMin, motChieu: d.motChieu, mat: matCua(d) };
      const c0 = Math.floor(Math.min(dn.ax, dn.bx) / O); const c1 = Math.floor(Math.max(dn.ax, dn.bx) / O);
      const r0 = Math.floor(Math.min(dn.az, dn.bz) / O); const r1 = Math.floor(Math.max(dn.az, dn.bz) / O);
      for (let c = c0; c <= c1; c += 1) for (let r = r0; r <= r1; r += 1) { const k = khoa(c, r); (luoi.get(k) ?? luoi.set(k, []).get(k)!).push(dn); }
    }
  }
  const gan = (x: number, z: number, tam = 40): DuongGan | null => {
    let tot: DuongGan | null = null;
    let diem = Infinity;
    const n = Math.ceil(tam / O);
    const cx = Math.floor(x / O); const cz = Math.floor(z / O);
    for (let c = cx - n; c <= cx + n; c += 1) {
      for (let r = cz - n; r <= cz + n; r += 1) {
        const o = luoi.get(khoa(c, r));
        if (!o) continue;
        for (const dn of o) {
          const dx = dn.bx - dn.ax; const dz = dn.bz - dn.az;
          const dai2 = dx * dx + dz * dz;
          const t = dai2 > 0 ? Math.max(0, Math.min(1, ((x - dn.ax) * dx + (z - dn.az) * dz) / dai2)) : 0;
          const px = dn.ax + dx * t; const pz = dn.az + dz * t;
          const kc = Math.hypot(px - x, pz - z);
          if (kc > tam) continue;
          // Xếp hạng theo khoảng cách tới MÉP (âm = đang ở trong mặt đường): đứng trên đường lớn sát một hẻm thì vẫn là đường lớn.
          const d2 = kc - dn.ngoai / 2;
          if (d2 < diem) { diem = d2; const dai = Math.sqrt(dai2) || 1; tot = { kc, rong: dn.rong, ngoai: dn.ngoai, cap: dn.cap, ten: dn.ten, x: px, z: pz, fx: dx / dai, fz: dz / dai, ...(dn.tocDo ? { tocDo: dn.tocDo } : {}), ...(dn.tocMin ? { tocMin: dn.tocMin } : {}), mat: dn.mat, ...(dn.motChieu ? { motChieu: true } : {}) }; }
        }
      }
    }
    return tot;
  };
  const tamTim = () => rongMax / 2 + 2;
  return {
    gan,
    tren: (x, z, le = 0) => { const g = gan(x, z, tamTim() + le); return g !== null && g.kc <= g.ngoai / 2 + le; },
    trongLong: (x, z) => {
      const cx = Math.floor(x / O); const cz = Math.floor(z / O);
      for (let c = cx - 1; c <= cx + 1; c += 1) for (let r = cz - 1; r <= cz + 1; r += 1) for (const dn of luoi.get(khoa(c, r)) ?? []) {
        const dx = dn.bx - dn.ax; const dz = dn.bz - dn.az; const dai2 = dx * dx + dz * dz;
        const t = dai2 > 0 ? Math.max(0, Math.min(1, ((x - dn.ax) * dx + (z - dn.az) * dz) / dai2)) : 0;
        if (Math.hypot(dn.ax + dx * t - x, dn.az + dz * t - z) <= dn.rong / 2) return true;
      }
      return false;
    },
    nang: (x, z) => {
      const g = gan(x, z, tamTim());
      if (!g) return 0;
      return NANG_DUONG * Math.max(0, Math.min(1, (g.ngoai / 2 + VAT_MEP - g.kc) / VAT_MEP));
    },
  };
};

/**
 * Các điểm của MỘT mặt cắt ngang đường tại tim (x, z), pháp tuyến đơn vị (nx, nz): số cột theo bề rộng (đường rộng cần nhiều điểm
 * hơn để mép bám sườn dốc). Trả độ lệch so với tim (mét), từ mép trái sang mép phải.
 */
export const cotMatCat = (rong: number): number[] => {
  const so = rong >= 14 ? 5 : rong >= 7 ? 3 : 2;
  return Array.from({ length: so }, (_, i) => -rong / 2 + (rong * i) / (so - 1));
};

/**
 * MẶT ĐI CHÍNH XÁC: tra độ cao của chính LƯỚI TAM GIÁC mặt đường tại (x, z). Dải đường không phải lúc nào cũng cách địa hình đúng
 * `NANG_DUONG` (chỗ mặt đất gồ lên giữa hai mặt cắt thì dải được nâng thêm cho khỏi bị đất đâm xuyên), nên bánh xe muốn chạm đúng
 * mặt đường phải hỏi chính lưới đã vẽ. Băm tam giác theo ô `o` mét; trả `null` khi điểm không nằm trên tam giác nào.
 * `vt` = tọa độ đỉnh xếp liền (x, y, z) x 3 đỉnh x số tam giác.
 */
export const taoMatDi = (vt: ArrayLike<number>, o = 8): ((x: number, z: number) => number | null) => {
  const luoi = new Map<number, number[]>();
  const khoa = (cx: number, cz: number) => (cx + 32768) * 65536 + (cz + 32768);
  for (let i = 0; i + 8 < vt.length; i += 9) {
    const c0 = Math.floor(Math.min(vt[i], vt[i + 3], vt[i + 6]) / o); const c1 = Math.floor(Math.max(vt[i], vt[i + 3], vt[i + 6]) / o);
    const r0 = Math.floor(Math.min(vt[i + 2], vt[i + 5], vt[i + 8]) / o); const r1 = Math.floor(Math.max(vt[i + 2], vt[i + 5], vt[i + 8]) / o);
    for (let c = c0; c <= c1; c += 1) for (let r = r0; r <= r1; r += 1) { const k = khoa(c, r); (luoi.get(k) ?? luoi.set(k, []).get(k)!).push(i); }
  }
  return (x, z) => {
    const ds = luoi.get(khoa(Math.floor(x / o), Math.floor(z / o)));
    if (!ds) return null;
    let cao: number | null = null;
    for (const i of ds) {
      const [ax, az, bx, bz, cx, cz] = [vt[i], vt[i + 2], vt[i + 3], vt[i + 5], vt[i + 6], vt[i + 8]];
      const dinh = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(dinh) < 1e-9) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / dinh;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / dinh;
      const w = 1 - u - v;
      if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
      const y = u * vt[i + 1] + v * vt[i + 4] + w * vt[i + 7];
      if (cao === null || y > cao) cao = y;
    }
    return cao;
  };
};
