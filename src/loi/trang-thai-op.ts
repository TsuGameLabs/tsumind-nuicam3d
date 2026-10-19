/**
 * TRẠNG THÁI THAY ĐỔI TRONG STUDIO (đợt 9 Q9, Z9) - phần THUẦN. Mỗi thao tác của bản nháp thuộc một trong ba trạng thái, vẽ khác nhau
 * bằng MÀU + ĐỘ MỜ (người dùng: xuất bản xong vẫn y như nháp):
 *  - `nhap`        chưa gửi: cam, đậm (đang làm, cần chú ý);
 *  - `cho-duyet`   đã gửi duyệt, chưa ai duyệt: xanh dương, mờ một nửa;
 *  - `da-xuat-ban` giống hệt bản đang phát hành: không tô (như thế giới thật).
 * So sánh theo NỘI DUNG (khóa sắp xếp) - sửa lại sau khi gửi thì về "nháp".
 */
import type { ThaoTac } from './the-gioi-patch';

export type TrangThaiOp = 'nhap' | 'cho-duyet' | 'da-xuat-ban';
export const KIEU_TRANG_THAI: Record<TrangThaiOp, { mau: string; mo: number; nhan: string }> = {
  nhap: { mau: '#f97316', mo: 1, nhan: 'Nháp chưa gửi' },
  'cho-duyet': { mau: '#3b82f6', mo: 0.55, nhan: 'Đã gửi duyệt' },
  'da-xuat-ban': { mau: '#94a3b8', mo: 0, nhan: 'Đã xuất bản' },
};

/** Chuỗi chuẩn của một giá trị (khóa đối tượng sắp xếp) - hai thao tác cùng nội dung cho cùng chuỗi. THUẦN. */
export const chuoiChuan = (v: unknown): string => {
  if (Array.isArray(v)) return `[${v.map(chuoiChuan).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v as object).filter((k) => (v as Record<string, unknown>)[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${chuoiChuan((v as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(v);
};

/** Trạng thái từng thao tác (theo `id`) của bản nháp so với bản đang phát hành + bản đang chờ duyệt (của mình). THUẦN. */
export const phanTrangThai = (nhap: readonly ThaoTac[], phat: readonly ThaoTac[], choDuyet: readonly ThaoTac[]): Map<string, TrangThaiOp> => {
  const khoa = (t: ThaoTac) => `${t.loai}|${t.id}`;
  const p = new Map(phat.map((t) => [khoa(t), chuoiChuan(t)]));
  const c = new Map(choDuyet.map((t) => [khoa(t), chuoiChuan(t)]));
  const ra = new Map<string, TrangThaiOp>();
  for (const t of nhap) {
    const s = chuoiChuan(t);
    const tt: TrangThaiOp = p.get(khoa(t)) === s ? 'da-xuat-ban' : c.get(khoa(t)) === s ? 'cho-duyet' : 'nhap';
    const cu = ra.get(t.id);
    // Một đối tượng có nhiều thao tác (vd `an` + `them-duong` bản sao): lấy trạng thái "mới" nhất (nháp > chờ > đã xuất bản).
    if (!cu || (cu === 'da-xuat-ban' && tt !== 'da-xuat-ban') || (cu === 'cho-duyet' && tt === 'nhap')) ra.set(t.id, tt);
  }
  return ra;
};

/** Đếm theo trạng thái (thanh trạng thái / chú giải). THUẦN. */
export const demTrangThai = (m: ReadonlyMap<string, TrangThaiOp>): Record<TrangThaiOp, number> => {
  const d: Record<TrangThaiOp, number> = { nhap: 0, 'cho-duyet': 0, 'da-xuat-ban': 0 };
  for (const v of m.values()) d[v] += 1;
  return d;
};
