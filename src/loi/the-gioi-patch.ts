/**
 * LỚP SỬA THẾ GIỚI - `WorldPatch` (đợt 4, Phase D1) - THUẦN. Thế giới SINH từ dữ liệu mở (OSM, DEM) giữ nguyên; studio chỉ lưu
 * các THAO TÁC đè lên nó, gom theo ô 256 m: ẩn / sửa thuộc tính đối tượng sinh, thêm mô hình, chỉnh độ cao, khoanh vùng.
 * Gói xuất bản = JSON có mã băm, lưu ở D1 (không dùng R2: kích hoạt R2 đòi khai thẻ thanh toán - trái nguyên tắc 0 đồng).
 *
 * ĐỊNH DANH ĐỐI TƯỢNG SINH: dữ liệu nhà / đường đã bỏ mã OSM lúc dựng (`tools/geo`), nên định danh = loại + băm hình học làm tròn
 * 0,1 m (`maNha`, `maDuong`). Tất định theo tệp dữ liệu: dựng lại dữ liệu mà hình đổi thì thao tác tro vào đối tượng cũ bị BỎ QUA
 * (đếm vào `boQua`, studio hiện cảnh báo) chứ không áp nhầm sang đối tượng khác.
 */
import { NHAN_KIEU_BIEN, type KieuBien } from './bien-cong';
import { laLoaiMat, type LoaiMat } from './loai-mat';
import { laPhanCach, type PhanCach } from './dai-phan-cach';
import { laDoanGach, laKieuGach, laVachKe, type DoanGach, type KieuGach, type VachKe } from './vach-gach';
import { docCongTrinhTs, type CongTrinhTs } from './dung-cong-trinh';
import { apLuoiNhap, apNetCo, giaiMaLuoi, sanNen, type Falloff, type KieuCo } from './co-dia-hinh';
import type { ThamSoRai } from './rai';
import { laKieuHt, THONG_SO_HT, type KieuHt } from './ha-tang-tuyen';
import { laKieuHh, MAC_DINH_HH, type KieuHh } from './hu-hong';
import { laCotDoc, laKieuBien as laKieuBienBao, type CotDoc, type KieuBien as KieuBienBao } from './bien-bao';
import { chuanHoaMatBang, type MatBang } from './mat-bang';
import { chuanHoaVachKe, type VachKeMat } from './vach-ke-mat';
import { chuanHoaCauThang, type CauThang } from './cau-thang';
import { chuanHoaNenMong, type NenMong } from './nen-mong';
import { chuanHoaCoRai, type CoRai } from './co-rai';
import type { Duong, Nha } from '../the-gioi/duong-nha';

export const PHIEN_BAN_PATCH = 1;
export const CO_O = 256;

/** Đợt 9 Q11: `mat-nuoc` = ao / hồ / mặt nước khoanh mới (TER-09, mực nước chỉnh được). */
export type KieuVung = 'ruong-lua' | 'hang-rao' | 'khu-dan-cu' | 'vuon-cay' | 'bai-do' | 'khu-cam' | 'mat-nuoc';
export const KIEU_VUNG: readonly KieuVung[] = ['ruong-lua', 'hang-rao', 'khu-dan-cu', 'vuon-cay', 'bai-do', 'khu-cam', 'mat-nuoc'];

/** Thuộc tính sửa được của đối tượng sinh (D3 mở rộng thuộc tính đường). */
export interface SuaNha { cao?: number }
/**
 * Đợt 7: MẶT CẮT NGANG sửa được - `viaHe` (m mỗi bên, 0 = không hè), `ranh` (bề ngang rãnh sát bó vỉa, m), `sauRanh` (độ sâu rãnh, m),
 * `cachCong` (khoảng cách miệng cống, m; 0 = không cống). Vắng = trò chơi dùng mặc định theo cấp đường như trước.
 */
/** `phanCach` (đợt 9 Q10, Z4 / Y20): dải phân cách giữa / hai bên lòng đường (`loi/dai-phan-cach.ts`); `null` = bỏ dải đã đặt. */
export interface MatCat { viaHe?: number; ranh?: number; sauRanh?: number; cachCong?: number; phanCach?: PhanCach | null; /** Đợt 9 Q10 (Z11): cột đèn / cột điện hàng loạt dọc tuyến. */ cotDoc?: CotDoc | null;
  /** Đợt 9 Q10 (P11): vạch kẻ tùy chỉnh, kiểu gạch vỉa hè cả tuyến + từng đoạn (`loi/vach-gach.ts`). */
  vachKe?: VachKe | null; gachHe?: KieuGach; gachHeDoan?: DoanGach[] }
/** `tocMin` (đợt 9 Q6, Z12): tốc độ TỐI THIỂU của tuyến (km/h) - đồng hồ hiện biển xanh, chạy chậm hơn lâu thì nhắc. */
export interface SuaDuong extends MatCat { ten?: string | null; rong?: number; tocDo?: number; tocMin?: number; mat?: LoaiMat; matNen?: LoaiMat; motChieu?: boolean }

/**
 * Đợt 7: SỬA KHUÔN VIÊN công trình (trụ sở, trường, chợ, chùa...). Mô hình là các BỘ PHẬN có tên (`tools/blender/cong-trinh.py`:
 * `nha-chinh`, `hang-rao`, `cot-co`, `cay-1`...). Mỗi bộ phận: dời (m, hệ tọa độ RIÊNG của công trình: x ngang, z dọc, mặt trước -z),
 * xoay quanh tâm của nó (rad), co giãn, ẩn, đổi màu từng mảng (`mau`: cặp [màu cũ, màu mới] dạng #rrggbb).
 * `dich`: dời / xoay CẢ khuôn viên so với chỗ trò chơi tự đặt.
 */
export interface SuaPhan { an?: boolean; dx?: number; dy?: number; dz?: number; xoay?: number; co?: number; mau?: Array<[string, string]> }

/** ST10: sửa một BẢN THỂ sinh từ mã (`loi/tai-nguyen-sinh.ts`): dời (m), xoay (rad), co - quanh vị trí trò chơi tự đặt. */
export interface SuaSinh { dx?: number; dz?: number; xoay?: number; co?: number }

