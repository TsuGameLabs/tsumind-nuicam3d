/**
 * NV1 (16/11/2026) - HỒ SƠ CÔNG KHAI + BẢNG "NGƯỜI ĐANG CHƠI" - phần THUẦN.
 *
 * Người chơi tự khai (mọi trường tùy chọn): tuổi 6-90, loại hình (danh mục hệ thống ST9 `loai-hinh-nguoi-choi`, nhãn gốc ở `workers/phong/src/loc.ts` - nhãn quản trị sửa ở
 * studio tới qua `danhMuc` của `/api/ban-do-3d/public?kem=don-vi`, mã lạ / chưa có thì nhãn gốc), quê quán (<= 40 ký tự, lọc từ ngữ).
 * Lưu TRÊN THIẾT BỊ (khóa riêng, không nằm trong mã chia sẻ nhân vật); phòng chơi nhận một lần lúc chào + khi đổi. Bảng "Người đang
 * chơi" chỉ có: tên, giới tính, tuổi, loại hình, quê quán, khoảng cách - KHÔNG IP / mã thiết bị (phòng không gửi các trường đó).
 */
import { LOAI_HINH_NGUOI_CHOI, NHAN_LOAI_HINH_GOC, TUOI, locHoSo, type HoSoCongKhai, type LoaiHinhNguoiChoi } from '../../workers/phong/src/loc';

export { LOAI_HINH_NGUOI_CHOI, TUOI, locHoSo, type HoSoCongKhai, type LoaiHinhNguoiChoi };
export const KHOA_HO_SO_CK = 'ban-do-3d.ho-so-cong-khai';

/** Đọc hồ sơ đã lưu (hỏng / chưa có -> rỗng). */
export const docHoSoCk = (kho: Pick<Storage, 'getItem'> | null): HoSoCongKhai => {
  try { return locHoSo(JSON.parse(kho?.getItem(KHOA_HO_SO_CK) ?? 'null')) ?? {}; } catch { return {}; }
};
export const luuHoSoCk = (kho: Pick<Storage, 'setItem'> | null, h: HoSoCongKhai): HoSoCongKhai => {
  const sach = locHoSo(h) ?? {};
  try { kho?.setItem(KHOA_HO_SO_CK, JSON.stringify(sach)); } catch { /* chế độ riêng tư */ }
  return sach;
};

/** Nhãn danh mục do studio đặt (ST7 / ST9) - main.ts nạp một lần từ gói công khai. Mã lạ / thiếu -> nhãn gốc. */
let nhanStudio: Record<string, string> = {};
export const datDanhMucLoaiHinh = (danhMuc: unknown): void => {
  const bo = danhMuc && typeof danhMuc === 'object' ? (danhMuc as Record<string, unknown>)['loai-hinh-nguoi-choi'] : null;
  nhanStudio = {};
  if (!bo || typeof bo !== 'object') return;
  for (const [k, v] of Object.entries(bo as Record<string, unknown>)) if (typeof v === 'string' && v.trim() && v.length <= 60) nhanStudio[k] = v.trim();
};
export const nhanLoaiHinh = (ma: LoaiHinhNguoiChoi | undefined): string => (ma ? nhanStudio[ma] ?? NHAN_LOAI_HINH_GOC[ma] ?? '' : '');
export const dsLoaiHinh = (): Array<[LoaiHinhNguoiChoi, string]> => LOAI_HINH_NGUOI_CHOI.map((m) => [m, nhanLoaiHinh(m)]);

/** Ô tuổi trên giao diện -> số hợp lệ hoặc undefined (để trống / ngoài 6-90). */
export const docTuoi = (s: string): number | undefined => {
  const n = Number(s.trim());
  return s.trim() && Number.isInteger(n) && n >= TUOI.min && n <= TUOI.max ? n : undefined;
};

/** Khoảng cách gọn: "35 m", "1,2 km" (dấu phẩy thập phân kiểu Việt). */
export const chuKhoangCach = (m: number): string => {
  if (!Number.isFinite(m)) return '?';
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(m < 10_000 ? 1 : 0).replace('.', ',')} km`;
};

export interface NguoiTrongBang { id: number; ten: string; hinh: Record<string, string | number>; x: number; z: number; hs?: HoSoCongKhai }
export interface DongBang { id: number; ten: string; gioi: string; tuoi: string; loai: string; que: string; xa: number; chuXa: string; biet: boolean }

/**
 * Dòng của bảng "Người đang chơi": người GẦN lên trước, người chưa có vị trí (vừa vào phòng, chưa gửi `vt`) xuống cuối với khoảng cách
 * "?" và không bay tới được (`biet` = false). Không bao giờ có chính mình (`toiId`).
 */
export const dongNguoiDangChoi = (ds: Iterable<NguoiTrongBang>, toi: { x: number; z: number }, toiId: number): DongBang[] =>
  [...ds].filter((k) => k.id !== toiId).map((k) => {
    const biet = Number.isFinite(k.x) && Number.isFinite(k.z);
    const xa = biet ? Math.hypot(k.x - toi.x, k.z - toi.z) : Infinity;
    const g = k.hinh?.gioiTinh;
    return {
      id: k.id, ten: k.ten, gioi: g === 'nu' ? 'Nữ' : g === 'nam' ? 'Nam' : '', tuoi: k.hs?.tuoi ? String(k.hs.tuoi) : '',
      loai: nhanLoaiHinh(k.hs?.loai), que: k.hs?.que ?? '', xa, chuXa: chuKhoangCach(xa), biet,
    };
  }).sort((a, b) => a.xa - b.xa || a.ten.localeCompare(b.ten, 'vi'));

/** Điểm hạ cánh khi "bay tới" một người: cách họ `cach` m về phía mình (không đè lên người), người ở sát thì đứng cạnh phía đông. */
export const diemBayToi = (toi: { x: number; z: number }, ho: { x: number; z: number }, cach = 3): { x: number; z: number } => {
  const dx = toi.x - ho.x;
  const dz = toi.z - ho.z;
  const l = Math.hypot(dx, dz);
  return l < 1e-3 ? { x: ho.x + cach, z: ho.z } : { x: ho.x + (dx / l) * cach, z: ho.z + (dz / l) * cach };
};
