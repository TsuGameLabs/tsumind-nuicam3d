/**
 * CHIA MẶT ĐI THÀNH Ô (LO-0130) - phần THUẦN. Mặt đường toàn xã là 73.000 tam giác; dựng vật cản một lượt (kèm quan hệ cạnh kề để
 * chân không vấp) tốn gần 3 giây trên điện thoại. Ở đây chỉ chia tam giác theo ô tâm; ô nào có người / tia dò tới mới dựng.
 *
 * Tam giác dài có thể thò ra ngoài ô của nó, nên mỗi Ô VUÔNG của lưới giữ danh sách mọi MẢNH có hình chạm vào ô vuông đó: dựng hết danh
 * sách là đủ mọi tam giác nằm trong ô vuông.
 */
export interface OMatDi {
  /** Gọi `dung` cho từng mảnh CHƯA dựng chạm vào hình chữ nhật (mỗi mảnh đúng một lần). Trả số mảnh vừa dựng; `toiDa` = dừng sau ngần ấy mảnh. */
  dungTrong: (x0: number, z0: number, x1: number, z1: number, dung: (dinh: Float32Array) => void, toiDa?: number) => number;
  soManh: number;
  soCho: () => number;
}

export const chiaMatDi = (dinh: ArrayLike<number>, co = 120): OMatDi => {
  const soTg = Math.floor(dinh.length / 9);
  if (!soTg) return { dungTrong: () => 0, soManh: 0, soCho: () => 0 };
  let [nx, nz, lx, lz] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < soTg * 9; i += 3) {
    if (dinh[i] < nx) nx = dinh[i];
    if (dinh[i] > lx) lx = dinh[i];
    if (dinh[i + 2] < nz) nz = dinh[i + 2];
    if (dinh[i + 2] > lz) lz = dinh[i + 2];
  }
  const cot = Math.floor((lx - nx) / co) + 1;
  const hang = Math.floor((lz - nz) / co) + 1;
  const oCua = (t: number) => {
    const k = t * 9;
    return Math.floor(((dinh[k + 2] + dinh[k + 5] + dinh[k + 8]) / 3 - nz) / co) * cot + Math.floor(((dinh[k] + dinh[k + 3] + dinh[k + 6]) / 3 - nx) / co);
  };
  const dem = new Int32Array(cot * hang);
  for (let t = 0; t < soTg; t += 1) dem[oCua(t)] += 1;
  const manh: Array<Float32Array | null> = [];
  const maManh = new Int32Array(cot * hang).fill(-1);
  for (let o = 0; o < dem.length; o += 1) if (dem[o]) { maManh[o] = manh.length; manh.push(new Float32Array(dem[o] * 9)); }
  const hop = manh.map(() => [Infinity, Infinity, -Infinity, -Infinity]);
  dem.fill(0);
  for (let t = 0; t < soTg; t += 1) {
    const o = oCua(t);
    const ra = manh[maManh[o]] as Float32Array;
    const h = hop[maManh[o]];
    const goc = dem[o] * 9;
    dem[o] += 1;
    for (let k = 0; k < 9; k += 1) ra[goc + k] = dinh[t * 9 + k];
    for (let k = 0; k < 9; k += 3) {
      h[0] = Math.min(h[0], ra[goc + k]); h[1] = Math.min(h[1], ra[goc + k + 2]);
      h[2] = Math.max(h[2], ra[goc + k]); h[3] = Math.max(h[3], ra[goc + k + 2]);
    }
  }
  /** Ô vuông -> mảnh chạm vào nó; `null` = không còn gì phải dựng. */
  const cham: Array<number[] | null> = Array.from({ length: cot * hang }, () => null);
  hop.forEach((h, m) => {
    for (let r = Math.floor((h[1] - nz) / co); r <= Math.floor((h[3] - nz) / co); r += 1) {
      for (let c = Math.floor((h[0] - nx) / co); c <= Math.floor((h[2] - nx) / co); c += 1) (cham[r * cot + c] ??= []).push(m);
    }
  });
  let cho = manh.length;
  return {
    soManh: manh.length,
    soCho: () => cho,
    dungTrong(x0, z0, x1, z1, dung, toiDa = Infinity) {
      if (!cho) return 0;
      let so = 0;
      const c1 = Math.min(cot - 1, Math.floor((x1 - nx) / co));
      const r1 = Math.min(hang - 1, Math.floor((z1 - nz) / co));
      for (let r = Math.max(0, Math.floor((z0 - nz) / co)); r <= r1; r += 1) {
        for (let c = Math.max(0, Math.floor((x0 - nx) / co)); c <= c1; c += 1) {
          const ds = cham[r * cot + c];
          if (!ds) continue;
          while (ds.length) {
            if (so >= toiDa) return so;
            const m = ds.pop() as number;
            const v = manh[m];
            if (!v) continue;
            manh[m] = null;
            cho -= 1;
            so += 1;
            dung(v);
          }
          cham[r * cot + c] = null;
        }
      }
      return so;
    },
  };
};
