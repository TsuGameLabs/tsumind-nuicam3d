/** ĐIỂM THAM QUAN (Giai đoạn 1) - phần THUẦN. Dữ liệu hiện là danh sách TẠM từ OpenStreetMap (`tools/geo/dung-osm.mjs`). */
import { laCongKhu } from './cong-trinh';
export type LoaiPoi = 'tham-quan' | 'tin-nguong' | 'dinh-nui' | 'diem-ngam' | 'di-tich' | 'moc' | 'tram-kiem-soat' | 'co-quan' | 'cong-an' | 'y-te' | 'truong-hoc' | 'cho';

/** Kiểu công trình của một cơ quan, đơn vị (máy chủ: `cms.don_vi_3d.kieu_cong_trinh`, cột kế thừa từ dữ liệu nguồn trước 17/10/2026). */
export type KieuCongTrinh = 'tru-so' | 'cong-an' | 'y-te' | 'truong-hoc' | 'cho' | 'chua-khmer' | 'chua' | 'khac';

export interface NguoiLienHe { hoTen: string; chucVu: string | null; sdt: string | null }

/** Một cơ quan, đơn vị đặt tại điểm này. Liên lạc CHỈ có khi cán bộ đã bật riêng cho đơn vị đó - máy chủ lọc, trang không tự giấu. */
export interface DonViTaiDiem { /** E2d: mã đơn vị ở D1 (để khớp liên kết tòa nhà). */ ma?: string; ten: string; gioLamViec: string | null; moTa: string | null; sdt: string | null; nhanSu: NguoiLienHe[] }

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
  /** Đợt 9 Q17: ảnh (khóa R2 qua /api/tep/) + nhãn do studio đặt. */
  anh?: string | null;
  nhan?: string[];
  /** Chỉ có ở điểm là CƠ QUAN, ĐƠN VỊ: kiểu công trình, địa chỉ và các đơn vị làm việc tại điểm này (cùng tòa nhà gộp một điểm). */
  kieu?: KieuCongTrinh;
  diaChi?: string | null;
  donVi?: DonViTaiDiem[];
  /** Đợt 9 Q8 (Y8): biển cổng - "tên trên cổng" + khóa logo của đơn vị đứng đầu tại điểm (studio `#don-vi`). */
  cong?: { ten: string | null; logo: string | null };
  /** E2d: tòa nhà điểm này gắn vào (studio) - khung chân tòa + cao để trò chơi tô sáng; mọi đơn vị cùng tòa gộp vào điểm này. */
  toa?: { id: string; vong: Array<[number, number]>; cao: number };
}

export const NHAN_LOAI: Record<LoaiPoi, string> = {
  'tham-quan': 'Điểm tham quan', 'tin-nguong': 'Cơ sở tín ngưỡng', 'dinh-nui': 'Đỉnh núi', 'diem-ngam': 'Điểm ngắm cảnh', 'di-tich': 'Di tích', moc: 'Mốc', 'tram-kiem-soat': 'Trạm kiểm soát',
  'co-quan': 'Cơ quan, đơn vị', 'cong-an': 'Công an', 'y-te': 'Cơ sở y tế', 'truong-hoc': 'Trường học', cho: 'Chợ',
};

/** Loại địa danh của một kiểu công trình: chùa về "cơ sở tín ngưỡng", kiểu chưa rõ về "cơ quan, đơn vị". */
export const LOAI_THEO_KIEU: Record<KieuCongTrinh, LoaiPoi> = {
  'tru-so': 'co-quan', 'cong-an': 'cong-an', 'y-te': 'y-te', 'truong-hoc': 'truong-hoc', cho: 'cho', 'chua-khmer': 'tin-nguong', chua: 'tin-nguong', khac: 'co-quan',
};

export const MAU_LOAI: Record<LoaiPoi, string> = {
  'tham-quan': '#f59e0b', 'tin-nguong': '#e11d48', 'dinh-nui': '#7c3aed', 'diem-ngam': '#0ea5e9', 'di-tich': '#b45309', moc: '#64748b', 'tram-kiem-soat': '#be123c',
  'co-quan': '#2563eb', 'cong-an': '#15803d', 'y-te': '#dc2626', 'truong-hoc': '#0d9488', cho: '#ea580c',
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
  ds.find((p) => laCongKhu(p.ten)) ?? [...ds].sort((a, b) => a.cao - b.cao)[0] ?? null;