export type ThaoTac =
  | { loai: 'an'; id: string }
  // ST10 (14/11/2026): CỤ THỂ HÓA bản thể sinh `sinh:<loại>:...` (đèn đường, cột điện, thùng rác, biển thi công, cây); `x`, `z` = vị
  // trí gốc lúc sửa (gom ô). Ẩn bản thể = `an` cùng mã. Trò chơi dựng ở ST10g; trước đó `apPatch` gom vào `anSinh` / `suaSinh`.
  | { loai: 'sua-sinh'; id: string; x: number; z: number; gt: SuaSinh }
  | { loai: 'sua-nha'; id: string; gt: SuaNha }
  | { loai: 'sua-duong'; id: string; gt: SuaDuong }
  // Đợt 9 Q12 (W4.3): `tuyen` + `toc` (km/h) = mô hình (phương tiện) CHẠY đi chạy lại theo tuyến đó trong trò chơi.
  | { loai: 'them'; id: string; mo: string; x: number; z: number; y?: number; xoay: number; co: number; tuyen?: Array<[number, number]>; toc?: number }
  | { loai: 'do-cao'; id: string; x: number; z: number; banKinh: number; doi: number }
  // Đợt 9 Q11 (Z10, TER-09): `mucNuoc` = nước ruộng sâu (m, 0-0,4) của ruộng lúa; `muc` = mực nước tuyệt đối của vùng mặt nước.
  | { loai: 'vung'; id: string; kieu: KieuVung; vong: Array<[number, number]>; mucNuoc?: number; muc?: number; lo?: Array<Array<[number, number]>> }
  // Đợt 9 Q17 (W4.3 scatter): rải mô hình theo vùng / nét cọ - chỉ lưu THAM SỐ + hạt, trò chơi sinh lại tất định (`loi/rai.ts`).
  | ({ loai: 'rai'; id: string } & ThamSoRai)
  // Đợt 9 Q11 (Z1, TER-09, W4.2): hạ tầng theo tuyến (`loi/ha-tang-tuyen.ts`) + hư hỏng mặt đường (`loi/hu-hong.ts`) + mực nước hồ OSM.
  | { loai: 'ha-tang'; id: string; kieu: KieuHt; diem: Array<[number, number]>; rong?: number; cao?: number; muc?: number; ten?: string | null }
  | { loai: 'hu-hong'; id: string; kieu: KieuHh; x: number; z: number; r: number; sau: number }
  | { loai: 'sua-ho'; id: string; muc: number }
  // Đợt 9 Q14 (TER-01..08): nét cọ địa hình, san nền theo đa giác, lưới cao độ nhập (heightmap, Uint16 base64), sơn lớp mặt đất.
  | { loai: 'net-co'; id: string; kieu: KieuCo; diem: Array<[number, number]>; apLuc?: number[]; banKinh: number; cuong: number; falloff: Falloff; muc?: number }
  | { loai: 'san-nen'; id: string; vong: Array<[number, number]>; le: number; muc?: number }
  | { loai: 'luoi-cao'; id: string; x0: number; z0: number; buoc: number; cot: number; hang: number; min: number; max: number; du: string; cheDo: 'thay' | 'cong' }
  | { loai: 'son-dat'; id: string; lop: LopDat; diem: Array<[number, number]>; banKinh: number; tuDong?: boolean }
  // Đợt 9 Q13 (đợt 8 P10): công trình THAM SỐ (`loi/dung-cong-trinh.ts`) đặt tại (x, z), hướng mặt trước; `mau` = tham số mẫu đã sinh ra nó.
  | { loai: 'cong-trinh-ts'; id: string; x: number; z: number; huong: number; ten?: string; ts: CongTrinhTs; mau?: { rong: number; sau: number; soTang: number } }
  // Đợt 6 P2: VẼ MỚI ở studio (kiểu iD "Line" / "Area: Building"). Trò chơi dựng chúng y như đường / nhà sinh từ OSM.
  | ({ loai: 'them-duong'; id: string; cap: CapDuong; rong: number; ten: string | null; diem: Array<[number, number]>; mat?: SuaDuong['mat']; matNen?: SuaDuong['matNen']; tocDo?: number; tocMin?: number; motChieu?: boolean } & MatCat)
  | { loai: 'them-nha'; id: string; kieuNha: 'nha' | 'chua'; cao: number; vong: Array<[number, number]> }
  // Đợt 7: chèn đỉnh vào đường SINH (để đường mới nối vào GIỮA nó thành nút giao thật - nút giao chỉ hình thành ở đỉnh chung).
  | { loai: 'chen-dinh'; id: string; duong: string; diem: [number, number] }
  // Đợt 9 Q8 (Y8, Y21): gán địa danh (mã) cho công trình, chữ riêng trên biển cổng, kiểu biển theo loại công trình (`khong` = bỏ biển).
  // Đợt 9 Q10 (Z11): biển báo đặt bất kỳ (kiểu, số của biển tốc độ, hướng mặt biển nhìn về (sin, cos)).
  | { loai: 'bien-bao'; id: string; kieu: KieuBienBao; x: number; z: number; huong: number; so?: number }
  | { loai: 'cong-trinh'; id: string; ma: string; dich?: { dx: number; dz: number; xoay: number }; phan: Record<string, SuaPhan>; diaDanh?: string; tenCong?: string; kieuBien?: KieuBien | 'tu-dong' }
  // E2d (26/10/2026): GẮN địa danh (`dd`) / đơn vị (`dv`) mã `ma` vào TÒA NHÀ `toa` (mã mô hình thêm / nhà mới / nhà OSM `maNha` /
  // công trình tham số / khuôn viên `ct:<mã>`). Nhiều đơn vị -> một tòa. `x`, `z` = điểm neo của tòa lúc gắn (để biết tòa đã dời);
  // `vong` + `cao` = KHUNG tòa chụp lúc gắn - trò chơi tô sáng theo khung, không phải tự tìm lại hình của từng loại tòa.
  | { loai: 'gan-toa'; id: string; kieu: 'dd' | 'dv'; ma: string; toa: string; x: number; z: number; vong: Array<[number, number]>; cao: number }
  // ST4 (13/11/2026): MẶT BẰNG (đa giác + vật liệu + cao độ / độ dốc + bó vỉa, `loi/mat-bang.ts`) và VẠCH KẺ đặt tự do (`loi/vach-ke-mat.ts`).
  // Trò chơi dựng ở ST4g; trước đó `apPatch` gom vào `matBang` / `vachKe` và bộ dựng trò chơi bỏ qua.
  | ({ loai: 'mat-bang'; id: string } & MatBang)
  | ({ loai: 'vach-ke'; id: string } & VachKeMat)
  // ST5 (13/11/2026): CẦU THANG theo tuyến (`loi/cau-thang.ts`), NỀN MÓNG + sàn (`loi/nen-mong.ts`), nét cọ RẢI THẢM CỎ (`loi/co-rai.ts`).
  // Trò chơi dựng ở ST5g; trước đó `apPatch` gom vào `cauThang` / `nenMong` / `coRai` và bộ dựng trò chơi bỏ qua.
  | ({ loai: 'cau-thang'; id: string } & CauThang)
  | ({ loai: 'nen-mong'; id: string } & NenMong)
  | ({ loai: 'co-rai'; id: string } & CoRai);

