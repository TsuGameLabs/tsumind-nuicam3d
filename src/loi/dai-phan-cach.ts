/**
 * DẢI PHÂN CÁCH (đợt 9 Q10 - Z4 "dải bồn hoa ngăn hai làn xe máy một chiều", Y20 "kiểu ngăn cách: hàng rào di động / rào sắt / bồn bê
 * tông cây lớn / cây kiểng nhỏ") - phần THUẦN. Mặt cắt ngang của tuyến (studio) có thêm `phanCach`: kiểu + vị trí (GIỮA tim đường, hoặc
 * HAI BÊN mép lòng đường - ngăn với làn xe máy song song / vỉa hè) + bề rộng. Trò chơi dựng thành lưới (màu theo đỉnh) chạy suốt tuyến,
 * đồng thời là vật cản (xe không băng qua).
 */
import { noiVao } from './mang';
export const KIEU_PHAN_CACH = ['bon-hoa', 'bon-cay-lon', 'cay-kieng', 'rao-sat', 'rao-di-dong'] as const;
export type KieuPhanCach = (typeof KIEU_PHAN_CACH)[number];
export const NHAN_PHAN_CACH: Record<KieuPhanCach, string> = {
  'bon-hoa': 'Dải bồn hoa', 'bon-cay-lon': 'Bồn bê tông cây lớn', 'cay-kieng': 'Cây kiểng nhỏ', 'rao-sat': 'Rào sắt', 'rao-di-dong': 'Hàng rào di động',
};
export interface PhanCach { kieu: KieuPhanCach; viTri: 'giua' | 'hai-ben'; rong?: number }
/** Bề rộng mặc định (m), chiều cao (m), màu thành / màu mặt trên / màu điểm xen (hoa, sọc). */
export const THONG_SO_PC: Record<KieuPhanCach, { rong: number; cao: number; thanh: number[]; tren: number[]; xen: number[] | null }> = {
  'bon-hoa': { rong: 1.2, cao: 0.35, thanh: [0.72, 0.71, 0.66], tren: [0.24, 0.42, 0.18], xen: [0.86, 0.25, 0.42] },
  'bon-cay-lon': { rong: 1.6, cao: 0.6, thanh: [0.66, 0.65, 0.6], tren: [0.17, 0.33, 0.13], xen: [0.22, 0.4, 0.16] },
  'cay-kieng': { rong: 0.8, cao: 0.55, thanh: [0.2, 0.38, 0.16], tren: [0.26, 0.48, 0.2], xen: [0.95, 0.78, 0.2] },
  'rao-sat': { rong: 0.12, cao: 0.95, thanh: [0.2, 0.22, 0.25], tren: [0.3, 0.32, 0.35], xen: null },
  'rao-di-dong': { rong: 0.3, cao: 1.0, thanh: [0.9, 0.9, 0.9], tren: [0.85, 0.15, 0.12], xen: [0.85, 0.15, 0.12] },
};
export const laPhanCach = (v: unknown): v is PhanCach => {
  if (!v || typeof v !== 'object') return false;
  const o = v as PhanCach;
  return (KIEU_PHAN_CACH as readonly string[]).includes(o.kieu) && (o.viTri === 'giua' || o.viTri === 'hai-ben')
    && (o.rong === undefined || (typeof o.rong === 'number' && o.rong >= 0.1 && o.rong <= 6));
};

/** Độ lệch (m) của dải so với tim đường theo bề rộng lòng đường `rongDuong`: giữa -> [0]; hai bên -> [-(a + w/2), +(a + w/2)]. THUẦN. */
export const lechDai = (pc: PhanCach, rongDuong: number): number[] => {
  const w = pc.rong ?? THONG_SO_PC[pc.kieu].rong;
  return pc.viTri === 'giua' ? [0] : [-(rongDuong / 2 + w / 2), rongDuong / 2 + w / 2];
};

/**
 * Lưới hộp chạy dọc tuyến `diem` ở độ lệch `lech`: mỗi đoạn một hộp (2 mặt bên + mặt trên + 2 đầu), mặt quay RA NGOÀI. Màu theo
 * đỉnh; kiểu có `xen` thì mặt trên đổi màu từng quãng 0,6 m (hoa / sọc rào). Bỏ đoạn ngắn hơn 0,2 m. Trả tam giác liền (x, y, z).
 * `bo` = bỏ qua quãng gần nút giao (đầu đoạn s tính từ đầu tuyến). THUẦN.
 */
export const dungDaiPhanCach = (
  diem: ReadonlyArray<[number, number]>, pc: PhanCach, rongDuong: number, caoTai: (x: number, z: number) => number, bo?: (s: number) => boolean,
): { vt: number[]; mau: number[] } => {
  const ts = THONG_SO_PC[pc.kieu];
  const w = pc.rong ?? ts.rong;
  const vt: number[] = []; const mau: number[] = [];
  const tg = (a: number[], b: number[], c: number[], m: number[]) => { vt.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let k = 0; k < 3; k += 1) noiVao(mau, m); };
  const tu = (a: number[], b: number[], c: number[], d: number[], m: number[]) => { tg(a, b, c, m); tg(a, c, d, m); };
  let s0 = 0;
  for (const lech of lechDai(pc, rongDuong)) {
    s0 = 0;
    for (let i = 0; i + 1 < diem.length; i += 1) {
      const [ax, az] = diem[i]; const [bx, bz] = diem[i + 1];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.2) { s0 += L; continue; }
      const [tx, tz] = [(bx - ax) / L, (bz - az) / L];
      const [nx, nz] = [-tz, tx];
      const buoc = ts.xen ? 0.6 : Math.min(L, 4);
      for (let s = 0; s < L - 1e-6; s += buoc) {
        const s1 = Math.min(L, s + buoc);
        if (bo?.(s0 + s)) continue;
        const p = (u: number, o: number, y: number) => [ax + tx * u + nx * (lech + o), y, az + tz * u + nz * (lech + o)];
        const y0 = Math.min(caoTai(ax + tx * s, az + tz * s), caoTai(ax + tx * s1, az + tz * s1)) - 0.05;
        const yt = Math.max(caoTai(ax + tx * s, az + tz * s), caoTai(ax + tx * s1, az + tz * s1)) + 0.15 + ts.cao;
        const tren = ts.xen && Math.floor((s0 + s) / 0.6) % 3 === 0 ? ts.xen : ts.tren;
        const [l, r] = [-w / 2, w / 2];
        // Mặt bên phải (+n), trái (-n), mặt trên, hai đầu - thứ tự đỉnh cho pháp tuyến hướng ra ngoài.
        tu(p(s, r, y0), p(s1, r, y0), p(s1, r, yt), p(s, r, yt), ts.thanh);
        tu(p(s1, l, y0), p(s, l, y0), p(s, l, yt), p(s1, l, yt), ts.thanh);
        tu(p(s, l, yt), p(s, r, yt), p(s1, r, yt), p(s1, l, yt), tren);
        tu(p(s, l, y0), p(s, r, y0), p(s, r, yt), p(s, l, yt), ts.thanh);
        tu(p(s1, r, y0), p(s1, l, y0), p(s1, l, yt), p(s1, r, yt), ts.thanh);
      }
      s0 += L;
    }
  }
  return { vt, mau };
};
