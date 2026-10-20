/**
 * MẶT NƯỚC (Giai đoạn 1) - phần THUẦN. Hồ lấy từ OpenStreetMap (`tools/geo/dung-osm.mjs`).
 *
 * VÌ SAO PHẢI "KHOÉT LÒNG HỒ": dữ liệu độ cao Copernicus là mô hình BỀ MẶT - trên mặt hồ nó ghi chính mực nước, nên lòng hồ
 * phẳng lì ngang mặt nước và nhân vật sẽ đi bộ trên mặt hồ. Không có dữ liệu đo sâu mở nào cho các hồ này, nên lòng hồ được
 * dựng GIẢ ĐỊNH: sâu dần từ bờ (1 m sâu cho mỗi 12 m cách bờ), tối đa `SAU_TOI_DA`. Chỉ áp cho hồ đủ lớn so với bước lưới
 * 30 m; ao nhỏ vẫn là mặt nước nông lội được.
 *
 * Người dùng chốt 12/10/2026: nước sâu thì BƠI ĐƯỢC (mục 7.2). Ngưỡng bơi: sâu hơn `SAU_BOI`.
 */
import type { DiaHinh } from './dia-hinh';
import { lonNhat, nhoNhat } from './mang';

export interface Ho {
  osm: number;
  ten: string | null;
  dienTich: number;
  /** Mực nước (mét). */
  muc: number;
  /** Điểm bên trong xa bờ nhất (tâm hình học của đa giác lõm có thể nằm ngoài). */
  tam: [number, number];
  vong: Array<[number, number]>;
}

export const SAU_TOI_DA = 4;
export const SAU_BOI = 1.3;
const DIEN_TICH_KHOET = 20000;

const trongVong = (v: Array<[number, number]>, x: number, z: number): boolean => {
  let t = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [xi, zi] = v[i];
    const [xj, zj] = v[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) t = !t;
  }
  return t;
};

const cachBo = (v: Array<[number, number]>, x: number, z: number): number => {
  let min = Infinity;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [ax, az] = v[j];
    const [bx, bz] = v[i];
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    min = Math.min(min, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return min;
};

interface HoCoHop extends Ho { hop: [number, number, number, number] }

export interface LopNuoc {
  ho: Ho[];
  /** Mực nước tại (x, z) nếu điểm nằm trong một hồ; ngoài hồ trả `null`. */
  mucTai: (x: number, z: number) => number | null;
}

export const taoLopNuoc = (ho: Ho[]): LopNuoc => {
  const ds: HoCoHop[] = ho.map((h) => ({
    ...h,
    hop: [nhoNhat(h.vong.map((p) => p[0])), nhoNhat(h.vong.map((p) => p[1])), lonNhat(h.vong.map((p) => p[0])), lonNhat(h.vong.map((p) => p[1]))],
  }));
  return {
    ho,
    mucTai(x, z) {
      for (const h of ds) {
        if (x < h.hop[0] || z < h.hop[1] || x > h.hop[2] || z > h.hop[3]) continue;
        if (trongVong(h.vong, x, z)) return h.muc;
      }
      return null;
    },
  };
};

/** Khoét lòng các hồ lớn vào lưới độ cao (SỬA TẠI CHỖ `d.cao`). Trả số nút lưới đã hạ. Gọi TRƯỚC khi dựng lưới hiển thị và vật lý. */
export const khoetLongHo = (d: DiaHinh, ho: Ho[]): number => {
  let n = 0;
  for (const h of ho) {
    if (h.dienTich < DIEN_TICH_KHOET) continue;
    const xs = h.vong.map((p) => p[0]);
    const zs = h.vong.map((p) => p[1]);
    const c0 = Math.max(0, Math.floor((nhoNhat(xs) - d.x0) / d.buoc));
    const c1 = Math.min(d.cot - 1, Math.ceil((lonNhat(xs) - d.x0) / d.buoc));
    const r0 = Math.max(0, Math.floor((nhoNhat(zs) - d.z0) / d.buoc));
    const r1 = Math.min(d.hang - 1, Math.ceil((lonNhat(zs) - d.z0) / d.buoc));
    for (let r = r0; r <= r1; r += 1) {
      for (let c = c0; c <= c1; c += 1) {
        const x = d.x0 + c * d.buoc;
        const z = d.z0 + r * d.buoc;
        if (!trongVong(h.vong, x, z)) continue;
        const sau = Math.min(SAU_TOI_DA, cachBo(h.vong, x, z) / 12);
        const day = h.muc - sau;
        if (day < d.cao[r * d.cot + c]) { d.cao[r * d.cot + c] = day; n += 1; }
      }
    }
  }
  return n;
};
