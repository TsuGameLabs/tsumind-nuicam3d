/**
 * MỨC ĐỒ HOẠ (Giai đoạn 1, mục 10 - nguyên tắc N4 "chạy được trên thiết bị yếu") - phần THUẦN.
 *
 * Ba mức + "Tự động". Tự động = đoán mức ban đầu từ cấu hình máy, rồi HẠ một bậc mỗi khi tốc độ khung hình trung bình
 * dưới ngưỡng trong vài giây liền (không tự nâng lại: nâng rồi tụt là giật theo chu kỳ). Người dùng chọn tay thì giữ nguyên.
 */
export type MucDoHoa = 'thap' | 'vua' | 'cao';
export type LuaChon = MucDoHoa | 'tu-dong';

export interface ThamSoDoHoa {
  /** Trần tỉ lệ điểm ảnh (devicePixelRatio bị kẹp tới đây). */
  tiLeDiemAnh: number;
  /** Hệ số nhân khoảng cách đổi mức chi tiết địa hình (nhỏ = thưa sớm hơn). */
  heSoLod: number;
  /** Tầm nhìn xa của sương mù (mét). */
  tamNhin: number;
  /** Tầm hiện nhãn địa danh (mét). */
  tamNhan: number;
  /** Tầm vẽ cây (mét) - tính từ tâm ô địa hình. */
  tamCay: number;
}

export const THAM_SO: Record<MucDoHoa, ThamSoDoHoa> = {
  thap: { tiLeDiemAnh: 1, heSoLod: 0.45, tamNhin: 5000, tamNhan: 1200, tamCay: 220 },
  vua: { tiLeDiemAnh: 1.5, heSoLod: 1, tamNhin: 9000, tamNhan: 2500, tamCay: 520 },
  cao: { tiLeDiemAnh: 2, heSoLod: 1.7, tamNhin: 14000, tamNhan: 4000, tamCay: 1200 },
};

/**
 * Đợt 9 Q1 (Z18): tên địa danh TRÊN KHÔNG (nhãn nổi trên cột mốc) - công tắc trong Cài đặt > Giao diện; đồ họa Thấp thì TỰ TẮT (máy
 * yếu: mỗi nhãn là một lượt vẽ trong suốt không kiểm chiều sâu). Trả tầm hiện nhãn (mét, 0 = ẩn hết). THUẦN.
 */
export const tamNhanTrenKhong = (bat: boolean, muc: MucDoHoa): number => (bat && muc !== 'thap' ? THAM_SO[muc].tamNhan : 0);
export const KHOA_TEN_TREN_KHONG = 'ban-do-3d.ten-tren-khong';

export const NHAN_MUC: Record<LuaChon, string> = { 'tu-dong': 'Tự động', thap: 'Thấp', vua: 'Vừa', cao: 'Cao' };

const THU_TU: MucDoHoa[] = ['thap', 'vua', 'cao'];

export interface CauHinhMay { soLoi?: number; boNhoGb?: number; camUng?: boolean }

/** Đoán mức ban đầu. Thiếu thông tin (trình duyệt không khai) thì chọn "vừa". */
export const doanMuc = (m: CauHinhMay): MucDoHoa => {
  const loi = m.soLoi ?? 4;
  const nho = m.boNhoGb ?? 4;
  if (loi <= 2 || nho <= 2) return 'thap';
  if (m.camUng) return loi >= 8 && nho >= 6 ? 'vua' : 'thap';
  return loi >= 8 && nho >= 8 ? 'cao' : 'vua';
};

export const hopLe = (x: unknown): x is LuaChon => x === 'tu-dong' || x === 'thap' || x === 'vua' || x === 'cao';

/** Ngưỡng hạ bậc: trung bình dưới 24 khung/giây trong 4 giây liền. */
const NGUONG_FPS = 24;
const SO_GIAY = 4;

export interface BoTuDong {
  /** Gọi mỗi giây với số khung/giây vừa đo. Trả mức MỚI khi cần hạ, không thì `null`. */
  ghi: (fps: number) => MucDoHoa | null;
  muc: () => MucDoHoa;
  /** Đặt mức từ ngoài (đợt 9 Q4: đo 5 giây đầu) - các lần hạ sau tính tiếp từ mức này. */
  datMuc: (m: MucDoHoa) => void;
}

export const taoBoTuDong = (banDau: MucDoHoa): BoTuDong => {
  let muc = banDau;
  let mau: number[] = [];
  return {
    muc: () => muc,
    datMuc(m) { muc = m; mau = []; },
    ghi(fps) {
      mau.push(fps);
      if (mau.length < SO_GIAY) return null;
      const tb = mau.reduce((a, b) => a + b, 0) / mau.length;
      mau = [];
      const i = THU_TU.indexOf(muc);
      if (tb >= NGUONG_FPS || i === 0) return null;
      muc = THU_TU[i - 1];
      return muc;
    },
  };
};
