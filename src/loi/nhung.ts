/**
 * GIAO THỨC NHÚNG v1 (kế hoạch M, 20/10/2026) - THUẦN. Trang `3d.xanuicam.vn/nhung` chạy trong iframe của web khác cùng hệ thống
 * (hiện chỉ `https://trungtamdieuhanh.xanuicam.vn`); hai bên nói chuyện bằng `postMessage` với phong bì `{ kenh: 'ban-do-xa', v: 1 }`.
 * Bản SDK cho bên nhúng: `sdk/ban-do-xa.ts` (cùng kiểu dữ liệu, không phụ thuộc gì).
 *
 * Bên nhúng -> bản đồ: `Lenh`. Bản đồ -> bên nhúng: `SuKien`. Mọi tin đến đều qua `docLenh` (dữ liệu KHÔNG tin cậy: sai dạng là
 * bỏ, không ném lỗi), và chỉ nhận từ nguồn trong `NGUON_NHUNG` (kiểm `event.origin` ở trang nhúng).
 *
 * Nguyên tắc một chiều: số liệu bên nhúng gửi sang (tô màu) chỉ để VẼ - không lưu, không gửi về máy chủ của ban-do-3d.
 */
import { lonNhat, nhoNhat } from './mang';
import { DANH_MUC_AP, maAp, type MaAp } from './ranh-ap';

export const KENH = 'ban-do-xa';
export const PHIEN_BAN_GIAO_THUC = 1;
/** Nguồn được nhúng - PHẢI khớp `frame-ancestors` của `/nhung` trong `public/_headers`. */
export const NGUON_NHUNG: readonly string[] = ['https://trungtamdieuhanh.xanuicam.vn', 'https://studio3d.xanuicam.vn'];
export const nguonHopLe = (o: string): boolean => NGUON_NHUNG.includes(o) || /^http:\/\/localhost:\d+$/.test(o);

export type CheDo = '2d' | '3d';
export type LopNhung = 'ranh-ap' | 'nhan-ap' | 'ranh-xa' | 'duong' | 'nha';
export const MOI_LOP: readonly LopNhung[] = ['ranh-ap', 'nhan-ap', 'ranh-xa', 'duong', 'nha'];

export interface ThangMau { mau: string[]; tu?: number; den?: number; donVi?: string; tieuDe?: string }
export type Lenh =
  | { lenh: 'datCheDo'; cheDo: CheDo }
  | { lenh: 'bayToiAp'; ma: MaAp | null }
  | { lenh: 'chonAp'; ma: MaAp | null }
  | { lenh: 'toMau'; giaTri: Partial<Record<MaAp, number>>; thang: ThangMau }
  | { lenh: 'xoaMau' }
  | { lenh: 'datLop'; lop: Partial<Record<LopNhung, boolean>> }
  | { lenh: 'xemToanXa' }
  | { lenh: 'chupAnh' }
  /** Bên nhúng hỏi lại trạng thái (SDK nạp SAU khi khung đã sẵn sàng) -> trả `sanSang`. */
  | { lenh: 'chao' };
export type TinLenh = Lenh & { id?: number };

export type SuKien =
  | { su: 'sanSang'; phienBanGiaoThuc: number; trangThaiRanh: string; ngayRanh: string; dsAp: Array<{ ma: MaAp; ten: string; so: number; dienTichHa: number }> }
  | { su: 'chonAp'; ma: MaAp | null; ten: string | null }
  | { su: 'reChuot'; ma: MaAp | null }
  | { su: 'cheDo'; cheDo: CheDo }
  | { su: 'traLoi'; id: number; ok: boolean; duLieu?: string; loi?: string }
  | { su: 'loi'; ma: string; chu: string };

const MAU = /^#[0-9a-f]{6}$/i;
const laSo = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const chuoiNgan = (x: unknown, n: number): string | undefined => (typeof x === 'string' ? x.slice(0, n) : undefined);
/** `maAp` hoặc null tường minh; giá trị khác -> undefined (tin bị bỏ). */
const maHoacNull = (x: unknown): MaAp | null | undefined => (x === null ? null : maAp(x) ?? undefined);

