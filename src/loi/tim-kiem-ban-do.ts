/**
 * TÌM KIẾM TRÊN BẢN ĐỒ NHÚNG - THUẦN (kế hoạch P3, 22/10/2026 - người dùng chốt "tìm TẤT CẢ": địa danh + trụ sở + 7 ấp, công trình /
 * mô hình / điểm có tên ở studio, tọa độ (vĩ độ / kinh độ, VN-2000), tên đường OSM).
 *   - So khớp KHÔNG DẤU (gõ "nui cam" ra "Núi Cấm"), khớp đầu từ / chuỗi con / đủ các từ / mờ (chữ theo thứ tự), xếp hạng theo độ khớp + loại.
 *   - Chuỗi là TỌA ĐỘ: "10.47, 105.03" (vĩ độ, kinh độ - đổi chỗ cũng nhận), "X Y" VN-2000 (múi An Giang 104°45', đổi ngược bằng Newton
 *     trên chính hàm xuôi `sangVn2000AnGiang`) -> một kết quả "Tọa độ" đặt đúng điểm.
 */
import { sangVn2000AnGiang } from './vn2000';
import { sangCanh } from './toa-do';

export type LoaiKetQua = 'toa-do' | 'tru-so' | 'dia-danh' | 'ap' | 'cong-trinh' | 'duong';
export interface MucTim { ma: string; ten: string; loai: LoaiKetQua; phu?: string; x: number; z: number }

export const NHAN_KET_QUA: Record<LoaiKetQua, string> = {
  'toa-do': 'Tọa độ', 'tru-so': 'Trụ sở', 'dia-danh': 'Địa danh', ap: 'Ấp', 'cong-trinh': 'Công trình', duong: 'Đường',
};
const UU_TIEN: Record<LoaiKetQua, number> = { 'toa-do': 6, 'tru-so': 5, 'dia-danh': 4, ap: 4, 'cong-trinh': 2, duong: 1 };

