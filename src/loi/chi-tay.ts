/**
 * CHỈ THẤY TAY (đợt 8 P3, Y4) - phần THUẦN: góc nhìn thứ nhất khi LÁI chỉ vẽ cẳng tay + bàn tay (cả tay áo phủ lên chúng), không
 * thân, không đầu. Mỗi đỉnh của lưới có xương nhận trọng số "thuộc tay" = tổng trọng số skin trên các xương cẳng tay / bàn tay /
 * ngón; shader bỏ mảnh có trọng số < 0,5 khi bật chế độ.
 */
/** Xương "tay": cẳng tay + bàn tay và mọi xương con của bàn tay (ngón). `cha[i]` = chỉ số xương cha (-1 = gốc). */
export const xuongTay = (ten: readonly string[], cha: readonly number[]): Set<number> => {
  const tay = new Set<number>();
  const goc = (i: number): boolean => {
    for (let k = i, buoc = 0; k >= 0 && buoc < 64; k = cha[k], buoc += 1) if (/^(lowerarm|hand)_[lr]$/.test(ten[k])) return true;
    return false;
  };
  ten.forEach((_t, i) => { if (goc(i)) tay.add(i); });
  return tay;
};

/** Trọng số "thuộc tay" cho từng đỉnh (4 xương / đỉnh như glTF). */
export const trongSoTay = (chiSo: ArrayLike<number>, trongSo: ArrayLike<number>, tay: ReadonlySet<number>): Float32Array => {
  const n = Math.floor(chiSo.length / 4);
  const ra = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    let s = 0;
    for (let k = 0; k < 4; k += 1) if (tay.has(chiSo[i * 4 + k])) s += trongSo[i * 4 + k];
    ra[i] = s;
  }
  return ra;
};
