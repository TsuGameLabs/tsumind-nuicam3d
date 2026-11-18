/**
 * ST4g (18/11/2026): VẬT LIỆU MẶT BẰNG THỦ TỤC của TRÒ CHƠI - phần THUẦN (không three.js / DOM).
 *
 * ST4 đã có hình học mặt bằng (`mat-bang.ts`) và vạch kẻ (`vach-ke-mat.ts`); studio chỉ tô MÀU PHẲNG + nhiễu nhẹ để xem trước. Trò
 * chơi cần mặt đường có vân: NHỰA CÓ VÁ (miếng vá sẫm, mép vá sờn vụn), VỆT BÁNH (hai dải bánh xe miết bóng dọc hướng chính của
 * mặt bằng) và MÉP MÒN (viền mặt bằng bị xe cày lên, lẫn bụi đất).
 *
 * Ba thứ nằm ở ba chỗ khác nhau, tất định hoàn toàn:
 *   - vân + vá + vệt bánh + mạch gạch: ẢNH LẶP LIỀN `CO_VAN` x `CO_VAN` điểm, sinh bằng nhiễu giá trị chu kỳ (`vanMatBang`). Ảnh là
 *     bản ĐIỀU BIẾN quanh `NEN_VAN` (không phải màu thật) - bộ dựng nhân với màu đỉnh của `luoiMatBang` rồi bù `BU_VAN`.
 *   - hướng lặp: `huongVanMb` lấy cạnh DÀI NHẤT của đa giác (bãi xe / sân luôn kẻ theo cạnh dài) -> `uvMatBang` quay uv theo đó nên
 *     vệt bánh chạy đúng chiều xe vào.
 *   - mép mòn: theo ĐỈNH (`monMepMb`) vì chỉ hình học biết đâu là viền. Mặt BÁM ĐỊA HÌNH được `tamGiacMat` chia ô <= 2 m nên có đỉnh
 *     trong dải mòn; mặt PHẲNG (`muc` / `doc`) chỉ có đỉnh ở biên - làm mòn sẽ phủ cả mặt, nên bỏ qua (`monDuoc`).
 */
import { MAU_VL_MB, type MatBang, type VatLieuMb } from './mat-bang';
import type { Diem } from './tam-giac';

/** Cạnh ảnh vân (điểm). 128 x 128 RGBA = 64 kB mỗi vật liệu, chỉ sinh vật liệu có dùng. */
export const CO_VAN = 128;
/** Mức nền của ảnh điều biến: chỗ nào cũng quanh mức này, cho phép vân SÁNG hơn nền (bụi, mạch vữa). */
export const NEN_VAN = 0.85;
/** Bù lại mức nền vào màu đỉnh (kẹp <= 1 ở bộ dựng). */
export const BU_VAN = 1 / NEN_VAN;
/** Số mét thế giới cho MỘT lần lặp ảnh - vệt bánh của nhựa cách nhau ~1,5 m thì ô lặp 8 m là vừa. */
export const MET_VAN: Record<VatLieuMb, number> = {
  nhua: 8, 'be-tong': 8, gach: 4, da: 5, dat: 6, cat: 4, soi: 3, 'co-nhan-tao': 2.5,
};

/** Bề rộng dải mép mòn (m). */
export const DAI_MON = 1.2;
/** Mức pha bụi ở sát mép từng vật liệu (0 = không mòn: đất / cát vốn đã là đất). */
export const MON_VL: Record<VatLieuMb, number> = {
  nhua: 0.5, 'be-tong': 0.38, gach: 0.34, da: 0.28, dat: 0, cat: 0, soi: 0.14, 'co-nhan-tao': 0.22,
};
/** Màu bụi đất ở mép (sRGB 0..1). */
export const MAU_MON: readonly [number, number, number] = [0.48, 0.42, 0.33];

// ---- nhiễu giá trị LẶP LIỀN -------------------------------------------------------------------------------------------------

const bam3 = (i: number, j: number, k: number): number => {
  let v = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2246822519);
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
};
const muot = (t: number): number => t * t * (3 - 2 * t);
const vong = (a: number, o: number): number => ((a % o) + o) % o;

