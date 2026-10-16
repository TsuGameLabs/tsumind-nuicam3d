/**
 * TRÌNH SỬA THẾ GIỚI của studio (đợt 4, Phase D2) - phần THUẦN. Trạng thái = danh sách thao tác `ThaoTac` (đúng lược đồ
 * `WorldPatch`); mỗi lệnh tạo danh sách MỚI (bất biến) nên hoàn tác / làm lại chỉ là di chuyển con trỏ trong lịch sử.
 * Xuất bản = `xuatPatch` (đi qua `diTruPatch` - cùng bộ kiểm với trò chơi, thao tác hỏng không lọt ra ngoài).
 */
import { diTruPatch, type ThaoTac, type WorldPatch } from '../loi/the-gioi-patch';

export const KHOA_NHAP = 'ban-do-3d.studio-nhap';

export class LichSu<T> {
  private ds: T[];
  private i = 0;
  constructor(dau: T, private tran = 100) { this.ds = [dau]; }
  get hienTai(): T { return this.ds[this.i]; }
  get coHoanTac(): boolean { return this.i > 0; }
  get coLamLai(): boolean { return this.i < this.ds.length - 1; }
  them(x: T): void {
    this.ds = [...this.ds.slice(0, this.i + 1), x];
    if (this.ds.length > this.tran) this.ds.shift();
    this.i = this.ds.length - 1;
  }
  hoanTac(): T | null { if (!this.coHoanTac) return null; this.i -= 1; return this.hienTai; }
  lamLai(): T | null { if (!this.coLamLai) return null; this.i += 1; return this.hienTai; }
}

export type ThaoTacThem = Extract<ThaoTac, { loai: 'them' }>;

/** Mã mới cho mô hình thêm: `them-<số>` lớn hơn mọi mã đang có (không tái dùng mã đã xoá trong phiên - hoàn tác an toàn). */
export const maMoi = (ds: readonly ThaoTac[], daDung = 0): string => {
  let n = daDung;
  for (const t of ds) { const m = /^them-(\d+)$/.exec(t.id); if (m) n = Math.max(n, Number(m[1])); }
  return `them-${n + 1}`;
};

export const themMoHinh = (ds: readonly ThaoTac[], mo: string, x: number, z: number, daDung = 0): { ds: ThaoTac[]; id: string } => {
  const id = maMoi(ds, daDung);
  return { ds: [...ds, { loai: 'them', id, mo, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, xoay: 0, co: 1 }], id };
};

/** Đổi vị trí / góc / cỡ của mô hình thêm (sau khi kéo gizmo). Không có mã đó -> giữ nguyên. */
export const doiMoHinh = (ds: readonly ThaoTac[], id: string, gt: Partial<Pick<ThaoTacThem, 'x' | 'z' | 'y' | 'xoay' | 'co'>>): ThaoTac[] =>
  ds.map((t) => (t.loai === 'them' && t.id === id ? { ...t, ...Object.fromEntries(Object.entries(gt).map(([k, v]) => [k, Math.round((v as number) * 1000) / 1000])) } : t));

/** Xoá: mô hình THÊM thì bỏ thao tác thêm; đối tượng SINH thì thêm thao tác ẩn (một lần). */
export const xoaDoiTuong = (ds: readonly ThaoTac[], id: string): ThaoTac[] => {
  if (ds.some((t) => t.loai === 'them' && t.id === id)) return ds.filter((t) => t.id !== id);
  if (ds.some((t) => t.loai === 'an' && t.id === id)) return [...ds];
  return [...ds, { loai: 'an', id }];
};

/** Bỏ ẩn đối tượng sinh. */
export const hienLai = (ds: readonly ThaoTac[], id: string): ThaoTac[] => ds.filter((t) => !(t.loai === 'an' && t.id === id));

export const xuatPatch = (ds: readonly ThaoTac[]): { patch: WorldPatch; hong: number } => diTruPatch([...ds]) ?? { patch: { v: 1, o: {} }, hong: ds.length };

export const docNhap = (kho: Pick<Storage, 'getItem'> | null): ThaoTac[] => {
  try {
    const p = diTruPatch(JSON.parse(kho?.getItem(KHOA_NHAP) ?? 'null'));
    return p ? Object.values(p.patch.o).flat() : [];
  } catch { return []; }
};
export const luuNhap = (kho: Pick<Storage, 'setItem'> | null, ds: readonly ThaoTac[]): void => {
  try { kho?.setItem(KHOA_NHAP, JSON.stringify(xuatPatch(ds).patch)); } catch { /* riêng tư / đầy */ }
};
