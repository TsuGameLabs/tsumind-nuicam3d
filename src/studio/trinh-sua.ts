/**
 * TRÌNH SỬA THẾ GIỚI của studio (đợt 4, Phase D2) - phần THUẦN. Trạng thái = danh sách thao tác `ThaoTac` (đúng lược đồ
 * `WorldPatch`); mỗi lệnh tạo danh sách MỚI (bất biến) nên hoàn tác / làm lại chỉ là di chuyển con trỏ trong lịch sử.
 * Xuất bản = `xuatPatch` (đi qua `diTruPatch` - cùng bộ kiểm với trò chơi, thao tác hỏng không lọt ra ngoài).
 */
import { diTruPatch, RONG_MAC_DINH, type CapDuong, type KieuVung, type SuaDuong, type ThaoTac, type WorldPatch } from '../loi/the-gioi-patch';
import { banSaoOp, dichOp, viTriOp } from '../loi/chon-nhieu';
import { datOp, gocQuay, tamNhom } from '../loi/dan-bong';
import { SO_DIEM_VK } from '../loi/vach-ke-mat';
import { khopSoDoan } from '../loi/cau-thang';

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
  /** Đợt 9 Q9 (P8): bảng Lịch sử - số bước, bước đang đứng, nhảy thẳng tới một bước (như hoàn tác / làm lại nhiều lần). */
  get soBuoc(): number { return this.ds.length; }
  get viTri(): number { return this.i; }
  buoc(k: number): T | undefined { return this.ds[k]; }
  den(k: number): T | null { if (k < 0 || k >= this.ds.length) return null; this.i = k; return this.hienTai; }
}

export type ThaoTacThem = Extract<ThaoTac, { loai: 'them' }>;

/** Mã mới cho mô hình thêm: `them-<số>` lớn hơn mọi mã đang có (không tái dùng mã đã xóa trong phiên - hoàn tác an toàn). */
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

/** Thao tác TẠO đối tượng (xóa = bỏ thao tác), khác với đối tượng SINH từ dữ liệu mở (xóa = thêm `an`). */
const LOAI_TAO = new Set<ThaoTac['loai']>(['them', 'them-duong', 'them-nha', 'vung', 'do-cao', 'chen-dinh', 'cong-trinh', 'bien-bao', 'ha-tang', 'hu-hong', 'cong-trinh-ts', 'net-co', 'san-nen', 'luoi-cao', 'son-dat', 'rai', 'mat-bang', 'vach-ke', 'cau-thang', 'nen-mong', 'co-rai']);