/** Đợt 9 Q14 (TER-06): 8 lớp vật liệu mặt đất sơn bằng cọ. */
export const LOP_DAT = ['co', 'da', 'dat', 'nhua', 'cat', 'soi', 'la-kho', 'nuoc-nong'] as const;
export type LopDat = (typeof LOP_DAT)[number];
/** Cấp đường vẽ mới được (cùng tên cấp OSM mà `loi/hinh-duong.ts` hiểu) + bề rộng mặc định khớp dữ liệu sinh. */
/** Đợt 9 Q10 (Z7): thêm Cao tốc (`motorway`), Hương lộ (`huong-lo`); `track` (Đường đất) chỉ còn cho dữ liệu cũ - studio tự chuyển. */
export type CapDuong = 'motorway' | 'primary' | 'secondary' | 'huong-lo' | 'tertiary' | 'unclassified' | 'residential' | 'service' | 'track' | 'path';
export const RONG_MAC_DINH: Record<CapDuong, number> = { motorway: 22, 'huong-lo': 7, primary: 10, secondary: 8, tertiary: 7, unclassified: 5, residential: 5, service: 4, track: 3, path: 1.6 };
export const CAP_DUONG = Object.keys(RONG_MAC_DINH) as CapDuong[];

export interface WorldPatch { v: typeof PHIEN_BAN_PATCH; o: Record<string, ThaoTac[]> }

export const PATCH_RONG: WorldPatch = { v: PHIEN_BAN_PATCH, o: {} };

/** Khóa ô 256 m chứa điểm (x, z). */
export const khoaO = (x: number, z: number): string => `${Math.floor(x / CO_O)}_${Math.floor(z / CO_O)}`;

const bamChu = (s: string): string => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};
const lamTron = (v: Array<[number, number]>) => v.map(([x, z]) => `${Math.round(x * 10)},${Math.round(z * 10)}`).join(';');
export const maNha = (n: Pick<Nha, 'loai' | 'vong'>): string => `nha:${n.loai}:${bamChu(lamTron(n.vong))}`;
export const maDuong = (d: Pick<Duong, 'cap' | 'diem'>): string => `duong:${d.cap}:${bamChu(lamTron(d.diem))}`;
/** Ô của đối tượng sinh = ô chứa điểm đầu / đỉnh đầu (ổn định, rẻ). */
export const oCua = (v: Array<[number, number]>): string => khoaO(v[0][0], v[0][1]);

// ---- Kiểm + chuẩn hóa (dữ liệu từ máy chủ / studio / agent đều đi qua đây).
const so = (x: unknown, min: number, max: number): number | null => (typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max ? x : null);
const ma = (x: unknown): string | null => (typeof x === 'string' && /^[a-z0-9:_.-]{1,120}$/i.test(x) ? x : null);
const TAM = 20000; // tọa độ cảnh (m) - xã rộng ~15 km

const docVong = (x: unknown, min: number, max: number): Array<[number, number]> | null => {
  if (!Array.isArray(x) || x.length < min || x.length > max) return null;
  const ra: Array<[number, number]> = [];
  for (const p of x as unknown[]) {
    const px = so((p as number[])?.[0], -TAM, TAM); const pz = so((p as number[])?.[1], -TAM, TAM);
    if (px === null || pz === null) return null;
    ra.push([px, pz]);
  }
  return ra;
};

/** Đọc các trường mặt cắt hợp lệ (trường hỏng bị bỏ, không làm hỏng cả thao tác). */
const docMatCat = (g: Record<string, unknown>): MatCat => {
  const ra: MatCat = {};
  const viaHe = so(g.viaHe, 0, 10); if (viaHe !== null) ra.viaHe = viaHe;
  const ranh = so(g.ranh, 0, 3); if (ranh !== null) ra.ranh = ranh;
  const sauRanh = so(g.sauRanh, 0, 2); if (sauRanh !== null) ra.sauRanh = sauRanh;
  const cachCong = so(g.cachCong, 0, 200); if (cachCong !== null) ra.cachCong = cachCong;
  if (g.cotDoc === null) ra.cotDoc = null; else if (laCotDoc(g.cotDoc)) ra.cotDoc = { kieu: g.cotDoc.kieu, cach: g.cotDoc.cach, ben: g.cotDoc.ben };
  if (g.vachKe === null) ra.vachKe = null; else if (laVachKe(g.vachKe)) { const v = g.vachKe; ra.vachKe = { tim: v.tim, mau: v.mau, son: v.son, nghi: v.nghi, mep: v.mep, dungToiVia: v.dungToiVia }; }
  if (laKieuGach(g.gachHe)) ra.gachHe = g.gachHe;
  if (Array.isArray(g.gachHeDoan)) { const dg = g.gachHeDoan.slice(0, 50).filter(laDoanGach).map((x) => ({ tu: x.tu, den: x.den, kieu: x.kieu })); if (dg.length) ra.gachHeDoan = dg; }
  if (g.phanCach === null) ra.phanCach = null; else if (laPhanCach(g.phanCach)) ra.phanCach = { kieu: g.phanCach.kieu, viTri: g.phanCach.viTri, ...(g.phanCach.rong !== undefined ? { rong: g.phanCach.rong } : {}) };
  return ra;
};
const MAU_HEX = /^#[0-9a-f]{6}$/;
const docSuaPhan = (x: unknown): SuaPhan | null => {
  if (!x || typeof x !== 'object') return null;
  const g = x as Record<string, unknown>;
  const ra: SuaPhan = {};
  if (g.an === true) ra.an = true;
  for (const [k, min, max] of [['dx', -200, 200], ['dy', -50, 50], ['dz', -200, 200], ['xoay', -10, 10], ['co', 0.05, 20]] as const) {
    const v = so(g[k], min, max); if (v !== null) ra[k] = v;
  }
  if (Array.isArray(g.mau)) {
    const m = (g.mau as unknown[]).filter((c): c is [string, string] => Array.isArray(c) && c.length === 2 && MAU_HEX.test(String(c[0])) && MAU_HEX.test(String(c[1]))).slice(0, 64);
    if (m.length) ra.mau = m.map(([a, b]) => [a, b]);
  }
  return Object.keys(ra).length ? ra : null;
};

/**
 * Đợt 9 Q16 (Outliner / Inspector): mọi thao tác TẠO có thể mang NHÓM (thư mục), THẺ, TÊN chung - thêm sau khi kiểm từng loại.
 */
