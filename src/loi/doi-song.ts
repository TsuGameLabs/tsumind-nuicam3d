/**
 * ĐỜI SỐNG CỦA NGƯỜI TỰ ĐỘNG (đợt 3 ngày 14/10/2026, Phase 10) - phần THUẦN, chạy SAU `buocNguoi` của `dam-dong.ts` mỗi nhịp:
 *  1. CHỖ ĐI: người tự động chỉ đi ở chỗ dành cho người đi bộ (vỉa hè, sân, công viên, lề đất) - không xuống lòng đường, không vào
 *     nước, không xuyên nhà. Bước kế tiếp rơi vào chỗ cấm thì LÁI NÉ: thử lệch +-35, +-70, +-110 độ, chọn hướng gần nhất còn đi được;
 *     hết đường thì quay lại (`laiNe`).
 *  2. KHÔNG XUYÊN NHAU: hai người gần hơn `CACH_TOI_THIEU` bị đẩy ra hai phía (`tachNhau`); người chơi cũng là một vật cản.
 *  3. TỤ HỌP: ba người trở lên đứng gần nhau thì đứng thành vòng quay mặt vào giữa, luân phiên KỂ CHUYỆN / CƯỜI LỚN / BẤT NGỜ
 *     (`tuHop`).
 *  4. GỌI NHAU TỪ XA: hai người cách 7-16 m, cả hai rảnh: một người VẪY XA gọi, rồi cả hai rảo bước về phía nhau; gặp thì trò chuyện
 *     (`goiNhau`).
 */
import type { NguoiTuDong } from './dam-dong';

/** Cử chỉ trò chuyện mới (tên = hoạt ảnh trong tệp nhân vật) và thời lượng (giây). */
export const CU_CHI_TRO_CHUYEN = { 'ke-chuyen': 3, 'bat-ngo': 1.5, 'cuoi-lon': 2, 'vay-xa': 2 } as const;
export type CuChiTroChuyen = keyof typeof CU_CHI_TRO_CHUYEN;

export const CACH_TOI_THIEU = 0.75;
export const TAM_TU_HOP = 2.6;
export const TAM_GOI: [number, number] = [7, 16];
const LECH = [0, 0.61, -0.61, 1.22, -1.22, 1.92, -1.92];

/**
 * Lái né: hướng đi (rad, theo (sin, cos) = (x, z)) thay cho `huong` sao cho điểm cách `buoc` mét phía trước còn đi được. Trả
 * `null` khi mọi hướng thử đều cấm (quay đầu). THUẦN.
 */
/** `diDuoc(x, z, tuX, tuZ)`: điểm tới + điểm XUẤT PHÁT (đợt 5 P4 - nơi gọi dò tường bằng tia từ chỗ đứng tới chỗ bước). */
export type DiDuoc = (x: number, z: number, tuX?: number, tuZ?: number) => boolean;
export const laiNe = (x: number, z: number, huong: number, buoc: number, diDuoc: DiDuoc): number | null => {
  for (const d of LECH) {
    const h = huong + d;
    if (diDuoc(x + Math.sin(h) * buoc, z + Math.cos(h) * buoc, x, z)) return h;
  }
  return null;
};

/** Đẩy các cặp người gần hơn `CACH_TOI_THIEU` ra hai phía (mỗi người nửa phần chồng). Vật cản cố định (người chơi) chỉ đẩy người. */
/**
 * Đợt 5 P4: `diDuoc` (tuỳ chọn) - phép đẩy KHÔNG được đưa người vào chỗ cấm (trong nhà, xuyên tường, xuống nước). Bản cũ đẩy mù: người
 * đứng sát tường bị người khác / người chơi ép xuyên qua tường bê tông.
 */
export const tachNhau = (ds: Array<{ x: number; z: number }>, coDinh: Array<{ x: number; z: number; r: number }> = [], diDuoc?: DiDuoc): number => {
  const day = (a: { x: number; z: number }, x: number, z: number) => { if (!diDuoc || diDuoc(x, z, a.x, a.z)) { a.x = x; a.z = z; } };
  let so = 0;
  for (let i = 0; i < ds.length; i += 1) {
    for (let k = i + 1; k < ds.length; k += 1) {
      const [a, b] = [ds[i], ds[k]];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d >= CACH_TOI_THIEU) continue;
      const [ux, uz] = d > 1e-6 ? [dx / d, dz / d] : [1, 0];
      const nua = (CACH_TOI_THIEU - d) / 2;
      day(a, a.x - ux * nua, a.z - uz * nua); day(b, b.x + ux * nua, b.z + uz * nua);
      so += 1;
    }
    for (const c of coDinh) {
      const a = ds[i];
      const dx = a.x - c.x;
      const dz = a.z - c.z;
      const d = Math.hypot(dx, dz);
      const r = c.r + CACH_TOI_THIEU / 2;
      if (d >= r) continue;
      const [ux, uz] = d > 1e-6 ? [dx / d, dz / d] : [1, 0];
      day(a, c.x + ux * r, c.z + uz * r);
      so += 1;
    }
  }
  return so;
};