/** Xóa: đối tượng do studio TẠO thì bỏ thao tác tạo; đối tượng SINH thì thêm thao tác ẩn (một lần). */
export const xoaDoiTuong = (ds: readonly ThaoTac[], id: string): ThaoTac[] => {
  if (ds.some((t) => LOAI_TAO.has(t.loai) && t.id === id)) return ds.filter((t) => t.id !== id);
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

/** Đợt 9 Q10 (Z11): đặt một BIỂN BÁO (mã `bb-N`). `huong` = góc mặt biển (rad, mặt nhìn về (sin, cos)). */
export const themBienBao = (ds: readonly ThaoTac[], kieu: Extract<ThaoTac, { loai: 'bien-bao' }>['kieu'], x: number, z: number, huong: number, so?: number): ThaoTac[] =>
  [...ds, { loai: 'bien-bao', id: `bb-${soLonNhat(ds, 'bb') + 1}`, kieu, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, huong: Math.round(huong * 1000) / 1000, ...(so ? { so } : {}) }];

/** Đợt 9 Q11 (Z1): hạ tầng theo tuyến (`ht-N`), hư hỏng mặt đường (`hh-N`), mực nước hồ OSM (một thao tác mỗi hồ - đặt lại thì thay). */
export const themHaTang = (ds: readonly ThaoTac[], kieu: Extract<ThaoTac, { loai: 'ha-tang' }>['kieu'], diem: Array<[number, number]>): { ds: ThaoTac[]; id: string } => {
  const id = `ht-${soLonNhat(ds, 'ht') + 1}`;
  return { ds: [...ds, { loai: 'ha-tang', id, kieu, diem: diem.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10] as [number, number]) }], id };
};
export const themHuHong = (ds: readonly ThaoTac[], kieu: Extract<ThaoTac, { loai: 'hu-hong' }>['kieu'], x: number, z: number, r: number, sau: number): { ds: ThaoTac[]; id: string } => {
  const id = `hh-${soLonNhat(ds, 'hh') + 1}`;
  return { ds: [...ds, { loai: 'hu-hong', id, kieu, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, r, sau }], id };
};
/** Đợt 9 Q13: đặt công trình tham số (`ctts-N`) từ mẫu nhà (`mauNha`). */
export const themCongTrinhTs = (ds: readonly ThaoTac[], x: number, z: number, huong: number, ts: Extract<ThaoTac, { loai: 'cong-trinh-ts' }>['ts'], mau?: { rong: number; sau: number; soTang: number }): { ds: ThaoTac[]; id: string } => {
  const id = `ctts-${soLonNhat(ds, 'ctts') + 1}`;
  return { ds: [...ds, { loai: 'cong-trinh-ts', id, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, huong: Math.round(huong * 1000) / 1000, ts, ...(mau ? { mau } : {}) }], id };
};
/** Đợt 9 Q14: thao tác địa hình (mã `dh-N`) - nét cọ, sơn mặt đất, san nền, lưới nhập. Tọa độ làm tròn 0,1 m. */
const tron1 = (p: Array<[number, number]>) => p.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10] as [number, number]);
export const themSuaDat = (ds: readonly ThaoTac[], t: DistributiveOmit<Extract<ThaoTac, { loai: 'net-co' | 'son-dat' | 'san-nen' | 'luoi-cao' }>, 'id'>): { ds: ThaoTac[]; id: string } => {
  const id = `dh-${soLonNhat(ds, 'dh') + 1}`;
  const t2 = { ...t, id } as ThaoTac;
  if (t2.loai === 'net-co' || t2.loai === 'son-dat') t2.diem = tron1(t2.diem);
  if (t2.loai === 'san-nen') t2.vong = tron1(t2.vong);
  return { ds: [...ds, t2], id };
};
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export const datMucHo = (ds: readonly ThaoTac[], id: string, muc: number | null): ThaoTac[] => {
  const con = ds.filter((t) => !(t.loai === 'sua-ho' && t.id === id));
  return muc === null ? con : [...con, { loai: 'sua-ho', id, muc: Math.round(muc * 100) / 100 }];
};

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

// ---- Đợt 6 P5: vẽ mới + sửa hình (kiểu iD).

const tron = (v: Array<[number, number]>) => v.map(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100] as [number, number]);

export const themDuongMoi = (ds: readonly ThaoTac[], diem: Array<[number, number]>, cap: CapDuong = 'residential', ten: string | null = null): { ds: ThaoTac[]; id: string } => {
  const id = `duong-moi-${soLonNhat(ds, 'duong-moi') + 1}`;
  return { ds: [...ds, { loai: 'them-duong', id, cap, rong: RONG_MAC_DINH[cap], ten, diem: tron(diem) }], id };
};

export const themNhaMoi = (ds: readonly ThaoTac[], vong: Array<[number, number]>, cao = 4.5, kieuNha: 'nha' | 'chua' = 'nha'): { ds: ThaoTac[]; id: string } => {
  const id = `nha-moi-${soLonNhat(ds, 'nha-moi') + 1}`;
  return { ds: [...ds, { loai: 'them-nha', id, kieuNha, cao, vong: tron(vong) }], id };
};

/** ST4: mặt bằng (`mb-N`) + vạch kẻ (`vk-N`) - tọa độ làm tròn 1 cm. */
export const themMatBang = (ds: readonly ThaoTac[], vong: Array<[number, number]>, gt: Omit<Extract<ThaoTac, { loai: 'mat-bang' }>, 'loai' | 'id' | 'vong'>): { ds: ThaoTac[]; id: string } => {
  const id = `mb-${soLonNhat(ds, 'mb') + 1}`;
  return { ds: [...ds, { loai: 'mat-bang', id, ...gt, vong: tron(vong) }], id };
};
export const themVachKe = (ds: readonly ThaoTac[], diem: Array<[number, number]>, gt: Omit<Extract<ThaoTac, { loai: 'vach-ke' }>, 'loai' | 'id' | 'diem'>): { ds: ThaoTac[]; id: string } => {
  const id = `vk-${soLonNhat(ds, 'vk') + 1}`;
  return { ds: [...ds, { loai: 'vach-ke', id, ...gt, diem: tron(diem) }], id };
};