/** ST10: kiểm + kẹp giá trị sửa bản thể (dời <= 30 m, xoay rad, co 0,2-5); trường hỏng / mặc định bị bỏ, không còn gì -> null. */
export const docSuaSinh = (g: unknown): SuaSinh | null => {
  if (!g || typeof g !== 'object') return null;
  const o = g as Record<string, unknown>; const ra: SuaSinh = {};
  for (const [k, min, max] of [['dx', -30, 30], ['dz', -30, 30], ['xoay', -7, 7], ['co', 0.2, 5]] as const) { const v = so(o[k], min, max); if (v !== null && !(k === 'co' ? v === 1 : v === 0)) ra[k] = v; }
  return Object.keys(ra).length ? ra : null;
};
const MA_SINH = /^sinh:[a-z-]+:-?\d+_-?\d+$/;

const docThaoTac = (t: Record<string, unknown>): ThaoTac | null => {
  const r = docThaoTacLoai(t);
  if (!r || ['an', 'sua-nha', 'sua-duong', 'sua-ho', 'cong-trinh', 'gan-toa', 'sua-sinh'].includes(r.loai)) return r;
  const o = r as ThaoTac & { nhom?: string; the?: string[]; ten?: string | null };
  if (typeof t.nhom === 'string' && t.nhom.trim() && t.nhom.length <= 60) o.nhom = t.nhom.trim();
  if (Array.isArray(t.the)) { const th = [...new Set(t.the.filter((x): x is string => typeof x === 'string').map((x) => x.trim().toLowerCase()).filter((x) => x && x.length <= 30))].slice(0, 12); if (th.length) o.the = th; }
  if (!('ten' in o) && typeof t.ten === 'string' && t.ten.length <= 120) o.ten = t.ten;
  return o;
};
const docThaoTacLoai = (t: Record<string, unknown>): ThaoTac | null => {
  const id = ma(t?.id);
  if (!id) return null;
  switch (t.loai) {
    case 'an': return { loai: 'an', id };
    case 'sua-sinh': {
      const x = so(t.x, -TAM, TAM); const z = so(t.z, -TAM, TAM); const gt = docSuaSinh(t.gt);
      return MA_SINH.test(id) && x !== null && z !== null && gt ? { loai: 'sua-sinh', id, x, z, gt } : null;
    }
    case 'sua-nha': {
      const cao = so((t.gt as SuaNha | undefined)?.cao, 2, 120);
      return cao === null ? null : { loai: 'sua-nha', id, gt: { cao } };
    }
    case 'sua-duong': {
      const g = (t.gt ?? {}) as Record<string, unknown>;
      const gt: SuaDuong = {};
      if (g.ten === null || (typeof g.ten === 'string' && g.ten.length <= 120)) gt.ten = g.ten as string | null;
      const rong = so(g.rong, 1.5, 40); if (rong !== null) gt.rong = rong;
      const tocDo = so(g.tocDo, 5, 120); if (tocDo !== null) gt.tocDo = tocDo;
      const tocMin = so(g.tocMin, 5, 100); if (tocMin !== null) gt.tocMin = tocMin;
      if (laLoaiMat(g.mat)) gt.mat = g.mat;
      if (laLoaiMat(g.matNen)) gt.matNen = g.matNen;
      if (typeof g.motChieu === 'boolean') gt.motChieu = g.motChieu;
      Object.assign(gt, docMatCat(g));
      return Object.keys(gt).length ? { loai: 'sua-duong', id, gt } : null;
    }
    case 'them': {
      const mo = ma(t.mo); const x = so(t.x, -TAM, TAM); const z = so(t.z, -TAM, TAM);
      const xoay = so(t.xoay ?? 0, -10, 10); const co = so(t.co ?? 1, 0.05, 20); const y = t.y === undefined ? undefined : so(t.y, -100, 2000);
      if (!mo || x === null || z === null || xoay === null || co === null || y === null) return null;
      const tuyen = t.tuyen === undefined ? null : docVong(t.tuyen, 2, 200); const toc = so(t.toc, 1, 120);
      return { loai: 'them', id, mo, x, z, xoay, co, ...(y === undefined ? {} : { y }), ...(tuyen && toc !== null ? { tuyen, toc } : {}) };
    }
    case 'do-cao': {
      const x = so(t.x, -TAM, TAM); const z = so(t.z, -TAM, TAM); const banKinh = so(t.banKinh, 1, 200); const doi = so(t.doi, -50, 50);
      return x === null || z === null || banKinh === null || doi === null ? null : { loai: 'do-cao', id, x, z, banKinh, doi };
    }
    case 'vung': {
      if (!KIEU_VUNG.includes(t.kieu as KieuVung) || !Array.isArray(t.vong) || t.vong.length < 3 || t.vong.length > 500) return null;
      const vong: Array<[number, number]> = [];
      for (const p of t.vong as unknown[]) {
        const x = so((p as number[])?.[0], -TAM, TAM); const z = so((p as number[])?.[1], -TAM, TAM);
        if (x === null || z === null) return null;
        vong.push([x, z]);
      }
      const mucNuoc = so(t.mucNuoc, 0, 0.4); const muc = so(t.muc, -100, 2000);
      const lo = Array.isArray(t.lo) ? (t.lo as unknown[]).slice(0, 20).map((l) => docVong(l, 3, 500)).filter((l): l is Array<[number, number]> => Boolean(l)) : [];
      return { loai: 'vung', id, kieu: t.kieu as KieuVung, vong, ...(mucNuoc !== null ? { mucNuoc } : {}), ...(muc !== null ? { muc } : {}), ...(lo.length ? { lo } : {}) };
    }
    case 'rai': {
      const mau = Array.isArray(t.mau) ? (t.mau as unknown[]).map(ma).filter((x): x is string => Boolean(x)).slice(0, 8) : [];
      const vong = t.vong === undefined ? null : docVong(t.vong, 3, 500); const diem = t.diem === undefined ? null : docVong(t.diem, 1, 500);
      const matDo = so(t.matDo, 1, 2000); const hat = so(t.hat, 0, 2 ** 31); const coMin = so(t.coMin ?? 0.8, 0.1, 10); const coMax = so(t.coMax ?? 1.2, 0.1, 10);
      const docToiDa = so(t.docToiDa ?? 30, 0, 90); const cachToiThieu = so(t.cachToiThieu ?? 3, 0, 100); const banKinh = so(t.banKinh ?? 10, 1, 300);
      if (!mau.length || (!vong && !diem) || matDo === null || hat === null || coMin === null || coMax === null || docToiDa === null || cachToiThieu === null || banKinh === null) return null;
      return { loai: 'rai', id, mau, ...(vong ? { vong } : { diem: diem!, banKinh }), matDo, hat: Math.round(hat), coMin: Math.min(coMin, coMax), coMax: Math.max(coMin, coMax), docToiDa, cachToiThieu, tranhDuong: t.tranhDuong !== false, tranhNha: t.tranhNha !== false };
    }
    case 'ha-tang': {
      const diem = docVong(t.diem, 2, 500);
      if (!laKieuHt(t.kieu) || !diem) return null;
      const ra: Extract<ThaoTac, { loai: 'ha-tang' }> = { loai: 'ha-tang', id, kieu: t.kieu, diem };
      const rong = so(t.rong, 0.2, 200); if (rong !== null && THONG_SO_HT[t.kieu].rong > 0) ra.rong = rong;
      const cao = so(t.cao, 0, 40); if (cao !== null) ra.cao = cao;
      const muc = so(t.muc, -100, 2000); if (muc !== null && t.kieu === 'song') ra.muc = muc;
      if (typeof t.ten === 'string' && t.ten.length <= 120) ra.ten = t.ten;
      return ra;
    }
    case 'mat-bang': {
      const mb = chuanHoaMatBang(t, docVong(t.vong, 3, 400));
      return mb ? { loai: 'mat-bang', id, ...mb } : null;
    }
    case 'vach-ke': {
      const vk = chuanHoaVachKe(t, docVong(t.diem, 2, 400));
      return vk ? { loai: 'vach-ke', id, ...vk } : null;
    }
    case 'cau-thang': {
      const ct = chuanHoaCauThang(t, docVong(t.diem, 2, 64));
      return ct ? { loai: 'cau-thang', id, ...ct } : null;
    }
    case 'nen-mong': {
      const nm = chuanHoaNenMong(t, docVong(t.vong, 3, 400));
      return nm ? { loai: 'nen-mong', id, ...nm } : null;
    }
    case 'co-rai': {
      const cr = chuanHoaCoRai(t, docVong(t.diem, 1, 500));
      return cr ? { loai: 'co-rai', id, ...cr } : null;
    }
    case 'hu-hong': {
      const x = so(t.x, -TAM, TAM); const z = so(t.z, -TAM, TAM);
      if (!laKieuHh(t.kieu) || x === null || z === null) return null;
      const md = MAC_DINH_HH[t.kieu];
      return { loai: 'hu-hong', id, kieu: t.kieu, x, z, r: so(t.r, 0.15, 30) ?? md.r, sau: so(t.sau, 0.01, 3) ?? md.sau };
    }
    case 'cong-trinh-ts': {
      const x = so(t.x, -TAM, TAM); const z = so(t.z, -TAM, TAM); const huong = so(t.huong ?? 0, -10, 10); const ts = docCongTrinhTs(t.ts);
      if (x === null || z === null || huong === null || !ts) return null;
      const m = t.mau as { rong?: unknown; sau?: unknown; soTang?: unknown } | undefined;
      const rong = so(m?.rong, 2, 200); const sau = so(m?.sau, 2, 200); const soTang = so(m?.soTang, 1, 30);
      return { loai: 'cong-trinh-ts', id, x, z, huong, ts, ...(typeof t.ten === 'string' && t.ten.length <= 120 ? { ten: t.ten } : {}), ...(rong !== null && sau !== null && soTang !== null ? { mau: { rong, sau, soTang } } : {}) };
    }
    case 'net-co': {
      const diem = docVong(t.diem, 1, 500); const banKinh = so(t.banKinh, 5, 400); const cuong = so(t.cuong, 0, 30);
      if (!diem || !['nang', 'ha', 'phang', 'muot'].includes(t.kieu as string) || !['tuyen', 'muot', 'hang'].includes(t.falloff as string) || banKinh === null || cuong === null) return null;
      const ra: Extract<ThaoTac, { loai: 'net-co' }> = { loai: 'net-co', id, kieu: t.kieu as KieuCo, diem, banKinh, cuong, falloff: t.falloff as Falloff };
      if (Array.isArray(t.apLuc) && t.apLuc.length === diem.length && t.apLuc.every((v) => typeof v === 'number' && v >= 0 && v <= 1)) ra.apLuc = (t.apLuc as number[]).map((v) => Math.round(v * 100) / 100);
      const muc = so(t.muc, -200, 3000); if (muc !== null) ra.muc = muc;
      return ra;
    }
    case 'san-nen': {
      const vong = docVong(t.vong, 3, 200); const le = so(t.le ?? 15, 0, 200); const muc = so(t.muc, -200, 3000);
      return vong && le !== null ? { loai: 'san-nen', id, vong, le, ...(muc !== null ? { muc } : {}) } : null;
    }
    case 'luoi-cao': {
      const x0 = so(t.x0, -TAM, TAM); const z0 = so(t.z0, -TAM, TAM); const buoc = so(t.buoc, 5, 500); const cot = so(t.cot, 2, 300); const hang = so(t.hang, 2, 300);
      const min = so(t.min, -500, 4000); const max = so(t.max, -500, 4000);
      if (x0 === null || z0 === null || buoc === null || cot === null || hang === null || min === null || max === null || !Number.isInteger(cot) || !Number.isInteger(hang) || typeof t.du !== 'string' || !['thay', 'cong'].includes(t.cheDo as string)) return null;
      if (!giaiMaLuoi(t.du, cot * hang, min, max)) return null;
      return { loai: 'luoi-cao', id, x0, z0, buoc, cot, hang, min, max, du: t.du, cheDo: t.cheDo as 'thay' | 'cong' };
    }
    case 'son-dat': {
      const diem = docVong(t.diem, 1, 500); const banKinh = so(t.banKinh, 0.5, 100);
      if (!diem || banKinh === null || !(LOP_DAT as readonly string[]).includes(t.lop as string)) return null;
      return { loai: 'son-dat', id, lop: t.lop as LopDat, diem, banKinh, ...(t.tuDong === true ? { tuDong: true } : {}) };
    }
    case 'sua-ho': {
      const muc = so(t.muc, -100, 2000);
      return /^ho:\d+$/.test(id) && muc !== null ? { loai: 'sua-ho', id, muc } : null;
    }
    case 'them-duong': {
      const cap = CAP_DUONG.includes(t.cap as CapDuong) ? (t.cap as CapDuong) : null;
      const rong = so(t.rong, 1.5, 40);
      const diem = docVong(t.diem, 2, 500);
      if (!cap || rong === null || !diem) return null;
      const ten = typeof t.ten === 'string' && t.ten.length <= 120 ? t.ten : null;
      const ra: ThaoTac = { loai: 'them-duong', id, cap, rong, ten, diem };
      if (laLoaiMat(t.mat)) ra.mat = t.mat;
      if (laLoaiMat(t.matNen)) ra.matNen = t.matNen;
      const tocDo = so(t.tocDo, 5, 120); if (tocDo !== null) ra.tocDo = tocDo;
      const tocMin = so(t.tocMin, 5, 100); if (tocMin !== null) ra.tocMin = tocMin;
      if (typeof t.motChieu === 'boolean') ra.motChieu = t.motChieu;
      return { ...ra, ...docMatCat(t) } as ThaoTac;
    }
    case 'chen-dinh': {
      const duong = ma(t.duong); const p = docVong([t.diem], 1, 1);
      return duong && p ? { loai: 'chen-dinh', id, duong, diem: p[0] } : null;
    }
    case 'bien-bao': {
      const x = so(t.x, -20000, 20000); const z = so(t.z, -20000, 20000); const huong = so(t.huong ?? 0, -10, 10);
      if (!laKieuBienBao(t.kieu) || x === null || z === null || huong === null) return null;
      const sb = so(t.so, 5, 120);
      return { loai: 'bien-bao', id, kieu: t.kieu, x, z, huong, ...(sb !== null ? { so: Math.round(sb) } : {}) };
    }
    case 'cong-trinh': {
      const maCt = typeof t.ma === 'string' && /^[a-z0-9][a-z0-9._-]{0,119}$/i.test(t.ma) ? t.ma : null;
      if (!maCt || !t.phan || typeof t.phan !== 'object') return null;
      const phan: Record<string, SuaPhan> = {};
      for (const [k, v] of Object.entries(t.phan as Record<string, unknown>).slice(0, 80)) {
        const sp = /^[a-z0-9-]{1,40}$/.test(k) ? docSuaPhan(v) : null;
        if (sp) phan[k] = sp;
      }
      const d0 = t.dich as Record<string, unknown> | undefined;
      const dx = so(d0?.dx, -300, 300); const dz = so(d0?.dz, -300, 300); const xoay = so(d0?.xoay ?? 0, -10, 10);
      const ra: ThaoTac = { loai: 'cong-trinh', id, ma: maCt, phan };
      if (dx !== null && dz !== null && xoay !== null && (dx || dz || xoay)) ra.dich = { dx, dz, xoay };
      if (typeof t.diaDanh === 'string' && /^[a-z0-9][a-z0-9._-]{0,59}$/i.test(t.diaDanh)) ra.diaDanh = t.diaDanh;
      if (typeof t.tenCong === 'string' && t.tenCong.trim() && t.tenCong.length <= 120) ra.tenCong = t.tenCong.trim();
      if (typeof t.kieuBien === 'string' && t.kieuBien in NHAN_KIEU_BIEN) ra.kieuBien = t.kieuBien as KieuBien | 'tu-dong';
      return ra;
    }
    case 'them-nha': {
      const cao = so(t.cao, 2, 120); const vong = docVong(t.vong, 3, 200);
      if (cao === null || !vong || (t.kieuNha !== 'nha' && t.kieuNha !== 'chua')) return null;
      return { loai: 'them-nha', id, kieuNha: t.kieuNha, cao, vong };
    }
    case 'gan-toa': {
      const maG = typeof t.ma === 'string' && /^[a-z0-9][a-z0-9._-]{0,59}$/i.test(t.ma) ? t.ma : null; const toa = ma(t.toa);
      const x = so(t.x, -TAM, TAM); const z = so(t.z, -TAM, TAM); const cao = so(t.cao, 0.5, 200); const vong = docVong(t.vong, 3, 64);
      if ((t.kieu !== 'dd' && t.kieu !== 'dv') || !maG || !toa || x === null || z === null || cao === null || !vong) return null;
      return { loai: 'gan-toa', id, kieu: t.kieu, ma: maG, toa, x, z, vong, cao };
    }
    default: return null;
  }
};