/** Nhiễu giá trị trên lưới `o` x `o` ô của ảnh (u, v trong 0..1) - LẶP LIỀN hai trục. */
export const nhieuLap = (u: number, v: number, o: number, hat: number): number => {
  const x = u * o; const y = v * o;
  const i = Math.floor(x); const j = Math.floor(y);
  const fx = muot(x - i); const fy = muot(y - j);
  const g = (a: number, b: number) => bam3(vong(a, o), vong(b, o), hat);
  const t0 = g(i, j) + (g(i + 1, j) - g(i, j)) * fx;
  const t1 = g(i, j + 1) + (g(i + 1, j + 1) - g(i, j + 1)) * fx;
  return t0 + (t1 - t0) * fy;
};

/** Ba tầng nhiễu (0..1, quanh 0,5). */
const vanNhieu = (u: number, v: number, hat: number): number =>
  nhieuLap(u, v, 4, hat) * 0.5 + nhieuLap(u, v, 8, hat + 101) * 0.3 + nhieuLap(u, v, 16, hat + 211) * 0.2;

/** Hạt mịn gần như từng điểm (sỏi, cát, vụn mép vá). */
const hatMin = (u: number, v: number, hat: number): number => nhieuLap(u, v, CO_VAN / 2, hat);

// ---- miếng vá ---------------------------------------------------------------------------------------------------------------

/** Vá chỉ có ở mặt cứng; `so` = số ô lưới đặt vá trên một cạnh ảnh, `xac` = tỉ lệ ô có vá. */
const VA: Partial<Record<VatLieuMb, { so: number; xac: number; dam: number }>> = {
  nhua: { so: 3, xac: 0.4, dam: 0.17 },
  'be-tong': { so: 3, xac: 0.26, dam: 0.11 },
  gach: { so: 2, xac: 0.2, dam: 0.1 },
};

/**
 * Mức vá tại (u, v): 0 = không vá. Trả cả `mep` = đang ở mép miếng vá (để rắc vụn sờn).
 * Tâm vá đặt trên lưới `so` x `so` ô (lệch tất định trong ô), bán kính méo theo góc -> miếng vá không tròn như đồng xu.
 */
const mucVa = (vl: VatLieuMb, u: number, v: number): { muc: number; mep: number } => {
  const c = VA[vl];
  if (!c) return { muc: 0, mep: 0 };
  const { so } = c;
  let muc = 0; let mep = 0;
  const oi = Math.floor(u * so); const oj = Math.floor(v * so);
  for (let di = -1; di <= 1; di += 1) {
    for (let dj = -1; dj <= 1; dj += 1) {
      const i = oi + di; const j = oj + dj;
      const wi = vong(i, so); const wj = vong(j, so);
      if (bam3(wi, wj, 7) > c.xac) continue;
      // Tâm trong ô + bán kính 0,16..0,34 cạnh ô; lệch góc làm méo viền.
      const cx = (i + 0.25 + bam3(wi, wj, 11) * 0.5) / so;
      const cy = (j + 0.25 + bam3(wi, wj, 13) * 0.5) / so;
      const r = (0.16 + bam3(wi, wj, 17) * 0.18) / so;
      const dx = u - cx; const dy = v - cy;
      const kc = Math.hypot(dx, dy);
      if (kc > r * 1.6) continue;
      const goc = Math.atan2(dy, dx);
      const meo = 0.72 + nhieuLap((goc / (Math.PI * 2) + 1) % 1, 0.5, 6, wi * 31 + wj * 7) * 0.56;
      const vien = r * meo;
      if (kc <= vien) muc = Math.max(muc, 1);
      const sat = Math.abs(kc - vien) / Math.max(1e-6, r * 0.42);
      if (sat < 1) mep = Math.max(mep, 1 - sat);
    }
  }
  return { muc, mep };
};

// ---- vệt bánh ---------------------------------------------------------------------------------------------------------------

/** Vệt bánh: hai dải dọc trục u. `sam` < 0 = miết bóng sẫm (nhựa), > 0 = cày lên sáng (đất / cát). */
const VET: Partial<Record<VatLieuMb, { sam: number; rong: number; nham: number }>> = {
  nhua: { sam: -0.075, rong: 0.075, nham: -0.3 },
  'be-tong': { sam: -0.05, rong: 0.07, nham: -0.2 },
  dat: { sam: 0.09, rong: 0.1, nham: 0.0 },
  cat: { sam: 0.1, rong: 0.1, nham: 0.0 },
  soi: { sam: 0.06, rong: 0.09, nham: 0.0 },
};
/** Tâm hai dải bánh trong ô lặp (cách nhau 0,22 ô = ~1,76 m với ô 8 m). */
const TAM_VET = [0.19, 0.41] as const;