/** Tin thô từ `postMessage` -> lệnh hợp lệ hoặc null. */
export const docLenh = (x: unknown): TinLenh | null => {
  const o = x as Record<string, unknown> | null;
  if (!o || typeof o !== 'object' || o.kenh !== KENH || o.v !== PHIEN_BAN_GIAO_THUC) return null;
  const id = laSo(o.id) && Number.isInteger(o.id) ? { id: o.id } : {};
  switch (o.lenh) {
    case 'datCheDo': return o.cheDo === '2d' || o.cheDo === '3d' ? { lenh: 'datCheDo', cheDo: o.cheDo, ...id } : null;
    case 'bayToiAp': case 'chonAp': { const ma = maHoacNull(o.ma); return ma === undefined ? null : { lenh: o.lenh, ma, ...id }; }
    case 'toMau': {
      if (!o.giaTri || typeof o.giaTri !== 'object') return null;
      const giaTri: Partial<Record<MaAp, number>> = {};
      for (const [k, v] of Object.entries(o.giaTri as Record<string, unknown>)) { const ma = maAp(k); if (ma && laSo(v)) giaTri[ma] = v; }
      const t = (o.thang ?? {}) as Record<string, unknown>;
      const mau = Array.isArray(t.mau) ? t.mau.filter((m): m is string => typeof m === 'string' && MAU.test(m)).slice(0, 9) : [];
      return {
        lenh: 'toMau', giaTri, ...id,
        thang: { mau: mau.length >= 2 ? mau : ['#fde7e1', '#b9381c'], tu: laSo(t.tu) ? t.tu : undefined, den: laSo(t.den) ? t.den : undefined, donVi: chuoiNgan(t.donVi, 20), tieuDe: chuoiNgan(t.tieuDe, 80) },
      };
    }
    case 'datLop': {
      if (!o.lop || typeof o.lop !== 'object') return null;
      const lop: Partial<Record<LopNhung, boolean>> = {};
      for (const k of MOI_LOP) { const v = (o.lop as Record<string, unknown>)[k]; if (typeof v === 'boolean') lop[k] = v; }
      return { lenh: 'datLop', lop, ...id };
    }
    case 'xoaMau': case 'xemToanXa': case 'chupAnh': case 'chao': return { lenh: o.lenh, ...id };
    default: return null;
  }
};

export const phongBi = (s: SuKien): SuKien & { kenh: string; v: number } => ({ kenh: KENH, v: PHIEN_BAN_GIAO_THUC, ...s });

// ---- Tô màu theo số liệu (choropleth): nội suy tuyến tính giữa các mốc màu.
const hex = (m: string): [number, number, number] => [parseInt(m.slice(1, 3), 16), parseInt(m.slice(3, 5), 16), parseInt(m.slice(5, 7), 16)];
const sangHex = (c: [number, number, number]): string => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export const noiSuyMau = (mau: readonly string[], t: number): string => {
  const k = Math.max(0, Math.min(1, t)) * (mau.length - 1);
  const i = Math.min(mau.length - 2, Math.floor(k));
  const [a, b] = [hex(mau[i]), hex(mau[i + 1])];
  const f = k - i;
  return sangHex([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
};
export interface KetQuaToMau { mau: Partial<Record<MaAp, string>>; tu: number; den: number; chuGiai: Array<{ mau: string; giaTri: number }> }
export const toMauTheoAp = (giaTri: Partial<Record<MaAp, number>>, thang: ThangMau): KetQuaToMau => {
  const v = DANH_MUC_AP.map((a) => giaTri[a.ma]).filter(laSo);
  const tu = thang.tu ?? (v.length ? nhoNhat(v) : 0);
  const den = thang.den ?? (v.length ? lonNhat(v) : 1);
  const mau: Partial<Record<MaAp, string>> = {};
  for (const a of DANH_MUC_AP) { const g = giaTri[a.ma]; if (laSo(g)) mau[a.ma] = noiSuyMau(thang.mau, den > tu ? (g - tu) / (den - tu) : 1); }
  const chuGiai = [0, 0.25, 0.5, 0.75, 1].map((t) => ({ mau: noiSuyMau(thang.mau, t), giaTri: tu + (den - tu) * t }));
  return { mau, tu, den, chuGiai };
};

// ---- Tham số URL của trang nhúng: /nhung?che-do=2d&ap=an-hoa&lop=ranh-ap,nhan-ap&nen=toi&nut=0
export interface CauHinhNhung { cheDo: CheDo; ap: MaAp | null; lop: Record<LopNhung, boolean>; nen: 'sang' | 'toi'; nut: boolean; cuChiHopTac: boolean }
export const docCauHinhUrl = (q: URLSearchParams): CauHinhNhung => {
  const dsLop = q.get('lop')?.split(',').filter((l): l is LopNhung => (MOI_LOP as readonly string[]).includes(l));
  const lop = Object.fromEntries(MOI_LOP.map((l) => [l, dsLop ? dsLop.includes(l) : l !== 'nha'])) as Record<LopNhung, boolean>;
  return {
    cheDo: q.get('che-do') === '2d' ? '2d' : '3d',
    ap: maAp(q.get('ap') ?? ''),
    lop,
    nen: q.get('nen') === 'toi' ? 'toi' : 'sang',
    nut: q.get('nut') !== '0',
    cuChiHopTac: q.get('cuon') !== 'tu-do',
  };
};
export const vietCauHinhUrl = (c: Partial<CauHinhNhung>): string => {
  const q = new URLSearchParams();
  if (c.cheDo === '2d') q.set('che-do', '2d');
  if (c.ap) q.set('ap', c.ap);
  if (c.lop) q.set('lop', MOI_LOP.filter((l) => c.lop![l]).join(','));
  if (c.nen === 'toi') q.set('nen', 'toi');
  if (c.nut === false) q.set('nut', '0');
  if (c.cuChiHopTac === false) q.set('cuon', 'tu-do');
  const s = q.toString();
  return s ? `?${s}` : '';
};