export interface NguoiDoiSong extends NguoiTuDong {
  /** Đang rảo bước tới người này (chỉ số) - gọi nhau từ xa. */
  toiGap?: number;
  /** Đang tụ họp quanh tâm này. */
  vong?: { x: number; z: number };
}

const ranh = (n: NguoiDoiSong) => n.nghi === 0 && (n.trangThai === 'di' || n.trangThai === 'dung') && n.toiGap === undefined && !n.vong;

/**
 * Tụ họp: tìm cụm >= 3 người rảnh trong bán kính `TAM_TU_HOP`; cả cụm quay mặt vào tâm, mỗi người một cử chỉ trò chuyện (lệch pha),
 * thời lượng 6-10 giây. Trả số cụm vừa bắt đầu. THUẦN (trừ `ngauNhien`).
 */
export const tuHop = (ds: NguoiDoiSong[], ngauNhien: () => number): number => {
  let so = 0;
  for (let i = 0; i < ds.length; i += 1) {
    if (!ranh(ds[i])) continue;
    const cum = ds.filter((n) => ranh(n) && Math.hypot(n.x - ds[i].x, n.z - ds[i].z) < TAM_TU_HOP);
    if (cum.length < 3) continue;
    const tam = { x: cum.reduce((t, n) => t + n.x, 0) / cum.length, z: cum.reduce((t, n) => t + n.z, 0) / cum.length };
    const dai = 6 + ngauNhien() * 4;
    cum.forEach((n, k) => {
      const cc: CuChiTroChuyen[] = ['ke-chuyen', 'cuoi-lon', 'ke-chuyen', 'bat-ngo'];
      n.trangThai = cc[(k + Math.floor(ngauNhien() * 4)) % cc.length] as never;
      n.con = dai;
      n.huong = Math.atan2(tam.x - n.x, tam.z - n.z);
      n.vong = tam;
      n.nghi = 25;
    });
    so += 1;
  }
  // Hết giờ tụ họp: thôi đánh dấu vòng.
  for (const n of ds) if (n.vong && n.con <= 0) n.vong = undefined;
  return so;
};

/**
 * Gọi nhau từ xa: với xác suất `xs` mỗi nhịp, một cặp rảnh cách 7-16 m bắt đầu: A VẪY XA (2 giây) rồi cả hai rảo bước tới nhau
 * (`toiGap`); `buocGoiNhau` lo phần rảo bước + gặp. Trả số cặp vừa bắt đầu.
 */
export const goiNhau = (ds: NguoiDoiSong[], ngauNhien: () => number, xs = 0.02): number => {
  if (ngauNhien() > xs) return 0;
  for (let i = 0; i < ds.length; i += 1) {
    if (!ranh(ds[i])) continue;
    for (let k = 0; k < ds.length; k += 1) {
      if (k === i || !ranh(ds[k])) continue;
      const d = Math.hypot(ds[k].x - ds[i].x, ds[k].z - ds[i].z);
      if (d < TAM_GOI[0] || d > TAM_GOI[1]) continue;
      const [a, b] = [ds[i], ds[k]];
      a.trangThai = 'vay-xa' as never; a.con = CU_CHI_TRO_CHUYEN['vay-xa']; a.huong = Math.atan2(b.x - a.x, b.z - a.z); a.toiGap = k; a.nghi = 30;
      b.trangThai = 'dung'; b.con = 1.2; b.huong = Math.atan2(a.x - b.x, a.z - b.z); b.toiGap = i; b.nghi = 30;
      return 1;
    }
  }
  return 0;
};

/** Một nhịp của cặp đang tìm nhau: rảo bước (`voi`) về phía người kia; gặp (< 1,6 m) thì một kể chuyện, một cười / bất ngờ. */
export const buocGoiNhau = (ds: NguoiDoiSong[], dt: number, ngauNhien: () => number, diDuoc: DiDuoc): void => {
  for (const n of ds) {
    if (n.toiGap === undefined) continue;
    const m = ds[n.toiGap];
    if (!m || m.toiGap === undefined) { n.toiGap = undefined; continue; }
    const d = Math.hypot(m.x - n.x, m.z - n.z);
    if (d < 1.6) {
      n.toiGap = undefined; m.toiGap = undefined;
      n.trangThai = 'ke-chuyen' as never; n.con = 5; n.huong = Math.atan2(m.x - n.x, m.z - n.z);
      m.trangThai = (ngauNhien() < 0.5 ? 'cuoi-lon' : 'bat-ngo') as never; m.con = 5; m.huong = Math.atan2(n.x - m.x, n.z - m.z);
      continue;
    }
    if ((n.trangThai as string) === 'vay-xa' && n.con > 0) continue;
    n.trangThai = 'voi';
    n.con = 1;
    const h = laiNe(n.x, n.z, Math.atan2(m.x - n.x, m.z - n.z), 0.6, diDuoc);
    if (h === null) { n.toiGap = undefined; continue; }
    n.huong = h;
    n.x += Math.sin(h) * 2.6 * dt;
    n.z += Math.cos(h) * 2.6 * dt;
  }
};
