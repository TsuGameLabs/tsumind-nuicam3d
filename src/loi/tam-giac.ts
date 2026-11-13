/**
 * ST4 (13/11/2026): TAM GIÁC HOÁ đa giác đơn (cắt tai) + CẮT đa giác theo ô chữ nhật (Sutherland-Hodgman) - THUẦN, dùng chung cho
 * mặt bằng (`mat-bang.ts`) và vạch kẻ mặt đường (`vach-ke-mat.ts`). Đa giác của studio nhỏ (<= vài trăm đỉnh) nên O(n^2) là đủ.
 */
export type Diem = [number, number];

const dienTichCo = (v: readonly Diem[]): number => {
  let s = 0;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) s += (v[j][0] - v[i][0]) * (v[j][1] + v[i][1]);
  return s / 2;
};
const tich = (a: Diem, b: Diem, c: Diem): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const trongTg = (p: Diem, a: Diem, b: Diem, c: Diem): boolean => tich(a, b, p) > 1e-12 && tich(b, c, p) > 1e-12 && tich(c, a, p) > 1e-12;

/**
 * Chỉ số tam giác (bộ ba chỉ số vào `v`) theo chiều của đa giác gốc được chuẩn hóa về NGƯỢC chiều kim đồng hồ trong mặt phẳng (x, z).
 * Đa giác tự cắt / suy biến: không treo - khi hết tai hợp lệ thì quạt phần còn lại.
 */
export const tamGiacHoa = (v: readonly Diem[]): number[] => {
  const n = v.length;
  if (n < 3) return [];
  const idx = Array.from({ length: n }, (_, i) => i);
  if (dienTichCo(v) < 0) idx.reverse();
  const ra: number[] = [];
  let vong = 0;
  while (idx.length > 3 && vong < n * n) {
    vong += 1;
    let cat = false;
    for (let i = 0; i < idx.length; i += 1) {
      const a = v[idx[(i + idx.length - 1) % idx.length]]; const b = v[idx[i]]; const c = v[idx[(i + 1) % idx.length]];
      if (tich(a, b, c) <= 1e-12) continue;
      let chua = false;
      for (const k of idx) { const p = v[k]; if (p !== a && p !== b && p !== c && trongTg(p, a, b, c)) { chua = true; break; } }
      if (chua) continue;
      ra.push(idx[(i + idx.length - 1) % idx.length], idx[i], idx[(i + 1) % idx.length]);
      idx.splice(i, 1);
      cat = true;
      break;
    }
    if (!cat) break;
  }
  // Còn lại (tam giác cuối, hoặc phần suy biến không còn tai): quạt - không bao giờ mất mặt phủ.
  for (let i = 1; i + 1 < idx.length; i += 1) ra.push(idx[0], idx[i], idx[i + 1]);
  return ra;
};

/** Cắt đa giác (lồi hay lõm) theo ô [x0, x1] x [z0, z1]. Kết quả rỗng nếu không giao. */
export const catTheoO = (v: readonly Diem[], x0: number, z0: number, x1: number, z1: number): Diem[] => {
  const cat = (vao: Diem[], trong: (p: Diem) => boolean, giao: (a: Diem, b: Diem) => Diem): Diem[] => {
    const ra: Diem[] = [];
    for (let i = 0; i < vao.length; i += 1) {
      const a = vao[i]; const b = vao[(i + 1) % vao.length];
      const ta = trong(a); const tb = trong(b);
      if (ta) ra.push(a);
      if (ta !== tb) ra.push(giao(a, b));
    }
    return ra;
  };
  const theoX = (k: number) => (a: Diem, b: Diem): Diem => { const t = (k - a[0]) / (b[0] - a[0]); return [k, a[1] + (b[1] - a[1]) * t]; };
  const theoZ = (k: number) => (a: Diem, b: Diem): Diem => { const t = (k - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, k]; };
  let r: Diem[] = v.map((p) => [p[0], p[1]]);
  r = cat(r, (p) => p[0] >= x0, theoX(x0)); if (r.length < 3) return [];
  r = cat(r, (p) => p[0] <= x1, theoX(x1)); if (r.length < 3) return [];
  r = cat(r, (p) => p[1] >= z0, theoZ(z0)); if (r.length < 3) return [];
  r = cat(r, (p) => p[1] <= z1, theoZ(z1));
  return r.length < 3 ? [] : r;
};

/** Diện tích (không dấu) - để bỏ mảnh cắt suy biến. */
export const dienTichDaGiac = (v: readonly Diem[]): number => Math.abs(dienTichCo(v));

/**
 * Đảo thứ tự đỉnh các tam giác (x, y, z liên tiếp, từ chỉ số tam giác `tu`) có pháp tuyến hướng XUỐNG để mặt trước hướng LÊN (three.js:
 * mặt trước = ngược chiều kim đồng hồ nhìn từ camera). Tam giác đứng (pháp tuyến ngang) giữ nguyên. Không cấp phát.
 */
export const latMatLen = (vt: number[], mau?: number[], tu = 0, den = vt.length / 9): void => {
  for (let t = tu; t < den; t += 1) {
    const i = t * 9;
    const ux = vt[i + 3] - vt[i]; const uz = vt[i + 5] - vt[i + 2]; const vx = vt[i + 6] - vt[i]; const vz = vt[i + 8] - vt[i + 2];
    if (uz * vx - ux * vz >= 0) continue; // thành phần y của (b-a) x (c-a)
    for (let k = 0; k < 3; k += 1) { const a = vt[i + 3 + k]; vt[i + 3 + k] = vt[i + 6 + k]; vt[i + 6 + k] = a; }
    if (mau) for (let k = 0; k < 3; k += 1) { const a = mau[i + 3 + k]; mau[i + 3 + k] = mau[i + 6 + k]; mau[i + 6 + k] = a; }
  }
};
