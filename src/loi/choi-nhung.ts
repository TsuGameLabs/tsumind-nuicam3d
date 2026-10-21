/**
 * CHẾ ĐỘ CHƠI NHÚNG `/nhung-choi` - THUẦN (kế hoạch P4, 22/10/2026 - người dùng chốt "nạp CHÍNH trò chơi trong khung"; thả nhân vật vào
 * điểm bất kỳ của bản đồ 3D).
 *   - `laCheDoNhung`: trang trò chơi đang chạy trong khung bản đồ (đường `/nhung-choi`) -> menu rút gọn, không người / xe tự động, không
 *     phòng nhiều người, ban ngày quang, không lưu vị trí, nút "Về bản đồ".
 *   - `diemThaAnToan`: điểm người dùng chọn không đứng được (nước, trong nhà, dốc, ngoài xã) -> dò XOẮN ỐC theo vòng tới điểm đứng được gần
 *     nhất.
 *   - Tin nhắn CÙNG NGUỒN giữa `/nhung` (cha) và `/nhung-choi` (con): kênh `nhung-choi`.
 */
export const DUONG_CHOI = '/nhung-choi';
export const KENH_CHOI = 'nhung-choi';

export const laCheDoNhung = (pathname: string, search = ''): boolean =>
  pathname.replace(/\.html$/, '').replace(/\/+$/, '') === DUONG_CHOI || new URLSearchParams(search).get('che-do') === 'nhung-choi';

/**
 * Điểm đứng được gần (x, z) nhất: thử chính điểm, rồi các vòng bán kính `buoc`, 2·`buoc`, ... tới `toiDa` mét (mỗi vòng ~ chu vi / `buoc`
 * điểm, bắt đầu từ hướng Bắc theo chiều kim đồng hồ - tất định). Không có -> null.
 */
export const diemThaAnToan = (x: number, z: number, dungDuoc: (x: number, z: number) => boolean, buoc = 3, toiDa = 400): { x: number; z: number } | null => {
  if (dungDuoc(x, z)) return { x, z };
  for (let r = buoc; r <= toiDa; r += buoc) {
    const n = Math.max(8, Math.ceil((2 * Math.PI * r) / buoc));
    for (let i = 0; i < n; i += 1) {
      const g = (i / n) * Math.PI * 2;
      const px = x + Math.sin(g) * r; const pz = z - Math.cos(g) * r;
      if (dungDuoc(px, pz)) return { x: px, z: pz };
    }
  }
  return null;
};

/** Lệnh cha -> con. `huong` (rad) = hướng nhân vật nhìn; `lop` = cờ viền / nền ấp của bản đồ. */
export type LenhChoi = { lenh: 'vaoDiem'; x: number; z: number; huong?: number; vienAp?: boolean; nenAp?: boolean } | { lenh: 'dung' };
/** Sự kiện con -> cha. */
export type SuKienChoi = { su: 'sanSang' } | { su: 'daVao'; x: number; z: number } | { su: 'veBanDo'; x: number; z: number; huong: number } | { su: 'loi'; chu: string };

const laSo = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e6;

export const docLenhChoi = (d: unknown): LenhChoi | null => {
  const o = d as Record<string, unknown> | null;
  if (!o || typeof o !== 'object' || o.kenh !== KENH_CHOI) return null;
  if (o.lenh === 'dung') return { lenh: 'dung' };
  if (o.lenh !== 'vaoDiem' || !laSo(o.x) || !laSo(o.z)) return null;
  return {
    lenh: 'vaoDiem', x: o.x, z: o.z, ...(laSo(o.huong) ? { huong: o.huong } : {}),
    ...(typeof o.vienAp === 'boolean' ? { vienAp: o.vienAp } : {}), ...(typeof o.nenAp === 'boolean' ? { nenAp: o.nenAp } : {}),
  };
};
export const docSuKienChoi = (d: unknown): SuKienChoi | null => {
  const o = d as Record<string, unknown> | null;
  if (!o || typeof o !== 'object' || o.kenh !== KENH_CHOI) return null;
  if (o.su === 'sanSang') return { su: 'sanSang' };
  if (o.su === 'daVao' && laSo(o.x) && laSo(o.z)) return { su: 'daVao', x: o.x, z: o.z };
  if (o.su === 'veBanDo' && laSo(o.x) && laSo(o.z)) return { su: 'veBanDo', x: o.x, z: o.z, huong: laSo(o.huong) ? o.huong : 0 };
  if (o.su === 'loi') return { su: 'loi', chu: typeof o.chu === 'string' ? o.chu.slice(0, 200) : 'Lỗi' };
  return null;
};
export const goiChoi = <T extends object>(t: T): T & { kenh: string } => ({ kenh: KENH_CHOI, ...t });