const mucVet = (vl: VatLieuMb, u: number, v: number): number => {
  const c = VET[vl];
  if (!c) return 0;
  // Dải hơi lượn theo u (xe không chạy thẳng tuyệt đối).
  const lech = (vanNhieu(u, 0.5, 29) - 0.5) * 0.045;
  let m = 0;
  for (const t of TAM_VET) {
    const kc = Math.abs(v - (t + lech));
    if (kc < c.rong) m = Math.max(m, 1 - (kc / c.rong) ** 2);
  }
  // Vệt không liền tù tì: nhạt dần từng đoạn.
  return m * (0.6 + vanNhieu(u * 2, v, 37) * 0.5);
};

// ---- mạch / hạt theo vật liệu -----------------------------------------------------------------------------------------------

/** Mạch vữa gạch lát kiểu xây so le; trả 0..1 (1 = đúng đường mạch). */
const machGach = (u: number, v: number): number => {
  const hang = Math.floor(v * 8);
  const uu = (u + (hang % 2) * 0.0625) * 4;
  const d = Math.min(uu - Math.floor(uu), 1 - (uu - Math.floor(uu)));
  const vv = v * 8;
  const e = Math.min(vv - Math.floor(vv), 1 - (vv - Math.floor(vv)));
  return Math.max(d < 0.055 ? 1 - d / 0.055 : 0, e < 0.07 ? 1 - e / 0.07 : 0);
};

/** Mạch đá lát không đều: ô 5 x 5 lệch tất định, mạch là viền ô. */
const machDa = (u: number, v: number): number => {
  const o = 5;
  const i = Math.floor(u * o); const j = Math.floor(v * o);
  const lx = (bam3(vong(i, o), vong(j, o), 3) - 0.5) * 0.18;
  const ly = (bam3(vong(i, o), vong(j, o), 5) - 0.5) * 0.18;
  const fx = u * o - i - 0.5 - lx; const fy = v * o - j - 0.5 - ly;
  const d = Math.max(Math.abs(fx), Math.abs(fy));
  return d > 0.42 ? Math.min(1, (d - 0.42) / 0.07) : 0;
};

/** Sợi cỏ nhân tạo: vạch dọc mảnh, đậm nhạt xen kẽ. */
const soiCo = (u: number, v: number): number => {
  const n = hatMin(u * 3, v, 43);
  return (nhieuLap(u, v * 0.25, CO_VAN / 3, 47) - 0.5) * 0.7 + (n - 0.5) * 0.5;
};

export interface AnhVan {
  /** RGBA (Uint8) - bản ĐIỀU BIẾN quanh `NEN_VAN`. */
  mau: Uint8Array;
  /** Một byte mỗi điểm - hệ số nhám NHÂN với `NHAM_VL_MB` (255 = giữ nguyên nhám gốc, như `roughnessMap` của three.js đọc). */
  nham: Uint8Array;
  co: number;
}

/**
 * Sinh ảnh vân LẶP LIỀN của một vật liệu. Tất định (cùng vật liệu -> cùng byte), không phụ thuộc vị trí trong thế giới.
 */