/** ST5: cầu thang (`thang-N`), nền móng (`nm-N`), nét cỏ rải (`co-N`). */
export const themCauThang = (ds: readonly ThaoTac[], diem: Array<[number, number]>, gt: Omit<Extract<ThaoTac, { loai: 'cau-thang' }>, 'loai' | 'id' | 'diem' | 'doan'> & { doan: Extract<ThaoTac, { loai: 'cau-thang' }>['doan'] }): { ds: ThaoTac[]; id: string } => {
  const id = `thang-${soLonNhat(ds, 'thang') + 1}`;
  return { ds: [...ds, { loai: 'cau-thang', id, ...gt, doan: khopSoDoan(gt.doan, diem.length), diem: tron(diem) }], id };
};
export const themNenMong = (ds: readonly ThaoTac[], vong: Array<[number, number]>, gt: Omit<Extract<ThaoTac, { loai: 'nen-mong' }>, 'loai' | 'id' | 'vong'>): { ds: ThaoTac[]; id: string } => {
  const id = `nm-${soLonNhat(ds, 'nm') + 1}`;
  return { ds: [...ds, { loai: 'nen-mong', id, ...gt, vong: tron(vong) }], id };
};
export const themCoRai = (ds: readonly ThaoTac[], diem: Array<[number, number]>, gt: Omit<Extract<ThaoTac, { loai: 'co-rai' }>, 'loai' | 'id' | 'diem'>): { ds: ThaoTac[]; id: string } => {
  const id = `co-${soLonNhat(ds, 'co') + 1}`;
  return { ds: [...ds, { loai: 'co-rai', id, ...gt, diem: tron1(diem) }], id };
};

type CoHinh = Extract<ThaoTac, { loai: 'them-duong' | 'them-nha' | 'vung' | 'ha-tang' | 'mat-bang' | 'vach-ke' | 'cau-thang' | 'nen-mong' }>;
/** Thay HÌNH (đỉnh) của đường mới / nhà mới / vùng - giữ nguyên vị trí trong danh sách để thứ tự áp không đổi. */
export const thayHinh = (ds: readonly ThaoTac[], id: string, hinh: Array<[number, number]>): ThaoTac[] =>
  ds.map((t) => {
    if (t.id !== id) return t;
    if (t.loai === 'them-duong' || t.loai === 'ha-tang') return hinh.length >= 2 ? { ...t, diem: tron(hinh) } : t;
    if (t.loai === 'them-nha' || t.loai === 'vung') return hinh.length >= 3 ? { ...t, vong: tron(hinh) } : t;
    if (t.loai === 'mat-bang' || t.loai === 'nen-mong') return hinh.length >= 3 ? { ...t, vong: tron(hinh) } : t;
    // Cầu thang: thêm / bớt đỉnh thì số đoạn theo (giữ thông số đoạn cũ theo chỉ số).
    if (t.loai === 'cau-thang') return hinh.length >= 2 && hinh.length <= 64 ? { ...t, diem: tron(hinh), doan: khopSoDoan(t.doan, hinh.length) } : t;
    // Vạch kẻ số điểm cố định (ô đỗ, mũi tên...) giữ đúng số điểm; nét / đảo tự do.
    if (t.loai === 'vach-ke') return (SO_DIEM_VK[t.kieu] ? hinh.length === SO_DIEM_VK[t.kieu] : hinh.length >= (t.kieu === 'dao' ? 3 : 2)) ? { ...t, diem: tron(hinh) } : t;
    return t;
  });

/** Ghi thuộc tính của đối tượng do studio tạo (đường mới / nhà mới / vùng / mô hình). Trường lạ bị bỏ qua lúc xuất (diTruPatch). */
export const suaThuocTinh = (ds: readonly ThaoTac[], id: string, gt: Record<string, unknown>): ThaoTac[] =>
  ds.map((t) => (t.id === id && LOAI_TAO.has(t.loai) ? ({ ...t, ...gt, loai: t.loai, id: t.id } as ThaoTac) : t));

