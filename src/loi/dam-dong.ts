/**
 * ĐÁM ĐÔNG TỰ ĐỘNG (đợt 13/10/2026, Phase 5) - phần THUẦN: máy trạng thái của một người đi bộ tự động. Họ lang thang quanh "nhà"
 * (một địa danh), gặp nhau thì dừng lại chào / trò chuyện bằng một cử chỉ rồi đi tiếp; thấy xe của người chơi lao tới thì giật mình
 * và bước vội tránh ra; người chơi đi bộ lại gần thì vẫy tay chào. Không vật lý, không tìm đường - chỉ đủ để cảnh có sinh khí.
 */
import { DAI_CU_CHI, type CuChi } from './nhan-vat-that';
import { doQuat } from './ne-vat-can';

export type TrangThaiNguoi = 'di' | 'dung' | 'voi' | CuChi | 'ke-chuyen' | 'bat-ngo' | 'cuoi-lon' | 'vay-xa';

export interface NguoiTuDong {
  x: number; z: number; nhaX: number; nhaZ: number;
  /** Hướng đang quay mặt / đang đi: (sin, cos) = (x, z). */
  huong: number;
  trangThai: TrangThaiNguoi;
  /** Giây còn lại của trạng thái hiện tại. */
  con: number;
  /** Giây còn phải chờ trước khi lại làm cử chỉ (không chào nhau liên tục). */
  nghi: number;
  /** Bên đang né vật cản (+1 / -1, 0 = không né) - đợt 8 P3. */
  benNe?: number;
}

export const BAN_KINH_NHA = 25;
export const TOC_DI = 1.3;
export const TOC_VOI = 2.6;
/** Hai người cách nhau dưới ngần này mét là "gặp nhau". */
export const TAM_GAP = 1.7;
/** Xe của người chơi tới gần dưới ngần này mét (và đang chạy) thì giật mình. */
export const TAM_GIAT_MINH = 5;
export const TAM_CHAO = 2.2;

const CU_CHI_GAP: CuChi[] = ['vay-tay', 'noi-chuyen', 'noi-chuyen', 'gai-dau', 'nhin-quanh'];
/** Cử chỉ khi gặp nhau, chọn theo số ngẫu nhiên trong [0, 1) - trò chuyện hay gặp nhất. */
export const cuChiGapNhau = (r: number): CuChi => CU_CHI_GAP[Math.min(CU_CHI_GAP.length - 1, Math.floor(Math.max(0, r) * CU_CHI_GAP.length))];

export const dangCuChi = (t: TrangThaiNguoi): t is CuChi => t in DAI_CU_CHI;
const batCuChi = (n: NguoiTuDong, c: CuChi, nhin: number): void => { n.trangThai = c; n.con = DAI_CU_CHI[c]; n.huong = nhin; n.nghi = 14; };

export interface NguoiChoi { x: number; z: number; laiXe: boolean; /** Tốc độ hiện tại (m/giây). */ toc: number }

/**
 * Một nhịp của một người: phản ứng với người chơi, hết giờ thì đổi trạng thái, đang đi thì bước. Trả `true` nếu vừa GIẬT MÌNH
 * (cho phép thử / âm thanh). `ngauNhien` trả số trong [0, 1).
 */
