/**
 * MODAL "NHÂN VẬT CỦA BẠN" v2 (đợt 4, Phase B4) - phần THUẦN: lịch sử hoàn tác / làm lại, ngẫu nhiên có khóa từng vùng, 5 ô lưu,
 * thẻ -> góc camera. Giao diện ở `main.ts` + `tham-quan.html` (#tao-nhan-vat).
 */
import { MAU_AO, MAU_DA, MAU_TOC, NHAN_CHE_MAT, NHAN_DANG, NHAN_MU, NHAN_TRANG_PHUC, type GioiTinh } from './nhan-vat';
import {
  BO_TOAN_THAN, CHI_NU, KENH_MAT, KEP_MAT, NHAN_AO, NHAN_BIEU_CAM, NHAN_GIAY, NHAN_HOA_VAN, NHAN_QUAN, TOC_THEO_GIOI, chuanHoaV2, monTheoGioi, type HoSoV2,
} from './nhan-vat-v2';

export const THE_NV = ['co-ban', 'mat', 'bieu-cam', 'toc', 'trang-phuc', 'cau-chao', 'luu'] as const;
export type TheNv = (typeof THE_NV)[number];
export const NHAN_THE_NV: Record<TheNv, string> = { 'co-ban': 'Cơ bản', mat: 'Mặt', 'bieu-cam': 'Biểu cảm', toc: 'Tóc', 'trang-phuc': 'Trang phục', 'cau-chao': 'Câu chào', luu: 'Lưu' };
/** Thẻ nào thì camera lia CẬN MẶT (khoảng cách m); còn lại toàn thân. */
export const cameraTheoThe = (t: TheNv): { canMat: boolean; khoangCach: number } =>
  t === 'mat' || t === 'bieu-cam' ? { canMat: true, khoangCach: 0.75 } : t === 'toc' ? { canMat: true, khoangCach: 1.2 } : { canMat: false, khoangCach: 3.2 };

// ---- Hoàn tác / làm lại: ngăn xếp hồ sơ (giới hạn 50 bước). Thao tác mới sau khi hoàn tác thì XOÁ nhánh làm lại (như trình soạn thảo).
export class LichSuNv {
  private ds: HoSoV2[];
  private i = 0;
  constructor(dau: HoSoV2, private tran = 50) { this.ds = [dau]; }
  get hienTai(): HoSoV2 { return this.ds[this.i]; }
  get coHoanTac(): boolean { return this.i > 0; }
  get coLamLai(): boolean { return this.i < this.ds.length - 1; }
  them(h: HoSoV2): void {
    if (JSON.stringify(h) === JSON.stringify(this.ds[this.i])) return;
    this.ds = [...this.ds.slice(0, this.i + 1), h];
    if (this.ds.length > this.tran) this.ds.shift();
    this.i = this.ds.length - 1;
  }
  hoanTac(): HoSoV2 | null { if (!this.coHoanTac) return null; this.i -= 1; return this.hienTai; }
  lamLai(): HoSoV2 | null { if (!this.coLamLai) return null; this.i += 1; return this.hienTai; }
}

// ---- Ngẫu nhiên có khóa vùng.
export const VUNG_NV = ['than', 'mat', 'bieu-cam', 'toc', 'trang-phuc'] as const;
export type VungNv = (typeof VUNG_NV)[number];
export const NHAN_VUNG_NV: Record<VungNv, string> = { than: 'Thân', mat: 'Mặt', 'bieu-cam': 'Biểu cảm', toc: 'Tóc', 'trang-phuc': 'Trang phục' };

const chon = <T>(ds: readonly T[], r: () => number): T => ds[Math.floor(r() * ds.length) % ds.length];
const chiSo = (n: number, r: () => number) => Math.floor(r() * n) % n;

/**
 * Hồ sơ ngẫu nhiên: vùng nằm trong `khoa` GIỮ NGUYÊN. Món lọc theo giới (không ra váy cho nam), trang phục người chơi không chọn được
 * (`cskv`) bị loại. Bộ toàn thân thì `chuanHoaV2` tự ép áo / quần về theo bộ. `r` tiêm được để kiểm thử tất định.
 */
