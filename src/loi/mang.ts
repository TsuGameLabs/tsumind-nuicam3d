/**
 * THAO TÁC MẢNG AN TOÀN NGĂN XẾP (sửa lỗi production 20/10/2026: "Maximum call stack size exceeded" lúc khởi động). Trải mảng vào
 * đối số hàm - `a.push(...b)`, `Math.max(...b)`, `String.fromCharCode(...b)` - đặt MỖI phần tử lên ngăn xếp: V8 sập quanh 100.000 -
 * 120.000 phần tử, Safari iOS sớm hơn nhiều (máy yếu ~ 40.000). Lưới sinh từ dữ liệu studio (dải bồn hoa 520 m = ~156.000 số) vượt
 * ngưỡng và cả trò chơi không mở được. Mọi chỗ cỡ mảng phụ thuộc DỮ LIỆU phải dùng các hàm dưới đây (vòng lặp, không trải).
 * Cổng `tools/kiem-tra/mau-nguy-hiem.mjs` chặn mẫu trải trong `src/` + `workers/`. THUẦN.
 */

/** Nối `nguon` vào cuối `dich` (thay `dich.push(...nguon)`), trả `dich`. */
export const noiVao = <T>(dich: T[], nguon: ArrayLike<T>): T[] => {
  const n = nguon.length;
  for (let i = 0; i < n; i += 1) dich.push(nguon[i]);
  return dich;
};

/** Nhỏ nhất (thay `Math.min(...a)`); mảng rỗng -> Infinity như `Math.min()`; có NaN -> NaN. */
export const nhoNhat = (a: ArrayLike<number>): number => {
  let m = Infinity;
  for (let i = 0; i < a.length; i += 1) { const v = a[i]; if (v !== v) return NaN; if (v < m) m = v; }
  return m;
};

/** Lớn nhất (thay `Math.max(...a)`); mảng rỗng -> -Infinity như `Math.max()`; có NaN -> NaN. */
export const lonNhat = (a: ArrayLike<number>): number => {
  let m = -Infinity;
  for (let i = 0; i < a.length; i += 1) { const v = a[i]; if (v !== v) return NaN; if (v > m) m = v; }
  return m;
};

/** Hộp bao [xMin, zMin, xMax, zMax] của dãy điểm 2D, không cấp phát mảng trung gian. */
export const hopBao = (ds: ReadonlyArray<readonly [number, number] | readonly number[]>): [number, number, number, number] => {
  let x0 = Infinity; let z0 = Infinity; let x1 = -Infinity; let z1 = -Infinity;
  for (const p of ds) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1]; }
  return [x0, z0, x1, z1];
};

/** Chuỗi nhị phân (mỗi byte một ký tự 0-255) cho `btoa` - theo khúc 4.096 byte, an toàn với mọi cỡ. */
export const chuoiNhiPhan = (b: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < b.length; i += 4096) {
    const k = b.subarray(i, Math.min(b.length, i + 4096));
    // Một khúc 4.096 đối số luôn dưới ngưỡng ngăn xếp của mọi trình duyệt - chỗ DUY NHẤT được phép trải (cổng bỏ qua tệp này).
    s += String.fromCharCode.apply(null, k as unknown as number[]);
  }
  return s;
};