export const buocNguoi = (
  n: NguoiTuDong, dt: number, ngauNhien: () => number, cam: (x: number, z: number, tuX?: number, tuZ?: number) => boolean, nc: NguoiChoi | null,
): boolean => {
  n.con -= dt;
  n.nghi = Math.max(0, n.nghi - dt);
  let giat = false;
  if (nc) {
    const kc = Math.hypot(nc.x - n.x, nc.z - n.z);
    const nhin = Math.atan2(nc.x - n.x, nc.z - n.z);
    if (nc.laiXe && nc.toc > 1.5 && kc < TAM_GIAT_MINH && n.trangThai !== 'giat-minh' && n.trangThai !== 'voi') {
      // Xe lao tới: giật mình quay nhìn, xong thì bước vội ra xa (xem nhánh hết giờ bên dưới).
      batCuChi(n, 'giat-minh', nhin);
      giat = true;
    } else if (!nc.laiXe && kc < TAM_CHAO && n.nghi === 0 && !dangCuChi(n.trangThai)) {
      batCuChi(n, 'vay-tay', nhin);
    }
  }
  if (n.con <= 0) {
    if (n.trangThai === 'giat-minh' && nc) {
      // Tránh ra: quay lưng lại người chơi, chếch một bên.
      n.trangThai = 'voi';
      n.huong = Math.atan2(n.x - nc.x, n.z - nc.z) + (ngauNhien() - 0.5) * 1.2;
      n.con = 2.5;
    } else if (n.trangThai === 'di' || n.trangThai === 'voi') {
      // Một phần ba thời gian đứng nghỉ.
      n.trangThai = ngauNhien() < 0.35 ? 'dung' : 'di';
      n.huong += (ngauNhien() - 0.5) * 2.4;
      n.con = n.trangThai === 'dung' ? 1.5 + ngauNhien() * 3 : 2 + ngauNhien() * 5;
    } else {
      n.trangThai = 'di';
      n.huong += (ngauNhien() - 0.5) * 2.4;
      n.con = 2 + ngauNhien() * 5;
    }
  }
  // Đang rảo bước tới người quen (gọi nhau từ xa - `doi-song.ts`) thì nơi đó lo bước đi.
  if ((n.trangThai === 'di' || n.trangThai === 'voi') && (n as { toiGap?: number }).toiGap === undefined) {
    // Ra quá xa nhà thì quay về.
    if (Math.hypot(n.x - n.nhaX, n.z - n.nhaZ) > BAN_KINH_NHA && n.trangThai === 'di') n.huong = Math.atan2(n.nhaX - n.x, n.nhaZ - n.z);
    const v = n.trangThai === 'voi' ? TOC_VOI : TOC_DI;
    // Đợt 3 Phase 10: `cam` = chỗ KHÔNG được đi (nước, lòng đường, nhà). Bước tới chỗ cấm thì LÁI NÉ sang hướng gần nhất còn đi được;
    // đang đứng sẵn ở chỗ cấm (vừa sinh ra trên đường) thì cho đi để thoát ra.
    // Đợt 8 P3 (Y18): dò QUẠT xa 1,1 m (rẽ TRƯỚC khi chạm tường) và nhớ bên đang né (`benNe`) - hết lắc qua lắc lại tại chỗ.
    const daCam = cam(n.x, n.z);
    const kq = doQuat(n.x, n.z, n.huong, Math.max(v * dt + 0.35, 1.1), (x, z, tx, tz) => daCam || !cam(x, z, tx, tz), n.benNe ?? 0);
    if (kq === null) { n.huong += Math.PI; n.benNe = 0; n.con = Math.max(n.con, 1.5); }
    else {
      n.huong = kq.huong; n.benNe = kq.ben;
      const [bx, bz] = [n.x + Math.sin(kq.huong) * v * dt, n.z + Math.cos(kq.huong) * v * dt];
      // Bước thật cũng phải đi được (dò xa đúng nhưng bước có thể cắt góc tường) - không thì đứng yên khung này.
      if (daCam || !cam(bx, bz, n.x, n.z)) { n.x = bx; n.z = bz; }
    }
  }
  return giat;
};

/**
 * Cho từng cặp người đang đi gặp nhau (cách dưới `TAM_GAP`, cả hai đã hết thời gian nghỉ): dừng lại, quay mặt vào nhau, làm một cử
 * chỉ. Trả số cặp vừa bắt đầu. Danh sách chỉ gồm người đang hoạt động (trong tầm người chơi) nên phép so đôi là rẻ.
 */
export const xuLyGapNhau = (ds: NguoiTuDong[], ngauNhien: () => number): number => {
  let so = 0;
  for (let i = 0; i < ds.length; i += 1) {
    const a = ds[i];
    if (a.nghi > 0 || (a.trangThai !== 'di' && a.trangThai !== 'dung')) continue;
    for (let k = i + 1; k < ds.length; k += 1) {
      const b = ds[k];
      if (b.nghi > 0 || (b.trangThai !== 'di' && b.trangThai !== 'dung')) continue;
      if (Math.hypot(a.x - b.x, a.z - b.z) > TAM_GAP) continue;
      const c = cuChiGapNhau(ngauNhien());
      batCuChi(a, c, Math.atan2(b.x - a.x, b.z - a.z));
      // Người kia đáp lại: cùng trò chuyện, hoặc vẫy tay chào lại.
      batCuChi(b, c === 'noi-chuyen' ? 'noi-chuyen' : 'vay-tay', Math.atan2(a.x - b.x, a.z - b.z));
      b.con = Math.max(b.con, a.con);
      so += 1;
      break;
    }
  }
  return so;
};

/** Số người tự động và số mô hình thật (có khung xương) được hiện cùng lúc theo mức đồ họa - mô hình thật ~11 nghìn tam giác mỗi người. */
export const NGAN_SACH_NGUOI = { thap: { nguoi: 0, that: 0, xe: 0 }, vua: { nguoi: 80, that: 5, xe: 18 }, cao: { nguoi: 140, that: 9, xe: 30 } } as const;
/** Tầm đổi sang mô hình thật / trả về hình khối (mét) - hai ngưỡng lệch nhau để người đứng ở ranh không nhấp nháy. */
export const TAM_THAT = { vao: 55, ra: 75 } as const;

/** Số người tự động quanh một địa danh theo loại: chợ, trụ sở, trường học đông; đỉnh núi vắng. Loại không khai = 2. */
export const SO_NGUOI_THEO_LOAI: Partial<Record<string, number>> = {
  cho: 6, 'co-quan': 4, 'truong-hoc': 4, 'y-te': 3, 'cong-an': 2, 'tham-quan': 3, 'tin-nguong': 3, 'di-tich': 2, 'diem-ngam': 2, 'dinh-nui': 1,
};
