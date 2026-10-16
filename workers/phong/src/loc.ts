/**
 * LỌC TÊN + KIỂM TIN (phần THUẦN, dùng chung cho máy chủ phòng chơi và trình duyệt - `src/loi/nhieu-nguoi.ts` nhập tệp này).
 * Tên hiển thị: chữ cái (kể cả có dấu), số, khoảng trắng, gạch nối; 2-20 ký tự; không chứa từ trong danh sách chặn (so sau khi bỏ
 * dấu + bỏ khoảng trắng). Không hợp lệ thì thành "Du khách" + số.
 */
export const TU_CHAN = ['dit', 'lon', 'cac', 'buoi', 'dmm', 'dcm', 'vcl', 'vkl', 'cut', 'dien', 'dong', 'thangngu', 'admin', 'quantri', 'ubnd', 'congan', 'chutich'];

export const boDau = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

export const locTen = (tho: unknown, so: number): string => {
  const macDinh = `Du khách ${so}`;
  if (typeof tho !== 'string') return macDinh;
  const s = tho.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > 20) return macDinh;
  if (!/^[\p{L}\p{N} \-]+$/u.test(s)) return macDinh;
  const gon = boDau(s).toLowerCase().replace(/[\s\-]/g, '');
  // Từ chặn ngắn (<= 4 chữ) chỉ chặn khi là CẢ một từ; từ dài chặn khi xuất hiện bất kỳ đâu.
  const tu = boDau(s).toLowerCase().split(/[\s\-]+/);
  if (TU_CHAN.some((c) => (c.length <= 4 ? tu.includes(c) : gon.includes(c)))) return macDinh;
  return s;
};

/** Ô khu vực (phòng chơi) của một vị trí: lưới 600 m. */
export const O_PHONG = 600;
export const tenPhong = (x: number, z: number): string => `o${Math.floor(x / O_PHONG)}_${Math.floor(z / O_PHONG)}`;

export interface TinVaoTri { t: 'vt'; x: number; z: number; h: number; tt: string; pt: string }
export interface TinCau { t: 'cau'; i: number }
export type TinVao = TinVaoTri | TinCau | { t: 'chao'; ten: string; hinh: unknown; ve?: string };

const so = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const chuoi = (v: unknown, max: number): string | null => (typeof v === 'string' && v.length <= max && /^[a-z0-9-]*$/.test(v) ? v : null);

/** Kiểm một tin từ trình duyệt: sai kiểu / ngoài khoảng thì bỏ. THUẦN. */
export const kiemTin = (tho: string): TinVao | null => {
  if (tho.length > 2000) return null;
  let o: Record<string, unknown>;
  try { o = JSON.parse(tho); } catch { return null; }
  if (o.t === 'vt') {
    const x = so(o.x, -20000, 20000); const z = so(o.z, -20000, 20000); const h = so(o.h, -10, 10);
    const tt = chuoi(o.tt, 20); const pt = chuoi(o.pt, 20);
    return x === null || z === null || h === null || tt === null || pt === null ? null : { t: 'vt', x, z, h, tt, pt };
  }
  if (o.t === 'cau') { const i = so(o.i, 0, 29); return i === null ? null : { t: 'cau', i: Math.floor(i) }; }
  // `ve`: vé phòng do Worker API cấp (đợt 4 Phase G3) - chuỗi base64url, phòng tự giải / kiểm.
  if (o.t === 'chao' && typeof o.ten === 'string') return { t: 'chao', ten: o.ten, hinh: o.hinh, ...(typeof o.ve === 'string' && o.ve.length <= 600 ? { ve: o.ve } : {}) };
  return null;
};

/** Hình nhân vật gửi đi: chỉ giữ các trường cấu hình đã biết, kiểu chuỗi / số ngắn (không nhận đối tượng lạ). THUẦN. */
export const locHinh = (h: unknown): Record<string, string | number> => {
  const ra: Record<string, string | number> = {};
  if (!h || typeof h !== 'object') return ra;
  for (const k of ['gioiTinh', 'dang', 'cao', 'da', 'toc', 'mauToc', 'trangPhuc', 'mauAo', 'mu', 'che']) {
    const v = (h as Record<string, unknown>)[k];
    if (typeof v === 'string' && v.length <= 20 && /^[a-z0-9-]*$/.test(v)) ra[k] = v;
    else if (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 10) ra[k] = v;
  }
  return ra;
};