export const vanMatBang = (vl: VatLieuMb): AnhVan => {
  const n = CO_VAN;
  const mau = new Uint8Array(n * n * 4);
  const nham = new Uint8Array(n * n);
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const u = (i + 0.5) / n; const v = (j + 0.5) / n;
      let k = 1; // hệ số nhân trên NEN_VAN
      let r = 1; let g = 1; let b = 1; // lệch màu riêng từng kênh (mạch vữa xám hơn, bụi vàng hơn)
      let kn = 1; // hệ số nhám

      // 1. Vân nền: hạt thô + hạt mịn, biên độ theo vật liệu.
      const bienDo = vl === 'nhua' ? 0.055 : vl === 'be-tong' ? 0.05 : vl === 'cat' || vl === 'soi' ? 0.11 : 0.075;
      k += (vanNhieu(u, v, 2) - 0.5) * 2 * bienDo + (hatMin(u, v, 23) - 0.5) * (vl === 'soi' || vl === 'cat' ? 0.16 : 0.05);

      // 2. Miếng vá + mép vá sờn vụn.
      const va = mucVa(vl, u, v);
      if (va.muc > 0) {
        const c = VA[vl]!;
        // Vá mới sẫm hơn (nhựa) / sáng hơn (bê tông vữa mới); nhám khác nền nên nhìn ra miếng vá cả khi cùng độ sáng.
        k += vl === 'be-tong' ? c.dam : -c.dam;
        kn += vl === 'nhua' ? -0.12 : 0.1;
      }
      if (va.mep > 0) {
        // Mép vá MÒN: vụn nhựa / vữa bong, chỗ sáng chỗ tối, nhám hơn.
        const vun = (hatMin(u * 2, v * 2, 53) - 0.45) * 2;
        k += va.mep * vun * 0.16;
        kn += va.mep * 0.14;
      }

      // 3. Vệt bánh.
      const vet = mucVet(vl, u, v);
      if (vet > 0) {
        const c = VET[vl]!;
        k += vet * c.sam;
        kn += vet * c.nham;
      }

      // 4. Mạch / sợi theo vật liệu.
      if (vl === 'gach' || vl === 'da') {
        const m = vl === 'gach' ? machGach(u, v) : machDa(u, v);
        if (m > 0) {
          // Vữa sáng và XÁM hơn viên lát, nhám hơn.
          k += m * 0.16;
          r -= m * 0.05; g -= m * 0.02;
          kn += m * 0.12;
        }
      } else if (vl === 'co-nhan-tao') {
        k += soiCo(u, v) * 0.14;
      } else if (vl === 'nhua') {
        // Nứt chân chim mảnh (ngoài miếng vá).
        const nut = nhieuLap(u, v, 10, 59);
        const sat = Math.abs(nut - 0.5);
        if (sat < 0.022 && va.muc === 0) { k -= (1 - sat / 0.022) * 0.14; kn += 0.1; }
      }

      const p = (j * n + i) * 4;
      const ghi = (q: number, gt: number) => { mau[p + q] = Math.max(0, Math.min(255, Math.round(gt * 255))); };
      ghi(0, NEN_VAN * k * r); ghi(1, NEN_VAN * k * g); ghi(2, NEN_VAN * k * b); ghi(3, 1);
      // `roughnessMap` của three.js nhân `material.roughness` với mẫu 0..1, nên 255 = giữ nguyên nhám gốc. Kẹp dưới 0,35 để vệt
      // bánh miết bóng mà KHÔNG thành mặt gương; trên 1 thì vô nghĩa (nhám gốc đã là trần).
      nham[j * n + i] = Math.round(Math.min(1, Math.max(0.35, kn)) * 255);
    }
  }
  return { mau, nham, co: n };
};

// ---- hướng vân + uv ---------------------------------------------------------------------------------------------------------

/** Góc (rad) của cạnh DÀI NHẤT đa giác, kẹp về [0, pi) - vệt bánh / mạch lát chạy theo cạnh này. */
export const huongVanMb = (v: readonly Diem[]): number => {
  let dai = -1; let goc = 0;
  for (let i = 0; i < v.length; i += 1) {
    const a = v[i]; const b = v[(i + 1) % v.length];
    const dx = b[0] - a[0]; const dz = b[1] - a[1];
    const l = dx * dx + dz * dz;
    if (l > dai) { dai = l; goc = Math.atan2(dz, dx); }
  }
  const p = Math.PI;
  return ((goc % p) + p) % p;
};

/**
 * uv của lưới `vt` (x y z từng đỉnh) theo HỆ THẾ GIỚI đã quay `goc`, một lần lặp mỗi `met` mét. Dùng tọa độ thế giới nên hai mặt
 * bằng cạnh nhau cùng vật liệu khớp vân, và mặt bám địa hình chia ô không thấy đường ghép.
 */
export const uvMatBang = (vt: readonly number[], goc: number, met: number): number[] => {
  const c = Math.cos(goc) / met; const s = Math.sin(goc) / met;
  const uv = new Array<number>((vt.length / 3) * 2);
  for (let i = 0, k = 0; i < vt.length; i += 3, k += 2) {
    const x = vt[i]; const z = vt[i + 2];
    uv[k] = x * c + z * s;
    uv[k + 1] = -x * s + z * c;
  }
  return uv;
};

