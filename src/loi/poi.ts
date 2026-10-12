/** ĐIỂM THAM QUAN (Giai đoạn 1) - phần THUẦN. Dữ liệu hiện là danh sách TẠM từ OpenStreetMap (`tools/geo/dung-osm.mjs`). */
export type LoaiPoi = 'tham-quan' | 'tin-nguong' | 'dinh-nui' | 'diem-ngam' | 'di-tich';

export interface Poi {
  ma: string;
  ten: string;
  loai: LoaiPoi;
  x: number;
  z: number;
  /** Độ cao địa hình tại điểm (mét). */
  cao: number;
  doCao: number | null;
  /** Đoạn giới thiệu (chữ trơn) và liên kết bài viết - chỉ có ở danh sách chính thức từ máy chủ. */
  moTa?: string | null;
  lienKet?: string | null;
}

export const NHAN_LOAI: Record<LoaiPoi, string> = {
  'tham-quan': 'Điểm tham quan', 'tin-nguong': 'Cơ sở tín ngưỡng', 'dinh-nui': 'Đỉnh núi', 'diem-ngam': 'Điểm ngắm cảnh', 'di-tich': 'Di tích',
};

export const MAU_LOAI: Record<LoaiPoi, string> = {
  'tham-quan': '#f59e0b', 'tin-nguong': '#e11d48', 'dinh-nui': '#7c3aed', 'diem-ngam': '#0ea5e9', 'di-tich': '#b45309',
};

/** Điểm gần nhất trong bán kính `banKinh` (mét), hoặc `null`. */
export const poiGanNhat = (ds: Poi[], x: number, z: number, banKinh: number): Poi | null => {
  let gan: Poi | null = null;
  let min = banKinh;
  for (const p of ds) {
    const k = Math.hypot(p.x - x, p.z - z);
    if (k <= min) { min = k; gan = p; }
  }
  return gan;
};

/** Điểm xuất phát: cổng khu du lịch nếu có trong dữ liệu, không thì điểm tham quan thấp nhất (dễ tới), không thì `null`. */
export const diemXuatPhat = (ds: Poi[]): Poi | null =>
  ds.find((p) => /lâm viên|khu du lịch|kdl/i.test(p.ten)) ?? [...ds].sort((a, b) => a.cao - b.cao)[0] ?? null;