export const hinhCua = (t: ThaoTac | undefined): Array<[number, number]> | null =>
  !t ? null : t.loai === 'them-duong' || t.loai === 'ha-tang' || t.loai === 'vach-ke' || t.loai === 'cau-thang' ? t.diem : t.loai === 'them-nha' || t.loai === 'vung' || t.loai === 'mat-bang' || t.loai === 'nen-mong' ? t.vong : null;
export const coHinh = (t: ThaoTac | undefined): t is CoHinh => Boolean(hinhCua(t));

/**
 * SỬA HÌNH ĐƯỜNG SINH: đường từ OSM không có thao tác "đổi hình" - ẩn bản gốc + thêm bản sao `them-duong` mang đủ thuộc tính (kể cả
 * thuộc tính đã sửa). Từ đó kéo đỉnh bản sao như đường vẽ mới. Hoàn tác = một bước (cả hai thao tác trong một lần).
 */
export const saoDuongSinh = (ds: readonly ThaoTac[], goc: { id: string; cap: string; rong: number; ten: string | null; diem: Array<[number, number]>; mat?: SuaDuong['mat']; tocDo?: number; motChieu?: boolean }): { ds: ThaoTac[]; id: string } => {
  const cap = (goc.cap in RONG_MAC_DINH ? goc.cap : 'residential') as CapDuong;
  const r = themDuongMoi(ds.some((t) => t.loai === 'an' && t.id === goc.id) ? ds : [...ds, { loai: 'an', id: goc.id }], goc.diem, cap, goc.ten);
  return {
    id: r.id,
    ds: suaThuocTinh(r.ds, r.id, { rong: goc.rong, ...(goc.mat ? { mat: goc.mat } : {}), ...(goc.tocDo ? { tocDo: goc.tocDo } : {}), ...(goc.motChieu !== undefined ? { motChieu: goc.motChieu } : {}) }),
  };
};

/** Bỏ MỌI thao tác của một đối tượng (hoàn từng mục trong danh sách thay đổi). */
export const hoanDoiTuong = (ds: readonly ThaoTac[], id: string): ThaoTac[] => ds.filter((t) => t.id !== id);

export const NHAN_LOAI: Record<ThaoTac['loai'], string> = {
  an: 'Ẩn đối tượng', 'sua-sinh': 'Sửa bản thể sinh', 'sua-nha': 'Sửa nhà', 'sua-duong': 'Sửa đường', them: 'Đặt mô hình', 'do-cao': 'Nét địa hình', vung: 'Vùng',
  'them-duong': 'Đường mới', 'them-nha': 'Nhà mới', 'gan-toa': 'Gắn tòa nhà', 'chen-dinh': 'Điểm nối vào đường', 'cong-trinh': 'Sửa khuôn viên', 'bien-bao': 'Biển báo', 'ha-tang': 'Hạ tầng theo tuyến', 'hu-hong': 'Hư hỏng mặt đường', 'sua-ho': 'Mực nước hồ', 'cong-trinh-ts': 'Công trình tham số', 'net-co': 'Nét cọ địa hình', 'san-nen': 'San nền', 'luoi-cao': 'Lưới cao độ nhập', 'son-dat': 'Sơn mặt đất', rai: 'Rải cây / đá', 'mat-bang': 'Mặt bằng', 'vach-ke': 'Vạch kẻ', 'cau-thang': 'Cầu thang', 'nen-mong': 'Nền móng', 'co-rai': 'Rải thảm cỏ',
};
/** Danh sách thay đổi (mỗi đối tượng một dòng - thao tác cuối cùng quyết định nhãn). */
export const tomTatThayDoi = (ds: readonly ThaoTac[]): Array<{ id: string; loai: ThaoTac['loai']; nhan: string; soThaoTac: number }> => {
  const m = new Map<string, { id: string; loai: ThaoTac['loai']; nhan: string; soThaoTac: number }>();
  for (const t of ds) {
    const cu = m.get(t.id);
    const ten = t.loai === 'them' ? ` "${t.mo}"` : t.loai === 'them-duong' && t.ten ? ` "${t.ten}"` : '';
    m.set(t.id, { id: t.id, loai: t.loai, nhan: `${NHAN_LOAI[t.loai]}${ten}`, soThaoTac: (cu?.soThaoTac ?? 0) + 1 });
  }
  return [...m.values()];
};