// ---- mép mòn ----------------------------------------------------------------------------------------------------------------

/** Khoảng cách ngắn nhất từ (x, z) tới VIỀN đa giác (cạnh, không phải đỉnh). */
export const kcToiVien = (x: number, z: number, v: readonly Diem[]): number => {
  let m = Infinity;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const ax = v[j][0]; const az = v[j][1]; const bx = v[i][0]; const bz = v[i][1];
    const dx = bx - ax; const dz = bz - az;
    const l = dx * dx + dz * dz;
    const t = l > 1e-12 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
    const kc = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (kc < m) m = kc;
    if (m === 0) return 0;
  }
  return m;
};

/** Hệ số mòn theo khoảng cách tới viền: 1 ở sát mép, 0 từ `DAI_MON` trở vào (cong nên dải mòn không thành đường kẻ). */
export const heSoMon = (kc: number, dai = DAI_MON): number => {
  if (!(kc < dai) || !(dai > 0)) return 0;
  const t = 1 - Math.max(0, kc) / dai;
  return t * t;
};

/**
 * Mặt bằng này có làm mép mòn được không: chỉ mặt BÁM ĐỊA HÌNH (`tamGiacMat` chia ô <= 2 m nên có đỉnh bên trong dải mòn). Mặt
 * PHẲNG (`muc` / `doc`) tam giác hóa một lần, MỌI đỉnh đều nằm trên viền -> làm mòn sẽ phủ kín mặt, sai hẳn.
 */
export const monDuoc = (mb: MatBang): boolean => MON_VL[mb.vl] > 0 && mb.muc === undefined && (mb.doc ?? 0) <= 0;

/**
 * MÉP MÒN: pha màu đỉnh về `MAU_MON` theo `heSoMon`, chỉ phần MẶT (`soTgMat` tam giác đầu - bó vỉa giữ màu bê tông). Sửa `mau` tại
 * chỗ, trả số đỉnh đã pha.
 */
export const monMepMb = (vt: readonly number[], mau: number[], soTgMat: number, mb: MatBang): number => {
  if (!monDuoc(mb)) return 0;
  const k = MON_VL[mb.vl];
  const den = Math.min(soTgMat * 3, vt.length / 3, mau.length / 3);
  let so = 0;
  for (let i = 0; i < den; i += 1) {
    const m = heSoMon(kcToiVien(vt[i * 3], vt[i * 3 + 2], mb.vong)) * k;
    if (m <= 0) continue;
    so += 1;
    for (let q = 0; q < 3; q += 1) mau[i * 3 + q] = mau[i * 3 + q] * (1 - m) + MAU_MON[q] * m;
  }
  return so;
};

/** Màu đỉnh của vật liệu sau khi bù mức nền của ảnh vân (kẹp <= 1). Dùng cho bài kiểm + bộ dựng. */
export const mauBuVan = (vl: VatLieuMb): [number, number, number] => {
  const c = MAU_VL_MB[vl];
  return [Math.min(1, c[0] * BU_VAN), Math.min(1, c[1] * BU_VAN), Math.min(1, c[2] * BU_VAN)];
};

/**
 * SƠN VẠCH MÒN: vạch kẻ mới sơn thì trắng đều, vạch đã dùng thì chỗ đậm chỗ bạc (bánh xe miết, sơn bong). Nhân màu đỉnh với hệ số
 * 0,8..1 TẤT ĐỊNH theo tọa độ thế giới (lưới 0,5 m) nên vạch nối nhau vẫn liền vệt. Sửa `mau` tại chỗ.
 */
export const monSonVach = (vt: readonly number[], mau: number[]): void => {
  const den = Math.min(vt.length / 3, mau.length / 3);
  for (let i = 0; i < den; i += 1) {
    const gx = Math.round(vt[i * 3] * 2); const gz = Math.round(vt[i * 3 + 2] * 2);
    const k = 0.8 + (bam3(gx, gz, 71) * 0.6 + bam3(Math.floor(gx / 6), Math.floor(gz / 6), 73) * 0.4) * 0.2;
    for (let q = 0; q < 3; q += 1) mau[i * 3 + q] *= k;
  }
};