/** Chữ thường, bỏ dấu tiếng Việt (đ -> d), gộp khoảng trắng, bỏ dấu câu. */
export const boDau = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
  .replace(/[^a-z0-9.,\- ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Điểm khớp 0..100 của truy vấn (đã bỏ dấu) với tên (đã bỏ dấu, tách từ). */
export const diemKhop = (q: string, ten: string, tu: readonly string[]): number => {
  if (!q) return 0;
  if (ten === q) return 100;
  if (ten.startsWith(q)) return 85;
  if (tu.some((w) => w.startsWith(q))) return 70;
  const ds = q.split(' ');
  if (ds.length > 1 && ds.every((x) => tu.some((w) => w.startsWith(x)))) return 60;
  if (ten.includes(q)) return 50;
  // Mờ: các chữ của truy vấn xuất hiện theo thứ tự (gõ thiếu / sót chữ), phạt theo độ giãn.
  let i = 0; let dau = -1; let cuoi = -1;
  for (let j = 0; j < ten.length && i < q.length; j += 1) if (ten[j] === q[i]) { if (dau < 0) dau = j; cuoi = j; i += 1; }
  if (i < q.length || q.length < 3) return 0;
  return Math.max(1, 30 - (cuoi - dau + 1 - q.length) * 2);
};

/** Đổi ngược VN-2000 (múi An Giang) -> [kinh độ, vĩ độ]: Newton 2 biến với Jacobian số trên hàm xuôi. */
export const vn2000SangWgs84 = (x: number, y: number): [number, number] => {
  let lon = 104.75 + (x - 500000) / 109600; let lat = y / 110600;
  for (let k = 0; k < 8; k += 1) {
    const [e0, n0] = sangVn2000AnGiang(lon, lat);
    const h = 1e-5;
    const [e1, n1] = sangVn2000AnGiang(lon + h, lat);
    const [e2, n2] = sangVn2000AnGiang(lon, lat + h);
    const a = (e1 - e0) / h; const b = (e2 - e0) / h; const c = (n1 - n0) / h; const d = (n2 - n0) / h;
    const det = a * d - b * c;
    const fe = x - e0; const fn = y - n0;
    lon += (d * fe - b * fn) / det; lat += (-c * fe + a * fn) / det;
    if (Math.abs(fe) < 0.001 && Math.abs(fn) < 0.001) break;
  }
  return [lon, lat];
};

/** Nhận dạng chuỗi tọa độ -> [kinh độ, vĩ độ] + kiểu; không phải tọa độ -> null. */
export const docToaDo = (q: string): { kinhDo: number; viDo: number; kieu: 'wgs84' | 'vn2000' } | null => {
  const so = q.replace(/[°'"]/g, ' ').match(/-?\d+(?:[.,]\d+)?/g);
  if (!so || so.length !== 2) return null;
  // Dấu phẩy thập phân kiểu Việt ("10,47 105,03") chỉ khi có khoảng trắng tách hai số.
  const [a, b] = so.map((t) => Number(t.replace(',', '.')));
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const laVi = (v: number) => v >= 8 && v <= 24; const laKinh = (v: number) => v >= 102 && v <= 110;
  if (laVi(a) && laKinh(b)) return { kinhDo: b, viDo: a, kieu: 'wgs84' };
  if (laKinh(a) && laVi(b)) return { kinhDo: a, viDo: b, kieu: 'wgs84' };
  // VN-2000: hoành độ ~ 300.000-700.000, tung độ ~ 900.000-2.700.000 (thứ tự nào cũng nhận).
  const laE = (v: number) => v >= 300000 && v <= 700000; const laN = (v: number) => v >= 900000 && v <= 2700000;
  const [e, n] = laE(a) && laN(b) ? [a, b] : laN(a) && laE(b) ? [b, a] : [NaN, NaN];
  if (!Number.isFinite(e)) return null;
  const [kinhDo, viDo] = vn2000SangWgs84(e, n);
  return { kinhDo, viDo, kieu: 'vn2000' };
};

export interface ChiMucTim { tim: (q: string, toiDa?: number) => MucTim[]; so: number }

/** Chỉ mục tìm kiếm trên danh sách `ds` (tọa độ cảnh); `gocUtm` để đặt kết quả tọa độ. */
export const taoChiMuc = (ds: readonly MucTim[], gocUtm: { e: number; n: number }): ChiMucTim => {
  const muc = ds.filter((m) => m.ten.trim()).map((m) => { const k = boDau(m.ten); return { m, k, tu: k.split(' ') }; });
  return {
    so: muc.length,
    tim: (q, toiDa = 8) => {
      const ra: Array<{ m: MucTim; d: number }> = [];
      const td = docToaDo(q);
      if (td) {
        const [x, z] = sangCanh(td.kinhDo, td.viDo, gocUtm);
        ra.push({ m: { ma: `toa-do:${td.viDo.toFixed(6)},${td.kinhDo.toFixed(6)}`, ten: `${td.viDo.toFixed(5)}, ${td.kinhDo.toFixed(5)}`, loai: 'toa-do', phu: td.kieu === 'vn2000' ? 'Từ VN-2000' : 'Vĩ độ, kinh độ', x, z }, d: 1000 });
      }
      const qn = boDau(q);
      if (qn) for (const x of muc) { const d = diemKhop(qn, x.k, x.tu); if (d > 0) ra.push({ m: x.m, d: d + UU_TIEN[x.m.loai] * 3 - x.k.length * 0.02 }); }
      ra.sort((a, b) => b.d - a.d);
      // Bỏ trùng: cùng tên bỏ dấu + cùng loại (vd đường OSM nhiều đoạn cùng tên) -> giữ một.
      const da = new Set<string>(); const kq: MucTim[] = [];
      for (const { m } of ra) { const k = `${m.loai}|${boDau(m.ten)}`; if (da.has(k)) continue; da.add(k); kq.push(m); if (kq.length >= toiDa) break; }
      return kq;
    },
  };
};