export const ngauNhienNv = (h: HoSoV2, khoa: ReadonlySet<VungNv>, r: () => number = Math.random): HoSoV2 => {
  const ra: Record<string, unknown> = { ...h, mat: { ...h.mat } };
  const gioi: GioiTinh = h.gioiTinh;
  if (!khoa.has('than')) Object.assign(ra, { dang: chon(Object.keys(NHAN_DANG), r), cao: (gioi === 'nu' ? 1.5 : 1.6) + Math.round(r() * 18) / 100, da: chiSo(MAU_DA.length, r) });
  if (!khoa.has('mat')) ra.mat = Object.fromEntries(KENH_MAT.map((k) => [k, Math.round((r() * 2 - 1) * KEP_MAT[k] * 0.6 * 100) / 100]));
  if (!khoa.has('bieu-cam')) ra.bieuCam = chon(Object.keys(NHAN_BIEU_CAM), r);
  if (!khoa.has('toc')) Object.assign(ra, { toc: chon(TOC_THEO_GIOI[gioi], r), mauToc: r() < 0.8 ? chiSo(2, r) : chiSo(MAU_TOC.length, r) });
  if (!khoa.has('trang-phuc')) {
    const bo = chon(Object.keys(NHAN_TRANG_PHUC).filter((b) => b !== 'ao-dai' || gioi === 'nu'), r);
    const toanThan = (BO_TOAN_THAN as string[]).includes(bo);
    Object.assign(ra, {
      trangPhuc: bo, mauAo: chiSo(MAU_AO.length, r), mauQuan: chiSo(MAU_AO.length, r), mauGiay: chiSo(MAU_AO.length, r),
      ao: toanThan || r() < 0.3 ? 'theo-bo' : chon(monTheoGioi(NHAN_AO, CHI_NU.ao, gioi), r),
      quan: toanThan || r() < 0.3 ? 'theo-bo' : chon(monTheoGioi(NHAN_QUAN, CHI_NU.quan, gioi), r),
      giay: chon(monTheoGioi(NHAN_GIAY, CHI_NU.giay, gioi), r),
      hoaVanAo: r() < 0.55 ? 'tron' : chon(Object.keys(NHAN_HOA_VAN), r), hoaVanQuan: r() < 0.75 ? 'tron' : chon(Object.keys(NHAN_HOA_VAN), r),
      mu: r() < 0.6 ? 'khong' : chon(Object.keys(NHAN_MU), r), che: r() < 0.85 ? 'khong' : chon(Object.keys(NHAN_CHE_MAT), r),
    });
  }
  return chuanHoaV2(ra);
};

// ---- 5 ô lưu trên thiết bị.
export const SO_O_LUU = 5;
export const KHOA_O_LUU = 'ban-do-3d.nhan-vat-o';
export interface OLuu { hoSo: HoSoV2; luuLuc: number }

export const docOLuu = (kho: Pick<Storage, 'getItem'> | null): Array<OLuu | null> => {
  let tho: unknown = null;
  try { tho = JSON.parse(kho?.getItem(KHOA_O_LUU) ?? 'null'); } catch { /* hỏng: coi như trống */ }
  const ds = Array.isArray(tho) ? tho : [];
  return Array.from({ length: SO_O_LUU }, (_, i) => {
    const o = ds[i] as { hoSo?: unknown; luuLuc?: unknown } | null | undefined;
    return o && typeof o === 'object' && o.hoSo ? { hoSo: chuanHoaV2(o.hoSo), luuLuc: Number(o.luuLuc) || 0 } : null;
  });
};

export const ghiOLuu = (kho: Pick<Storage, 'getItem' | 'setItem'> | null, i: number, h: HoSoV2 | null, luc = Date.now()): Array<OLuu | null> => {
  const ds = docOLuu(kho);
  if (i < 0 || i >= SO_O_LUU) return ds;
  ds[i] = h ? { hoSo: chuanHoaV2(h), luuLuc: luc } : null;
  try { kho?.setItem(KHOA_O_LUU, JSON.stringify(ds)); } catch { /* chế độ riêng tư */ }
  return ds;
};
