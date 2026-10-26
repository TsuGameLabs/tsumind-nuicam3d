/**
 * VÒNG RA-ĐA ĐIỂM ĐÁP (H2, 26/10/2026) - LÕI THUẦN. Thay hai vòng phẳng vẽ đè (đợt 8 P4) bằng một lớp "chiếu" lên chính bề mặt bên dưới
 * người bay (địa hình, mặt nước, đường, mái nhà - `the-gioi/chieu-ra-da.ts` vá vật liệu bằng `onBeforeCompile`): uốn theo mái, bị che
 * đúng chiều sâu, không thêm lượt vẽ. Công thức ở đây là NGUỒN SỰ THẬT; chuỗi GLSL `GLSL_RA_DA` viết đúng công thức đó (test so khớp).
 *   - `SO_SONG` sóng tròn lan liên tục từ tâm ra rìa (chu kỳ `CHU_KY_SONG`), mờ dần ra rìa;
 *   - một tia quét quay (`TOC_QUET` rad / giây) để lại vệt mờ phía sau;
 *   - viền ngoài mảnh + chấm tâm; giảm chuyển động: vòng TĨNH (sóng đứng yên, không quét).
 */
export const SO_SONG = 3;
export const CHU_KY_SONG = 1.8;
export const TOC_QUET = 2.4;
/** Độ đậm của lớp màu trên bề mặt (0..1). */
export const DO_DAM = 0.8;

const kep01 = (x: number): number => Math.max(0, Math.min(1, x));
const buocMem = (a: number, b: number, x: number): number => { const k = kep01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const phan = (x: number): number => x - Math.floor(x);

/**
 * Cường độ 0..1 tại điểm cách tâm `dx`, `dz` (m) với bán kính `r`, thời gian `t` (giây). `giam` = giảm chuyển động. THUẦN.
 */
export const cuongDoRaDa = (dx: number, dz: number, r: number, t: number, giam: boolean): number => {
  const k = Math.hypot(dx, dz) / Math.max(1e-3, r);
  if (k >= 1) return 0;
  const mo = 1 - buocMem(0.7, 1, k);
  const vien = buocMem(0.9, 0.95, k) * (1 - buocMem(0.97, 1, k));
  const tam = 1 - buocMem(0.04, 0.07, k);
  // Sóng: pha cố định trên vòng tròn k*SO_SONG - t/CHU_KY -> sóng chạy RA ngoài khi t tăng; đầu sóng sắc, đuôi mờ về phía tâm.
  const s = phan(k * SO_SONG - (giam ? 0 : t / CHU_KY_SONG));
  const song = s ** 6;
  // Tia quét: g = 0 ngay tại tia, tăng dần phía sau theo chiều quay.
  const g = phan((Math.atan2(dz, dx) - t * TOC_QUET) / (2 * Math.PI));
  const quet = giam ? 0 : (1 - g) ** 8;
  return kep01(mo * (0.55 * song + 0.45 * quet) + vien + tam);
};

/**
 * GLSL cho cùng công thức (phần thân hàm, dùng trong `the-gioi/chieu-ra-da.ts`). Biến vào: `vec2 d` (dx, dz), `float r`, `float t`,
 * `float giam` (0 / 1). Trả `float`.
 */
export const GLSL_RA_DA = `
float raDaCuongDo(vec2 d, float r, float t, float giam) {
  float k = length(d) / max(1e-3, r);
  if (k >= 1.0) return 0.0;
  float mo = 1.0 - smoothstep(0.7, 1.0, k);
  float vien = smoothstep(0.9, 0.95, k) * (1.0 - smoothstep(0.97, 1.0, k));
  float tam = 1.0 - smoothstep(0.04, 0.07, k);
  float s = fract(k * ${SO_SONG.toFixed(1)} - (1.0 - giam) * t / ${CHU_KY_SONG.toFixed(3)});
  float song = pow(s, 6.0);
  float g = fract((atan(d.y, d.x) - t * ${TOC_QUET.toFixed(3)}) / 6.2831853);
  float quet = (1.0 - giam) * pow(1.0 - g, 8.0);
  return clamp(mo * (0.55 * song + 0.45 * quet) + vien + tam, 0.0, 1.0);
}`;

/**
 * Trạng thái vòng mỗi khung: hiện khi đang ở TRÊN KHÔNG (bay tự do, treo dù / động cơ đeo lưng, hoặc rơi cao hơn `CAO_ROI` m so
 * với mặt dưới chân) và không đang xem nhân vật. Bán kính theo độ cao (`banKinhVongDap`). THUẦN.
 */
export const CAO_ROI = 1.5;
export const trenKhong = (o: { bay: boolean; du: boolean; doCaoChan: number; dungDat: boolean; boi: boolean }): boolean =>
  o.bay || o.du || (!o.dungDat && !o.boi && o.doCaoChan > CAO_ROI);