// ---- Đợt 6 P7: bản nháp DỰA TRÊN bản đang phát hành (như iD tải dữ liệu máy chủ rồi sửa chồng lên).
// Trước đợt 6, nháp tách rời: ai mở studio ở máy khác (nháp trống) rồi xuất bản là XÓA SẠCH mọi sửa đổi đã phát hành.

export const KHOA_GOC = 'ban-do-3d.studio-goc';
export type ThayDoi = { id: string; kieu: 'moi' | 'doi' | 'bo'; nhan: string };

/** Chênh lệch nháp so với gói gốc, theo từng đối tượng: mới / đổi / bỏ. Thứ tự: theo nháp, rồi các mục bị bỏ. */
export const soSanhGoi = (goc: readonly ThaoTac[], nhap: readonly ThaoTac[]): ThayDoi[] => {
  const nhom = (ds: readonly ThaoTac[]) => {
    const m = new Map<string, string[]>();
    for (const t of ds) (m.get(t.id) ?? m.set(t.id, []).get(t.id)!).push(JSON.stringify(t));
    return m;
  };
  const a = nhom(goc); const b = nhom(nhap);
  const nhan = new Map(tomTatThayDoi([...goc, ...nhap]).map((x) => [x.id, x.nhan]));
  const ra: ThayDoi[] = [];
  for (const [id, v] of b) {
    const cu = a.get(id);
    if (!cu) ra.push({ id, kieu: 'moi', nhan: nhan.get(id) ?? id });
    else if (cu.join('\n') !== v.join('\n')) ra.push({ id, kieu: 'doi', nhan: nhan.get(id) ?? id });
  }
  for (const id of a.keys()) if (!b.has(id)) ra.push({ id, kieu: 'bo', nhan: nhan.get(id) ?? id });
  return ra;
};

/** Hoàn MỘT đối tượng về như gói gốc (bỏ thao tác trong nháp, chép lại thao tác của gốc nếu có). */
export const hoanVeGoc = (goc: readonly ThaoTac[], nhap: readonly ThaoTac[], id: string): ThaoTac[] => [...nhap.filter((t) => t.id !== id), ...goc.filter((t) => t.id === id)];

export const docGoc = (kho: Pick<Storage, 'getItem'> | null): { bam: string | null; ds: ThaoTac[] } | null => {
  try {
    const v = JSON.parse(kho?.getItem(KHOA_GOC) ?? 'null') as { bam?: unknown; patch?: unknown } | null;
    if (!v || typeof v !== 'object') return null;
    const p = v.patch ? diTruPatch(v.patch) : null;
    return { bam: typeof v.bam === 'string' ? v.bam : null, ds: p ? Object.values(p.patch.o).flat() : [] };
  } catch { return null; }
};
export const luuGoc = (kho: Pick<Storage, 'setItem'> | null, bam: string | null, ds: readonly ThaoTac[]): void => {
  try { kho?.setItem(KHOA_GOC, JSON.stringify({ bam, patch: xuatPatch(ds).patch })); } catch { /* riêng tư / đầy */ }
};

// ---- Đợt 7: nối đường mới vào GIỮA đường có sẵn = chèn đỉnh vào đường đó (nút giao chỉ hình thành ở đỉnh chung).

/**
 * Với từng điểm của đường mới đã BẮT vào CẠNH một đường khác: đường đó do studio vẽ thì chèn đỉnh thẳng vào hình của nó; đường SINH
 * (OSM) thì thêm thao tác `chen-dinh`. Bắt vào đỉnh / đầu đường thì đã là đỉnh chung - không cần gì.
 */
export const noiVaoDuong = (ds: readonly ThaoTac[], bat: ReadonlyArray<{ kieu: string; id?: string } | null>, diem: ReadonlyArray<[number, number]>, chenVao: (diem: Array<[number, number]>, p: [number, number]) => Array<[number, number]>): ThaoTac[] => {
  let ra = [...ds];
  bat.forEach((b, i) => {
    if (!b || b.kieu !== 'canh' || !b.id) return;
    const p: [number, number] = [diem[i][0], diem[i][1]];
    const moi = ra.find((t): t is Extract<ThaoTac, { loai: 'them-duong' }> => t.loai === 'them-duong' && t.id === b.id);
    if (moi) ra = thayHinh(ra, moi.id, chenVao(moi.diem, p));
    else ra = [...ra, { loai: 'chen-dinh', id: `cd-${soLonNhat(ra, 'cd') + 1}`, duong: b.id, diem: p }];
  });
  return ra;
};

