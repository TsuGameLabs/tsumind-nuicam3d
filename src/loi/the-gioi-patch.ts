/**
 * LỚP SỬA THẾ GIỚI - `WorldPatch` (đợt 4, Phase D1) - THUẦN. Thế giới SINH từ dữ liệu mở (OSM, DEM) giữ nguyên; studio chỉ lưu
 * các THAO TÁC đè lên nó, gom theo ô 256 m: ẩn / sửa thuộc tính đối tượng sinh, thêm mô hình, chỉnh độ cao, khoanh vùng.
 * Gói xuất bản = JSON có mã băm, lưu ở D1 (không dùng R2: kích hoạt R2 đòi khai thẻ thanh toán - trái nguyên tắc 0 đồng).
 *
 * ĐỊNH DANH ĐỐI TƯỢNG SINH: dữ liệu nhà / đường đã bỏ mã OSM lúc dựng (`tools/geo`), nên định danh = loại + băm hình học làm tròn
 * 0,1 m (`maNha`, `maDuong`). Tất định theo tệp dữ liệu: dựng lại dữ liệu mà hình đổi thì thao tác tro vào đối tượng cũ bị BỎ QUA
 * (đếm vào `boQua`, studio hiện cảnh báo) chứ không áp nhầm sang đối tượng khác.
 */
import type { Duong, Nha } from '../the-gioi/duong-nha';

export const PHIEN_BAN_PATCH = 1;
export const CO_O = 256;

export type KieuVung = 'ruong-lua' | 'hang-rao' | 'khu-dan-cu' | 'vuon-cay' | 'bai-do' | 'khu-cam';
export const KIEU_VUNG: readonly KieuVung[] = ['ruong-lua', 'hang-rao', 'khu-dan-cu', 'vuon-cay', 'bai-do', 'khu-cam'];

/** Thuộc tính sửa được của đối tượng sinh (D3 mở rộng thuộc tính đường). */
export interface SuaNha { cao?: number }
export interface SuaDuong { ten?: string | null; rong?: number; tocDo?: number; mat?: 'nhua' | 'be-tong' | 'dat-do'; motChieu?: boolean }

export type ThaoTac =
  | { loai: 'an'; id: string }
  | { loai: 'sua-nha'; id: string; gt: SuaNha }
  | { loai: 'sua-duong'; id: string; gt: SuaDuong }
  | { loai: 'them'; id: string; mo: string; x: number; z: number; y?: number; xoay: number; co: number }
  | { loai: 'do-cao'; id: string; x: number; z: number; banKinh: number; doi: number }
  | { loai: 'vung'; id: string; kieu: KieuVung; vong: Array<[number, number]> }
  // Đợt 6 P2: VẼ MỚI ở studio (kiểu iD "Line" / "Area: Building"). Trò chơi dựng chúng y như đường / nhà sinh từ OSM.
  | { loai: 'them-duong'; id: string; cap: CapDuong; rong: number; ten: string | null; diem: Array<[number, number]>; mat?: SuaDuong['mat']; tocDo?: number; motChieu?: boolean }
  | { loai: 'them-nha'; id: string; kieuNha: 'nha' | 'chua'; cao: number; vong: Array<[number, number]> };

/** Cấp đường vẽ mới được (cùng tên cấp OSM mà `loi/hinh-duong.ts` hiểu) + bề rộng mặc định khớp dữ liệu sinh. */
export type CapDuong = 'primary' | 'secondary' | 'tertiary' | 'unclassified' | 'residential' | 'service' | 'track' | 'path';
export const RONG_MAC_DINH: Record<CapDuong, number> = { primary: 10, secondary: 8, tertiary: 7, unclassified: 5, residential: 5, service: 4, track: 3, path: 1.6 };
export const CAP_DUONG = Object.keys(RONG_MAC_DINH) as CapDuong[];

export interface WorldPatch { v: typeof PHIEN_BAN_PATCH; o: Record<string, ThaoTac[]> }

export const PATCH_RONG: WorldPatch = { v: PHIEN_BAN_PATCH, o: {} };

/** Khoá ô 256 m chứa điểm (x, z). */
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

// ---- Kiểm + chuẩn hoá (dữ liệu từ máy chủ / studio / agent đều đi qua đây).
const so = (x: unknown, min: number, max: number): number | null => (typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max ? x : null);
const ma = (x: unknown): string | null => (typeof x === 'string' && /^[a-z0-9:_.-]{1,120}$/i.test(x) ? x : null);
const TAM = 20000; // toạ độ cảnh (m) - xã rộng ~15 km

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