/**
 * DI TRÚ + chuẩn hóa: nhận patch bất kỳ phiên bản đã biết (hiện có v1; bản "v0" thử nghiệm là mảng thao tác phẳng, chưa gom ô) -> v1
 * hợp lệ. Thao tác hỏng bị bỏ (đếm `hong`), không làm hỏng cả gói. Phiên bản LỚN HƠN bản trò chơi biết -> null (trò chơi cũ không
 * đoán nghĩa dữ liệu mới - giữ thế giới sinh nguyên bản).
 */
export const diTruPatch = (tho: unknown): { patch: WorldPatch; hong: number } | null => {
  let ds: Array<[string | null, unknown]> = [];
  if (Array.isArray(tho)) ds = tho.map((t) => [null, t]);
  else if (tho && typeof tho === 'object') {
    const p = tho as { v?: unknown; o?: unknown };
    if (typeof p.v === 'number' && p.v > PHIEN_BAN_PATCH) return null;
    if (p.v !== PHIEN_BAN_PATCH || !p.o || typeof p.o !== 'object') return null;
    for (const [k, arr] of Object.entries(p.o as Record<string, unknown>)) if (Array.isArray(arr)) for (const t of arr) ds.push([k, t]);
  } else return null;
  const patch: WorldPatch = { v: PHIEN_BAN_PATCH, o: {} };
  let hong = 0;
  for (const [k0, t] of ds) {
    const tt = docThaoTac(t as Record<string, unknown>);
    if (!tt) { hong += 1; continue; }
    const k = k0 && /^-?\d+_-?\d+$/.test(k0) ? k0 : tt.loai === 'them' || tt.loai === 'sua-sinh' || tt.loai === 'do-cao' || tt.loai === 'bien-bao' || tt.loai === 'hu-hong' || tt.loai === 'cong-trinh-ts' || tt.loai === 'gan-toa' ? khoaO(tt.x, tt.z) : tt.loai === 'ha-tang' || tt.loai === 'net-co' || tt.loai === 'son-dat' ? oCua(tt.diem) : tt.loai === 'rai' ? oCua(tt.vong ?? tt.diem!) : tt.loai === 'san-nen' ? oCua(tt.vong) : tt.loai === 'luoi-cao' ? khoaO(tt.x0, tt.z0) : tt.loai === 'vung' || tt.loai === 'them-nha' || tt.loai === 'mat-bang' || tt.loai === 'nen-mong' ? oCua(tt.vong) : tt.loai === 'vach-ke' || tt.loai === 'cau-thang' || tt.loai === 'co-rai' ? oCua(tt.diem) : tt.loai === 'them-duong' ? oCua(tt.diem) : tt.loai === 'chen-dinh' ? khoaO(tt.diem[0], tt.diem[1]) : '0_0';
    (patch.o[k] ??= []).push(tt);
  }
  return { patch, hong };
};

