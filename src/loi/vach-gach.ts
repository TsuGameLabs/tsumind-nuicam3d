/**
 * VẠCH KẺ TUỲ CHỈNH + KIỂU GẠCH VỈA HÈ (đợt 9 Q10 = đợt 8 P11 phần Y21 / Y13) - phần THUẦN.
 *  - `vachKe` của tuyến: vạch TIM (nét đứt / liền / đôi liền / không), màu trắng / vàng, độ dài nét + khoảng nghỉ, vạch mép, vạch dừng
 *    kéo tới sát vỉa hè. Không đặt thì như cũ (theo bề rộng).
 *  - `gachHe` (cả tuyến) + `gachHeDoan` (áp một đoạn theo mét dọc tuyến): kiểu gạch mặt vỉa hè. Mỗi kiểu một MÀU KHOÁ riêng - shader
 *    mặt đường nhận màu khóa để vẽ hoa văn của kiểu đó (lưới đường chỉ có màu đỉnh, không có UV).
 */
export interface VachKe { tim: 'dut' | 'lien' | 'doi' | 'khong'; mau: 'trang' | 'vang'; son: number; nghi: number; mep: boolean; dungToiVia: boolean }
export const NHAN_VACH_TIM: Record<VachKe['tim'], string> = { dut: 'Nét đứt', lien: 'Nét liền', doi: 'Đôi liền (cấm vượt)', khong: 'Không vạch tim' };
export const VACH_MAC_DINH: VachKe = { tim: 'dut', mau: 'trang', son: 3, nghi: 5, mep: false, dungToiVia: false };
export const laVachKe = (v: unknown): v is VachKe => {
  if (!v || typeof v !== 'object') return false;
  const o = v as VachKe;
  const so = (x: unknown, a: number, b: number) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;
  return ['dut', 'lien', 'doi', 'khong'].includes(o.tim) && (o.mau === 'trang' || o.mau === 'vang') && so(o.son, 0.5, 20) && so(o.nghi, 0.5, 30)
    && typeof o.mep === 'boolean' && typeof o.dungToiVia === 'boolean';
};
/**
 * Các dải vạch tim theo chiều dọc: mỗi dải [s0, s1, o0, o1] (m dọc tuyến, m lệch ngang). `bo(s)` = trong nút giao (bỏ). THUẦN.
 */
export const dsVachTim = (vk: VachKe, dai: number, bo: (s: number) => boolean): Array<[number, number, number, number]> => {
  const ra: Array<[number, number, number, number]> = [];
  if (vk.tim === 'khong') return ra;
  const lech = vk.tim === 'doi' ? [[-0.2, -0.08], [0.08, 0.2]] : [[-0.075, 0.075]];
  const [buoc, nghi] = vk.tim === 'dut' ? [vk.son, vk.nghi] : [4, 0];
  for (let s = 0; s < dai; s += buoc + nghi) {
    const s1 = Math.min(dai, s + buoc);
    if (bo(s) || bo(s1)) continue;
    for (const [o0, o1] of lech) ra.push([s, s1, o0, o1]);
  }
  return ra;
};

export const KIEU_GACH = ['cam-hoa', 'xam-vuong', 'do-the', 'terrazzo', 'be-tong'] as const;
export type KieuGach = (typeof KIEU_GACH)[number];
export const NHAN_GACH: Record<KieuGach, string> = {
  'cam-hoa': 'Gạch hoa cam (mặc định)', 'xam-vuong': 'Gạch vuông xám', 'do-the': 'Gạch thẻ đỏ (xếp so le)', terrazzo: 'Đá mài terrazzo', 'be-tong': 'Bê tông trơn',
};
/** Màu KHOÁ sRGB của từng kiểu - `cam-hoa` khớp `MAU.via` cũ (dữ liệu cũ không đổi). Cách nhau đủ xa để shader không nhầm. */
export const MAU_GACH: Record<KieuGach, readonly [number, number, number]> = {
  'cam-hoa': [0.79, 0.43, 0.22], 'xam-vuong': [0.6, 0.6, 0.62], 'do-the': [0.62, 0.24, 0.18], terrazzo: [0.76, 0.74, 0.68], 'be-tong': [0.66, 0.66, 0.63],
};
export const laKieuGach = (v: unknown): v is KieuGach => typeof v === 'string' && (KIEU_GACH as readonly string[]).includes(v);
export interface DoanGach { tu: number; den: number; kieu: KieuGach }
export const laDoanGach = (v: unknown): v is DoanGach => {
  const o = v as DoanGach;
  return Boolean(o) && typeof o.tu === 'number' && typeof o.den === 'number' && o.tu >= 0 && o.den > o.tu && o.den <= 100000 && laKieuGach(o.kieu);
};
/** Kiểu gạch tại mét `s` dọc tuyến: đoạn áp SAU CÙNG chứa s thắng, không có thì kiểu cả tuyến, không nữa thì mặc định. THUẦN. */
export const gachTai = (d: { gachHe?: string; gachHeDoan?: readonly DoanGach[] }, s: number): KieuGach => {
  const ds = d.gachHeDoan ?? [];
  for (let i = ds.length - 1; i >= 0; i -= 1) if (s >= ds[i].tu && s < ds[i].den) return ds[i].kieu;
  return laKieuGach(d.gachHe) ? d.gachHe : 'cam-hoa';
};
