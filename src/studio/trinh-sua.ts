/**
 * TRÌNH SỬA THẾ GIỚI của studio (đợt 4, Phase D2) - phần THUẦN. Trạng thái = danh sách thao tác `ThaoTac` (đúng lược đồ
 * `WorldPatch`); mỗi lệnh tạo danh sách MỚI (bất biến) nên hoàn tác / làm lại chỉ là di chuyển con trỏ trong lịch sử.
 * Xuất bản = `xuatPatch` (đi qua `diTruPatch` - cùng bộ kiểm với trò chơi, thao tác hỏng không lọt ra ngoài).
 */
import { diTruPatch, type KieuVung, type SuaDuong, type ThaoTac, type WorldPatch } from '../loi/the-gioi-patch';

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

// ---- Đợt 4 Phase D3: đường, địa hình, vùng.

/** Ghi thuộc tính đường: GỘP vào thao tác `sua-duong` sẵn có của cùng đường (một đường một thao tác). */
export const suaDuong = (ds: readonly ThaoTac[], id: string, gt: SuaDuong): ThaoTac[] => {
  const cu = ds.find((t): t is Extract<ThaoTac, { loai: 'sua-duong' }> => t.loai === 'sua-duong' && t.id === id);
  const moi: ThaoTac = { loai: 'sua-duong', id, gt: { ...cu?.gt, ...gt } };
  return cu ? ds.map((t) => (t === cu ? moi : t)) : [...ds, moi];
};

const soLonNhat = (ds: readonly ThaoTac[], tien: string) => ds.reduce((n, t) => { const m = new RegExp(`^${tien}-(\\d+)$`).exec(t.id); return m ? Math.max(n, Number(m[1])) : n; }, 0);

export const themDoCao = (ds: readonly ThaoTac[], x: number, z: number, banKinh: number, doi: number): ThaoTac[] =>
  [...ds, { loai: 'do-cao', id: `dc-${soLonNhat(ds, 'dc') + 1}`, x: Math.round(x), z: Math.round(z), banKinh, doi }];

export const themVung = (ds: readonly ThaoTac[], kieu: KieuVung, vong: Array<[number, number]>): ThaoTac[] =>
  vong.length < 3 ? [...ds] : [...ds, { loai: 'vung', id: `vung-${soLonNhat(ds, 'vung') + 1}`, kieu, vong: vong.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10] as [number, number]) }];

/** Đường gần điểm (x, z) nhất (khoảng cách tới đoạn thẳng), trong `toiDa` mét; không có -> -1. */
export const duongGanNhat = (duong: ReadonlyArray<{ diem: Array<[number, number]> }>, x: number, z: number, toiDa = 25): number => {
  let tot = -1; let kc = toiDa;
  duong.forEach((d, i) => {
    for (let k = 0; k + 1 < d.diem.length; k += 1) {
      const [ax, az] = d.diem[k]; const [bx, bz] = d.diem[k + 1];
      const vx = bx - ax; const vz = bz - az; const l2 = vx * vx + vz * vz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2));
      const h = Math.hypot(x - (ax + vx * t), z - (az + vz * t));
      if (h < kc) { kc = h; tot = i; }
    }
  });
  return tot;
};