export interface KetQuaAp {
  nha: Nha[];
  duong: Array<Duong & { tocDo?: number; tocMin?: number; mat?: SuaDuong['mat']; matNen?: SuaDuong['matNen']; motChieu?: boolean } & MatCat>;
  /** Đợt 7: sửa khuôn viên theo mã công trình (mã địa danh / đơn vị). */
  congTrinh: Map<string, Extract<ThaoTac, { loai: 'cong-trinh' }>>;
  /** Đợt 9 Q10 (Z11): biển báo studio đặt. */
  bienBao: Array<Extract<ThaoTac, { loai: 'bien-bao' }>>;
  /** Đợt 9 Q11: hạ tầng theo tuyến, hư hỏng mặt đường, mực nước hồ OSM đã sửa (mã `ho:<osm>`). */
  haTang: Array<Extract<ThaoTac, { loai: 'ha-tang' }>>;
  huHong: Array<Extract<ThaoTac, { loai: 'hu-hong' }>>;
  suaHo: Map<string, number>;
  congTrinhTs: Array<Extract<ThaoTac, { loai: 'cong-trinh-ts' }>>;
  /** Đợt 9 Q14: mọi phép sửa địa hình THEO THỨ TỰ gói (nét bút cũ, nét cọ, lưới nhập, san nền) + lớp sơn mặt đất. */
  suaDat: SuaDat[];
  sonDat: Array<Extract<ThaoTac, { loai: 'son-dat' }>>;
  rai: Array<Extract<ThaoTac, { loai: 'rai' }>>;
  them: Array<Extract<ThaoTac, { loai: 'them' }>>;
  doCao: Array<Extract<ThaoTac, { loai: 'do-cao' }>>;
  vung: Array<Extract<ThaoTac, { loai: 'vung' }>>;
  /** E2d: địa danh / đơn vị gắn tòa nhà (tòa đã ẩn thì bỏ liên kết). */
  ganToa: Array<Extract<ThaoTac, { loai: 'gan-toa' }>>;
  /** ST4: mặt bằng + vạch kẻ đặt tự do (trò chơi dựng ở ST4g). */
  matBang: Array<Extract<ThaoTac, { loai: 'mat-bang' }>>;
  vachKe: Array<Extract<ThaoTac, { loai: 'vach-ke' }>>;
  /** ST5: cầu thang, nền móng, nét cỏ rải (trò chơi dựng ở ST5g). */
  cauThang: Array<Extract<ThaoTac, { loai: 'cau-thang' }>>;
  nenMong: Array<Extract<ThaoTac, { loai: 'nen-mong' }>>;
  coRai: Array<Extract<ThaoTac, { loai: 'co-rai' }>>;
  /** ST10: bản thể sinh từ mã bị ẩn (`an` mã `sinh:...`) / cụ thể hóa (`sua-sinh`, gộp theo mã, sau thắng) - dựng ở ST10g. KHÔNG tính
   *  vào `boQua` (danh sách bản thể ở lớp dựng, không ở đây). */
  anSinh: Set<string>;
  suaSinh: Map<string, SuaSinh>;
  /** Thao tác tro vào đối tượng sinh không còn tồn tại (dữ liệu nguồn đã đổi). */
  boQua: string[];
}

