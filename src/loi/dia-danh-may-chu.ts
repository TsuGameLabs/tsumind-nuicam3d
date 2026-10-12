/**
 * ĐỊA DANH TỪ MÁY CHỦ (Giai đoạn 2, mục 9): danh sách chính thức do cán bộ quản lý ở `quantri./cms/map-3d` của hệ thống UBND,
 * đọc qua `GET /api/ban-do-3d/public` (Pages Function của trang này chuyển tiếp sang `api.xanuicam.vn`).
 *
 * Phần THUẦN: đổi dòng máy chủ (kinh/vĩ độ) thành `Poi` của cảnh, bỏ dòng hỏng / nằm ngoài xã. Máy chủ không trả lời hoặc
 * trả danh sách rỗng thì trang lùi về tệp tạm `poi.json` - bản đồ không bao giờ trống địa danh vì một lượt gọi hỏng.
 */
import { NHAN_LOAI, type LoaiPoi, type Poi } from './poi';
import { sangCanh } from './toa-do';

export interface DongMayChu { ma?: unknown; ten?: unknown; loai?: unknown; viDo?: unknown; kinhDo?: unknown; moTa?: unknown; lienKet?: unknown }

export interface NguCanh {
  goc: { e: number; n: number };
  caoTai: (x: number, z: number) => number;
  trongXa: (x: number, z: number) => boolean;
}

/** Liên kết chỉ nhận http(s) - máy chủ đã kiểm, kiểm lại ở đây vì giá trị này đi thẳng vào `href`. */
export const lienKetAnToan = (tho: unknown): string | null => {
  const s = typeof tho === 'string' ? tho.trim() : '';
  return /^https?:\/\/[^\s<>"']+$/i.test(s) ? s : null;
};

export const tuMayChu = (tho: unknown, nc: NguCanh): Poi[] => {
  const ds = Array.isArray(tho) ? tho : Array.isArray((tho as any)?.data) ? (tho as any).data : [];
  const ra: Poi[] = [];
  for (const d of ds as DongMayChu[]) {
    const ten = typeof d?.ten === 'string' ? d.ten.trim().slice(0, 200) : '';
    const viDo = Number(d?.viDo);
    const kinhDo = Number(d?.kinhDo);
    if (!ten || !Number.isFinite(viDo) || !Number.isFinite(kinhDo)) continue;
    const [x, z] = sangCanh(kinhDo, viDo, nc.goc);
    if (!nc.trongXa(x, z)) continue;
    const loai = (typeof d.loai === 'string' && d.loai in NHAN_LOAI ? d.loai : 'tham-quan') as LoaiPoi;
    const moTa = typeof d.moTa === 'string' ? d.moTa.trim().slice(0, 4000) : '';
    ra.push({
      ma: typeof d.ma === 'string' ? d.ma.slice(0, 60) : `mc-${ra.length}`, ten, loai,
      x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, cao: Math.round(nc.caoTai(x, z) * 10) / 10, doCao: null,
      moTa: moTa || null, lienKet: lienKetAnToan(d.lienKet),
    });
  }
  return ra;
};
