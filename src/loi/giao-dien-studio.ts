/**
 * GIAO DIỆN STUDIO ST1 (kế hoạch 11/11 mục 5 dòng ST1, 11/11/2026) - phần THUẦN (không DOM / three.js), test ở
 * `src/loi/__tests__/giao-dien-studio.test.ts`; bài thử trình duyệt `tools/thu/dot-st1.mjs`.
 *   - KHỐI THU GỌN theo ngữ cảnh: nhóm công cụ ít dùng của bảng thuộc tính (chọn tuyến đường: Cột dọc tuyến, Vạch kẻ + gạch vỉa hè,
 *     Biển báo, Đường song song) thành accordion ĐÓNG mặc định; người dùng mở / đóng thì nhớ theo khối (bảng vẽ lại sau mỗi thao tác
 *     không làm khối tự đóng).
 *   - Nút "Thu gọn" / "Mở rộng" ngoài mép sidebar: chữ + nhãn theo trạng thái.
 *   - KÉO mô hình bám con trỏ: ngưỡng bắt đầu kéo, vị trí mới giữ độ lệch lúc nhấn (vật không nhảy tâm về con trỏ), bắt lưới 1 m.
 *   - Esc: MỘT thứ tự hủy (thao tác đang dở trước, rồi bỏ chọn, rồi đóng bảng, cuối cùng về công cụ Chọn).
 *   - Tab của modal "Đặt mô hình 3D": Tất cả + các nhóm CÓ mẫu, kèm số mẫu.
 */
import type { NhomTn } from './thu-vien';

/** Tiêu đề (đầu chuỗi) các khối công cụ thu gọn mặc định. Khối "Đường song song (làn xe máy...)" khớp theo đầu chuỗi. */
export const KHOI_THU_GON = ['Cột dọc tuyến', 'Vạch kẻ + gạch vỉa hè', 'Biển báo', 'Đường song song'] as const;

export const laKhoiThuGon = (tieuDe: string): boolean => KHOI_THU_GON.some((k) => tieuDe.trim().startsWith(k));

/** Mã khối (lớp CSS + khóa nhớ): bỏ dấu, chữ thường, gạch nối ASCII. */
export const maKhoi = (tieuDe: string): string => {
  const k = KHOI_THU_GON.find((x) => tieuDe.trim().startsWith(x)) ?? tieuDe.trim();
  return `khoi-${k.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
};

/** Khối đang mở? Chưa từng bấm -> đóng (mặc định thu gọn). */
export const khoiDangMo = (tieuDe: string, nho: Readonly<Record<string, boolean>>): boolean => nho[maKhoi(tieuDe)] ?? false;

/** Đọc bộ nhớ khối (JSON hỏng / không phải đối tượng -> rỗng; chỉ giữ giá trị boolean). */
export const docNhoKhoi = (s: string | null | undefined): Record<string, boolean> => {
  try {
    const o = JSON.parse(s ?? '{}') as unknown;
    if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
    return Object.fromEntries(Object.entries(o as Record<string, unknown>).filter(([k, v]) => /^khoi-[a-z0-9-]{1,60}$/.test(k) && typeof v === 'boolean')) as Record<string, boolean>;
  } catch { return {}; }
};

export interface ChuThuGon { chu: 'Thu gọn' | 'Mở rộng'; nhan: string }
/** Chữ nút ngoài mép sidebar: đang mở -> "Thu gọn", đang thu -> "Mở rộng"; nhãn trình đọc kèm tên bảng. */
export const chuThuGon = (thuGon: boolean, tenBang: string): ChuThuGon =>
  (thuGon ? { chu: 'Mở rộng', nhan: `Mở rộng ${tenBang}` } : { chu: 'Thu gọn', nhan: `Thu gọn ${tenBang}` });

/** Kéo bắt đầu khi con trỏ đi quá ngưỡng (px) - bấm rung tay không làm dời vật. */
export const NGUONG_KEO_PX = 4;
export const quaNguongKeo = (dx: number, dy: number): boolean => Math.hypot(dx, dy) >= NGUONG_KEO_PX;

/**
 * Vị trí mới của vật khi kéo: điểm dưới con trỏ trừ độ lệch lúc nhấn (`lech` = điểm nhấn - tâm vật), bắt lưới thì làm tròn 1 m.
 * Trả `[x, z]`.
 */
export const viTriKeo = (tro: readonly [number, number], lech: readonly [number, number], batLuoi: boolean): [number, number] => {
  const x = tro[0] - lech[0];
  const z = tro[1] - lech[1];
  return batLuoi ? [Math.round(x), Math.round(z)] : [x, z];
};

/** Trạng thái để quyết định Esc làm gì (đọc từ studio). */
export interface TrangThaiEsc {
  hopMo?: boolean;
  dangKeo?: boolean;
  datDan?: boolean;
  layDiem?: boolean;
  ganCho?: boolean;
  matDat?: boolean;
  anGiaoDien?: boolean;
  diChuyen?: boolean;
  khuonVien?: boolean;
  doDo?: boolean;
  thanhPhan?: boolean;
  dangVe?: boolean;
  datMau?: boolean;
  coChon?: boolean;
  bangPhai?: boolean;
  congCuKhacChon?: boolean;
}
export type ViecEsc = 'dong-hop' | 'huy-keo' | 'thoi-dan' | 'thoi-lay-diem' | 'thoi-gan' | 'thoat-mat-dat' | 'hien-giao-dien' | 'huy-di-chuyen'
  | 'khuon-vien' | 'xoa-do' | 'thanh-phan' | 'huy-ve' | 'bo-mau' | 'bo-chon' | 'dong-bang' | 've-chon' | null;
/** Esc hủy MỘT việc mỗi lần, việc đang dở trước: kéo -> đặt / dán -> lấy điểm -> ... -> bỏ chọn -> đóng bảng -> về công cụ Chọn. */
export const viecEsc = (t: TrangThaiEsc): ViecEsc => {
  if (t.hopMo) return 'dong-hop';
  if (t.dangKeo) return 'huy-keo';
  if (t.datDan) return 'thoi-dan';
  if (t.layDiem) return 'thoi-lay-diem';
  if (t.ganCho) return 'thoi-gan';
  if (t.matDat) return 'thoat-mat-dat';
  if (t.anGiaoDien) return 'hien-giao-dien';
  if (t.diChuyen) return 'huy-di-chuyen';
  if (t.khuonVien) return 'khuon-vien';
  if (t.doDo) return 'xoa-do';
  if (t.thanhPhan) return 'thanh-phan';
  if (t.dangVe) return 'huy-ve';
  if (t.datMau) return 'bo-mau';
  if (t.coChon) return 'bo-chon';
  if (t.bangPhai) return 'dong-bang';
  if (t.congCuKhacChon) return 've-chon';
  return null;
};

export interface TabThuVien { ma: NhomTn | 'tat-ca'; so: number }
/** Tab modal "Đặt mô hình 3D": Tất cả + các nhóm có mẫu theo thứ tự `thuTu`, kèm số mẫu. */
export const tabThuVien = (nhomMau: readonly NhomTn[], thuTu: readonly NhomTn[]): TabThuVien[] => {
  const dem = new Map<NhomTn, number>();
  for (const n of nhomMau) dem.set(n, (dem.get(n) ?? 0) + 1);
  return [{ ma: 'tat-ca', so: nhomMau.length }, ...thuTu.filter((n) => dem.has(n)).map((n) => ({ ma: n, so: dem.get(n)! }))];
};
