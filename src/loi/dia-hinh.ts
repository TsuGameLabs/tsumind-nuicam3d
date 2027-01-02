/**
 * LƯỚI ĐỘ CAO của xã (sinh bởi `tools/geo/dung-dia-hinh.mjs`) - phần THUẦN, không three.js, không DOM: dùng chung cho
 * dựng lưới hiển thị, vật lý và test.
 *
 * Tọa độ CẢNH: 1 đơn vị = 1 mét, gốc tại tâm xã, X = đông, Z = NAM, Y = độ cao. Hàng 0 của lưới là mép BẮC (z nhỏ nhất).
 */
export interface MoTaDiaHinh {
  cot: number;
  hang: number;
  /** Bước lưới (mét). */
  buoc: number;
  /** Góc TÂY-BẮC của lưới trong cảnh. */
  x0: number;
  z0: number;
  caoMin: number;
  caoMax: number;
  nguon: string;
  /** Gốc cảnh (0, 0) trong UTM 48N - để đổi kinh/vĩ độ từ máy chủ về tọa độ cảnh. */
  gocUtm: { e: number; n: number; epsg: number };
}

export interface DiaHinh extends MoTaDiaHinh {
  /** Độ cao (mét), theo hàng từ bắc xuống nam. */
  cao: Float32Array;
  rong: number;
  dai: number;
}

export const taoDiaHinh = (mt: MoTaDiaHinh, tho: Int16Array): DiaHinh => {
  if (tho.length !== mt.cot * mt.hang) throw new Error(`Lưới độ cao lệch kích thước: ${tho.length} != ${mt.cot}x${mt.hang}`);
  const cao = new Float32Array(tho.length);
  for (let i = 0; i < tho.length; i += 1) cao[i] = tho[i] / 10;
  return { ...mt, cao, rong: (mt.cot - 1) * mt.buoc, dai: (mt.hang - 1) * mt.buoc };
};

/**
 * Độ cao tại (x, z) của cảnh - nội suy TRÊN ĐÚNG TAM GIÁC mà lưới hiển thị (`the-gioi/canh.ts`) và heightfield của Rapier cùng dùng:
 * mỗi ô 30 m chia đôi theo đường chéo (c+1, r) - (c, r+1). Ngoài lưới thì kẹp vào mép.
 *
 * Đợt 3 ngày 14/10/2026, Phase 3 - GỐC RỄ "đất cắt ngang mặt đường / xe hở bánh / nhân vật nảy": trước đây hàm này nội suy SONG TUYẾN
 * TÍNH, lệch khỏi bề mặt thật (hình vẽ + vật lý) tới 0,25-0,45 m ở ô gồ ghề (đo bằng tia của Rapier: khớp đường chéo trên ở 25/25
 * điểm của ô gồ ghề nhất, song tuyến 0/25). Mặt đường, xe, người tự động, độ nâng của chân đều đặt theo con số lệch đó.
 */
export const caoTai = (d: DiaHinh, x: number, z: number): number => {
  const fx = Math.min(d.cot - 1, Math.max(0, (x - d.x0) / d.buoc));
  const fz = Math.min(d.hang - 1, Math.max(0, (z - d.z0) / d.buoc));
  const ix = Math.min(d.cot - 2, Math.floor(fx));
  const iz = Math.min(d.hang - 2, Math.floor(fz));
  const tx = fx - ix;
  const tz = fz - iz;
  const g = (c: number, r: number) => d.cao[r * d.cot + c];
  if (tx + tz <= 1) return g(ix, iz) + (g(ix + 1, iz) - g(ix, iz)) * tx + (g(ix, iz + 1) - g(ix, iz)) * tz;
  return g(ix + 1, iz + 1) + (g(ix, iz + 1) - g(ix + 1, iz + 1)) * (1 - tx) + (g(ix + 1, iz) - g(ix + 1, iz + 1)) * (1 - tz);
};

/**
 * Quả cầu tâm (x, yTam, z) bán kính `r` có CHẠM mặt đất không (LO-0130). Tính thẳng từ lưới độ cao thay cho phép dò hình của Rapier:
 * với tấm địa hình lớn, mỗi lần dò đó mất 43-49 ms trên điện thoại (đo SM-M325FV 01/01/2027), phép này chỉ vài lần nội suy.
 * Mặt phẳng dưới tâm cho kết quả đúng trong một tam giác; vòng 8 điểm bắt phần dốc lên ở tam giác kề.
 */
export const datChamCau = (d: DiaHinh, x: number, yTam: number, z: number, r: number): boolean => {
  const e = 0.05;
  const gx = (caoTai(d, x + e, z) - caoTai(d, x - e, z)) / (2 * e);
  const gz = (caoTai(d, x, z + e) - caoTai(d, x, z - e)) / (2 * e);
  if ((yTam - caoTai(d, x, z)) / Math.sqrt(1 + gx * gx + gz * gz) < r) return true;
  const xa = r * 0.88;
  const tran = yTam - Math.sqrt(r * r - xa * xa);
  for (let i = 0; i < 8; i += 1) {
    const g = (i * Math.PI) / 4;
    if (caoTai(d, x + Math.cos(g) * xa, z + Math.sin(g) * xa) > tran) return true;
  }
  return false;
};

/** Độ dốc (độ) tại một điểm - từ chênh cao trên một bước lưới. */
export const docTai = (d: DiaHinh, x: number, z: number): number => {
  const b = d.buoc;
  const dx = (caoTai(d, x + b, z) - caoTai(d, x - b, z)) / (2 * b);
  const dz = (caoTai(d, x, z + b) - caoTai(d, x, z - b)) / (2 * b);
  return (Math.atan(Math.hypot(dx, dz)) * 180) / Math.PI;
};

/**
 * Ma trận độ cao theo đúng hình dạng Rapier đòi cho `ColliderDesc.heightfield(nrows, ncols, heights, scale)`:
 * (nrows+1) x (ncols+1), lưu THEO CỘT, hàng = trục Z, cột = trục X. `nrows = hang - 1`, `ncols = cot - 1`.
 */
export const maTranRapier = (d: DiaHinh): Float32Array => {
  const ra = new Float32Array(d.cot * d.hang);
  for (let c = 0; c < d.cot; c += 1) for (let r = 0; r < d.hang; r += 1) ra[r + c * d.hang] = d.cao[r * d.cot + c];
  return ra;
};