// ---- E0 (23/10): CHÉP / DÁN MỌI loại thao tác tạo, NHIỀU đối tượng một lần, bộ nhớ tạm sống qua tải lại.

/** Loại KHÔNG chép được + lý do (gắn với một đối tượng sinh cố định, hoặc không phải đối tượng). */
const KHONG_CHEP: Partial<Record<ThaoTac['loai'], string>> = {
  an: 'thao tác ẩn không phải đối tượng', 'sua-nha': 'sửa nhà gắn với nhà gốc', 'sua-duong': 'sửa đường gắn với đường gốc',
  'sua-ho': 'mực nước gắn với hồ gốc', 'cong-trinh': 'sửa khuôn viên gắn với công trình gốc', 'chen-dinh': 'điểm nối gắn với một đường sinh cố định',
};
/** Lý do không chép / dán được thao tác này; chép được -> null. THUẦN. */
export const lyDoKhongChep = (t: ThaoTac): string | null => KHONG_CHEP[t.loai] ?? (viTriOp(t) ? null : 'không có vị trí');

/** Bản sao dời (dx, dz), mã mới cùng tiền tố. Mô hình bỏ cao độ tuyệt đối `y` (chỗ mới bám mặt đất lại). */
const banSaoDoi = (ds: readonly ThaoTac[], t: ThaoTac, dx: number, dz: number): ThaoTac => {
  const b = dichOp(banSaoOp(ds, t), dx, dz);
  if (b.loai === 'them' && (dx || dz)) delete b.y;
  return b;
};

/** Dán một bản sao của MỌI thao tác tạo có vị trí, dời (dx, dz) - mã mới. Loại không chép được -> null. THUẦN. */
export const danBanSao = (ds: readonly ThaoTac[], t: ThaoTac, dx: number, dz: number): { ds: ThaoTac[]; id: string } | null => {
  if (lyDoKhongChep(t)) return null;
  const b = banSaoDoi(ds, t, dx, dz);
  return { ds: [...ds, b], id: b.id };
};

export { tamNhom } from '../loi/dan-bong';

/**
 * DÁN NHIỀU: đặt ĐIỂM GỐC `goc` của `mau` (mặc định tâm nhóm) tại `tai`, giữ vị trí tương đối, rồi xoay `quay` x 90 độ quanh `tai`
 * (E2c, `datOp` chung với bóng mờ); mỗi bản mã mới (không đụng mã cũ). Cả nhóm = MỘT danh sách mới (một bước hoàn tác). `boQua` =
 * nhãn + lý do các mục không dán được. THUẦN.
 */
export const danNhieu = (ds: readonly ThaoTac[], mau: readonly ThaoTac[], tai: readonly [number, number], goc?: readonly [number, number] | null, quay = 0): { ds: ThaoTac[]; moi: string[]; boQua: string[] } => {
  const duoc = mau.filter((t) => !lyDoKhongChep(t));
  const boQua = mau.filter((t) => lyDoKhongChep(t)).map((t) => `${NHAN_LOAI[t.loai]}: ${lyDoKhongChep(t)}`);
  const c = goc ?? tamNhom(duoc);
  if (!c) return { ds: [...ds], moi: [], boQua };
  const [dx, dz] = [tai[0] - c[0], tai[1] - c[1]];
  const r = [...ds]; const moi: string[] = [];
  for (const t of duoc) {
    const b0 = banSaoDoi(r, t, dx, dz);
    const b = gocQuay(quay) ? datOp(b0, [tai[0], tai[1]], [tai[0], tai[1]], quay) : b0;
    if (b.loai === 'them' && gocQuay(quay)) delete b.y;
    r.push(b); moi.push(b.id);
  }
  return { ds: r, moi, boQua };
};

