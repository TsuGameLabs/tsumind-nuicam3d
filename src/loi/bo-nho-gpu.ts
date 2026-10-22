/**
 * ƯỚC BỘ NHỚ GPU + ĐỐI CHIẾU KPI (kế hoạch O, phase O1 ngày 22/10/2026) - phần THUẦN.
 *
 * WebGL không cho đọc bộ nhớ GPU thật; ước bằng cách cộng byte mọi thứ đã TẢI LÊN GPU: bộ đệm đỉnh / chỉ số (byteLength của mảng),
 * kết cấu (rộng x cao x byte/điểm ảnh, x4/3 nếu có mipmap, x6 nếu là cube), bóng (bản đồ độ sâu) và khung vẽ (màu + độ sâu, nhân số
 * mẫu MSAA). Sai số cỡ +-20 % so với trình điều khiển (căn lề, nén nội bộ) - đủ để so trước / sau và đối chiếu trần KPI.
 * Dùng chung: bài đo `tools/thu/do-hieu-nang.mjs` (O1, O8) và bảng ngân sách cả cảnh của studio (O7).
 */
import type { MucDoHoa } from './chat-luong';

export interface KetCauGpu {
  rong: number;
  cao: number;
  /** Byte mỗi điểm ảnh (RGBA8 = 4; nén khối thì truyền byte trung bình, vd ASTC 4x4 = 1, ETC2 RGB = 0,5). */
  bytePx?: number;
  mipmap?: boolean;
  /** Số mặt (cube = 6) hoặc số lớp (mảng / 3D). */
  lop?: number;
}

export interface KhungVeGpu {
  rong: number;
  cao: number;
  /** Số mẫu MSAA của khung vẽ mặc định (antialias = 4 ở hầu hết trình duyệt, 0/1 = tắt). */
  mau?: number;
}

export interface DauVaoBoNho {
  /** byteLength của từng bộ đệm (đã khử trùng lặp theo mảng - bộ đệm xen kẽ chỉ tính một lần). */
  boDem: number[];
  ketCau: KetCauGpu[];
  /** Kích thước từng bản đồ bóng (độ sâu 4 byte; đèn điểm của three.js xếp 6 mặt vào một ảnh 4:2). */
  bong?: Array<{ rong: number; cao: number }>;
  khungVe?: KhungVeGpu;
}

export interface BoNhoGpu { boDem: number; ketCau: number; bong: number; khungVe: number; tong: number }

/** Byte một kết cấu trên GPU. Kích thước không hợp lệ (ảnh chưa nạp) = 0. */
export const byteKetCau = (k: KetCauGpu): number => {
  if (!(k.rong > 0) || !(k.cao > 0)) return 0;
  const goc = k.rong * k.cao * (k.bytePx ?? 4) * (k.lop ?? 1);
  return Math.round(k.mipmap ? (goc * 4) / 3 : goc);
};

/**
 * Khung vẽ mặc định: bộ đệm trước + sau (2 x RGBA8) + độ sâu / stencil (4 byte); có MSAA thì thêm bộ đệm đa mẫu (màu + độ sâu) x số mẫu.
 */
export const byteKhungVe = (k: KhungVeGpu): number => {
  const px = Math.max(0, k.rong) * Math.max(0, k.cao);
  const mau = k.mau && k.mau > 1 ? k.mau : 0;
  return px * (4 * 2 + 4) + px * mau * (4 + 4);
};

export const uocBoNhoGpu = (v: DauVaoBoNho): BoNhoGpu => {
  let boDem = 0;
  for (const b of v.boDem) boDem += b > 0 ? b : 0;
  let ketCau = 0;
  for (const k of v.ketCau) ketCau += byteKetCau(k);
  let bong = 0;
  for (const b of v.bong ?? []) bong += byteKetCau(b);
  const khungVe = v.khungVe ? byteKhungVe(v.khungVe) : 0;
  return { boDem, ketCau, bong, khungVe, tong: boDem + ketCau + bong + khungVe };
};

