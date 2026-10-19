/**
 * QUẢN LÝ Ô (đợt 4, Phase R4; tài liệu tài nguyên v2 mục 8) - phần THUẦN, không đụng three.js.
 *  - `hienCoTre`: bật khi vào trong `r`, chỉ tắt khi ra quá `r * (1 + TRE)` - ô nằm sát mép tầm nhìn không nhấp nháy bật / tắt
 *    mỗi khung khi người chơi đứng ở ranh (lỗi cũ của cây / khu dân cư / công trình).
 *  - `taoQuanLyO`: tải ô trong `rTai`, hủy ô ngoài `rHuy` (> rTai, có trễ), ưu tiên ô gần + nằm theo hướng đi, tối đa `moiKhung` việc
 *    tải mới mỗi khung (không giật), hủy yêu cầu đang chờ bằng `AbortController` khi ô ra khỏi vùng trước khi tải xong. Dùng cho dữ liệu
 *    ô tải từ máy chủ (lớp sửa đè thế giới - đợt D).
 */
export const TRE = 0.15;

export const hienCoTre = (dangHien: boolean, kc: number, r: number): boolean => (dangHien ? kc < r * (1 + TRE) : kc < r);

export interface Oo { i: number; j: number }
export const maO = (i: number, j: number): string => `${i}_${j}`;
export const oCua = (x: number, z: number, canh: number): Oo => ({ i: Math.floor(x / canh), j: Math.floor(z / canh) });

export interface TuyChonQuanLyO<T> {
  canh: number;
  rTai: number;
  rHuy: number;
  moiKhung?: number;
  tai: (o: Oo, tinHieu: AbortSignal) => Promise<T>;
  huy: (o: Oo, du: T) => void;
}

export const taoQuanLyO = <T>(t: TuyChonQuanLyO<T>) => {
  if (t.rHuy <= t.rTai) throw new Error('rHuy phải lớn hơn rTai (trễ chống nhấp nháy)');
  const daTai = new Map<string, { o: Oo; du: T }>();
  const dangTai = new Map<string, { o: Oo; huy: AbortController }>();
  const moiKhung = t.moiKhung ?? 2;
  const tam = (o: Oo) => [(o.i + 0.5) * t.canh, (o.j + 0.5) * t.canh];
  return {
    /** Gọi mỗi khung: (x, z) vị trí, (hx, hz) hướng đi (đơn vị, 0 nếu đứng yên). Trả số việc tải mới đã khởi động. */
    nhip(x: number, z: number, hx = 0, hz = 0): number {
      // Hủy ô quá xa (đã tải hoặc đang tải).
      for (const [k, v] of daTai) { const [cx, cz] = tam(v.o); if (Math.hypot(cx - x, cz - z) > t.rHuy) { t.huy(v.o, v.du); daTai.delete(k); } }
      for (const [k, v] of dangTai) { const [cx, cz] = tam(v.o); if (Math.hypot(cx - x, cz - z) > t.rHuy) { v.huy.abort(); dangTai.delete(k); } }
      // Ô cần tải, xếp theo điểm: khoảng cách trừ phần nằm theo hướng đi (tải trước phía trước mặt).
      const n = Math.ceil(t.rTai / t.canh) + 1;
      const g = oCua(x, z, t.canh);
      const can: Array<{ o: Oo; diem: number }> = [];
      for (let i = g.i - n; i <= g.i + n; i += 1) {
        for (let j = g.j - n; j <= g.j + n; j += 1) {
          const k = maO(i, j);
          if (daTai.has(k) || dangTai.has(k)) continue;
          const [cx, cz] = tam({ i, j });
          const [dx, dz] = [cx - x, cz - z];
          const kc = Math.hypot(dx, dz);
          if (kc > t.rTai) continue;
          can.push({ o: { i, j }, diem: kc - 0.5 * t.canh * (kc > 0 ? (dx * hx + dz * hz) / kc : 0) });
        }
      }
      can.sort((a, b) => a.diem - b.diem);
      let bat = 0;
      for (const { o } of can.slice(0, moiKhung)) {
        const k = maO(o.i, o.j);
        const huy = new AbortController();
        dangTai.set(k, { o, huy });
        bat += 1;
        t.tai(o, huy.signal).then((du) => {
          if (huy.signal.aborted || dangTai.get(k)?.huy !== huy) { t.huy(o, du); return; }
          dangTai.delete(k);
          daTai.set(k, { o, du });
        }, () => { if (dangTai.get(k)?.huy === huy) dangTai.delete(k); });
      }
      return bat;
    },
    soDaTai: () => daTai.size,
    soDangTai: () => dangTai.size,
    co: (i: number, j: number) => daTai.has(maO(i, j)),
    /** Hủy hết (đổi mức đồ họa / rời trang). */
    xoaHet(): void {
      for (const v of daTai.values()) t.huy(v.o, v.du);
      for (const v of dangTai.values()) v.huy.abort();
      daTai.clear();
      dangTai.clear();
    },
  };
};