/** Mẫu chép từ ĐƯỜNG SINH (OSM): thao tác `them-duong` chưa vào danh sách (mã tạm, dán sẽ cấp mã mới). THUẦN. */
export const mauDuongSinh = (goc: { cap: string; rong: number; ten: string | null; diem: Array<[number, number]>; mat?: SuaDuong['mat']; tocDo?: number; motChieu?: boolean }): ThaoTac => {
  const cap = (goc.cap in RONG_MAC_DINH ? goc.cap : 'residential') as CapDuong;
  return { loai: 'them-duong', id: 'duong-moi-0', cap, rong: goc.rong, ten: goc.ten, diem: tron(goc.diem), ...(goc.mat ? { mat: goc.mat } : {}), ...(goc.tocDo ? { tocDo: goc.tocDo } : {}), ...(goc.motChieu !== undefined ? { motChieu: goc.motChieu } : {}) };
};
/** Mẫu chép từ NHÀ SINH (OSM): `them-nha` (loại khác nhà / chùa -> nhà). THUẦN. */
export const mauNhaSinh = (n: { cao: number; loai: string; vong: Array<[number, number]> }): ThaoTac =>
  ({ loai: 'them-nha', id: 'nha-moi-0', kieuNha: n.loai === 'chua' ? 'chua' : 'nha', cao: n.cao, vong: tron(n.vong) });

/** Bộ nhớ tạm chép / dán: `sessionStorage` (sống qua tải lại trong tab, không xin quyền clipboard hệ thống). */
export const KHOA_BAN_SAO = 'ban-do-3d.studio-ban-sao';
const LUOC_DO_BAN_SAO = 1;
/** Ghi bộ nhớ tạm; đầy / riêng tư -> false (bản sao vẫn sống trong biến của phiên). */
export const luuBanSao = (kho: Pick<Storage, 'setItem'> | null, mau: readonly ThaoTac[]): boolean => {
  try { kho?.setItem(KHOA_BAN_SAO, JSON.stringify({ v: LUOC_DO_BAN_SAO, ds: mau })); return Boolean(kho); } catch { return false; }
};
/** Đọc bộ nhớ tạm: sai lược đồ / hỏng -> []; từng thao tác đi qua bộ kiểm `diTruPatch` (thao tác hỏng bị bỏ). */
export const docBanSao = (kho: Pick<Storage, 'getItem'> | null): ThaoTac[] => {
  try {
    const v = JSON.parse(kho?.getItem(KHOA_BAN_SAO) ?? 'null') as { v?: unknown; ds?: unknown } | null;
    if (!v || v.v !== LUOC_DO_BAN_SAO || !Array.isArray(v.ds)) return [];
    const p = diTruPatch(v.ds);
    return p ? Object.values(p.patch.o).flat() : [];
  } catch { return []; }
};

// ---- E0: TÁCH TUYẾN (đường vẽ mới + hạ tầng theo tuyến, vd Hàng pin mặt trời).
type Tuyen = Extract<ThaoTac, { loai: 'them-duong' | 'ha-tang' }>;
const tuyenCua = (ds: readonly ThaoTac[], id: string): Tuyen | undefined => ds.find((t): t is Tuyen => (t.loai === 'them-duong' || t.loai === 'ha-tang') && t.id === id);
/**
 * Thay tuyến `id` bằng các phần `phan` (theo thứ tự): phần < 2 điểm bị bỏ; phần đầu GIỮ mã cũ (đứng đúng chỗ cũ trong danh sách),
 * phần sau là bản sao mang mã mới + đủ thuộc tính. Không còn phần nào -> bỏ tuyến. Trả mã các tuyến còn lại.
 */
const thayBangPhan = (ds: readonly ThaoTac[], t: Tuyen, phan: Array<Array<[number, number]>>): { ds: ThaoTac[]; ids: string[] } => {
  const con = phan.filter((p) => p.length >= 2);
  if (!con.length) return { ds: ds.filter((x) => x.id !== t.id), ids: [] };
  let r = ds.map((x) => (x === t ? { ...t, diem: tron(con[0]) } : x));
  const ids = [t.id];
  for (const p of con.slice(1)) { const b = { ...banSaoOp(r, t), diem: tron(p) } as Tuyen; r = [...r, b]; ids.push(b.id); }
  return { ds: r, ids };
};
/** TÁCH tại đỉnh `i` (không phải đầu / cuối) -> hai tuyến chung đỉnh đó. Không hợp lệ -> null. THUẦN. */
export const tachTuyen = (ds: readonly ThaoTac[], id: string, i: number): { ds: ThaoTac[]; ids: string[] } | null => {
  const t = tuyenCua(ds, id);
  if (!t || !Number.isInteger(i) || i <= 0 || i >= t.diem.length - 1) return null;
  return thayBangPhan(ds, t, [t.diem.slice(0, i + 1), t.diem.slice(i)]);
};
/** XÓA ĐOẠN `i` (giữa đỉnh i và i+1) -> tối đa hai tuyến; phần < 2 điểm bị bỏ. THUẦN. */
export const xoaDoan = (ds: readonly ThaoTac[], id: string, i: number): { ds: ThaoTac[]; ids: string[] } | null => {
  const t = tuyenCua(ds, id);
  if (!t || !Number.isInteger(i) || i < 0 || i >= t.diem.length - 1) return null;
  return thayBangPhan(ds, t, [t.diem.slice(0, i + 1), t.diem.slice(i + 1)]);
};
/** XÓA ĐỈNH `i`, giữ MỘT tuyến (nối hai đỉnh kề); còn < 2 điểm -> bỏ tuyến. THUẦN. */
export const xoaDinhTuyen = (ds: readonly ThaoTac[], id: string, i: number): { ds: ThaoTac[]; ids: string[] } | null => {
  const t = tuyenCua(ds, id);
  if (!t || !Number.isInteger(i) || i < 0 || i >= t.diem.length) return null;
  return thayBangPhan(ds, t, [t.diem.filter((_, k) => k !== i)]);
};

