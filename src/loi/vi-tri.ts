/**
 * VỊ TRÍ GHI NHỚ + ĐIỂM VÀO (đợt 13/10/2026, Phase 1) - phần THUẦN. Mỗi vài giây và lúc rời trang, vị trí / hướng / phương tiện /
 * góc nhìn của người chơi được ghi vào localStorage CỦA THIẾT BỊ (không gửi đi đâu - mục 11.4); lần sau vào đứng lại đúng chỗ đó.
 *
 * Thứ tự ưu tiên lúc vào: liên kết chia sẻ `?x=&z=` -> vị trí đã lưu -> trụ sở UBND xã (tìm trong dữ liệu theo TÊN) -> cổng khu du
 * lịch -> tâm xã. Mọi ứng viên đều phải nằm TRONG xã: dữ liệu đã lưu là thứ người dùng sửa tay được, ranh giới có thể đã đổi.
 */
import { THU_TU_CAMERA, type CheDoCamera } from './camera';
import { THU_TU_PT, type PhuongTien } from './phuong-tien';
import type { Poi } from './poi';
import { boDau } from './so-tay';

export const KHOA_VI_TRI = 'ban-do-3d.vi-tri';

export interface ViTriLuu {
  x: number;
  z: number;
  /** Hướng nhân vật đang quay mặt (radian, quanh trục Y). */
  huong: number;
  /** Góc xoay của camera quanh nhân vật (radian). */
  xoay: number;
  phuongTien: PhuongTien;
  camera: CheDoCamera;
}

const goc = (x: unknown): number => { const n = Number(x); return Number.isFinite(n) ? Math.atan2(Math.sin(n), Math.cos(n)) : 0; };

/** Đọc vị trí đã lưu. `null` = chưa có / hỏng. Tọa độ chỉ nhận số hữu hạn trong tầm 100 km; phần còn lại sai thì về mặc định. */
export const docViTri = (kho: Pick<Storage, 'getItem'> | null): ViTriLuu | null => {
  try {
    const tho = kho?.getItem(KHOA_VI_TRI);
    const t = tho ? (JSON.parse(tho) as Record<string, unknown> | null) : null;
    if (!t || typeof t !== 'object') return null;
    const x = t.x;
    const z = t.z;
    if (typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 1e5 || Math.abs(z) > 1e5) return null;
    return {
      x, z, huong: goc(t.huong), xoay: goc(t.xoay),
      phuongTien: THU_TU_PT.includes(t.phuongTien as PhuongTien) ? (t.phuongTien as PhuongTien) : 'di-bo',
      camera: THU_TU_CAMERA.includes(t.camera as CheDoCamera) ? (t.camera as CheDoCamera) : 'thu-ba',
    };
  } catch {
    return null;
  }
};

export const luuViTri = (kho: Pick<Storage, 'setItem'> | null, v: ViTriLuu): void => {
  if (!Number.isFinite(v.x) || !Number.isFinite(v.z)) return;
  const tron = (n: number, k: number) => Math.round(n * k) / k;
  try {
    kho?.setItem(KHOA_VI_TRI, JSON.stringify({ x: tron(v.x, 10), z: tron(v.z, 10), huong: tron(goc(v.huong), 100), xoay: tron(goc(v.xoay), 100), phuongTien: v.phuongTien, camera: v.camera }));
  } catch { /* chế độ riêng tư / hết chỗ: bỏ qua */ }
};

/**
 * Trụ sở UBND xã trong danh sách địa danh, tìm theo TÊN (không dấu, không phân biệt hoa thường): "UBND ..." hoặc "Ủy ban nhân
 * dân ...". Nhiều dòng khớp thì ưu tiên dòng có "xã Núi Cấm", rồi tên ngắn nhất (trụ sở chính, không phải bộ phận trực thuộc).
 */
export const timTruSo = <T extends Pick<Poi, 'ten'>>(ds: T[]): T | null => {
  const khop = ds
    .map((p) => ({ p, ten: boDau(p.ten).replace(/\s+/g, ' ').trim() }))
    .filter(({ ten }) => /(^|[^a-z])ubnd([^a-z]|$)/.test(ten) || ten.includes('uy ban nhan dan'));
  khop.sort((a, b) => Number(b.ten.includes('xa nui cam')) - Number(a.ten.includes('xa nui cam')) || a.ten.length - b.ten.length);
  return khop[0]?.p ?? null;
};

export type NguonDiemVao = 'lien-ket' | 'da-luu' | 'tru-so' | 'cong' | 'tam';
export type Diem = { x: number; z: number };

/** Đứng lệch khỏi cột mốc `lech` mét về phía đông (không đứng trong cột); chỗ lệch ra ngoài xã thì đứng ngay tại mốc. */
const canhMoc = (p: Diem, trongXa: (x: number, z: number) => boolean, lech = 12): Diem => (trongXa(p.x + lech, p.z) ? { x: p.x + lech, z: p.z } : { x: p.x, z: p.z });

/** Điểm MẶC ĐỊNH (chưa từng vào / nút "Thoát kẹt"): trụ sở UBND -> cổng khu du lịch -> tâm xã. */
export const diemMacDinh = (
  v: { truSo: Diem | null; cong: Diem | null; tam: [number, number] }, trongXa: (x: number, z: number) => boolean,
): Diem & { nguon: NguonDiemVao } => {
  if (v.truSo && trongXa(v.truSo.x, v.truSo.z)) return { ...canhMoc(v.truSo, trongXa), nguon: 'tru-so' };
  if (v.cong && trongXa(v.cong.x, v.cong.z)) return { ...canhMoc(v.cong, trongXa), nguon: 'cong' };
  return { x: v.tam[0], z: v.tam[1], nguon: 'tam' };
};

/** Điểm vào lúc mở trang - xem thứ tự ưu tiên ở đầu tệp. */
export const chonDiemVao = (
  v: { lienKet: Diem | null; daLuu: Diem | null; truSo: Diem | null; cong: Diem | null; tam: [number, number] },
  trongXa: (x: number, z: number) => boolean,
): Diem & { nguon: NguonDiemVao } => {
  if (v.lienKet && trongXa(v.lienKet.x, v.lienKet.z)) return { x: v.lienKet.x, z: v.lienKet.z, nguon: 'lien-ket' };
  if (v.daLuu && trongXa(v.daLuu.x, v.daLuu.z)) return { x: v.daLuu.x, z: v.daLuu.z, nguon: 'da-luu' };
  return diemMacDinh(v, trongXa);
};