/** Byte mỗi điểm ảnh theo (định dạng, kiểu) của three.js - số nguyên của hằng THREE để lõi không phụ thuộc three.js. */
export const bytePxTheoDinhDang = (dinhDang: number, kieu: number): number => {
  // three.js 0.170: RGBAFormat 1023, RGBFormat (bỏ), RedFormat 1028, RGFormat 1030, DepthFormat 1026; UnsignedByteType 1009,
  // HalfFloatType 1016, FloatType 1015. Nén khối (>= 33776): ước 1 byte / điểm ảnh (BC3 / ETC2 RGBA / ASTC 4x4), BC1 / ETC1 0,5.
  if (dinhDang >= 33776) return dinhDang === 33776 || dinhDang === 33777 || dinhDang === 36196 || dinhDang === 37492 ? 0.5 : 1;
  const kenh = dinhDang === 1028 || dinhDang === 1026 ? 1 : dinhDang === 1030 ? 2 : 4;
  const byteKenh = kieu === 1015 ? 4 : kieu === 1016 ? 2 : 1;
  return kenh * byteKenh;
};

/** KPI mục 1 tài liệu kỹ thuật 21/10 (kế hoạch O mục 1.2). Trần (<=) trừ FPS là sàn (>=). */
export interface KpiMuc { fps: number; ttiGiay: number; taiDauMB: number; luotVe: number; tamGiac: number; gpuMB: number }

export const KPI: Record<MucDoHoa, KpiMuc> = {
  thap: { fps: 30, ttiGiay: 5, taiDauMB: 5, luotVe: 100, tamGiac: 150_000, gpuMB: 150 },
  vua: { fps: 45, ttiGiay: 3, taiDauMB: 8, luotVe: 200, tamGiac: 400_000, gpuMB: 300 },
  cao: { fps: 60, ttiGiay: 2, taiDauMB: 12, luotVe: 300, tamGiac: 1_000_000, gpuMB: 500 },
};

export type SoDoKpi = Partial<KpiMuc>;
export interface KetQuaKpi { chiTieu: keyof KpiMuc; doDuoc: number; tran: number; dat: boolean; /** doDuoc / tran (FPS: tran / doDuoc) - > 1 là vượt. */ tiLe: number }

/** Đối chiếu số đo với KPI của mức; bỏ qua chỉ tiêu không đo (undefined / NaN). */
export const doiChieuKpi = (muc: MucDoHoa, d: SoDoKpi): KetQuaKpi[] => {
  const tran = KPI[muc];
  const ra: KetQuaKpi[] = [];
  for (const chiTieu of Object.keys(tran) as Array<keyof KpiMuc>) {
    const x = d[chiTieu];
    if (x === undefined || !Number.isFinite(x)) continue;
    const t = tran[chiTieu];
    const san = chiTieu === 'fps';
    const tiLe = san ? (x > 0 ? t / x : Infinity) : x / t;
    ra.push({ chiTieu, doDuoc: x, tran: t, dat: san ? x >= t : x <= t, tiLe: Math.round(tiLe * 100) / 100 });
  }
  return ra;
};

/**
 * Thời gian TẢI qua mạng (giây) của `byte` theo hồ sơ mạng: số vòng khứ hồi mở kết nối + byte / băng thông. Chỉ phần MẠNG của TTI -
 * phần CPU (phân tích JS, dựng cảnh) đo ở máy thật. Hồ sơ "4G" = 9 Mb/s, 170 ms (DevTools "Fast 4G"); "4G chậm" = 1,6 Mb/s, 150 ms
 * (Lighthouse di động).
 */
export const HO_SO_MANG = { '4g': { mbps: 9, rttMs: 170 }, '4g-cham': { mbps: 1.6, rttMs: 150 } } as const;
export const giayTaiMang = (byte: number, hoSo: { mbps: number; rttMs: number }, soVongKetNoi = 4): number =>
  Math.round(((soVongKetNoi * hoSo.rttMs) / 1000 + (byte * 8) / (hoSo.mbps * 1e6)) * 100) / 100;