// ---- Đợt 9 Q10 (Z5): GỘP HAI TUYẾN LIỀN KỀ.
/** Hai đầu gần nhất cách nhau tối đa ngần này mét thì gộp được. */
export const KHOANG_GOP = 3;
/**
 * Nối hình hai tuyến: thử 4 cách đặt chiều, chọn cách hai đầu GẶP NHAU gần nhất (<= `KHOANG_GOP`); hai đầu gần như trùng (< 0,5 m)
 * thì bỏ một điểm. Trả hình mới (theo chiều của tuyến A) hoặc `null` nếu hai tuyến không liền kề. THUẦN.
 */
export const noiHaiTuyen = (a: ReadonlyArray<[number, number]>, b: ReadonlyArray<[number, number]>): Array<[number, number]> | null => {
  const kc = (p: readonly number[], q: readonly number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const ab = [...b].reverse();
  const cach: Array<[number, Array<[number, number]>]> = [
    [kc(a[a.length - 1], b[0]), [...a, ...b]],
    [kc(a[a.length - 1], b[b.length - 1]), [...a, ...ab]],
    [kc(a[0], b[b.length - 1]), [...b, ...a]],
    [kc(a[0], b[0]), [...ab, ...a]],
  ];
  const [d, hinh] = cach.reduce((x, y) => (y[0] < x[0] ? y : x));
  if (d > KHOANG_GOP) return null;
  // Mọi cách ghép đều giữ thứ tự điểm của A (chỉ B bị lật khi cần) - đường một chiều không đảo chiều.
  const moi: Array<[number, number]> = [];
  for (const p of hinh) if (!moi.length || kc(moi[moi.length - 1], p) >= 0.5) moi.push([p[0], p[1]]);
  return moi;
};

/**
 * Gộp hai tuyến (đường vẽ mới hoặc đường sinh) thành MỘT tuyến vẽ mới mang thuộc tính của tuyến chọn ĐẦU (`a`): đường vẽ mới bị
 * bỏ, đường sinh bị ẩn. Một bước hoàn tác. THUẦN.
 */
export const gopHaiTuyen = (
  ds: readonly ThaoTac[],
  a: { id: string; moi: boolean; cap: string; rong: number; ten: string | null; diem: Array<[number, number]>; thuocTinh?: Record<string, unknown> },
  b: { id: string; moi: boolean; diem: Array<[number, number]> },
): { ds: ThaoTac[]; id: string } | null => {
  const hinh = noiHaiTuyen(a.diem, b.diem);
  if (!hinh) return null;
  let r = ds.filter((t) => !(t.loai === 'them-duong' && (t.id === a.id || t.id === b.id)));
  for (const x of [a, b]) if (!x.moi && !r.some((t) => t.loai === 'an' && t.id === x.id)) r = [...r, { loai: 'an', id: x.id }];
  const cap = (a.cap in RONG_MAC_DINH ? a.cap : 'residential') as CapDuong;
  const m = themDuongMoi(r, hinh, cap, a.ten);
  return { ds: suaThuocTinh(m.ds, m.id, { rong: a.rong, ...(a.thuocTinh ?? {}) }), id: m.id };
};