/** Áp patch lên dữ liệu sinh. Không đổi mảng gốc. Thao tác sau cùng của cùng một đối tượng thắng (thứ tự trong gói). */
export const apPatch = (p: WorldPatch, nha: Nha[], duong: Duong[]): KetQuaAp => {
  const an = new Set<string>();
  const suaNha = new Map<string, SuaNha>();
  const suaDuong = new Map<string, SuaDuong>();
  const kq: KetQuaAp = { nha: [], duong: [], them: [], doCao: [], vung: [], boQua: [], congTrinh: new Map(), bienBao: [], haTang: [], huHong: [], suaHo: new Map(), congTrinhTs: [], suaDat: [], sonDat: [], rai: [], ganToa: [], matBang: [], vachKe: [], cauThang: [], nenMong: [], coRai: [], anSinh: new Set(), suaSinh: new Map() };
  const chen = new Map<string, Array<[number, number]>>();
  const duongMoi = new Map<string, Extract<ThaoTac, { loai: 'them-duong' }>>();
  const nhaMoi = new Map<string, Extract<ThaoTac, { loai: 'them-nha' }>>();
  const tro = new Set<string>();
  for (const ds of Object.values(p.o)) for (const t of ds) {
    if (t.loai === 'an') { if (MA_SINH.test(t.id)) kq.anSinh.add(t.id); else { an.add(t.id); tro.add(t.id); } }
    else if (t.loai === 'sua-sinh') kq.suaSinh.set(t.id, { ...kq.suaSinh.get(t.id), ...t.gt });
    else if (t.loai === 'sua-nha') { suaNha.set(t.id, { ...suaNha.get(t.id), ...t.gt }); tro.add(t.id); }
    else if (t.loai === 'sua-duong') { suaDuong.set(t.id, { ...suaDuong.get(t.id), ...t.gt }); tro.add(t.id); }
    else if (t.loai === 'them') { if (!an.has(t.id)) kq.them.push(t); }
    else if (t.loai === 'do-cao') { kq.doCao.push(t); kq.suaDat.push(t); }
    else if (t.loai === 'net-co' || t.loai === 'san-nen' || t.loai === 'luoi-cao') kq.suaDat.push(t);
    else if (t.loai === 'son-dat') kq.sonDat.push(t);
    else if (t.loai === 'rai') { if (!an.has(t.id)) kq.rai.push(t); }
    else if (t.loai === 'them-duong') duongMoi.set(t.id, t); // cùng mã vẽ lại nhiều lần -> bản sau cùng thắng (sửa hình = thay thao tác)
    else if (t.loai === 'them-nha') nhaMoi.set(t.id, t);
    else if (t.loai === 'chen-dinh') { (chen.get(t.duong) ?? chen.set(t.duong, []).get(t.duong)!).push(t.diem); tro.add(t.duong); }
    else if (t.loai === 'cong-trinh') kq.congTrinh.set(t.ma, t);
    else if (t.loai === 'bien-bao') { if (!an.has(t.id)) kq.bienBao.push(t); }
    else if (t.loai === 'ha-tang') kq.haTang.push(t);
    else if (t.loai === 'hu-hong') kq.huHong.push(t);
    else if (t.loai === 'sua-ho') kq.suaHo.set(t.id, t.muc);
    else if (t.loai === 'cong-trinh-ts') { if (!an.has(t.id)) kq.congTrinhTs.push(t); }
    else if (t.loai === 'gan-toa') kq.ganToa.push(t);
    else if (t.loai === 'mat-bang') { if (!an.has(t.id)) kq.matBang.push(t); }
    else if (t.loai === 'vach-ke') { if (!an.has(t.id)) kq.vachKe.push(t); }
    else if (t.loai === 'cau-thang') kq.cauThang.push(t);
    else if (t.loai === 'nen-mong') kq.nenMong.push(t);
    else if (t.loai === 'co-rai') kq.coRai.push(t);
    else kq.vung.push(t);
  }
  // Ẩn một mô hình đã THÊM (cùng id) cũng hợp lệ.
  kq.them = kq.them.filter((t) => !an.has(t.id));
  kq.ganToa = kq.ganToa.filter((t) => !an.has(t.toa));
  kq.matBang = kq.matBang.filter((t) => !an.has(t.id));
  kq.vachKe = kq.vachKe.filter((t) => !an.has(t.id));
  kq.cauThang = kq.cauThang.filter((t) => !an.has(t.id));
  kq.nenMong = kq.nenMong.filter((t) => !an.has(t.id));
  kq.coRai = kq.coRai.filter((t) => !an.has(t.id));
  const coThat = new Set<string>(kq.them.map((t) => t.id));
  for (const n of nha) {
    const id = maNha(n); coThat.add(id);
    if (an.has(id)) continue;
    const s = suaNha.get(id);
    kq.nha.push(s ? { ...n, ...s } : n);
  }
  for (const d of duong) {
    const id = maDuong(d); coThat.add(id);
    if (an.has(id)) continue;
    const s = suaDuong.get(id);
    const c = chen.get(id);
    const d2 = c ? { ...d, diem: c.reduce((ds, p) => chenDinh(ds, p), d.diem) } : d;
    kq.duong.push(s ? { ...d2, ...s } : d2);
  }
  // Vẽ mới: ẩn bằng `an` cùng mã cũng hợp lệ (xóa = bỏ thao tác, nhưng gói của agent có thể gửi `an`).
  for (const [id, t] of duongMoi) {
    coThat.add(id);
    if (an.has(id)) continue;
    const { loai: _l, id: _i, ...d } = t;
    kq.duong.push(d);
  }
  for (const [id, t] of nhaMoi) {
    coThat.add(id);
    if (an.has(id)) continue;
    kq.nha.push({ cao: t.cao, loai: t.kieuNha, vong: t.vong });
  }
  kq.boQua = [...tro].filter((id) => !coThat.has(id));
  return kq;
};

