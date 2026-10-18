/**
 * BONG BÓNG CÂU CHÀO (đợt 8 P1): kiểu khung + màu nền người chơi tự chọn trong "Nhân vật của bạn", hiện NGAY trên đầu mình khi chọn
 * câu và gửi kèm qua phòng để người khác thấy đúng kiểu. THUẦN (không DOM / three.js) - lớp vẽ ở `the-gioi/bong-bong.ts`.
 */
export const KIEU_BONG = ['ngoc', 'hoa-sen', 'trong-dong', 'may', 'go'] as const;
export type KieuBong = (typeof KIEU_BONG)[number];
export const NHAN_KIEU_BONG: Record<KieuBong, string> = {
  ngoc: 'Ngọc sáng', 'hoa-sen': 'Hoa sen', 'trong-dong': 'Trống đồng', may: 'Mây trời', go: 'Gỗ mộc',
};
/** Màu nền: [đậm, nhạt] cho dải chuyển màu + màu viền trong. Chữ luôn trắng (tương phản >= 4,5:1 trên màu đậm). */
export const MAU_BONG = [
  { ten: 'Lam biển', dam: '#1e3a8a', nhat: '#2563eb', vien: '#93c5fd' },
  { ten: 'Lục núi', dam: '#14532d', nhat: '#15803d', vien: '#86efac' },
  { ten: 'Đỏ son', dam: '#7f1d1d', nhat: '#b91c1c', vien: '#fca5a5' },
  { ten: 'Tím hoa cà', dam: '#4c1d95', nhat: '#7c3aed', vien: '#c4b5fd' },
  { ten: 'Vàng nghệ', dam: '#78350f', nhat: '#b45309', vien: '#fcd34d' },
  { ten: 'Hồng sen', dam: '#831843', nhat: '#be185d', vien: '#f9a8d4' },
  { ten: 'Than đá', dam: '#0f172a', nhat: '#334155', vien: '#cbd5e1' },
] as const;
export interface DangBong { kieu: KieuBong; mau: number }
export const BONG_MAC_DINH: DangBong = { kieu: 'ngoc', mau: 0 };
export const KHOA_BONG = 'ban-do-3d.bong-bong';

/** Đọc kiểu bong bóng từ chuỗi lưu / tin phòng; sai thì về mặc định. THUẦN. */
export const docBong = (tho: unknown): DangBong => {
  let o: unknown = tho;
  if (typeof tho === 'string') { try { o = JSON.parse(tho); } catch { return { ...BONG_MAC_DINH }; } }
  if (!o || typeof o !== 'object') return { ...BONG_MAC_DINH };
  const r = o as Record<string, unknown>;
  const kieu = (KIEU_BONG as readonly string[]).includes(r.kieu as string) ? (r.kieu as KieuBong) : BONG_MAC_DINH.kieu;
  const mau = typeof r.mau === 'number' && Number.isInteger(r.mau) && r.mau >= 0 && r.mau < MAU_BONG.length ? r.mau : BONG_MAC_DINH.mau;
  return { kieu, mau };
};

/** Mã kiểu gửi qua phòng: chỉ số kiểu (0-9) * 10 + chỉ số màu (0-9). THUẦN. */
export const maBong = (b: DangBong): number => KIEU_BONG.indexOf(b.kieu) * 10 + b.mau;
export const giaiMaBong = (ma: unknown): DangBong => {
  if (typeof ma !== 'number' || !Number.isInteger(ma) || ma < 0 || ma > 99) return { ...BONG_MAC_DINH };
  return docBong({ kieu: KIEU_BONG[Math.floor(ma / 10)], mau: ma % 10 });
};

/** Bong bóng hiện bao lâu (giây): đủ đọc - 2,5 giây + 0,12 giây mỗi chữ, tối đa 7 giây. THUẦN. */
export const thoiGianBong = (chu: string): number => Math.min(7, 2.5 + [...chu].length * 0.12);

/**
 * Độ mờ theo tuổi bong bóng (giây): bật lên 0,18 giây, giữ, tan 0,4 giây cuối. Trả [độ mờ, tỉ lệ phóng]. Khung ĐẦU (tuổi 0) đã thấy
 * rõ (độ mờ 0,55) - "hiện ngay". Tuổi tính từ khung đầu tiên được vẽ (máy 1-3 khung/giây: một khung có thể dài hơn cả đời bong bóng).
 * THUẦN.
 */
export const hinhBong = (tuoi: number, song: number): [number, number] => {
  if (tuoi < 0 || tuoi >= song) return [0, 0];
  if (tuoi < 0.18) { const k = tuoi / 0.18; return [0.55 + 0.45 * k, 0.75 + 0.25 * (1 - (1 - k) ** 3) + 0.06 * Math.sin(k * Math.PI)]; }
  const con = song - tuoi;
  return con < 0.4 ? [con / 0.4, 1] : [1, 1];
};
