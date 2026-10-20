/**
 * NHÃN TRÁNH CHỒNG + GOM CỤM khi thu nhỏ (đợt 9 Q17 - W4.2 "Điểm"): các điểm đã chiếu lên màn hình gom theo ô `o` điểm ảnh; ô có
 * nhiều điểm thành MỘT cụm (tâm trung bình, số đếm), ô một điểm giữ nguyên. Nhãn: điểm ưu tiên cao xếp trước, nhãn đè nhãn đã đặt
 * (hộp chữ nhật) thì ẩn. THUẦN.
 */
export interface DiemMH { ma: string; x: number; y: number; uuTien?: number }
export const gomCum = (ds: readonly DiemMH[], o: number): Array<{ x: number; y: number; ma: string[] }> => {
  const nhom = new Map<string, DiemMH[]>();
  for (const p of ds) { const k = `${Math.floor(p.x / o)}|${Math.floor(p.y / o)}`; (nhom.get(k) ?? nhom.set(k, []).get(k)!).push(p); }
  return [...nhom.values()].map((g) => ({ x: g.reduce((a, p) => a + p.x, 0) / g.length, y: g.reduce((a, p) => a + p.y, 0) / g.length, ma: g.map((p) => p.ma) }));
};
export const nhanKhongChong = (ds: readonly DiemMH[], rong: (ma: string) => number, cao = 16): Set<string> => {
  const dat: Array<[number, number, number, number]> = []; const hien = new Set<string>();
  for (const p of [...ds].sort((a, b) => (b.uuTien ?? 0) - (a.uuTien ?? 0))) {
    const w = rong(p.ma); const h: [number, number, number, number] = [p.x - w / 2, p.y - cao - 4, p.x + w / 2, p.y - 4];
    if (dat.some((q) => h[0] < q[2] && h[2] > q[0] && h[1] < q[3] && h[3] > q[1])) continue;
    dat.push(h); hien.add(p.ma);
  }
  return hien;
};