/**
 * Chèn điểm `p` vào đoạn GẦN NHẤT của đường (trong 3 m) - đường mới nối vào giữa đường có sẵn có chung đỉnh = nút giao thật. Trùng
 * một đỉnh có sẵn (<= 5 cm) hoặc quá xa thì giữ nguyên. THUẦN.
 */
export const chenDinh = (ds: Array<[number, number]>, p: [number, number], toiDa = 3): Array<[number, number]> => {
  if (ds.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) <= 0.05)) return ds;
  let tot = -1; let kc = toiDa;
  for (let i = 1; i < ds.length; i += 1) {
    const [ax, az] = ds[i - 1]; const [bx, bz] = ds[i];
    const vx = bx - ax; const vz = bz - az; const l2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * vx + (p[1] - az) * vz) / l2));
    const h = Math.hypot(p[0] - (ax + vx * t), p[1] - (az + vz * t));
    if (h <= kc && t > 0 && t < 1) { kc = h; tot = i; }
  }
  return tot < 0 ? ds : [...ds.slice(0, tot), [p[0], p[1]], ...ds.slice(tot)];
};

// ---- Đợt 4 Phase D3: địa hình + vùng cấm.

/** Lưới độ cao tối thiểu cần cho `apDoCao` (khớp `DiaHinh` của `loi/dia-hinh.ts`). */
export interface LuoiCao { cot: number; hang: number; buoc: number; x0: number; z0: number; cao: Float32Array }

/**
 * Áp các nét bút địa hình lên lưới (ĐỔI TẠI CHỖ - gọi TRƯỚC khi dựng lưới đất, Rapier và mọi thứ đặt theo `caoTai`). Mỗi nét nâng / hạ
 * `doi` mét ở tâm, giảm mượt (smoothstep) về 0 ở `banKinh`. Lưới 30 m/ô nên nét nhỏ hơn một ô vẫn chạm ít nhất đỉnh lưới gần nhất.
 */
export type SuaDat = Extract<ThaoTac, { loai: 'do-cao' | 'net-co' | 'san-nen' | 'luoi-cao' }>;
/** Áp mọi phép sửa địa hình theo thứ tự (đợt 9 Q14). THUẦN, sửa tại chỗ. */
export const apSuaDat = (d: LuoiCao, ds: readonly SuaDat[]): number => {
  let n = 0;
  for (const t of ds) {
    if (t.loai === 'do-cao') n += apDoCao(d, [t]);
    else if (t.loai === 'net-co') n += apNetCo(d, t);
    else if (t.loai === 'san-nen') { sanNen(d, t.vong, t.le, t.muc); n += 1; }
    else { const cao = giaiMaLuoi(t.du, t.cot * t.hang, t.min, t.max); if (cao) n += apLuoiNhap(d, { cot: t.cot, hang: t.hang, x0: t.x0, z0: t.z0, buoc: t.buoc, cao }, t.cheDo); }
  }
  return n;
};
export const apDoCao = (d: LuoiCao, ds: ReadonlyArray<Extract<ThaoTac, { loai: 'do-cao' }>>): number => {
  let doi = 0;
  for (const t of ds) {
    const r = Math.max(t.banKinh, d.buoc * 0.75);
    const c0 = Math.max(0, Math.floor((t.x - r - d.x0) / d.buoc)); const c1 = Math.min(d.cot - 1, Math.ceil((t.x + r - d.x0) / d.buoc));
    const h0 = Math.max(0, Math.floor((t.z - r - d.z0) / d.buoc)); const h1 = Math.min(d.hang - 1, Math.ceil((t.z + r - d.z0) / d.buoc));
    for (let h = h0; h <= h1; h += 1) for (let c = c0; c <= c1; c += 1) {
      const k = Math.hypot(d.x0 + c * d.buoc - t.x, d.z0 + h * d.buoc - t.z) / r;
      if (k >= 1) continue;
      const w = 1 - k * k * (3 - 2 * k);
      d.cao[h * d.cot + c] += t.doi * w;
      doi += 1;
    }
  }
  return doi;
};

/**
 * Tường vô hình cho vùng `khu-cam`: mỗi cạnh của đa giác (khép kín) một hộp mỏng 0,3 m, cao `nuaCao * 2`. `huong` theo quy ước
 * `quay()` của `loi/vat-ly.ts` (quaternion quanh trục đứng): trục x cục bộ của hộp chạy dọc cạnh.
 */
export const tuongVung = (vong: ReadonlyArray<[number, number]>, nuaCao = 4): Array<{ x: number; z: number; nuaX: number; nuaY: number; nuaZ: number; huong: number }> =>
  vong.map(([x1, z1], i) => {
    const [x2, z2] = vong[(i + 1) % vong.length];
    const dx = x2 - x1; const dz = z2 - z1;
    return { x: (x1 + x2) / 2, z: (z1 + z2) / 2, nuaX: Math.hypot(dx, dz) / 2 + 0.15, nuaY: nuaCao, nuaZ: 0.15, huong: Math.atan2(-dz, dx) };
  }).filter((t) => t.nuaX > 0.2);