const docThaoTac = (t: Record<string, unknown>): ThaoTac | null => {
  const id = ma(t?.id);
  if (!id) return null;
  switch (t.loai) {
    case 'an': return { loai: 'an', id };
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
      if (g.mat === 'nhua' || g.mat === 'be-tong' || g.mat === 'dat-do') gt.mat = g.mat;
      if (typeof g.motChieu === 'boolean') gt.motChieu = g.motChieu;
      return Object.keys(gt).length ? { loai: 'sua-duong', id, gt } : null;
    }
    case 'them': {
      const mo = ma(t.mo); const x = so(t.x, -TAM, TAM); const z = so(t.z, -TAM, TAM);
      const xoay = so(t.xoay ?? 0, -10, 10); const co = so(t.co ?? 1, 0.05, 20); const y = t.y === undefined ? undefined : so(t.y, -100, 2000);
      if (!mo || x === null || z === null || xoay === null || co === null || y === null) return null;
      return { loai: 'them', id, mo, x, z, xoay, co, ...(y === undefined ? {} : { y }) };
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
      return { loai: 'vung', id, kieu: t.kieu as KieuVung, vong };
    }
    case 'them-duong': {
      const cap = CAP_DUONG.includes(t.cap as CapDuong) ? (t.cap as CapDuong) : null;
      const rong = so(t.rong, 1.5, 40);
      const diem = docVong(t.diem, 2, 500);
      if (!cap || rong === null || !diem) return null;
      const ten = typeof t.ten === 'string' && t.ten.length <= 120 ? t.ten : null;
      const ra: ThaoTac = { loai: 'them-duong', id, cap, rong, ten, diem };
      if (t.mat === 'nhua' || t.mat === 'be-tong' || t.mat === 'dat-do') ra.mat = t.mat;
      const tocDo = so(t.tocDo, 5, 120); if (tocDo !== null) ra.tocDo = tocDo;
      if (typeof t.motChieu === 'boolean') ra.motChieu = t.motChieu;
      return ra;
    }
    case 'them-nha': {
      const cao = so(t.cao, 2, 120); const vong = docVong(t.vong, 3, 200);
      if (cao === null || !vong || (t.kieuNha !== 'nha' && t.kieuNha !== 'chua')) return null;
      return { loai: 'them-nha', id, kieuNha: t.kieuNha, cao, vong };
    }
    default: return null;
  }
};

/**
 * DI TRÚ + chuẩn hoá: nhận patch bất kỳ phiên bản đã biết (hiện có v1; bản "v0" thử nghiệm là mảng thao tác phẳng, chưa gom ô) -> v1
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
    const k = k0 && /^-?\d+_-?\d+$/.test(k0) ? k0 : tt.loai === 'them' || tt.loai === 'do-cao' ? khoaO(tt.x, tt.z) : tt.loai === 'vung' || tt.loai === 'them-nha' ? oCua(tt.vong) : tt.loai === 'them-duong' ? oCua(tt.diem) : '0_0';
    (patch.o[k] ??= []).push(tt);
  }
  return { patch, hong };
};

export interface KetQuaAp {
  nha: Nha[];
  duong: Array<Duong & { tocDo?: number; mat?: SuaDuong['mat']; motChieu?: boolean }>;
  them: Array<Extract<ThaoTac, { loai: 'them' }>>;
  doCao: Array<Extract<ThaoTac, { loai: 'do-cao' }>>;
  vung: Array<Extract<ThaoTac, { loai: 'vung' }>>;
  /** Thao tác tro vào đối tượng sinh không còn tồn tại (dữ liệu nguồn đã đổi). */
  boQua: string[];
}

/** Áp patch lên dữ liệu sinh. Không đổi mảng gốc. Thao tác sau cùng của cùng một đối tượng thắng (thứ tự trong gói). */
export const apPatch = (p: WorldPatch, nha: Nha[], duong: Duong[]): KetQuaAp => {
  const an = new Set<string>();
  const suaNha = new Map<string, SuaNha>();
  const suaDuong = new Map<string, SuaDuong>();
  const kq: KetQuaAp = { nha: [], duong: [], them: [], doCao: [], vung: [], boQua: [] };
  const duongMoi = new Map<string, Extract<ThaoTac, { loai: 'them-duong' }>>();
  const nhaMoi = new Map<string, Extract<ThaoTac, { loai: 'them-nha' }>>();
  const tro = new Set<string>();
  for (const ds of Object.values(p.o)) for (const t of ds) {
    if (t.loai === 'an') { an.add(t.id); tro.add(t.id); }
    else if (t.loai === 'sua-nha') { suaNha.set(t.id, { ...suaNha.get(t.id), ...t.gt }); tro.add(t.id); }
    else if (t.loai === 'sua-duong') { suaDuong.set(t.id, { ...suaDuong.get(t.id), ...t.gt }); tro.add(t.id); }
    else if (t.loai === 'them') { if (!an.has(t.id)) kq.them.push(t); }
    else if (t.loai === 'do-cao') kq.doCao.push(t);
    else if (t.loai === 'them-duong') duongMoi.set(t.id, t); // cùng mã vẽ lại nhiều lần -> bản sau cùng thắng (sửa hình = thay thao tác)
    else if (t.loai === 'them-nha') nhaMoi.set(t.id, t);
    else kq.vung.push(t);
  }
  // Ẩn một mô hình đã THÊM (cùng id) cũng hợp lệ.
  kq.them = kq.them.filter((t) => !an.has(t.id));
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
    kq.duong.push(s ? { ...d, ...s } : d);
  }
  // Vẽ mới: ẩn bằng `an` cùng mã cũng hợp lệ (xoá = bỏ thao tác, nhưng gói của agent có thể gửi `an`).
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

// ---- Đợt 4 Phase D3: địa hình + vùng cấm.

/** Lưới độ cao tối thiểu cần cho `apDoCao` (khớp `DiaHinh` của `loi/dia-hinh.ts`). */
export interface LuoiCao { cot: number; hang: number; buoc: number; x0: number; z0: number; cao: Float32Array }

/**
 * Áp các nét bút địa hình lên lưới (ĐỔI TẠI CHỖ - gọi TRƯỚC khi dựng lưới đất, Rapier và mọi thứ đặt theo `caoTai`). Mỗi nét nâng / hạ
 * `doi` mét ở tâm, giảm mượt (smoothstep) về 0 ở `banKinh`. Lưới 30 m/ô nên nét nhỏ hơn một ô vẫn chạm ít nhất đỉnh lưới gần nhất.
 */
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
